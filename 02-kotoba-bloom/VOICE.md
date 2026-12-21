# Kotoba Bloom pronunciation audio

Shizuku reads all 16 Japanese words. Each MP3 in `assets/voice/` contains
one complete word. The current word, puzzle request, answer feedback and
wordbook all use those same recordings. The game can play them offline.
It sends no player speech or answers to a voice service.

## Voice and processing

Shizuku uses the same AI-generated voice as in Kana Rain. The recordings
use OpenAI Realtime 2.1 with the Shimmer voice, pitched up 3.5 semitones
for the little rain spirit. Each clip is trimmed, levelled to approximately
−18 dBFS RMS during speech and encoded as mono MP3 at 24 kHz and 128 kb/s.
The ID3 title identifies the hiragana reading and the artist identifies
Shizuku. The game distributes the finished audio files. These listening
examples have yet to receive a native-speaker review.

## Word readings

The filename is the reading followed by `.mp3`. The kanji identify the
intended meaning where words share a spelling in hiragana. For example,
あめ means rain (雨) in this garden.

| Reading | Word | Reading | Word |
| --- | --- | --- | --- |
| かさ | 傘 | くも | 雲 |
| かめ | 亀 | くり | 栗 |
| あめ | 雨 | とり | 鳥 |
| あさ | 朝 | もり | 森 |
| まめ | 豆 | もも | 桃 |
| うめ | 梅 | いも | 芋 |
| うま | 馬 | いぬ | 犬 |
| くま | 熊 | いし | 石 |

## Credits for earlier releases

Earlier versions used Open JTalk with
[HTS Voice “Mei”](https://github.com/r9y9/pyopenjtalk/tree/master/pyopenjtalk/htsvoice)
by the MMDAgent Project Team. Copyright © 2009–2013 Nagoya Institute of
Technology, Department of Computer Science. The earlier recordings were
adjusted for speed, pitch, silence and level, then encoded as MP3s.
They remain under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
Keep that attribution with any copies of the old recordings. See the
[original voice notice](https://github.com/r9y9/pyopenjtalk/blob/master/pyopenjtalk/htsvoice/LICENSE_mei_normal.htsvoice).
