"""Placeholder service. The WorkSphere mobile app talks directly to the live
WorkSphere Express API (see frontend EXPO_PUBLIC_API_URL)."""
from fastapi import FastAPI

app = FastAPI()


@app.get("/api/health")
async def health():
    return {"status": "ok"}
