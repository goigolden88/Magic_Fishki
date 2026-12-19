// Незаписанный раунд казино-стола на устройстве (#151): раздача, ставка и сколько столов открыто —
// отдельно для каждой игры, в localStorage. Здесь — что хранится, разбор сохранённого (битое и чужое — null)
// и отсчёт открытия столов после возврата: карты уже лежат, автооткрытие на паузе до касания
import { buildDeck } from '../poker/cards'
import { BOARD_CARDS, DEAL_KINDS, MIN_DEAL_PLAYERS, type Deal, type DealKind } from './casinoDeal'
import type { Reveal } from './casinoReveal'
import { formatNumber, formatRub, pluralForm } from './format'

export type SavedCasinoRound = {
  v: 1
  gameId: string
  deal: Deal
  stake: number // копеек с каждого
  opened: number // столов открыто
}

export function savedCasinoRound(gameId: string, deal: Deal, stake: number, opened: number): SavedCasinoRound {
  return { v: 1, gameId, deal, stake, opened }
}

const isStrings = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string')

// Раунд этой игры из памяти устройства. Участники — из игры (players — id её участников), карты — из колоды
// варианта и без повторов, столов открыто — не больше, чем есть; иначе null
export function parseSavedCasinoRound(text: string, gameId: string, players: string[]): SavedCasinoRound | null {
  let x: unknown
  try {
    x = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof x !== 'object' || x === null) return null
  const o = x as Record<string, unknown>
  if (o.v !== 1 || o.gameId !== gameId) return null
  const { stake, opened } = o
  if (!Number.isSafeInteger(stake) || (stake as number) <= 0) return null
  const deal = parseDeal(o.deal, players)
  if (!deal) return null
  if (!Number.isInteger(opened) || (opened as number) < 0 || (opened as number) > deal.boards.length) return null
  return savedCasinoRound(gameId, deal, stake as number, opened as number)
}

function parseDeal(x: unknown, players: string[]): Deal | null {
  if (typeof x !== 'object' || x === null) return null
  const o = x as Record<string, unknown>
  const kind = Object.keys(DEAL_KINDS).find((k) => k === o.kind) as DealKind | undefined
  if (!kind) return null
  const { ids, hands, boards } = o
  if (!isStrings(ids) || ids.length < MIN_DEAL_PLAYERS || new Set(ids).size !== ids.length) return null
  if (!ids.every((id) => players.includes(id))) return null
  if (typeof hands !== 'object' || hands === null) return null
  const handOf = (id: string) => (hands as Record<string, unknown>)[id]
  const hand = DEAL_KINDS[kind].hand
  const own = ids.map(handOf)
  if (!own.every((h): h is string[] => isStrings(h) && h.length === hand)) return null
  if (!Array.isArray(boards) || boards.length < 1) return null
  if (!boards.every((b): b is string[] => isStrings(b) && b.length === BOARD_CARDS)) return null
  const deck = new Set(buildDeck(DEAL_KINDS[kind].variant))
  const all = [...own.flat(), ...boards.flat()]
  if (!all.every((c) => deck.has(c)) || new Set(all).size !== all.length) return null
  return {
    kind,
    ids: [...ids],
    hands: Object.fromEntries(ids.map((id, i) => [id, [...own[i]]])),
    boards: boards.map((b) => [...b]),
  }
}

// «Прошлый раз» казино-стола (#376, Р-134): последняя раздача на этом устройстве — игра, вариант, столы, ставка
// и участники по порядку мест (имя и id постоянного; у гостя его нет). Для «Как в прошлый раз» в «Играть»
export type LastCasinoPlayer = { name: string; regularId?: string }
export type LastCasino = {
  v: 1
  gameId: string
  kind: DealKind
  tables: number
  stake: number // копеек с каждого
  players: LastCasinoPlayer[]
  at: string // ISO 8601
}

export function lastCasino(
  gameId: string,
  kind: DealKind,
  tables: number,
  stake: number,
  players: LastCasinoPlayer[],
  at: string,
): LastCasino {
  return {
    v: 1,
    gameId,
    kind,
    tables,
    stake,
    players: players.map((p) => (p.regularId ? { name: p.name, regularId: p.regularId } : { name: p.name })),
    at,
  }
}

// Запись «прошлого раза» из памяти устройства: битая, чужого вида или участников меньше двух — null
export function parseLastCasino(text: string): LastCasino | null {
  let x: unknown
  try {
    x = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof x !== 'object' || x === null) return null
  const o = x as Record<string, unknown>
  if (o.v !== 1 || typeof o.gameId !== 'string' || o.gameId === '' || typeof o.at !== 'string') return null
  const kind = Object.keys(DEAL_KINDS).find((k) => k === o.kind) as DealKind | undefined
  if (!kind) return null
  const { tables, stake, players } = o
  if (!Number.isSafeInteger(tables) || (tables as number) < 1) return null
  if (!Number.isSafeInteger(stake) || (stake as number) <= 0) return null
  if (!Array.isArray(players) || players.length < MIN_DEAL_PLAYERS) return null
  const list: LastCasinoPlayer[] = []
  for (const p of players as unknown[]) {
    if (typeof p !== 'object' || p === null) return null
    const { name, regularId } = p as Record<string, unknown>
    if (typeof name !== 'string' || name.trim() === '') return null
    if (regularId !== undefined && (typeof regularId !== 'string' || regularId === '')) return null
    list.push(regularId ? { name, regularId } : { name })
  }
  if (new Set(list.map((p) => p.name)).size !== list.length) return null
  return lastCasino(o.gameId, kind, tables as number, stake as number, list, o.at)
}

// Участники игры по записи: сначала по id постоянного, затем по имени; кого в игре нет — пропущен.
// Порядок — как в записи, без повторов
export function lastCasinoPicked(
  last: LastCasino,
  players: { id: string; name: string; regularId?: string }[],
): string[] {
  const out: string[] = []
  for (const p of last.players) {
    const found =
      (p.regularId && players.find((x) => x.regularId === p.regularId && !out.includes(x.id))) ||
      players.find((x) => x.name === p.name && !out.includes(x.id))
    if (found) out.push(found.id)
  }
  return out
}

// Строка настроек казино-стола: «Холдем · 3 стола · 100 ₽ · участников 5» и «сами через … с», если выбрано.
// Та же — свёрнутая строка на столе и «прошлый раз» в «Играть»
export function casinoLine(kind: DealKind, tables: number, stake: number | null, players: number, autoOpen = 0): string {
  return [
    DEAL_KINDS[kind].label,
    `${formatNumber(tables)} ${pluralForm(tables, 'стол', 'стола', 'столов')}`,
    stake === null ? 'ставка ?' : formatRub(stake),
    `участников ${formatNumber(players)}`,
    autoOpen > 0 && `сами через ${autoOpen} с`,
  ]
    .filter(Boolean)
    .join(' · ')
}

// Отсчёт после возврата: открытые столы — целиком, без переворота; столы сами (every) — на паузе до «Продолжить»
export function restoredReveal(total: number, opened: number, every: number | null, flip: number, now: number): Reveal {
  return {
    total,
    every,
    flip,
    opened,
    turnAt: now - flip,
    due: null,
    held: null,
    paused: every !== null && opened < total,
  }
}
