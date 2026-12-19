import os
from pathlib import Path


def _required(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"Environment variable {name} is required")
    return value


DATABASE_URL = _required("DATABASE_URL")
UPLOAD_DIR = os.environ.get("UPLOAD_DIR") or str(Path(__file__).resolve().parent.parent / "uploads")

# Resized/re-encoded images served at /img/ (see app/images.py)
IMAGE_CACHE_DIR = os.environ.get("IMAGE_CACHE_DIR") or str(Path(__file__).resolve().parent.parent / "cache" / "img")
# Where the backend fetches images bundled with the frontend (/projects/..., /selfies/...):
# the nginx container, by its compose service name.
SITE_INTERNAL_URL = os.environ.get("SITE_INTERNAL_URL", "http://app").rstrip("/")
# External hosts whose images /img/ may fetch and shrink (https only)
IMAGE_PROXY_HOSTS = {
    h.strip().lower()
    for h in os.environ.get(
        "IMAGE_PROXY_HOSTS",
        "raw.githubusercontent.com,user-images.githubusercontent.com,storage.ko-fi.com,i.imgur.com",
    ).split(",")
    if h.strip()
}

ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")
SECRET_KEY = os.environ.get("SECRET_KEY", "")

KOFI_VERIFICATION_TOKEN = os.environ.get("KOFI_VERIFICATION_TOKEN", "")
KOFI_CURRENCY = os.environ.get("KOFI_CURRENCY", "").upper()

SUPPORTERS_CORS_ORIGINS = [
    o.strip() for o in os.environ.get("SUPPORTERS_CORS_ORIGINS", "*").split(",") if o.strip()
]

# Optional: raises the GitHub API limit from 60 to 5000 requests/hour
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "")
GITHUB_STARS_REFRESH_MINUTES = max(1, int(os.environ.get("GITHUB_STARS_REFRESH_MINUTES", "60")))

# Commit graph (/api/commits). GitHub needs GITHUB_TOKEN too (GraphQL won't work without
# one); use a token for GITHUB_USERNAME's own account to include private-repo commits.
GITHUB_USERNAME = os.environ.get("GITHUB_USERNAME", "")
GITLAB_USERNAME = os.environ.get("GITLAB_USERNAME", "")
# Optional: a read_api token for GITLAB_USERNAME includes pushes to private projects
GITLAB_TOKEN = os.environ.get("GITLAB_TOKEN", "")
GITLAB_URL = os.environ.get("GITLAB_URL", "https://gitlab.com").rstrip("/")
COMMITS_REFRESH_MINUTES = max(1, int(os.environ.get("COMMITS_REFRESH_MINUTES", "60")))
