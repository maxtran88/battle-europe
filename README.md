# Battle Europe HTML remake

Offline, single-file tank game with **SINGLE** and same-keyboard cooperative **MULTI** modes. Open [BattleEurope/BattleEurope.html](BattleEurope/BattleEurope.html). See [controls and gameplay](BattleEurope/README.md) and the [two-player specification](BattleEurope/TWO-PLAYER-RESEARCH.md).

Classic is the default. Press **T** on the title menu or click the theme control to cycle through Classic, Tank Arena HD and Neon Strike. All three themes are available throughout the 20-map campaign in solo and local co-op. The game remembers your choice. Use `?theme=classic`, `?theme=hd` or `?theme=neon` for a one-visit override.

Rebuild both offline and Pages copies from the project root:

```sh
python3 BattleEurope/remake-prototype/tools/make_single_file.py
```

The build writes identical self-contained games to `BattleEurope/BattleEurope.html` and `docs/index.html`, and creates `docs/.nojekyll`. No package install or runtime server is needed.

To repack the HD atlas, keep the approved Muse v2 terrain and enemies/rewards sheets, v3 tree sheet, v4 fences and upright palms sheets, v5 faction tank sheets, and `SPRITE-WALLS-THIN-HD-V6.webp` / `SPRITE-SANDBAG-TOWER-HD-V6.webp` in the repository root. Run `python3 BattleEurope/remake-prototype/tools/make_hd_assets.py` with Pillow, then rebuild the HTML. Aligned authored tank poses are cropped as a unit and reflected as a whole where a row repeats a pose or crosses the hull axis. The HD renderer uses the muzzle from the same crop. Run `python3 BattleEurope/remake-prototype/tests/hd_wall_seams.py` and `python3 BattleEurope/remake-prototype/tests/hd_fence_seams.py` to check joins in the packed artwork.

## Publish with GitHub Pages yourself

1. Commit and push the project yourself, including `docs/index.html` and `docs/.nojekyll`.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Select your pushed branch (currently `battle-europe-main`, or whichever branch you publish) and **/docs**; click **Save**.
5. Wait for deployment, then open the site URL shown by GitHub. The game is at that site's root, without `/docs` in the URL.

Pages publishes the game and its embedded assets publicly; a private repository does not by itself make the site private. [GitHub publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

High scores and playtest logs use browser `localStorage`, scoped to browser/profile/origin, with no cloud sync. Local-file and Pages copies have separate storage. Project sites on the same Pages origin can share storage keys. Clearing site data removes local records; F9 downloads a diagnostic log to your computer.
