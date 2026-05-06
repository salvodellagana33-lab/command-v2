'use client'

import { useMemo, useState } from 'react'
import { TrendingUp, Target, ScrollText, RotateCcw, Flame, AlertCircle, Award } from 'lucide-react'
import { useProgress, computeTopicStats, overallAccuracy } from '@/lib/revision/progress'

interface Props {
  color: string
}

const TOPICS = ['TA1', 'TA2', 'TA3', 'TA4', 'TA5', 'TA6']

const TOPIC_NAMES: Record<string, string> = {
  TA1: 'Application Software Considerations',
  TA2: 'Data and Flow',
  TA3: 'APIs and Protocols',
  TA4: 'Application Software Security',
  TA5: 'Operational Considerations',
  TA6: 'Legal Considerations',
}

export function Stats({ color }: Props) {
  const { progress, reset } = useProgress()
  const [confirmReset, setConfirmReset] = useState(false)

  const topicStats = useMemo(() => computeTopicStats(progress, TOPICS), [progress])
  const overall    = useMemo(() => overallAccuracy(progress), [progress])

  const totalQuiz = progress.quiz.length
  const totalExamMarks   = progress.exam.reduce((s, a) => s + a.marksAwarded, 0)
  const totalExamPossible = progress.exam.reduce((s, a) => s + a.totalMarks, 0)
  const flashcardsKnown = Object.values(progress.flashcards).filter(s => s === 'known').length
  const flashcardsLearning = Object.values(progress.flashcards).filter(s => s === 'learning').length

  const hasAny = totalQuiz > 0 || progress.exam.length > 0 || flashcardsKnown + flashcardsLearning > 0

  const weakest = topicStats
    .filter(t => t.quizAttempts + t.examTotal > 0)
    .sort((a, b) => a.combinedAccuracy - b.combinedAccuracy)[0]

  const strongest = topicStats
    .filter(t => t.quizAttempts + t.examTotal > 0)
    .sort((a, b) => b.combinedAccuracy - a.combinedAccuracy)[0]

  if (!hasAny) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 gap-5 text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: `${color}15`, border: `1px solid ${color}30` }}
        >
          <TrendingUp size={26} style={{ color }} />
        </div>
        <div className="max-w-sm">
          <h2 className="text-lg font-bold" style={{ color: '#f8fafc' }}>No progress yet</h2>
          <p className="text-sm mt-1.5" style={{ color: 'var(--text-muted)' }}>
            Take a quiz, run a mock exam, or work through some flashcards. Your accuracy per topic will appear here so you can spot weak areas at a glance.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto px-6 py-6">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Headline cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Quiz accuracy',  value: `${Math.round(overall.quiz * 100)}%`, sub: `${totalQuiz} answered`,                         color: '#22c55e', icon: Target },
            { label: 'Exam marks',     value: `${Math.round(overall.exam * 100)}%`, sub: `${totalExamMarks}/${totalExamPossible}`,        color: '#a855f7', icon: ScrollText },
            { label: 'Flashcards',     value: `${flashcardsKnown}`,                  sub: `${flashcardsLearning} learning`,                color: '#f59e0b', icon: Flame },
            { label: 'Mock exams',     value: `${progress.mockExams.length}`,        sub: progress.mockExams.length > 0 ? `last ${Math.round(progress.mockExams[progress.mockExams.length - 1].pct)}%` : '—', color: color, icon: Award },
          ].map(card => {
            const Icon = card.icon
            return (
              <div
                key={card.label}
                className="rounded-2xl p-4"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <Icon size={14} style={{ color: card.color }} />
                <p className="text-2xl font-bold mt-2" style={{ color: '#f8fafc', letterSpacing: '-0.02em' }}>{card.value}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider mt-1" style={{ color: card.color }}>{card.label}</p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{card.sub}</p>
              </div>
            )
          })}
        </div>

        {/* Insight callouts */}
        {(weakest || strongest) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {strongest && (
              <div
                className="rounded-2xl p-4 flex items-start gap-3"
                style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}
              >
                <Award size={16} style={{ color: '#22c55e', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#22c55e' }}>Strongest topic</p>
                  <p className="text-sm font-bold mt-0.5" style={{ color: '#f8fafc' }}>
                    {strongest.topic} — {Math.round(strongest.combinedAccuracy * 100)}%
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{TOPIC_NAMES[strongest.topic]}</p>
                </div>
              </div>
            )}
            {weakest && weakest.topic !== strongest?.topic && (
              <div
                className="rounded-2xl p-4 flex items-start gap-3"
                style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}
              >
                <AlertCircle size={16} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#ef4444' }}>Focus next</p>
                  <p className="text-sm font-bold mt-0.5" style={{ color: '#f8fafc' }}>
                    {weakest.topic} — {Math.round(weakest.combinedAccuracy * 100)}%
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{TOPIC_NAMES[weakest.topic]}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Per-topic table */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <div
            className="px-4 py-2.5 flex items-center justify-between"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
          >
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Per-topic breakdown
            </p>
          </div>
          <div>
            {topicStats.map((t, i) => {
              const pct = Math.round(t.combinedAccuracy * 100)
              const c = t.combinedAccuracy >= 0.8 ? '#22c55e' : t.combinedAccuracy >= 0.6 ? color : t.combinedAccuracy >= 0.4 ? '#f59e0b' : '#ef4444'
              const samples = t.quizAttempts + t.examAttempts
              return (
                <div
                  key={t.topic}
                  className="px-4 py-3"
                  style={{ borderBottom: i < topicStats.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: `${color}18`, color }}>
                        {t.topic}
                      </span>
                      <span className="text-xs" style={{ color: '#f8fafc' }}>{TOPIC_NAMES[t.topic]}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      <span>{t.quizCorrect}/{t.quizAttempts} quiz</span>
                      <span>{t.examMarks}/{t.examTotal} exam</span>
                      <span className="text-xs font-bold tabular-nums" style={{ color: c, minWidth: 36, textAlign: 'right' }}>
                        {samples > 0 ? `${pct}%` : '—'}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: samples > 0 ? `${pct}%` : '0%',
                        background: c,
                        boxShadow: samples > 0 ? `0 0 6px ${c}80` : 'none',
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Mock-exam history */}
        {progress.mockExams.length > 0 && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div className="px-4 py-2.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Mock exam history
              </p>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {[...progress.mockExams].reverse().map((m, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-4 py-2.5"
                  style={{ borderBottom: i < progress.mockExams.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}
                >
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {new Date(m.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{m.awarded}/{m.total}</span>
                    <span className="text-sm font-bold tabular-nums" style={{ color: m.pct >= 70 ? '#22c55e' : m.pct >= 50 ? color : '#ef4444' }}>
                      {Math.round(m.pct)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reset */}
        <div className="flex justify-end">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Wipe all progress?</span>
              <button
                onClick={() => { reset(); setConfirmReset(false) }}
                className="text-[11px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                style={{ background: '#ef444415', color: '#ef4444', border: '1px solid #ef444425' }}
              >
                Confirm reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="text-[11px] px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                style={{ color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg cursor-pointer transition-all"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)' }}
            >
              <RotateCcw size={11} /> Reset progress
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
