from fastapi import APIRouter, HTTPException, Request
from app.schemas.recommendation import RecommendationRequest, RecommendationResponse

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "healthy"}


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
