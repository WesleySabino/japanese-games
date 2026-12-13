# Kotoba Bloom pronunciation audio

The 16 MP3s in `assets/voice/` contain Japanese words synthesized locally with
Open JTalk. The game plays the complete word from a single file. The synthesizer,
dictionary and voice model are only needed to generate new clips.

## Credit and license

[HTS Voice “Mei”](https://github.com/r9y9/pyopenjtalk/tree/master/pyopenjtalk/htsvoice)
was released by the MMDAgent Project Team. Copyright © 2009–2013 Nagoya
Institute of Technology, Department of Computer Science.

The [voice's license notice](https://github.com/r9y9/pyopenjtalk/blob/master/pyopenjtalk/htsvoice/LICENSE_mei_normal.htsvoice)
specifies [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/).
The synthesized clips are distributed under the same license. The changes
include speed and pitch adjustments, silence trimming, level balancing and
MP3 encoding. Keep the credit and license link with copies. Each MP3 also
carries the credit in its metadata.

## Source words

Each filename uses the hiragana reading plus `.mp3`. The synthesizer received
the kanji shown below, one word per invocation, to distinguish meanings such
as rain (雨) and candy (飴).

| Filename stem | Input | Filename stem | Input |
| --- | --- | --- | --- |
| かさ | 傘 | くも | 雲 |
| かめ | 亀 | くり | 栗 |
| あめ | 雨 | とり | 鳥 |
| あさ | 朝 | もり | 森 |
| まめ | 豆 | もも | 桃 |
| うめ | 梅 | いも | 芋 |
| うま | 馬 | いぬ | 犬 |
| くま | 熊 | いし | 石 |

## Rendering notes

- Ubuntu 22.04 packages `open-jtalk` and `open-jtalk-mecab-naist-jdic`
  1.11-1.1, with `libhtsengine1` 1.10-4.
- The [Mei normal voice model](https://github.com/r9y9/pyopenjtalk/blob/master/pyopenjtalk/htsvoice/mei_normal.htsvoice)
  has SHA-256 `f3be49a6838904a6c218790b64e07c3e83c1886e995dca284b413caab19184de`.
- Example for the first word with the voice file in the working directory.

```sh
printf '%s\n' '傘' | open_jtalk -x /var/lib/mecab/dic/open-jtalk/naist-jdic \
  -m mei_normal.htsvoice -r 0.72 -fm -1 -g -18 -ow かさ.wav -ot かさ.trace
```

- Trimmed the 16-bit WAV around samples with absolute value above 12, keeping
  60 ms before and 110 ms after. For 雨, FFmpeg's `acompressor` softened the
  first vowel with threshold 0.07, ratio 3, attack 2 ms, release 65 ms and
  peak detection.
- Measured each trimmed clip with FFmpeg 4.4.2 `loudnorm`, then applied
  constant gain targeting −18 LUFS with a −1.4 dBTP ceiling. Encoded mono
  at 48 kHz and 96 kb/s using libmp3lame.
- Checked the generated pronunciation fields against all 16 readings and
  decoded each MP3 to check levels. The clips are synthetic listening aids.
  A native speaker has yet to review them for naturalness.
