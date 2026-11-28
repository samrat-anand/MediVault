from fastapi import APIRouter

from app.api.routes import auth, health, profile

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(profile.router)
