import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from starlette.types import ASGIApp, Receive, Scope, Send

from app import api, commits, github, images, kofi, supporters
from app.cv import cv_app
from app.admin_api import app as admin_api
from app.config import SUPPORTERS_CORS_ORIGINS, UPLOAD_DIR

logging.basicConfig(level=logging.INFO)


class PathCORSMiddleware:
    """CORSMiddleware applied only to paths under `prefix`, so the rest of the API stays same-origin."""

    def __init__(self, app: ASGIApp, prefix: str, **cors_options) -> None:
        self.app = app
        self.prefix = prefix
        self.cors = CORSMiddleware(app, **cors_options)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and scope["path"].startswith(self.prefix):
            await self.cors(scope, receive, send)
        else:
            await self.app(scope, receive, send)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    tasks = [asyncio.create_task(github.refresh_loop()), asyncio.create_task(commits.refresh_loop())]
    yield
    for task in tasks:
        task.cancel()


app = FastAPI(
    title="stella-profile API",
    lifespan=lifespan,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
)
app.add_middleware(
    PathCORSMiddleware,
    prefix="/api/supporters/",
    allow_origins=SUPPORTERS_CORS_ORIGINS,
    allow_methods=["GET"],
    allow_credentials=False,
)

app.include_router(api.router)
app.include_router(commits.router)
app.include_router(supporters.router)
app.include_router(kofi.router)
app.include_router(images.router)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
app.mount("/api/cv", cv_app)
# The admin panel itself is a page of the React app (src/admin), served by nginx at /admin.
app.mount("/api/admin", admin_api)
