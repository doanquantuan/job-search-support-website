from sentence_transformers import SentenceTransformer
from sentence_transformers.util import get_device_name

class BiEncoder:

    def __init__(self, model_path, revision=None):
        self.model = SentenceTransformer(
            model_path,
            revision=revision,
            trust_remote_code=True,
            model_kwargs={"dtype": "float32"} if get_device_name() == "cpu" else None,
        )

    def encode(self, resume):
        embedding = self.model.encode(
            resume,
            normalize_embeddings=True
        )

        return embedding.tolist()
