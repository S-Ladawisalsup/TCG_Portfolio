// Read/write one JSON file in a GitHub repo via the REST "contents" API.
// cfg = { owner, repo, path, branch?, token }
const API = 'https://api.github.com'

export class SyncConflict extends Error {}
export class SyncAuthError extends Error {}

const headers = (token, accept = 'application/vnd.github+json') => ({
  Authorization: `Bearer ${token}`,
  Accept: accept,
  'X-GitHub-Api-Version': '2022-11-28',
})

const repoUrl = (cfg) => `${API}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`
const fileUrl = (cfg) => {
  const path = cfg.path.split('/').filter(Boolean).map(encodeURIComponent).join('/')
  const ref = cfg.branch ? `?ref=${encodeURIComponent(cfg.branch)}` : ''
  return { base: `${repoUrl(cfg)}/contents/${path}`, ref }
}

async function fail(res) {
  let message = res.statusText
  try {
    message = (await res.json()).message || message
  } catch {
    /* not JSON */
  }
  if (res.status === 401) throw new SyncAuthError('Token is invalid or expired')
  if (res.status === 403) throw new SyncAuthError(`Access denied: ${message}`)
  if (res.status === 409 || (res.status === 422 && /sha/i.test(message))) throw new SyncConflict(message)
  if (res.status === 404) throw new Error('Repository not found, or the token has no access to it')
  throw new Error(`GitHub ${res.status}: ${message}`)
}

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

function decodeBase64(b64) {
  const bin = atob(b64.replace(/\s/g, ''))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export async function checkAccess(cfg) {
  const res = await fetch(repoUrl(cfg), { headers: headers(cfg.token), cache: 'no-store' })
  if (!res.ok) await fail(res)
  const repo = await res.json()
  return { private: !!repo.private, canPush: repo.permissions ? !!repo.permissions.push : true }
}

// → { sha, data } or null if the file doesn't exist yet
export async function readFile(cfg) {
  const { base, ref } = fileUrl(cfg)
  const res = await fetch(base + ref, { headers: headers(cfg.token), cache: 'no-store' })
  if (res.status === 404) {
    // Distinguish "file not created yet" from "no access to repo"
    await checkAccess(cfg)
    return null
  }
  if (!res.ok) await fail(res)
  const meta = await res.json()
  let text
  if (meta.encoding === 'base64' && meta.content) {
    text = decodeBase64(meta.content)
  } else {
    // Files > 1 MB come without inline content
    const raw = await fetch(base + ref, { headers: headers(cfg.token, 'application/vnd.github.raw+json'), cache: 'no-store' })
    if (!raw.ok) await fail(raw)
    text = await raw.text()
  }
  return { sha: meta.sha, data: JSON.parse(text) }
}

// Throws SyncConflict if the file changed since `sha` was read.
export async function writeFile(cfg, data, sha) {
  const { base } = fileUrl(cfg)
  const body = {
    message: `Update ${cfg.path}`,
    content: encodeBase64(JSON.stringify(data, null, 2) + '\n'),
    ...(cfg.branch ? { branch: cfg.branch } : {}),
    ...(sha ? { sha } : {}),
  }
  const res = await fetch(base, {
    method: 'PUT',
    headers: { ...headers(cfg.token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) await fail(res)
  return (await res.json()).content?.sha
}
