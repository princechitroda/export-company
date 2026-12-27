# export company

The one-page site for our export company: a scroll-driven WebGL shipment story, the company's pages and an enquiry
form. A container ship crosses at first light, a gold container is lifted off her deck, and its doors open on the goods.
The ship, the sea, the container and everything in it are made in code.

    npm install
    npm run dev          # local preview
    npm test             # page, enquiry form, story and pictures
    npm run build        # output in dist/
    npm run check:live   # lists every detail still to be decided

## Filling in the details

`src/data/company.js` holds the name, contacts and registrations. The name written there appears on the page, the
ship's hull, the container and the enquiry. A detail left as `null` shows as a dashed box, and while any are left the
page carries a draft notice and stays out of search engines.

- `src/data/products.js` the four products; `trade.js` the order steps, reasons and questions; `markets.js` the sea routes
- After changing the name, draw the still pictures again: see `tools/studio/shoot.py`

## Where things are

- `src/page/` writes the page from the data when the site is built, so it reads without any script
- `src/enquiry/`, `src/ui/` the enquiry's rules and the page's behaviour
- `src/scroll/` the two opening scenes and the camera, container and light timeline
- `src/gl/` renderer, sky, sea, ship, container and goods

The enquiry form sends to `formEndpoint` if it is set, otherwise it opens WhatsApp, otherwise an email. With none of
them it sends nothing and says so.

## Publishing

`.github/workflows/publish.yml` tests and builds every push, and publishes `main` to GitHub Pages. It needs one
setting, changed once: Settings > Pages > Build and deployment > Source > GitHub Actions.

Add `?quality=full` or `?quality=light` to the address to pin a rendering tier while testing.
