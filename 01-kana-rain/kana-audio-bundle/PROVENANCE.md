# Japanese pronunciation in Kana Rain

Kana Rain plays pre-recorded, AI-generated Japanese speech. Both tutors
were produced with OpenAI Realtime 2.1. Shizuku uses Shimmer with a pitch
shift of +3.5 semitones. Aoba uses Marin. The voices follow the cast
selected for this game. They are synthetic performances. The browser
downloads finished MP3s and never sends player speech or answers to a
voice service.

Each performance covers 104 kana readings. Hiragana and katakana share
the same audio within a tutor. The two tutors have separate recordings.
On 21 December 2026, Aoba's びゃ and Shizuku's びゃ, びゅ and びょ were
rerecorded with the same voices to make the initial B easier to hear.
The full manifest lists the expected SHA-256 digest of each released
clip. The runtime loads only the compact kana lookup.

The character and filename mapping comes from the earlier Japanese Core
bundle. Its original metadata and attribution are preserved in
`original-manifest.json` and `LICENSE-MIT.txt`. The earlier Kokoro audio,
license, and original build notes live in `compatibility/kokoro/` for
testing upgrades from historical versions. Those recordings are excluded
from this release.
