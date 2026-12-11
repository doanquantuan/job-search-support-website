from sentence_transformers import SentenceTransformer

class BiEncoder:

    def __init__(self, model_path):
        self.model = SentenceTransformer(
            model_path,
            trust_remote_code=True
        )

    def encode(self, resume):
        embedding = self.model.encode(
            resume,
            normalize_embeddings=True
        )

        return embedding.tolist()
