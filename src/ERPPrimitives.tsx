import type { ReactNode } from 'react'

type StatusBadgeProps = { value: string | null | undefined; className?: string }
const positive = /^(active|approved|paid|present|completed|converted|published|issued|received|success|income|enabled|current|linked)$/i
const negative = /^(inactive|rejected|absent|failed|overdue|cancelled|canceled|disabled|expense|not linked)$/i
const pending = /^(pending|draft|planned|new|contacted|applied|scheduled|processing|partially_received|half_day|leave|late)$/i

export function StatusBadge({ value, className = '' }: StatusBadgeProps) {
  const label = String(value ?? '').trim() || 'Not set'
  const tone = positive.test(label) ? 'success' : negative.test(label) ? 'danger' : pending.test(label) ? 'warning' : 'neutral'
  return <span className={['erp-status-badge', `erp-status-${tone}`, className].filter(Boolean).join(' ')}>{label.replaceAll('_', ' ')}</span>
}

export function EmptyState({ title = 'No records found', description, action }: { title?: string; description?: string; action?: ReactNode }) {
  return <div className="erp-empty-state" role="status"><span className="erp-empty-icon" aria-hidden="true">▤</span><strong>{title}</strong>{description && <p>{description}</p>}{action && <div className="erp-empty-action">{action}</div>}</div>
}

export function FeedbackMessage({ kind, children }: { kind: 'error' | 'success'; children?: ReactNode }) {
  if (!children) return null
  return <p className={kind === 'error' ? 'error' : 'notice'} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>
}

export function LoadingState({ label = 'Loading records…' }: { label?: string }) {
  return <div className="erp-loading-state" role="status" aria-live="polite"><span className="erp-loading-spinner" aria-hidden="true" />{label}</div>
}

export function FormField({ label, hint, error, children, required = false }: { label: string; hint?: string; error?: string; children: ReactNode; required?: boolean }) {
  return <label className="erp-form-field"><span>{label}{required && <b aria-hidden="true"> *</b>}</span>{children}{hint && <small>{hint}</small>}{error && <small className="erp-field-error" role="alert">{error}</small>}</label>
}

export function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel', busy = false, danger = false, onConfirm, onCancel }: { open: boolean; title: string; description: string; confirmLabel?: string; cancelLabel?: string; busy?: boolean; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null
  return <div className="erp-dialog-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel() }}><section className="erp-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="erp-confirm-title" aria-describedby="erp-confirm-description"><h3 id="erp-confirm-title">{title}</h3><p id="erp-confirm-description">{description}</p><div><button type="button" className="secondary" disabled={busy} onClick={onCancel}>{cancelLabel}</button><button type="button" className={danger ? 'danger-action' : 'primary'} disabled={busy} onClick={onConfirm}>{busy ? 'Please wait…' : confirmLabel}</button></div></section></div>
}
