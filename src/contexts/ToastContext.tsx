import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { ToastContext, type ToastItem, type ToastType } from './toastContextValue'

type AnimatedToastItem = ToastItem & { leaving?: boolean }

const TOAST_VISIBLE_MS = 3500
const TOAST_EXIT_MS = 160

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<AnimatedToastItem[]>([])
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  const removeToast = useCallback((id: string) => {
    const existing = timersRef.current.get(id)
    if (existing) {
      clearTimeout(existing)
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)))
    const exitTimer = setTimeout(() => {
      timersRef.current.delete(`exit:${id}`)
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, TOAST_EXIT_MS)
    timersRef.current.set(`exit:${id}`, exitTimer)
  }, [])

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { id, message, type }])
    const autoCloseTimer = setTimeout(() => {
      removeToast(id)
    }, TOAST_VISIBLE_MS)
    timersRef.current.set(id, autoCloseTimer)
  }, [removeToast])

  const success = useCallback((message: string) => showToast(message, 'success'), [showToast])
  const error = useCallback((message: string) => showToast(message, 'error'), [showToast])
  const info = useCallback((message: string) => showToast(message, 'info'), [showToast])

  return (
    <ToastContext.Provider value={{ showToast, success, error, info }}>
      {children}
      <div
        className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-md flex-col gap-2.5 sm:bottom-6 sm:right-6"
        aria-live="polite"
        aria-label="Thông báo hệ thống"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success'
          const isError = toast.type === 'error'

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl p-4 shadow-xl ring-1 backdrop-blur-md ${
                toast.leaving ? 'motion-toast-exit' : 'motion-toast-enter'
              } ${
                isSuccess
                  ? 'bg-[#1C1C1C] text-white ring-black/10 shadow-2xl'
                  : isError
                    ? 'bg-slate-900/95 text-red-300 ring-red-500/40'
                    : 'bg-[#1C1C1C] text-slate-100 ring-black/10'
              }`}
            >
              {isSuccess && <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-white" aria-hidden="true" />}
              {isError && <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" aria-hidden="true" />}
              {!isSuccess && !isError && <Info size={18} className="mt-0.5 shrink-0 text-slate-300" aria-hidden="true" />}

              <p className="text-sm font-medium leading-5 text-white">{toast.message}</p>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="ml-auto -mr-1 -mt-1 rounded-lg p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
                aria-label="Đóng thông báo"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
