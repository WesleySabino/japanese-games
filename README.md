# Japanese Games

**Two open-source browser games for learning Japanese.**

Practice reading hiragana and katakana in **Kana Rain**. Then change one
hiragana tile at a time in **Kotoba Bloom** to turn かさ (umbrella) into
かめ (turtle), then あめ (rain).

We welcome contributions in code, testing, Japanese content, documentation,
accessibility, artwork, and ideas for future games.

[Contribute](CONTRIBUTING.md) · [Report a bug](https://github.com/WesleySabino/japanese-games/issues/new?template=bug_report.yml) · [Suggest a game or feature](https://github.com/WesleySabino/japanese-games/issues/new?template=game_proposal.yml)

For a vulnerability or personal-data exposure, use the [private reporting
instructions](SECURITY.md) instead of a public issue.

## Games

The [Nihongo Grove portal](https://nihongogrove.top/) and both games use
the primary browser language for English, Spanish and Portuguese. Other
languages default to English. Choose a language in the portal header or
in either game's settings. The Device option follows the browser again.
The shared language preference is independent of optional analytics.

| Game | Description | Source | Play |
|---|---|---|---|
| Kana Rain | Read falling kana in short arcade sessions and review mistakes. | [01-kana-rain](01-kana-rain/README.md) | [Play online](https://kana-rain.nihongogrove.top/) · [How to play](https://kana-rain.nihongogrove.top/about.html) |
| Kotoba Bloom | Learn 16 words in 32 untimed garden puzzles across four seasons. | [02-kotoba-bloom](02-kotoba-bloom/README.md) | [Play online](https://kotoba-bloom.nihongogrove.top/) |

Both games support keyboard and touch controls and include pronunciation
audio. The release builds work offline after the first download. Progress
stays in the browser on the player's device. Neither game requires an account.

Want to build another Japanese-learning game? See the [new-game contribution
guide](CONTRIBUTING.md#add-another-game).

## Layout

| Path | Contents |
|---|---|
| [01-kana-rain/](01-kana-rain/) | Kana Rain source, tests, assets, public pages and build scripts. |
| [02-kotoba-bloom/](02-kotoba-bloom/) | Kotoba Bloom source, puzzles, tests, assets and build scripts. |
| [Kana Rain CI](.github/workflows/kana-rain.yml) | Runs unit tests, browser tests and the static build. |
| [Kotoba Bloom CI](.github/workflows/kotoba-bloom.yml) | Runs unit tests, builds the game and tests it in Chromium. |
| [GitHub Pages](.github/workflows/pages.yml) | Publishes only Kana Rain from `main`. |
| `CONTRIBUTING.md` | How to report issues, submit changes, and add future games. |
| `LICENSE` | MIT license for original project material. |
| `THIRD_PARTY_NOTICES.md` | Asset-specific terms and upstream notices. |
| `SECURITY.md` | Private reporting and privacy precautions for contributions. |

## License

Project code, documentation, and original artwork use the [MIT License](LICENSE).
You can use, study, modify, fork and redistribute this material, including
commercially. Keep the copyright and license notices.

- **Kana Rain** pronunciation recordings and menu music retain their CC0-1.0
  notices. Imported audio metadata retains its original MIT copyright notice.
- **Kotoba Bloom** distributes [word audio synthesized with the Mei voice](02-kotoba-bloom/VOICE.md)
  under CC BY 3.0 and its bundled fonts under the SIL Open Font License 1.1.

Keep the [asset credits and license notices](THIRD_PARTY_NOTICES.md) with
copies and forks.

## Documentation

### Kotoba Bloom

The [game README](02-kotoba-bloom/README.md) covers setup, controls and tests.
See the [garden artwork and fonts](02-kotoba-bloom/ART.md),
[illustrated vocabulary](02-kotoba-bloom/WORDS.md) and
[pronunciation credits and rendering notes](02-kotoba-bloom/VOICE.md)
for the sources behind each puzzle.

### Kana Rain

| Document | Purpose |
|---|---|
| [Game README](01-kana-rain/README.md) | Setup, controls and current player experience. |
| [Specification](01-kana-rain/SPECIFICATION.md) | Functional contract and saved-progress behavior. |
| [New-kana rules](01-kana-rain/NOVELTY_BALANCE.md) | Admission, recovery and progression policy. |
| [Development](01-kana-rain/DEVELOPMENT.md) | Architecture, validation, asset preparation and release invariants. |
| [Learning design](01-kana-rain/LEARNING_DESIGN.md) | Evidence, assistance, cognitive load and research limits. |
| [Final release plan](01-kana-rain/RELEASE_PLAN.md) | Current study and priorities for menu music, animation polish and usability. |
| [Changelog](01-kana-rain/CHANGELOG.md) | Released changes. |

Retired prototypes, presentations and imported research copies remain recoverable from Git history. The current artwork masters, audio sources, licenses, provenance and save-migration fixtures stay with the game because they support development and compatible releases.

## Run locally

Use **Node.js 22 or later** and **pnpm 11** (CI pins pnpm 11.25.0).
Clone the repository and enter the directory of the game you want to play.

```sh
git clone https://github.com/WesleySabino/japanese-games.git
cd japanese-games
cd 02-kotoba-bloom  # or cd 01-kana-rain
pnpm install --frozen-lockfile
pnpm start
```

Open [Kotoba Bloom on port 4174](http://127.0.0.1:4174/) or
[Kana Rain on port 4173](http://127.0.0.1:4173/). Both games use static
HTML, CSS and JavaScript. Each has its own development dependencies and lockfile.

## Checks and release build

Run these commands in the selected game's directory. Install Chromium before
the first browser test run. Kotoba Bloom's browser tests use the built game.

```sh
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
```

Each build writes the static release to its own `dist/` directory. In
`02-kotoba-bloom/`, run `pnpm preview` to try the offline build at
[port 4175](http://127.0.0.1:4175/).

## GitHub Pages hosting

Only **Kana Rain** has a public deployment. Its build includes the game,
art gallery, pronunciation bundle and public information pages. Development
scripts, tests and local build outputs stay out of the live game.

The release URL is [kana-rain.nihongogrove.top](https://kana-rain.nihongogrove.top/). Page titles, descriptions, canonical links, social previews, structured data, `robots.txt` and `sitemap.xml` all use that address. Keep those references consistent if the production address changes.

Kana Rain is published from `main` by
[the Pages workflow](.github/workflows/pages.yml). It installs locked dependencies,
runs the core tests, builds the existing production allowlist, and deploys only
`01-kana-rain/dist/`. The earlier OpenAI Sites deployment is retired.

In repository **Settings > Pages**, select **GitHub Actions** as the build source
and set the custom domain to `kana-rain.nihongogrove.top`. At the DNS provider,
the `kana-rain` CNAME must point to `wesleysabino.github.io`. Enable HTTPS once
GitHub has issued the certificate. The domain stays the same so browser progress,
offline caches, and consent remain associated with the same origin.

For a manual release, run **Publish Kana Rain to GitHub Pages** from the Actions
tab on `main`. Check that its deployment succeeds before treating a commit as
published. No server, database, API key, or OpenAI Sites account is required.
