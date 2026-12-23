from io import BytesIO
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from app.api.recommendation import router
from app.services.candidate_matching import CandidateMatching, read_pdf
from app.services.recommendation_service import RecommendationService
from app.services.reranking_service import RerankingService


def resume_pdf(*page_texts):
    writer = PdfWriter()
    for page_text in page_texts or ("Python developer with FastAPI and PostgreSQL",):
        page = writer.add_blank_page(width=300, height=200)
        font = DictionaryObject({
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        })
        page[NameObject("/Resources")] = DictionaryObject({
            NameObject("/Font"): DictionaryObject({NameObject("/F1"): font}),
        })
        stream = DecodedStreamObject()
        stream.set_data(f"BT /F1 12 Tf 20 150 Td ({page_text}) Tj ET".encode("ascii"))
        page[NameObject("/Contents")] = stream
    buffer = BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


def test_cached_ranking_rechecks_job_availability_and_keeps_order():
    values = {}
    cache = SimpleNamespace(get=values.get, setex=lambda key, _, value: values.update({key: value}))
    service = Mock()
    service.recommend.return_value = [
        {"jobId": "closed", "score": 3.0},
        {"jobId": "b", "score": 0.0},
        {"jobId": "a", "score": -0.25},
    ]
    catalog = Mock()
    catalog.cards.side_effect = [
        {"a": {"jobId": "a"}, "b": {"jobId": "b"}},
        {"a": {"jobId": "a"}},
    ]
    matching = CandidateMatching(Mock(), service, catalog, cache)
    context = {"userId": "candidate", "profile": {"skills": [{"skill": {"skillName": "Python"}}]}}

    assert matching.match(context, {}, "homepage") == [
        {"jobId": "b", "matchScore": 0.0},
        {"jobId": "a", "matchScore": -0.25},
    ]
    assert matching.match(context, {}, "homepage", expanded=True) == [{"jobId": "a", "matchScore": -0.25}]
    service.recommend.assert_called_once()


def test_saved_cv_requires_ownership():
    matching = CandidateMatching(Mock(), Mock(), Mock())
    matching.get_saved_cv = Mock()
    with pytest.raises(HTTPException) as error:
        matching.match({"userId": "candidate", "cvs": []}, {}, "saved_cv", cv_id="foreign-cv")
    assert error.value.status_code == 404
    matching.get_saved_cv.assert_not_called()


def test_owned_saved_cv_uses_authenticated_file_endpoint():
    def respond(request):
        assert request.url.path.endswith("/cvs/owned-cv/content")
        assert request.headers["Authorization"] == "Bearer test-token"
        return httpx.Response(200, content=resume_pdf())

    service = Mock()
    service.recommend.return_value = [{"jobId": "available", "score": 1.0}]
    catalog = Mock()
    catalog.cards.return_value = {"available": {"jobId": "available"}}
    context = {"userId": "candidate", "cvs": [{"cvId": "owned-cv", "updatedAt": "2026-12-13"}]}
    with httpx.Client(transport=httpx.MockTransport(respond)) as client:
        matching = CandidateMatching(client, service, catalog)
        assert matching.match(context, {"Authorization": "Bearer test-token"}, "saved_cv", cv_id="owned-cv") == [
            {"jobId": "available", "matchScore": 1.0}
        ]
    assert "FastAPI" in service.recommend.call_args.args[0]


def test_upload_passes_bytes_through_match_endpoint():
    matching = Mock()
    matching.get_context.return_value = ({"userId": "candidate"}, {})
    matching.match.return_value = [{"jobId": "available"}]
    app = FastAPI()
    app.include_router(router)
    app.state.candidate_matching = matching
    pdf = resume_pdf()

    assert "FastAPI" in read_pdf(pdf)
    with TestClient(app) as client:
        response = client.post("/api/v1/recommendations/upload", content=pdf, headers={"Content-Type": "application/pdf"})
    assert response.status_code == 200
    assert response.json()["data"]["jobs"] == [{"jobId": "available"}]
    matching.match.assert_called_once_with({"userId": "candidate"}, {}, "upload", pdf=pdf)


def test_long_pdf_tail_participates_in_matching():
    pdf = resume_pdf("general experience " * 800, "Specialized Kubernetes platform engineering")
    assert len(read_pdf(pdf)) > 12_000
    generic = SimpleNamespace(id="generic", score=0.5, payload={"job_id": "generic", "jd": "General developer"})
    specialist = SimpleNamespace(id="specialist", score=0.9, payload={"job_id": "specialist", "jd": "Platform engineer"})
    retrieval = Mock()
    retrieval.retrieve.side_effect = lambda *, resume, top_k: [specialist, generic] if "Kubernetes" in resume else [generic]
    cross_encoder = Mock()
    cross_encoder.predict.return_value = [0.9, 0.5]
    service = RecommendationService(retrieval, RerankingService(cross_encoder))
    catalog = Mock()
    catalog.cards.return_value = {"generic": {"jobId": "generic"}, "specialist": {"jobId": "specialist"}}
    matching = CandidateMatching(Mock(), service, catalog)

    jobs = matching.match({"userId": "candidate"}, {}, "upload", pdf=pdf)

    assert [job["jobId"] for job in jobs] == ["specialist", "generic"]
    pairs = cross_encoder.predict.call_args.args[0]
    assert sum("Kubernetes" in resume for resume, _ in pairs) == 1
    assert all(call.kwargs["top_k"] == 50 for call in retrieval.retrieve.call_args_list)
