"""`/api/cv`: the private data behind the admin-only /cv page.

`GET /api/cv/session` is 200 for a logged-in admin, 401 otherwise. nginx uses it to gate /cv, and the page
reads the private CV fields (photo, legal name, employers) from it. `PUT /api/cv/options` saves the page's settings.
"""

from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.sessions import SessionMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.routing import Route

from app.auth import SESSION_OPTIONS, is_admin
from app.db import SessionLocal
from app.models import Education, Experience, Personal, Project

# The generator's settings are its URL query string; anything near this long isn't one.
MAX_CV_OPTIONS = 20_000


def _points(text: str | None) -> list[str]:
    return [line.strip() for line in (text or "").splitlines() if line.strip()]


async def _cv_session(request: Request) -> Response:
    if not is_admin(request):
        return Response(status_code=401)
    with SessionLocal() as session:
        row = session.execute(
            select(Personal.photo_cv, Personal.legal_name, Personal.cv_profile, Personal.phone, Personal.cv_options)
            .order_by(Personal.id)
        ).first()
        jobs = session.scalars(
            select(Experience).options(selectinload(Experience.projects)).order_by(Experience.position, Experience.id)
        ).all()
        schools = session.scalars(select(Education).order_by(Education.position, Education.id)).all()
        projects = session.execute(select(Project.title, Project.cv_description, Project.secret)).all()
        # /api/content's experience and education lists plus the private /cv details, so the sheet renders from these.
        experience = [
            {
                "id": e.id, "year": e.year, "role": e.role, "company": e.company, "desc": e.description,
                "employer": e.cv_company or None,
                "points": _points(e.cv_points),
                # Titles, as the page matches projects from /api/content.
                "projects": [p.title for p in e.projects],
            }
            for e in jobs
        ]
        education = [
            {
                "years": e.years, "org": e.org, "degree": e.degree, "certification": e.certification,
                "points": _points(e.cv_points),
            }
            for e in schools
        ]
        # Keyed by title, as the page matches projects from /api/content. A confidential project
        # only ever shows its public blurb, so its private description never leaves the database.
        project_descriptions = {
            title: description.strip() for title, description, secret in projects
            if description and description.strip() and not secret
        }
    photo_cv, legal_name, cv_profile, phone, cv_options = row or (None, None, None, None, None)
    return JSONResponse(
        {
            "photoCv": photo_cv or None, "legalName": legal_name or None,
            "profile": (cv_profile or "").strip() or None, "phone": (phone or "").strip() or None,
            "experience": experience, "education": education, "projectDescriptions": project_descriptions,
            "savedOptions": cv_options,
        },
        headers={"Cache-Control": "no-store"},
    )


async def _cv_save_options(request: Request) -> Response:
    """`PUT /api/cv/options` with {"query": "..."}: keeps the /cv settings for next time."""
    if not is_admin(request):
        return Response(status_code=401)
    try:
        query = (await request.json()).get("query")
    except (ValueError, AttributeError):
        query = None
    if not isinstance(query, str) or len(query) > MAX_CV_OPTIONS:
        return Response(status_code=422)
    with SessionLocal() as session, session.begin():
        session.execute(update(Personal).values(cv_options=query))
    return Response(status_code=204)


cv_app = Starlette(
    routes=[Route("/session", _cv_session), Route("/options", _cv_save_options, methods=["PUT"])],
    middleware=[Middleware(SessionMiddleware, **SESSION_OPTIONS)],
)
