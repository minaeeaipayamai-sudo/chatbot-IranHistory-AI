FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY Backend Backend
COPY Frontend Frontend
WORKDIR /app/Backend
CMD ["sh", "-c", "python init_db.py && exec gunicorn --bind 0.0.0.0:${PORT:-8080} --timeout 120 --access-logfile - app:app"]
