// Шаг выбора карт на экране стола (#340, Р-127): пауза между кругами торгов — выбирающему полоса «Откройте 1 карту»
// с его картами и «Готово», остальным — «Игроки открывают карты» с отсчётом. Сброс (#388) — та же полоса: «Сбросьте
// 1 карту», «Сбросить», «Игроки сбрасывают карты». Обмен (дро, #400) — по очереди: чей черёд — «Ваш обмен», отметить
// можно от нуля до всех, «Не менять» или «Сменить 2 карты»; остальным — «Аня меняет карты». Правила паузы — в
// src/poker/table.ts (cardPick, runPick, runDraw), проверка ответа — src/poker/cardPick.ts
import type { Card } from '../poker/cards'
import { cardsText, closedOf, type PickKind } from '../poker/cardPick'
import type { TableState } from '../poker/table'

// Идёт пауза. canChoose — выбираю я и ещё не ответил: касание карты отмечает её, кнопка (pickButton) — ответ; cards —
// мои карты по порядку сдачи, closed — номера закрытых (их и выбирать); answer — мой ответ (после него — только строка);
// left — секунд до конца; note — строка под кнопкой: кто увидит карты и что будет без ответа. key — какая это пауза:
// у каждого обмена своя, отметки прошлой на новую не переходят
export type PickView = {
  key: string
  kind: PickKind
  line: string
  left: number
  count: number
  canChoose: boolean
  cards: Card[] | null
  closed: number[]
  answer: number[] | null
  button: string // у обмена — без отметок (pickButton)
  note: string
}

const DRAW_NONE = 'Не менять'
const DRAW_NOTE = 'Сколько сменили — увидят все, какие — никто · не ответите — карты останутся'

const WORDS: Record<Exclude<PickKind, 'draw'>, { ask: string; one: string; many: string; others: string; button: string; note: string }> = {
  reveal: {
    ask: 'Откройте',
    one: 'своей',
    many: 'своих',
    others: 'Игроки открывают карты',
    button: 'Готово',
    note: 'Карты увидят все · не выберете — откроются первые по порядку',
  },
  discard: {
    ask: 'Сбросьте',
    one: 'лишней',
    many: 'лишних',
    others: 'Игроки сбрасывают карты',
    button: 'Сбросить',
    note: 'Сброшенное не увидит никто · не выберете — уйдут последние по порядку',
  },
}

// null — паузы нет
export function pickView(table: TableState, me: string, now: number): PickView | null {
  const pick = table.cardPick
  const cards = table.hand?.cards
  if (!pick || !cards || table.hand?.number !== pick.hand) return null
  const left = Math.max(0, Math.ceil((pick.deadline - now) / 1000))
  const mine = pick.players.includes(me)
  const answer = mine && Object.hasOwn(pick.answers, me) ? pick.answers[me] : null
  const hole = cards.hole[me]
  const own = mine && hole && hole.every((c) => c !== null) ? (hole as Card[]) : null
  const key = `${pick.hand}-${pick.kind}-${pick.draw ?? 0}`
  const kind = pick.kind
  if (kind === 'draw') {
    const turn = pick.turn === me
    const name = table.players.find((p) => p.id === pick.turn)?.name ?? 'Ушёл'
    return {
      key,
      kind,
      line: turn ? 'Ваш обмен' : `${name} меняет карты`,
      left,
      count: pick.count,
      canChoose: turn && answer === null && own !== null,
      cards: own,
      closed: own ? closedOf(cards, me) : [],
      answer,
      button: DRAW_NONE,
      note: DRAW_NOTE,
    }
  }
  const canChoose = mine && answer === null && own !== null
  const words = WORDS[kind]
  const line = canChoose
    ? `${words.ask} ${cardsText(pick.count)} — коснитесь ${pick.count === 1 ? words.one : words.many}`
    : answer !== null
      ? 'Выбор отправлен'
      : words.others
  const { button, note } = words
  return { key, kind, line, left, count: pick.count, canChoose, cards: own, closed: own ? closedOf(cards, me) : [], answer, button, note }
}

// Подпись кнопки при n отмеченных: у обмена — «Не менять» или «Сменить 2 карты»
export function pickButton(pick: PickView, n: number): string {
  return pick.kind === 'draw' && n > 0 ? `Сменить ${cardsText(n)}` : pick.button
}

// Можно отвечать при n отмеченных: у обмена — от нуля до всех, иначе — ровно сколько нужно
export function pickReady(pick: PickView, n: number): boolean {
  return pick.kind === 'draw' ? n <= pick.count : n === pick.count
}

// Касание карты i: у обмена — просто отметить или снять, иначе — togglePick
export function markPick(pick: PickView, picked: number[], i: number): number[] {
  if (pick.kind !== 'draw') return togglePick(picked, i, pick.closed, pick.count)
  if (picked.includes(i)) return picked.filter((x) => x !== i)
  return pick.closed.includes(i) && picked.length < pick.count ? [...picked, i] : picked
}

// Отметка карты касанием: отмечена — снять; нет — отметить, а отмечено уже сколько нужно — первая отметка уступает
// место новой (одной картой — просто смена выбора). Только закрытые
export function togglePick(picked: number[], i: number, closed: number[], count: number): number[] {
  if (!closed.includes(i)) return picked
  if (picked.includes(i)) return picked.filter((x) => x !== i)
  const next = [...picked, i]
  return next.length > count ? next.slice(next.length - count) : next
}
