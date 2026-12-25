FROM python:3.12-slim AS builder

WORKDIR /build
COPY requirements.txt .

RUN pip wheel --no-cache-dir --wheel-dir /wheels -r requirements.txt


FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOME=/home/imageflow

WORKDIR /app

RUN groupadd --system imageflow && \
    useradd --system --gid imageflow --home-dir /home/imageflow imageflow && \
    mkdir -p /home/imageflow/.aws /app/uploads /app/processed && \
    chown -R imageflow:imageflow /home/imageflow /app

COPY --from=builder /wheels /wheels
COPY requirements.txt .

RUN pip install --no-cache-dir --no-index --find-links=/wheels -r requirements.txt && \
    rm -rf /wheels

COPY --chown=imageflow:imageflow . .

USER imageflow

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/health', timeout=3)"]

CMD ["gunicorn", "--workers", "2", "--bind", "0.0.0.0:5000", "run:app"]
