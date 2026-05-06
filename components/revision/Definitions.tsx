'use client'

import { useMemo, useState } from 'react'
import { Search, X, Eye, EyeOff, BookMarked, Filter } from 'lucide-react'
import { parseDefinitions, parseTopics, type Definition } from '@/lib/revision/parser'

interface Props {
  content: string
  subject: string
  color: string
}

type Mode = 'browse' | 'study'

export function Definitions({ content, color }: Props) {
  const allDefs = useMemo(() => parseDefinitions(content), [content])
  const topics  = useMemo(() => parseTopics(content), [content])

  const [search, setSearch]     = useState('')
  const [topic, setTopic]       = useState<string>('all')
  const [mode, setMode]         = useState<Mode>('browse')
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allDefs.filter(d => {
      if (topic !== 'all' && d.topic !== topic) return false
      if (!q) return true
      return d.term.toLowerCase().includes(q) || d.definition.toLowerCase().includes(q)
    })
  }, [allDefs, search, topic])

  // Group by section so the glossary feels organised
  const grouped = useMemo(() => {
    const groups = new Map<string, Definition[]>()
    for (const d of filtered) {
      const key = `${d.topic} · ${d.section}`
      const arr = groups.get(key) ?? []
      arr.push(d)
      groups.set(key, arr)
    }
    return Array.from(groups.entries())
  }, [filtered])

  const revealedCount = Object.values(revealed).filter(Boolean).length

  function toggleAll() {
    if (revealedCount === filtered.length) {
      setRevealed({})
    } else {
      const all: Record<string, boolean> = {}
      for (const d of filtered) all[d.id] = true
      setRevealed(all)
    }
  }

  function toggleOne(id: string) {
    setRevealed(r => ({ ...r, [id]: !r[id] }))
  }

  if (allDefs.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          No definitions could be parsed from these notes.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">

      {/* Toolbar */}
      <div
        className="px-5 py-3 flex flex-wrap items-center gap-3 shrink-0"
        style={{
          background: 'rgba(10,15,30,0.6)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          backdropFilter: 'blur(8px)',
        }}
      >
        {/* Search */}
        <div className="relative flex-1 min-w-[180px] max-w-md">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search terms or definitions…"
            className="w-full pl-8 pr-8 py-1.5 rounded-xl text-xs outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: `1px solid ${search ? `${color}40` : 'rgba(255,255,255,0.08)'}`,
              color: '#f8fafc',
            }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={11} />
            </button>
          )}
        </div>

        {/* Mode toggle */}
        <div
          className="flex items-center gap-0.5 rounded-xl p-0.5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          {([['browse', Eye, 'Browse'], ['study', EyeOff, 'Study']] as const).map(([m, Icon, label]) => (
            <button
              key={m}
              onClick={() => { setMode(m); setRevealed({}) }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all duration-200 cursor-pointer"
              style={{
                background: mode === m ? `${color}20` : 'transparent',
                color: mode === m ? color : 'var(--text-muted)',
                boxShadow: mode === m ? `0 0 8px ${color}25` : 'none',
              }}
              title={m === 'browse' ? 'Show all definitions' : 'Hide definitions, click to reveal'}
            >
              <Icon size={11} />
              {label}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-1.5 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
          <BookMarked size={11} style={{ color }} />
          <span style={{ color: '#f8fafc', fontWeight: 600 }}>{filtered.length}</span>
          {filtered.length !== allDefs.length && <span>/ {allDefs.length}</span>}
          <span>terms</span>
        </div>

        {/* Reveal-all (study mode only) */}
        {mode === 'study' && (
          <button
            onClick={toggleAll}
            className="px-3 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer"
            style={{
              background: `${color}15`,
              color,
              border: `1px solid ${color}30`,
            }}
          >
            {revealedCount === filtered.length ? 'Hide all' : 'Reveal all'}
          </button>
        )}
      </div>

      {/* Topic filter pills */}
      {topics.length > 1 && (
        <div
          className="px-5 py-2.5 flex items-center gap-1.5 overflow-x-auto shrink-0"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
        >
          <Filter size={11} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
          {(['all', ...topics] as const).map(t => {
            const active = topic === t
            const label  = t === 'all' ? 'All topics' : t
            return (
              <button
                key={t}
                onClick={() => setTopic(t)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all duration-200 cursor-pointer shrink-0"
                style={{
                  background: active ? `${color}20` : 'rgba(255,255,255,0.04)',
                  color: active ? color : 'var(--text-muted)',
                  border: `1px solid ${active ? `${color}40` : 'rgba(255,255,255,0.06)'}`,
                  boxShadow: active ? `0 0 10px ${color}25` : 'none',
                }}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {/* Glossary list */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No matches for &ldquo;{search}&rdquo;
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-7">
            {grouped.map(([sectionKey, items]) => (
              <section key={sectionKey}>
                <h3
                  className="text-[10px] font-bold uppercase tracking-widest mb-3 sticky top-0 py-1"
                  style={{
                    color: 'var(--text-muted)',
                    background: 'linear-gradient(180deg, rgba(10,15,30,0.95), rgba(10,15,30,0.85) 80%, transparent)',
                    backdropFilter: 'blur(4px)',
                  }}
                >
                  {sectionKey}
                </h3>
                <div className="space-y-2">
                  {items.map(d => {
                    const show = mode === 'browse' || revealed[d.id]
                    return (
                      <div
                        key={d.id}
                        onClick={() => mode === 'study' && toggleOne(d.id)}
                        className="rounded-xl p-3.5 transition-all duration-200"
                        style={{
                          background: 'rgba(255,255,255,0.025)',
                          border: `1px solid ${show ? `${color}25` : 'rgba(255,255,255,0.06)'}`,
                          cursor: mode === 'study' ? 'pointer' : 'default',
                          boxShadow: show && mode === 'study' ? `0 0 12px ${color}15` : 'none',
                        }}
                        onMouseEnter={e => {
                          if (mode === 'study' && !show) {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'
                          }
                        }}
                        onMouseLeave={e => {
                          if (mode === 'study' && !show) {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.025)'
                          }
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span
                                className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0"
                                style={{ background: `${color}18`, color }}
                              >
                                {d.topic}
                              </span>
                              <h4 className="text-[14px] font-semibold leading-snug" style={{ color: '#f8fafc' }}>
                                {d.term}
                              </h4>
                            </div>
                            {show ? (
                              <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                {d.definition}
                              </p>
                            ) : (
                              <p className="text-[12px] italic" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                                Click to reveal definition
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
