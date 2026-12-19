"""Smaller copies of the site's images, made on first request and cached on disk.

    GET /img/<width>.webp?src=<image>   a still image at most <width> px wide
        &ar=<w/h>                       ...first cropped around its centre to that aspect ratio, for
                                        object-fit: cover boxes (a portrait box showing a landscape
                                        photo would otherwise need a far wider image to stay sharp)
    GET /img/<width>.mp4?src=<image>    an animated GIF as a muted H.264 video (often 10-30x smaller)

`src` is what the content uses: an upload (/uploads/...), an image bundled with the frontend
(/projects/..., fetched from nginx at SITE_INTERNAL_URL), or an https URL on IMAGE_PROXY_HOSTS.
Images are only ever shrunk, never enlarged. Anything that can't be converted is a 404, and the
frontend then falls back to the original src.
"""

import asyncio
import hashlib
import io
import logging
import os
import shutil
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path, PurePosixPath

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
from PIL import Image, ImageOps

from app.config import IMAGE_CACHE_DIR, IMAGE_PROXY_HOSTS, SITE_INTERNAL_URL, UPLOAD_DIR

log = logging.getLogger(__name__)

router = APIRouter(tags=["images"])

# A fixed set, so nobody can fill the cache with every width from 1 to 10000.
WIDTHS = {320, 480, 640, 960, 1280, 1920}
MEDIA_TYPES = {"webp": "image/webp", "mp4": "video/mp4"}
SOURCE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif"}
MAX_SOURCE_BYTES = 40 * 1024 * 1024
# Fetched (non-upload) sources are re-checked after this long; uploads are keyed by mtime instead.
REMOTE_TTL_SECONDS = 7 * 24 * 3600
# Bump to regenerate every cached file after changing the encoding settings below.
VERSION = "2"
CACHE_CONTROL = "public, max-age=604800"

CACHE_DIR = Path(IMAGE_CACHE_DIR)
UPLOAD_ROOT = Path(UPLOAD_DIR).resolve()

# Converting a GIF takes a second or two of CPU; don't run many at once, or the same one twice.
_convert_slots = asyncio.Semaphore(2)
_key_locks: dict[str, asyncio.Lock] = {}


class NotConvertible(Exception):
    pass


def _ffmpeg() -> str | None:
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:  # not installed, or no binary for this platform
        return None


FFMPEG = _ffmpeg()


# ─── Where the original comes from ──────────────────────────────────────────

def _resolve(src: str) -> Path | str:
    """A local Path for uploads, otherwise the URL to fetch. 404s for anything not allowed."""
    if src.startswith("/uploads/"):
        rel = urllib.parse.unquote(src.removeprefix("/uploads/").split("?", 1)[0])
        path = (UPLOAD_ROOT / rel).resolve()
        if not path.is_relative_to(UPLOAD_ROOT) or not path.is_file():
            raise HTTPException(404, "No such upload")
        return path

    if src.startswith("/") and not src.startswith("//"):
        path = PurePosixPath(urllib.parse.unquote(src.split("?", 1)[0]))
        if ".." in path.parts or path.suffix.lower() not in SOURCE_EXTENSIONS:
            raise HTTPException(404, "Not an image path")
        if path.parts[1:2] in (("api",), ("admin",), ("img",)):
            raise HTTPException(404, "Not an image path")
        return SITE_INTERNAL_URL + urllib.parse.quote(str(path))

    parsed = urllib.parse.urlsplit(src)
    if parsed.scheme == "https" and (parsed.hostname or "").lower() in IMAGE_PROXY_HOSTS:
        return src
    raise HTTPException(404, "Image host not allowed")


def _read_source(source: Path | str) -> bytes:
    if isinstance(source, Path):
        if source.stat().st_size > MAX_SOURCE_BYTES:
            raise NotConvertible("source too large")
        return source.read_bytes()
    req = urllib.request.Request(source, headers={"User-Agent": "image-resizer/1.0"})
    with urllib.request.urlopen(req, timeout=20) as res:
        data = res.read(MAX_SOURCE_BYTES + 1)
    if len(data) > MAX_SOURCE_BYTES:
        raise NotConvertible("source too large")
    return data


# ─── Converting ─────────────────────────────────────────────────────────────

def _fit(size: tuple[int, int], width: int) -> tuple[int, int]:
    w, h = size
    if w <= width:
        return size
    return width, max(1, round(h * width / w))


def _flatten_mode(im: Image.Image) -> Image.Image:
    has_alpha = im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info
    return im.convert("RGBA" if has_alpha else "RGB")


def _crop_to(im: Image.Image, aspect: float) -> Image.Image:
    """The centre of `im` at width/height == aspect, like object-fit: cover does."""
    w, h = im.size
    if w / h > aspect:
        cw = max(1, round(h * aspect))
        left = (w - cw) // 2
        return im.crop((left, 0, left + cw, h))
    ch = max(1, round(w / aspect))
    top = (h - ch) // 2
    return im.crop((0, top, w, top + ch))


def _to_webp(data: bytes, width: int, aspect: float | None = None) -> bytes:
    im = Image.open(io.BytesIO(data))
    if getattr(im, "is_animated", False):
        # Animated WebP needs every frame in memory and is still several times bigger than the
        # MP4; GIFs go through /img/<w>.mp4, and the frontend shows the original if that fails.
        raise NotConvertible("animated; use .mp4")
    im = _flatten_mode(ImageOps.exif_transpose(im))
    if aspect:
        im = _crop_to(im, aspect)
    size = _fit(im.size, width)
    if size != im.size:
        im = im.resize(size, Image.Resampling.LANCZOS, reducing_gap=3.0)
    out = io.BytesIO()
    im.save(out, "WEBP", quality=80, method=6)
    return out.getvalue()


def _to_mp4(data: bytes, width: int) -> bytes:
    if FFMPEG is None:
        raise NotConvertible("ffmpeg not available")
    if not getattr(Image.open(io.BytesIO(data)), "is_animated", False):
        raise NotConvertible("not animated")
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "in", Path(tmp) / "out.mp4"
        src.write_bytes(data)
        # yuv420p (what every browser plays) needs even dimensions.
        scale = f"scale='trunc(min({width},iw)/2)*2':-2:flags=lanczos,format=yuv420p"
        result = subprocess.run(
            [FFMPEG, "-nostdin", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src),
             "-vf", scale, "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "24",
             "-movflags", "+faststart", str(dst)],
            capture_output=True, timeout=180,
        )
        if result.returncode != 0 or not dst.exists():
            raise NotConvertible(result.stderr.decode(errors="replace")[-500:])
        return dst.read_bytes()


def _build(source: Path | str, width: int, fmt: str, aspect: float | None, target: Path) -> None:
    data = _read_source(source)
    try:
        encoded = _to_mp4(data, width) if fmt == "mp4" else _to_webp(data, width, aspect)
    except NotConvertible:
        raise
    except Exception as e:  # not an image Pillow can read, truncated file, ...
        raise NotConvertible(repr(e)) from e
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix(f".{os.getpid()}.tmp")
    tmp.write_bytes(encoded)
    os.replace(tmp, target)


def _cache_path(src: str, source: Path | str, width: int, fmt: str, aspect: float | None) -> Path:
    key = f"{VERSION}|{src}|{width}|{fmt}|{aspect}"
    if isinstance(source, Path):
        st = source.stat()
        key += f"|{st.st_mtime_ns}|{st.st_size}"
    digest = hashlib.sha256(key.encode()).hexdigest()
    return CACHE_DIR / digest[:2] / f"{digest}.{fmt}"


def _is_fresh(path: Path, local: bool) -> bool:
    try:
        age = time.time() - path.stat().st_mtime
    except FileNotFoundError:
        return False
    return local or age < REMOTE_TTL_SECONDS


async def _convert(src: str, source: Path | str, width: int, fmt: str, aspect: float | None, target: Path) -> None:
    try:
        async with _convert_slots:
            await asyncio.to_thread(_build, source, width, fmt, aspect, target)
    except (NotConvertible, urllib.error.URLError, OSError, subprocess.TimeoutExpired) as e:
        if target.exists():  # a stale copy beats nothing while the source is down
            return
        log.info("Can't make /img/%s.%s for %s: %s", width, fmt, src, e)
        raise HTTPException(404, "Can't convert this image", headers={"Cache-Control": "no-store"}) from e


@router.get("/img/{width}.{fmt}")
async def image(
    width: int,
    fmt: str,
    src: str = Query(..., max_length=2048),
    ar: float | None = Query(None, ge=0.25, le=4),
) -> FileResponse:
    if width not in WIDTHS or fmt not in MEDIA_TYPES:
        raise HTTPException(404)
    # Two decimals is plenty, and keeps the number of cached variants small.
    aspect = round(ar, 2) if ar and fmt == "webp" else None
    source = _resolve(src)
    target = _cache_path(src, source, width, fmt, aspect)
    local = isinstance(source, Path)

    if not _is_fresh(target, local):
        key = str(target)
        lock = _key_locks.setdefault(key, asyncio.Lock())
        try:
            async with lock:
                if not _is_fresh(target, local):
                    await _convert(src, source, width, fmt, aspect, target)
        finally:
            if not lock.locked():
                _key_locks.pop(key, None)

    return FileResponse(target, media_type=MEDIA_TYPES[fmt], headers={"Cache-Control": CACHE_CONTROL})
