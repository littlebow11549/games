"""Track visual changes and prepare reviewed plates without touching live game assets."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def git(*args):
    return subprocess.check_output(["git", *args], env=dict(os.environ, GIT_NO_LAZY_FETCH="1"))


def changed(game, base):
    # Split renames into removal and addition to retain both sides of a replacement.
    pairs = git("diff", "--name-status", "-z", "--no-ext-diff", "--no-renames",
                base, "--", game).decode().split("\0")
    changes = dict(zip(pairs[1::2], pairs[0::2]))
    for name in git("ls-files", "-z", "--others", "--exclude-standard", "--", game).decode().split("\0"):
        if name:
            changes[name] = "A"
    for path, state in sorted(changes.items()):
        name = Path(path).relative_to(game)
        if name.parts[0] in ("tools", "vendor", "artbook", "node_modules"):
            continue
        if name.suffix.lower() in {
            ".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".svg", ".ktx2", ".hdr", ".exr",
            ".glb", ".gltf", ".fbx", ".obj", ".bin", ".blend", ".atlas", ".psd",
            ".mp4", ".webm", ".mov", ".vtt", ".srt", ".json", ".woff", ".woff2", ".otf", ".ttf",
            ".js", ".mjs", ".ts", ".html", ".css", ".glsl", ".vert", ".frag", ".wgsl"
        }:
            yield str(name), state


def prepare(out, source, page, label, frame):
    if not re.fullmatch(r"[a-z0-9-]+", label) or not isinstance(page, int) or page < 1:
        raise ValueError("圖版編號或頁碼錯誤")
    archive = out / "Archive"
    dest = out / (label + (".png" if frame is not None else source.suffix))
    if dest.is_symlink() or archive.is_symlink():
        raise ValueError("圖版不可使用符號連結")
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        draft = Path(tmp) / dest.name
        if frame is None:
            shutil.copyfile(source, draft)
        else:
            if not isinstance(frame, int) or frame < 0:
                raise ValueError("截幀編號錯誤")
            subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-filter_threads", "1",
                            "-i", source, "-vf", f"select=eq(n\\,{frame})", "-frames:v", "1",
                            "-threads", "1", draft], check=True)
        digest = sha(draft)
        if dest.exists() and sha(dest) != digest:
            archive.mkdir(exist_ok=True)
            backup = archive / (sha(dest) + "-" + dest.name)
            if not backup.exists():
                shutil.copyfile(dest, backup)
            if sha(backup) != sha(dest):
                raise ValueError("封存複驗失敗")
        draft.replace(dest)
    return dict(file=dest.name, page=page, frame=frame, sha256=digest)


def verify_pdf(pdf, folder, rows):
    import fitz  # Optional. Only required for verifying full-book image objects.
    count = 0
    with fitz.open(pdf) as book:
        for row in rows:
            for plate in row.get("plates", []):
                path = folder / plate["file"]
                if sha(path) != plate["sha256"]:
                    raise ValueError(f"圖版雜湊不符 {path}")
                digest = fitz.Pixmap(str(path)).digest
                page = book[plate["page"] - 1]
                if not any(i["digest"] == digest for i in page.get_image_info(hashes=True)):
                    raise ValueError(f'第 {plate["page"]} 頁未找到同像素圖版 {path.name}')
                count += 1
    if not count:
        raise ValueError("沒有核准圖版可驗")
    return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--game", required=True)
    parser.add_argument("--base")
    parser.add_argument("--report", type=Path)
    parser.add_argument("--prepare", type=Path)
    parser.add_argument("--verify-pdf", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    game = args.game
    if not re.fullmatch(r"[0-9]{2}_[a-zA-Z0-9_-]+", game) or not Path(game).is_dir():
        parser.error("請從 repo 根目錄執行並指定遊戲")
    policy = Path(__file__).with_name(game + ".json")
    config = json.loads(policy.read_text()) if policy.exists() else {}
    start = args.base or config.get("base", "HEAD")
    base = git("rev-parse", "--verify", "--end-of-options", start+"^{commit}").decode().strip()
    out = args.prepare
    if out:
        if Path(game).resolve() in [out.resolve(), *out.resolve().parents]:
            parser.error("請用獨立書稿工作區")
        out.mkdir(parents=True, exist_ok=True)
    if args.verify_pdf and not out:
        parser.error("--verify-pdf 需要 --prepare 指定圖版工作區")
    rows = []
    used = set()
    for name, state in changed(game, base):
        source = Path(game) / name
        slot = config.get("slots", {}).get(name, {})
        row = dict(change=state, source=name, note=slot.get("note", "待核對實畫與頁碼"))
        if state == "D":
            row["note"] = "舊版移至備選，重查引用頁"
        elif slot.get("plates"):
            row["sha256"] = sha(source)
            if source.is_symlink() or slot.get("sha256") != row["sha256"]:
                row["note"] = "來源已變，更換規格前先複審"
            else:
                row["note"] = "待版面與總監複核" if out else "待匯入圖版"
                row["pages"] = sorted({p[0] for p in slot["plates"]})
                if out:
                    row["plates"] = []
                    for page, label, frame in slot["plates"]:
                        if label in used:
                            raise ValueError(f"重複圖版 {label}")
                        used.add(label)
                        row["plates"].append(prepare(out, source, page, label, frame))
        print(state, name, row["note"])
        rows.append(row)
    result = dict(game=game, base=base, edition=config.get("edition"), pending=rows)
    if args.verify_pdf:
        if any(config.get("slots", {}).get(r["source"], {}).get("plates") and not r.get("plates") for r in rows):
            raise ValueError("缺少核准來源或校驗不符，不可驗收")
        result["verifiedPlates"] = verify_pdf(args.verify_pdf, out, rows)
    report = args.report or (out / "pending.json" if out else None)
    if report:
        report.parent.mkdir(parents=True, exist_ok=True)
        report.write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n")
    print(f"待核對 {len(rows)} 項")
    return 1 if args.check and rows else 0


if __name__ == "__main__":
    raise SystemExit(main())
