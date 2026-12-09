# Daybook

A small offline-first notebook web app (PWA) for phones.

- Works offline. Every change is saved on the device first, then synced.
- Syncs to a **private** GitHub repo that you choose when you unlock the app, using a fine-grained token that only you hold. The token stays on the device.
- This repo holds only the app code. It contains no content or data.

## Use

1. Open the GitHub Pages link on your phone.
2. iPhone: Safari › Share › Add to Home Screen. Android: Chrome › Install app.
3. Open it from the Home Screen and unlock with your private repo name and token.

The private repo needs a content file (default `content/planner.json`). Data is written to `data/` and recordings to `recordings/`.
