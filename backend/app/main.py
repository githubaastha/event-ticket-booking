from fastapi import FastAPI

from app.routers import admin, auth, bookings, events

app = FastAPI()

app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)
app.include_router(bookings.me_router)
app.include_router(admin.router)


@app.get("/health")
def health_check():
    return {"status": "ok"}