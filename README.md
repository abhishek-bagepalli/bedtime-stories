# little dreams — bedtime story website

A small, mobile-friendly React website for narrated stories and personal voice notes. It is designed to deploy as a static site on GitHub Pages. **No application server or database is required.**

## Run locally

1. Install Node.js 20 or newer: https://nodejs.org/
2. Open this folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:

   ```bash
   npm install
   npm run dev
   ```

5. Open the local URL Vite prints (usually http://localhost:5173).

## Add your recordings

### Recommended: Google Drive sync

Upload voice notes to a Drive folder; GitHub Actions syncs them and redeploys. See **[docs/GOOGLE_DRIVE_SYNC.md](docs/GOOGLE_DRIVE_SYNC.md)** for setup.

- Edit story **titles/descriptions** in `src/data/catalog.json`.
- **Voice note files** come from Drive (or from `public/audio/` locally).
- Run `npm run generate-library` after manual file changes.

### Manual (local)

1. Put audio in `public/audio/<story-id>/`.
2. Run `npm run generate-library`.
3. Commit and deploy.

## Deploy to GitHub Pages

This project includes a GitHub Actions workflow at `.github/workflows/deploy.yml`.

1. Create a GitHub repository named **bedtime-stories**.
2. Push this project to the repository's `main` branch.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.
5. Open the repository's **Actions** tab and wait for “Deploy to GitHub Pages” to finish.
6. Your site will be at `https://YOUR-USERNAME.github.io/bedtime-stories/`.

The Vite base path is already configured for a repository named `bedtime-stories`. If you choose a different repository name, update `/bedtime-stories/` in `vite.config.js` to match it.

## Important notes

- Listening history and favorites are saved in LocalStorage in the browser on that device. They do not sync between devices and can be cleared if browser site data is deleted.
- GitHub Pages sites are public. Do not put private recordings or personal information in a public repository. Anyone who can access the site can access audio files stored in it.
- This starter has the interface and playback logic ready, but it intentionally includes no real voice recordings. Add your MP3s before expecting audio to play.
- The sleep timer pauses playback when it expires. Browser and operating-system power settings can affect timers and background playback, so test on the phone she will use.
- The current “shuffle unheard” action queues stories that already have recordings. Once a story is fully played, it is marked heard. The queue plays each story's recordings in their listed order.
