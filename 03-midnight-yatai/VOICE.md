# Midnight Yatai Japanese audio

Every request in `assets/voice/` is a complete Japanese sentence synthesized
in a single take with Open JTalk. The files play locally. Players do not need
a speech engine, a network connection or a microphone.

## Listening guide

| File stem | Spoken word | Meaning |
| --- | --- | --- |
| tea | おちゃ | tea |
| rice | おにぎり | rice ball |
| dango | だんご | dango |
| udon | うどん | udon |
| one | ひとつ | one |
| two | ふたつ | two |
| three | みっつ | three |
| thanks | ありがとうございます | thank you |

For each of the four dishes, the suffix gives the order variant. For example,
`tea-0.mp3` says おちゃをください and `rice-2.mp3` says
おにぎりをふたつください.

| Suffix | After the dish name | Servings in the game |
| --- | --- | --- |
| -0 | をください | One by default |
| -1 | をひとつください | One |
| -2 | をふたつください | Two |
| -3 | をみっつください | Three |

In a mixed order, と joins two dishes. Each request is for one serving of
each dish.

| File stem | Request |
| --- | --- |
| tea-rice | おちゃとおにぎりをください |
| rice-dango | おにぎりとだんごをください |
| dango-tea | だんごとおちゃをください |
| udon-tea | うどんとおちゃをください |
| rice-udon | おにぎりとうどんをください |
| udon-dango | うどんとだんごをください |

## Credit and license

The [HTS voice Mei](https://github.com/r9y9/pyopenjtalk/tree/master/pyopenjtalk/htsvoice)
was released by the MMDAgent Project Team. Copyright © 2009–2013 Nagoya
Institute of Technology, Department of Computer Science.
The [original voice notice](https://github.com/r9y9/pyopenjtalk/blob/master/pyopenjtalk/htsvoice/LICENSE_mei_normal.htsvoice)
and all 30 MP3 clips use [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/).
Keep the attribution and license with copies of these clips. Each file
also contains credit metadata. Changes include pitch and speed adjustments,
trimming, loudness adjustment and MP3 encoding.

## Regeneration and checks

From the game directory, with Python 3, Open JTalk, its NAIST dictionary,
FFmpeg with libmp3lame, and the [Mei normal model](https://github.com/r9y9/pyopenjtalk/blob/master/pyopenjtalk/htsvoice/mei_normal.htsvoice)
available locally, run the following command.

```sh
python3 scripts/voice.py /path/to/mei_normal.htsvoice
```

The rendering script checks the model's SHA-256 and the expected
pronunciation of every phrase against Open JTalk's trace. The original
render used Ubuntu 22.04 packages `open-jtalk` and
`open-jtalk-mecab-naist-jdic` 1.11-1.1, `libhtsengine1` 1.10-4 and
FFmpeg 4.4.2. The model came from `pyopenjtalk-plus` 0.4.1.post10.

The output is 48 kHz mono at 96 kb/s. The script measures loudness
before and after encoding. All 30 clips also decoded in Chromium.
A native speaker has yet to review the synthetic speech for naturalness.
