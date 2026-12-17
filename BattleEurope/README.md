# Battle Europe

Open `BattleEurope.html` in a browser. It works offline and needs no
server. Choose **Faction**, then select **Allies** or **German**.
Choose **Help** from the main menu or pause menu for every reward's
icon, effect, duration, and controls. Esc or Back returns to that menu.
The HUD shows HP, upgrade level, and active reward countdowns; pickups
show a short confirmation message.

| Key | Action |
| --- | --- |
| Arrow keys or WASD | Move |
| Space or Ctrl | Fire |
| Alt, Shift, or X | Airstrike |
| Esc | Pause or go back |
| N | Toggle smoothing |
| F8 (or Fn+F8) | Toggle the last key pressed (on by default) |
| F9 (or Fn+F9) | Download the playtest log |

After reproducing a bug, press **F9** with the game focused and attach
`battle-europe-log.json` to your report. It includes the previous
session when browser storage is available. A browser may treat the new
HTML path as a separate storage location, so any old logs may not carry
over automatically.

From this folder, rebuild the playable HTML with:

```sh
python3 remake-prototype/tools/make_single_file.py
```

The script writes `BattleEurope.html` back into this folder using the
assets already in the source tree. `remake-prototype.zip` is a source
archive. The tile audit test reads original data from
`../reverse-engineering/extracted` in the project.
