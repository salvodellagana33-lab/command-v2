import fs from 'fs'
import path from 'path'

const CONFIG_FILE = path.join(process.cwd(), 'local.config.json')

export interface LocalConfig {
  obsidianVaultPath?: string
}

export function readConfig(): LocalConfig {
  try {
    if (!fs.existsSync(CONFIG_FILE)) return {}
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'))
  } catch {
    return {}
  }
}

export function writeConfig(config: LocalConfig) {
  const existing = readConfig()
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...existing, ...config }, null, 2))
}

export function getVaultPath(): string | null {
  return readConfig().obsidianVaultPath ?? null
}

/** Ensure the Command folder structure exists in the vault */
export function ensureVaultFolders(vaultPath: string) {
  const folders = [
    path.join(vaultPath, 'Command'),
    path.join(vaultPath, 'Command', 'Chats'),
    path.join(vaultPath, 'Command', 'Revision'),
    path.join(vaultPath, 'Command', 'Summaries'),
  ]
  for (const folder of folders) {
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true })
  }
}

/** Sanitise a string for use as a filename */
export function safeFilename(name: string): string {
  return name
    .replace(/[/\\:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
}

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

/** Format a chat conversation as Obsidian markdown */
export function formatChatMarkdown(
  title: string,
  messages: ChatMessage[],
  model: string,
  date: Date = new Date()
): string {
  const dateStr = date.toISOString().split('T')[0]
  const timeStr = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  const body = messages
    .map(m => {
      if (m.role === 'user') {
        return `> [!question] You\n> ${m.content.replace(/\n/g, '\n> ')}`
      } else {
        return `> [!note] AI (${model})\n> ${m.content.replace(/\n/g, '\n> ')}`
      }
    })
    .join('\n\n')

  return `---
date: ${dateStr}
model: ${model}
tags:
  - command
  - chat
---

# ${title}

*Saved from Command · ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} ${timeStr} · ${model}*

---

${body}
`
}

/** Format revision notes as Obsidian markdown */
export function formatRevisionMarkdown(
  subjectTitle: string,
  content: string,
  date: Date = new Date()
): string {
  const dateStr = date.toISOString().split('T')[0]
  const tags = subjectTitle.toLowerCase().includes('it') ? ['IT', 'F161']
    : subjectTitle.toLowerCase().includes('business') ? ['Business', 'A-Level']
    : subjectTitle.toLowerCase().includes('engineering') ? ['Engineering', 'F130']
    : ['revision']

  return `---
date: ${dateStr}
tags:
  - command
  - revision
  - ${tags.join('\n  - ')}
---

*Saved from Command · ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}*

${content}
`
}

/** Format an AI-generated summary as Obsidian markdown */
export function formatSummaryMarkdown(
  chatTitle: string,
  summaryText: string,
  model: string,
  date: Date = new Date()
): string {
  const dateStr = date.toISOString().split('T')[0]

  return `---
date: ${dateStr}
type: summary
tags:
  - command
  - summary
---

# Summary: ${chatTitle}

*AI-generated summary from Command · ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · ${model}*

---

${summaryText}
`
}
