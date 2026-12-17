from app.utils.text_cleaner import clean_text


class RecommendationService:
    """Orchestrates the recommendation pipeline: Clean -> Retrieve -> Rerank."""

    def __init__(self, retrieval_service, reranking_service):
        self.retrieval = retrieval_service
        self.reranking = reranking_service

    def recommend(self, resume: str, top_k: int = 50, top_n: int = 20):
        cleaned_resume = clean_text(resume)

        # Stage 1: Candidate Retrieval
        candidates = self.retrieval.retrieve(
            resume=cleaned_resume,
            top_k=top_k,
        )

        # Stage 2: Candidate Reranking
        ranked_jobs = self.reranking.rerank(
            resume=cleaned_resume,
            candidates=candidates,
        )

        return ranked_jobs[:top_n]
