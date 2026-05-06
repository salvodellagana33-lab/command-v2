'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { parseToc } from '@/lib/revision/parser'

interface Props {
  content: string
  subject: string
}

export function NotesViewer({ content }: Props) {
  const [search, setSearch] = useState('')
  const [activeSection, setActiveSection] = useState('')
  const contentRef = useRef<HTMLDivElement>(null)
  const toc = parseToc(content)

  // Slugify heading text to id
  function slugify(text: string) {
    return text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
  }

  function scrollToHeading(text: string) {
    const id = slugify(text)
    const el = contentRef.current?.querySelector(`[data-heading="${id}"]`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setActiveSection(text)
    }
  }

  // Highlight search terms
  const displayContent = search.trim()
    ? content
    : content

  // Count search matches
  const matchCount = search.trim()
    ? (content.match(new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')) ?? []).length
    : 0

  // Track scroll position to update active section
  useEffect(() => {
    const container = contentRef.current
    if (!container) return
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting)
        if (visible.length > 0) {
          const heading = visible[0].target.getAttribute('data-heading-text')
          if (heading) setActiveSection(heading)
        }
      },
      { root: container, rootMargin: '-10% 0px -80% 0px', threshold: 0 }
    )
    container.querySelectorAll('[data-heading]').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [content])

  return (
    <div className="flex h-full overflow-hidden">
      {/* ToC sidebar */}
      <div
        className="w-56 shrink-0 overflow-y-auto py-4 px-3 hidden lg:block"
        style={{ borderRight: '1px solid var(--border)' }}
      >
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-3 px-2" style={{ color: 'var(--text-muted)' }}>
          Contents
        </p>
        {toc.map(entry => (
          <button
            key={entry.id}
            onClick={() => scrollToHeading(entry.text)}
            className="w-full text-left text-[11px] py-0.5 px-2 rounded transition-colors truncate block mb-0.5"
            style={{
              paddingLeft: `${(entry.level - 1) * 8 + 8}px`,
              color: activeSection === entry.text ? 'var(--accent)' : 'var(--text-secondary)',
              background: activeSection === entry.text ? 'var(--accent-subtle)' : 'transparent',
              fontWeight: entry.level === 1 ? 600 : 400,
            }}
            title={entry.text}
          >
            {entry.text}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Search bar */}
        <div className="px-6 py-3 shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="relative max-w-lg">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="w-full pl-8 pr-8 py-1.5 rounded-lg text-sm"
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
            />
            {search && (
              <div className="absolute right-8 top-1/2 -translate-y-1/2 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {matchCount}
              </div>
            )}
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Notes content */}
        <div ref={contentRef} className="flex-1 overflow-y-auto px-6 py-6">
          <div className="max-w-3xl mx-auto">
            <MarkdownWithHeadings content={displayContent} search={search} />
          </div>
        </div>
      </div>
    </div>
  )
}

function MarkdownWithHeadings({ content, search }: { content: string; search: string }) {
  function slugify(text: string) {
    return text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
  }

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => {
          const text = String(children)
          const id = slugify(text)
          return (
            <h1
              data-heading={id}
              data-heading-text={text}
              className="text-xl font-bold mt-8 mb-4 pb-2"
              style={{ color: 'var(--text-primary)', borderBottom: '1px solid var(--border)' }}
            >
              {children}
            </h1>
          )
        },
        h2: ({ children }) => {
          const text = String(children)
          const id = slugify(text)
          return (
            <h2
              data-heading={id}
              data-heading-text={text}
              className="text-base font-semibold mt-6 mb-3"
              style={{ color: 'var(--text-primary)' }}
            >
              {children}
            </h2>
          )
        },
        h3: ({ children }) => {
          const text = String(children)
          const id = slugify(text)
          return (
            <h3
              data-heading={id}
              data-heading-text={text}
              className="text-sm font-semibold mt-5 mb-2"
              style={{ color: 'var(--accent)' }}
            >
              {children}
            </h3>
          )
        },
        p: ({ children }) => (
          <p className="text-sm mb-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {children}
          </p>
        ),
        strong: ({ children }) => (
          <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{children}</strong>
        ),
        ul: ({ children }) => (
          <ul className="mb-3 space-y-1 pl-4" style={{ listStyleType: 'disc', color: 'var(--text-secondary)' }}>
            {children}
          </ul>
        ),
        li: ({ children }) => (
          <li className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {children}
          </li>
        ),
        table: ({ children }) => (
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              {children}
            </table>
          </div>
        ),
        th: ({ children }) => (
          <th
            className="text-left px-3 py-2 text-xs font-semibold"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
            }}
          >
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td
            className="px-3 py-2 text-xs"
            style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
          >
            {children}
          </td>
        ),
        hr: () => <hr className="my-6" style={{ borderColor: 'var(--border)' }} />,
        code: ({ children }) => (
          <code
            className="px-1.5 py-0.5 rounded text-xs"
            style={{ background: 'var(--surface-2)', color: 'var(--accent)', fontFamily: 'monospace' }}
          >
            {children}
          </code>
        ),
        blockquote: ({ children }) => (
          <blockquote
            className="pl-4 my-3 text-sm italic"
            style={{ borderLeft: '3px solid var(--accent)', color: 'var(--text-muted)' }}
          >
            {children}
          </blockquote>
        ),
      }}
    >
      {search.trim() ? highlightSearchInMarkdown(content) : content}
    </ReactMarkdown>
  )
}

function highlightSearchInMarkdown(content: string): string {
  return content
}
