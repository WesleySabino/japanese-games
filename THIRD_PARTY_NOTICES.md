# License and asset notices

The repository's [MIT License](LICENSE) covers project source code,
documentation, and original artwork, except material with a separate notice.
Keep those separate notices when copying or distributing the affected material.

| Material | Terms and provenance |
| --- | --- |
| Game source, scripts, tests, and documentation | MIT. |
| Original Kana Rain artwork and its derived game images | MIT. The AI-generated source artwork and generation prompts are retained in [assets/PROMPTS.md](01-kana-rain/assets/PROMPTS.md). |
| Kana Rain voices for Shizuku and Aoba | AI-generated Japanese recordings. See the [audio notice](01-kana-rain/kana-audio-bundle/LICENSE-AUDIO.txt) and [provenance](01-kana-rain/kana-audio-bundle/PROVENANCE.md). |
| Historical Kana Rain pronunciation fixtures | CC0-1.0. See the [archived notice](01-kana-rain/compatibility/kokoro/LICENSE-AUDIO.txt). |
| Kana Rain imported audio-bundle metadata, documentation, and example code | MIT with the existing [Japanese Core contributors' notice](01-kana-rain/kana-audio-bundle/LICENSE-MIT.txt). Retain that copyright notice. |
| Kana Rain menu composition and synthesized sound | CC0-1.0. See the [music notice](01-kana-rain/music/LICENSE-MUSIC.txt) and [provenance](01-kana-rain/music/PROVENANCE.md). The synthesizer source `src/music.js` is MIT. |
| Kotoba Bloom gardens, spirit, tiles and word illustrations | MIT. The [artwork notes](02-kotoba-bloom/ART.md) and [word illustration notes](02-kotoba-bloom/WORDS.md) document the AI-generated art, prompts, original graphics and reuse of the Kana Rain spirit. |
| Kotoba Bloom pronunciation clips in `02-kotoba-bloom/assets/voice/` | AI-generated Japanese recordings of Shizuku. See the [voice and processing notes](02-kotoba-bloom/VOICE.md). |
| Kotoba Bloom web fonts | SIL Open Font License 1.1. Keep the notices for [Fraunces](02-kotoba-bloom/assets/fonts/fraunces.txt), [Nunito](02-kotoba-bloom/assets/fonts/nunito.txt) and [Zen Maru Gothic](02-kotoba-bloom/assets/fonts/zen-maru-gothic.txt). |
| Midnight Yatai artwork and music | Original illustrations and score. See [art and audio notes](03-midnight-yatai/ART.md) for Aoba’s and Shizuku’s game sprites. The separate presenter materials stay local. |
| Midnight Yatai Japanese voice clips | AI-generated Japanese recordings of the four guests, Shizuku and Aoba. See the [cast and listening guide](03-midnight-yatai/VOICE.md). |
| Midnight Yatai web fonts | SIL Open Font License 1.1. Keep the notices for [Fraunces](03-midnight-yatai/assets/fonts/fraunces.txt), [Nunito](03-midnight-yatai/assets/fonts/nunito.txt) and [Zen Maru Gothic](03-midnight-yatai/assets/fonts/zen-maru-gothic.txt). |
| Development dependencies and their bundled components | Their respective licenses apply. Consult the packages' notices and each game's pinned lockfile. All static builds exclude development packages. |

Kana Rain excludes the audio generator's models, voice packs and runtime.
The audio provenance and manifests retain their upstream license information.
The archived Kokoro recordings retain their original CC0 notice.

Earlier releases of Kotoba Bloom and Midnight Yatai used Open JTalk
and HTS Voice “Mei” from the MMDAgent Project Team. Copyright © 2009–2013
Nagoya Institute of Technology, Department of Computer Science. The 16
original words and 30 original stall clips include speed and pitch
adjustments, silence trimming, level balancing and MP3 encoding. Copies
of those recordings retain their [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
credit. All three games now distribute finished Japanese recordings
generated using OpenAI Realtime 2.1.

Future games inherit the repository's MIT terms for original contributions.
Document any separately licensed material alongside that game's assets and add
it to this index. Do not remove or relabel upstream notices.
