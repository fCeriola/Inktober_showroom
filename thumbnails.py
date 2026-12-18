"""Run before publishing new or updated drawings to GitHub Pages."""
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps


def thumbnail(path):
    with Image.open(path) as source:
        source.thumbnail((680, 680), Image.Resampling.LANCZOS)
        image = ImageOps.exif_transpose(source)
        data = BytesIO()
        image.save(data, "WEBP", quality=78, method=5)
        return data.getvalue()


if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    for path in (root / "disegni").rglob("*"):
        if path.is_file() and path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}:
            target = root / "thumbs" / (str(path.relative_to(root)) + ".webp")
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(thumbnail(path))
