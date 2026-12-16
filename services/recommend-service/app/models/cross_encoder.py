from sentence_transformers import CrossEncoder
from sentence_transformers.util import get_device_name

class CrossEncoderModel:

    def __init__(self, model_path, revision=None):
        self.model = CrossEncoder(
            model_path,
            revision=revision,
            trust_remote_code=True,
            model_kwargs={"dtype": "float32"} if get_device_name() == "cpu" else None,
        )

    def predict(self, pairs):

        scores = self.model.predict(
            pairs,
            show_progress_bar=False
        )

        return scores.tolist()
