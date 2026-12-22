# Midnight Yatai Japanese audio

The Japanese voices are AI-generated with OpenAI Realtime 2.1. The game
plays prerecorded MP3s locally, including offline. It needs no microphone,
API key or speech service.

## Cast

Each folder under `assets/voice/` holds one character’s recordings.
Every guest has all 22 complete orders and a thank-you. In later shifts
any guest can ask for any dish. Shizuku reads the phrasebook and Aoba
repeats the relevant word after a mistake. Both have the four food names
and three quantities. Tap Aoba at the stall for a clue or a full answer.

| Folder | Role | Voice | Pitch change in semitones | Clips |
| --- | --- | --- | ---: | ---: |
| tanuki | Tanuki · Dumpling | Cedar | −1.5 | 23 |
| fox | Fox · Little trickster | Verse | +2 | 23 |
| rabbit | Rabbit · Cotton puff | Marin | +4 | 23 |
| cat | Cat · Sleepy paws | Sage | −1 | 23 |
| shizuku | Shizuku · Dewdrop | Shimmer | +3.5 | 7 |
| aoba | Aoba | Marin | 0 | 7 |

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

## Audio files and checks

Each guest’s order is a continuous take, with long pauses shortened where
needed, except for two Tanuki requests. For clearer speech, each of
`tanuki/dango-tea.mp3` and `tanuki/udon-dango.mp3` combines parts of
two takes by Tanuki.

Each take was trimmed, adjusted for pitch and level, then encoded as a
24 kHz mono MP3 at 128 kb/s. The ID3 title gives the hiragana and the
artist names the character. The game’s build includes all 106 recordings
in its offline cache and portable HTML file.

`pnpm test` checks the files and Japanese titles against the menu,
quantities and possible orders. After `pnpm standalone`, run
`pnpm test:browser --standalone` to verify speaker selection, playback
fallback and offline decoding. These checks do not assess pronunciation.

Earlier releases used 30 Open JTalk recordings with HTS Voice “Mei”
from the MMDAgent Project Team, © 2009–2013 Nagoya Institute of Technology,
Department of Computer Science. Copies of those earlier clips retain their
[CC BY 3.0 attribution](https://creativecommons.org/licenses/by/3.0/).
