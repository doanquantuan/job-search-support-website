FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY requirements.lock .
RUN pip install --no-cache-dir --require-hashes --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.lock \
    && pip check \
    && useradd --system --uid 10001 --create-home recommend \
    && install -d -o recommend -g recommend /models

RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

COPY --chown=recommend:recommend app ./app
USER recommend

EXPOSE 5006

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "5006"]
