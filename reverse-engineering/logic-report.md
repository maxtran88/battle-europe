# Battle Europe DOS logic and display

Personal-use analysis, 17 December 2026.

## Video mode and rendering

- **High confidence — `TITLE.EXE` uses 320×200, 256-color indexed VGA in the VGA path.** At `1000:0ea5` it sets width `0x140` and height `0xc8`; at `1000:0eba` it builds 200 scanline offsets with a `0x140`-byte stride. It stores framebuffer segment `A000h` at `1000:0e96` and requests BIOS `INT 10h AX=0013h` at `1000:0f09–0f0c`. The initializer also implements a separate mode-06h branch at `1000:0f99` and `1000:0fda`. The VGA path uses a 64,000-byte staging buffer (`0x0fa0` DOS paragraphs at `1000:0e9c`).
- **High confidence — `TANK.EXE` keeps the 320×200 VGA timing and switches to four-plane addressing.** The entry to its graphics setup at `1000:82ea` builds row offsets of `0x50` bytes per plane. At `1000:8eec–8efd` it sets BIOS mode `13h`, clears Sequencer register 4's chain-4 bit, and sets the bit that disables odd/even addressing. At `1000:8f2f–8f42` it changes CRTC address mode via registers `14h` and `17h`; this sequence leaves the visible timing registers at their mode-13h values. The page clear at `1000:8356–8364` writes `0x1f40` words with all four planes enabled, exactly `80 × 200` bytes per plane. This is a Mode X-style layout at 320×200. The traced graphics setup reaches the legacy VGA BIOS and VGA ports. [VGA Hardware register reference](https://wiki.osdev.org/VGA_Hardware)
- **High confidence — gameplay blits and page flips in VGA memory.** The table at `TANK.EXE` file offset `0x120c2` contains `A000h`, `A400h`, `A800h`, `AC00h`. At `1000:836e–839f` the routine indexes the table and writes the CRTC start-address registers `0Ch/0Dh` at port `3D4h`. Call sites include `1000:47ef` and `1000:48bf`. At `1000:8f44–8f64` a blitter uses VGA write mode 1, `REP MOVSB`, and a stride of 80. The `1000:8f93–8fbc` sprite path rotates the plane mask and skips a caller-supplied transparent index.
- **High confidence — the palette is programmable and drives fades.** `TANK.PAL` is 768 bytes, all values at most 63. `TANK.EXE` opens it through the `1000:0703` caller and loads 256 RGB entries through BIOS `INT 10h AX=1012h` at `1000:6a6f–6a77`. `TITLE.EXE` does the same at `1000:0e45–0e50`; it also writes the DAC at `1000:2c89–2c8d`. The fade paths use DAC ports `3C8h/3C9h`. `DARK.PAL` is a separate 256-byte file; its exact role was not traced.
- **High confidence for timing primitives, unresolved for measured frame rate.** Both binaries can wait across VGA vertical retrace by polling bit 3 of port `3DAh` (`TITLE.EXE 1000:2cb1`, `TANK.EXE 1000:98b6`). The sampled callers use it in palette effects. The title checks DOS console input during an animation at `1000:0423`; its timed wait at `1000:046b–0498` repeats BIOS `INT 1Ah AH=00h` until `0x12` ticks have elapsed, about one second, or input arrives. Both binaries have PIT channel 0 and `INT 08h` handlers in audio code (for example `TANK.EXE 1000:9fbf–9fcd` and `1000:a00d–a045`). The gameplay page-flip routine itself has no retrace wait. The gameplay update rate and its sensitivity to emulated CPU speed remain unmeasured.

## Executables and analysis method

**REA MCP tools were not available in this Codex session.** The configured server points to a Node executable and an REA entry point that were both missing at their registered paths. Used the already-installed **Ghidra 12.2** headless MZ loader in `x86:LE:16:Real Mode`, checked results with `file`, `strings`, and targeted reads of the extracted files. No target code ran during static analysis. Addresses below and above use Ghidra's load segment `1000h`. For addresses in `1000:xxxx`, add the MZ header length to `xxxx` to get the file offset. Offsets explicitly labeled file offsets are zero-based.

| Binary | Bytes | MZ header and relocations | Compiler evidence |
| --- | ---: | --- | --- |
| `TANK.EXE` | 104,106 | Header `0xf0` bytes, 51 relocations, initial `CS:IP=0000:0000` relative to image | `Borland C++ - Copyright 1991 Borland Intl.` at file offset `0xf224` |
| `TITLE.EXE` | 52,792 | Header `0x200` bytes, 31 relocations, initial `CS:IP=0000:0000` relative to image | Same runtime banner at file offset `0x5ac4` |

Both are 16-bit real-mode DOS MZ executables. The Borland runtime attribution is high confidence. The exact compiler version, build flags, and mix of C, C++, and assembly are unknown. DOS file access and interrupt-vector management use `INT 21h`; BIOS video, clock, and keyboard access use `INT 10h`, `1Ah`, and `16h`. There is no modern import table in these MZ images.

## Input and audio

- **High confidence — keyboard, mouse, and joystick code.** `TANK.EXE 1000:9424–9445` replaces the IRQ1/`INT 09h` vector. Its ISR at `1000:9483` reads scan codes at port `60h` (`1000:949f`), tracks press/release state (`1000:94c3–94eb`), and queues translated keypresses. There are mouse reset, bounds, and event callbacks through `INT 33h` at `1000:905d–9084` and `1000:90b9–90bc`, and game-port reads at `1000:6d8c` and `1000:6e85` (`201h`). The title's main flow polls console status through its helper at `1000:472f–4740`; the binary also contains BIOS keyboard and DOS mouse routines. The complete binding map and controller calibration were not validated in play.
- **High confidence — there are both AdLib FM and MIDI music paths.** The title passes `TITLE.MUS` and `TITLE.SND` to `1000:3ed8` at `1000:0309–0313`. `TANK.EXE` references `WAR1.MUS`/`.SND` at file offsets `0xf619`/`0xf623`, and passes `OPTION.MUS`/`.SND` from `1000:1e07–1e0e`. The FM loader reads a `0x46`-byte `.MUS` header (`TITLE.EXE 1000:3f11–3f16`, `TANK.EXE 1000:a707–a70c`); all six files have an event data length at `0x2a` equal to file size minus `0x46`. All six `.SND` banks have a six-byte header, nine-byte instrument names, and 56-byte timbre records. OPL detection uses `388h` (for example `TANK.EXE 1000:a5fe–a601`). The alternate loader explicitly rewrites the filename extension to `MID` (`TITLE.EXE 1000:3c00–3c12`, `TANK.EXE 1000:a3f6–a408`) and the driver accesses MPU-401 ports `330h/331h`. All six `.MID` files are Standard MIDI format 1, two tracks, 240 ticks per quarter note. [AdPlug MUS documentation](https://github.com/adplug/adplug/blob/master/doc/libadplug.texi), [AdLib timbre bank format](https://moddingwiki.shikadi.net/wiki/AdLib_Timbre_Bank_Format)
- **High confidence for sample formats, medium for playback routing.** The extensionless `HBOMB` and `TANKBOMB` start with `Creative Voice File` and carry VOC version 1.10. `TANK.EXE` loads both at `1000:07c6–0824`. `TITLE.EXE` contains the strings `CT-VOICE` and `Creative Sound Blaster Card` at file offsets `0x5103` and `0x510c`. The static evidence establishes FM, MPU-401, and sampled sound code or assets. It does not establish the default driver selected in DOSBox, the exact MIDI instrument target, or which effects are audible in gameplay.

## Assets, maps, and persistence

| Files | Evidence and confidence |
| --- | --- |
| `TANK.PAT`, `LAYMAP.PAT` | **High.** `TANK.EXE 1000:5f63–5f87` and `1000:606a–6090` read a little-endian 16-bit record count followed by `count + 1` 32-bit offsets. At `1000:5fbf–600d` the loader seeks to an indexed start and reads the difference to the next offset. Counts are 360 and 912 respectively. The first offsets are `0x05a6` and `0x0e46`, and the last offsets equal the respective file lengths. The internal sprite/tile records remain partially decoded. |
| `.GDV` and `.ICV` | **High for container indexing.** `TANK.EXE 1000:8838` and `1000:8907` append the respective extensions and read a `0x200`-byte directory. The loader indexes eight-byte `(offset, length)` entries, seeks to the stored offset, then reads/decodes the block (`1000:886f–88ed`, `1000:893e–8980`). For example, `EURMAP.GDV` starts with a 512-byte directory and blocks `(512, 22139)` and `(22651, 22895)`; `OPTMENU.ICV` has 14 populated entries. The decoder at `1000:8ab6–8cfb` uses variable-length dictionary indices up to 12 bits, consistent with an LZW-family scheme. `TANKTITL.GDV` and `BATTLE.ICV` lack the ordinary 512-byte directory; the title has a different loader path at `1000:0c82` and `1000:1f63`. Its complete record format remains unknown. |
| `LAYMAP`, `.ADJ`, `.IDX`, `.BLD`, `.INF`, `.MOV` | **High for selected loader sizes.** At `TANK.EXE 1000:351c–3605` the engine seeks by a common map index and reads `0x400`, `0x800`, `0x200`, and `0x100` bytes respectively from `LAYMAP`, `.ADJ`, `.IDX` and `.BLD`. The 256-byte `.IDX` blocks contain 16-bit values passed to the `LAYMAP.PAT` loader from `1000:3614–3619`. `LAYMAP`, `.IDX`, and `.BLD` each contain 20 blocks at those strides; `.ADJ` contains one full block. `.INF` is referenced at `1000:070e`. The `.MOV` role, special handling of `.ADJ`, and meanings of individual map fields are unresolved. |
| `FAME.LST` | **High.** Its two filename strings are at file offsets `0xf839` and `0xf84e`. The high-score routine reads ten records at `1000:0f10–0f5a`: ten name/glyph bytes and one little-endian 16-bit score per record. At `1000:0f7e` it compares the candidate score with stored entries. Enter (`0x0d`) confirms the qualifying name-entry flow at `1000:139d`; the jump at `1000:1443` leads to the write. The same file is reopened at `1000:16f1–16f6` and all ten records are rewritten at `1000:170d–173b` using the `INT 21h AH=40h` write wrapper. The seeded file is exactly 120 bytes. No second writable save file was established in this pass. |

## Constants

| Value | Meaning | Evidence |
| --- | --- | --- |
| `13h`, `320 × 200`, `8 bpp` | BIOS VGA mode and native indexed image | `TITLE.EXE 1000:0ea5–0f0c`; `TANK.EXE 1000:8eec` |
| `A000h`, `0x50`, `0x1f40` | VGA base segment, 80 bytes per planar row, 8,000 words per plane in a page | `TANK.EXE 1000:82f9`, `1000:8361`, `1000:8f20` |
| `3C4h`, `3D4h`, `3DAh` bit 3 | Plane control, page-start index port, retrace status | `TANK.EXE 1000:8ef1`, `1000:8388`, `1000:98b8–98be` |
| `3C8h`, `3C9h`, `256 × 3` | VGA palette DAC index, RGB data, palette size | `TITLE.EXE 1000:2c89–2c8d`, `TANK.PAL` size |
| `0x12` BIOS ticks | Title wait of about one second | `TITLE.EXE 1000:0495` |
| `388h`, `330h/331h`, `0x46` | FM port, MPU-401 data/status, AdLib MUS header length | `TANK.EXE 1000:a5fe`, `1000:a5e2–a5f3`, `1000:a707` |
| `10 × (10 + 2) = 120` | High-score table bytes | `TANK.EXE 1000:170d–173b`, `FAME.LST` size |

## Display profile and verification

The installer now requests fullscreen OpenGL with the `sharp` shader, enabled aspect correction, and vertical integer scaling. That displays the 320×200 VGA image with the intended 4:3 proportions. Correcting the pixel aspect ratio can require a fractional horizontal scale. `window_size = 1280x960` sets the windowed fallback size. Use **Option+Enter** to toggle fullscreen. The installed 0.83.1 config help documents all these values, and `--list-shaders` lists `interpolation/sharp`. The CPU and audio settings were kept at their existing values. [DOSBox Staging 0.83 display and window](https://www.dosbox-staging.org/0.83/manual/graphics/display-and-window/), [shaders](https://www.dosbox-staging.org/0.83/manual/graphics/rendering/shaders/), [aspect and scaling](https://www.dosbox-staging.org/0.83/manual/graphics/rendering/aspect-ratios-and-scaling/)

Installer syntax passed `bash -n`. An isolated first install and rerun preserved a modified `FAME.LST` byte-for-byte while restoring a removed `BATTLE.ICV`. `unzip -n` leaves all existing archive-named files in place; it can fill missing files but will not replace installed assets on a future update.

The native arm64 DOSBox Staging 0.83.1 process loaded the generated test profile, then exited with status 134 before reaching DOS: `SDL: Failed to init SDL video and timer: The video driver did not add any displays`. There is no runtime screenshot, host display resolution, or visual confirmation from this session. The local desktop command `bash ./cai-battle-europe.command` from the project regenerates the installed profile and launches the game. For a windowed start after that, use `/opt/homebrew/bin/dosbox-staging --conf "$HOME/Games/battle-europe.conf" --set fullscreen=off`. [DOSBox Staging 0.83 command-line reference](https://www.dosbox-staging.org/0.83/manual/using-dosbox-staging/command-line/)

## Open questions

- The title screen and active gameplay still need a local desktop capture to confirm the framebuffer and rendered sizes, image sharpness, fullscreen behavior, and playability. `Cmd+F5` with `--set 'default_image_capture_formats=raw rendered'` yields a native and a post-shader PNG. [DOSBox Staging 0.83 capture guide](https://www.dosbox-staging.org/0.83/manual/using-dosbox-staging/capture/)
- The exact gameplay frame/update cadence, full resource schemas, controller bindings, active sound-device branch, and whether any game progress beyond the high-score table can be saved remain unresolved.
- Score writes were established statically. The installer preservation check used a modified fixture; a newly earned score has yet to be checked across actual gameplay and an installer rerun.

## Archive inventory and extracted files

The 733,340-byte ZIP passed `unzip -t` and contains 49 files totaling 1,578,823 uncompressed bytes. The ZIP contains three DOS executables, one DOS batch file, six MIDI tracks, six AdLib music files, six timbre banks, two VOC effects, and 25 other data files including the high-score table. `PLAY.BAT` calls `TITLE`, then `TANK`; its `README` invocation is commented out. The installation previously overwrote the high-score seed and regenerated the per-game config on every run. The generated config is still refreshed on each run. The archive listing also records every member created under `reverse-engineering/extracted/`.

```text
Archive:  battle-europe.zip
  Length      Date    Time    Name
---------  ---------- -----   ----
     3203  09-02-1993 08:56   BATTLE.ICV
      256  07-14-1993 02:41   DARK.PAL
    45546  08-14-1993 21:57   EURMAP.GDV
      120  09-02-1993 05:08   FAME.LST
    14936  07-31-1993 22:20   FLY.ICV
     5888  08-31-1993 06:26   HBOMB
    20480  08-31-1993 07:55   LAYMAP
     2048  08-15-1993 03:15   LAYMAP.ADJ
     5120  08-31-1993 07:55   LAYMAP.BLD
    10240  08-31-1993 07:55   LAYMAP.IDX
     1000  08-24-1993 02:05   LAYMAP.INF
     4352  07-09-1993 22:36   LAYMAP.MOV
   643395  09-01-1993 00:58   LAYMAP.PAT
    35595  08-28-1993 23:18   LOSE.GDV
    17250  08-17-1993 04:18   MAPCEL.ICV
     9559  08-27-1993 01:50   OPTION.ICV
     1790  08-25-1993 20:17   OPTION.MID
     1273  08-28-1993 07:40   OPTION.MUS
      461  08-28-1993 07:40   OPTION.SND
    53236  08-26-1993 03:04   OPTMENU.ICV
       46  12-25-2007 06:06   PLAY.BAT
    15456  08-07-1993 10:00   README.EXE
      602  08-29-1993 21:42   SYSTEM0.FNT
      802  08-29-1993 21:42   SYSTEM1.FNT
   104106  08-07-1993 10:00   TANK.EXE
      768  03-18-1993 03:36   TANK.PAL
   160783  09-01-1993 02:14   TANK.PAT
     5919  08-31-1993 06:17   TANKBOMB
    41600  09-01-1993 22:35   TANKPIC1
    41600  09-01-1993 22:39   TANKPIC2
    29912  09-02-1993 04:45   TANKTITL.GDV
    52792  09-02-1993 05:42   TITLE.EXE
     6536  08-25-1993 20:08   TITLE.MID
     8361  08-28-1993 07:39   TITLE.MUS
      851  08-28-1993 07:39   TITLE.SND
    25632  08-27-1993 01:59   WALL.GDV
    10745  08-25-1993 20:19   WAR1.MID
    11248  08-28-1993 07:42   WAR1.MUS
      591  08-28-1993 07:42   WAR1.SND
    13059  08-25-1993 19:59   WAR2.MID
    17821  09-01-1993 07:50   WAR2.MUS
      916  09-01-1993 07:50   WAR2.SND
    17428  08-25-1993 20:13   WAR3.MID
    14699  08-28-1993 07:41   WAR3.MUS
      786  08-28-1993 07:41   WAR3.SND
    11018  08-25-1993 19:55   WAR4.MID
    12338  08-28-1993 07:41   WAR4.MUS
      591  08-28-1993 07:41   WAR4.SND
    96069  08-28-1993 02:53   WIN.GDV
---------                     -------
  1578823                     49 files
```
