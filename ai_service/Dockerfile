FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# model_manager.py iki ust klasore cikip "ai_service/models" yolunu ariyor
WORKDIR /app/ai_service

COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

COPY main.py model_manager.py predictor.py ./

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]