"""The admin session: one signed cookie shared by /api/admin (the admin panel) and /api/cv (the CV page)."""

import hmac
import logging
import secrets

from starlette.requests import Request

from app.config import ADMIN_PASSWORD, ADMIN_USERNAME, SECRET_KEY

log = logging.getLogger(__name__)

SESSION_SECRET = SECRET_KEY
if not SESSION_SECRET:
    log.warning("SECRET_KEY is not set; using a random key, admin sessions reset on restart")
    SESSION_SECRET = secrets.token_urlsafe(32)
# Keyword arguments for Starlette's SessionMiddleware; every app reading the session must use the same ones.
SESSION_OPTIONS = {"secret_key": SESSION_SECRET, "https_only": False, "same_site": "lax"}


def check_credentials(username: str, password: str) -> bool:
    if not (ADMIN_USERNAME and ADMIN_PASSWORD):
        log.error("ADMIN_USERNAME / ADMIN_PASSWORD are not set; admin login is disabled")
        return False
    user_ok = hmac.compare_digest(username.encode(), ADMIN_USERNAME.encode())
    pass_ok = hmac.compare_digest(password.encode(), ADMIN_PASSWORD.encode())
    return user_ok and pass_ok


def is_admin(request: Request) -> bool:
    return bool(request.session.get("admin"))
