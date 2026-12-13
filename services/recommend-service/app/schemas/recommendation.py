from typing import List
from pydantic import BaseModel, Field


class RecommendationRequest(BaseModel):
    resume: str = Field(..., description="Candidate resume or profile text")
    topK: int = Field(default=50, ge=1, le=200, description="Number of candidates to retrieve")
    topN: int = Field(default=20, ge=1, le=100, description="Number of final recommendations to return")


class RecommendedJob(BaseModel):
    jobId: str
    score: float
    rank: int


class RecommendationResponse(BaseModel):
    recommendations: List[RecommendedJob]
