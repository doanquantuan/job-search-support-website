

class RerankingService:

    def __init__(self, cross_encoder):
        self.cross_encoder = cross_encoder

    def rerank(self, resume, candidates):
        if not candidates:
            return []

        pairs = [
            (resume, point.payload.get("jd_text") or point.payload.get("jd", ""))
            for point in candidates
        ]

        scores = self.cross_encoder.predict(pairs)

        results = []

        for point, score in zip(candidates, scores):
            results.append({
                "jobId": point.payload.get("jd_id") or point.payload.get("job_id"),
                "score": float(score)
            })

        results.sort(
            key=lambda x: x["score"],
            reverse=True
        )

        return results
