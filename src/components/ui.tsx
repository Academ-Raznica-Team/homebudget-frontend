import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { errorMessage } from '../api'

export function Brand() {
  return <div className="brand"><span className="brand-mark"><i /><i /><i /></span><span>home<span className="brand-accent">budget</span><small>Домашняя бухгалтерия</small></span></div>
}

export function ErrorBox({ message, retry }: { message?: string; retry?: () => void }) {
  if (!message) return null
  return <div className="error-box" role="alert">{message}{retry && <button className="text-button" onClick={retry}>Повторить</button>}</div>
}
export function Loading() { return <div className="loading" role="status"><span className="spinner" /> Загрузка…</div> }
export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="empty"><span className="empty-icon">◇</span><h3>{title}</h3>{text && <p>{text}</p>}{action}</div>
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return <header className="page-header"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="header-actions">{actions}</div>}</header>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  const control = isValidElement<{ "aria-labelledby"?: string }>(children) ? cloneElement(children, { "aria-labelledby": id }) : children
  return <label className="field"><span id={id}>{label}</span>{control}</label>
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    return () => { if (el?.open) el.close() }
  }, [])
  return <dialog ref={ref} className="modal" onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="modal-header"><h2>{title}</h2><button className="icon-btn" type="button" aria-label="Закрыть" onClick={onClose}>×</button></div>
    {children}
  </dialog>
}

export function FormPanel({ onSubmit, onCancel, children, submitLabel = 'Сохранить' }: {
  onSubmit: (data: FormData) => Promise<void>; onCancel?: () => void; children: ReactNode; submitLabel?: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true); setError('')
    try { await onSubmit(data) }
    catch (err) { setError(errorMessage(err)) }
    finally { setBusy(false) }
  }
  return <form className="form-panel" onSubmit={submit}>
    {children}<ErrorBox message={error} />
    <div className="form-actions">{onCancel && <button type="button" className="secondary" disabled={busy} onClick={onCancel}>Отмена</button>}
      <button className="primary" disabled={busy} type="submit">{busy ? 'Сохраняем…' : submitLabel}</button></div>
  </form>
}

export function Confirm({ title, text, onConfirm, onClose }: { title: string; text: string; onConfirm: () => Promise<void>; onClose: () => void }) {
  return <Modal title={title} onClose={onClose}><FormPanel onSubmit={onConfirm} onCancel={onClose} submitLabel="Подтвердить"><p className="muted">{text}</p></FormPanel></Modal>
}
