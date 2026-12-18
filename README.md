# Battle Europe HTML remake

Offline, single-file tank game with **SINGLE** and same-keyboard cooperative **MULTI** modes. Open [BattleEurope/BattleEurope.html](BattleEurope/BattleEurope.html). See [controls and gameplay](BattleEurope/README.md) and the [two-player specification](BattleEurope/TWO-PLAYER-RESEARCH.md).

Rebuild both offline and Pages copies from the project root:

```sh
python3 BattleEurope/remake-prototype/tools/make_single_file.py
```

The build writes identical self-contained games to `BattleEurope/BattleEurope.html` and `docs/index.html`, and creates `docs/.nojekyll`. No package install or runtime server is needed.

## Publish with GitHub Pages yourself

1. Commit and push the project yourself, including `docs/index.html` and `docs/.nojekyll`.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Select your pushed branch (currently `battle-europe-main`, or whichever branch you publish) and **/docs**; click **Save**.
5. Wait for deployment, then open the site URL shown by GitHub. The game is at that site's root, without `/docs` in the URL.

Pages publishes the game and its embedded assets publicly; a private repository does not by itself make the site private. [GitHub publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

High scores and playtest logs use browser `localStorage`, scoped to browser/profile/origin, with no cloud sync. Local-file and Pages copies have separate storage. Project sites on the same Pages origin can share storage keys. Clearing site data removes local records; F9 downloads a diagnostic log to your computer.
