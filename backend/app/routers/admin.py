from fastapi import APIRouter, Depends

from app.dependencies import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/ping")
def ping(_=Depends(require_admin)):
   
    return {"status": "ok"}