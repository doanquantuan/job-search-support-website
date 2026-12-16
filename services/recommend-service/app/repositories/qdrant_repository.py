import uuid
from typing import Any, Dict, List
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, FieldCondition, Filter, MatchValue, PointStruct, VectorParams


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

    def ensure_collection(self, vector_size: int):
        if not self.client.collection_exists(self.collection):
            self.client.create_collection(
                self.collection, vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE)
            )

    def indexed_texts(self, job_ids):
        return {
            point.payload.get("jd_id"): point.payload.get("jd_text")
            for point in self.client.retrieve(
                self.collection, ids=[_to_point_id(job_id) for job_id in job_ids], with_payload=True
            )
            if point.payload
        }

    def search(self, vector: List[float], top_k: int = 50):
        results = self.client.query_points(
            collection_name=self.collection,
            query=vector,
            limit=top_k,
            query_filter=Filter(must=[FieldCondition(key="status", match=MatchValue(value="PUBLISHED"))]),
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
            wait=True,
        )

    def delete_job(self, job_id: str) -> None:
        self.delete_jobs([job_id])

    def delete_jobs(self, job_ids):
        self.client.delete(
            collection_name=self.collection,
            points_selector=[_to_point_id(job_id) for job_id in job_ids],
            wait=True,
        )

    def all_job_ids(self):
        offset = None
        while True:
            points, offset = self.client.scroll(
                self.collection, offset=offset, limit=100, with_payload=["jd_id", "job_id"]
            )
            for point in points:
                payload = point.payload or {}
                job_id = payload.get("jd_id") or payload.get("job_id")
                if job_id:
                    yield str(job_id)
            if offset is None:
                break
