// Шаг «игрок выбирает свои карты» (#340, Р-127): пауза между кругами торгов — каждый, кто в раздаче, за срок
// отмечает свои карты и отвечает один раз; не ответил — ответ по умолчанию. Шаг общий: открыть свои закрытые
// (kind 'reveal', шаг flip описания), сбросить лишние (kind 'discard', шаг discard, #388, как в Pineapple) и обмен (дро,
// kind 'draw', шаг draw, #392, Р-143) — он идёт по очереди, со своим сроком у каждого. Ход паузы и срок — в table.ts
// (cardPick, runPick, runDraw), вскрытие, сброс и обмен выбранного — dealRound, discardCards и exchangeCards (game.ts);
// здесь — тип, срок, ответ по умолчанию и проверка ответа
import type { HandCards } from './game'

// Что делается с выбранными: открыть всем, сбросить закрытыми или обменять
export type PickKind = 'reveal' | 'discard' | 'draw'

// Сколько идёт выбор, мс: открытие и сброс — один срок на всех
export const PICK_MS = 10_000
// Обмен (#392): срок каждому, когда у стола нет времени на ход; есть — столько же, сколько на ход
export const DRAW_MS = 30_000

// Отказ хода и «Пропустить», пока идёт выбор: ходов нет
export const PICK_WAIT = 'Игроки выбирают карты'
// Отказы обмена (#392)
export const DRAW_NOT_TURN = 'Сейчас меняет карты другой игрок — дождитесь своей очереди'
export const DRAW_OTHER = 'Этот обмен уже прошёл — выберите карты заново'

// Идёт выбор. hand — номер раздачи; count — сколько карт выбрать (у обмена — не больше скольких); players — кто
// выбирает, по кругу от первого после баттона; answers — номера выбранных карт (по порядку сдачи), ответ не меняется.
// У обмена (#392) ещё: draw — который он в раздаче, с 1 (его же несёт ответ); turn — чей сейчас черёд: видно всем,
// ведь чужие answers телефону не приходят; deadline — срок того, чей черёд
export type CardPick = {
  hand: number
  kind: PickKind
  count: number
  deadline: number
  players: string[]
  answers: Record<string, number[]>
  draw?: number
  turn?: string
}

// Закрытые карты игрока — номера по порядку сдачи
export function closedOf(cards: HandCards, id: string): number[] {
  const open = cards.open[id] ?? []
  return (cards.hole[id] ?? []).map((_, i) => i).filter((i) => !open.includes(i))
}

// Ответ по умолчанию, по порядку сдачи: открыть — первые count закрытых, сбросить — последние; обмен — «не меняет»
export function defaultPick(cards: HandCards, id: string, count: number, kind: PickKind): number[] {
  if (kind === 'draw') return []
  const closed = closedOf(cards, id)
  return kind === 'discard' ? closed.slice(Math.max(0, closed.length - count)) : closed.slice(0, count)
}

// Почему такой выбор не годится; годится — null. Ровно count своих закрытых, без повторов; у обмена — от 0 до count
export function pickError(cards: HandCards, id: string, count: number, picked: unknown, kind: PickKind): string | null {
  if (!Array.isArray(picked) || !picked.every((i) => typeof i === 'number' && Number.isInteger(i))) {
    return 'Неизвестное сообщение — обновите приложение'
  }
  const closed = closedOf(cards, id)
  if (new Set(picked).size !== picked.length || !picked.every((i) => closed.includes(i))) {
    return 'Выбрать можно только свои закрытые карты'
  }
  if (kind === 'draw') return picked.length > count ? `Сменить можно не больше ${count} карт` : null
  if (picked.length !== count) return `Выберите ${cardsText(count)}`
  return null
}

// «1 карту», «2 карты», «5 карт»
export function cardsText(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  const word = mod10 === 1 && mod100 !== 11 ? 'карту' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'карты' : 'карт'
  return `${n} ${word}`
}
