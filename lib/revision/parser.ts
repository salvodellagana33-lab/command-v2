export interface Flashcard {
  id: string
  front: string
  back: string
  section: string
}

export interface TocEntry {
  id: string
  level: number
  text: string
}

export interface Definition {
  id: string
  term: string
  definition: string
  topic: string      // e.g. "TA1", "TA5", or "General"
  section: string    // e.g. "Application Platforms"
}

/** Extract flashcards from markdown. Handles:
 *  1. **Term:** Definition  (inline — common in Engineering & Business)
 *  2. **Term** on its own line followed by bullet/text content
 *  3. ### Heading + **Definition:** text block
 */
export function parseFlashcards(markdown: string): Flashcard[] {
  const cards: Flashcard[] = []
  const lines = markdown.split('\n')
  let section = 'General'
  let id = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    // Track current section from headings
    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)/)
    if (headingMatch) {
      section = headingMatch[1].replace(/^TA\d+\s*[–-]\s*/, '').trim()
      continue
    }

    // Skip HR and empty
    if (!trimmed || trimmed === '---') continue

    // Pattern 1: **Term:** Definition (on same line)
    // e.g.  **Atom:** Made from protons...
    const inlineColon = trimmed.match(/^\*\*([^*:]+):\*\*\s+(.+)/)
    if (inlineColon) {
      const front = inlineColon[1].trim()
      const back = stripMarkdown(inlineColon[2].trim())
      if (front.length > 1 && back.length > 3) {
        cards.push({ id: String(id++), front, back, section })
      }
      continue
    }

    // Pattern 1b: **Term:** Definition (colon inside bold)
    // e.g.  **Definition:** The process of...
    const boldWithColonContent = trimmed.match(/^\*\*([^*]+)\*\*:\s+(.+)/)
    if (boldWithColonContent) {
      const front = boldWithColonContent[1].trim()
      const back = stripMarkdown(boldWithColonContent[2].trim())
      if (front.length > 1 && back.length > 3 && front !== 'Definition') {
        cards.push({ id: String(id++), front, back, section })
      }
      continue
    }

    // Pattern 2: **Term** alone on line, followed by definition or bullets
    const boldAlone = trimmed.match(/^\*\*([^*:]+)\*\*$/)
    if (boldAlone) {
      const front = boldAlone[1].trim()
      // Collect following content (skip blanks, stop at next bold/heading/HR)
      const defParts: string[] = []
      let j = i + 1
      while (j < lines.length && defParts.length < 5) {
        const nl = lines[j].trim()
        if (!nl) { j++; continue }
        if (nl.startsWith('**') || nl.startsWith('#') || nl === '---') break
        defParts.push(nl.replace(/^[-*•]\s+/, ''))
        j++
      }
      if (defParts.length > 0 && front.length > 1) {
        const back = stripMarkdown(defParts.slice(0, 3).join(' '))
        cards.push({ id: String(id++), front, back, section })
      }
      continue
    }

    // Pattern 3: ### SubHeading followed by **Definition:** text
    // (already handled above via section tracking + pattern 1b)
  }

  // Deduplicate by front
  const seen = new Set<string>()
  return cards.filter(c => {
    const key = c.front.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** Extract table of contents from markdown headings */
export function parseToc(markdown: string): TocEntry[] {
  const entries: TocEntry[] = []
  const lines = markdown.split('\n')
  let id = 0
  for (const line of lines) {
    const m = line.match(/^(#{1,3})\s+(.+)/)
    if (m) {
      entries.push({
        id: `toc-${id++}`,
        level: m[1].length,
        text: m[2].trim(),
      })
    }
  }
  return entries
}

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim()
}

/**
 * Extract glossary definitions from markdown.
 * Tracks the current TA topic and section to produce a richer dataset
 * than parseFlashcards (which is term/definition only).
 */
export function parseDefinitions(markdown: string): Definition[] {
  const defs: Definition[] = []
  const lines = markdown.split('\n')
  let topic = 'General'
  let section = 'General'
  let id = 0

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (!trimmed || trimmed === '---') continue

    // H1 heading: detect TA topic
    const h1 = trimmed.match(/^#\s+(.+)/)
    if (h1) {
      const taMatch = h1[1].match(/^TA(\d+)/i)
      if (taMatch) topic = `TA${taMatch[1]}`
      else section = h1[1].trim()
      continue
    }

    // H2/H3 heading: section name (strip numbering "1. ", "1.1 ", "A. ")
    const h2 = trimmed.match(/^#{2,3}\s+(.+)/)
    if (h2) {
      section = h2[1]
        .replace(/^[A-Z0-9]+\.[0-9.]*\s+/, '')
        .replace(/^[A-Z]\.\s+/, '')
        .trim()
      continue
    }

    // Pattern A: **Term:** Definition (colon inside bold)
    let m = trimmed.match(/^\*\*([^*]+)\*\*:\s+(.+)/)
    if (m) {
      const term = m[1].trim()
      const def = stripMarkdown(m[2].trim())
      if (term.length > 1 && def.length > 5) {
        defs.push({ id: String(id++), term, definition: def, topic, section })
      }
      continue
    }

    // Pattern B: **Term:** Definition (colon outside bold)
    m = trimmed.match(/^\*\*([^*:]+):\*\*\s+(.+)/)
    if (m) {
      const term = m[1].trim()
      const def = stripMarkdown(m[2].trim())
      if (term.length > 1 && def.length > 5) {
        defs.push({ id: String(id++), term, definition: def, topic, section })
      }
      continue
    }

    // Pattern C: **Term** alone on line, followed by 1-3 lines of definition
    m = trimmed.match(/^\*\*([^*:]+)\*\*$/)
    if (m) {
      const term = m[1].trim()
      const parts: string[] = []
      let j = i + 1
      while (j < lines.length && parts.length < 3) {
        const nl = lines[j].trim()
        if (!nl) { j++; continue }
        if (nl.startsWith('**') || nl.startsWith('#') || nl === '---' || nl.startsWith('|')) break
        parts.push(nl.replace(/^[-*•]\s+/, ''))
        j++
      }
      if (parts.length > 0 && term.length > 1) {
        const def = stripMarkdown(parts.join(' ')).slice(0, 280)
        if (def.length > 5) {
          defs.push({ id: String(id++), term, definition: def, topic, section })
        }
      }
      continue
    }
  }

  // Dedupe by lowercased term, preferring entries with longer definitions
  const map = new Map<string, Definition>()
  for (const d of defs) {
    const key = d.term.toLowerCase()
    const existing = map.get(key)
    if (!existing || existing.definition.length < d.definition.length) {
      map.set(key, d)
    }
  }
  return Array.from(map.values())
}

/** Extract unique TA topics found in the markdown (e.g. ["TA1", "TA2", ...]). */
export function parseTopics(markdown: string): string[] {
  const seen = new Set<string>()
  for (const line of markdown.split('\n')) {
    const m = line.match(/^#\s+TA(\d+)/i)
    if (m) seen.add(`TA${m[1]}`)
  }
  return Array.from(seen).sort((a, b) =>
    Number(a.replace('TA', '')) - Number(b.replace('TA', ''))
  )
}
