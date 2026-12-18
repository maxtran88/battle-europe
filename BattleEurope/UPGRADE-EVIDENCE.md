# Fresh player upgrade evidence — 17 December 2026

The sheet [TANK-UPGRADE-TIERS.png](TANK-UPGRADE-TIERS.png) contains all five player tiers for both factions and all four stationary headings. Reproduce from the project root with:

```sh
python3 BattleEurope/remake-prototype/tools/extract_tank_tiers.py
python3 BattleEurope/remake-prototype/tools/make_tier_sheet.py
python3 BattleEurope/remake-prototype/tools/make_single_file.py
```

These scripts use the existing extracted PAT/PAL resources and installed Pillow. The exporter updates player art and tier metadata only; it preserves map, enemy and item data. The span-overlay decoder reproduces the previous Allies record-96 image pixels. No original executable or resource is modified.

## Fresh binary findings

`TANK.EXE` MZ header is 0xf0 bytes. Startup at code offset0 sets DS=0x0f13, giving data file base `0xf0 + 0xf130 = 0xf220`. All code offsets below are relative to loaded code (Ghidra `1000:offset`); add 0xf0 for EXE file offset.

- Code0x36ec..0x3700 (file around0x37dc): tests byte DS:d05e (faction), selects 6 or0, adds word DS:d05a (upgrade), stores AL in DS:d49e. Therefore **d49e=(faction?6:0)+upgrade** is freshly corroborated, not merely copied from supplied formula.
- Sprite arithmetic code0x3d8f..0x3dbe (file0x3e7f..0x3eae) reads d49e, computes x8+x16 = group×24, adds heading[d495]×2, then optionally adds8 when d494 movement state is nonzero, storing d485. The firing-art selection uses an additional16. The sheet intentionally shows the stationary four cardinal frames only.
- Code0x5e2c..0x5e36 reads d485, adds low-nibble phase and constant0x148 (328), then stores selector06de for draw. Existing extraction interprets the common bank as 256 map slots +72 initial TANK.PAT non-tank records. Thus the exported stationary indices are **72+24×group+2×heading**; this also matches the supplied PAT group layout (360 records; 12 groups of24 from72). The renderer arithmetic is fresh traced; a complete fresh reconstruction of the combined resource-bank loader list was not completed, so do not overstate the bank-offset trace as independent full revalidation.
- HP table DS:00c7 is EXE file0xf2e7: `01 01 02 02 03 01 01 01 02 02 03 01`. Groups0–4 and6–10 both yield **1,1,2,2,3**. Group5/11 are separate non-player classes.

## Upgrade healing and cap — decisive result

Code0x3d4f (file0x3e3f) increments word DS:d054 (upgrade pickup count) BEFORE the cap test. Code0x3d5f (file0x3e4f):

```
cmp word [d05a],4
jb  3d69
jmp 3e43       ; exits before increment and HP write at cap
3d69: inc word [d05a]
3d6d: inc byte [d49e]
... choose faction offset6 or0, add [d05a]
3d85: mov al,[bx+00c7]
3d89: mov [d492],al
```

**Actual tier increase reloads current HP d492 to the full tier table value. Capped tier4 pickups still count, but skip HP reload/healing.** This directly contradicts an original-DOS NO-HEAL assertion. The remake follows this verified behavior: full HP on a tier increase, capped bonus only.

## Death reset

Respawn code0x4629 (file0x4719) subtracts upgrade[d05a] from sprite group[d49e], sets upgrade to zero and reloads faction-base HP through table00c7. Tier is lost on death/respawn.

## Stationary PAT records

| Upgrade | Allies group / base record | German group / base record | HP |
|---|---|---|---|
|0|0 /72|6 /216|1|
|1|1 /96|7 /240|1|
|2|2 /120|8 /264|2|
|3|3 /144|9 /288|2|
|4|4 /168|10 /312|3|

For each base, headings Down/Left/Up/Right use offsets0/2/4/6. Old remake static Allies base96 and German base240 are **tier1**, not tier0. Old main renderer selected one of these arrays solely by faction and heading and ignored upgrade for artwork.

No REA connector was callable. For reproducible assembly inspection, the installed LLVM objdump disassembled a temporary ELF32 container of the unchanged MZ load bytes with `--mattr=+16bit-mode --x86-asm-syntax=intel`; file `/tmp/be-tank-code.elf`. This adds an object header only; no target executable was run. Some signed decimal address formatting in objdump is normal 16-bit absolute-address display. Start at instruction boundaries shown above to avoid false instructions from mid-instruction starts.

# Additional fresh binary checks

All three previously outstanding checks are now corroborated by targeted disassembly of the unchanged original `TANK.EXE`. Code addresses are loaded-code offsets (`1000:xxxx` in the prior Ghidra convention); EXE file offset = code offset + `0xf0`.

## POW impact damage — freshly confirmed

At **code0x556e–0x55b6** / **file0x565e–0x56a6**, the enemy-impact path tests word DS:b266 (the POW timer). If nonzero, it reads the projectile byte `[di]`, shifts that value left by one, and subtracts it from enemy HP `[bx+0x15]`, saturating at zero. If the timer is zero, the alternate branch at0x55a0 subtracts `[di]` directly, also saturating at zero.

Relevant instructions:

```
556e cmp word [b266],0
5573 je 55a0
5578 mov al,[bx+15]    ; enemy HP
557d mov dl,[di]       ; projectile type/damage byte
5584 shl dx,1          ; damage *= 2
...
5590 shl dl,1
5592 sub al,dl
...
55a3 mov al,[bx+15]
55aa sub al,[di]       ; ordinary damage
```

The earlier shell creation trace **0x3c60–0x3c77** selects projectile type2 when POW timer b266 is nonzero OR upgrade d05a==4, otherwise1. Combining creation and impact establishes ordinary tiers0–3 damage1, unpowered tier4 damage2, and **new POW shots type2 × impact multiplier2 = damage4**. Existing type1 shots already flying can hit for2 while POW is active; the multiplier is tested at impact, not snapshotted at fire time.

First impact-branch bytes: `83 3e 66 b2 00 74 2b 8b 5e f2 8a 47 15 b4 00 8a 15 88 56 f1 b6 00 d1 e2`.

## +5 per upgrade pickup at level clear — freshly confirmed

At **code0x48ef–0x4905** / **file0x49df–0x49f5**, the level-results routine computes two local bonus totals:

```
48ef mov ax,[d058]      ; unused AIR reserve
48f2 mov dx,10
48f5 imul dx
48f7 mov [bp-2],ax
48fa mov ax,[d054]      ; upgrade pickup count
48fd mov dx,5
4900 imul dx
4902 mov [bp-4],ax
```

At **code0x4a72–0x4a7c** / **file0x4b62–0x4b6c**, it sums those two locals and adds once to score DS:d06d:

```
4a72 mov ax,[bp-2]
4a75 add ax,[bp-4]
4a78 add [d06d],ax
```

The main game loop calls this result routine at **code0x05ff** (`call0x4885`) only on the clear path: enemy remaining c0b8==0 and clear countdown c0b6==0 at0x05e7–0x05f3. The result then sets d050=0 (next-stage branch). Pickup count d054 increments at0x3d51 BEFORE the upgrade-cap check0x3d5f, so capped pickups contribute to the same **+5/pickup** bonus. Level initialization resets d054 at0x377e, establishing per-level rather than lifetime count.

## Upgrade carry between levels — freshly corroborated

The main loop's clear path at0x05ff calls the result routine and writes d050=0 at0x0602–0x0607; after interrupt cleanup it jumps back to the outer flow at0x06c7 →0x039a. The common flow reaches the d050 test at0x047a. A new run enters0x0484 and clears upgrade d05a, score, level and lives. A cleared-level continuation instead takes the d050==0 branch to **0x0527**, which checks final level, increments campaign index d05c at **0x053e**, shows the interstitial/passcode via0x17be, and jumps into the common load/initialize sequence at0x0558 without passing the new-run upgrade reset0x0484.

The common sequence calls:

```
0558 call 3497
055b call 34df
055e call 36d2     ; per-level player initialization
0561 call 4ab4
0564 call 51fa
```

Player initialization0x36d2 reads the retained upgrade d05a to recreate sprite group at0x36ec–0x36fd and current HP at **0x3796–0x37ae** (`faction offset + [d05a]`, table00c7 → d492). It resets temporary state, pickup count and AIR but **does not clear d05a**. A complete direct-reference scan found d05a writes only at new-run reset0x0484, real upgrade increment0x3d69, and death/respawn reset0x4634. Thus stage initialization preserves the current upgrade until death or a new run and restores full HP from that carried tier.

Relevant continuation bytes, **file0x062e** (code0x053e): `ff 06 5c d0 a1 5c d0 50 a0 5e d0 b4 00 50 e8 6f 12 83 c4 04 c7 06 50 d0 01 00 e8 3c 2f e8 81 2f e8 71 31`.

## Method / scope

Installed `/usr/bin/objdump` (LLVM) with `-D --mattr=+16bit-mode --x86-asm-syntax=intel` disassembled a temporary ELF32 `.text` container holding the unchanged EXE bytes after its0xf0 MZ header. No target executable ran, no dependencies were installed, and no project source changed. Start at instruction boundaries cited above; disassembling mid-instruction produces misleading lines. These are static control/data-flow checks, not an original-game runtime playtest.
