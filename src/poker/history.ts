// История раздач вечера (#113): каждая оконченная раздача — итог, как «прошлая раздача» стола.
// В комнате — отдельными записями хранилища, не в столе: стол уходит телефонам на каждый ход
// и ограничен по размеру. На одном телефоне — рядом со столом (localTable.ts). Здесь — что
// записать после хода и что из записи видит игрок
import type { HandLogEntry } from './hand'
import { hiddenOf, recordFor, type HandResult, type TableState } from './table'

// Живые карты: записи раздачи (record) у стола нет — места в начале и ходы берутся из самой раздачи
export type LiveRecord = {
  seats: { id: string; name: string; chips: number }[] // по местам; стек в начале раздачи
  button: number // индекс в seats
  log: HandLogEntry[]
  bomb?: number // бомб-пот (#338) идущей раздачи — для хода раздачи по касанию банка; блайндов в ней нет
  bringIn?: true // стад с bring-in (#397) идущей раздачи — для того же; блайндов в ней тоже нет
}

export type HistoryHand = HandResult & { live?: LiveRecord }

// Ход стола before → after: раздача окончилась или «Показать» поменял запись прошлой — что записать
// под её номером; иначе null. Живые карты кончаются только «Раздать банки» ведущего: ходы и места —
// у раздачи до этого сообщения (before.hand); стек в начале — стек в раздаче плюс вложенное.
// Докрутка борда (#297, runout) — только на экран: в историю не идёт, и её снятие с началом новой — не правка записи
export function finishedHand(before: TableState, after: TableState): HistoryHand | null {
  const last = withoutRunout(after.lastHand)
  if (!last || JSON.stringify(last) === JSON.stringify(withoutRunout(before.lastHand))) return null
  const hand = before.hand
  if (last.record || !hand || hand.number !== last.number) return last
  const names = new Map(before.players.map((p) => [p.id, p.name]))
  const seats = hand.seats.map((s) => ({ id: s.id, name: names.get(s.id) ?? 'Ушёл', chips: s.chips + s.committed }))
  return { ...last, live: { seats, button: hand.button, log: hand.log } }
}

function withoutRunout(last: HandResult | null): HandResult | null {
  if (!last?.runout) return last
  const rest = { ...last }
  delete rest.runout
  return rest
}

// История на одном телефоне: запись с тем же номером — заменить («Показать»), новая — в конец
export function keepHand(history: HistoryHand[], hand: HistoryHand | null): HistoryHand[] {
  if (!hand) return history
  const at = history.findIndex((h) => h.number === hand.number)
  return at === -1 ? [...history, hand] : history.map((h, i) => (i === at ? hand : h))
}

// Что из записи видит игрок: закрытые карты взявшего банк без вскрытия и сбросивших (#278) — каждый только свои,
// пока не показал; у сбросившего без показа на вскрытии (#279) — и рука, пятёрка, лоу (как прошлая раздача в viewFor,
// recordFor). Сброшенные шагом сброса (#388) — каждый только свои, и когда показали все. null — не вошедший
export function handFor(hand: HistoryHand, playerId: string | null): HistoryHand {
  if (!hand.record || (!hand.record.hidden && !hand.record.discards)) return hand
  return { ...hand, record: recordFor(hand.record, playerId) }
}

// Взявший банк без вскрытия, чьи карты ещё закрыты: на столе на одном телефоне — чьи карты видны всем,
// как до #239. Сбросившие — не он
export function hiddenWinner(hand: HistoryHand): string | null {
  const ids = Object.keys(hiddenOf(hand.record))
  return ids.find((id) => hand.pots.some((p) => p.winners.includes(id))) ?? null
}

// Чей телефон у записи без стола вечера (до Р-54): чьи закрытые карты в ней — чужие телефону не приходят
export function hiddenOwner(hand: HistoryHand): string | null {
  const ids = Object.keys(hiddenOf(hand.record))
  return ids.length === 1 ? ids[0] : hiddenWinner(hand)
}
