"""Make the 18 offline WebP previews from the rendered 'views' batch."""
from pathlib import Path
import shutil
import subprocess


ROOT = Path(__file__).resolve().parents[1]
POSTERS = ROOT / 'posters'
VIEWS = {
    '': 'front',
    '-perfil': 'profile',
    '-traseira': 'rear',
    '-topo': 'top',
    '-cabine': 'doors',
    '-motor': 'engine',
}
converter = shutil.which('magick') or shutil.which('convert')
if not converter:
    raise RuntimeError('Install ImageMagick with WebP support.')
POSTERS.mkdir(exist_ok=True)
for style in ['', 'teku', 'apex']:
    for angle, label in VIEWS.items():
        slug = '-' + style if style else ''
        source = ROOT / 'dist' / f'celero-gt{slug}{angle}.png'
        name = style + angle if style else label
        subprocess.run([converter, str(source), '-resize', '1376x774', '-quality', '88',
                        str(POSTERS / f'{name}.webp')], check=True)
