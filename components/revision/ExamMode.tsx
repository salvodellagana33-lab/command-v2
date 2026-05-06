'use client'

import { useMemo, useState } from 'react'
import {
  ChevronRight, Award, RefreshCw, ScrollText, Target, Eye, EyeOff,
  BookOpen,
} from 'lucide-react'
import examData from '@/data/exam.json'
import { useProgress } from '@/lib/revision/progress'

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

type Phase = 'setup' | 'active' | 'done'

interface QuestionState {
  question:   ExamQuestion
  studentAnswer: string
  selfMarks:  number | null   // user-recorded marks
  showScheme: boolean
  showModel:  boolean
}

const ALL_QUESTIONS: ExamQuestion[] = (examData as { questions: ExamQuestion[] }).questions

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function ExamMode({ color }: Props) {
  const allTopics = useMemo(() => Array.from(new Set(ALL_QUESTIONS.map(q => q.topic))).sort(), [])
  const { recordExam } = useProgress()

  const [phase, setPhase]               = useState<Phase>('setup')
  const [count, setCount]               = useState(4)
  const [mix, setMix]                   = useState<'short' | 'extended' | 'mixed'>('mixed')
  const [topic, setTopic]               = useState<string>('all')
  const [questions, setQuestions]       = useState<QuestionState[]>([])
  const [current, setCurrent]           = useState(0)

  function startExam() {
    let pool = ALL_QUESTIONS
    if (topic !== 'all') pool = pool.filter(q => q.topic === topic)
    if (mix !== 'mixed') pool = pool.filter(q => q.type === mix)
    if (pool.length === 0) pool = ALL_QUESTIONS

    const picked = shuffle(pool).slice(0, Math.min(count, pool.length))
    setQuestions(picked.map(q => ({
      question: q,
      studentAnswer: '',
      selfMarks: null,
      showScheme: false,
      showModel: false,
    })))
    setCurrent(0)
    setPhase('active')
  }

  function update<K extends keyof QuestionState>(key: K, value: QuestionState[K]) {
    setQuestions(qs => qs.map((x, i) => i === current ? { ...x, [key]: value } : x))
    if (key === 'selfMarks' && typeof value === 'number') {
      const q = questions[current]
      if (q) {
        recordExam({
          questionId:   q.question.id,
          topic:        q.question.topic,
          marksAwarded: value,
          totalMarks:   q.question.marks,
          at:           Date.now(),
        })
      }
    }
  }

  function next() {
    if (current < questions.length - 1) setCurrent(c => c + 1)
    else setPhase('done')
  }

  function reset() {
    setPhase('setup')
    setQuestions([])
    setCurrent(0)
  }

  /* ─── SETUP ─── */
  if (phase === 'setup') {
    const filteredCount = (() => {
      let pool = ALL_QUESTIONS
      if (topic !== 'all') pool = pool.filter(q => q.topic === topic)
      if (mix !== 'mixed') pool = pool.filter(q => q.type === mix)
      return pool.length
    })()

    return (
      <div className="flex flex-col items-center justify-center h-full gap-7 px-6 overflow-y-auto py-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: `linear-gradient(135deg, ${color}25, ${color}10)`, border: `1px solid ${color}35`, boxShadow: `0 0 30px ${color}20` }}>
            <ScrollText size={26} style={{ color }} />
          </div>
          <h2 className="text-xl font-bold tracking-tight" style={{ color: '#f8fafc', letterSpacing: '-0.02em' }}>F161 Exam Bank</h2>
          <p className="text-sm mt-1.5 max-w-sm" style={{ color: 'var(--text-muted)' }}>
            {ALL_QUESTIONS.length} OCR-style exam questions with mark schemes and model answers. Self-graded.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Questions</p>
          <div className="flex gap-2">
            {[3, 4, 6, 8].map(n => (
              <button key={n} onClick={() => setCount(n)}
                className="w-13 h-11 px-4 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer"
                style={{
                  background: count === n ? `${color}20` : 'rgba(255,255,255,0.04)',
                  color:      count === n ? color : 'var(--text-muted)',
                  border:    `1px solid ${count === n ? `${color}40` : 'rgba(255,255,255,0.07)'}`,
                  boxShadow:  count === n ? `0 0 16px ${color}20` : 'none',
                }}>
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Style</p>
          <div className="flex gap-2">
            {(['short', 'mixed', 'extended'] as const).map(m => (
              <button key={m} onClick={() => setMix(m)}
                className="px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer capitalize"
                style={{
                  background: mix === m ? `${color}20` : 'rgba(255,255,255,0.04)',
                  color:      mix === m ? color : 'var(--text-muted)',
                  border:    `1px solid ${mix === m ? `${color}40` : 'rgba(255,255,255,0.06)'}`,
                  boxShadow:  mix === m ? `0 0 12px ${color}20` : 'none',
                }}>
                {m === 'short' ? 'Short (2–4)' : m === 'extended' ? 'Extended (8–12)' : 'Mixed'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5 max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Topic</p>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {(['all', ...allTopics] as const).map(t => {
              const active = topic === t
              return (
                <button key={t} onClick={() => setTopic(t)}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200 cursor-pointer"
                  style={{
                    background: active ? `${color}20` : 'rgba(255,255,255,0.04)',
                    color:      active ? color : 'var(--text-muted)',
                    border:    `1px solid ${active ? `${color}40` : 'rgba(255,255,255,0.07)'}`,
                    boxShadow:  active ? `0 0 12px ${color}20` : 'none',
                  }}>
                  {t === 'all' ? 'All' : t}
                </button>
              )
            })}
          </div>
        </div>

        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {filteredCount} question{filteredCount === 1 ? '' : 's'} match your filter
        </p>

        <button onClick={startExam} disabled={filteredCount === 0}
          className="flex items-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer disabled:opacity-50"
          style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 24px ${color}40, inset 0 1px 0 rgba(255,255,255,0.15)` }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
          <ScrollText size={15} />
          Start exam
        </button>
      </div>
    )
  }

  /* ─── DONE ─── */
  if (phase === 'done') {
    const totalMarks   = questions.reduce((s, q) => s + q.question.marks, 0)
    const totalAwarded = questions.reduce((s, q) => s + (q.selfMarks ?? 0), 0)
    const pct = totalMarks > 0 ? Math.round((totalAwarded / totalMarks) * 100) : 0
    const grade =
      pct >= 90 ? 'Distinction' :
      pct >= 70 ? 'Merit'       :
      pct >= 50 ? 'Pass'        : 'Refer';
    const gradeColor =
      pct >= 90 ? '#22c55e' :
      pct >= 70 ? color      :
      pct >= 50 ? '#f59e0b'  : '#ef4444'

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
            {questions.length} questions · {totalMarks} marks total
          </div>
        </div>

        <div className="w-full max-w-2xl max-h-72 overflow-y-auto rounded-2xl"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {questions.map((q, i) => {
            const marks  = q.selfMarks ?? 0
            const total  = q.question.marks
            const ratio  = marks / total
            const c      = ratio >= 0.9 ? '#22c55e' : ratio >= 0.7 ? color : ratio >= 0.5 ? '#f59e0b' : '#ef4444'
            return (
              <div key={q.question.id} className="flex items-start gap-3 px-4 py-3"
                style={{ borderBottom: i < questions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                <div className="shrink-0 w-12 h-9 rounded-xl flex items-center justify-center text-[11px] font-bold tabular-nums"
                  style={{ background: `${c}15`, color: c, border: `1px solid ${c}30` }}>
                  {marks}/{total}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate" style={{ color: '#f8fafc' }}>{q.question.question}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {q.question.commandWord} · {q.question.type}
                  </p>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0 font-medium" style={{ background: `${color}15`, color }}>
                  {q.question.topic}
                </span>
              </div>
            )
          })}
        </div>

        <button onClick={reset}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer"
          style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 16px ${color}35` }}>
          <RefreshCw size={13} /> New exam
        </button>
      </div>
    )
  }

  /* ─── ACTIVE ─── */
  const q = questions[current]
  if (!q) return null

  return (
    <div className="flex flex-col h-full">
      {/* Progress */}
      <div className="px-6 pt-4 pb-3 shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
                {q.question.commandWord}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{
                  background: q.question.type === 'extended' ? '#a855f720' : '#22c55e20',
                  color:      q.question.type === 'extended' ? '#a855f7'   : '#22c55e',
                }}>
                {q.question.marks} marks · {q.question.type}
              </span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>
                {q.question.topic}
              </span>
            </div>
            <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {current + 1} <span style={{ opacity: 0.5 }}>/</span> {questions.length}
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div className="h-full rounded-full transition-all duration-500"
              style={{ width: `${((current + 1) / questions.length) * 100}%`, background: `linear-gradient(90deg, ${color}, ${color}cc)`, boxShadow: `0 0 8px ${color}60` }} />
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-3xl mx-auto space-y-4">

          {/* Question */}
          <div className="p-5 rounded-2xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)' }}>
            <p className="text-[15px] font-medium leading-relaxed" style={{ color: '#f8fafc' }}>{q.question.question}</p>
          </div>

          {/* Answer textarea */}
          <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <textarea
              value={q.studentAnswer}
              onChange={e => update('studentAnswer', e.target.value)}
              placeholder={q.question.type === 'extended'
                ? 'Structure your answer with clear paragraphs. Aim for ~150–250 words.'
                : 'Write a focused answer. Address every part of the question.'}
              rows={q.question.type === 'extended' ? 12 : 6}
              className="w-full px-4 py-3 text-sm resize-none outline-none bg-transparent leading-relaxed"
              style={{ color: '#f8fafc' }} />
            <div className="flex items-center justify-between px-4 py-2 text-[10px]"
              style={{ borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.2)', color: 'var(--text-muted)' }}>
              <span>{q.studentAnswer.trim().split(/\s+/).filter(Boolean).length} words</span>
              <span>{q.studentAnswer.length} chars</span>
            </div>
          </div>

          {/* Reveal toggles */}
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => update('showScheme', !q.showScheme)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer"
              style={{
                background: q.showScheme ? `${color}15` : 'rgba(255,255,255,0.04)',
                color:      q.showScheme ? color : 'var(--text-muted)',
                border:    `1px solid ${q.showScheme ? `${color}30` : 'rgba(255,255,255,0.07)'}`,
              }}>
              {q.showScheme ? <EyeOff size={11} /> : <Eye size={11} />}
              {q.showScheme ? 'Hide' : 'Reveal'} mark scheme
            </button>

            <button onClick={() => update('showModel', !q.showModel)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer"
              style={{
                background: q.showModel ? `${color}15` : 'rgba(255,255,255,0.04)',
                color:      q.showModel ? color : 'var(--text-muted)',
                border:    `1px solid ${q.showModel ? `${color}30` : 'rgba(255,255,255,0.07)'}`,
              }}>
              {q.showModel ? <EyeOff size={11} /> : <BookOpen size={11} />}
              {q.showModel ? 'Hide' : 'Reveal'} model answer
            </button>
          </div>

          {/* Mark scheme */}
          {q.showScheme && (
            <div className="rounded-2xl p-4" style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color }}>Mark scheme — what an examiner is looking for</p>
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

          {/* Model answer */}
          {q.showModel && (
            <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${color}25` }}>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color }}>Model answer (full marks)</p>
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>
                {q.question.modelAnswer}
              </p>
            </div>
          )}

          {/* Self-grading */}
          {(q.showScheme || q.showModel) && (
            <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
                Self-grade — How many marks did you actually hit?
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: q.question.marks + 1 }, (_, i) => i).map(n => {
                  const active = q.selfMarks === n
                  return (
                    <button key={n} onClick={() => update('selfMarks', n)}
                      className="w-9 h-9 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
                      style={{
                        background: active ? `${color}25` : 'rgba(255,255,255,0.04)',
                        color:      active ? color : 'var(--text-muted)',
                        border:    `1px solid ${active ? `${color}50` : 'rgba(255,255,255,0.06)'}`,
                        boxShadow:  active ? `0 0 10px ${color}30` : 'none',
                      }}>
                      {n}
                    </button>
                  )
                })}
              </div>
              <p className="text-[10px] mt-2" style={{ color: 'var(--text-muted)' }}>
                Compare your answer to the mark scheme bullets and tick how many you genuinely hit.
              </p>
            </div>
          )}

          {/* Next */}
          {q.selfMarks !== null && (
            <button onClick={next}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer"
              style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 20px ${color}35, inset 0 1px 0 rgba(255,255,255,0.15)` }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
              {current < questions.length - 1
                ? <><span>Next question</span><ChevronRight size={15} /></>
                : <><Award size={15} /><span>See final results</span></>}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
