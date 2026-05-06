'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Shuffle, RotateCcw, Check, X, Eye } from 'lucide-react'
import { parseFlashcards, type Flashcard } from '@/lib/revision/parser'

interface Props {
  content: string
  subject: string
  color: string
}

type CardStatus = 'known' | 'unknown' | 'unseen'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function Flashcards({ content, color }: Props) {
  const allCards = parseFlashcards(content)
  const [deck, setDeck] = useState<Flashcard[]>(allCards)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [status, setStatus] = useState<Record<string, CardStatus>>({})
  const [filter, setFilter] = useState<'all' | 'unknown' | 'unseen'>('all')

  const filtered = deck.filter(c => {
    if (filter === 'unknown') return status[c.id] === 'unknown'
    if (filter === 'unseen') return !status[c.id]
    return true
  })

  const card = filtered[index]

  const known = Object.values(status).filter(s => s === 'known').length
  const unknown = Object.values(status).filter(s => s === 'unknown').length
  const unseen = allCards.length - known - unknown
  const progress = allCards.length > 0 ? (known / allCards.length) * 100 : 0

  function next() {
    setFlipped(false)
    setTimeout(() => setIndex(i => Math.min(i + 1, filtered.length - 1)), 150)
  }

  function prev() {
    setFlipped(false)
    setTimeout(() => setIndex(i => Math.max(i - 1, 0)), 150)
  }

  function markKnown() {
    if (!card) return
    setStatus(s => ({ ...s, [card.id]: 'known' }))
    next()
  }

  function markUnknown() {
    if (!card) return
    setStatus(s => ({ ...s, [card.id]: 'unknown' }))
    next()
  }

  function handleShuffle() {
    setDeck(shuffle(allCards))
    setIndex(0)
    setFlipped(false)
  }

  function handleReset() {
    setDeck(allCards)
    setStatus({})
    setIndex(0)
    setFlipped(false)
    setFilter('all')
  }

  if (allCards.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No flashcards could be parsed from these notes.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      {/* Stats bar */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex gap-3 flex-1">
          {[
            { label: 'Known', count: known, color: '#22c55e' },
            { label: 'Learning', count: unknown, color: '#ef4444' },
            { label: 'Unseen', count: unseen, color: 'var(--text-muted)' },
            { label: 'Total', count: allCards.length, color: 'var(--text-secondary)' },
          ].map(({ label, count, color: c }) => (
            <div key={label} className="text-center">
              <div className="text-lg font-bold" style={{ color: c }}>{count}</div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-1">
          {(['all', 'unseen', 'unknown'] as const).map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setIndex(0); setFlipped(false) }}
              className="px-2.5 py-1 rounded text-xs font-medium transition-colors"
              style={{
                background: filter === f ? color + '22' : 'var(--surface-2)',
                color: filter === f ? color : 'var(--text-secondary)',
                border: `1px solid ${filter === f ? color + '44' : 'var(--border)'}`,
              }}
            >
              {f === 'all' ? 'All' : f === 'unseen' ? 'Unseen' : 'Needs work'}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-1.5">
          <button onClick={handleShuffle} className="p-1.5 rounded transition-colors" style={{ color: 'var(--text-muted)' }} title="Shuffle">
            <Shuffle size={14} />
          </button>
          <button onClick={handleReset} className="p-1.5 rounded transition-colors" style={{ color: 'var(--text-muted)' }} title="Reset">
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full overflow-hidden shrink-0" style={{ background: 'var(--surface-2)' }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${progress}%`, background: color }}
        />
      </div>

      {/* Card area */}
      {filtered.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              {filter === 'unknown' ? 'No cards need work!' : 'No unseen cards left!'}
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Switch filter to see all cards.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Card counter */}
          <div className="text-center text-xs shrink-0" style={{ color: 'var(--text-muted)' }}>
            {index + 1} / {filtered.length}
            {card?.section && (
              <span className="ml-2 px-1.5 py-0.5 rounded text-[10px]" style={{ background: color + '22', color }}>
                {card.section}
              </span>
            )}
          </div>

          {/* The card */}
          <div
            className="flex-1 flex items-center justify-center"
            style={{ perspective: '1200px' }}
          >
            <div
              onClick={() => setFlipped(f => !f)}
              className="relative w-full max-w-2xl cursor-pointer select-none"
              style={{
                height: 'min(320px, 45vh)',
                transformStyle: 'preserve-3d',
                transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                transition: 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              {/* Front */}
              <div
                className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-8"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  background: 'var(--surface-2)',
                  border: `1px solid ${color}33`,
                  boxShadow: `0 0 40px ${color}11`,
                }}
              >
                <div
                  className="absolute top-4 right-4 text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-widest"
                  style={{ background: color + '22', color }}
                >
                  Term
                </div>
                <p className="text-xl font-semibold text-center leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {card?.front}
                </p>
                <p className="absolute bottom-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Click to reveal
                </p>
              </div>

              {/* Back */}
              <div
                className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-8"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  background: 'var(--surface)',
                  border: `1px solid ${color}55`,
                  boxShadow: `0 0 40px ${color}22`,
                }}
              >
                <div
                  className="absolute top-4 left-4 text-xs font-semibold px-2 py-0.5 rounded"
                  style={{ background: color + '22', color }}
                >
                  {card?.front}
                </div>
                <div
                  className="absolute top-4 right-4 text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-widest"
                  style={{ background: '#22c55e22', color: '#22c55e' }}
                >
                  Definition
                </div>
                <p className="text-base text-center leading-relaxed" style={{ color: 'var(--text-secondary)', maxWidth: '90%' }}>
                  {card?.back}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation & marking */}
          <div className="flex items-center justify-between shrink-0 gap-3">
            <button
              onClick={prev}
              disabled={index === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors disabled:opacity-30"
              style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)' }}
            >
              <ChevronLeft size={16} /> Prev
            </button>

            <div className="flex gap-2">
              <button
                onClick={markUnknown}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                style={{ background: '#ef444422', color: '#ef4444', border: '1px solid #ef444444' }}
              >
                <X size={14} /> Still learning
              </button>
              <button
                onClick={() => setFlipped(f => !f)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-all"
                style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
              >
                <Eye size={14} /> Flip
              </button>
              <button
                onClick={markKnown}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                style={{ background: '#22c55e22', color: '#22c55e', border: '1px solid #22c55e44' }}
              >
                <Check size={14} /> Got it
              </button>
            </div>

            <button
              onClick={next}
              disabled={index >= filtered.length - 1}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors disabled:opacity-30"
              style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)' }}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>

          {/* Completion state */}
          {known === allCards.length && (
            <div className="text-center py-2 text-sm font-medium" style={{ color: '#22c55e' }}>
              All {allCards.length} cards known! Reset to go again.
            </div>
          )}
        </>
      )}
    </div>
  )
}
