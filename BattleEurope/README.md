# Battle Europe

Open `BattleEurope.html` directly, or use the GitHub Pages copy built at `../docs/index.html`. Both are self-contained and work without asset downloads.

Choose **SINGLE** or **MULTI**, then **NEW GAME** and **ALLIES/GERMAN**. Each mode also offers **PASSWORD** to select a starting level. A passcode starts a fresh economy; it does not restore a saved match. **HELP** explains real item icons, effects and controls. Esc/Back returns to the caller.

| Action | SINGLE | MULTI P1 | MULTI P2 |
| --- | --- | --- | --- |
| Move | WASD or arrows | WASD | Arrows or numpad 8/4/2/6 |
| Fire | Space or Ctrl | Space or F | Enter, NumpadEnter, Num0 or Backslash |
| Airstrike | Alt, Shift or X | Q or E | Slash or NumpadDecimal |
| Pause/back | Esc | Esc | Esc |

MULTI: each player presses their fire key or clicks READY, then both release controls to start. Enter confirms menus and only fires P2 in active gameplay. Three spare lives each, friendly fire off, personal upgrades/buffs, shared score and three shared airstrikes per level. One player can continue after the other is eliminated. An eliminated partner returns at the next cleared level with zero spares. If neither player is active and paid replacements remain blocked for 90 unfrozen ticks, the team loses with “No safe respawn.”

The camera fits both tanks. Separate HUD panels show HP, armor level, spare lives, personal effects and pickup feedback; freeze/gate/AIR are shared. Widely separated tanks become smaller to stay visible. Pause/HELP stop the simulation. N toggles smoothing, F8 toggles input diagnostics, F9 downloads the playtest log (Fn+F8/F9 on some Macs).

Press a key, click or tap to start audio. The pause menu has independent **MUSIC** and **SOUND** switches and a **MUTE** switch for both. [Audio sources and mix](remake-prototype/AUDIO.md)

Actual keyboard rollover is hardware-dependent. If simultaneous keys disappear, try P1 F instead of Space, and P2 Backslash/numpad instead of Enter. No software filter can reconstruct keys the keyboard never reports. Physical two-player keyboard validation is still required.

## Upgrade tiers

Each faction uses distinct original art for tiers 0–4. HP maxima are **1, 1, 2, 2, 3**. Each tier increase restores full HP; pickups already at tier 4 give bonus credit without healing. Tier 4 fires 2-damage shells; POW produces 4-damage new shots at every tier. Upgrades carry across levels and reset on death; each pickup adds +5 to the level-clear bonus, including capped pickups. In MULTI these upgrades and healing belong to the collector.

See the [tier sprite sheet](TANK-UPGRADE-TIERS.png) and [binary evidence and verification limits](UPGRADE-EVIDENCE.md).

## Build and publish

From this folder:

```sh
python3 remake-prototype/tools/make_single_file.py
```

This refreshes `BattleEurope.html`, `../docs/index.html` and `../docs/.nojekyll`. GitHub Pages setup is documented in the [repository README](../README.md#publish-with-github-pages-yourself). The game is served at the published site's root. No commit or push is performed by the build.

Scores and logs stay in browser localStorage, with separate solo/team scoreboards and no online synchronization. Local-file and hosted origins have separate storage. F9 exports the current and, when available, prior session; schema 2 identifies player/run/life. F9 is diagnostic export, not a game save.

`remake-prototype.zip` contains the source and standalone HTML. Tests are dependency-free Node scripts in `remake-prototype/tests`; the original-data audit reads `../reverse-engineering/extracted`. The installer/DOSBox version and English patch are separate from this HTML remake. Approved transparent shell art now distinguishes damage 1 (26×8 px), damage 2 fire ring (38×12 px), and damage 4 POW comet (54×18 px), rotated along each barrel axis. Firing and damage logic are unchanged. See the [shell comparison](SHELL-TYPE-COMPARISON.png) and [tank firing render](TANK-FIRING-COMET.png).

Shell alignment has been corrected for every tier/faction/heading, including firing while moving. See the [measured before/after report and diagnostic frames](SHELL-ALIGNMENT.md).
