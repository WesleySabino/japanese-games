# Kotoba Bloom word illustrations

The sixteen illustrations in [assets/words/](assets/words/) were generated together for this game on 11 December 2026 with the built-in OpenAI image generation tool. The input was the text below. No reference images or third-party artwork were supplied. They are included under the [project license](../LICENSE).

The original transparent 1254 × 1254 sheet was split in row order with Sharp 0.35.4. Each cutout was trimmed using an 8/255 alpha threshold, padded by four source pixels, scaled proportionally to fit 304 × 304 and centered with a further eight pixels of transparent space per edge. The resulting 320 × 320 lossless WebP files are the project assets. Keep the square frame when displaying a word in the book to preserve consistent visual weight.

| Left | Center left | Center right | Right |
| --- | --- | --- | --- |
| [かさ](assets/words/かさ.webp) umbrella | [かめ](assets/words/かめ.webp) turtle | [あめ](assets/words/あめ.webp) rain | [あさ](assets/words/あさ.webp) morning |
| [まめ](assets/words/まめ.webp) beans | [うめ](assets/words/うめ.webp) Japanese plum | [うま](assets/words/うま.webp) horse | [くま](assets/words/くま.webp) bear |
| [くも](assets/words/くも.webp) cloud | [くり](assets/words/くり.webp) chestnut | [とり](assets/words/とり.webp) bird | [もり](assets/words/もり.webp) forest |
| [もも](assets/words/もも.webp) peach | [いも](assets/words/いも.webp) potato | [いぬ](assets/words/いぬ.webp) dog | [いし](assets/words/いし.webp) stone |

The picture of beans shows edamame. The picture of いも shows one example of a tuber, a sweet potato. These images illustrate specific examples of broader words.

## Generation prompt

```text
Generate one SQUARE production-quality game sprite atlas for a Japanese vocabulary adventure. 2048 x 2048 if possible, square. Exactly SIXTEEN separate hand-painted object sprites in a precisely aligned 4 by 4 grid, equally sized invisible square cells. Transparent RGBA background on the entire canvas, no matte, no frame, no labels, no lettering, no writing, no numbers, no UI or cards. Each object is a distinct standalone cutout, fully contained in the center of its own cell, roughly 75 to 80 percent cell width or height. Never let subjects overlap, touch, share scenery, or get clipped. Leave transparent clear air around each cutout.
Art direction: polished Japanese cozy game inventory illustrations. Round and delightful, expressive silhouettes, vibrant natural colors, finely inked edges in warm brown, subtle hand-painted gouache and watercolor shading, glowing sunlight highlights, soft bounce light, rich and juicy. Warm, gentle, summery. A cohesive illustrated storybook. NOT 3D, not pixel art, not flat clip art, no sticker outlines. No ground or shadows under items. Animals have adorable round chibi proportions, glossy dark eyes, gentle smiles, tiny peach cheeks. Faces on the four-legged animals and bird ONLY. All are complete bodies, inspired by the charm of hand-painted Japanese children's books.
Exact grid contents, left to right:
TOP ROW: (1) Open Japanese vermilion red traditional paper wagasa umbrella, tilted slightly, bamboo ribs and handle visible, tiny pale painted blossoms near edge. (2) Cute baby bright green land turtle facing LEFT with a rounded patterned olive shell, stubby legs and a friendly lifted head. (3) Rain, a single blue-gray raincloud with five distinctly large blue drops falling below it. (4) Morning, a golden orange sunrise with tiny rays rising above two tiny lush green hills, isolated icon silhouette.
SECOND ROW: (1) Green edamame beans, one opened pod showing shiny beans, one loose green bean. (2) Two round ripening Japanese ume plum fruits yellow-green flushed rosy red with one pink five-petaled plum blossom and two green leaves. (3) Cute little full-body chestnut pony horse with dark flowing mane, standing looking LEFT. (4) Cute small round brown bear cub sitting looking LEFT.
THIRD ROW: (1) A single fluffy white cumulus cloud with a pale blue underside, NO rain. (2) One big glossy pointed brown chestnut with light tan base. (3) Small plump blue songbird facing LEFT with a pale round belly and tiny feet. (4) A miniature isolated forest grove of several distinct lush green trees with trunks, round canopy and conifers, a small grass patch under the trees.
BOTTOM ROW: (1) A single big rosy pink peach with central cleft and a leaf. (2) A Japanese sweet potato with purple skin split in two, exposing rich yellow center. (3) Adorable orange and cream shiba dog puppy with pointy ears and curled tail, sitting looking LEFT. (4) A single broad faceted weathered gray garden rock with just a little green moss on the edge.
Exactly four objects per row. Four rows. No extra decoration anywhere in the negative space.
```
