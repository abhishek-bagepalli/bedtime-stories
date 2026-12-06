# Google Drive → GitHub sync

Upload voice notes to Google Drive; GitHub Actions copies them into the site and redeploys. You do **not** need to edit `library.js` for new parts.

## Folder layout in Google Drive

Create one shared folder (this folder’s ID goes in GitHub secrets). Inside it:

```
your-bedtime-inbox/
  ramayana/
    part-01.mp4
    part-02.mp4
  krishna-birth/
    krishna-birth-1.mp4
    ...
  tigers-tale/
    tigers-tale-1.mp4
    ...
  thoughts/                    ← optional
    small-things/
      note-1.mp4
```

- **Story folder names** must match `id` in `src/data/catalog.json` (e.g. `ramayana`, `krishna-birth`).
- **File order** in the app is alphabetical/natural sort (`part-1`, `part-2`, `part-10`, …).
- Supported extensions: `.mp3`, `.mp4`, `.m4a`, `.wav`, `.ogg`, `.webm`, `.aac`. If a file has **no extension** on Drive, sync adds `.m4a` (or similar) when downloading.

## One-time setup

### 1. Google Cloud service account

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project (or pick one).
3. Enable **Google Drive API** (APIs & Services → Library → Google Drive API).
4. IAM & Admin → **Service Accounts** → Create service account (any name).
5. Keys → Add key → **JSON** → download the file.

Copy the service account **email** (looks like `something@project-id.iam.gserviceaccount.com`).

### 2. Share your Drive folder

1. In Google Drive, open your inbox folder.
2. **Share** → add the service account email → **Viewer** (or Editor).
3. Copy the **folder ID** from the URL while you are inside the **inbox** folder (e.g. `little-dreams`), not inside `ramayana/` or another story:  
   `https://drive.google.com/drive/folders/FOLDER_ID_HERE`  
   That inbox should contain **subfolders** `ramayana`, `krishna-birth`, … — not the `.m4a` files themselves.

### 3. GitHub repository secrets

Repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|--------|--------|
| `GOOGLE_DRIVE_FOLDER_ID` | The folder ID from step 2 |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Paste the **entire** JSON key file contents |

Names must match **exactly** (copy-paste from the table). Use **Repository secrets**, not only Environment secrets—the sync workflow reads repo secrets.

If the Action log says `Missing: GOOGLE_DRIVE_FOLDER_ID` (or the JSON secret), the job could not see that secret: add it under **Settings → Secrets and variables → Actions → Repository secrets**, then **Run workflow** again.

### 4. GitHub Pages + Actions

1. **Settings → Pages → Build and deployment → Source** → **GitHub Actions**.
2. Ensure **Deploy to GitHub Pages** workflow has run successfully on `main`.

### 5. Workflow permission (first push with workflows)

If `git push` is rejected for workflow files, run locally:

```bash
gh auth refresh -h github.com -s workflow
```

Then push again.

## Daily workflow (you)

1. Drop a new voice note in the right story folder on Drive (e.g. `ramayana/part-03.mp4`).
2. Either wait for the scheduled sync (every 6 hours UTC), or run **Actions → Sync from Google Drive → Run workflow**.
3. That job commits new audio + regenerated `library.js`; **Deploy to GitHub Pages** runs automatically after sync (sync uses a bot token, so deploy is triggered via `workflow_run`, not a normal push).

## When you add a **new** story series

1. Add an entry to `src/data/catalog.json` (`id`, `title`, `genre`, `description`).
2. Create a matching folder on Drive (`id` = folder name).
3. Push `catalog.json` to GitHub (or commit from Cursor once).
4. Upload parts to Drive; sync handles the rest.

## Local commands

```bash
npm run sync-drive          # needs GOOGLE_DRIVE_FOLDER_ID + GOOGLE_SERVICE_ACCOUNT_JSON in env
npm run generate-library    # rebuild library.js from catalog + public/audio/
npm run deploy              # generate + build + publish to gh-pages branch (manual deploy)
```

## Notes

- Audio lands in the **public git repo** after sync; the site and files are only as private as the repo.
- Sync **does not delete** stories from the catalog—only mirrors files inside each Drive folder into `public/audio/`.
- Removed files on Drive are removed locally on the next sync for that folder.