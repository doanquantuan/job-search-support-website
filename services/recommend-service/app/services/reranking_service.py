class RerankingService:
    def __init__(self, cross_encoder):
        self.cross_encoder = cross_encoder

    def rerank(self, resume, candidates):
        return self.rerank_matches([(resume, point) for point in candidates])

    def rerank_matches(self, matches):
        if not matches:
            return []

        pairs = [
            (resume, point.payload.get("jd_text") or point.payload.get("jd", ""))
            for resume, point in matches
        ]
        scores = self.cross_encoder.predict(pairs)
        results = [
            {
                "jobId": point.payload.get("jd_id") or point.payload.get("job_id"),
                "score": float(score),
            }
            for (_, point), score in zip(matches, scores)
        ]
        return sorted(results, key=lambda result: result["score"], reverse=True)
