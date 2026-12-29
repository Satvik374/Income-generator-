# Income Generator Hub

A static site template that shows the usual ways a content site earns money, and the
code that connects each one. It is a starting point you finish with your own accounts.

No framework, no build step, no server. Open `index.html` and it runs.

**What it is not:** a way to earn money by itself. The numbers on the page are marked
as illustrative examples. The site earns nothing until you add real ad, payment and
newsletter accounts.

## What works today

| Part | State |
| --- | --- |
| Page content: home, guides, premium plans, tools, contact, privacy | Works |
| Dark/light theme toggle, remembered in the browser | Works |
| Affiliate income calculator | Works, and rejects impossible inputs |
| Google AdSense units | Loads if `ads-config.js` holds a real publisher ID and slot IDs |
| Google Analytics | Loads only when a real `G-XXXXXXXXXX` ID is set |
| Stripe checkout for the three plans | Off until real keys and price IDs are set |
| Newsletter signup | Off until a real endpoint is set |
| Media.net and PropellerAds | Off until real IDs are set |

When a part is not configured, the page says so. It does not fake a successful
signup or order.

## Run it

```bash
npm install     # installs live-server, the only dependency
npm start       # opens http://localhost:3000
```

Or skip npm and open `index.html` in a browser. The calculator and theme work that
way. Ad and payment code needs a real domain to work.

## Test it

```bash
npm test        # node --test tests/*.test.js
```

11 tests cover the pure helpers (email check, calculator maths, placeholder
detection) and the honesty rules: with template values in place, checkout and
newsletter must report themselves as off.

## Turn a feature on

Edit the top of `script.js`:

- `stripePublishableKey`: your `pk_live_...` key.
- `stripePriceIds.starter` / `.pro` / `.elite`: the Price IDs from your Stripe
  dashboard.
- `newsletterEndpoint`: a URL that accepts `POST {"email": "..."}` and answers 2xx.

Edit `ads-config.js` for ads: publisher ID, one slot ID per position, and
`enabled: true` for a second network with a real ID.

Set the Analytics ID in `index.html` (`GA_MEASUREMENT_ID`).

`ads-config.js` loads each ad once on page load and never refreshes an ad unit on a
timer. Auto-refreshing ad units is invalid traffic and gets AdSense accounts
suspended. Keep it that way.

## Deploy

The site is plain files, so any static host works: Render (`render.yaml` is
included), Netlify (`_redirects`, `public/_headers`), GitHub Pages, or Cloudflare
Pages.

`deploy.sh` is a helper for Render. It prepares git and prints the Render steps. It
does not deploy for you.

Set your real domain in `SITE_URL` and in the `homepage` field of `package.json`.

## Files

```
index.html        one page, all sections
styles.css        all styles, light and dark themes
script.js         config, calculator, theme, form checks
ads-config.js     ad networks and the rules for loading them
tests/            node:test checks
render.yaml       Render static site
public/_headers   security headers for Netlify-style hosts
_redirects        single-page rewrite
deploy.sh         Render helper
```

Supporting docs: `ad-setup-guide.md`, `deploy-guide.md`, `build-commands.md`.

## Before you publish

1. Replace the example testimonials with real ones you have permission to use, or
   delete that section.
2. Replace the illustrative income figures with your own measured numbers, or keep
   the note that says they are examples.
3. Add a real contact address in the privacy and contact sections.
4. Check the laws where your readers live: ad disclosure, cookie consent, and tax.

## Licence

MIT.
