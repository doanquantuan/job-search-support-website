import uuid
from typing import Any, Dict, List
from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct


def _to_point_id(job_id: str) -> str:
    """Convert any string job_id into a deterministic UUID string for Qdrant."""
    try:
        return str(uuid.UUID(str(job_id)))
    except ValueError:
        return str(uuid.uuid5(uuid.NAMESPACE_DNS, str(job_id)))


class QdrantRepository:
    def __init__(self, url: str, api_key: str | None, collection: str):
        self.client = QdrantClient(url=url, api_key=api_key or None)
        self.collection = collection

    def search(self, vector: List[float], top_k: int = 50):
        results = self.client.query_points(
            collection_name=self.collection,
            query=vector,
            limit=top_k,
        )
        return results.points

    def upsert_job(self, job_id: str, vector: List[float], payload: Dict[str, Any]) -> None:
        point_id = _to_point_id(job_id)
        self.client.upsert(
            collection_name=self.collection,
            points=[
                PointStruct(
                    id=point_id,
                    vector=vector,
                    payload=payload,
                )
            ],
        )

    def delete_job(self, job_id: str) -> None:
        point_id = _to_point_id(job_id)
        self.client.delete(
            collection_name=self.collection,
            points_selector=[point_id],
        )
