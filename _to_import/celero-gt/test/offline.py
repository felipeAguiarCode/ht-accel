"""Check the self-contained viewer with and without WebGL 2, offline."""
from os import environ
from pathlib import Path

from playwright.sync_api import sync_playwright


SOURCE = Path(__file__).resolve().parents[1] / 'dist' / 'celero-gt.html'


def exercise(page, webgl):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('request', lambda req: errors.append(req.url)
            if req.url.startswith(('http:', 'https:')) else None)
    page.set_default_timeout(120_000)
    page.goto(SOURCE.as_uri())
    page.wait_for_selector('body.ready', state='attached')
    assert bool(page.locator('body.fallback').count()) != webgl
    assert page.locator('#street').get_attribute('aria-pressed') == 'true'
    assert page.locator('#editionName').inner_text().upper() == 'HW EXOTICS'
    if webgl:
        page.evaluate("""() => {
          const hit = id => document.getElementById(id).click()
          for (const id of ['sport','silk','street','display']) hit(id)
        }""")
        assert page.locator('body').get_attribute('data-style') == 'plain'
        for toggle in ['doors', 'hood', 'brakes', 'display']:
            assert page.locator('#' + toggle).get_attribute('aria-pressed') == 'true'
        page.evaluate("""() => {
          for (const key of 'rvuhkwii') window.dispatchEvent(new KeyboardEvent('keydown', {key}))
        }""")
        for toggle in ['windows', 'fog', 'bulbs', 'high', 'trunk', 'rims']:
            assert page.locator('#' + toggle).get_attribute('aria-pressed') == 'true'
        for toggle in ['doors', 'hood', 'brakes', 'display', 'noWing']:
            assert page.locator('#' + toggle).get_attribute('aria-pressed') == 'false'
        page.keyboard.press('r')
        page.keyboard.press('t')
        page.keyboard.down('a')
        page.wait_for_function("document.getElementById('throttle').innerText.includes('rpm')")
        page.keyboard.up('a')
        page.wait_for_function("document.getElementById('throttle').getAttribute('aria-pressed')==='false'")
        with page.expect_download() as item:
            page.keyboard.press('p')
        assert item.value.suggested_filename == 'celero-gt.png'
        assert item.value.path().read_bytes()[:8] == b'\x89PNG\r\n\x1a\n'
        print('3D • toggles, throttle and PNG export passed')
    else:
        count = page.evaluate("""async () => {
          const set = new Set()
          for(const id of ['street','sport','silk']) {
            document.getElementById(id).click()
            for(const button of document.querySelectorAll('button[data-shot]')) {
              button.click()
              const bg = document.getElementById('still').style.backgroundImage
              const sample = new Image()
              sample.src = bg.slice(5, -2)
              await sample.decode()
              if(sample.naturalWidth !== 1376 || sample.naturalHeight !== 774) throw Error(id)
              set.add(bg)
            }
          }
          return set.size
        }""")
        assert count == 18
        print('No WebGL • 18 distinct pictures decoded')
    assert not errors, errors


with sync_playwright() as driver:
    for enabled in [False, True]:
        args = ['--disable-dev-shm-usage']
        if enabled:
            args.extend(['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        else:
            args.append('--disable-webgl')
        browser = driver.chromium.launch(executable_path=environ.get('CHROMIUM'), args=args)
        try:
            viewport = dict(width=900, height=520) if enabled else dict(width=390, height=844)
            exercise(browser.new_page(offline=True, accept_downloads=True,
                                      viewport=viewport, reduced_motion='reduce'), enabled)
        finally:
            browser.close()
