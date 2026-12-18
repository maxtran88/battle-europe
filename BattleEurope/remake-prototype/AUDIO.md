# Audio implementation

The original DOS release contains six AdLib `.MUS` and `.SND` pairs, six alternate MPU-401 `.MID` files, and two Creative Voice samples named `TANKBOMB` and `HBOMB`. See the [reverse-engineering report](../../reverse-engineering/logic-report.md#input-and-audio) and the [prototype audit](../../reverse-engineering/prototype-audit-2026-12-17.md).

- `TITLE.EXE 1000:0309–0313` loads `TITLE`. `TANK.EXE 1000:1e07–1e19` loads and starts `OPTION` in its options routine. The remake uses those tracks for the title and setup screens, respectively.
- `TANK.EXE 1000:17e6–1804` stores the zero-based map index at `DS:ec87`, reversing campaign level order for the German campaign. At `1000:0567–0587` it uses the remainder of that index divided by four to replace the digit in both `WAR1` filenames. The remake uses the same rule, so the Allies open with `WAR1` and the Germans with `WAR4`. The current track continues in the remake pause menu and paused help.
- `TANK.EXE 1000:07c6–0824` loads `TANKBOMB` and `HBOMB` into the segments stored at `DS:a4a4` and `DS:a4a2`. Both are later passed to the playback routine, including in the shell collision paths around `1000:53dc–5400` and `1000:5487–54c0`. The remake assigns `TANKBOMB` to tank destruction and `HBOMB` to heavy blasts (bombs, airstrikes, and HQ loss). Fire, minor impacts, damage and pickups have synthesized cues. Exact effect routing and timing on the original hardware remain unverified.

## Asset preparation and mix

The MP3s are renders of the supplied `.MID` files using FluidSynth 2.6.4 and [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS/tree/684543d5e5efaef08d02be50dcda8d552478fa60). The instrument bank is a rendering input. Original hardware and AdLib timbres may differ.

For each MIDI file, render with `fluidsynth -ni -g 0.8 -r 44100 -F track.wav GeneralUser-GS.sf2 TRACK.MID`. Measure the final silent tail with FFmpeg's `silencedetect=noise=-50dB:d=0.5`. Encode with `ffmpeg -i track.wav -af 'atrim=end=END,loudnorm=I=-18:TP=-2:LRA=11' -ar 44100 -c:a libmp3lame -q:a 5 -map_metadata -1 TRACK.mp3`, setting `END` to the start of final silence plus 0.08 seconds. Decode each extensionless VOC with FFmpeg, apply `highpass=f=35`, measure the filtered peak, and adjust gain to a −3 dBFS sample peak before exporting mono 16-bit PCM WAV at the source rate.

Music gain is 0.65 (−3.7 dB) and effects gain is 0.70 (−3.1 dB). The two normalized samples peak at about −6 dBFS before compression. Player fire starts at a gain of 0.64 before the effects bus. Enemy fire starts at 0.32. A shared compressor catches overlapping peaks. Music and sound can be switched independently, and master mute preserves both switch settings.
