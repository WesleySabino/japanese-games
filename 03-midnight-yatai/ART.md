# Midnight Yatai art, music and fonts

The canal, wooden counter, four guests, food, lantern, coin and teapot come from
the Midnight Yatai preproduction studies for Japanese Games. The hand-painted
study images were generated with OpenAI for this project. The rice-ball cutout
is named rice.webp here. The stall comes to life using separate cutouts,
typeset Japanese and HTML controls. Interface glyphs are original SVG.

## Cast and props

The built-in OpenAI image generation tool created three transparent 2 × 2
sheets specifically for this game. Shizuku is based on his Midnight Yatai
wave pose. Aoba is based on the creator's supplied welcoming pose. Both wear
matching red headbands and sea-green jackets.

Each 1254 × 1254 character sheet uses four 627 px cells at the same scale,
encoded into separate WebP files with transparency. Read across, then down.
The local Aoba set is excluded from Git. No presenter package, narration
samples or video files are required at runtime.

| Folder | Files in sheet order |
| --- | --- |
| assets/shizuku | paddle.webp, think.webp, cheer.webp, rice.webp |
| assets/aoba (local) | welcome.webp, tip.webp, happy.webp, tea.webp |
| assets/art | tray.webp, plate.webp, cup.webp, lucky.webp |

## Audio and type

*Two Seats Left* is the original Midnight Yatai theme by the Japanese Games
project. The 24-bar F major swing loop uses the same three-note motif as the
other Five Journeys studies. The small counter sounds come from Web Audio
oscillators. See VOICE.md for the separate Japanese pronunciation credit.

The Latin fonts are Fraunces and Nunito from Fontsource Variable 5.3.1.
Zen Maru Gothic weight 700 uses Japanese subset 119 from Fontsource 5.3.2.
These are the unmodified Kotoba Bloom WOFF2 files and accompanying SIL Open
Font License 1.1 notices in assets/fonts.

## Final prompts

### Shizuku

Use case: identity-preserve. Game art adaptation, for our 2D Japanese food stall game Midnight Yatai. Create a single high resolution SQUARE transparent PNG character sprite sheet, a strict 2 by 2 GRID, containing exactly FOUR perfectly isolated, non-touching, equally scaled poses of the SAME character shown in my attached reference with a new outfit, one per quadrant. All poses front-facing. Center each completely inside its own square cell with even 5% clear padding on all sides and visible transparent gutters between rows and columns. Do not draw the grid. Keep the incredibly cute plump round aqua water-sprout character Shizuku EXACTLY, preserve its watercolor paper texture, little blush cheeks, shiny black eyes, tiny hands and feet and two fresh green leaves on top, with amber lantern highlights. Match the polished cozy Japanese watercolor and gouache illustration in the reference. Full body in all four poses. NEW uniform consistent across all four poses: dark sea-green festival happi jacket with fine gold trim and tiny white waves on the hem, small vermilion apron tied with a bright golden bow, vermilion red tied hachimaki chef headband with a tiny white plum blossom on its knot. Keep green leaves and aqua face fully visible. TOP LEFT Shizuku is smiling, holds a small wooden rice paddle upright beside him; TOP RIGHT he taps his cheek thoughtfully, puzzled curious face; BOTTOM LEFT he cheers with both arms raised and closed happy eyes and a huge open smiling mouth; BOTTOM RIGHT he offers a cute white triangular onigiri with dark seaweed wrap in his two hands. No extra objects, no text or symbols, no letters, no scenery, no cast shadows, no background, no sticker borders or white outlines. True alpha transparency.

### Serving ware and decorations

Use case: game asset. A single high resolution square transparent PNG, 2x2 isolated Japanese restaurant prop sprite sheet, STRICT grid of two columns by two rows, one cutout in each of the four quadrants, equal 5% clear padding in each quadrant. Evenly spaced, complete objects, never touching one another. No grid lines. Beautiful cozy 2D gouache hand-painted anime game illustration. Fine dark brown contours, exquisite hand painted details, richly saturated with warm amber lantern highlights from upper left. Level straight-on camera with slightly elevated viewing angle, axially symmetric where appropriate.
TOP LEFT: One wide, EMPTY vermilion lacquer Japanese serving tray, almost rectangular with very rounded corners. Seen from slightly above and the front, so visible silhouette is 2.4 times as wide as high; visible large flat red area for placing food. Deep wine red shiny lacquer, elegantly gilded double rim, tiny gold plum blossom and branch engraving off to one side. No handles, no food.
TOP RIGHT: One shallow blue and ivory porcelain saucer, painted indigo wave motifs at rim, a broad beautiful ceramic saucer viewed at an angle from above so it looks elliptical about 2.3 times as wide as high. EMPTY.
BOTTOM LEFT: one beautiful dark jade matcha porcelain teacup (Japanese yunomi) with a few pale gold stars and crescent moon painted onto ceramic, filled with bright green tea. No steam.
BOTTOM RIGHT: one little Japanese golden smiling maneki neko lucky cat ornament, with a raised paw, vermilion collar, a tiny bell, sitting on a red cushion, gold oval coin with stylized paw print.
All four objects entirely visible, centered individually with transparent space between. Zero text, letters or kanji. No other props, no table, no backgrounds, no shadows on the floor. True alpha transparency.
