# Lightweight Python image
FROM python:3.12-slim

WORKDIR /

# Copy requirements and install
COPY . .
RUN pip install -r requirements.txt

# Expose Flask default port
EXPOSE 5000

# Run
ENV PYTHONUNBUFFERED=1
CMD ["python3", "app.py"]
