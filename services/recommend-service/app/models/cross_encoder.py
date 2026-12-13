from sentence_transformers import CrossEncoder

class CrossEncoderModel:

    def __init__(self, model_path):
        self.model = CrossEncoder(
            model_path,
            trust_remote_code=True
        )

    def predict(self, pairs):

        scores = self.model.predict(
            pairs,
            show_progress_bar=False
        )

        return scores.tolist()
