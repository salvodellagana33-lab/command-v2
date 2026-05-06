'use client'

import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Clock, ChevronRight, ChevronLeft, Award, RefreshCw,
  Target, Eye, EyeOff, BookText, AlertTriangle, Pause, Play,
  ListChecks, BookOpen,
} from 'lucide-react'
import examData from '@/data/exam.json'
import { useProgress } from '@/lib/revision/progress'
import { CommandWordsModal } from './CommandWordsModal'

interface Props { color: string }

interface ExamQuestion {
  id: string
  topic: string
  type: 'short' | 'extended'
  marks: number
  commandWord: string
  question: string
  markScheme: string[]
  modelAnswer: string
}

type Phase = 'setup' | 'sitting' | 'review' | 'done'

interface QuestionState {
  question:      ExamQuestion
  studentAnswer: string
  selfMarks:     number | null
  showScheme:    boolean
  showModel:     boolean
}

const ALL_QUESTIONS: ExamQuestion[] = (examData as { questions: ExamQuestion[] }).questions
const ALL_TOPICS = ['TA1', 'TA2', 'TA3', 'TA4', 'TA5', 'TA6']

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Build a mock paper that mirrors the real OCR paper:
 * - At least one question per topic area (TA1–TA6 coverage)
 * - Mix of short (2–4 mark) and extended (8–12 mark) questions
 * - Aim for the chosen target mark total (default 50)
 */
function buildMockPaper(targetMarks = 50): ExamQuestion[] {
  const picked: ExamQuestion[] = []
  const usedIds = new Set<string>()

  // 1) one question per TA (preferring extended for variety)
  for (const topic of ALL_TOPICS) {
    const candidates = shuffle(ALL_QUESTIONS.filter(q => q.topic === topic && !usedIds.has(q.id)))
    if (candidates.length > 0) {
      picked.push(candidates[0])
      usedIds.add(candidates[0].id)
    }
  }

  // 2) keep adding short questions until we get close to target
  let remaining = ALL_QUESTIONS.filter(q => !usedIds.has(q.id))
  while (
    picked.reduce((s, q) => s + q.marks, 0) < targetMarks &&
    remaining.length > 0
  ) {
    // mix short and extended, but bias short for early additions
    const totalSoFar = picked.reduce((s, q) => s + q.marks, 0)
    const wantShort  = totalSoFar < targetMarks - 12
    const pool       = wantShort
      ? remaining.filter(q => q.type === 'short')
      : remaining
    if (pool.length === 0) break
    const next = shuffle(pool)[0]
    picked.push(next)
    usedIds.add(next.id)
    remaining = remaining.filter(q => q.id !== next.id)
    if (picked.reduce((s, q) => s + q.marks, 0) >= targetMarks) break
  }

  // Sort by topic order, short questions first within a topic (rough OCR style)
  return picked.sort((a, b) => {
    const taA = parseInt(a.topic.replace('TA', ''), 10)
    const taB = parseInt(b.topic.replace('TA', ''), 10)
    if (taA !== taB) return taA - taB
    if (a.marks !== b.marks) return a.marks - b.marks
    return 0
  })
}

function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function MockExam({ color }: Props) {
  const { recordMockExam, recordExam } = useProgress()

  const [phase, setPhase]                 = useState<Phase>('setup')
  const [duration, setDuration]           = useState(60 * 60 * 1000) // 60 min default
  const [target, setTarget]               = useState(50)
  const [questions, setQuestions]         = useState<QuestionState[]>([])
  const [current, setCurrent]             = useState(0)
  const [endTime, setEndTime]             = useState(0)
  const [paused, setPaused]               = useState(false)
  const [pauseTime, setPauseTime]         = useState(0) // remaining ms when paused
  const [now, setNow]                     = useState(Date.now())
  const [showCommandWords, setShowCommandWords] = useState(false)
  const [confirmFinish, setConfirmFinish] = useState(false)
  const recordedRef = useRef(false)

  // Tick the clock when sitting
  useEffect(() => {
    if (phase !== 'sitting' || paused) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [phase, paused])

  // Auto-finish when timer hits zero
  const remaining = paused ? pauseTime : Math.max(0, endTime - now)
  useEffect(() => {
    if (phase === 'sitting' && !paused && remaining <= 0) {
      finish()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, phase, paused])

  function start() {
    const paper = buildMockPaper(target).map(q => ({
      question:      q,
      studentAnswer: '',
      selfMarks:     null,
      showScheme:    false,
      showModel:     false,
    }))
    setQuestions(paper)
    setCurrent(0)
    setEndTime(Date.now() + duration)
    setNow(Date.now())
    setPaused(false)
    setConfirmFinish(false)
    recordedRef.current = false
    setPhase('sitting')
  }

  function update<K extends keyof QuestionState>(idx: number, key: K, value: QuestionState[K]) {
    setQuestions(qs => qs.map((x, i) => i === idx ? { ...x, [key]: value } : x))
  }

  function pauseToggle() {
    if (paused) {
      // resuming
      setEndTime(Date.now() + pauseTime)
      setPaused(false)
    } else {
      setPauseTime(remaining)
      setPaused(true)
    }
  }

  function finish() {
    setPhase('review')
    setConfirmFinish(false)
  }

  function lockResults() {
    if (recordedRef.current) {
      setPhase('done')
      return
    }
    // Record each exam attempt + mock exam summary into progress
    const totalAwarded = questions.reduce((s, q) => s + (q.selfMarks ?? 0), 0)
    const totalPossible = questions.reduce((s, q) => s + q.question.marks, 0)
    const pct = totalPossible > 0 ? (totalAwarded / totalPossible) * 100 : 0

    questions.forEach(q => {
      if (q.selfMarks !== null) {
        recordExam({
          questionId:   q.question.id,
          topic:        q.question.topic,
          marksAwarded: q.selfMarks,
          totalMarks:   q.question.marks,
          at:           Date.now(),
        })
      }
    })
    recordMockExam({
      date:    Date.now(),
      pct,
      total:   totalPossible,
      awarded: totalAwarded,
    })
    recordedRef.current = true
    setPhase('done')
  }

  function reset() {
    setPhase('setup')
    setQuestions([])
    setCurrent(0)
    recordedRef.current = false
  }

  const totalMarks   = useMemo(() => questions.reduce((s, q) => s + q.question.marks, 0), [questions])
  const totalAwarded = useMemo(() => questions.reduce((s, q) => s + (q.selfMarks ?? 0), 0), [questions])
  const answeredCount = useMemo(() => questions.filter(q => q.studentAnswer.trim().length > 0).length, [questions])

  /* ─── SETUP ─── */
  if (phase === 'setup') {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-7 px-6 overflow-y-auto py-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: `linear-gradient(135deg, ${color}25, ${color}10)`, border: `1px solid ${color}35`, boxShadow: `0 0 30px ${color}20` }}>
            <Clock size={26} style={{ color }} />
          </div>
          <h2 className="text-xl font-bold tracking-tight" style={{ color: '#f8fafc', letterSpacing: '-0.02em' }}>Mock Exam</h2>
          <p className="text-sm mt-1.5 max-w-sm" style={{ color: 'var(--text-muted)' }}>
            A timed paper built from the question bank — covers all six topic areas, mix of short and extended answers. Just like the real thing.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Total marks</p>
          <div className="flex gap-2">
            {[30, 50, 70].map(n => (
              <button key={n} onClick={() => setTarget(n)}
                className="w-16 h-11 px-4 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer"
                style={{
                  background: target === n ? `${color}20` : 'rgba(255,255,255,0.04)',
                  color:      target === n ? color : 'var(--text-muted)',
                  border:    `1px solid ${target === n ? `${color}40` : 'rgba(255,255,255,0.07)'}`,
                  boxShadow:  target === n ? `0 0 16px ${color}20` : 'none',
                }}>{n}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Time limit</p>
          <div className="flex gap-2">
            {[
              { label: '30 min', ms: 30 * 60 * 1000 },
              { label: '60 min', ms: 60 * 60 * 1000 },
              { label: '90 min', ms: 90 * 60 * 1000 },
            ].map(o => (
              <button key={o.ms} onClick={() => setDuration(o.ms)}
                className="px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer"
                style={{
                  background: duration === o.ms ? `${color}20` : 'rgba(255,255,255,0.04)',
                  color:      duration === o.ms ? color : 'var(--text-muted)',
                  border:    `1px solid ${duration === o.ms ? `${color}40` : 'rgba(255,255,255,0.06)'}`,
                  boxShadow:  duration === o.ms ? `0 0 12px ${color}20` : 'none',
                  minWidth: 90,
                }}>{o.label}</button>
            ))}
          </div>
        </div>

        <div
          className="rounded-2xl p-4 max-w-md text-xs leading-relaxed"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', color: 'var(--text-secondary)' }}
        >
          <p className="font-semibold mb-1" style={{ color: '#f8fafc' }}>How this works</p>
          <ul className="space-y-1 list-disc pl-4">
            <li>Paper is generated to cover all six TAs.</li>
            <li>Timer counts down. Pause if you must — but on the real day you can&apos;t.</li>
            <li>When time runs out (or you finish early), reveal the mark scheme and self-grade each answer.</li>
            <li>Your mock score is saved to Stats so you can track improvement.</li>
          </ul>
        </div>

        <button onClick={start}
          className="flex items-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer"
          style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 24px ${color}40, inset 0 1px 0 rgba(255,255,255,0.15)` }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
          <Clock size={15} /> Begin paper
        </button>
      </div>
    )
  }

  /* ─── DONE ─── */
  if (phase === 'done') {
    const pct = totalMarks > 0 ? Math.round((totalAwarded / totalMarks) * 100) : 0
    const grade = pct >= 90 ? 'Distinction' : pct >= 70 ? 'Merit' : pct >= 50 ? 'Pass' : 'Refer'
    const gradeColor = pct >= 90 ? '#22c55e' : pct >= 70 ? color : pct >= 50 ? '#f59e0b' : '#ef4444'

    const radius = 52
    const circ   = 2 * Math.PI * radius
    const offset = circ - (pct / 100) * circ

    return (
      <div className="flex flex-col items-center justify-center h-full gap-7 px-6 overflow-y-auto py-8">
        <div className="relative flex items-center justify-center">
          <svg width="140" height="140" className="-rotate-90">
            <circle cx="70" cy="70" r={radius} fill="none" strokeWidth="6" stroke="rgba(255,255,255,0.06)" />
            <circle cx="70" cy="70" r={radius} fill="none" strokeWidth="6"
              stroke={gradeColor} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
              style={{ filter: `drop-shadow(0 0 8px ${gradeColor}60)`, transition: 'stroke-dashoffset 0.8s ease' }} />
          </svg>
          <div className="absolute text-center">
            <div className="text-3xl font-bold" style={{ color: gradeColor, letterSpacing: '-0.03em' }}>{pct}%</div>
            <div className="text-[10px] font-semibold uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {totalAwarded}/{totalMarks}
            </div>
          </div>
        </div>

        <div className="text-center">
          <div className="text-xl font-bold tracking-tight mb-1" style={{ color: '#f8fafc' }}>{grade}</div>
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {questions.length} questions · saved to Stats
          </div>
        </div>

        <button onClick={reset}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer"
          style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 16px ${color}35` }}>
          <RefreshCw size={13} /> New mock paper
        </button>
      </div>
    )
  }

  /* ─── SITTING / REVIEW shared body ─── */
  const q = questions[current]
  if (!q) return null

  const inReview = phase === 'review'

  return (
    <div className="flex flex-col h-full">
      {/* Top control bar */}
      <div
        className="flex items-center gap-3 px-5 py-2.5 shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(10,15,30,0.6)' }}
      >
        {/* Timer */}
        {!inReview && (
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums"
            style={{
              background: remaining < 5 * 60 * 1000 ? '#ef444415' : `${color}15`,
              color: remaining < 5 * 60 * 1000 ? '#ef4444' : color,
              border: `1px solid ${remaining < 5 * 60 * 1000 ? '#ef444430' : `${color}30`}`,
              boxShadow: remaining < 5 * 60 * 1000 ? '0 0 12px #ef444425' : 'none',
            }}
          >
            <Clock size={11} />
            {formatTime(remaining)}
          </div>
        )}
        {inReview && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
            <ListChecks size={11} />
            Self-grade
          </div>
        )}

        {/* Pause/play */}
        {!inReview && (
          <button onClick={pauseToggle}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-all cursor-pointer"
            style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.06)' }}>
            {paused ? <Play size={11} /> : <Pause size={11} />}
            {paused ? 'Resume' : 'Pause'}
          </button>
        )}

        {/* Command words */}
        <button onClick={() => setShowCommandWords(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-all cursor-pointer"
          style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <BookText size={11} />
          <span className="hidden sm:inline">Command words</span>
        </button>

        <div className="flex-1" />

        {/* Progress chip */}
        <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
          <span style={{ color: '#f8fafc', fontWeight: 600 }}>{answeredCount}</span> / {questions.length} answered
        </div>

        {!inReview && (
          confirmFinish ? (
            <div className="flex items-center gap-2">
              <button onClick={() => setConfirmFinish(false)}
                className="text-[11px] px-2.5 py-1 rounded-lg cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                Cancel
              </button>
              <button onClick={finish}
                className="text-[11px] font-semibold px-3 py-1 rounded-lg cursor-pointer transition-all"
                style={{ background: '#ef444415', color: '#ef4444', border: '1px solid #ef444425' }}>
                Confirm finish
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmFinish(true)}
              className="text-[11px] font-semibold px-3 py-1.5 rounded-xl cursor-pointer transition-all"
              style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
              Finish early
            </button>
          )
        )}

        {inReview && (
          <button onClick={lockResults}
            className="text-[11px] font-semibold px-3 py-1.5 rounded-xl cursor-pointer transition-all"
            style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}>
            Save & finish
          </button>
        )}
      </div>

      {/* Question navigation */}
      <div className="flex items-center gap-1 px-5 py-2 shrink-0 overflow-x-auto"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', scrollbarWidth: 'none' }}>
        {questions.map((qst, i) => {
          const answered  = qst.studentAnswer.trim().length > 0
          const graded    = qst.selfMarks !== null
          const isCurrent = i === current
          let bg = 'rgba(255,255,255,0.04)'
          let textColor = 'var(--text-muted)'
          let border = 'rgba(255,255,255,0.06)'
          if (isCurrent) { bg = `${color}20`; textColor = color; border = `${color}40` }
          else if (inReview && graded) { bg = '#22c55e15'; textColor = '#22c55e'; border = '#22c55e30' }
          else if (!inReview && answered) { bg = '#22c55e15'; textColor = '#22c55e'; border = '#22c55e30' }

          return (
            <button key={qst.question.id} onClick={() => setCurrent(i)}
              className="w-8 h-8 rounded-lg text-[11px] font-bold tabular-nums shrink-0 transition-all cursor-pointer"
              style={{ background: bg, color: textColor, border: `1px solid ${border}` }}
              title={`${qst.question.topic} · ${qst.question.marks} marks`}>
              {i + 1}
            </button>
          )
        })}
      </div>

      {/* Question body */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-3xl mx-auto space-y-4">
          {paused && !inReview && (
            <div
              className="rounded-2xl p-4 flex items-center gap-3"
              style={{ background: '#f59e0b10', border: '1px solid #f59e0b30' }}
            >
              <AlertTriangle size={16} style={{ color: '#f59e0b', flexShrink: 0 }} />
              <p className="text-sm" style={{ color: '#f59e0b' }}>
                Paused. Resume when ready — the real exam will not pause for you.
              </p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
              style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
              {q.question.commandWord}
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: q.question.type === 'extended' ? '#a855f720' : '#22c55e20', color: q.question.type === 'extended' ? '#a855f7' : '#22c55e' }}>
              {q.question.marks} marks · {q.question.type}
            </span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>
              {q.question.topic}
            </span>
          </div>

          <div className="p-5 rounded-2xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)' }}>
            <p className="text-[15px] font-medium leading-relaxed" style={{ color: '#f8fafc' }}>
              {q.question.question}
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <textarea
              value={q.studentAnswer}
              onChange={e => update(current, 'studentAnswer', e.target.value)}
              placeholder={inReview
                ? 'Your answer is locked in review.'
                : (q.question.type === 'extended'
                  ? 'Structure your answer with clear paragraphs. Aim for ~150–250 words.'
                  : 'Write a focused answer addressing every part of the question.')}
              rows={q.question.type === 'extended' ? 12 : 6}
              readOnly={inReview}
              className="w-full px-4 py-3 text-sm resize-none outline-none bg-transparent leading-relaxed"
              style={{ color: '#f8fafc' }} />
            <div className="flex items-center justify-between px-4 py-2 text-[10px]"
              style={{ borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-muted)' }}>
              <span>{q.studentAnswer.trim().split(/\s+/).filter(Boolean).length} words</span>
              <span>{q.studentAnswer.length} chars</span>
            </div>
          </div>

          {/* Review-only reveal panels and self-grading */}
          {inReview && (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={() => update(current, 'showScheme', !q.showScheme)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer"
                  style={{
                    background: q.showScheme ? `${color}15` : 'rgba(255,255,255,0.04)',
                    color:      q.showScheme ? color : 'var(--text-muted)',
                    border:    `1px solid ${q.showScheme ? `${color}30` : 'rgba(255,255,255,0.07)'}`,
                  }}>
                  {q.showScheme ? <EyeOff size={11} /> : <Eye size={11} />}
                  {q.showScheme ? 'Hide' : 'Reveal'} mark scheme
                </button>
                <button onClick={() => update(current, 'showModel', !q.showModel)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer"
                  style={{
                    background: q.showModel ? `${color}15` : 'rgba(255,255,255,0.04)',
                    color:      q.showModel ? color : 'var(--text-muted)',
                    border:    `1px solid ${q.showModel ? `${color}30` : 'rgba(255,255,255,0.07)'}`,
                  }}>
                  {q.showModel ? <EyeOff size={11} /> : <BookOpen size={11} />}
                  {q.showModel ? 'Hide' : 'Reveal'} model answer
                </button>
              </div>

              {q.showScheme && (
                <div className="rounded-2xl p-4" style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color }}>Mark scheme</p>
                  <ul className="space-y-1.5">
                    {q.question.markScheme.map((p, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        <Target size={10} className="mt-1 shrink-0" style={{ color }} />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {q.showModel && (
                <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${color}25` }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color }}>Model answer</p>
                  <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>
                    {q.question.modelAnswer}
                  </p>
                </div>
              )}

              <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
                  Self-grade — marks awarded
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: q.question.marks + 1 }, (_, i) => i).map(n => {
                    const active = q.selfMarks === n
                    return (
                      <button key={n} onClick={() => update(current, 'selfMarks', n)}
                        className="w-9 h-9 rounded-lg text-xs font-bold transition-all cursor-pointer"
                        style={{
                          background: active ? `${color}25` : 'rgba(255,255,255,0.04)',
                          color:      active ? color : 'var(--text-muted)',
                          border:    `1px solid ${active ? `${color}50` : 'rgba(255,255,255,0.06)'}`,
                          boxShadow:  active ? `0 0 10px ${color}30` : 'none',
                        }}>{n}</button>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3">
            <button onClick={() => setCurrent(c => Math.max(0, c - 1))}
              disabled={current === 0}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <ChevronLeft size={13} /> Previous
            </button>

            <button onClick={() => setCurrent(c => Math.min(questions.length - 1, c + 1))}
              disabled={current === questions.length - 1}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.07)' }}>
              Next <ChevronRight size={13} />
            </button>
          </div>

          {inReview && (
            <button onClick={lockResults}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold transition-all cursor-pointer"
              style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 20px ${color}35` }}>
              <Award size={15} /> Save mock paper to Stats
            </button>
          )}
        </div>
      </div>

      <CommandWordsModal open={showCommandWords} onClose={() => setShowCommandWords(false)} color={color} />
    </div>
  )
}
