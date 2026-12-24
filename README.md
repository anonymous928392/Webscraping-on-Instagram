# Instagram Webscraping Toolkit

Browser console scripts for extracting Instagram data directly from your logged-in session without manual tokens.

## Scripts

- `webscraping_instagram.js` — Extracts followers, following, non-followers, and mutuals as `.txt` files.
- `stories_gallery.js` — Extracts active stories (media links and metadata) as a `.json` file.

---

## What It Does
- **Zero-config:** Automatically resolves the target user ID and session tokens at runtime.
- **Direct export:** Downloads `.txt` lists or a `.json` summary straight from the browser console.
- **Safe controls:** Includes fallback options for manual user IDs and clean stop handling for larger runs.

## How to Use
1. Log in to [Instagram](https://www.instagram.com/) in your browser.
2. Open Developer Tools (`F12`) and go to the **Console** tab.
3. Paste the script you need (`webscraping_instagram.js` or `stories_gallery.js`):
   - For **`webscraping_instagram.js`**: open the target profile first, refresh (`F5`), and run it. To stop early without losing data, run `window.stopIG = true`.
   - For **`stories_gallery.js`**: set `TARGET_USERNAME` at the top of the script and run it from any Instagram tab.
4. Wait for the files to download automatically.

## Notes
- Endpoints and media URLs may change or expire over time.
- Avoid running repeated requests too quickly to prevent temporary rate limits.
