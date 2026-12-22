// Обмен (дро, #400, Р-128, Р-143) на экранах и в выгрузке: сколько обменов у игры, подписи кругов, «Обмен 1 из 3»
// в центре стола, «сменил 2» у места, свои карты до первого обмена и после последнего (последние — и у стада). Сам обмен — src/poker/table.ts
// (runDraw) и game.ts (exchangeCards); полоса обмена — pokerPick.ts, строка обмена в ходе раздачи — pokerFlip.ts
import type { Card } from '../poker/cards'
import { studOf, type Discard, type GameRound } from '../poker/game'
import { ALL_STREETS, drawWaits, pickAhead, picking, type Hand } from '../poker/hand'
import { hiddenOf, type HandRecord } from '../poker/table'

// Сколько обменов в описании игры; не дро, живые карты и старые записи — 0
export function drawsOf(game: { rounds?: GameRound[] } | null | undefined): number {
  const rounds = game?.rounds
  if (!Array.isArray(rounds)) return 0
  return rounds.filter((r) => r.deal.some((s) => s.kind === 'draw')).length
}

// Подпись круга торгов по номеру i (с 0): «До обмена», «После обмена»; обменов несколько — «После 1-го обмена»…
export function drawRoundLabel(i: number, draws: number): string {
  if (i === 0) return 'До обмена'
  return draws === 1 ? 'После обмена' : `После ${i}-го обмена`
}

// Идёт обмен — в центре стола «Обмен», обменов несколько — «Обмен 1 из 3», и при ва-банке; не идёт — null.
// Перед обменом k сдано ровно k кругов (runDraw)
export function drawStageLabel(hand: Hand): string | null {
  const cards = hand.cards
  if (!cards || !(picking(hand) || drawWaits(hand)) || pickAhead(hand)?.kind !== 'draw') return null
  const draws = drawsOf(cards.game)
  return draws === 1 ? 'Обмен' : `Обмен ${cards.dealt} из ${draws}`
}

// Пометка у места: «сменил 2» или «не менял» — последний ответ игрока, пока не кончились торги после этого обмена.
// При ва-банке торгов дальше нет — держится до следующего ответа
export function drawMark(hand: Hand, id: string): string | null {
  if (drawsOf(hand.cards?.game) === 0) return null
  const last = (hand.cards?.discards ?? []).filter((d) => d.playerId === id).at(-1)
  if (!last) return null
  const closed = hand.toAct === -1 // торги последнего круга окончены
  const round = hand.stage === 'showdown' ? Math.max(0, ...hand.log.map((e) => ALL_STREETS.indexOf(e.street))) : ALL_STREETS.indexOf(hand.stage)
  const after = ALL_STREETS.indexOf(last.street) + 1 // торги, что идут за этим обменом
  if (round > after || (round === after && closed)) return null
  return last.count === 0 ? 'не менял' : `сменил ${last.count}`
}

// Мои последние карты раздачи дро и стада (#402) — из записи: телефон мог видеть только прежние (обмен или последние
// карты стада при ва-банке кончили раздачу тем же ответом, или связи не было). Другая игра или в записи их нет — null
export function lastOwnCards(record: HandRecord | undefined, id: string): Card[] | null {
  if (!record || (drawsOf(record.game) === 0 && !studOf(record.game))) return null
  const closed = hiddenOf(record)[id]
  if (closed) return closed
  const shown = record.shown[id]
  return shown && shown.length > 0 && shown.every((c) => c !== null) ? (shown as Card[]) : null
}

// Карты до первого обмена — откатом от последних: новые легли на места ушедших. own — свои обмены по порядку
export function firstDrawCards(last: Card[], own: Discard[]): Card[] {
  return [...own].reverse().reduce((cards, d) => {
    const at = (c: Card) => (d.drawn ?? []).indexOf(c)
    return cards.map((c) => (at(c) === -1 ? c : (d.cards?.[at(c)] ?? c)))
  }, last)
}
