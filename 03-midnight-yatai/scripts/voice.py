"""Recreate the local Japanese audio with Open JTalk, Mei and FFmpeg. See VOICE.md."""

import argparse
import hashlib
import json
import subprocess
import tempfile
import wave
from array import array
from pathlib import Path

DESTINATION = Path(__file__).resolve().parents[1] / "assets" / "voice"
MEI_SHA256 = "f3be49a6838904a6c218790b64e07c3e83c1886e995dca284b413caab19184de"
CREDIT = "Mei (MMDAgent Project Team)"
COPYRIGHT = "© 2009–2013 Nagoya Institute of Technology, Department of Computer Science"
LICENSE = "CC BY 3.0 https://creativecommons.org/licenses/by/3.0/"
DISHES = {
    'tea': ('お茶', 'オチャ'),
    'rice': ('おにぎり', 'オニギリ'),
    'dango': ('団子', 'ダンゴ'),
    'udon': ('うどん', 'ウドン'),
}
AMOUNTS = {
    'one': ('一つ', 'ヒトツ'),
    'two': ('二つ', 'フタツ'),
    'three': ('三つ', 'ミッツ'),
}
PAIRS = [
    ('tea', 'rice'), ('rice', 'dango'), ('dango', 'tea'),
    ('udon', 'tea'), ('rice', 'udon'), ('udon', 'dango'),
]


def lines():
    for name, (word, kana) in DISHES.items():
        yield name, word, kana
        for n, (quantity, reading) in enumerate([('', ''), *AMOUNTS.values()]):
            yield f'{name}-{n}', f'{word}を{quantity}ください', f'{kana}ヲ{reading}クダサイ'
    for name, (word, kana) in AMOUNTS.items():
        yield name, word, kana
    for first, second in PAIRS:
        word, kana = DISHES[first]
        other, reading = DISHES[second]
        yield f'{first}-{second}', f'{word}と{other}をください', f'{kana}ト{reading}ヲクダサイ'
    yield 'thanks', 'ありがとうございます', 'アリガトーゴザイマス'


def measure(path):
    result = subprocess.run([
        'ffmpeg', '-hide_banner', '-nostdin', '-i', path,
        '-af', 'loudnorm=print_format=json', '-f', 'null', '-',
    ], check=True, capture_output=True, text=True)
    report = json.loads(result.stderr[result.stderr.rindex('{'):])
    return float(report['input_i']), float(report['input_tp'])


def trim(path):
    with wave.open(str(path), 'rb') as wav:
        rate = wav.getframerate()
        assert wav.getnchannels() == 1 and wav.getsampwidth() == 2
        data = array('h', wav.readframes(wav.getnframes()))
    start = next(i for i, v in enumerate(data) if abs(v) > 12)
    end = len(data) - next(i for i, v in enumerate(reversed(data)) if abs(v) > 12)
    audio = data[max(0, start - int(rate * .06)):end + int(rate * .11)]
    with wave.open(str(path), 'wb') as wav:
        wav.setparams((1, 2, rate, len(audio), 'NONE', 'not compressed'))
        wav.writeframes(audio.tobytes())
    return len(audio) / rate


def render(options, work, name, word, kana):
    wav = work / (name + '.wav')
    trace = work / (name + '.trace')
    mp3 = work / (name + '.mp3')
    speed = '0.84' if '-' in name or name == 'thanks' else '0.74'
    subprocess.run([
        'open_jtalk', '-x', options.dictionary, '-m', options.model,
        '-r', speed, '-fm', '-1', '-g', '-18', '-ow', wav, '-ot', trace,
    ], input=word + '\n', text=True, check=True)
    rows = trace.read_text(encoding='utf-8').split('\n\n')[0].splitlines()[1:]
    actual = ''.join(row.split(',')[9] for row in rows).replace('’', '')
    if actual != kana:
        raise ValueError(f'Unexpected pronunciation for {word}: {actual} instead of {kana}')
    seconds = trim(wav)
    level, peak = measure(wav)
    gain = min(-18 - level, -2 - peak)
    subprocess.run([
        'ffmpeg', '-nostdin', '-v', 'error', '-i', wav, '-af', f'volume={gain:.2f}dB',
        '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', '-ar', '48000',
        '-metadata', f'title={word}', '-metadata', f'artist={CREDIT}',
        '-metadata', f'copyright={COPYRIGHT}', '-metadata',
        f'comment={LICENSE} • Open JTalk synthesis, speed, pitch, trim and level adjusted',
        mp3,
    ], check=True)
    level, peak = measure(mp3)
    if not (-23 <= level <= -17 and peak <= -1.0):
        raise ValueError(f'Unexpected level for {word}: {level} LUFS, peak {peak} dBTP')
    print(f'{name:10} {seconds:.2f}s  {level:.2f} LUFS  {peak:.2f} dBTP  {actual}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model', type=Path, help='Path to mei_normal.htsvoice')
    parser.add_argument('--dictionary', default='/var/lib/mecab/dic/open-jtalk/naist-jdic')
    options = parser.parse_args()
    if hashlib.sha256(options.model.read_bytes()).hexdigest() != MEI_SHA256:
        raise ValueError('The supplied Mei model differs from the one used by Midnight Yatai.')
    with tempfile.TemporaryDirectory() as tmp:
        for line in lines():
            render(options, Path(tmp), *line)
        DESTINATION.mkdir(parents=True, exist_ok=True)
        for clip in Path(tmp).glob('*.mp3'):
            (DESTINATION / clip.name).write_bytes(clip.read_bytes())


if __name__ == '__main__':
    main()
