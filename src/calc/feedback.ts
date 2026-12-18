// Отзыв из приложения (#363, Р-132): тело запроса к общему Воркеру отзывов, разбор его ответа, черновик формы.
// Без сети и без браузера — проверяется тестами. Сама отправка — src/screens/Feedback.tsx

// Воркер отзывов (goigolden88/Otzyv_Projects): заводит issue в приватном репо владельца. Единственное место адреса
export const FEEDBACK_URL = 'https://otzyv.goigolden88.workers.dev/feedback'

export const FEEDBACK_APP = 'fishki'
export const FEEDBACK_TEXT_MIN = 3 // меньше Воркер не примет
export const FEEDBACK_TEXT_MAX = 2000
export const FEEDBACK_NAME_MAX = 60
export const FEEDBACK_META_MAX = 200
export const FEEDBACK_TIMEOUT_MS = 15_000 // ответа нет — отмена, как нет сети

export type FeedbackKind = 'bug' | 'wish' | 'idea'

export const FEEDBACK_KINDS: readonly (readonly [FeedbackKind, string])[] = [
  ['bug', 'Ошибка'],
  ['wish', 'Пожелание'],
  ['idea', 'Идея'],
]

export const FEEDBACK_KIND_DEFAULT: FeedbackKind = 'wish'

export const FEEDBACK_SENT = 'Спасибо, отправлено'
export const FEEDBACK_LATER = 'Не получилось — попробуйте позже'

// Сведения, которые прикладываются сами; данных пользователя (игры, имена, суммы, заметки, комната, синхронизация) нет
export const FEEDBACK_META_KEYS = ['version', 'build', 'screen', 'width', 'theme', 'browser'] as const
export type FeedbackMetaKey = (typeof FEEDBACK_META_KEYS)[number]
export type FeedbackMeta = Partial<Record<FeedbackMetaKey, string>>
export type FeedbackInfo = Partial<Record<FeedbackMetaKey, string | number | null>>

export type FeedbackForm = { kind: FeedbackKind; text: string; name: string; trap: string }

export type FeedbackBody = {
  app: typeof FEEDBACK_APP
  kind: FeedbackKind
  text: string
  name?: string
  meta?: FeedbackMeta
  trap: string
}

// Можно ли отправить: в тексте не меньше трёх знаков без пробелов по краям
export function canSendFeedback(text: string): boolean {
  return text.trim().length >= FEEDBACK_TEXT_MIN
}

// Сведения — как уйдут: строкой без пробелов по краям, не длиннее 200; пустые не идут
export function feedbackMeta(info: FeedbackInfo): FeedbackMeta {
  const meta: FeedbackMeta = {}
  for (const key of FEEDBACK_META_KEYS) {
    const value = info[key]
    if (value === undefined || value === null) continue
    const text = String(value).trim().slice(0, FEEDBACK_META_MAX)
    if (text) meta[key] = text
  }
  return meta
}

// Тело запроса: текст без пробелов по краям и не длиннее 2000, подпись — до 60 (пустая не идёт), сведения — без
// пустых (нет ни одного — поля нет), ловушка — как есть
export function feedbackBody(form: FeedbackForm, info: FeedbackInfo): FeedbackBody {
  const body: FeedbackBody = {
    app: FEEDBACK_APP,
    kind: form.kind,
    text: form.text.trim().slice(0, FEEDBACK_TEXT_MAX),
    trap: form.trap,
  }
  const name = form.name.trim().slice(0, FEEDBACK_NAME_MAX)
  if (name) body.name = name
  const meta = feedbackMeta(info)
  if (Object.keys(meta).length > 0) body.meta = meta
  return body
}

// Итог отправки: ушло; Воркер отказал своими словами (текст остаётся); не вышло — попробовать позже (текст остаётся)
export type FeedbackResult = { kind: 'sent' } | { kind: 'rejected'; text: string } | { kind: 'later' }

// Разбор ответа: status null — ответа нет (нет сети, отмена по времени); body — разобранный JSON или null
export function feedbackResult(status: number | null, body: unknown): FeedbackResult {
  if (status === 201) return { kind: 'sent' }
  if (status === 400 || status === 413) {
    const error = body !== null && typeof body === 'object' ? (body as { error?: unknown }).error : undefined
    if (typeof error === 'string' && error.trim()) return { kind: 'rejected', text: error.trim() }
  }
  return { kind: 'later' }
}

// Надпись под формой по итогу
export function feedbackNote(result: FeedbackResult): string {
  if (result.kind === 'sent') return FEEDBACK_SENT
  if (result.kind === 'rejected') return result.text
  return FEEDBACK_LATER
}

// Черновик формы — в localStorage до удачной отправки (fishki.feedbackDraft); не данные человека: не в копии и не
// в синхронизации
export const FEEDBACK_DRAFT_KEY = 'fishki.feedbackDraft'
export type FeedbackDraft = { kind: FeedbackKind; text: string; name: string }
export const FEEDBACK_DRAFT_EMPTY: FeedbackDraft = { kind: FEEDBACK_KIND_DEFAULT, text: '', name: '' }

// Битое, чужое или нет — пустой черновик; поля — строки не длиннее своих пределов
export function parseFeedbackDraft(raw: string | null): FeedbackDraft {
  if (!raw) return FEEDBACK_DRAFT_EMPTY
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return FEEDBACK_DRAFT_EMPTY
  }
  if (value === null || typeof value !== 'object') return FEEDBACK_DRAFT_EMPTY
  const v = value as Record<string, unknown>
  const kind = FEEDBACK_KINDS.some(([k]) => k === v.kind) ? (v.kind as FeedbackKind) : FEEDBACK_KIND_DEFAULT
  const text = typeof v.text === 'string' ? v.text.slice(0, FEEDBACK_TEXT_MAX) : ''
  const name = typeof v.name === 'string' ? v.name.slice(0, FEEDBACK_NAME_MAX) : ''
  return { kind, text, name }
}
