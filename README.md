# Instagram Followers & Following Extractor

Browser console script to extract **followers**, **following**, **don't follow back**, **I don't follow back**, and **mutuals** for any public profile (or private profile accessible from your logged-in session) on Instagram, exporting them as `.txt` files.

## What Changed?
Instagram deprecated its older endpoints (`/web/search/topsearch/` and GraphQL `query_hash`). This version uses:
- **Automatic `USER_ID` extraction** from the open profile's HTML (with a `MANUAL_USER_ID` fallback).
- **Friendships API v1** (`/api/v1/friendships/{id}/{followers|following}/`).
- **Parallel requests** (`Promise.all`), adaptive batch sizing (`100 -> 50 -> 20 -> 12`), and automatic backoff on `429` rate limits.
- **Clean stop control** via `window.stopIG = true`.

## How to Use
1. Log in to [Instagram](https://www.instagram.com/) in your browser.
2. Open the target profile (`https://www.instagram.com/username/`) and refresh the page (`F5`).
3. Open Developer Tools (`F12`) and go to the **Console** tab.
4. Paste the contents of `webscraping_instagram.js` and press **Enter**.
5. Wait for it to finish. Five files will download automatically:
   - `followers_<username>.txt`
   - `followings_<username>.txt`
   - `no_me_siguen_<username>.txt`
   - `no_les_sigo_<username>.txt`
   - `mutuos_<username>.txt`

## Stop Without Losing Data
If a profile is large and you want to stop early, run this in the console:
```js
window.stopIG = true
