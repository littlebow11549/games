# 20261214a8xiang: 2-2 Xiangliu maze motion

- The official maze uses the unchanged hand-rigged `03_endless_war/assets/runtime/models/beast02.glb`. At nine heads, `js/world/tide-art.js` poses the rig for idle, slither, `xiangliu_headstrike`, `xiangliu_bites`, and `xiangliu_wail`, following the existing combat states and clocks. The QA clip is not played.
- Retains the original sprite for three and six heads, tail, unsupported attacks, down, player behind the boss, and missing or invalid GLB. Tail retains its original warning and damage; existing configuration marks rear facing while the live cone faces forward. No AI, hitbox, damage, telegraph, plot, music, or layered giant-duel changes.
- Local 52-degree landscape and 51-degree portrait WebGL pass: locomotion into warning and impact, legible warning geometry, occlusion, down-to-awaken, phase fallbacks, and a forced GLB 404 (one request and no JS errors). Targeted art/duel/tides tests: 16 passed. No new asset or point spend.
