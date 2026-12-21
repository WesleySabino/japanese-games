# Midnight Yatai

[Play Midnight Yatai](https://midnight-yatai.nihongogrove.top/) · [Nihongo Grove](https://nihongogrove.top/)

Serve supper beside the canal with Shizuku (しずく), the little rain spirit.
Guests order in Japanese. On your first shift a tanuki asks for tea, a fox
orders two rice balls, and a rabbit asks for just one. One skewer of dango
counts as one serving, even though there are three dumplings on it.

## Play

- Replay the order beside the hiragana. Tap a dish once per serving or drag
  it onto the red tray. **Serve** and **Undo** appear after the first dish.
  Tap a plated dish to take it back. Rotate the phone at any point in an order.
- Select **Serve** when ready. After a mistake, the food stays on the tray
  and Aoba repeats the dish or quantity to check. Every correct order pays
  eight coins. Each guest keeps their own voice for orders, replays and
  thank-yous, even when they return for extra practice.
- Tap **Shizuku** to hear the food names and the numbers. Choose **Hint** for
  a clue, then **Show answer** to see servings and highlight missing dishes.
  In builds with Aoba, tap her to ask for the same help.
- The top-right menu shows your balance and opens the shop, phrasebook,
  night progress and settings. Decorate with a moon cup, lantern, teapot or
  lucky cat. Display and hide purchased items for free. Settings can move
  a waiting guest behind the next one.
- Dish translations appear on the first order and when you ask for the
  answer. Turn on **Always translate dishes** to keep them on every order.
- With the keyboard, use **1–4** in menu order, **Backspace** to undo and
  **Enter** to serve. **Left** and **Right** focus a dish, and **Enter**
  activates a focused button. Use **Tab** for other controls, **Space** to
  replay the guest, **H** for a hint and **Escape** to close a panel.

| Night | What to listen for |
| --- | --- |
| 1 · First orders | おちゃをください asks for tea. Orders without a number get one serving here. |
| 2 · One or two? | Compare ひとつ with ふたつ. The positions of dishes change. |
| 3 · Udon night | うどん joins the menu. |
| 4 · Counting to three | みっつ asks for three servings. |
| 5 · Two dishes | と joins two dishes. Give the guest one of each in either order. |
| 6 · Lantern festival | Combine the skills from the earlier nights. |

When there is room for another try, a quantity that needed help can come
back on a different food after an intervening guest. For example, if the fox
needs a correction, the rabbit still asks for one rice ball and the cat then
asks for two skewers. Each shift still has four guests.

After the festival, each new shift mixes four orders. Up to two come from
recent orders that needed help. A first-try correct serving without an order
hint or text reveal clears that request from review. The opening translation
and the phrasebook are free study aids. Food and quantity retries are counted
separately. **Listen first** hides the order until you reveal it. By-ear
credit requires playing the recording and serving without revealing the
order. Muted play shows the text. A failed recording also reveals the order.

The interface follows the browser language for English, Spanish or Portuguese,
with English as fallback. Use settings to change language, reduce motion,
mute all audio, or turn off the music separately. No account or analytics.
The game stores the current queue, tray, payments, decorations, settings and
review history under `midnight-yatai.v1` in this browser. If storage is
blocked the session still works. A manual language choice uses `ng_language`.

## Run locally

Use Node.js 22 or later and pnpm. From the repository root run

```sh
cd 03-midnight-yatai
pnpm install --frozen-lockfile
pnpm start
```

Open [the development game](http://127.0.0.1:4176/). The scripts accept
a different `PORT`. The game uses native HTML buttons and CSS sprites with
no runtime packages. Use the supplied server so the local character flags
and module URLs resolve correctly.

## Build and test

```sh
pnpm test
pnpm standalone
pnpm exec playwright install chromium
pnpm test:browser --standalone
pnpm preview
```

- `pnpm build` writes the static web game in `dist/`. Visit the
  [built game](http://127.0.0.1:4177/) with the preview server. The service
  worker installs on localhost or HTTPS and caches the full release including
  the audio. Close existing tabs to let a new version take over.
- `pnpm standalone` also builds the web game and writes a portable
  `../.release/Midnight-Yatai.html`. Open that file in a current browser
  with import maps. It works offline immediately. Local file storage is
  browser-specific and independent of the web game.
- Tests cover every possible tray of up to three items, the order recordings,
  progression, review, saved games, input modes and offline play. CI builds
  and tests the game without publishing it.

## Publish

After merging changes into `main`, run [Publish Midnight Yatai](https://github.com/WesleySabino/midnight-yatai-pages/actions/workflows/pages.yml).
The workflow tests a clean checkout, then deploys only the static game in
`dist/`. Check the first order and reload offline after deployment.

## Files and credits

The order rules and saved state live in [src/stall.js](src/stall.js).
The [app](src/app.js) connects the controls, Japanese explanations and scene
to those rules. See [art, music and fonts](ART.md) for the official Shizuku
and Aoba costumes, new counter props and generation prompts, and
[voice notes](VOICE.md) for the cast and all 106 local Japanese recordings.

The creator’s Aoba portrait set in `assets/aoba/` stays out of Git. A local
build includes the four portraits if present. A checkout without them uses
the **Hint** button and keeps Aoba’s spoken corrections. Both editions use
the original *Two Seats Left* score, the series’ OFL fonts and prerecorded
Japanese voices generated with OpenAI Realtime 2.1.
Keep the [asset notices](../THIRD_PARTY_NOTICES.md) with any copies.
