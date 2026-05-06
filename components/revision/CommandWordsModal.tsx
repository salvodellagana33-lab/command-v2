'use client'

import { X, BookText, Target } from 'lucide-react'
import data from '@/data/command-words.json'

interface Props {
  open: boolean
  onClose: () => void
  color: string
}

interface CommandWord {
  word: string
  marks: string
  what: string
  how: string
  example: string
}

const WORDS: CommandWord[] = (data as { words: CommandWord[] }).words

export function CommandWordsModal({ open, onClose, color }: Props) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, rgba(15,23,42,0.98), rgba(10,15,30,0.98))',
          border: `1px solid ${color}30`,
          boxShadow: `0 20px 60px rgba(0,0,0,0.6), 0 0 60px ${color}25`,
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: `${color}15`, border: `1px solid ${color}30` }}
            >
              <BookText size={15} style={{ color }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: '#f8fafc' }}>OCR Command Words</p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                What examiners want when they say each word
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {WORDS.map(w => (
            <div
              key={w.word}
              className="rounded-xl p-4"
              style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-base font-bold" style={{ color }}>
                  {w.word}
                </h3>
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: `${color}15`, color }}
                >
                  {w.marks}
                </span>
              </div>
              <p className="text-xs leading-relaxed mb-2" style={{ color: 'var(--text-secondary)' }}>
                <span className="font-bold" style={{ color: '#f8fafc' }}>What it wants: </span>
                {w.what}
              </p>
              <p className="text-xs leading-relaxed mb-2" style={{ color: 'var(--text-secondary)' }}>
                <span className="font-bold" style={{ color: '#f8fafc' }}>How to answer: </span>
                {w.how}
              </p>
              <div
                className="flex items-start gap-2 text-[11px] leading-relaxed mt-2 pt-2"
                style={{ borderTop: '1px dashed rgba(255,255,255,0.07)', color: 'var(--text-muted)' }}
              >
                <Target size={10} className="mt-0.5 shrink-0" style={{ color }} />
                <span><span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>Example: </span>{w.example}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className="px-6 py-3 shrink-0 text-center text-[10px]"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}
        >
          Tip: every exam question contains a command word — answer to it, not just the topic.
        </div>
      </div>
    </div>
  )
}
