/**
 * Downloads story/thought audio from a Google Drive folder into public/audio/.
 *
 * Drive layout (folder ID = GOOGLE_DRIVE_FOLDER_ID):
 *   ramayana/          → public/audio/ramayana/
 *   krishna-birth/     → public/audio/krishna-birth/
 *   thoughts/
 *     small-things/    → public/audio/thoughts/small-things/
 *
 * Share the Drive folder with the service account email (Viewer is enough).
 */
import fs from 'fs'
import path from 'path'
import { pipeline } from 'stream/promises'
import { google } from 'googleapis'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const audioRoot = path.join(root, 'public/audio')

const AUDIO_MIME = new Set([
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'video/mp4',
])
const AUDIO_EXT = new Set(['.mp3', '.mp4', '.m4a', '.wav', '.ogg', '.webm', '.aac'])
const THOUGHTS_FOLDER = 'thoughts'

function isAudioFile(name, mimeType) {
  const ext = path.extname(name).toLowerCase()
  if (AUDIO_EXT.has(ext)) return true
  if (!ext && mimeType && (mimeType.startsWith('audio/') || mimeType === 'video/mp4')) return true
  if (mimeType && [...AUDIO_MIME].some((m) => mimeType.startsWith(m.split('/')[0]))) return true
  return false
}

/** Drive uploads often have no file extension; browsers need one for reliable playback. */
function localAudioName(name, mimeType) {
  if (path.extname(name)) return name
  const mime = (mimeType || '').toLowerCase()
  if (mime.includes('mpeg')) return `${name}.mp3`
  if (mime.includes('wav')) return `${name}.wav`
  if (mime.includes('ogg')) return `${name}.ogg`
  if (mime.includes('webm')) return `${name}.webm`
  if (mime.includes('aac')) return `${name}.aac`
  return `${name}.m4a`
}

async function listChildren(drive, folderId) {
  const files = []
  let pageToken
  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed=false`,
      fields: 'nextPageToken, files(id, name, mimeType)',
      pageSize: 200,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    })
    files.push(...(res.data.files || []))
    pageToken = res.data.nextPageToken
  } while (pageToken)
  return files
}

async function downloadFile(drive, fileId, destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true })
  const res = await drive.files.get(
    { fileId, alt: 'media', supportsAllDrives: true },
    { responseType: 'stream' },
  )
  await pipeline(res.data, fs.createWriteStream(destPath))
}

function pruneDir(dir, keepNames) {
  if (!fs.existsSync(dir)) return
  for (const name of fs.readdirSync(dir)) {
    if (!keepNames.has(name)) {
      fs.unlinkSync(path.join(dir, name))
      console.log('  removed local', path.relative(audioRoot, path.join(dir, name)))
    }
  }
}

async function syncStoryFolder(drive, folderId, folderName, localRelDir) {
  const localDir = path.join(audioRoot, localRelDir)
  const children = await listChildren(drive, folderId)
  const audio = children.filter((f) => f.mimeType !== 'application/vnd.google-apps.folder' && isAudioFile(f.name, f.mimeType))
  const kept = new Set()

  for (const file of audio) {
    const localName = localAudioName(file.name, file.mimeType)
    const dest = path.join(localDir, localName)
    kept.add(localName)
    const exists = fs.existsSync(dest)
    if (!exists) {
      console.log(`  download ${localRelDir}/${localName}`)
      await downloadFile(drive, file.id, dest)
    } else {
      console.log(`  skip (already here) ${localRelDir}/${localName}`)
    }
  }
  pruneDir(localDir, kept)
}

async function main() {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID
  const credsJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON

  if (!folderId || !credsJson) {
    const missing = [
      !folderId && 'GOOGLE_DRIVE_FOLDER_ID',
      !credsJson && 'GOOGLE_SERVICE_ACCOUNT_JSON',
    ].filter(Boolean)
    console.error(`Missing: ${missing.join(', ')}`)
    if (process.env.GITHUB_ACTIONS === 'true') {
      console.error(
        'Add repository secrets (Settings → Secrets and variables → Actions → Repository secrets) with exact names GOOGLE_DRIVE_FOLDER_ID and GOOGLE_SERVICE_ACCOUNT_JSON.',
      )
      process.exit(1)
    }
    console.log('Not set — skipping Drive sync (local dev).')
    process.exit(0)
  }

  const credentials = JSON.parse(credsJson)
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
  })
  const drive = google.drive({ version: 'v3', auth })

  fs.mkdirSync(audioRoot, { recursive: true })
  const top = await listChildren(drive, folderId)
  const topFolders = top.filter((f) => f.mimeType === 'application/vnd.google-apps.folder')
  const topFiles = top.filter((f) => f.mimeType !== 'application/vnd.google-apps.folder')
  console.log(`Inbox: ${topFolders.length} folder(s), ${topFiles.length} file(s) at top level.`)

  if (topFolders.length === 0 && topFiles.some((f) => isAudioFile(f.name, f.mimeType))) {
    const msg =
      'This Drive folder contains audio files but no story subfolders. Use the INBOX folder ID (e.g. little-dreams) that contains ramayana/, krishna-birth/, etc. — not a single story folder.'
    console.error(msg)
    if (process.env.GITHUB_ACTIONS === 'true') process.exit(1)
    return
  }

  if (topFolders.length === 0) {
    const msg =
      'No subfolders found in the Drive inbox. Check GOOGLE_DRIVE_FOLDER_ID and that the inbox is shared with the service account email.'
    console.error(msg)
    if (process.env.GITHUB_ACTIONS === 'true') process.exit(1)
    return
  }

  let syncedStoryFolders = 0
  for (const item of top) {
    if (item.mimeType !== 'application/vnd.google-apps.folder') continue

    if (item.name === THOUGHTS_FOLDER) {
      console.log('Sync thoughts/')
      const thoughtKids = await listChildren(drive, item.id)
      for (const sub of thoughtKids) {
        if (sub.mimeType !== 'application/vnd.google-apps.folder') continue
        console.log(` thoughts/${sub.name}`)
        await syncStoryFolder(drive, sub.id, sub.name, `thoughts/${sub.name}`)
      }
      continue
    }

    console.log(`Sync ${item.name}/`)
    await syncStoryFolder(drive, item.id, item.name, item.name)
    syncedStoryFolders++
  }

  console.log(`Drive sync done. (${syncedStoryFolders} story folder(s) processed)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})