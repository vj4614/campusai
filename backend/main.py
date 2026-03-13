from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from config import get_settings

from routers import auth, subjects, files, deadlines, profile, admin


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 CampusAI Backend starting...")
    yield
    print("👋 CampusAI Backend shutting down")


app = FastAPI(
    title="CampusAI API",
    description="Backend for the CampusAI academic organiser",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(subjects.router, prefix="/api/subjects", tags=["subjects"])
app.include_router(files.router, prefix="/api/files", tags=["files"])
app.include_router(deadlines.router, prefix="/api/deadlines", tags=["deadlines"])
app.include_router(profile.router, prefix="/api/profile", tags=["profile"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])


@app.get("/")
async def root():
    return {"status": "ok", "message": "CampusAI API v1.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
