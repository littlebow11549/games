"""Export lighter PDFs while preserving the font resources for every page."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import fitz


def export_mobile(source, target):
    with TemporaryDirectory(dir=target.parent) as temp:
        compressed = Path(temp) / "images.pdf"
        output = Path(temp) / "mobile.pdf"
        with fitz.open(source) as doc:
            doc.rewrite_images(dpi_threshold=125, dpi_target=108, quality=80)
            doc.save(compressed, garbage=3, deflate=True)

        with fitz.open(source) as original, fitz.open(compressed) as mobile:
            # Image rewriting can clear or misdirect the R/B font references
            # on text-only pages. Resolve them against the surviving font objects.
            fonts = {(f[3], f[4]): f[0] for page in mobile for f in page.get_fonts()}
            for page, ref in zip(mobile, original, strict=True):
                for font in ref.get_fonts():
                    resource = f"Resources/Font/{font[4]}"
                    value = f"{fonts[font[3], font[4]]} 0 R"
                    if mobile.xref_get_key(page.xref, resource) != ("xref", value):
                        mobile.xref_set_key(page.xref, resource, value)
            # Retain the exact pixels in user-approved visual references, including on mobile.
            root = Path(__file__).resolve().parent
            manifest = json.loads((root / "visual-book.json").read_text(encoding="utf-8"))
            references = {
                entry["title"]: asset["file"]
                for entry in manifest["pages"]
                if (asset := manifest["assets"].get(entry.get("asset"), {})).get("user_reference")
            }
            for _, title, number in mobile.get_toc():
                if title in references:
                    page = mobile[number - 1]
                    images = page.get_images()
                    if len(images) != 1:
                        raise ValueError(f"Expected one reference image on page {number}.")
                    page.replace_image(images[0][0], filename=str(root.parents[1] / references[title]))
            mobile.save(output, garbage=3, deflate=True)
            with fitz.open(output) as check:
                assert original.get_toc() == check.get_toc()
                for ref, page in zip(original, check, strict=True):
                    assert ref.get_text().split() == page.get_text().split(), page.number
                    assert len(ref.get_links()) == len(page.get_links()), page.number
        output.replace(target)


if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    for name, slug in [("character_dossiers", "characters"), ("visual_setting_book", "artbook")]:
        export_mobile(root / f"endless_war_{name}_v2.pdf", root / "downloads" / f"{slug}-mobile.pdf")
