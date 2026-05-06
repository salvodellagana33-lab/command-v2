'use client'

import { useEffect, useState, useCallback } from 'react'

const STORAGE_KEY = 'command-f161-progress-v1'

export interface QuizAttempt {
  questionId: string
  topic: string
  correct: boolean
  at: number
}

export interface ExamAttempt {
  questionId: string
  topic: string
  marksAwarded: number
  totalMarks: number
  at: number
}

export interface FlashcardState {
  cardId: string
  status: 'known' | 'learning'
  at: number
}

export interface Progress {
  quiz:       QuizAttempt[]
  exam:       ExamAttempt[]
  flashcards: Record<string, 'known' | 'learning'>
  mockExams:  { date: number; pct: number; total: number; awarded: number }[]
}

const EMPTY: Progress = { quiz: [], exam: [], flashcards: {}, mockExams: [] }

function readStorage(): Progress {
  if (typeof window === 'undefined') return EMPTY
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw)
    return {
      quiz:       Array.isArray(parsed.quiz)       ? parsed.quiz       : [],
      exam:       Array.isArray(parsed.exam)       ? parsed.exam       : [],
      flashcards: parsed.flashcards && typeof parsed.flashcards === 'object' ? parsed.flashcards : {},
      mockExams:  Array.isArray(parsed.mockExams)  ? parsed.mockExams  : [],
    }
  } catch {
    return EMPTY
  }
}

function writeStorage(p: Progress) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p))
  } catch { /* full storage / private mode — ignore */ }
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(EMPTY)

  // Load on mount (client only)
  useEffect(() => {
    setProgress(readStorage())
  }, [])

  const update = useCallback((updater: (p: Progress) => Progress) => {
    setProgress(prev => {
      const next = updater(prev)
      writeStorage(next)
      return next
    })
  }, [])

  const recordQuiz = useCallback((attempt: QuizAttempt) => {
    update(p => ({ ...p, quiz: [...p.quiz, attempt].slice(-1500) }))
  }, [update])

  const recordExam = useCallback((attempt: ExamAttempt) => {
    update(p => ({ ...p, exam: [...p.exam, attempt].slice(-500) }))
  }, [update])

  const recordMockExam = useCallback((entry: { date: number; pct: number; total: number; awarded: number }) => {
    update(p => ({ ...p, mockExams: [...p.mockExams, entry].slice(-50) }))
  }, [update])

  const setFlashcard = useCallback((cardId: string, status: 'known' | 'learning') => {
    update(p => ({ ...p, flashcards: { ...p.flashcards, [cardId]: status } }))
  }, [update])

  const reset = useCallback(() => {
    update(() => EMPTY)
  }, [update])

  return { progress, recordQuiz, recordExam, recordMockExam, setFlashcard, reset }
}

/* ─── Stats helpers ─── */

export interface TopicStats {
  topic: string
  quizAttempts:  number
  quizCorrect:   number
  quizAccuracy:  number   // 0-1
  examAttempts:  number
  examMarks:     number
  examTotal:     number
  examAccuracy:  number   // 0-1
  combinedAccuracy: number
}

export function computeTopicStats(progress: Progress, topics: string[]): TopicStats[] {
  return topics.map(topic => {
    const quizForTopic = progress.quiz.filter(a => a.topic === topic)
    const examForTopic = progress.exam.filter(a => a.topic === topic)
    const quizCorrect  = quizForTopic.filter(a => a.correct).length
    const quizAttempts = quizForTopic.length
    const examMarks    = examForTopic.reduce((s, a) => s + a.marksAwarded, 0)
    const examTotal    = examForTopic.reduce((s, a) => s + a.totalMarks, 0)

    const quizAccuracy = quizAttempts > 0 ? quizCorrect / quizAttempts : 0
    const examAccuracy = examTotal    > 0 ? examMarks   / examTotal    : 0

    const totalSamples = quizAttempts + examTotal
    const combinedAccuracy = totalSamples > 0
      ? (quizCorrect + examMarks) / (quizAttempts + examTotal)
      : 0

    return {
      topic,
      quizAttempts,
      quizCorrect,
      quizAccuracy,
      examAttempts: examForTopic.length,
      examMarks,
      examTotal,
      examAccuracy,
      combinedAccuracy,
    }
  })
}

export function overallAccuracy(progress: Progress): { quiz: number; exam: number } {
  const quizAttempts = progress.quiz.length
  const quizCorrect  = progress.quiz.filter(a => a.correct).length
  const examMarks    = progress.exam.reduce((s, a) => s + a.marksAwarded, 0)
  const examTotal    = progress.exam.reduce((s, a) => s + a.totalMarks, 0)

  return {
    quiz: quizAttempts > 0 ? quizCorrect / quizAttempts : 0,
    exam: examTotal    > 0 ? examMarks   / examTotal    : 0,
  }
}
