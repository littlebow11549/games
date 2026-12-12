"""Assemble the native three-beat combat boards from the fifteen portrait paintings."""
import csv
from hashlib import sha256
from pathlib import Path

from PIL import Image, ImageOps

GAME = Path(__file__).resolve().parents[2]
CONCEPT = GAME / "assets/source/pic/concept"
BEATS = ("grapple", "knockback", "clash")
# Keep the hydra's rightmost face and all nine necks inside the final composition.
STAGES = {"02": (.79, .94, .89), "03": (.5, .5, .5), "04": (.5, .5, .5),
          "05": (.5, .5, .5), "06": (.5, .5, .5)}
PANELS = ((0, 850), (855, 1705), (1710, 2560))


def record(file, role, image):
    return file.relative_to(GAME), role, image.width, image.height, sha256(file.read_bytes()).hexdigest()


def main():
    entries = []
    for stage, centers in STAGES.items():
        board = Image.new("RGB", (2560, 1440), "#152029")
        for beat, center, (left, right) in zip(BEATS, centers, PANELS):
            path = CONCEPT / "ar043-poses" / f"{stage}_{beat}.png"
            with Image.open(path) as raw:
                assert raw.width >= right-left and raw.height >= board.height
                entries.append(record(path, beat, raw))
                panel = ImageOps.fit(raw.convert("RGB"), (right-left, board.height),
                                     Image.Resampling.LANCZOS, centering=(center, .5))
                board.paste(panel, (left, 0))
        output = CONCEPT / f"endless_war_kaiju{stage}_poses_v1.png"
        board.save(output, compress_level=7)
        entries.append(record(output, "three poses", board))
    with (GAME / "assets/records/endless_war_ar043_poses_v1.csv").open("w", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(("path", "beat", "width", "height", "sha256"))
        writer.writerows(entries)


if __name__ == "__main__":
    main()
