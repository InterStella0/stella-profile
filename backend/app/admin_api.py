"""`/api/admin`: the JSON API behind the admin panel (src/admin), for a logged-in admin only.

Every list model is a "resource" with the same five routes:

    GET    /resources/{name}           all rows, in site order
    POST   /resources/{name}           create (appended to the end of its group)
    PATCH  /resources/{name}/{id}      change only the fields sent
    DELETE /resources/{name}/{id}
    PUT    /resources/{name}/order     {"ids": [...]}: positions follow that order

Changes need an `X-Requested-With: admin` header, which a cross-site form can't send.
"""

import asyncio
import enum
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import PurePosixPath
from typing import Annotated, Any

from fastapi import Body, Depends, FastAPI, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel, BeforeValidator, Field, StringConstraints, ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload
from starlette.datastructures import UploadFile as StarletteUploadFile
from starlette.middleware.sessions import SessionMiddleware

from app import github
from app.auth import SESSION_OPTIONS, check_credentials, is_admin
from app.config import ADMIN_USERNAME
from app.db import SessionLocal, get_session
from app.models import (
    Activity,
    Decoration,
    DecorationPage,
    Education,
    Experience,
    Hobby,
    HobbyIcon,
    Language,
    Media,
    Personal,
    Project,
    ProjectStatus,
    RatedSkill,
    RatedSkillCategory,
    SkillLevel,
    SkillTag,
    SkillTagCategory,
    SocialKey,
    SocialLink,
    Supporter,
    SupporterSource,
    storage,
)
from app.supporters import invalidate_cache

# What the site can show in an <img>; nginx caps request bodies at 20 MB anyway.
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg"}
MAX_IMAGE_BYTES = 20 * 1024 * 1024


# ─── Auth ────────────────────────────────────────────────────────────────────

def require_header(request: Request) -> None:
    if request.method not in ("GET", "HEAD") and request.headers.get("x-requested-with") != "admin":
        raise HTTPException(403, "Missing X-Requested-With header")


def require_admin(request: Request) -> None:
    if not is_admin(request):
        raise HTTPException(401, "Not logged in")
    require_header(request)


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(SessionMiddleware, **SESSION_OPTIONS)
Admin = Depends(require_admin)


class LoginIn(BaseModel):
    username: str
    password: str


@app.post("/login", status_code=204, dependencies=[Depends(require_header)])
async def login(body: LoginIn, request: Request) -> None:
    if not check_credentials(body.username, body.password):
        await asyncio.sleep(0.5)  # slows down guessing a little
        raise HTTPException(401, "Wrong username or password")
    request.session["admin"] = True


@app.post("/logout", status_code=204, dependencies=[Depends(require_header)])
def logout(request: Request) -> None:
    request.session.clear()


def _options(e: type[enum.Enum]) -> list[str]:
    return [m.value for m in e]


@app.get("/session", dependencies=[Admin])
def session_info() -> dict[str, Any]:
    """Who is logged in, plus the choices for every dropdown in the panel."""
    return {
        "username": ADMIN_USERNAME,
        "enums": {
            "socialKey": _options(SocialKey),
            "skillTagCategory": _options(SkillTagCategory),
            "ratedSkillCategory": _options(RatedSkillCategory),
            "skillLevel": _options(SkillLevel),
            "hobbyIcon": _options(HobbyIcon),
            "decorationPage": _options(DecorationPage),
            "projectStatus": _options(ProjectStatus),
        },
        "maxImageBytes": MAX_IMAGE_BYTES,
        "imageExtensions": sorted(IMAGE_EXTENSIONS),
    }


# ─── Field types ─────────────────────────────────────────────────────────────

def _blank_to_none(value: Any) -> Any:
    return None if isinstance(value, str) and not value.strip() else value


def Req(max_length: int | None = None) -> Any:
    """A required string: trimmed, not empty."""
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length)]


def Opt(max_length: int | None = None) -> Any:
    """An optional string: blank is stored as NULL."""
    inner = Annotated[str, StringConstraints(strip_whitespace=True, max_length=max_length)]
    return Annotated[inner | None, BeforeValidator(_blank_to_none)]


Item = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class SocialLinkIn(BaseModel):
    key: SocialKey
    label: Req(200)
    href: Req(500)


class EducationIn(BaseModel):
    years: Req(100)
    org: Req(300)
    degree: Req(300)
    certification: bool = False
    cv_points: Opt()


class ExperienceIn(BaseModel):
    year: Req(100)
    role: Req(200)
    company: Opt(200)
    description: Req()
    cv_company: Opt(200)
    cv_points: Opt()
    project_ids: list[int] = []


class ActivityIn(BaseModel):
    year: Req(100)
    event: Req(300)
    role: Req(300)


class SkillTagIn(BaseModel):
    category: SkillTagCategory
    name: Req(100)


class RatedSkillIn(BaseModel):
    category: RatedSkillCategory
    name: Req(100)
    level: SkillLevel
    percent: int = Field(ge=0, le=100)


class LanguageIn(BaseModel):
    name: Req(100)
    level: Req(100)


class HobbyIn(BaseModel):
    icon: HobbyIcon
    label: Req(100)


class ProjectIn(BaseModel):
    title: Req(300)
    year: int = Field(ge=1900, le=2200)
    images: list[Item] = []
    blurb: Req()
    link: Opt(500)
    github: Opt(500)
    secret: bool = False
    tags: list[Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]] = []
    status: ProjectStatus = ProjectStatus.active
    highlight: bool = False
    cv_description: Opt()
    experience_id: int | None = None


class DecorationIn(BaseModel):
    page: DecorationPage
    src: Req(500)
    x: float = Field(ge=-50, le=150)
    y: float = Field(ge=-50, le=150)
    rotate: float = Field(default=0, ge=-360, le=360)
    scale: float = Field(default=1, gt=0, le=10)


class SupporterIn(BaseModel):
    name: Req(200)
    amount: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    created_at: datetime | None = None
    message: Opt()
    hidden: bool = False


class PersonalIn(BaseModel):
    name: Req(200)
    legal_name: Opt(200)
    tagline: Req(300)
    photo_hero: Req(500)
    photo_about: Req(500)
    photo_cv: Opt(500)
    bio: Req()
    long_bio: Req()
    cv_profile: Opt()
    dob: Req(100)
    nationality: Req(100)
    location: Opt(200)
    email: Opt(200)
    phone: Opt(50)


def _friendly(err: dict) -> str:
    """Pydantic's error, in words for the form."""
    kind, ctx = err["type"], err.get("ctx") or {}
    if kind == "missing" or (kind == "string_too_short" and ctx.get("min_length") == 1):
        return "Required"
    if kind == "string_too_long":
        return f"Too long (at most {ctx.get('max_length')} characters)"
    if kind in ("int_parsing", "float_parsing", "decimal_parsing", "int_from_float"):
        return "Must be a number"
    if kind == "enum":
        return f"Pick one of: {ctx.get('expected')}"
    return err["msg"].removeprefix("Value error, ")


def _validate(schema: type[BaseModel], data: Any) -> BaseModel:
    try:
        return schema.model_validate(data)
    except ValidationError as exc:
        fields = {}
        for err in exc.errors():
            key = str(err["loc"][0]) if err["loc"] else "_"
            fields.setdefault(key, _friendly(err))
        raise HTTPException(422, {"message": "Some fields need fixing", "fields": fields}) from exc


def _jsonable(value: Any) -> Any:
    if isinstance(value, enum.Enum):
        return value.value
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, datetime):
        return value.isoformat()
    return value


# ─── Resources ───────────────────────────────────────────────────────────────

@dataclass(frozen=True)
class Resource:
    model: type
    schema: type[BaseModel]
    order_by: Callable[[], tuple]
    positioned: bool = True
    # Rows are ordered within each value of this column (e.g. a skill's category).
    group: str | None = None
    # Schema fields that aren't columns (handled by before_save and extra).
    virtual: frozenset[str] = frozenset()
    load: tuple = ()
    # Read-only fields added to each row.
    extra: Callable[[Any], dict] | None = None
    # (session, row, values, created): may edit `values` before they are set on the row.
    before_save: Callable[[Session, Any, dict, bool], None] | None = None
    # (row, changed field names, created), after the commit.
    after_save: Callable[[Any, set[str], bool], None] | None = None
    after_delete: Callable[[Any], None] | None = None
    columns: tuple[str, ...] = field(init=False)

    def __post_init__(self) -> None:
        object.__setattr__(self, "columns", tuple(f for f in self.schema.model_fields if f not in self.virtual))

    def serialize(self, row: Any) -> dict[str, Any]:
        out: dict[str, Any] = {"id": row.id}
        if self.positioned:
            out["position"] = row.position
        out.update({name: _jsonable(getattr(row, name)) for name in self.columns})
        if self.extra:
            out.update({k: _jsonable(v) for k, v in self.extra(row).items()})
        return out


def _positioned(model) -> Callable[[], tuple]:
    return lambda: (model.position, model.id)


def _experience_before(session: Session, row: Experience, values: dict, created: bool) -> None:
    if "project_ids" in values:
        ids = values.pop("project_ids")
        row.projects = list(session.scalars(select(Project).where(Project.id.in_(ids)))) if ids else []


def _project_before(session: Session, row: Project, values: dict, created: bool) -> None:
    exp_id = values.get("experience_id")
    if exp_id is not None and session.get(Experience, exp_id) is None:
        raise HTTPException(422, {"message": "That job no longer exists", "fields": {"experience_id": "Not found"}})
    if "tags" in values:
        values["tags"] = list(dict.fromkeys(values["tags"]))  # drop repeats, keep order


def _project_after(row: Project, changed: set[str], created: bool) -> None:
    # Fetch the star count for a new/changed repo link without waiting for the next cycle.
    if created or "github" in changed:
        github.refresh_one(row.id)


def _supporter_before(session: Session, row: Supporter, values: dict, created: bool) -> None:
    if created:
        row.source = SupporterSource.manual
    # Amount and time come from Ko-fi for its payments.
    if row.source == SupporterSource.kofi:
        values.pop("amount", None)
        values.pop("created_at", None)
        return
    if "amount" in values:
        row.currency = "USD" if values["amount"] is not None else None
    if values.get("created_at") is None:
        values.pop("created_at", None)  # keep the existing time (or the default, on create)
    elif values["created_at"].tzinfo is None:
        values["created_at"] = values["created_at"].replace(tzinfo=timezone.utc)


RESOURCES: dict[str, Resource] = {
    "social-links": Resource(SocialLink, SocialLinkIn, _positioned(SocialLink)),
    "education": Resource(Education, EducationIn, _positioned(Education)),
    "experience": Resource(
        Experience, ExperienceIn, _positioned(Experience),
        virtual=frozenset({"project_ids"}), load=(selectinload(Experience.projects),),
        extra=lambda e: {"project_ids": [p.id for p in e.projects]},
        before_save=_experience_before,
    ),
    "activities": Resource(Activity, ActivityIn, _positioned(Activity)),
    "skill-tags": Resource(SkillTag, SkillTagIn, _positioned(SkillTag), group="category"),
    "rated-skills": Resource(RatedSkill, RatedSkillIn, _positioned(RatedSkill), group="category"),
    "languages": Resource(Language, LanguageIn, _positioned(Language)),
    "hobbies": Resource(Hobby, HobbyIn, _positioned(Hobby)),
    "projects": Resource(
        Project, ProjectIn, _positioned(Project),
        extra=lambda p: {"github_stars": p.github_stars},
        before_save=_project_before, after_save=_project_after,
    ),
    "decorations": Resource(Decoration, DecorationIn, _positioned(Decoration), group="page"),
    "supporters": Resource(
        Supporter, SupporterIn, lambda: (Supporter.created_at.desc(), Supporter.id.desc()), positioned=False,
        extra=lambda s: {"source": s.source, "type": s.type, "currency": s.currency, "is_public": s.is_public},
        before_save=_supporter_before,
        after_save=lambda *_: invalidate_cache(), after_delete=lambda _: invalidate_cache(),
    ),
}


def _resource(name: str) -> Resource:
    res = RESOURCES.get(name)
    if res is None:
        raise HTTPException(404, f"No such resource: {name}")
    return res


def _get_row(session: Session, res: Resource, row_id: int) -> Any:
    row = session.scalars(select(res.model).where(res.model.id == row_id).options(*res.load)).first()
    if row is None:
        raise HTTPException(404, "Not found (it may have been deleted)")
    return row


def _save(session: Session, res: Resource, row: Any, values: dict, created: bool) -> dict:
    changed = set(values)
    values = dict(values)
    if res.before_save:
        res.before_save(session, row, values, created)
    for name, value in values.items():
        setattr(row, name, value)
    if created:
        if res.positioned:
            last = select(func.max(res.model.position))
            if res.group:
                last = last.where(getattr(res.model, res.group) == getattr(row, res.group))
            row.position = (session.scalar(last) or 0) + 1
        session.add(row)
    session.commit()
    if res.after_save:
        res.after_save(row, changed, created)
    session.expire_all()
    return res.serialize(_get_row(session, res, row.id))


class OrderIn(BaseModel):
    ids: list[int]


@app.get("/resources/{name}", dependencies=[Admin])
def list_rows(name: str, session: Session = Depends(get_session)) -> list[dict]:
    res = _resource(name)
    rows = session.scalars(select(res.model).options(*res.load).order_by(*res.order_by())).all()
    return [res.serialize(r) for r in rows]


@app.post("/resources/{name}", status_code=201, dependencies=[Admin])
def create_row(name: str, body: dict = Body(...), session: Session = Depends(get_session)) -> dict:
    res = _resource(name)
    data = _validate(res.schema, body)
    return _save(session, res, res.model(), data.model_dump(), created=True)


@app.put("/resources/{name}/order", status_code=204, dependencies=[Admin])
def reorder(name: str, body: OrderIn, session: Session = Depends(get_session)) -> None:
    res = _resource(name)
    if not res.positioned:
        raise HTTPException(400, "This list has no order")
    rows = {r.id: r for r in session.scalars(select(res.model).where(res.model.id.in_(body.ids)))}
    for position, row_id in enumerate(body.ids):
        if row_id in rows:
            rows[row_id].position = position
    session.commit()


@app.patch("/resources/{name}/{row_id}", dependencies=[Admin])
def update_row(name: str, row_id: int, body: dict = Body(...), session: Session = Depends(get_session)) -> dict:
    res = _resource(name)
    row = _get_row(session, res, row_id)
    # Validate the whole row with the changes applied, then set only the fields that were sent.
    merged = _validate(res.schema, {**res.serialize(row), **body}).model_dump()
    return _save(session, res, row, {k: merged[k] for k in body if k in merged}, created=False)


@app.delete("/resources/{name}/{row_id}", status_code=204, dependencies=[Admin])
def delete_row(name: str, row_id: int, session: Session = Depends(get_session)) -> None:
    res = _resource(name)
    row = _get_row(session, res, row_id)
    session.delete(row)
    session.commit()
    if res.after_delete:
        res.after_delete(row)


# ─── Personal (a single row) ─────────────────────────────────────────────────

PERSONAL_FIELDS = tuple(PersonalIn.model_fields)


def _personal_out(row: Personal | None) -> dict | None:
    return None if row is None else {"id": row.id, **{f: getattr(row, f) for f in PERSONAL_FIELDS}}


@app.get("/personal", dependencies=[Admin])
def get_personal(session: Session = Depends(get_session)) -> dict | None:
    return _personal_out(session.scalars(select(Personal).order_by(Personal.id)).first())


@app.put("/personal", dependencies=[Admin])
def put_personal(body: dict = Body(...), session: Session = Depends(get_session)) -> dict | None:
    row = session.scalars(select(Personal).order_by(Personal.id)).first()
    current = _personal_out(row) or {}
    data = _validate(PersonalIn, {**current, **body}).model_dump()
    if row is None:
        row = Personal()
        session.add(row)
    for name in PERSONAL_FIELDS:
        setattr(row, name, data[name])
    session.commit()
    return _personal_out(row)


# ─── Media (uploads) ─────────────────────────────────────────────────────────

def _usage(session: Session) -> dict[str, list[str]]:
    """Where each image URL is used, so the panel can warn before deleting one."""
    used: dict[str, list[str]] = {}

    def add(url: str | None, where: str) -> None:
        if url:
            used.setdefault(url, []).append(where)

    personal = session.scalars(select(Personal).order_by(Personal.id)).first()
    if personal:
        add(personal.photo_hero, "Profile: hero photo")
        add(personal.photo_about, "Profile: about photo")
        add(personal.photo_cv, "Profile: CV photo")
    for title, images in session.execute(select(Project.title, Project.images)):
        for url in images or []:
            add(url, f"Project: {title}")
    for page, src in session.execute(select(Decoration.page, Decoration.src)):
        add(src, f"Decoration: {page.value} page")
    return used


def _media_out(m: Media, used: dict[str, list[str]]) -> dict:
    return {
        "id": m.id, "url": m.url, "name": PurePosixPath(m.file.name).name,
        "uploaded_at": _jsonable(m.uploaded_at), "used_by": used.get(m.url, []),
    }


@app.get("/media", dependencies=[Admin])
def list_media(session: Session = Depends(get_session)) -> list[dict]:
    used = _usage(session)
    rows = session.scalars(select(Media).order_by(Media.uploaded_at.desc(), Media.id.desc())).all()
    return [_media_out(m, used) for m in rows]


def _safe_filename(filename: str, extension: str) -> str:
    # Clean the name before fastapi-storages sees it: it writes the file under a cleaned name but stores
    # the raw one, so "My Shot.png" would be saved as My_Shot.png with a URL that 404s.
    stem = storage.get_name(PurePosixPath(filename).stem.replace("/", " ").replace("\\", " "))
    return f"{stem or 'image'}{extension}"


def _save_media(upload: UploadFile, filename: str) -> dict:
    with SessionLocal() as session:
        media = Media(file=StarletteUploadFile(file=upload.file, filename=filename))
        session.add(media)
        session.commit()
        session.refresh(media)  # reload the saved file name
        return _media_out(media, {})


@app.post("/media", status_code=201, dependencies=[Admin])
async def upload_media(file: UploadFile) -> dict:
    if not file.filename:
        raise HTTPException(400, "No file sent")
    extension = PurePosixPath(file.filename).suffix.lower()
    if extension not in IMAGE_EXTENSIONS:
        raise HTTPException(415, f"Not an image ({', '.join(sorted(IMAGE_EXTENSIONS))})")
    if file.size is not None and file.size > MAX_IMAGE_BYTES:
        raise HTTPException(413, f"Larger than {MAX_IMAGE_BYTES // (1024 * 1024)} MB")
    if file.size == 0:
        raise HTTPException(400, "The file is empty")
    return await asyncio.to_thread(_save_media, file, _safe_filename(file.filename, extension))


@app.delete("/media/{media_id}", status_code=204, dependencies=[Admin])
def delete_media(media_id: int, session: Session = Depends(get_session)) -> Response:
    media = session.get(Media, media_id)
    if media is None:
        raise HTTPException(404, "Not found (it may have been deleted)")
    file = media.file
    session.delete(media)
    session.commit()
    try:
        file.delete()
    except OSError:
        pass  # already gone
    return Response(status_code=204)
