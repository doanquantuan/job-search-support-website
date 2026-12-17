
class RetrievalService:

    def __init__(self, bi_encoder, qdrant_repository):
        self.bi_encoder = bi_encoder
        self.qdrant = qdrant_repository

    def retrieve(self, resume, top_k=50):

        # 1. Encode Resume
        resume_vector = self.bi_encoder.encode(resume)

        # 2. Search similar JD in Qdrant
        candidates = self.qdrant.search(
            vector=resume_vector,
            top_k=top_k
        )

        # 3. Return Top-K candidates
        return candidates
