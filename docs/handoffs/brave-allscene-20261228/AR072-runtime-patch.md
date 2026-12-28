# AR-072 + AR-075 runtime guarded patch

Generated from latest target branch text fetched 2026-12-28. The script **does not fetch, commit, push, deploy**, and wasn't run on APHASEN. It reads and patches these exact 6 files:
- eye-stage.js (9eb4778df1a45b06914c1abfebe89a68bf65245d)
- eye-room.js (8454fc8896c5b6116a0f6c31a3e28e2da16757d8)
- eye-view.js (749e39e88832d42b47ae49576408759e28a8718c)
- campus-stage.js (ade4bb9e9eb67e8231d1657e3f04b6ce7fed5647)
- campus-material.js (4fece5f616ec2e6a89e74be28a9dfab6647b31f0)
- night-atmo.js (shared import query change only).

## Execute on actual target checkout
1. APHASEN, fetch and integrate latest, confirm no conflict. Place integration folder alongside checkout (not inside runtime).
2. `python patch_ar072_runtime.py <checkout> --diff` verifies anchors and Node parse, checks same-URL shared shader import across the game JS; **no writes**.
3. If clean, `python patch_ar072_runtime.py <checkout> --apply`. Installs scene-art-v2.js + scene-atmosphere-v2.js after preflight; refuses if a differing version already exists. All replacements demand exact counts. No other files changed. If source changed, inspect latest and rebase anchors instead of overwriting.
4. Parent separately patches index.html/play.html/js/main.js entry cache-bust all to `20261228sceneart2`; preserve any unrelated recent edits. All modified helper imports use same query, notably shared campus-material in old night-atmo and campus-stage.
5. Parent places new compressed assets at stage-art/scene-art-v2/{textures,atmo}; load plan provided by generated scene-art-v2.
6. Chrome test full stage switches, real entry/boss and no-query vs sceneArt=old; ensure no console errors, WebGL shader errors, texture fetch failures or fallback.

## Changes
- Separate floor UV color source, original tile meters; AR072 takes priority and avoids old detailArt's relief overwriting the authored color. Existing markFloor and 2-2 legacy wet floor remain, new AR075 gloss hook runs by worker.
- Distinct room atlas cells for wall, art, pillar, wainscot, cornice, ceiling, beam, light panel, locker, glass outlook, banner. Rect/wall/ceilings/pillars/props retain positions; only atlas slots and pane UVs adjust. 3-6 forced no-window if new module active, independently of tex toggle. Dark ceiling correction only if beamCeiling defined, i.e. 3-6. 2048×4096 atlas preserves 1024×1536 wall, source files retained; hardware maxTextureSize<4096 uses legacy plan.
- Window uses original pane geometry but deterministic 34% source width per bay, differing horizontal crop; night first north bay can show moon; sunset center kept for first north bay. No duplicate procedural orb. When rollback enabled, old shader uses old position geometry; extra UV attribute unused.
- Wall T10 glow is independent linear sampler, only atlas wall region adds emission; no blending into master albedo.
- Existing geometry and collision unchanged for floor, kerb, court, raised surround, outdoors, cave, campus. Kerb repeats 2.4m; court uses existing lines; grass 4.0m; checker 2.4m; 1-1 original paver/character/model baked atlas protected.
- Authored sky texture contributes directly; no old duplicate moon, stars, color blend or procedural cloud overlay. New bark/foliage/water selectively retained. Runtime map keep/dispose registered.
- Shared model materials replace only unambiguously semantic names under shared/; preserve approved eye-props/ custom assets and unique baked atlas. Original remaining texture stays owned for disposal. Names not securely matched are not altered (test actual prop mapping coverage before declaring all 12 visually used).
- AR075 hook within both stage dress flows; owns layered effects through same keep/own list, updating with current clock. Existing night-atmo and procedural fixtures remain.

## Validation
Node --check 6 patched JS and both new modules: PASS. Guarded fixture apply in isolated /tmp clone successful. All observed shared campus-material imports agree on same query. No official game, physical phone or WebGL/browser validation performed. Source diff in AR072-runtime.diff (last line JSON parse/result). This is a patch draft only.
