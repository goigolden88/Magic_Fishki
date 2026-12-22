// Открыть свои карты на экране (#341, Р-127): кнопка «Открыть карту» у моих карт в свой ход в своей игре
// с «открыть по желанию» и строки открытий в «Ходе раздачи», «Истории» и прошлой раздаче — из списка открытий
// раздачи (cards.reveals, record.reveals), а не из журнала ходов. Правило — в src/poker/table.ts (flipNow)
import { cardsText, closedOf } from '../poker/cardPick'
import type { Card } from '../poker/cards'
import { noBoardGame, type Discard, type HandCards, type Reveal } from '../poker/game'
import { ALL_STREETS, picking, type HandLogEntry, type Street } from '../poker/hand'
import { hiddenOf, type HandRecord, type TableState } from '../poker/table'
import { afterRoundText } from './ownGameForm'

// Можно открыть сейчас: мой ход в такой игре, не пауза выбора, есть закрытые. closed — номера моих закрытых карт
// (по порядку сдачи), open — открытых (их помечают у моих карт); null — открыть по желанию нельзя (ход чужой,
// игра без поля, раздачи нет)
export type FlipView = { closed: number[]; open: number[] }

export function flipView(table: TableState, me: string): FlipView | null {
  const hand = table.hand
  const cards = hand?.cards
  if (!hand || !cards?.game.flipAny || hand.stage === 'showdown' || picking(hand)) return null
  const seat = hand.seats[hand.toAct]
  if (!seat || seat.id !== me || seat.folded) return null
  const closed = closedOf(cards, me)
  if (closed.length === 0) return null
  return { closed, open: [...(cards.open[me] ?? [])] }
}

// Карта словами: «K♠», «10♥»
export function cardText(card: Card): string {
  const suits: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return `${card[0] === 'T' ? '10' : card[0]}${suits[card[1]] ?? '?'}`
}

// Подтверждение перед открытием: «Открыть K♠ всем? Обратно не закрыть»
export function flipConfirm(card: Card): string {
  return `Открыть ${cardText(card)} всем? Обратно не закрыть`
}

// Откуда брать открытия и их карты: список раздачи и карта игрока по номеру (открытые видны всем); discards — сбросы
// раздачи (#388): сами карты — только у своих; noBoard — игра без общих карт (#391): «после второго круга», не «флопа»
export type RevealSource = { reveals: Reveal[]; cardOf: (id: string, i: number) => Card | null; discards?: Discard[]; noBoard?: boolean }

// Идущая раздача: карты на телефоне (viewFor) — открытые видны всем
export function handReveals(cards: HandCards | undefined): RevealSource | null {
  if (!cards?.reveals && !cards?.discards) return null
  return { reveals: cards.reveals ?? [], cardOf: (id, i) => cards.hole[id]?.[i] ?? null, discards: cards.discards, noBoard: noBoardGame(cards.game) }
}

// Запись раздачи: открытые — в shown; у взявшего без вскрытия — в закрытых записи
export function recordReveals(record: HandRecord | undefined): RevealSource | null {
  if (!record?.reveals && !record?.discards) return null
  const hidden = hiddenOf(record)
  return {
    reveals: record.reveals ?? [],
    cardOf: (id, i) => record.shown[id]?.[i] ?? hidden[id]?.[i] ?? null,
    discards: record.discards,
    noBoard: noBoardGame(record.game),
  }
}

// Ходы круга street словами вперемешку с открытиями (#341): открывший по желанию — «Аня открыл K♠» на своём месте
// среди ходов (перед ходом с номером at в журнале); обязательное открытие после круга — одной строкой в его конце:
// «После префлопа открыли: Аня K♠, Боря 7♦». Сброс (#388) — так же: «После флопа сбросили: Аня 1 карту,
// вы — 7♦» — сами карты приходят только у своего сброса, он и есть «вы» (#389). moveLine — ход журнала словами
export function streetMoves(
  log: HandLogEntry[],
  street: Street,
  source: RevealSource | null,
  nameOf: (id: string) => string,
  moveLine: (e: HandLogEntry) => string,
): string[] {
  const reveals = (source?.reveals ?? []).filter((r) => r.street === street)
  const cardsOf = (r: Reveal) => r.cards.map((i) => source?.cardOf(r.playerId, i)).map((c) => (c ? cardText(c) : '?')).join(' ')
  const free = reveals.filter((r) => typeof r.at === 'number')
  const out: string[] = []
  let k = 0
  const flush = (upTo: number) => {
    while (k < free.length && (free[k].at as number) <= upTo) {
      out.push(`${nameOf(free[k].playerId)} открыл ${cardsOf(free[k])}`)
      k++
    }
  }
  log.forEach((e, i) => {
    if (e.street !== street) return
    flush(i)
    out.push(moveLine(e))
  })
  flush(Infinity)
  const forced = reveals.filter((r) => typeof r.at !== 'number')
  // Номер круга торгов (1 — префлоп) — «После префлопа открыли…» теми же словами, что в редакторе
  const after = capital(afterRoundText(ALL_STREETS.indexOf(street) + 1, source?.noBoard))
  if (forced.length > 0) out.push(`${after} открыли: ${forced.map((r) => `${nameOf(r.playerId)} ${cardsOf(r)}`).join(', ')}`)
  const dropped = (source?.discards ?? []).filter((d) => d.street === street)
  if (dropped.length > 0) {
    const text = (d: Discard) => (d.cards ? `вы — ${d.cards.map(cardText).join(' ')}` : `${nameOf(d.playerId)} ${cardsText(d.count)}`)
    out.push(`${after} сбросили: ${dropped.map(text).join(', ')}`)
  }
  return out
}

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
