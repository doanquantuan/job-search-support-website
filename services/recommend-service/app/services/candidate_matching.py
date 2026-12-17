import hashlib
import json
import logging
import re
from io import BytesIO
from threading import BoundedSemaphore

import httpx
from fastapi import HTTPException
from pypdf import PdfReader
from redis.exceptions import RedisError

from app.core.config import settings

logger = logging.getLogger(__name__)
MAX_PDF_BYTES = 5 * 1024 * 1024
MAX_TEXT = 12000
USER_PATH = "/api/v1/job-seekers/me"
CONTACT_DETAILS = re.compile(r"https?://\S+|[\w.+-]+@[\w.-]+\.\w+|(?<!\w)(?:\+?84|0)(?:[ .-]?\d){8,10}(?!\w)")


def professional_text(text):
    return " ".join(CONTACT_DETAILS.sub("", text).split())[:MAX_TEXT]


def profile_text(profile):
    if not profile:
        return ""
    lines = []
    skills = ", ".join(item["skill"]["skillName"] for item in profile.get("skills", []))
    if skills:
        lines.append(f"Kỹ năng: {skills}")
    for collection, label, fields in (
        ("experiences", "Kinh nghiệm", ("position", "description")),
        ("projects", "Dự án", ("projectName", "position", "description")),
        ("educations", "Chuyên ngành", ("major", "description")),
    ):
        for item in profile.get(collection, [])[:10]:
            values = [item[field] for field in fields if item.get(field)]
            if collection == "experiences" and item.get("startDate"):
                first = item["startDate"][:7]
                last = item["endDate"][:7] if item.get("endDate") else "hiện tại"
                values.append(f"{first} – {last}")
            if values:
                lines.append(f"{label}: {', '.join(values)}")
    preference = profile.get("careerPreferences") or {}
    for field, label in (("careerGoal", "Mục tiêu"), ("preferredLocation", "Nơi làm việc")):
        if preference.get(field):
            lines.append(f"{label}: {preference[field]}")
    return professional_text("\n".join(lines))


def read_pdf(data):
    if not data.startswith(b"%PDF-"):
        raise HTTPException(415, "Vui lòng chọn tệp CV định dạng PDF.")
    try:
        pdf = PdfReader(BytesIO(data))
        if pdf.is_encrypted or len(pdf.pages) > 20:
            raise HTTPException(422, "Vui lòng dùng PDF không có mật khẩu và tối đa 20 trang.")
        chunks = []
        length = 0
        for page in pdf.pages:
            text = page.extract_text() or ""
            chunks.append(text)
            length += len(text)
            if length >= MAX_TEXT:
                break
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(422, "Tệp PDF không đọc được. Hãy thử CV khác hoặc nhập kinh nghiệm.") from None
    text = professional_text("\n".join(chunks))
    if len(text) < 20:
        raise HTTPException(422, "CV không có đủ văn bản để đọc. Hãy dùng hồ sơ hoặc nhập kỹ năng và kinh nghiệm.")
    return text


class CandidateMatching:
    def __init__(self, client, service, catalog, cache=None):
        self.client = client
        self.service = service
        self.catalog = catalog
        self.cache = cache
        self.inference_slots = BoundedSemaphore(2)

    def get_context(self, authorization, cookie):
        if not authorization and not cookie:
            raise HTTPException(401, "Vui lòng đăng nhập để tìm việc phù hợp.")
        headers = {}
        if authorization:
            headers["Authorization"] = authorization
        if cookie:
            headers["Cookie"] = cookie
        try:
            response = self.client.get(settings.USER_SERVICE_URL.rstrip("/") + USER_PATH + "/recommendation-context", headers=headers)
            if response.status_code in (401, 403):
                raise HTTPException(response.status_code, "Vui lòng đăng nhập bằng tài khoản ứng viên.")
            response.raise_for_status()
            return response.json()["data"], headers
        except (httpx.HTTPError, ValueError, KeyError):
            raise HTTPException(503, "Tạm thời không đọc được hồ sơ. Vui lòng thử lại.") from None

    def get_saved_cv(self, cv_id, headers):
        url = settings.USER_SERVICE_URL.rstrip("/") + USER_PATH + f"/cvs/{cv_id}/content"
        buffer = bytearray()
        try:
            with self.client.stream("GET", url, headers=headers) as response:
                if response.status_code == 404:
                    raise HTTPException(404, "Không tìm thấy tệp CV trong kho lưu trữ. Vui lòng tải lại CV.")
                response.raise_for_status()
                for chunk in response.iter_bytes():
                    buffer.extend(chunk)
                    if len(buffer) > MAX_PDF_BYTES:
                        raise HTTPException(413, "CV vượt quá dung lượng tối đa 5 MB.")
        except httpx.HTTPError:
            raise HTTPException(503, "Tạm thời không đọc được CV. Vui lòng thử lại.") from None
        return read_pdf(bytes(buffer))

    def match(self, context, headers, source, cv_id=None, text="", pdf=None, expanded=False):
        summary = profile_text(context.get("profile")) if source in ("homepage", "profile") else ""
        notes = professional_text(text)
        cvs = context.get("cvs") or []
        selected = next((cv for cv in cvs if cv["cvId"] == cv_id), None)
        if source == "saved_cv" and not selected:
            raise HTTPException(404, "Không tìm thấy CV trong tài khoản của bạn.")
        if source == "homepage" and not cv_id and len(cvs) == 1:
            selected = cvs[0]
        if source not in ("homepage", "saved_cv"):
            selected = None

        cv_version = [selected["cvId"], selected["updatedAt"]] if selected else None
        pdf_hash = hashlib.sha256(pdf).hexdigest() if pdf is not None else None
        key = self.cache_key(context["userId"], summary, notes, cv_version, pdf_hash)
        limit = 6 if source == "homepage" and not expanded else 24
        ranked = self.read_cache(key)
        if ranked is None:
            if selected:
                try:
                    cv_text = self.get_saved_cv(selected["cvId"], headers)
                    if summary:
                        summary = f"{summary[:4000]} {cv_text[:8000]}"
                    else:
                        summary = cv_text
                except HTTPException:
                    if source != "homepage":
                        raise
                    key = self.cache_key(context["userId"], summary, notes, None, None)
                    ranked = self.read_cache(key)
            if pdf is not None:
                summary = read_pdf(pdf)
            resume = " ".join(filter(None, (notes, summary)))[:MAX_TEXT]
            if len(resume) < 10:
                if source == "homepage":
                    return []
                raise HTTPException(422, "Hãy bổ sung kỹ năng, kinh nghiệm hoặc chọn một CV có nội dung.")
        if ranked is None:
            if not self.inference_slots.acquire(timeout=8):
                raise HTTPException(503, "Dịch vụ đang xử lý nhiều yêu cầu. Vui lòng thử lại.")
            try:
                ranked = self.service.recommend(resume, top_k=50, top_n=50)
            except Exception as error:
                logger.warning("Recommendation unavailable (%s)", type(error).__name__)
                raise HTTPException(503, "Gợi ý việc làm tạm thời không khả dụng.") from None
            finally:
                self.inference_slots.release()
            if ranked:
                self.write_cache(key, ranked)

        try:
            cards = self.catalog.cards([str(item["jobId"]) for item in ranked if item.get("jobId")])
        except (httpx.HTTPError, ValueError, KeyError):
            raise HTTPException(503, "Tạm thời không tải được thông tin việc làm.") from None
        jobs = [
            {**cards[str(item["jobId"])], "matchScore": item["score"]}
            for item in ranked
            if str(item.get("jobId")) in cards
        ]
        return jobs[:limit]

    @staticmethod
    def cache_key(user_id, summary, notes, cv_version, pdf_hash):
        payload = json.dumps([summary, notes, cv_version, pdf_hash]).encode()
        digest = hashlib.sha256(payload).hexdigest()
        return f"jobloria:recommend:v2:{user_id}:{digest}"

    def read_cache(self, key):
        if self.cache is not None:
            try:
                value = self.cache.get(key)
                return json.loads(value) if value else None
            except (RedisError, ValueError):
                pass
        return None

    def write_cache(self, key, rankings):
        if self.cache is not None:
            try:
                self.cache.setex(key, 300, json.dumps(rankings))
            except RedisError:
                pass
