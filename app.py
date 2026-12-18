import hashlib
import re
from functools import lru_cache
from io import BytesIO
from pathlib import Path

from flask import Flask, abort, render_template, send_file
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
app = Flask(__name__)


def catalog():
    works = {}
    for folder in (ROOT, ROOT / "disegni"):
        for path in folder.iterdir():
            if (path.name.startswith(".") or path.is_symlink() or not path.is_file()
                    or path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}
                    or any(ord(c) < 32 for c in path.name)):
                continue
            key = hashlib.sha256(f"{path}:{path.stat().st_mtime_ns}".encode()).hexdigest()[:24]
            works[key] = path
    return works


def work(key):
    return catalog().get(key) or abort(404)


@lru_cache(maxsize=64)
def thumbnail(path, version, size):
    with Image.open(path) as source:
        source.thumbnail((size, size), Image.Resampling.LANCZOS)
        rgba = ImageOps.exif_transpose(source).convert("RGBA")
        canvas = Image.new("RGB", rgba.size, "white")
        canvas.paste(rgba, mask=rgba.getchannel("A"))
        data = BytesIO()
        canvas.save(data, "JPEG", quality=50 if size == 360 else 87)
        return data.getvalue()


@app.get("/")
def gallery():
    def order(item):
        return [int(s) if s.isdigit() else s for s in re.split(r"(\d+)", item[1].name.lower())]
    return render_template("index.html", items=sorted(catalog().items(), key=order))


@app.get("/originale/<key>")
def original(key):
    return send_file(work(key))


@app.get("/miniatura/<key>")
def preview(key):
    return send_file(BytesIO(thumbnail(work(key), key, 1100)), mimetype="image/jpeg", max_age=86400)


if __name__ == "__main__":
    app.run(port=5050)
