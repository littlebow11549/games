#!/usr/bin/env python3
"""Check that every game follows the shared asset layout. Run: python3 tools/check_assets.py

Fails when shipped code loads anything outside assets/runtime, when a literal asset path has no file,
when runtime holds an unknown folder, or when loose media sits outside assets/.
"""
from pathlib import Path
import json, re, sys

ROOT = Path(__file__).resolve().parents[1]
GAMES = ('01_memory_crash', '02_brave_guy', '03_endless_war', '04_idle_party', '05_skybound_riders')
ASSET_DIRS = {'source', 'runtime', 'records', '_alternate'}
RUNTIME_DIRS = {'audio', 'pic', 'video', 'fonts', 'models', 'stage-art'}
MEDIA = {'.png', '.webp', '.jpg', '.jpeg', '.avif', '.gif', '.mp3', '.ogg', '.wav', '.mp4'}
SKIP = {'tools', 'server', 'ops', 'vendor', 'proto', 'artbook', 'admin'}
# Metadata that names masters on purpose, and models announced in code but not delivered yet.
RECORDS = {'asset-list.js', 'character-art-data.js', 'audio-catalog.json', 'art-catalog.json', 'manifest.json'}
PENDING = {'assets/runtime/models/shard.glb', 'assets/runtime/models/key_item.glb'}
PATH = re.compile(r'''((?:\.\./)*(?:0\d_[a-z_]+/)?assets/[^\s"'`?#)\\${}<>*]+\.[a-z0-9]{2,8})(?=["'`?#)\\])''')

problems = []


def shipped(game):
    for path in game.rglob('*'):
        parts = path.relative_to(game).parts
        if path.is_file() and parts[0] not in SKIP and parts[0] != 'assets':
            yield path


for name in GAMES:
    game = ROOT / name
    assets = game / 'assets'
    for child in assets.iterdir():
        if child.is_dir() and child.name not in ASSET_DIRS:
            problems.append(f'{child.relative_to(ROOT)}: unknown assets folder')
    for child in (assets / 'runtime').iterdir():
        if child.is_dir() and child.name not in RUNTIME_DIRS:
            problems.append(f'{child.relative_to(ROOT)}: unknown runtime folder')
    aliases = {}
    registry = game / 'js/asset-paths.js'
    if registry.exists():
        aliases = dict(re.findall(r'^ "([^"]+)": "([^"]+)"', registry.read_text(encoding='utf-8'), re.M))
        for key, value in aliases.items():
            if value.startswith('assets/runtime/') and not (game / value).exists():
                problems.append(f'{registry.relative_to(ROOT)}: {key} -> missing {value}')
    for path in shipped(game):
        rel = path.relative_to(ROOT)
        if path.suffix in MEDIA:
            problems.append(f'{rel}: media outside assets/')
        if path.suffix not in {'.js', '.css', '.html'} or path.name in RECORDS | {'asset-paths.js'}:
            continue
        code = re.sub(r'/\*.*?\*/|^\s*//.*$', '', path.read_text(encoding='utf-8'), flags=re.S | re.M)
        for found in set(PATH.findall(code)):
            key = re.sub(r'^(?:\.\./)+', '', found)
            if re.match(r'assets/(source|records|_alternate)/', key):
                problems.append(f'{rel}: loads {key}')
            elif key not in PENDING and key not in aliases and not any(
                    (base / found).exists() or (base / key).exists() for base in (game, path.parent, ROOT)):
                problems.append(f'{rel}: missing {key}')

for path in ROOT.iterdir():
    if path.suffix in MEDIA:
        problems.append(f'{path.name}: media at repository root')

print('\n'.join(sorted(problems)) or 'Asset layout OK')
sys.exit(bool(problems))
