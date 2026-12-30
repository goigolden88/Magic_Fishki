import { bestHand, buildDeck, HOLDEM, type Card } from '../poker/cards'
import { cardsText } from '../poker/cardPick'
import { shuffle } from '../poker/game'
import { formatNumber } from './format'

// Видеопокер (#458, Р-166): «Валеты или старше», один против таблицы выплат 9/6. Пять карт, касанием — какие оставить,
// остальные меняются один раз на следующие карты той же колоды. Фишки игровые: к учёту, казино и статистике отношения
// не имеют. Функции отдают новый счёт, прежний не меняют; нельзя — возвращают его же

export const VIDEO_HAND = 5
export const VIDEO_BET_MAX = 5
export const VIDEO_BETS: readonly number[] = Array.from({ length: VIDEO_BET_MAX }, (_, i) => i + 1)
export const VIDEO_START = 200 // счёт сначала
export const VIDEO_LOAN = 200 // «Взять ещё»

export type PayId = 'royal' | 'straightFlush' | 'quads' | 'fullHouse' | 'flush' | 'straight' | 'trips' | 'twoPair' | 'jacks'

// Выплата — на каждую фишку ставки, вся сумма целиком: пара валетов возвращает ставку. От старшей комбинации к младшей
export type PayLine = { id: PayId; name: string; pay: number }
export const PAY_TABLE: readonly PayLine[] = [
  { id: 'royal', name: 'Роял-флеш', pay: 250 },
  { id: 'straightFlush', name: 'Стрит-флеш', pay: 50 },
  { id: 'quads', name: 'Каре', pay: 25 },
  { id: 'fullHouse', name: 'Фулл-хаус', pay: 9 },
  { id: 'flush', name: 'Флеш', pay: 6 },
  { id: 'straight', name: 'Стрит', pay: 4 },
  { id: 'trips', name: 'Тройка', pay: 3 },
  { id: 'twoPair', name: 'Две пары', pay: 2 },
  { id: 'jacks', name: 'Валеты и старше', pay: 1 },
]
export const ROYAL_MAX_PAY = 800 // роял-флеш при наибольшей ставке

const lineOf = (id: PayId): PayLine => PAY_TABLE.find((l) => l.id === id) as PayLine
export const payName = (id: PayId): string => lineOf(id).name

// Выплата за комбинацию при ставке — столько прибавится к счёту
export function payout(id: PayId, bet: number): number {
  return (id === 'royal' && bet === VIDEO_BET_MAX ? ROYAL_MAX_PAY : lineOf(id).pay) * bet
}

const ACE = 14
const JACK = 11

// Что собрано в пяти картах — строка таблицы; пара младше валетов и старшая карта — null
export function payOf(cards: Card[]): PayId | null {
  const { category, value } = bestHand(HOLDEM, cards, [])
  const top = value[1] // старшая карта стрита, ранг пары
  if (category === 'straightFlush') return top === ACE ? 'royal' : 'straightFlush'
  if (category === 'pair') return top >= JACK ? 'jacks' : null
  return category === 'high' ? null : category
}

// Раздача: верх перемешанной колоды — пять на руки и пять на замену. Замена известна сразу и хранится с раздачей:
// перезагрузка её не меняет. drawn — обмен сделан, раздача сыграна
export type VideoHand = { deck: Card[]; bet: number; held: boolean[]; drawn: boolean }

export type VideoPoker = {
  v: 1
  chips: number // счёт; ставка идущей раздачи уже списана
  bet: number // выбранная ставка; в игре — не больше счёта (betOf)
  loans: number // сколько раз брали ещё
  played: number // раздач сыграно
  best: PayId | null // лучшая комбинация
  hand: VideoHand | null // последняя раздача: идёт или сыграна
}

export function newVideoPoker(): VideoPoker {
  return { v: 1, chips: VIDEO_START, bet: VIDEO_BET_MAX, loans: 0, played: 0, best: null, hand: null }
}

// Карты на экране: до обмена — сданные, после — оставленные и следующие карты колоды по порядку
export function handCards(hand: VideoHand): Card[] {
  let next = VIDEO_HAND
  return hand.held.map((held, i) => hand.deck[held || !hand.drawn ? i : next++])
}

// Раздача идёт: сдано, обмена ещё не было
export const inHand = (g: VideoPoker): boolean => g.hand !== null && !g.hand.drawn

// Ставка на экране: идущей раздачи, иначе — следующей. Больше остатка — остаток; счёт пуст — выбранная
export function betOf(g: VideoPoker): number {
  if (g.hand && !g.hand.drawn) return g.hand.bet
  return g.chips > 0 ? Math.min(g.bet, g.chips) : g.bet
}

export function setBet(g: VideoPoker, bet: number): VideoPoker {
  if (inHand(g) || !VIDEO_BETS.includes(bet) || bet > g.chips) return g
  return { ...g, bet }
}

// Что делает главная кнопка
export type VideoStep = 'deal' | 'draw' | 'loan'

export function nextStep(g: VideoPoker): VideoStep {
  return inHand(g) ? 'draw' : g.chips === 0 ? 'loan' : 'deal'
}

// Ставка списывается при раздаче. deck — перемешанная колода
export function deal(g: VideoPoker, deck: Card[] = shuffle(buildDeck(HOLDEM))): VideoPoker {
  if (nextStep(g) !== 'deal') return g
  const bet = betOf(g)
  const held = Array.from({ length: VIDEO_HAND }, () => false)
  return { ...g, chips: g.chips - bet, hand: { deck: deck.slice(0, VIDEO_HAND * 2), bet, held, drawn: false } }
}

// «Оставить» — отметить или снять карту i
export function toggleHeld(g: VideoPoker, i: number): VideoPoker {
  if (!g.hand || g.hand.drawn || !(i in g.hand.held)) return g
  return { ...g, hand: { ...g.hand, held: g.hand.held.map((held, k) => (k === i ? !held : held)) } }
}

// Обмен и расчёт: неотмеченные карты сменились, выплата прибавилась к счёту
export function draw(g: VideoPoker): VideoPoker {
  if (!g.hand || g.hand.drawn) return g
  const hand = { ...g.hand, drawn: true }
  const pay = payOf(handCards(hand))
  return { ...g, chips: g.chips + (pay ? payout(pay, hand.bet) : 0), played: g.played + 1, best: betterPay(g.best, pay), hand }
}

function betterPay(a: PayId | null, b: PayId | null): PayId | null {
  return PAY_TABLE.find((l) => l.id === a || l.id === b)?.id ?? null
}

// Фишки кончились — ещё столько же, сколько сначала
export function takeLoan(g: VideoPoker): VideoPoker {
  return nextStep(g) === 'loan' ? { ...g, chips: VIDEO_LOAN, loans: g.loans + 1 } : g
}

// Комбинация выплачена: строка таблицы, выделенная после обмена
export function wonPay(g: VideoPoker): PayId | null {
  return g.hand?.drawn ? payOf(handCards(g.hand)) : null
}

// Столбец таблицы, выделенный ставкой: после выигрыша — сыгранной, чтобы рядом со строкой стояло выплаченное (Р-167),
// иначе — как на кнопках
export function columnBet(g: VideoPoker): number {
  return g.hand && wonPay(g) ? g.hand.bet : betOf(g)
}

// ─── Слова экрана ────────────────────────────────────────────────────────────

export const LOAN_LABEL = `Взять ещё ${formatNumber(VIDEO_LOAN)}`

export function stepLabel(g: VideoPoker): string {
  const step = nextStep(g)
  if (step === 'loan') return LOAN_LABEL
  if (step === 'deal' || !g.hand) return 'Раздать'
  const change = g.hand.held.filter((held) => !held).length
  return change === 0 ? 'Ничего не менять' : `Сменить ${cardsText(change)}`
}

// Строка над картами: до обмена — что уже собрано, после — итог раздачи
export function handLine(g: VideoPoker): string {
  if (!g.hand) return 'Выберите ставку — и «Раздать»'
  const pay = payOf(handCards(g.hand))
  if (!g.hand.drawn) return pay ? `Уже есть: ${payName(pay)}` : 'Отметьте, какие карты оставить'
  return pay ? `${payName(pay)} — выигрыш ${formatNumber(payout(pay, g.hand.bet))}` : 'Нет выплаты'
}

export const ROYAL_NOTE = `Роял-флеш платит ${formatNumber(ROYAL_MAX_PAY)} за фишку только при ставке ${VIDEO_BET_MAX}, иначе — ${formatNumber(lineOf('royal').pay)}`

// Строка карточки на «Играть»: счёт уже есть
export const videoLine = (g: VideoPoker): string => `Счёт ${formatNumber(g.chips)} · раздач ${formatNumber(g.played)}`

// ─── Память устройства ───────────────────────────────────────────────────────

const isCount = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0
const isBet = (x: unknown): x is number => VIDEO_BETS.includes(x as number)

// Битая или чужая запись — null: экран начнёт новый счёт
export function parseVideoPoker(text: string): VideoPoker | null {
  let x: unknown
  try {
    x = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof x !== 'object' || x === null) return null
  const { v, chips, bet, loans, played, best, hand } = x as Record<string, unknown>
  if (v !== 1 || !isCount(chips) || !isBet(bet) || !isCount(loans) || !isCount(played)) return null
  const line = PAY_TABLE.find((l) => l.id === best)
  if (best !== null && !line) return null
  const parsed = hand === null ? null : parseHand(hand)
  if (parsed === undefined) return null
  return { v, chips, bet, loans, played, best: line?.id ?? null, hand: parsed }
}

function parseHand(x: unknown): VideoHand | undefined {
  if (typeof x !== 'object' || x === null) return undefined
  const { deck, bet, held, drawn } = x as Record<string, unknown>
  if (!isBet(bet) || typeof drawn !== 'boolean') return undefined
  if (!Array.isArray(held) || held.length !== VIDEO_HAND || !held.every((h) => typeof h === 'boolean')) return undefined
  const all = new Set<unknown>(buildDeck(HOLDEM))
  if (!Array.isArray(deck) || deck.length !== VIDEO_HAND * 2 || !deck.every((c) => all.has(c))) return undefined
  if (new Set(deck).size !== deck.length) return undefined
  return { deck: deck as Card[], bet, held: held as boolean[], drawn }
}
