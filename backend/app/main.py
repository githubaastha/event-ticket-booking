from fastapi import FastAPI

from app.routers import admin, auth

app = FastAPI()

app.include_router(auth.router)
app.include_router(admin.router)


@app.get("/health")
def health_check():
    return {"status": "ok"}