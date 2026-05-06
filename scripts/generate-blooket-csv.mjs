import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'data/quiz.json')
const outDir = path.join(root, 'public/blooket')

const HEADER = ['Question #', 'Question', 'Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Time Limit (sec)', 'Correct Answer(s)']
const TIME_LIMIT = 30

function csvCell(v) {
  const s = String(v ?? '')
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function rowFor(q, n) {
  const opts = [...q.options]
  while (opts.length < 4) opts.push('')
  return [n, q.question, ...opts.slice(0, 4), TIME_LIMIT, q.answer + 1].map(csvCell).join(',')
}

function writeCsv(name, rows) {
  const csv = [HEADER.join(','), ...rows].join('\r\n') + '\r\n'
  fs.writeFileSync(path.join(outDir, name), csv)
  console.log(`blooket: wrote ${name} (${rows.length} questions)`)
}

const { questions } = JSON.parse(fs.readFileSync(src, 'utf-8'))
fs.mkdirSync(outDir, { recursive: true })

const topics = ['TA1', 'TA2', 'TA3', 'TA4', 'TA5', 'TA6']
for (const topic of topics) {
  const qs = questions.filter(q => q.topic === topic)
  writeCsv(`${topic.toLowerCase()}.csv`, qs.map((q, i) => rowFor(q, i + 1)))
}
writeCsv('all.csv', questions.map((q, i) => rowFor(q, i + 1)))
