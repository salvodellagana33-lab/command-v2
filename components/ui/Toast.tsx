'use client'

import { createContext, useContext, useState, useCallback, useRef } from 'react'
import { Check, AlertCircle, X } from 'lucide-react'

type ToastType = 'success' | 'error'
interface Toast { id: string; message: string; type: ToastType }

const ToastCtx = createContext<{ toast: (msg: string, type?: ToastType) => void }>({
  toast: () => {},
})

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    setToasts((p) => p.filter((t) => t.id !== id))
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const toast = useCallback((message: string, type: ToastType = 'success') => {
    const id = crypto.randomUUID()
    setToasts((p) => [...p, { id, message, type }])
    const t = setTimeout(() => dismiss(id), 3000)
    timers.current.set(id, t)
  }, [dismiss])

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 flex flex-col gap-2 z-50 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm pointer-events-auto"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border-strong)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
              color: 'var(--text-primary)',
              animation: 'slideIn 0.15s ease',
            }}
          >
            {t.type === 'success'
              ? <Check size={14} style={{ color: 'var(--success)' }} />
              : <AlertCircle size={14} style={{ color: 'var(--danger)' }} />
            }
            {t.message}
            <button onClick={() => dismiss(t.id)} style={{ color: 'var(--text-muted)', marginLeft: '4px' }}>
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
      <style>{`@keyframes slideIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }`}</style>
    </ToastCtx.Provider>
  )
}

export function useToast() {
  return useContext(ToastCtx)
}
