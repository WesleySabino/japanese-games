# Kotoba Bloom

An untimed Japanese vocabulary puzzle for players who are just starting to
read hiragana. It follows [Kana Rain](../01-kana-rain/README.md) in the
[Japanese Games](../README.md) series. You can start here with no previous
save or vocabulary.

![Spring in Kotoba Bloom](gameplay.jpg)

## Play

Pick **め** from the wooden tray and replace **さ** in **かさ** (umbrella).
The spirit puts away the umbrella and a **かめ** (turtle) appears. Change
**か** to **あ** to make **あめ** (rain) and see the pond bloom.

- **Touch or mouse** — drag a tray tile onto a word tile, or tap the two
  tiles in either order. Tap a selected tile again to cancel.
- **Keyboard** — use the arrow keys to move between tiles and Enter to
  select. You can also press the tray number from the left, then 1 or 2
  for the position to change. Press H for a hint and Escape to cancel
  or close a dialog. Tab reaches the other controls.
- **Listen** — tap the spirit or the word underneath for the current
  pronunciation. Tap the speaker in the request to hear the target.
- **Hints** — the first hint reveals the spelling. The next demonstrates
  the swap. An incorrect answer also reveals a hint. A familiar alternative
  word briefly changes the scene before the puzzle resets.
- **Settings** — change the interface language, adjust sound or reduce motion. The game also respects the
  device's reduced-motion preference. All puzzles are playable silently.

Each season has eight puzzles. Choose the season above the request to
replay an unlocked puzzle. Finish spring to unlock **Spring secret** in
that menu. There are two ways to reach rain in two swaps. Each path adds a
flower to the pond.

## How the wordbook works

The story introduces 16 words with pictures, Japanese spelling, translated
meanings and local audio. Later puzzles hide the target spelling. The
wordbook lets you replay a pronunciation and start a practice session with
five tiles. It gives priority to recent difficulties and words with fewer
successful independent attempts. Use the **Practice** menu above the request
to return to the story.

- **New** means the word has appeared. A first encounter can include the
  starting word of a puzzle.
- **Review** means the player missed the word or completed it with support.
  Displaying its spelling, using hints, listening to the goal or opening the
  wordbook during the puzzle counts as support.
- **Recalled** means a first-try swap succeeded without that support. The
  player still has a picture, a prompt and a limited choice of tiles. This
  measures performance in the game, with no claim about long-term retention.

The game stores progress, settings and word statistics under
`kotoba-bloom.v1` in this browser's local storage. Practice results and
completed secret paths persist. Reloading returns to the story. Progress is
separate from Kana Rain and may differ across browsers, files and server
addresses. If storage is blocked, the game works for the current session.
The game uses local recordings and requires no account.

## Language and optional analytics

[Play online](https://kotoba-bloom.nihongogrove.top/). The browser’s primary
language selects English, Spanish or Portuguese, with English as the fallback.
Use the gear to change the language or restore the device setting. All three
languages are also available in the standalone HTML file.

The web edition uses the shared Nihongo Grove GA4 property `G-F69S8JDW5M`
only after opt-in on the approved HTTPS hosts. Settings includes analytics
and privacy controls. The first attempted swap sends `practice_start` and the
solve sends `practice_complete` with a fixed mode of `story`, `practice` or
`secret`. Answers, scores and progress are excluded. The standalone edition
omits the analytics client. See the [privacy notice](privacy.html).

## Run locally

Use Node.js 22 or later and pnpm. From the repository root, run

```sh
cd 02-kotoba-bloom
pnpm install --frozen-lockfile
pnpm start
```

Open [the development game](http://127.0.0.1:4174/). Set `PORT` to
choose a different port. The development worker lets requests pass through
so changes are visible on reload.

## Build and test

From this game's directory, run

```sh
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
pnpm preview
```

The build produces two editions from the same HTML, CSS and ES modules.

- **Standalone** — open `.release/Kotoba-Bloom.html` directly in a current
  browser. All game assets are embedded. File storage
  rules vary by browser. Keep the file at the same location to help preserve
  progress.
- **Static web** — open [the preview](http://127.0.0.1:4175/) or serve
  the contents of `dist/` over HTTPS. The page includes the game and language
  code so a missed script download cannot prevent the first puzzle from
  appearing. The scope-relative service worker
  verifies the files before installing the complete release for offline use.
  Close existing game tabs to let a newer release activate. Neither build
  command nor the [CI checks](../.github/workflows/kotoba-bloom.yml)
  publishes the game.

Unit tests cover the word graph, recorded assets, hints, progress, review
and both secret paths. Playwright runs the built game in Chromium, including
a first visit with external scripts blocked, a journey with offline reloading,
keyboard, drag and touch play, plus a
standalone launch with the network disabled.

## Files and credits

| Path | Role |
| --- | --- |
| [src/garden.js](src/garden.js) | Word senses, puzzle sequence, progression and save recovery |
| [src/app.js](src/app.js) | Controls, hints, dialogs and story navigation |
| [src/scene.js](src/scene.js) | Seasonal landscapes, visitors, weather and transformations |
| [src/audio.js](src/audio.js) | Whole-word audio and synthesized feedback sounds |
| [ART.md](ART.md) and [WORDS.md](WORDS.md) | Artwork provenance, generation prompts and font credits |
| [VOICE.md](VOICE.md) | Shizuku’s voice, word readings, audio preparation and historical credits |

Original material is distributed under the [MIT License](../LICENSE).
Shizuku reads all 16 words in the same AI-generated voice as in Kana Rain.
Each word has one local MP3, shared by the puzzle and the wordbook.
The fonts retain their SIL Open Font License notices. See
[third-party notices](../THIRD_PARTY_NOTICES.md).
