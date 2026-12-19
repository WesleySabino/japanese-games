# Kana Rain voice assets

Shizuku uses `audio/` and Aoba uses `aoba/audio/`. Both follow the kana
lookup in `manifest.json`. See [the recording notes](PROVENANCE.md).

From the game directory, run `node scripts/prepare-runtime-audio.cjs --check`
to verify the catalogue, file hashes and compact manifest. Omit `--check`
to regenerate that lookup after an approved change to the full manifest.
The production build performs the same validation.
