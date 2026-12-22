// Шаг выбора карт на экране стола (#340, Р-127): пауза между кругами торгов — выбирающему полоса «Откройте 1 карту»
// с его картами и «Готово», остальным — «Игроки открывают карты» с отсчётом. Сброс (#388) — та же полоса: «Сбросьте
// 1 карту», «Сбросить», «Игроки сбрасывают карты». Правила паузы — в src/poker/table.ts (cardPick, runPick), проверка
// ответа — src/poker/cardPick.ts
import type { Card } from '../poker/cards'
import { cardsText, closedOf, type PickKind } from '../poker/cardPick'
import type { TableState } from '../poker/table'

// Идёт пауза. canChoose — выбираю я и ещё не ответил: касание карты отмечает её, кнопка (button) — ответ; cards — мои
// карты по порядку сдачи, closed — номера закрытых (их и выбирать); answer — мой ответ (после него — только строка);
// left — секунд до конца; note — строка под кнопкой: кто увидит карты и что будет без ответа
export type PickView = {
  line: string
  left: number
  count: number
  canChoose: boolean
  cards: Card[] | null
  closed: number[]
  answer: number[] | null
  button: string
  note: string
}

const WORDS: Record<Exclude<PickKind, 'draw'>,{ ask: string; one: string; many: string; others: string; button: string; note: string }> = {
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

// null — паузы нет. Обмен (дро, #392) этой полосой не показать — он по очереди и от 0 карт: свой экран ему — отдельной
// задачей, а завести игру с обменом в приложении до неё нельзя
export function pickView(table: TableState, me: string, now: number): PickView | null {
  const pick = table.cardPick
  const cards = table.hand?.cards
  if (!pick || pick.kind === 'draw' || !cards || table.hand?.number !== pick.hand) return null
  const left = Math.max(0, Math.ceil((pick.deadline - now) / 1000))
  const mine = pick.players.includes(me)
  const answer = mine && Object.hasOwn(pick.answers, me) ? pick.answers[me] : null
  const hole = cards.hole[me]
  const own = mine && hole && hole.every((c) => c !== null) ? (hole as Card[]) : null
  const canChoose = mine && answer === null && own !== null
  const words = WORDS[pick.kind]
  const line = canChoose
    ? `${words.ask} ${cardsText(pick.count)} — коснитесь ${pick.count === 1 ? words.one : words.many}`
    : answer !== null
      ? 'Выбор отправлен'
      : words.others
  const { button, note } = words
  return { line, left, count: pick.count, canChoose, cards: own, closed: own ? closedOf(cards, me) : [], answer, button, note }
}

// Отметка карты касанием: отмечена — снять; нет — отметить, а отмечено уже сколько нужно — первая отметка уступает
// место новой (одной картой — просто смена выбора). Только закрытые
export function togglePick(picked: number[], i: number, closed: number[], count: number): number[] {
  if (!closed.includes(i)) return picked
  if (picked.includes(i)) return picked.filter((x) => x !== i)
  const next = [...picked, i]
  return next.length > count ? next.slice(next.length - count) : next
}
