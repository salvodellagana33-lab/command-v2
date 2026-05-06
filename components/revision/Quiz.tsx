'use client'

import { useMemo, useState } from 'react'
import {
  CheckCircle2, XCircle, Trophy, ChevronRight,
  Brain, Zap, Shuffle,
} from 'lucide-react'
import quizData from '@/data/quiz.json'
import { useProgress } from '@/lib/revision/progress'

interface Props { color: string }

interface QuizQuestion {
  id: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  question: string
  options: string[]
  answer: number
  explanation: string
}

type Phase = 'setup' | 'active' | 'review' | 'done'

const ALL_QUESTIONS: QuizQuestion[] = (quizData as { questions: QuizQuestion[] }).questions

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function Quiz({ color }: Props) {
  const allTopics = useMemo(() => Array.from(new Set(ALL_QUESTIONS.map(q => q.topic))).sort(), [])
  const { recordQuiz } = useProgress()

  const [phase, setPhase]                     = useState<Phase>('setup')
  const [questions, setQuestions]             = useState<QuizQuestion[]>([])
  const [current, setCurrent]                 = useState(0)
  const [selected, setSelected]               = useState<number | null>(null)
  const [answers, setAnswers]                 = useState<(number | null)[]>([])
  const [count, setCount]                     = useState(10)
  const [showExplanation, setShowExplanation] = useState(false)
  const [difficulty, setDifficulty]           = useState<'easy' | 'mixed' | 'hard'>('mixed')
  const [topic, setTopic]                     = useState<string>('all')

  function startQuiz() {
    let pool = ALL_QUESTIONS
    if (topic !== 'all')        pool = pool.filter(q => q.topic === topic)
    if (difficulty !== 'mixed') pool = pool.filter(q => q.difficulty === difficulty)
    if (pool.length === 0) pool = ALL_QUESTIONS

    const picked = shuffle(pool).slice(0, Math.min(count, pool.length))
    setQuestions(picked)
    setAnswers(new Array(picked.length).fill(null))
    setCurrent(0)
    setSelected(null)
    setShowExplanation(false)
    setPhase('active')
  }

  function selectAnswer(idx: number) {
    if (selected !== null) return
    setSelected(idx)
    setAnswers(a => { const n = [...a]; n[current] = idx; return n })
    setShowExplanation(true)
    const q = questions[current]
    if (q) {
      recordQuiz({
        questionId: q.id,
        topic:      q.topic,
        correct:    idx === q.answer,
        at:         Date.now(),
      })
    }
  }

  function nextQuestion() {
    if (current < questions.length - 1) {
      setCurrent(c => c + 1)
      setSelected(null)
      setShowExplanation(false)
    } else {
      setPhase('done')
    }
  }

  function reviewWrong() {
    const wrongIndices = questions.reduce<number[]>((acc, q, i) => {
      if (answers[i] !== q.answer) acc.push(i)
      return acc
    }, [])
    if (wrongIndices.length === 0) return
    setCurrent(wrongIndices[0])
    setSelected(answers[wrongIndices[0]])
    setShowExplanation(true)
    setPhase('review')
  }

  function restart() {
    setPhase('setup')
    setQuestions([])
    setAnswers([])
    setCurrent(0)
    setSelected(null)
    setShowExplanation(false)
  }

  const score      = answers.filter((a, i) => a === questions[i]?.answer).length
  const q          = questions[current]
  const isCorrect  = selected !== null && selected === q?.answer

  /* ─── SETUP ─── */
  if (phase === 'setup') {
    const filteredCount = (() => {
      let pool = ALL_QUESTIONS
      if (topic !== 'all')        pool = pool.filter(q => q.topic === topic)
      if (difficulty !== 'mixed') pool = pool.filter(q => q.difficulty === difficulty)
      return pool.length
    })()

    return (
      <div className="flex flex-col items-center justify-center h-full gap-7 px-6 overflow-y-auto py-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: `linear-gradient(135deg, ${color}25, ${color}10)`, border: `1px solid ${color}35`, boxShadow: `0 0 30px ${color}20` }}>
            <Brain size={26} style={{ color }} />
          </div>
          <h2 className="text-xl font-bold tracking-tight" style={{ color: '#f8fafc', letterSpacing: '-0.02em' }}>F161 Quiz Bank</h2>
          <p className="text-sm mt-1.5 max-w-sm" style={{ color: 'var(--text-muted)' }}>
            {ALL_QUESTIONS.length} hand-written questions across all six topic areas.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Questions</p>
          <div className="flex gap-2">
            {[5, 10, 20, 30].map(n => (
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
          <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Difficulty</p>
          <div className="flex gap-2">
            {(['easy', 'mixed', 'hard'] as const).map(d => (
              <button key={d} onClick={() => setDifficulty(d)}
                className="px-4 py-2 rounded-xl text-xs font-semibold capitalize transition-all duration-200 cursor-pointer"
                style={{
                  background: difficulty === d ? `${color}20` : 'rgba(255,255,255,0.04)',
                  color:      difficulty === d ? color : 'var(--text-muted)',
                  border:    `1px solid ${difficulty === d ? `${color}40` : 'rgba(255,255,255,0.06)'}`,
                  boxShadow:  difficulty === d ? `0 0 12px ${color}20` : 'none',
                  minWidth:  80,
                }}>
                {d}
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

        <button onClick={startQuiz} disabled={filteredCount === 0}
          className="flex items-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer disabled:opacity-50"
          style={{
            background: `linear-gradient(135deg, ${color}, ${color}cc)`,
            color: 'white',
            boxShadow: `0 4px 24px ${color}40, inset 0 1px 0 rgba(255,255,255,0.15)`,
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
          <Zap size={15} />
          Start quiz
        </button>
      </div>
    )
  }

  /* ─── DONE ─── */
  if (phase === 'done') {
    const pct = Math.round((score / questions.length) * 100)
    const grade      = pct >= 90 ? 'Excellent!' : pct >= 70 ? 'Good work!' : pct >= 50 ? 'Keep revising' : 'Needs practice'
    const gradeColor = pct >= 90 ? '#22c55e'    : pct >= 70 ? color         : pct >= 50 ? '#f59e0b'        : '#ef4444'

    const radius = 52
    const circ   = 2 * Math.PI * radius
    const offset = circ - (pct / 100) * circ

    return (
      <div className="flex flex-col items-center justify-center h-full gap-7 px-6">
        <div className="relative flex items-center justify-center">
          <svg width="140" height="140" className="-rotate-90">
            <circle cx="70" cy="70" r={radius} fill="none" strokeWidth="6" stroke="rgba(255,255,255,0.06)" />
            <circle cx="70" cy="70" r={radius} fill="none" strokeWidth="6"
              stroke={gradeColor}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              style={{ filter: `drop-shadow(0 0 8px ${gradeColor}60)`, transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>
          <div className="absolute text-center">
            <div className="text-3xl font-bold" style={{ color: gradeColor, letterSpacing: '-0.03em' }}>{pct}%</div>
            <div className="text-[10px] font-semibold uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {score}/{questions.length}
            </div>
          </div>
        </div>

        <div className="text-center">
          <div className="text-xl font-bold tracking-tight mb-1" style={{ color: '#f8fafc' }}>{grade}</div>
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>{score} correct out of {questions.length}</div>
        </div>

        <div className="w-full max-w-lg max-h-44 overflow-y-auto rounded-2xl"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {questions.map((qst, i) => {
            const correct = answers[i] === qst.answer
            return (
              <div key={qst.id} className="flex items-center gap-3 px-4 py-2.5"
                style={{ borderBottom: i < questions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                {correct
                  ? <CheckCircle2 size={13} style={{ color: '#22c55e', flexShrink: 0 }} />
                  : <XCircle      size={13} style={{ color: '#ef4444', flexShrink: 0 }} />}
                <span className="text-xs flex-1 truncate" style={{ color: 'var(--text-secondary)' }}>{qst.question}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0 font-medium" style={{ background: `${color}15`, color }}>
                  {qst.topic}
                </span>
              </div>
            )
          })}
        </div>

        <div className="flex gap-3">
          {score < questions.length && (
            <button onClick={reviewWrong}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer"
              style={{ background: '#ef444415', color: '#ef4444', border: '1px solid #ef444425' }}>
              Review wrong
            </button>
          )}
          <button onClick={restart}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer"
            style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 16px ${color}35` }}>
            <Shuffle size={13} /> New quiz
          </button>
        </div>
      </div>
    )
  }

  /* ─── ACTIVE / REVIEW ─── */
  if (!q) return null

  return (
    <div className="flex flex-col h-full px-6 py-5 gap-4 max-w-2xl mx-auto w-full">
      <div className="shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {phase === 'review' && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: '#ef444415', color: '#ef4444' }}>Review</span>
            )}
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: `${color}15`, color }}>{q.topic}</span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full capitalize" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>{q.difficulty}</span>
          </div>
          <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {current + 1} <span style={{ color: 'var(--text-muted)', opacity: 0.5 }}>/</span> {questions.length}
          </span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <div className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${((current + 1) / questions.length) * 100}%`,
              background: `linear-gradient(90deg, ${color}, ${color}cc)`,
              boxShadow: `0 0 8px ${color}60`,
            }} />
        </div>
      </div>

      <div className="p-5 rounded-2xl shrink-0" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid rgba(255,255,255,0.08)`, backdropFilter: 'blur(8px)' }}>
        <p className="text-[15px] font-medium leading-relaxed" style={{ color: '#f8fafc' }}>{q.question}</p>
      </div>

      <div className="flex flex-col gap-2 flex-1 overflow-y-auto">
        {q.options.map((option, i) => {
          const isSelected = selected === i
          const isRight    = i === q.answer
          let bg        = 'rgba(255,255,255,0.03)'
          let border    = 'rgba(255,255,255,0.08)'
          let textColor = 'var(--text-secondary)'
          let icon: React.ReactNode = null
          let glowColor = ''

          if (selected !== null) {
            if (isRight)         { bg = '#22c55e12'; border = '#22c55e35'; textColor = '#22c55e'; glowColor = '#22c55e'; icon = <CheckCircle2 size={15} style={{ color: '#22c55e', flexShrink: 0 }} /> }
            else if (isSelected) { bg = '#ef444412'; border = '#ef444435'; textColor = '#ef4444'; glowColor = '#ef4444'; icon = <XCircle size={15} style={{ color: '#ef4444', flexShrink: 0 }} /> }
          }

          return (
            <button key={i} onClick={() => selectAnswer(i)} disabled={selected !== null}
              className="flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm text-left transition-all duration-200 cursor-pointer disabled:cursor-default"
              style={{ background: bg, border: `1px solid ${border}`, color: textColor, boxShadow: glowColor ? `0 0 16px ${glowColor}20` : 'none' }}
              onMouseEnter={e => { if (selected === null) { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.14)' } }}
              onMouseLeave={e => { if (selected === null) { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)' } }}>
              <span className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0"
                style={{ background: `${border}`, color: textColor, border: `1px solid ${border}` }}>
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1 leading-relaxed">{option}</span>
              {icon}
            </button>
          )
        })}
      </div>

      {showExplanation && (
        <div className="p-4 rounded-xl shrink-0"
          style={{ background: isCorrect ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${isCorrect ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}` }}>
          <div className="flex items-start gap-2.5">
            {isCorrect ? <CheckCircle2 size={14} style={{ color: '#22c55e', marginTop: 1, flexShrink: 0 }} /> : <XCircle size={14} style={{ color: '#ef4444', marginTop: 1, flexShrink: 0 }} />}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold mb-1" style={{ color: isCorrect ? '#22c55e' : '#ef4444' }}>
                {isCorrect ? 'Correct!' : `Incorrect — ${q.options[q.answer]}`}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{q.explanation}</p>
            </div>
          </div>
        </div>
      )}

      {selected !== null && (
        <button onClick={nextQuestion}
          className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold shrink-0 transition-all duration-200 cursor-pointer"
          style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)`, color: 'white', boxShadow: `0 4px 20px ${color}35, inset 0 1px 0 rgba(255,255,255,0.15)` }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
          {current < questions.length - 1
            ? <><span>Next question</span><ChevronRight size={15} /></>
            : <><Trophy size={15} /><span>See results</span></>}
        </button>
      )}
    </div>
  )
}
