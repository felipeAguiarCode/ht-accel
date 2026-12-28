"""Render 5 s previews of the Porsche 917-RS AI concept's V12 Web Audio graph to stereo PCM.

From the project root:
  npm ci
  python -m pip install playwright
  python -m playwright install chromium
  python audio/render.py

Set CHROMIUM to use an existing Chromium executable.
"""

from array import array
import base64
import os
from pathlib import Path
import subprocess
import sys
import wave

from playwright.sync_api import sync_playwright


DIRECTORY = Path(__file__).resolve().parent
ROOT = DIRECTORY.parent
RATE = 48_000
DURATION = 5
VERSIONS = (('plain', 'normal'), ('gulf', 'gulf'), ('hippie', 'hippie'))


def load_bundle():
    cmd = """
      const { buildSync } = require('esbuild')
      const bundle = buildSync({
        entryPoints: ['src/rev.ts'],
        bundle: true, format: 'iife', globalName: 'sound', write: false,
      })
      process.stdout.write(bundle.outputFiles[0].text)
    """
    return subprocess.check_output(['node', '-e', cmd], cwd=ROOT).decode()


def get_pcm(page, style):
    result = page.evaluate("""async style => {
        const audio = await window.sound.renderSample(style)
        if (audio.numberOfChannels !== 2 || audio.sampleRate !== 48000)
            throw new Error('Expected stereo at 48 kHz for ' + style)
        const left = audio.getChannelData(0), right = audio.getChannelData(1)
        const sample = new Float32Array(left.length * 2)
        for (let frame=0;frame<left.length;frame++) {
            sample[frame*2] = left[frame]
            sample[frame*2+1] = right[frame]
        }
        const bytes = new Uint8Array(sample.buffer)
        let text = ''
        for (let i=0;i<bytes.length;i+=16384)
            text += String.fromCharCode(...bytes.subarray(i,i+16384))
        return btoa(text)
    }""", style)
    signal = array('f', base64.b64decode(result))
    if sys.byteorder != 'little':
        signal.byteswap()
    peak = max(map(abs, signal))
    if not .01 < peak < 4 or len(signal) != 2 * DURATION * RATE:
        raise ValueError(f'Unexpected signal for {style}')
    print(f'{style}: peak before normalization {peak:.4f}')
    gain = 29600 / peak
    samples = array('h', (round(v * gain) for v in signal))
    if sys.byteorder != 'little':
        samples.byteswap()
    return samples.tobytes()


def main():
    bundle = load_bundle()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            page = browser.new_page()
            page.add_script_tag(content=bundle)
            for style, name in VERSIONS:
                data = get_pcm(page, style)
                with wave.open(str(DIRECTORY / f'{name}.wav'), 'wb') as stream:
                    stream.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
                    stream.writeframes(data)
                print(f'{name}.wav')
        finally:
            browser.close()


if __name__ == '__main__':
    main()
