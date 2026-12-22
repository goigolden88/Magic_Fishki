// Шаг «игрок выбирает свои карты» (#340, Р-127): пауза между кругами торгов — каждый, кто в раздаче, за срок
// отмечает свои карты и отвечает один раз; не ответил — ответ по умолчанию. Шаг общий: открыть свои закрытые
// (kind 'reveal', шаг flip описания) и сбросить лишние (kind 'discard', шаг discard, #388, как в Pineapple); потом тот же
// шаг возьмёт обмен (дро, Р-128) — отличается только то, что делается с выбранными картами. Ход паузы и срок —
// в table.ts (cardPick, runPick), вскрытие и сброс выбранного — dealRound и discardCards (game.ts); здесь — тип, срок,
// ответ по умолчанию и проверка ответа
import type { HandCards } from './game'

// Что делается с выбранными: открыть всем или сбросить закрытыми. Обмен добавит своё значение
export type PickKind = 'reveal' | 'discard'

// Сколько идёт выбор, мс
export const PICK_MS = 10_000

// Отказ хода и «Пропустить», пока идёт выбор: ходов нет
export const PICK_WAIT = 'Игроки выбирают карты'

// Идёт выбор. hand — номер раздачи; count — сколько карт выбрать; players — кто выбирает, по кругу от первого после
// баттона (обмен в дро пойдёт по очереди — порядок уже здесь); answers — номера выбранных карт (по порядку сдачи),
// ответ не меняется
export type CardPick = {
  hand: number
  kind: PickKind
  count: number
  deadline: number
  players: string[]
  answers: Record<string, number[]>
}

// Закрытые карты игрока — номера по порядку сдачи
export function closedOf(cards: HandCards, id: string): number[] {
  const open = cards.open[id] ?? []
  return (cards.hole[id] ?? []).map((_, i) => i).filter((i) => !open.includes(i))
}

// Ответ по умолчанию, по порядку сдачи: открыть — первые count закрытых, сбросить — последние
export function defaultPick(cards: HandCards, id: string, count: number, kind: PickKind): number[] {
  const closed = closedOf(cards, id)
  return kind === 'discard' ? closed.slice(Math.max(0, closed.length - count)) : closed.slice(0, count)
}

// Почему такой выбор не годится; годится — null. Ровно count своих закрытых, без повторов
export function pickError(cards: HandCards, id: string, count: number, picked: unknown): string | null {
  if (!Array.isArray(picked) || !picked.every((i) => typeof i === 'number' && Number.isInteger(i))) {
    return 'Неизвестное сообщение — обновите приложение'
  }
  const closed = closedOf(cards, id)
  if (new Set(picked).size !== picked.length || !picked.every((i) => closed.includes(i))) {
    return 'Выбрать можно только свои закрытые карты'
  }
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
