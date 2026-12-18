import { useState, useSyncExternalStore, type FormEvent } from 'react'
import {
  canSendFeedback,
  FEEDBACK_DRAFT_EMPTY,
  FEEDBACK_DRAFT_KEY,
  FEEDBACK_KINDS,
  FEEDBACK_NAME_MAX,
  FEEDBACK_TEXT_MAX,
  FEEDBACK_TIMEOUT_MS,
  FEEDBACK_URL,
  feedbackBody,
  feedbackMeta,
  feedbackNote,
  feedbackResult,
  parseFeedbackDraft,
  type FeedbackDraft,
  type FeedbackInfo,
  type FeedbackMetaKey,
} from '../calc/feedback'
import { themeOf } from '../calc/theme'
import { formatDate } from '../dates'
import { PROTOCOL_VERSION } from '../poker/protocol'
import { LookChoice } from './MyLookFields'
import { GearPop } from './TableGear'
import { loadThemeChoice } from './theme'

// «Сообщить об ошибке или идее» (#363, Р-132): кнопка внизу «Настроек» и «Справки» → окно с формой отзыва.
// Отзыв уходит общему Воркеру отзывов только по «Отправить»; он заводит issue в приватном репо владельца.
// Черновик и «отправляю» — вне окна (в модуле): закрыли окно и открыли снова, в том числе из «Справки», — текст на
// месте, а отправка, начатая до закрытия, не повторится вторым касанием. Черновик — ещё и в localStorage до удачной
// отправки (fishki.feedbackDraft): не данные человека — в копию и синхронизацию не идёт

export type FeedbackScreen = 'settings' | 'help'

type Note = { ok: boolean; text: string }
type FormState = { draft: FeedbackDraft; busy: boolean; note: Note | null }

let state: FormState | null = null
const listeners = new Set<() => void>()

function loadDraft(): FeedbackDraft {
  try {
    return parseFeedbackDraft(localStorage.getItem(FEEDBACK_DRAFT_KEY))
  } catch {
    return FEEDBACK_DRAFT_EMPTY
  }
}

function saveDraft(draft: FeedbackDraft) {
  try {
    if (draft.text === '' && draft.name === '') localStorage.removeItem(FEEDBACK_DRAFT_KEY)
    else localStorage.setItem(FEEDBACK_DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // нет места или запрещено — черновик живёт, пока страница открыта
  }
}

function current(): FormState {
  state ??= { draft: loadDraft(), busy: false, note: null }
  return state
}

function update(change: Partial<FormState>) {
  state = { ...current(), ...change }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function setDraft(draft: FeedbackDraft) {
  update({ draft, note: null })
  saveDraft(draft)
}

// Сведения, которые приложатся: как строка «Версия» в «Настройках» (день сборки и протокол), сборка, откуда открыли,
// ширина окна, гамма и браузер. Данных пользователя здесь нет
function feedbackInfo(screen: FeedbackScreen): FeedbackInfo {
  return {
    version: `${formatDate(__BUILD_DATE__)} · протокол ${PROTOCOL_VERSION}`,
    build: __BUILD_COMMIT__,
    screen,
    width: innerWidth,
    theme: themeOf(loadThemeChoice()),
    browser: navigator.userAgent.slice(0, 200),
  }
}

const META_LABELS: Record<FeedbackMetaKey, string> = {
  version: 'Версия',
  build: 'Сборка',
  screen: 'Экран',
  width: 'Ширина окна',
  theme: 'Гамма',
  browser: 'Браузер',
}

// Отправка: флаг «отправляю» ставится сразу, до ответа, — второе касание его видит и ничего не шлёт.
// 15 с без ответа — отмена, как нет сети. 201 — текст и подпись очищаются, вид остаётся; иначе текст на месте
async function send(screen: FeedbackScreen, trap: string) {
  const { draft, busy } = current()
  if (busy || !canSendFeedback(draft.text)) return
  update({ busy: true, note: null })
  const body = feedbackBody({ ...draft, trap }, feedbackInfo(screen))
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), FEEDBACK_TIMEOUT_MS)
  let status: number | null = null
  let json: unknown = null
  try {
    const response = await fetch(FEEDBACK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: abort.signal,
    })
    status = response.status
    json = await response.json().catch(() => null)
  } catch {
    status = null // нет сети или отмена по времени
  } finally {
    clearTimeout(timer)
  }
  const result = feedbackResult(status, json)
  const note = { ok: result.kind === 'sent', text: feedbackNote(result) }
  if (result.kind === 'sent') {
    const cleared = { ...current().draft, text: '', name: '' }
    update({ busy: false, note, draft: cleared })
    saveDraft(cleared)
  } else {
    update({ busy: false, note })
  }
}

function FeedbackForm({ screen }: { screen: FeedbackScreen }) {
  const { draft, busy, note } = useSyncExternalStore(subscribe, current)
  const [trap, setTrap] = useState('') // ловушка для ботов: человек её не видит и не заполняет
  const meta = feedbackMeta(feedbackInfo(screen))

  function submit(e: FormEvent) {
    e.preventDefault()
    void send(screen, trap)
  }

  return (
    <form className="feedback" onSubmit={submit}>
      <fieldset className="players-pick">
        <legend className="muted">Вид отзыва</legend>
        <div className="amounts">
          {FEEDBACK_KINDS.map(([kind, label]) => (
            <LookChoice key={kind} on={draft.kind === kind} onPick={() => setDraft({ ...draft, kind })}>
              {label}
            </LookChoice>
          ))}
        </div>
      </fieldset>
      <label className="field">
        Текст отзыва
        <textarea
          className="feedback-text"
          rows={5}
          maxLength={FEEDBACK_TEXT_MAX}
          value={draft.text}
          onChange={(e) => setDraft({ ...draft, text: e.target.value })}
        />
      </label>
      <p className="muted feedback-count">
        {draft.text.length} / {FEEDBACK_TEXT_MAX}
      </p>
      <label className="field">
        Как вас подписать (по желанию)
        <input
          maxLength={FEEDBACK_NAME_MAX}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </label>
      <input
        className="feedback-trap"
        name="trap"
        tabIndex={-1}
        aria-hidden="true"
        autoComplete="off"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
      />
      {note && (
        <p className={note.ok ? 'ok' : 'warn'} role="status">
          {note.text}
        </p>
      )}
      <button className="big primary wide" disabled={busy || !canSendFeedback(draft.text)}>
        {busy ? 'Отправляю…' : 'Отправить'}
      </button>
      <p className="muted feedback-small">Отзыв увидит только разработчик. Не пишите паролей и личного.</p>
      <details className="sync-how feedback-meta">
        <summary>Что приложится</summary>
        <dl>
          {(Object.keys(meta) as FeedbackMetaKey[]).map((key) => (
            <div key={key}>
              <dt className="muted">{META_LABELS[key]}</dt>
              <dd>{meta[key]}</dd>
            </div>
          ))}
        </dl>
      </details>
    </form>
  )
}

// Кнопка и окно; screen — откуда открыли (уходит в сведениях)
export function FeedbackButton({ screen }: { screen: FeedbackScreen }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="big wide"
        aria-haspopup="dialog"
        onClick={() => {
          if (!current().busy) update({ note: null })
          setOpen(true)
        }}
      >
        Сообщить об ошибке или идее
      </button>
      {open && (
        <GearPop title="Сообщить об ошибке или идее" done="Закрыть" onClose={() => setOpen(false)}>
          <FeedbackForm screen={screen} />
        </GearPop>
      )}
    </>
  )
}
