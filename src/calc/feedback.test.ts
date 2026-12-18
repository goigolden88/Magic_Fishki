import { describe, expect, it } from 'vitest'
import {
  canSendFeedback,
  FEEDBACK_DRAFT_EMPTY,
  FEEDBACK_LATER,
  FEEDBACK_SENT,
  FEEDBACK_URL,
  feedbackBody,
  feedbackMeta,
  feedbackNote,
  feedbackResult,
  parseFeedbackDraft,
} from './feedback'

const FORM = { kind: 'bug' as const, text: '  Не сходится итог  ', name: ' Вася ', trap: '' }

describe('отзыв: адрес', () => {
  it('Воркер отзывов — по https', () => {
    expect(FEEDBACK_URL).toBe('https://otzyv.goigolden88.workers.dev/feedback')
  })
})

describe('отзыв: тело запроса', () => {
  it('приложение, вид, текст и подпись без пробелов по краям, ловушка как есть', () => {
    expect(feedbackBody(FORM, {})).toEqual({ app: 'fishki', kind: 'bug', text: 'Не сходится итог', name: 'Вася', trap: '' })
  })

  it('текст обрезан до 2000, подпись — до 60', () => {
    const body = feedbackBody({ ...FORM, text: 'а'.repeat(2500), name: 'б'.repeat(100) }, {})
    expect(body.text).toHaveLength(2000)
    expect(body.name).toHaveLength(60)
  })

  it('пустая подпись не идёт', () => {
    expect('name' in feedbackBody({ ...FORM, name: '   ' }, {})).toBe(false)
  })

  it('ловушка уходит как есть — и непустая', () => {
    expect(feedbackBody({ ...FORM, trap: ' bot ' }, {}).trap).toBe(' bot ')
  })

  it('полный meta: все сведения строками', () => {
    const body = feedbackBody(FORM, {
      version: '16 декабря 2026 · протокол 40',
      build: 'abc1234',
      screen: 'settings',
      width: 390,
      theme: 'night',
      browser: 'Mozilla/5.0',
    })
    expect(body.meta).toEqual({
      version: '16 декабря 2026 · протокол 40',
      build: 'abc1234',
      screen: 'settings',
      width: '390',
      theme: 'night',
      browser: 'Mozilla/5.0',
    })
  })

  it('пустой meta не идёт, пустые поля meta — тоже', () => {
    expect('meta' in feedbackBody(FORM, {})).toBe(false)
    expect('meta' in feedbackBody(FORM, { version: '', build: '  ', width: null })).toBe(false)
    expect(feedbackBody(FORM, { screen: 'help', build: '' }).meta).toEqual({ screen: 'help' })
  })

  it('каждое значение meta — не длиннее 200, незнакомых полей нет', () => {
    const meta = feedbackMeta({ browser: 'x'.repeat(500), ...({ games: 'игры' } as object) })
    expect(meta).toEqual({ browser: 'x'.repeat(200) })
  })
})

describe('отзыв: ответ Воркера', () => {
  it('201 — отправлено', () => {
    expect(feedbackResult(201, { ok: true })).toEqual({ kind: 'sent' })
    expect(feedbackNote(feedbackResult(201, null))).toBe(FEEDBACK_SENT)
  })

  it('400 с error — его слова', () => {
    const r = feedbackResult(400, { error: 'Слишком короткий текст' })
    expect(r).toEqual({ kind: 'rejected', text: 'Слишком короткий текст' })
    expect(feedbackNote(r)).toBe('Слишком короткий текст')
  })

  it('400 без тела — попробуйте позже', () => {
    expect(feedbackResult(400, null)).toEqual({ kind: 'later' })
    expect(feedbackResult(400, { error: '' })).toEqual({ kind: 'later' })
    expect(feedbackNote(feedbackResult(400, null))).toBe(FEEDBACK_LATER)
  })

  it('413 — его слова', () => {
    expect(feedbackResult(413, { error: 'Слишком большой отзыв' })).toEqual({ kind: 'rejected', text: 'Слишком большой отзыв' })
  })

  it('429, 502, 503, другой код и нет сети — попробуйте позже', () => {
    expect(feedbackResult(429, null)).toEqual({ kind: 'later' })
    expect(feedbackResult(502, { error: 'Не получилось сохранить — попробуйте позже' })).toEqual({ kind: 'later' })
    expect(feedbackResult(503, { error: 'Отзывы пока не настроены' })).toEqual({ kind: 'later' })
    expect(feedbackResult(403, null)).toEqual({ kind: 'later' })
    expect(feedbackResult(200, { ok: true })).toEqual({ kind: 'later' })
    expect(feedbackResult(null, null)).toEqual({ kind: 'later' })
  })
})

describe('отзыв: можно ли отправить', () => {
  it('от трёх знаков без пробелов по краям', () => {
    expect(canSendFeedback('')).toBe(false)
    expect(canSendFeedback('  ок  ')).toBe(false)
    expect(canSendFeedback(' да! ')).toBe(true)
    expect(canSendFeedback('Ошибка в итоге')).toBe(true)
  })
})

describe('отзыв: черновик', () => {
  it('нет или битый — пустой, вид «Пожелание»', () => {
    expect(parseFeedbackDraft(null)).toEqual(FEEDBACK_DRAFT_EMPTY)
    expect(parseFeedbackDraft('{не json')).toEqual(FEEDBACK_DRAFT_EMPTY)
    expect(parseFeedbackDraft('42')).toEqual(FEEDBACK_DRAFT_EMPTY)
    expect(FEEDBACK_DRAFT_EMPTY.kind).toBe('wish')
  })

  it('свой — как был; чужой вид — по умолчанию', () => {
    expect(parseFeedbackDraft(JSON.stringify({ kind: 'idea', text: 'Тёмная тема', name: 'Вася' }))).toEqual({
      kind: 'idea',
      text: 'Тёмная тема',
      name: 'Вася',
    })
    expect(parseFeedbackDraft(JSON.stringify({ kind: 'spam', text: 1 })).kind).toBe('wish')
  })
})
