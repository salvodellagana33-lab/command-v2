import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'content/revision/it-f161.md')
const out = path.join(root, 'public/api/revision.json')

const content = fs.readFileSync(src, 'utf-8')
const updatedAt = fs.statSync(src).mtime.toISOString()

fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify({
  content,
  title: 'F161 — Developing Application Software',
  subject: 'it',
  color: '#6366f1',
  source: 'Bundled',
  updatedAt,
}))

console.log(`prebake: wrote ${path.relative(root, out)}`)
