"""Embed the two docking camera resolutions in the templates shipped to TRMNL."""

from base64 import b64encode
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
PLATES = {
    "LUNA CITY": "luna",
    "MARS COLONY": "mars",
    "EUROPA LANDING": "europa",
    "TITAN RESEARCH": "titan",
    "COLONY ARK": "ark",
    "SHUTTLE CARRIER": "carrier",
    "HIGHPORT": "highport",
}
BEGIN = "{% comment %}Begin embedded docking photographs{% endcomment %}"
END = "{% comment %}End embedded docking photographs{% endcomment %}"


def photo_template(name: str, width: int, quality: int, work: Path) -> str:
    lines = ['{% template terminal_' + name + '_dock_photo %}', '{%- case target -%}']
    for target, file in PLATES.items():
        png, avif = work / "plate.png", work / "plate.avif"
        subprocess.run([
            "magick", str(ROOT / "artwork" / "docking" / f"{file}.jpg"),
            "-resize", f"{width}x{width * 6 // 7}!", "-colorspace", "Gray",
            "-level", "1%,99%,1.12", "-depth", "8", "-strip", str(png),
        ], check=True)
        subprocess.run([
            "avifenc", "--speed", "5", "--yuv", "400", "--qcolor", str(quality),
            str(png), str(avif),
        ], check=True, stdout=subprocess.DEVNULL)
        lines.extend(["{%- when '" + target + "' -%}", b64encode(avif.read_bytes()).decode("ascii")])
    return "\n".join([*lines, "{%- endcase -%}", "{% endtemplate %}"])


def main() -> None:
    # Full screens get the larger photographs. Compact sizes share one smaller set.
    updates: dict[Path, str] = {}
    with TemporaryDirectory() as tmp:
        for layout, name, width, quality in [("full", "full", 616, 23), ("shared", "compact", 350, 20)]:
            dest = ROOT / "src" / f"{layout}.liquid"
            before, remainder = dest.read_text().split(BEGIN)
            _, after = remainder.split(END)
            block = photo_template(name, width, quality, Path(tmp))
            updated = before + BEGIN + "\n" + block + "\n" + END + after
            size = len(updated.encode("utf-8"))
            if size > 100_000:
                raise ValueError(f"{dest.name} exceeds the TRMNL import limit at {size:,} bytes")
            updates[dest] = updated
    for dest, content in updates.items():
        dest.write_text(content)
        print(f"{dest.name}: {len(content.encode('utf-8')):,} bytes")


if __name__ == "__main__":
    main()
