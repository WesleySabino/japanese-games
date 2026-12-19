# Kana Rain artwork

Generated with the built-in imagegen tool before game implementation on 2026-10-07.
The full prompts are retained below. Transparent sprite atlases retain their generated alpha.
`scripts/prepare-assets.cjs` extracts atlas regions and compresses browser assets; source art is retained.

+## concept

```text
Use case: stylized-concept
Asset type: concept art presentation for Kana Rain, an educational browser game about reading falling Japanese kana.
Primary request: Create a polished landscape visual development board with two distinct large illustrated panels: left a quiet Japanese garden in rain viewed from a wooden veranda, right a close view of luminous water drops with little rain spirits and visual effects. This is conceptual art before game implementation.
Style: elegant hand-painted storybook environment, fine ink lines, restrained watercolor washes and atmospheric depth, premium indie game art.
Scene: mossy stones, a small pond, fern edges, Japanese maple, distant roof silhouette in mist, blue-green rain, warm amber lantern glow. Playful turquoise round rain spirit.
Composition: broad uncluttered central sky area in garden panel; lower environmental details. Panels separated cleanly. Detailed enough to guide assets.
Palette: deep midnight teal, desaturated jade, warm ivory, small amber accents.
Constraints: no text, no kana lettering, no UI, no watermark. Keep garden serene and central gameplay space readable.
```

## mood

```text
Use case: stylized-concept
Asset type: second visual development concept art, full landscape gameplay mood for Kana Rain.
Primary request: Paint a serene Japanese rain garden for a lightweight educational game, viewed straight across a pond. A tiny round turquoise rain spirit with two leaves on its head sits on a mossy stone in the bottom right. Floating clear glowing raindrops in upper space suggest play.
Style: hand-painted gouache and watercolor indie game illustration, softly textured, elegant ink detail, atmospheric mist.
Composition: panoramic 16:9, large calm dark teal open mist area in the upper central two thirds, stone lantern and maple at edges, detailed pond and ferns in bottom quarter, warm windows in distant Japanese pavilion. No text, no symbols, no interface.
```

## background

```text
Use case: stylized-concept
Asset type: production game background for Kana Rain.
Primary request: A beautiful hand-painted Japanese rain garden background, landscape 16:9, ready to place behind falling kana. Not a concept board: one continuous environment only.
Style: watercolor and gouache, soft ink detail, muted cinematic atmosphere, indie game.
Composition: upper 65 percent is unusually simple dark teal mist with very subtle mountain silhouettes and empty broad central area. Japanese maple leaves frame far upper corners. Lower 30 percent: mossy rocks and shallow reflecting pond, small warm stone lantern far left, distant little pavilion far right, ferns at bottom edges. Horizon low. Foreground detailed, upper area softly simplified for readability.
Lighting: rainy blue hour, warm amber lantern accent, muted teal jade palette.
Constraints: no characters, no floating droplets, no lettering, no UI, no borders, no watermark.
```

## spirit

```text
Use case: stylized-concept
Asset type: production transparent sprite sheet for Kana Rain.
Primary request: One sprite sheet containing the SAME tiny adorable rounded aqua rain spirit in exactly FOUR poses, one pose centered in each quadrant of a perfectly even 2 by 2 grid. Quadrant top left idle smiling, top right delighted arms raised, bottom left worried drooping leaf, bottom right peaceful sleeping closed eyes.
Character: round water-like turquoise body, tiny stubby arms and feet, two green leaves on head, simple dark expressive eyes, subtle rosy cheeks, no clothing. Hand-painted watercolor and gouache, soft ink edges, readable game mascot.
Composition: square image, equal 2x2 cells, each character entirely within its own cell, generous transparent padding around all four, identical size and lighting. No grid lines.
Constraints: actual transparent alpha background, no scenery, no ground plane, no text, no labels, no border, no drop shadows beyond the silhouette.
```

## drops

```text
Use case: stylized-concept
Asset type: transparent gameplay droplet and effect sprite atlas for Kana Rain.
Primary request: Exactly four isolated hand-painted game sprites arranged in evenly spaced 2x2 square cells on actual transparent alpha background. Top left: a large luminous round-bottom teardrop of teal water with a clean deep teal interior, pale aqua rim highlights, subtle watercolor texture. Its broad lower central interior completely empty, designed to overlay readable kana text. Top right: same teardrop stained soft coral pink after an incorrect answer, same shape and size, also empty central interior. Bottom left: small aqua water splash with several tiny spray droplets, success effect. Bottom right: delicate horizontal concentric aqua pond ripple, miss effect.
Style: gouache watercolor illustration with luminous edges, crisp readable silhouettes for small game sizes, restrained detail.
Composition: exact even 2x2 grid, generous padding, all pixels contained within each cell. No characters, no symbols, no text, no labels, no grid lines, no shadows outside silhouettes.
```


## Echo Rain · 19 December 2026

The built-in ImageGen tool produced the following art. The portrait
background uses the original garden as its reference. The four poses
for each tutor share a square frame and a common baseline. The two
umbrella scenes share a maple pattern and Aoba's leaf pin.

- The production WebPs live in `assets/echo/`. The atlas order is idle,
  speaking, celebrating and encouraging. The Shizuku frames are 320 × 320.
  Aoba's release frames are 448 × 448. The presenter references and source
  sheets for Aoba remain outside the release.

### Portrait garden

```text
Use case: illustration-story. Adapt the supplied landscape game background into a beautiful 9:19 portrait full bleed game background, taller than wide. This is the SAME rainy mountain Japanese garden in exquisite layered handpainted watercolor and fine expressive ink, observed from a slightly different vantage at the near water's edge with more open pond visible. Capture the original mood of dark luminous teal rain, atmospheric perspective, crisp wet textures and restrained gold warmth. Elegant red Japanese maple sprays frame just the top corners. Preserve generous uncluttered teal misty sky opening down to 40% height, pine silhouettes in distant fog, soft pagoda roof far away. At left, a single antique stone lantern glowing amber on detailed lush moss-covered rocks and ferns at 51-60% height. At right, dim windows of a little wooden pavilion and arch footbridge across the lake receding into rain. The lower 40% is open dark teal pond with beautifully textured ripples, long golden reflections of the lantern and dark jade water. A few maple leaves on the pond and very few small lily pads tucked into extreme bottom corners. Fine silvery rain streaks and beautiful tactile painted paper textures. Keep the pond open all across the picture for animation. Serene and magical. No characters, symbols, no oversized water drops, no UI, no writing, no frames, no logo.
```

### Shizuku

```text
Use case: identity-preserve.
The input is the original Shizuku character reference and four-cell layout guide. Redraw the whole thing at high resolution as a polished SQUARE game sprite atlas (2 by 2, four distinct sprites) for a rainy Japanese garden game. TRANSPARENT RGBA, isolated clean cutouts. Keep Shizuku's original proportions, front-facing round droplet body, two glossy black bead eyes with tiny white highlights, warm blush, two jelly arms and two feet. Bright translucent turquoise water filled with jade and cobalt washes. Exactly two sprouting green leaves, left bigger, in all four poses. Add exquisite texture and life: slightly textured handpainted watercolor like an illustrated Japanese storybook, thin ink contours, crisp rim lighting, gold lantern glints reflecting on the watery surface, delicately detailed leaf veins and one tiny bead of dew poised on one leaf. Face must read at 80px.
Use this exact layout, replacing the expressions in the reference: upper LEFT waiting with a bright open-eyed gaze straight at the viewer and little smile, tiny arms relaxed. Upper RIGHT eagerly pronouncing a sound, open rounded O pink mouth, eyes open facing viewer, two tiny hands cupping the sides of mouth. Lower LEFT cheering, eyes squeezed in delighted upside-down U's, huge open laughing pink mouth, arms flung upward tossing a couple small sparkling water droplets, little feet kicking outward. Lower RIGHT warm encouraging wink with one eye closed, slight head tilt and sweet confident curved smile, little arms clasped to heart, leaves leaning in sympathy.
Use equal invisible grid squares, centers at 25 and 75 percent of canvas in each axis. Consistent character scale. Each pose fits completely in its own cell with clear transparent padding all around. No overlap or clipping. No text, symbols, borders, floor, shadows, background, watermark, hats, accessories or other characters.
```

### Aoba

```text
Use case: identity-preserve.
The input image is Aoba's approved design and 2 x 2 layout guide. Repaint the full sheet as an exceptionally beautifully crafted SQUARE production sprite atlas with four waist-up portraits of the exact same adult Japanese teacher. Genuine transparent RGBA canvas and clean cutout edges. Preserve her delicate round gold glasses, warm brown eyes, wavy chin-length chestnut hair, two-leaf jade hairpin at image right, gold leaf brooch at image right, deep emerald ribbed cardigan and ivory shirt. Warm handpainted Japanese animation with flowing ink linework, softly textured translucent watercolor, warm golden lantern rimlight in chestnut hair, subtle cool teal reflections from her rain garden, a tiny bead of rain catching the light on her leaf hairpin. Clear bold expressions that read when small. Head size and shoulder proportions stay consistent. She always faces the viewer, with original slight 3/4 tilt. No pointing or looking sideways.
Four DISTINCT poses must follow these positions: TOP LEFT waiting, attentive warm closed-mouth smile, hand resting thoughtfully against her cheek, gazing straight into player's eyes. TOP RIGHT speaking, eyes open and engaged, mouth forming a pronounced open O to demonstrate a vowel, one hand cupped beside mouth. BOTTOM LEFT exuberantly celebrating, delighted closed smiling eyes and open laughing mouth, both hands balled into little fists raised near shoulders in a joyful cheer. BOTTOM RIGHT reassuring encouragement, eyes open with gentle brows, sweet closed smile, head tilted, right hand flat over her heart.
Center each portrait in a separate equal invisible square of an exact two by two grid. Centers at 25 and 75 percent in both axes. Each waist-up cutout has a straight horizontal base as in reference with transparent margins on all four sides and includes her entire hair, arms, hands and elbows. Keep 8 percent breathing room each side. No clipping, no overlaps, no scenery, no colored backdrop, no shadows, no labels, no text, no frames or dividing lines.
```

### Aoba offers shelter

```text
Use case: identity-preserve. Make ONE polished charming wide horizontal 3:2 small narrative illustration as a single transparent cutout, for a Japanese garden game's results scene. Image 1 is the reference sheet of Shizuku, a tiny round turquoise two-leaf water spirit. Image 2 is the reference sheet of Aoba the adult teacher with round gold glasses, wavy chestnut bob, green cardigan, pin and hairclip. Draw only one of each, their same exact features and outfits, together, interacting. Close, lively half portrait of Aoba on the left, smiling affectionately at tiny Shizuku. She leans over, offering shelter under a beautiful open vermilion traditional Japanese paper umbrella held in her hand, with slender bamboo spokes and tiny hand painted gold maple leaves. Mischievous little Shizuku has floated just beyond the right edge of the umbrella, beaming, eyes closed, catching drops on his two sprouting leaves, tiny splashes! Emphasize their affectionate chemistry and clear expressive faces. Warm reflected lantern light and cool rain rim light. Fine ink lines, delicately textured gouache and luminous hand-painted watercolor in the style of the references. Entire umbrella in frame. Crisp silhouette, clean transparent alpha, no scenery or backdrop, no frame, no ground, no text, no icons, no captions, no lettering.
```

### The forgotten leaf pin

```text
Use case: identity-preserve. Use the previous umbrella painting as the style reference and the second image only as Shizuku's model sheet. Draw a matching, new storybook illustration featuring ONLY the tiny turquoise water spirit Shizuku from the references. Wide horizontal 3:2 cutout on genuine transparent alpha. Shizuku has found the teacher's exact same bright vermilion traditional Japanese umbrella with gold maple pattern. It is open on its side, propped up on the ground like a small tent, wet with beautiful big glittering beads of rain. Show the distinctive green two-leaf hairclip that the teacher left clipped to the umbrella edge. Tiny Shizuku gazes up at the beads of water with huge curious shiny dark eyes, a sweet smile, innocently edging out from shelter, letting drops collect on his two green leaves. Beautiful expressive storytelling, close and large, only one very adorable round spirit, warm glints of light, tactile watercolor brushwork, rich colors. Keep the whole arrangement in frame. Absolutely no people, no other characters, no other props, no ground or background, no text, no watermark, no logo.
```

## Kana Rain menu and cast update · December 2026

The built-in image generation tool produced three transparent sheets. The
lettering, four icons and two blank button frames are cropped separately
and stored as WebP in `assets/menu/`. The four controls and their captions
use localized HTML. The palette echoes the teal pond, lamp and maple leaves.
The local script `.release/echo-art/v2/menu.cjs` preserves the source crops.

### Wordmark

```text
Use case: logo-brand. Transparent alpha title lettering for an original painterly Japanese rain-garden language game. Make a wide panoramic 3:1 wordmark, no background. EXACT sole text "Kana Rain", with capital K and R, absolutely legible, spelled in one horizontal line, the same baseline. A single beautiful confident sumi-e calligrapher's brush in luminous warm IVORY with hints of gold, bold expressive thick and sweeping strokes, elegant large loose hand-lettered italic script with visible dry-brush bristles, painterly gold flecks, unmistakable K uppercase, small open space between words. A graceful curved, tapered arc of one gold ink brushstroke underlines the central part of the name like a ripple, and only on the far upper right add a tiny graceful pair of two jade watercolor sprouting leaves with one glistening dewdrop, inspired by a mischievous rain spirit. The colored strokes and lettering must be readable on a deep charcoal evergreen background that will be added separately. Keep compact and use full width without clipping. Airy premium Japanese animation title design. No seals, no extra writing, no Japanese glyphs, no castle, no scenery, no dark outlines, absolutely no black or white backdrop. Real transparency.
```

### Menu icons

```text
Use case: stylized-concept. One square transparent 2x2 production sprite atlas containing FOUR absolutely gorgeous separate, individually centered miniature illustrated GAME MENU ICONS in a unified Japanese ink-and-gouache storybook style. Equal transparent squares, centers at 25 and 75 percent each axis. Each image occupies 72% of its own square with generous transparent padding all around. No external framing, no lines between, no cast shadows or halos. Rich color, crisp outlines, dimensional silk and wood and wet textures, glints of antique gold rimlight, very clean bold iconic shapes legible at 40px. Top LEFT: a single elegant miniature traditional vermilion Japanese torii gate with a dark curved tiled top and small gold shimenawa rope, icon for entering the garden. Top RIGHT: one luminous crystal aqua turquoise teardrop with a tiny glint of gold at tip, splashing in three concentric golden ripples, icon for water and listening. Bottom LEFT: a small lovely open, cream paper Japanese sketchbook with red cord and a little sprouting jade maple leaf emerging from between the pages, no words. Bottom RIGHT: a gorgeous small round antique golden brass cogwheel with deep jade enamel center inlaid with a tiny golden five-petal plum blossom, icon for settings. All same scale, equal visual weight, a single object per cell, polished craftsmanship. Actual transparent RGBA background. Strictly no text or numbers or characters, no labels, no frames.
```

### Paper frames

```text
Use case: stylized-concept. A production sprite sheet of two elegant wordless long horizontal button backgrounds for a premium Japanese watercolor game menu, transparent RGBA cutouts on a 2:1 landscape canvas, no mockup. TWO independent designs stacked vertically one above the other. Each is a straight long low horizontal rectangle, 6.4 times as wide as high, with matching clipped corners and an exquisitely thin double border in worn antique gold ink. Top centered at 25% height, bottom centered at 75% height. Use almost full canvas width. Usable as simple elegant flat buttons. Top button material is rich warm light honey-ivory washi paper with soft subtle fibrous texture, gilded edges, and subtle classic Japanese repeating seigaiha scalloped waves along lower right edge in pale ochre. Bottom button material deep dark petroleum jade blue-green handpainted ink paper with luminous gold edges and subtle similar wave texture along lower right edge in desaturated teal. Each has just a couple tiny delicate matching gold maple leaf silhouettes and flowing water lines near extreme right edge. Leave the whole inside clear for lettering and controls to be added later, no text, icons, lettering, characters or logos anywhere. No scenery, no shadow, both are flat front views at exactly the same size and centered. Transparent generous space between two rectangles.
```

### Aoba's release costume and umbrella

The built-in image generation tool used the first Aoba sheet as a
reference. The revised sheet keeps her glasses and leaf pin and introduces
a teal haori. Only the final cutouts and the umbrella painting ship with
the game. The prompts below cover the costume and the revised scene.

```text
Use case: identity-preserve.
Image 1 is the approved Aoba character reference and exact layout guide. Redraw the whole image as a production game sprite atlas with four exquisite waist-up portraits of the SAME adult Japanese teacher wearing a NEW outfit for a rainy maple garden at dusk. Retain her exact warm face, chin-length softly wavy chestnut hair, round delicate golden wire glasses, glossy warm brown eyes, and paired green leaf hair clip on image right. Preserve the character's lovable anime facial proportions, face size, age and friendliness. Each pose should be legible when small.
WARDROBE CHANGE IN ALL FOUR POSES: she now wears a beautifully tailored deep peacock-teal silk haori with flowing classical sleeves over a modest pale jade kimono folded left over right, a warm ivory V-shaped collar with a fine coral lining, and a glimpse of an antique gold obi with coral cord at the waist. Embroider the rich deep teal haori with a gracefully composed asymmetrical spray of a few vivid amber and gold Japanese maple leaves on her shoulder and sleeve, their stems trailing into fine gold threads that draw patterns of concentric ripples on water. A few tiny jewel-like dewdrops catch on her leaf hair clip. Consistent garment design, trim, costume, and colors in all four portraits. Absolutely NO cardigan, T-shirt, Western clothes or knit cuffs. Delicate ink-and-gouache illustration, watercolor paper texture, lively expressive faces, exquisitely handpainted glints of golden lantern light on hair and embroidery, cool blue rain reflections on shoulders. Clear silhouettes.
Output an exact 2 by 2 square atlas, one isolated transparent portrait cutout centered in each quadrant. TOP LEFT welcoming pose: eyes open looking into viewer's eyes, warm inviting smile, relaxed slight head tilt, one hand flat over her heart. TOP RIGHT speaking: eyes open engaged looking at the viewer, mouth open in a clear round O while pronouncing a Japanese vowel, one hand cupped beside mouth. BOTTOM LEFT a joyful cheer: smiling eyes squeezed shut like upward arcs, delighted open laughter, both hands drawn into little fists near shoulders. BOTTOM RIGHT gentle encouragement: eyes open with kind eyebrows, reassuring soft closed smile, chin tilted to one side, resting her cheek on one hand. No directional gestures or sideways gaze.
Match the original's scale, consistent proportions and straight horizontal bottom cutoff at waist. Entire hair, hands, wide flowing sleeves and elbows contained in each quadrant, with transparent margin on all sides of each individual cutout. Centers at 25% and 75% of canvas, generous transparent gutters. Genuine transparent RGBA canvas. NO scenery, painted backdrop, glow outside the edges, shadows, symbols, words, labels, border lines or frames.
```

```text
Use case: precise-object-edit.
Image 1 is the edit target: the wide cutout of Aoba and Shizuku in a rain garden sharing one red Japanese paper umbrella. Image 2 is ONLY a clothing reference. Output a single landscape 3:2 image, the exact scene from image 1, on transparent RGBA as before. Replace ONLY teacher Aoba's green cardigan and white T-shirt with the exact deep peacock-teal haori, delicate amber Japanese maple leaf embroidery and gold water ripple patterns on her shoulder and wide sleeve, pale jade kimono and ivory collar trimmed in coral visible in Image 2. Let warm lantern light caress the silk sleeve. Her lower body is cut off by the same lower edge as in image 1. Keep her original body pose and front arm bent, forearm emerging from a voluminous sleeve, fingertips gently propping her cheek, other hand carefully wrapped around the same umbrella shaft. Exactly two hands. Preserve her face and gaze, glasses, chestnut waves, green leaf hairpin, smile, precise posture, her joyful expression and scale. Keep Shizuku on the right laughing under the drips from the rim, two green sprouting leaves, the droplets splashing, the full red umbrella with its gold maple leaves, ribs, tassel, and all the original painted detail and lighting from Image 1. NO other changes. Keep the complete umbrella within the frame. Exquisite luminous watercolor-and-gouache with fine ink contours. Genuine transparent background, clean alpha silhouette. No setting, no gradient, no labels, no words, no panels, no grid, no extra characters or portraits.
```
