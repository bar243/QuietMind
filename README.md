# Quiet

A calm card feed to reach for instead of the scroll. One thing at a time — a
quote, an uncommon word, a reflection prompt, a piece of public-domain art, or a
fact. No likes, no counts, no notifications. A gentle "good place to stop" card
appears every 20 swipes.

Swipe up on a phone. On a laptop, scroll down, or press the spacebar / arrow keys.

---

## Put it on GitHub Pages

You'll have a live, installable app at `https://YOUR-USERNAME.github.io/quiet/`.

1. **Make a repo.** On github.com, click **New repository**. Name it `quiet`,
   set it to **Public**, and click **Create repository**.

2. **Upload these files.** On the new repo's page, click **uploading an existing
   file** (or **Add file → Upload files**). Drag in *all* of these, keeping them
   flat (no folder):
   - `index.html`
   - `style.css`
   - `content.js`
   - `app.js`
   - `sw.js`
   - `manifest.webmanifest`
   - `icon-192.png`
   - `icon-512.png`

   Then click **Commit changes**.

3. **Turn on Pages.** Go to **Settings → Pages**. Under **Source**, choose
   **Deploy from a branch**. Set the branch to **main** and the folder to
   **/ (root)**. Click **Save**.

4. **Wait ~1 minute**, then open `https://YOUR-USERNAME.github.io/quiet/`.
   (The first load needs internet; after that it works offline.)

## Install it on your phone

- **iPhone (Safari):** open the link → Share button → **Add to Home Screen**.
- **Android (Chrome):** open the link → menu (⋮) → **Install app** / **Add to
  Home screen**.

It then opens full-screen like a normal app, and works offline.

---

## Make it yours

All the words live in **`content.js`** — open it and edit the lists. Each item
is just text in quotes:

- `stoic` — Stoic passages (`["quote", "author"]`)
- `quotes` — quotes from any thinker (`["quote", "author"]`)
- `words` — uncommon words (`["Word", "n.", "definition"]`)
- `prompts` — reflection prompts (just `"a sentence"`)
- `art` — bundled public-domain artworks (advanced; needs the museum's `image_id`)

Add or delete lines, keep the commas, save, and re-upload the file to GitHub.

**When you change any file**, also open `sw.js` and bump the version — change
`"quiet-v1"` to `"quiet-v2"` (and so on). That tells phones to load the new
version instead of the cached old one.

## How the offline part works

- The app itself and all the bundled words/art are cached on first visit, so it
  opens instantly with no internet.
- Live art (from the Art Institute of Chicago) and facts (from Wikipedia) load
  when you're online, and each one you see gets cached — so it's there next time
  even offline. When you're offline and something new can't load, it quietly
  shows a bundled card instead.

Art is from the Art Institute of Chicago's open collection (CC0 / public domain).
Facts are from Wikipedia.
