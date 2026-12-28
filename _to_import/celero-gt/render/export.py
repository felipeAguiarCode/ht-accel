"""Export the showroom's GLBs and unframed PNGs offline.

Run from the project root after 'npm run build'. Install Playwright and Chromium
as in README.md. Optionally set CHROMIUM to an installed Chromium executable.
"""
from argparse import ArgumentParser
from pathlib import Path
import os
import struct
from playwright.sync_api import sync_playwright

DIST = Path(__file__).resolve().parents[1] / 'dist'
STYLES = [('c', 'plain', 'celero-gt'), ('s', 'teku', 'celero-gt-teku'), ('y', 'apex', 'celero-gt-apex')]
SETS = {
    'models': [('', ''), ('x', '-exposicao')],
    'views': [('1', ''), ('2', '-perfil'), ('3', '-traseira'), ('4', '-topo'),
              ('5', '-cabine'), ('6', '-motor')],
    'details': [('r9', '-frente'), ('rt', '-piloto'), ('r8', '-bancos'), ('r7k', '-escape'),
                ('r0', '-painel'), ('rj', '-asa')],
    'extras': [('rx', '-exposicao'), ('3', '-aberto'), ('r4o', '-motor-aberto'),
               ('r1d', '-portas'), ('rh', '-farois'), ('r!lk', '-serra')],
}


def select(page, keys):
    page.evaluate("""async sequence => {
      for (const key of sequence) {
        if (key === '!') document.getElementById('night').click()
        else window.dispatchEvent(new KeyboardEvent('keydown', {key}))
      }
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }""", keys)


def export(page, target):
    is_model = target.suffix == '.glb'
    with page.expect_download(timeout=180_000) as action:
        if is_model:
            select(page, 'g')
        else:
            page.evaluate("""async name => {
                const canvas = document.getElementById('view')
                const data = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
                if (!data) throw Error('PNG unavailable')
                const link = document.createElement('a')
                link.href = URL.createObjectURL(data)
                link.download = name
                document.body.appendChild(link)
                link.click()
                link.remove()
                setTimeout(() => URL.revokeObjectURL(link.href), 5000)
            }""", target.name)
    tmp = target.with_name(target.name + '.tmp')
    try:
        action.value.save_as(tmp)
        size = tmp.stat().st_size
        with tmp.open('rb') as f:
            header = f.read(24)
        if is_model:
            valid = header[:12] == struct.pack('<4sII', b'glTF', 2, size)
        else:
            valid = header.startswith(b'\x89PNG\r\n\x1a\n') and header[16:24] == struct.pack('>II', 1920, 1080)
        if not valid:
            raise RuntimeError(f'Invalid download: {target.name}')
        tmp.replace(target)
        print(target.name, size, flush=True)
    finally:
        tmp.unlink(missing_ok=True)


def batch(browser, name, folder):
    models = name == 'models'
    width, height = (610, 340) if models else (1920, 1080)
    page = browser.new_page(offline=True, accept_downloads=True, locale='pt-BR',
                            viewport={'width': width, 'height': height}, device_scale_factor=1,
                            reduced_motion='reduce')
    try:
        page.set_default_timeout(120_000)
        page.goto((DIST / 'celero-gt.html').as_uri(), wait_until='domcontentloaded')
        page.wait_for_selector('body.ready', state='attached')
        if page.locator('body.fallback').count():
            raise RuntimeError('WebGL 2 is required to export the model')
        select(page, 'm')
        # Keep exactly the same rasterized livery on both poses. Some GPU
        # drivers round the edges of canvas lettering differently on repaint.
        if models:
            for key, style, stem in STYLES:
                select(page, "r" + key)
                if page.locator('body').get_attribute('data-style') != style:
                    raise RuntimeError(f'Unable to select {style}')
                for sequence, suffix in SETS['models']:
                    if sequence:
                        select(page, sequence)
                    export(page, folder / (stem + suffix + '.glb'))
            return
        for sequence, suffix in SETS[name]:
            for key, style, stem in STYLES:
                select(page, key + sequence if key == 'c' else key)
                if page.locator('body').get_attribute('data-style') != style:
                    raise RuntimeError(f'Unable to select {style}')
                export(page, folder / (stem + suffix + '.png'))
    finally:
        page.close()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('batch', choices=[*SETS, 'all'])
    parser.add_argument('--out', type=Path, default=DIST)
    parser.add_argument('--software', action='store_true', help='Render with SwiftShader')
    opts = parser.parse_args()
    opts.out.mkdir(exist_ok=True, parents=True)
    args = ['--disable-dev-shm-usage']
    if opts.software:
        args.extend(['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=args)
        try:
            for name in SETS if opts.batch == 'all' else [opts.batch]:
                batch(browser, name, opts.out)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
