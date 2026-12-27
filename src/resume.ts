import { catalog } from './bank'
import type { Round } from './engine'
const storage = 'skillquest-4-draft'
export function clearDraft() {
  localStorage.removeItem(storage)
}
export function saveDraft(r: Round, draft: NonNullable<Round['draft']>) {
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({ ...r, notes: undefined, questions: r.questions.map((q) => q.id), draft }),
    )
  } catch {
    return false
  }
  return true
}
export function loadDraft(): Round | null {
  try {
    const raw = localStorage.getItem(storage)
    if (!raw) return null
    const r = JSON.parse(raw)
    const byId = new Map(catalog.map((q) => [q.id, q]))
    const questions = r.questions.map((id: string) => byId.get(id))
    if (
      !questions.length ||
      questions.some((q: unknown) => !q) ||
      !r.draft ||
      typeof r.title !== 'string'
    )
      return null
    return { ...r, questions }
  } catch {
    return null
  }
}
export function shortcuts(e: React.KeyboardEvent) {
  if (
    e.nativeEvent.isComposing ||
    e.keyCode === 229 ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.repeat
  )
    return
  const d = e.currentTarget
  if ((e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')) return
  if (/^[1-9]$/.test(e.key)) {
    const option = d.querySelectorAll<HTMLButtonElement>(
      '.question .options button,.question .bank button',
    )[+e.key - 1]
    if (option && !option.disabled) {
      option.click()
      e.preventDefault()
    }
  }
  if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button,summary')) {
    const btn = d.querySelector<HTMLButtonElement>('.question .primary:not(:disabled)')
    if (btn) {
      e.preventDefault()
      btn.click()
    }
  }
}
