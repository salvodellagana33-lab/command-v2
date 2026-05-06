'use client'

import { useState, useEffect } from 'react'
import { BookOpen, Layers, Target, RefreshCw, Loader2, BookMarked, ScrollText, Cpu, Heart, Clock, TrendingUp, BookText } from 'lucide-react'
import { NotesViewer } from './NotesViewer'
import { Flashcards } from './Flashcards'
import { Definitions } from './Definitions'
import { Quiz } from './Quiz'
import { ExamMode } from './ExamMode'
import { MockExam } from './MockExam'
import { Stats } from './Stats'
import { CommandWordsModal } from './CommandWordsModal'

type Mode = 'notes' | 'definitions' | 'flashcards' | 'quiz' | 'exam' | 'mock' | 'stats'

interface NotesData {
  content:   string
  title:     string
  subject:   string
  color:     string
  source:    string
  updatedAt: string
}

const COLOR = '#6366f1'

const MODES: { id: Mode; label: string; icon: React.ElementType; description: string }[] = [
  { id: 'notes',       label: 'Notes',       icon: BookOpen,   description: 'Browse the full revision notes' },
  { id: 'definitions', label: 'Definitions', icon: BookMarked, description: 'Searchable glossary of every key term' },
  { id: 'flashcards',  label: 'Flashcards',  icon: Layers,     description: 'Flip through term & definition cards' },
  { id: 'quiz',        label: 'Quiz',        icon: Target,     description: '180 hand-written multiple-choice questions' },
  { id: 'exam',        label: 'Exam',        icon: ScrollText, description: '60 OCR-style exam questions with mark schemes' },
  { id: 'mock',        label: 'Mock',        icon: Clock,      description: 'Timed full-paper simulation, OCR-style' },
  { id: 'stats',       label: 'Stats',       icon: TrendingUp, description: 'Your progress per topic — saved on this device' },
]

export function RevisionHub() {
  const [mode, setMode]       = useState<Mode>('notes')
  const [data, setData]       = useState<NotesData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [showCommandWords, setShowCommandWords] = useState(false)

  async function loadNotes() {
    setLoading(true)
    setError('')
    setData(null)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/api/revision.json`)
      if (!res.ok) {
        const j = await res.json()
        throw new Error(j.error ?? 'Failed to load notes')
      }
      const json = await res.json()
      setData(json)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadNotes() }, [])

  return (
    <div className="flex flex-col h-full overflow-hidden relative z-10">

      {/* Top bar — branding */}
      <div
        className="flex items-center gap-3 px-5 py-3 shrink-0"
        style={{
          background: 'rgba(10,15,30,0.85)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: `linear-gradient(135deg, ${COLOR}, ${COLOR}80)`,
            boxShadow: `0 4px 16px ${COLOR}40`,
          }}
        >
          <Cpu size={15} className="text-white" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold tracking-tight" style={{ color: '#f8fafc', letterSpacing: '-0.01em' }}>
            Command
            <span className="ml-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: COLOR, opacity: 0.8 }}>
              F161 · IT
            </span>
          </p>
          <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
            OCR Cambridge Technical L3 IT — Developing Application Software
          </p>
        </div>
        <button
          onClick={() => setShowCommandWords(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all cursor-pointer"
          style={{
            background: 'rgba(255,255,255,0.04)',
            color: 'var(--text-muted)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
          title="OCR command word reference"
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = COLOR; (e.currentTarget as HTMLElement).style.borderColor = `${COLOR}40` }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)' }}
        >
          <BookText size={10} /> <span className="hidden sm:inline">Command words</span>
        </button>
        <div
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium"
          style={{
            background: 'rgba(255,255,255,0.04)',
            color: 'var(--text-muted)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
          title="Free open revision tool"
        >
          <Heart size={10} style={{ color: '#ef4444' }} /> Free for students
        </div>
      </div>

      {/* Mode tabs */}
      <div
        className="flex items-center gap-0.5 px-5 py-2.5 shrink-0 overflow-x-auto"
        style={{
          background: 'rgba(10,15,30,0.6)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          scrollbarWidth: 'none',
        }}
      >
        {MODES.map(m => {
          const Icon = m.icon
          const isActive = mode === m.id
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer shrink-0"
              title={m.description}
              style={{
                background: isActive ? `${COLOR}18` : 'transparent',
                color:      isActive ? COLOR        : 'var(--text-muted)',
                border:    `1px solid ${isActive ? `${COLOR}30` : 'transparent'}`,
                boxShadow:  isActive ? `0 0 12px ${COLOR}20` : 'none',
              }}
            >
              <Icon size={13} strokeWidth={isActive ? 2.5 : 2} />
              <span className="whitespace-nowrap">{m.label}</span>
            </button>
          )
        })}

        <div className="flex-1 min-w-2" />

        {data && (
          <button
            onClick={loadNotes}
            className="p-1.5 rounded-lg transition-all duration-200 cursor-pointer shrink-0"
            style={{ color: 'var(--text-muted)' }}
            title="Reload notes"
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <RefreshCw size={11} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {loading && (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: `${COLOR}15`, border: `1px solid ${COLOR}25` }}
            >
              <Loader2 size={18} className="animate-spin" style={{ color: COLOR }} />
            </div>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading notes…</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div
              className="text-sm px-5 py-3 rounded-xl max-w-sm text-center"
              style={{ background: '#ef444415', color: '#ef4444', border: '1px solid #ef444425' }}
            >
              {error}
            </div>
            <button
              onClick={loadNotes}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all"
              style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        )}

        {data && !loading && (
          <>
            {mode === 'notes'       && <NotesViewer content={data.content} subject="it" />}
            {mode === 'definitions' && <Definitions content={data.content} subject="it" color={COLOR} />}
            {mode === 'flashcards'  && <Flashcards  content={data.content} subject="it" color={COLOR} />}
            {mode === 'quiz'        && <Quiz        color={COLOR} />}
            {mode === 'exam'        && <ExamMode    color={COLOR} />}
            {mode === 'mock'        && <MockExam    color={COLOR} />}
            {mode === 'stats'       && <Stats       color={COLOR} />}
          </>
        )}
      </div>

      <CommandWordsModal open={showCommandWords} onClose={() => setShowCommandWords(false)} color={COLOR} />
    </div>
  )
}
