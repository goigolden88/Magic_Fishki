// Шаг выбора карт на экране стола (#340, Р-127): пауза между кругами торгов — выбирающему полоса «Откройте 1 карту»
// с его картами и «Готово», остальным — «Игроки открывают карты» с отсчётом. Правила паузы — в src/poker/table.ts
// (cardPick, runPick), проверка ответа — src/poker/cardPick.ts
import type { Card } from '../poker/cards'
import { cardsText, closedOf } from '../poker/cardPick'
import type { TableState } from '../poker/table'

// Идёт пауза. canChoose — выбираю я и ещё не ответил: касание карты отмечает её, «Готово» — ответ; cards — мои карты
// по порядку сдачи, closed — номера закрытых (их и выбирать); answer — мой ответ (после него — только строка);
// left — секунд до конца
export type PickView = {
  line: string
  left: number
  count: number
  canChoose: boolean
  cards: Card[] | null
  closed: number[]
  answer: number[] | null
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
  const canChoose = mine && answer === null && own !== null
  const line = canChoose
    ? `Откройте ${cardsText(pick.count)} — коснитесь ${pick.count === 1 ? 'своей' : 'своих'}`
    : answer !== null
      ? 'Выбор отправлен'
      : 'Игроки открывают карты'
  return { line, left, count: pick.count, canChoose, cards: own, closed: own ? closedOf(cards, me) : [], answer }
}

// Отметка карты касанием: отмечена — снять; нет — отметить, а отмечено уже сколько нужно — первая отметка уступает
// место новой (одной картой — просто смена выбора). Только закрытые
export function togglePick(picked: number[], i: number, closed: number[], count: number): number[] {
  if (!closed.includes(i)) return picked
  if (picked.includes(i)) return picked.filter((x) => x !== i)
  const next = [...picked, i]
  return next.length > count ? next.slice(next.length - count) : next
}
