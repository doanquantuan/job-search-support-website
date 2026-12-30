import asyncio
import logging
from threading import Lock

from app.core.config import settings
from app.utils.text_cleaner import clean_text

logger = logging.getLogger(__name__)
INDEX_PATH = "/api/v1/jobs/internal/recommendation-index"
JD_FIELDS = (
    "title", "description", "requirements", "skills", "jobLevel",
    "experienceMin", "experienceMax", "province", "workMode", "employmentType",
)


class JobCatalog:
    def __init__(self, client, encoder, qdrant):
        self.client = client
        self.encoder = encoder
        self.qdrant = qdrant
        self.lock = Lock()

    def page(self, **params):
        headers = {}
        internal_key = (settings.INTERNAL_SERVICE_KEY or "").strip()
        if internal_key:
            headers["x-internal-service-key"] = internal_key
        response = self.client.get(
            settings.JOB_SERVICE_URL.rstrip("/") + INDEX_PATH,
            params=params,
            headers=headers,
        )
        response.raise_for_status()
        return response.json()["data"]

    def cards(self, job_ids):
        if not job_ids:
            return {}
        return {
            job["jobId"]: job
            for job in self.page(ids=",".join(job_ids), cards="1")["jobs"]
        }

    def sync(self, job_ids):
        if not job_ids:
            return
        with self.lock:
            jobs = self.page(ids=",".join(job_ids))["jobs"]
            missing = set(job_ids) - {job["jobId"] for job in jobs}
            if missing:
                self.qdrant.delete_jobs(missing)
            if not jobs:
                return
            existing_text = self.qdrant.indexed_texts([job["jobId"] for job in jobs])
            for job in jobs:
                job_id = job["jobId"]
                lines = []
                for field in JD_FIELDS:
                    value = job.get(field)
                    if isinstance(value, list):
                        value = ", ".join(str(item) for item in value)
                    if value is not None and value != "":
                        lines.append(f"{field}: {value}")
                text = clean_text("\n".join(lines))
                if text and existing_text.get(job_id) != text:
                    self.qdrant.upsert_job(
                        job_id, self.encoder.encode(text),
                        {"jd_id": job_id, "jd_text": text, "status": "PUBLISHED"},
                    )

    def refresh(self):
        cursor = None
        current_ids = set()
        while True:
            page = self.page(**({"after": cursor} if cursor else {}))
            job_ids = [job["jobId"] for job in page["jobs"]]
            self.sync(job_ids)
            current_ids.update(job_ids)
            cursor = page.get("nextCursor")
            if not cursor:
                break
        missing = list(set(self.qdrant.all_job_ids()) - current_ids)
        for offset in range(0, len(missing), 100):
            self.sync(missing[offset:offset + 100])

    async def refresh_periodically(self):
        while True:
            try:
                await asyncio.to_thread(self.refresh)
                await asyncio.sleep(settings.INDEX_SYNC_INTERVAL)
            except asyncio.CancelledError:
                break
            except Exception as error:
                logger.warning("Job index refresh failed (%s). Retrying in 30 seconds.", type(error).__name__)
                await asyncio.sleep(30)
