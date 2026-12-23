# Ayaan & Zoya Nikah Invitation

A responsive, static wedding invitation with a tap-to-open 3D heart, scratch-to-reveal names and date, cinematic scroll scenes, a framed sample couple portrait, an English and Tamil wedding poem, countdown, map, calendar and downloadable cards.

The heart opens the sealed gift. Tap the gift seal to play the envelope animation and reveal the first scratch card. Both screens wait for a tap, and reduced-motion mode keeps the same steps without the opening animations. Skip intro goes directly to the sealed gift.

## Run locally

Install Node.js 20 or later, then run

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173. Use `PORT=3000 npm run dev` for a different port. No API keys or paid services are required.

## Gallery contact

The public Wedding Gift Gallery phone number is generated from
`WEDDING_GIFT_GALLERY_PHONE` in the environment or the matching labelled line in
the local `.env` file when running `npm run build`. Only the public phone
number is written to `dist/contact-data.js`. Deployments without an environment
override use that checked-in public number. Keep `.env` private.

## Deploy to Vercel

1. Extract this ZIP and upload the project folder to a Git repository.
2. Import the repository into Vercel.
3. The included `vercel.json` sets the build command to `npm run build` and output directory to `dist`. Deploy.

You can also deploy the extracted folder with the Vercel CLI from its root using `npx vercel`.

## Replace the sample portrait

Replace `dist/couple-portrait.webp` with your own image using the same filename. A landscape 3:2 image with both faces near the center works best. The included image is an AI-generated fictional sample. Obtain permission before using a real couple's photo.

## Edit invitation details

- `dist/invite.js` contains the event dates, location and English/Tamil text.
- `dist/index.html` contains the page structure and some hard-coded couple names.
- Search the project for `Ayaan` and `Zoya` to update all names, including downloadable cards and sharing text. Family names appear in `dist/invite.js` and `dist/index.html`.
- `dist/portrait.css` and `dist/portrait.js` control the portrait frame and scroll animation. Reduced-motion preferences are respected.
- `dist/countdown.js`, `dist/cinema.js` and `dist/signature.js` contain the countdown, invitation film and printable card logic.

Run `npm test` to check JavaScript syntax and required assets. The project has no runtime dependencies. Font licenses are in `dist/*.txt`.

Run `npm run test:browser` to verify the manual opening steps, seal proportions, scratch reveals, responsive layouts and reduced-motion flow. The test uses Edge or Chrome. Set `CHROME_PATH` to the browser executable if needed.

## Edit the wedding poem

The four verses and their English/Tamil versions are in dist/illumination.js. The arch and verse layout are styled in dist/reading-scroll.css.
