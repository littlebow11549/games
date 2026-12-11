# en.json length review

Rule: English char count / zh char count > 2.2. Note a CJK glyph is about 2x the width of a Latin glyph, so a ratio of 2.2 is roughly 1.1x visual width; ratio alone overflows less than it seems. Priority = key shown in buttons, HUD, banners and cards at 390px width. Keys are unchanged; suggestions are optional shorter text.

## Priority (button / HUD / banner / card), with suggested short text

| key | zh | en (now) | ratio | short suggestion |
|---|---|---|---|---|
| story.next | 點擊繼續 | Tap to Continue | 3.8 | Tap |
| story.go | 點擊出擊 | Tap to Deploy | 3.3 | Tap to Go |
| set.difficulty | 難度 | Difficulty | 5.0 | Level |
| set.reduce | 減少動態 | Reduce Motion | 3.3 | Less Motion |
| rotate.hint | 請把手機轉回直式 | Rotate your phone back to portrait | 4.3 | Please rotate to portrait |
| hud.meterNotFull | 共鳴值未滿 | Resonance Not Full | 3.6 | Need More |
| hud.perfectDodge | 極限閃避 | Perfect Dodge | 3.3 | Just Dodge |
| hud.nestcore | 異化巢核 | Mutant Nest Core | 4.0 | Nest Core |
| banner.encounter | 遭遇 | Encounter | 4.5 | Contact |
| banner.weak | 弱點露出 | Weak Point Exposed | 4.5 | Weak Spot! |
| banner.weakSub | 破壞巢核！ | Destroy the nest core! | 4.4 | Break the core! |
| grant.floodlight | 管制塔供電：探照燈點亮，車站入口的藤蔓燒開 | Control tower powered: the floodlight is on and the vines at the station entrance burn away | 4.3 | Tower powered: floodlight on, station vines burned |
| obj.11.tower | 前往交通管制塔，恢復車站電源 | Reach the traffic control tower and restore station power | 4.1 | Restore power at the control tower |
| obj.12.awaken | 走近倒地的朱厭，按住互動鍵喚醒牠 | Approach the fallen Zhuyan and hold Interact to wake it | 3.4 | Hold Interact near fallen Zhuyan |
| end.lose | 全滅 | Wiped Out | 4.5 | Defeated |
| death.dot | 腐蝕持續傷害 | Corrosion damage over time | 4.3 | Corrosion DoT |
| bless.title | 精靈祝福　三選一 | Spirit Blessing: Pick 1 of 3 | 3.5 | Pick a Blessing |
| bless.duo | 雙精靈和鳴 | Twin Spirit Harmony | 3.8 | Twin Harmony |
| bless.feathers | 五羽齊鳴：全隊淨化 | Five Feathers Ring: squad purified | 3.8 | Five Feathers: Purify |
| bless.revive | 伏流復活 | Undercurrent Revival | 5.0 | Tide Revival |
| rarity.legendary | 傳說 | Legendary | 4.5 | Epic |
| awaken.prompt | 按住互動鍵喚醒 | Hold Interact to Wake | 3.0 | Hold to Wake |
| awaken.humanity | 人性閃現 | Humanity Flickers | 4.3 | Humanity! |
| od.berserkSub | 自動攻擊，暫時不能放技能 | Auto-attacks; skills disabled for now | 3.1 | Auto-attack, no skills |
| dev.kaiju.rotate | 請轉橫式 | Rotate to landscape | 4.8 | Go Landscape |
| dev.kaiju.ready | 鬥氣對拼準備 | Fighting Spirit Clash: Ready | 4.7 | Spirit Clash: Ready |
| dev.kaiju.clashcard | 鬥氣比拼！ | Fighting Spirit Clash! | 4.4 | Spirit Clash! |
| dev.kaiju.sup_interrupt | 沈霆　打斷 | Shen Ting: Interrupt | 4.0 | Shen Ting: Stun |
| dev.kaiju.clash_win | 取得出手權 | You Strike First | 3.2 | You First |
| dev.kaiju.clash_lose | 巨獸取得出手權 | Kaiju Strikes First | 2.7 | Kaiju First |
| dev.kaiju.clash_tie | 鬥氣相撞 | Fighting Spirits Collide | 6.0 | Spirits Clash |
| dev.kaiju.tell_small | 巨獸小招 | Kaiju Light Attack | 4.5 | Kaiju: Light |
| dev.kaiju.tell_big | 巨獸大招 | Kaiju Heavy Attack | 4.5 | Kaiju: Heavy |
| dev.kaiju.tell_wait | 巨獸蓄勢 | Kaiju Charging | 3.5 | Kaiju: Charging |
| dev.kaiju.cutscene | 過場佔位 | Cutscene Placeholder | 5.0 | Cutscene TBD |

## Other flagged keys (no change needed unless layout test shows overflow)

title (2.8), story.cg01 (3.8), story.cg02 (2.9), boot.failed (2.6), diff.normal (3.0), dev.mode (2.3), dev.jumpBoss (3.0), hud.pause (2.5), hud.opening (2.7), hud.invalid (3.5), act.dodge (2.5), act.switch (3.0), act.ult (2.5), pause.title (3.0), pause.help (2.3), btn.resume (3.0), btn.sortie (3.0), btn.retry (2.5), banner.boss (3.3), banner.unlock (3.0), banner.shard (2.8), grant.valve1 (3.2), grant.valve2 (3.6), grant.card (3.5), obj.11.beast (3.8), obj.11.core (5.3), obj.12.valve1 (3.9), obj.12.valve2 (4.2), obj.12.card (3.8), obj.12.boss (3.8), toast.rest (3.3), toast.supply (2.8), end.unknown (3.5), death.enemy (2.5), bless.replace (3.5), rarity.common (3.0), awaken.downSub (2.9), awaken.done (4.0), awaken.gain (2.2), summon.noTarget (2.8), od.berserk (4.5), dev.kaiju.title (3.1), dev.kaiju.me (3.0), dev.kaiju.small (2.5), dev.kaiju.big (2.5), dev.kaiju.wait (3.0), dev.kaiju.support (3.0), dev.kaiju.sup_shield (2.8), dev.kaiju.sup_delay (2.8), dev.kaiju.sup_ironwall (3.4), dev.kaiju.reflect (3.8), dev.kaiju.berserk (3.5), dev.kaiju.combo (2.8), dev.kaiju.win (3.5), dev.kaiju.lose (3.0), dev.kaiju.retry (3.5), dev.kaiju.btn (3.1)

## Note

Long text (story.cg01, story.cg02, pause.help, obj.*, grant.*) should wrap in multi-line boxes; confirm wrapping in the 390px layout. rarity.legendary suggestion "Epic" would break the zh meaning, so only use it if the badge is too narrow.
