import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'

// Scan index objects, never the working copy. Refuse incomplete reads instead of passing a partial scan.
function git(...args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  })
}

const privatePath =
  /(?:^|\/)(?:\.hacl(?:-dev)?|\.orca|HACL-Dev(?:-wt)?|\.local|\.codex|\.claude|\.ssh|\.aws|user-data|private-data|\.local-data|\.agents\/skills)(?:\/|$)|(?:^|\/)(?:\.env(?:\..+)?|\.mcp\.json|auth\.json|credentials\.json|orca-data\.json|(?:orca-e2ee-keypair|orca-profile-index|orca-github-cache)\.json|id_(?:rsa|ed25519)|cookies|login data|history\.jsonl|sessions?\.jsonl?|memories?\.jsonl?|MEMORY\.md)$|\.(?:sqlite3?|db)(?:-(?:wal|shm|journal))?$|\.(?:pem|p12|pfx|key|dmp|crash|log|har)$/i
const privateExport =
  /(?:^|\/)(?:(?:screen[ _-]?shot|截屏|屏幕截图|聊天记录|chat[ _-]?export)[^/]*\.(?:png|jpe?g|webp|jsonl?|html|md|txt|zip)|(?:conversations|history|sessions|memories)\.jsonl?|.*\.(?:jsonl|ndjson)\.gz)$/i
const privateContent = [
  ['private key', /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
  [
    'access token',
    /(?:github_pat_|gh[pousr]_|sk-(?:proj-|ant-)?|xox[baprs]-)[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}|Bearer\s+[\w.~-]{24,}/i
  ],
  [
    'credential',
    /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password)["']?\s*[:=]\s*["']?[\w+./=-]{16,}/i
  ],
  ['private URL', /https?:\/\/[^\s/:@]+:[^\s/@]+@/i],
  ['chat export', /"(?:role|author)"\s*:\s*"(?:user|assistant)"\s*,\s*"(?:content|message)"\s*:/]
]
const home = homedir()
const configured = spawnSync('git', ['config', '--global', '--get', 'user.email'], {
  encoding: 'utf8'
}).stdout?.trim()
const privateEmails = [process.env.HACL_PRIVATE_EMAIL, configured]
  .filter((email) => email && !email.endsWith('@users.noreply.github.com'))
  .map((email) => email.toLowerCase())
const findings = new Set()
function flag(ref, path, reason) {
  findings.add(`${ref} ${JSON.stringify(path)} (${reason})`)
}

function scan(commit) {
  const ref = commit?.slice(0, 10) ?? 'index'
  const range = commit
    ? ['diff-tree', '--root', '--no-commit-id', '-r', '--diff-merges=first-parent', commit]
    : ['diff', '--cached']
  const args = [...range, '--no-renames', '--no-ext-diff', '--no-textconv', '--diff-filter=ACMT']
  const files = git(...args, '--name-only', '-z', '--')
    .split('\0')
    .filter(Boolean)
  for (const file of files) {
    if (
      /^(?:agent-hooks|projects|workspaces|host-settings)\//i.test(file) ||
      privateExport.test(file) ||
      (privatePath.test(file) && !/^(.+\/)?\.env\.(example|sample|template)$/.test(file)) ||
      file === 'resources/icon-source/hacl/prompt.md'
    ) {
      flag(ref, file, 'private file')
    }
  }
  if (!files.length) {
    return
  }
  const patch = git(...args, '--no-color', '--unified=0', '--patch', '--')
  let file = ''
  let hunk = false
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) {
      hunk = false
      file = line.slice(11).split(' b/').pop()
      continue
    }
    if (line.startsWith('@@ ')) {
      hunk = true
    }
    if (!hunk || !line.startsWith('+')) {
      continue
    }
    if (
      home.length > 3 &&
      (line.includes(`${home}/`) ||
        line.includes(`${home}\\`) ||
        line.includes(`${home.replaceAll('\\', '\\\\')}\\\\`))
    ) {
      flag(ref, file, 'local home path')
    }
    if (privateEmails.some((email) => line.toLowerCase().includes(email))) {
      flag(ref, file, 'private email')
    }
    for (const [reason, pattern] of privateContent) {
      if (pattern.test(line)) {
        flag(ref, file, reason)
      }
    }
  }
}

function scanPush(remote, input) {
  const seen = new Set()
  for (const update of input.trim().split('\n')) {
    if (!update) {
      continue
    }
    const [, local, , base] = update.split(' ')
    if (/^0+$/.test(local)) {
      continue
    }
    if (![local, base].every((sha) => /^[0-9a-f]{40,64}$/.test(sha))) {
      throw new Error('invalid ref')
    }
    const args = ['rev-list', local]
    if (!/^0+$/.test(base)) {
      args.push(`^${base}`)
    } else if (/^[\w.-]+$/.test(remote)) {
      args.push('--not', `--remotes=${remote}`)
    }
    for (const sha of git(...args, '--').split('\n')) {
      if (!sha || seen.has(sha)) {
        continue
      }
      seen.add(sha)
      scan(sha)
    }
  }
}

try {
  const mode = process.argv[2]
  if (mode === 'pre-push') {
    scanPush(process.argv[3], readFileSync(0, 'utf8'))
  } else if (mode === 'pre-commit') {
    scan()
  } else {
    throw new Error('invalid mode')
  }
  for (const finding of findings) {
    console.error('[HACL] blocked', finding)
  }
  if (findings.size) {
    process.exitCode = 1
  }
} catch {
  console.error(
    '[HACL] Privacy scan incomplete. Verify Git history, object availability and diff size before retrying.'
  )
  process.exitCode = 1
}
