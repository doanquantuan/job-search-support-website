from app.utils.text_cleaner import clean_text

RESUME_CHUNK_WORDS = 160
RESUME_CHUNK_OVERLAP = 20


class RecommendationService:
    """Retrieve jobs from each CV section and rerank the strongest matches."""

    def __init__(self, retrieval_service, reranking_service):
        self.retrieval = retrieval_service
        self.reranking = reranking_service

    def recommend(self, resume: str, top_k: int = 50, top_n: int = 20):
        cleaned_resume = clean_text(resume)
        words = cleaned_resume.split()
        if len(words) <= RESUME_CHUNK_WORDS:
            candidates = self.retrieval.retrieve(resume=cleaned_resume, top_k=top_k)
            return self.reranking.rerank(resume=cleaned_resume, candidates=candidates)[:top_n]

        # Keep the best retrieval score and the corresponding CV section per job.
        # The global budget for expensive cross-encoder comparisons stays at top_k.
        matches = {}
        step = RESUME_CHUNK_WORDS - RESUME_CHUNK_OVERLAP
        for start in range(0, len(words), step):
            end = start + RESUME_CHUNK_WORDS
            section = " ".join(words[start:end])
            for point in self.retrieval.retrieve(resume=section, top_k=top_k):
                previous = matches.get(point.id)
                if previous is None or point.score > previous[1].score:
                    matches[point.id] = (section, point)
            if end >= len(words):
                break

        best_matches = sorted(matches.values(), key=lambda match: match[1].score, reverse=True)[:top_k]
        return self.reranking.rerank_matches(best_matches)[:top_n]
