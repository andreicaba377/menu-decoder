# Menu Decoder

**Read any menu like a local.** Photograph a restaurant menu abroad and get the translation, what's in every dish, the allergens (all 14 EU allergens plus your own) and what the locals actually order.

![Menu Decoder results screen](anna/store/02-results.png)

**Stack:** Next.js 16 · React 19 · Tailwind CSS 4 · Motion · Lenis · Zod · Google Gemini (default) or Claude

## Features

- **Scan:** take a photo with the phone camera, pick one from the gallery or drag & drop it. The photo is resized in the browser before it's sent.
- **Results:** natural translations with pronunciation, a short description and the main ingredients of every dish, allergens, spice level, and vegetarian / vegan / gluten-free labels.
- **Your allergies:** set them once. Pick any of the 14 EU allergens, or search and add anything else (kiwi, pork…). Dishes that contain them are flagged in red, even when the allergen is hidden in a sauce or a traditional recipe, and can be hidden with one tap.
- **What locals order:** regional signatures, the dishes tourists usually miss, and practical ordering tips for that country (cover charges, tipping, what not to ask for).
- **6 interface languages:** English (default), Romanian, Spanish, French, German and Italian, from the globe menu in the top-right corner. The menu translation follows the interface language and can be changed separately.
- **Mobile-ready:** responsive design that can be installed on the home screen ("Add to Home Screen") and opens full-screen like a native app.
- **History:** the last 6 scans are saved locally on the device.
- **No key needed to try it:** the landing page and the example menu (`/scan?demo=1`) work without an API key.

## Screenshots

| Scanner | Dishes and allergens | Dish details |
| --- | --- | --- |
| ![Scanner](anna/store/01-scanner.png) | ![Dishes and allergens](anna/store/03-dishes-and-allergens.png) | ![Dish details](anna/store/04-dish-details.png) |

| Ordering tips | Phone: results | Phone: dish details |
| --- | --- | --- |
| ![Ordering tips](anna/store/05-local-tips.png) | ![Phone results](anna/store/07-phone-results.png) | ![Phone dish details](anna/store/08-phone-dish-details.png) |

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## API key

Scanning real menus needs an AI key. Create a `.env.local` file in the project root (see `.env.example`) and fill in **one** of the keys:

```env
# Option 1 (recommended, has a free tier): Google Gemini
# Get a key at https://aistudio.google.com/apikey
GEMINI_API_KEY=your_key

# Option 2 (paid): Claude, from https://platform.claude.com
ANTHROPIC_API_KEY=your_key
```

- If a Gemini key is present, Gemini is used; otherwise Claude. To force one: `AI_PROVIDER=gemini` or `AI_PROVIDER=claude`.
- Gemini: the app tries `gemini-3.5-flash` and, if there's no answer within 55 seconds, falls back to `gemini-3.1-flash-lite`. Put another model first with `GEMINI_MODEL=...`.
- The Gemini free tier has request limits, and Google may use the data sent to improve its products.
- `.env.local` is git-ignored: never put the key in the code or publish it.

Restart the server after changing `.env.local`.

## On your phone

The phone and the computer must be on the same Wi-Fi network.

```bash
npm run phone
```

This builds the production version and serves it on the local network. The terminal shows an address like `Network: http://192.168.x.x:3000`; open it in the phone's browser. If Windows asks about the firewall, allow access on private networks.

To install it: in Chrome (Android) use the ⋮ menu → "Add to Home screen" / "Install app"; in Safari (iPhone) use Share → "Add to Home Screen".

> On a local network address (`http://`), some browsers only allow full installation over HTTPS. On a deployed site (for example on Vercel) installation works everywhere.

Don't run `npm run phone` and `npm run dev` at the same time: both use port 3000.

## Deployment (optional)

On [Vercel](https://vercel.com): import the repository, then add `GEMINI_API_KEY` under **Settings → Environment Variables**. `.env.local` is not uploaded, so the key has to be set there separately.

## Project structure

| Path | Contents |
| --- | --- |
| `src/app/page.tsx` | Landing page (scroll animations, sticky feature section, scroll-lit text) |
| `src/app/scan/` | The app itself |
| `src/components/scan/` | Scanner, analysis screen, results, filters, allergy picker, dish details panel |
| `src/app/api/decode/route.ts` | API endpoint: validates the request and picks the AI provider |
| `src/lib/ai/` | Gemini and Claude integrations, shared prompt, tolerant JSON parser |
| `src/lib/platform.ts` | Platform layer (decoder, storage, camera) shared by the web and Anna builds |
| `src/lib/schema.ts` | Response schema (dishes, allergens, local picks, tips) |
| `src/i18n/` | Interface translations (one file per language in `dictionaries/`) |
| `src/app/manifest.ts`, `public/icons/` | Installable app (PWA) configuration |
| `anna/` | Anna App build (see below) |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run phone` | Production build served on the local network for phones |
| `npm run build` / `npm start` | Production build and start |
| `npm run lint` | ESLint |
| `npm run anna:build` | Build the Anna App bundle (`anna/bundle`) |
| `npm run anna:validate` | Official Anna checks (`anna-app validate --strict`) |
| `npm run anna:dev` | Run the Anna App in the local Anna harness |
| `npm run anna:selftest` | End-to-end test of the Anna build with a generated menu |

## Anna App version

The `anna/` folder builds the same app as an **Anna App**: a static bundle where the AI and storage are provided by the Anna platform, so no API key is needed. It reuses the components in `src/`, so fixes apply to both versions. Details in [anna/README.md](anna/README.md).

> Allergens are estimated from traditional recipes. If you have severe allergies, always confirm with the restaurant staff.

[Privacy policy](PRIVACY.md)
