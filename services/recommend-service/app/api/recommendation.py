from fastapi import APIRouter, HTTPException, Request, Response
from starlette.concurrency import run_in_threadpool

from app.schemas.recommendation import JobMatchRequest, RecommendationRequest, RecommendationResponse
from app.services.candidate_matching import MAX_PDF_BYTES

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "healthy"}


@router.post("/api/v1/recommendations/match")
def match_jobs(payload: JobMatchRequest, request: Request, response: Response):
    matching = request.app.state.candidate_matching
    context, headers = matching.get_context(request.headers.get("authorization"), request.headers.get("cookie"))
    response.headers["Cache-Control"] = "no-store"
    jobs = matching.match(
        context, headers, payload.source,
        cv_id=str(payload.cvId) if payload.cvId else None,
        text=payload.text,
        expanded=payload.expanded,
    )
    return {"data": {"jobs": jobs}}


@router.post("/api/v1/recommendations/upload")
async def match_uploaded_cv(request: Request, response: Response):
    matching = request.app.state.candidate_matching
    context, headers = await run_in_threadpool(
        matching.get_context, request.headers.get("authorization"), request.headers.get("cookie")
    )
    if request.headers.get("content-type", "").split(";")[0] != "application/pdf":
        raise HTTPException(415, "Vui lòng chọn tệp CV định dạng PDF.")
    buffer = bytearray()
    async for chunk in request.stream():
        if len(buffer) + len(chunk) > MAX_PDF_BYTES:
            raise HTTPException(413, "CV vượt quá dung lượng tối đa 5 MB.")
        buffer.extend(chunk)
    response.headers["Cache-Control"] = "no-store"
    jobs = await run_in_threadpool(matching.match, context, headers, "upload", pdf=bytes(buffer))
    return {"data": {"jobs": jobs}}


@router.post("/api/recommendations", response_model=RecommendationResponse)
def recommend(payload: RecommendationRequest, request: Request):
    if not payload.resume.strip():
        raise HTTPException(
            status_code=400,
            detail="Resume cannot be empty",
        )

    service = request.app.state.recommendation_service
    results = service.recommend(
        resume=payload.resume,
        top_k=payload.topK,
        top_n=payload.topN,
    )

    return {
        "recommendations": [
            {
                "jobId": str(job["jobId"]),
                "score": job["score"],
                "rank": index + 1,
            }
            for index, job in enumerate(results)
        ]
    }
