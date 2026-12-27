"""Draw the still pictures with the site's own 3D scene: the first screen, the products and the social card.

    npm run dev                      # in another window
    python3 tools/studio/shoot.py    # needs: pip install playwright opencv-python, then: playwright install chromium

Run it again after changing the company name, the ship, the container or the goods.
"""
import base64
import pathlib
import sys

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
SERVER = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5173'
GPU = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
CLOSE = dict(x=31.75, y=35.5, z=45.5, tx=30.0, ty=33.95, tz=39.6)

# file, width, height, moment in the story, goods, camera
SHOTS = [
    ('src/assets/hero-wide.webp', 1920, 1080, 0, 'spices', None),
    ('src/assets/hero-tall.webp', 900, 1948, 0, 'spices', None),
    ('public/social.jpg', 1200, 630, 0, 'spices', None),
    *[(f'src/assets/products/{g}.webp', 1200, 900, 0.37, g, CLOSE) for g in ('spices', 'rice', 'textiles', 'crafts')],
]

with sync_playwright() as p:
    browser = p.chromium.launch(args=GPU)
    for file, width, height, moment, goods, camera in SHOTS:
        # Drawn half as large again, then reduced, for clean edges.
        page = browser.new_page(viewport={'width': width * 3 // 2, 'height': height * 3 // 2})
        page.goto(f'{SERVER}/tools/studio/studio.html?quality=still')
        page.wait_for_function('window.ready', timeout=120000)
        data = page.evaluate(
            '''async ([moment, goods, camera]) => {
                await shoot(moment, goods, camera);
                return document.querySelector('canvas').toDataURL('image/png');
            }''',
            [moment, goods, camera],
        )
        page.close()
        image = cv2.imdecode(np.frombuffer(base64.b64decode(data.split(',')[1]), np.uint8), cv2.IMREAD_COLOR)
        image = cv2.resize(image, (width, height), interpolation=cv2.INTER_AREA)
        out = ROOT / file
        out.parent.mkdir(parents=True, exist_ok=True)
        quality = [cv2.IMWRITE_JPEG_QUALITY, 84] if out.suffix == '.jpg' else [cv2.IMWRITE_WEBP_QUALITY, 80]
        cv2.imwrite(str(out), image, quality)
        print(f'{file}  {out.stat().st_size // 1024} KB', flush=True)
    browser.close()
