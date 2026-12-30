// «Часы турнира»: игроки и деньги (#426, Р-159). Вылеты, ребаи, аддоны и опоздавшие — списком событий; места, фонд и
// средний стек считаются из него, отмена убирает событие. Чистые функции: время и id — параметрами, блок не меняется
// на месте. Срок ребая зависит от расписания — clockForm.ts, форма блока — clockGameForm.ts
import { moveItem, type Entry, type Game, type Player } from '../model'
import { ADDON_ERROR, defaultPrizes, prizeAmounts, prizesError, type AddonSettings } from '../poker/tournament'
import { PLAYERS_MAX, STACK_MAX } from './clockBlinds'
import type { EveningClock } from './eveningClock'
import { formatNumber, formatRub, wholeField } from './format'
import { TOURNAMENT_RATE } from './pokerGame'
import { balance, playerTotals } from './totals'

// out — вылетел; «Вернуть» его убирает, а rebuy возвращает в игру за деньги; join — опоздавший сел
export type ClockEvent = { id: string; playerId: string; kind: 'out' | 'rebuy' | 'addon' | 'join'; at: number }

// Условия, на которых играют
export type ClockMoney = {
  buyIn: number // ₽; 0 — без денег
  stack: number // стартовый стек: его же даёт ребай
  rebuyLevels: number // ребай — до конца этого уровня; 0 — без ребая
  addon: AddonSettings | null
  prizes: number[] | null // проценты по местам; null — по числу игроков
}

export type ClockGame = ClockMoney & {
  id: string // id будущей игры в «Играх»: повторная запись перепишет её же, а не заведёт вторую
  players: Player[] // с начала и опоздавшие
  events: ClockEvent[] // по порядку: позже вылетел — выше место
  order?: string[] // места тех, кто ещё играет, сверху; нет — как в списке
  payouts?: string[] // призы по местам руками, как набраны; нет — по процентам. Новое событие их сбрасывает
}

// Игрок как он есть сейчас
export type ClockSeat = {
  player: Player
  place: number | null // null — играет
  paid: number // ₽: бай-ин, ребаи и аддон
  rebuys: ClockEvent[]
  addon: ClockEvent | null
  joined: ClockEvent | null // опоздавший
}

export type ClockStanding = { place: number; player: Player; out: boolean; paid: number; prize: number; net: number }

export const CLOCK_MONEY_MAX = 1_000_000 // ₽ за бай-ин и аддон
export const REBUY_LEVELS_MAX = 50

export const rubText = (rub: number, withSign = false) => formatRub(rub * 100, withSign)

// ─── Кто играет ──────────────────────────────────────────────────────────────

// Вылетевшие по порядку. Вылет, пока игрок и так вне игры (сняли ребай между двумя вылетами), не в счёт — он вне игры с
// первого. Последний на ногах вылететь не может: сняли его ребай — выбыл раньше, а выигрывает тот, кто вылетел за ним
function outOrder(game: ClockGame): string[] {
  let out: string[] = []
  for (const e of game.events) {
    if (e.kind === 'rebuy') out = out.filter((id) => id !== e.playerId)
    else if (e.kind === 'out' && !out.includes(e.playerId)) out.push(e.playerId)
  }
  return out.length === game.players.length ? out.slice(0, -1) : out
}

export function playing(game: ClockGame): Player[] {
  const out = outOrder(game)
  return game.players.filter((p) => !out.includes(p.id))
}

// Остался один — победитель
export function winner(game: ClockGame): Player | null {
  const left = playing(game)
  return left.length === 1 ? left[0] : null
}

export function clockSeats(game: ClockGame): ClockSeat[] {
  const out = outOrder(game)
  return game.players.map((player) => {
    const of = (kind: ClockEvent['kind']) => game.events.filter((e) => e.kind === kind && e.playerId === player.id)
    const index = out.indexOf(player.id)
    return {
      player,
      place: index === -1 ? null : game.players.length - index,
      paid: paid(game, player.id),
      rebuys: of('rebuy'),
      addon: of('addon')[0] ?? null,
      joined: of('join')[0] ?? null,
    }
  })
}

// Все по местам: играющие — порядком ведущего, за ними вылетевшие — последний выше
export function standings(game: ClockGame): Player[] {
  const byId = new Map(game.players.map((p) => [p.id, p]))
  return [...topOrder(game), ...outOrder(game).reverse()].map((id) => byId.get(id)!)
}

function topOrder(game: ClockGame): string[] {
  const left = playing(game).map((p) => p.id)
  const ordered = (game.order ?? []).filter((id) => left.includes(id))
  return [...ordered, ...left.filter((id) => !ordered.includes(id))]
}

// ─── Фишки и деньги ──────────────────────────────────────────────────────────

const count = (game: ClockGame, kind: ClockEvent['kind']) => game.events.filter((e) => e.kind === kind).length

export const buyInCount = (game: ClockGame) => game.players.length + count(game, 'rebuy')
export const addonCount = (game: ClockGame) => count(game, 'addon')

// Призовой фонд, ₽: все бай-ины с ребаями и аддоны
export function pool(game: ClockGame): number {
  return buyInCount(game) * game.buyIn + addonCount(game) * (game.addon?.price ?? 0)
}

// Все выданные фишки на тех, кто ещё играет
export function averageStack(game: ClockGame): number {
  const chips = buyInCount(game) * game.stack + addonCount(game) * (game.addon?.chips ?? 0)
  return Math.round(chips / playing(game).length)
}

function paid(game: ClockGame, playerId: string): number {
  const of = (kind: ClockEvent['kind']) => game.events.filter((e) => e.kind === kind && e.playerId === playerId).length
  return (1 + of('rebuy')) * game.buyIn + of('addon') * (game.addon?.price ?? 0)
}

// ─── Касания ведущего ────────────────────────────────────────────────────────

// Нельзя или нечего — блок прежний
export function bust(game: ClockGame, playerId: string, at: number, id: string): ClockGame {
  const left = playing(game)
  if (left.length < 2 || !left.some((p) => p.id === playerId)) return game
  return withEvents(game, [...game.events, { id, playerId, kind: 'out', at }])
}

// «Вернуть»: вылета не было — места остальных пересчитаны, денег не прибавилось
export function unbust(game: ClockGame, playerId: string): ClockGame {
  const back = game.events.map((e) => e.kind === 'rebuy' && e.playerId === playerId).lastIndexOf(true)
  const events = game.events.filter((e, i) => i < back || e.kind !== 'out' || e.playerId !== playerId)
  return events.length === game.events.length ? game : withEvents(game, events)
}

export function rebuy(game: ClockGame, playerId: string, at: number, id: string): ClockGame {
  if (!outOrder(game).includes(playerId)) return game
  return withEvents(game, [...game.events, { id, playerId, kind: 'rebuy', at }])
}

export function takeAddon(game: ClockGame, playerId: string, at: number, id: string): ClockGame {
  const taken = game.events.some((e) => e.kind === 'addon' && e.playerId === playerId)
  if (!game.addon || taken || !playing(game).some((p) => p.id === playerId)) return game
  return withEvents(game, [...game.events, { id, playerId, kind: 'addon', at }])
}

// Опоздавший: ещё один бай-ин. Такой уже есть или мест нет — блок прежний
export function joinLate(game: ClockGame, player: Player, at: number, id: string): ClockGame {
  const known = game.players.some((p) => p.name === player.name || (p.regularId !== undefined && p.regularId === player.regularId))
  if (known || game.players.length >= PLAYERS_MAX) return game
  const events: ClockEvent[] = [...game.events, { id, playerId: player.id, kind: 'join', at }]
  return withEvents({ ...game, players: [...game.players, player] }, events)
}

// Снять ребай, аддон или опоздавшего; с опоздавшим уходит всё, что было за ним
export function cancelEvent(game: ClockGame, eventId: string): ClockGame {
  const event = game.events.find((e) => e.id === eventId)
  if (!event) return game
  if (event.kind !== 'join') return withEvents(game, game.events.filter((e) => e !== event))
  const players = game.players.filter((p) => p.id !== event.playerId)
  return withEvents({ ...game, players }, game.events.filter((e) => e.playerId !== event.playerId))
}

function withEvents(game: ClockGame, events: ClockEvent[]): ClockGame {
  return { ...resetPayouts(game), events }
}

// ─── Ошиблись до «Начать» (#439) ─────────────────────────────────────────────

// Кого можно убрать как лишнего: за ним ничего не записано, и без него играют хотя бы двое. Опоздавшего снимает cancelEvent
export function extraPlayers(game: ClockGame): Player[] {
  if (playing(game).length < 3) return []
  return game.players.filter((p) => !game.events.some((e) => e.playerId === p.id))
}

export function removeExtra(game: ClockGame, playerId: string): ClockGame {
  if (!extraPlayers(game).some((p) => p.id === playerId)) return game
  return withEvents({ ...game, players: game.players.filter((p) => p.id !== playerId) }, game.events)
}

// Другие условия: события на месте, деньги пересчитаны. Фонд и проценты прежние — призы руками целы
export function withMoney(game: ClockGame, money: ClockMoney): ClockGame {
  const next = { ...game, ...money }
  const same = pool(next) === pool(game) && JSON.stringify(next.prizes) === JSON.stringify(game.prizes)
  return same ? next : resetPayouts(next)
}

// Почему ребай или аддон не выключить: его уже брали. Имена — по порядку игроков
export function takenError(game: ClockGame, money: ClockMoney): string | null {
  const names = (kind: 'rebuy' | 'addon') =>
    game.players.filter((p) => game.events.some((e) => e.kind === kind && e.playerId === p.id)).map((p) => p.name).join(', ')
  const rebuys = money.rebuyLevels === 0 ? names('rebuy') : ''
  if (rebuys) return `Ребай уже брали: ${rebuys}. Сначала снимите его в «Игроках»`
  const addons = money.addon === null ? names('addon') : ''
  return addons ? `Аддон уже брали: ${addons}. Сначала снимите его в «Игроках»` : null
}

// ─── Места и призы в конце ───────────────────────────────────────────────────

// Тот, кто ещё играет, — на место выше (−1) или ниже (+1)
export function movePlace(game: ClockGame, playerId: string, delta: 1 | -1): ClockGame {
  const order = topOrder(game)
  const next = moveItem(order, order.indexOf(playerId), delta)
  return next === order ? game : { ...game, order: next }
}

// Призы по местам, как в полях: поправленные руками или по процентам. Лишнего убрали, и призовых мест больше, чем
// игроков, — доля пустых мест первому
export function payoutTexts(game: ClockGame): string[] {
  if (game.payouts) return game.payouts
  const percents = game.prizes ?? defaultPrizes(game.players.length)
  const amounts = prizeAmounts(pool(game), percents.slice(0, game.players.length))
  return game.players.map((_, i) => String(amounts[i] ?? 0))
}

export function setPayout(game: ClockGame, index: number, text: string): ClockGame {
  return { ...game, payouts: payoutTexts(game).map((t, i) => (i === index ? text : t)) }
}

export function resetPayouts(game: ClockGame): ClockGame {
  const { payouts: _, ...rest } = game
  return rest
}

// Призы руками сброшены — id игры; снова поправили — null. В часы не пишется: помнит экран, пока открыт (#439)
export function payoutsReset(before: ClockGame, after: ClockGame, was: string | null): string | null {
  if (after.payouts) return null
  return before.payouts ? after.id : was
}

// Строка рядом с призами: что их сбросит или что они уже сброшены (reset — ответ payoutsReset)
export function payoutsNote(game: ClockGame, reset: string | null): string | null {
  if (game.payouts) return 'Призы поправлены руками. Вылет, ребай, аддон или другая правка игроков и денег вернёт их к процентам'
  return reset === game.id && pool(game) > 0 ? 'Призы снова по процентам' : null
}

// «Поделить поровну» между теми, кто ещё играет: всё, что не отдано вылетевшим; рубль, что не делится, — сверху
export function splitPayouts(game: ClockGame): ClockGame {
  const k = playing(game).length
  const amounts = payouts(game)
  const rest = Math.max(0, pool(game) - amounts.slice(k).reduce((sum, a) => sum + (a || 0), 0))
  const base = Math.floor(rest / k)
  return {
    ...game,
    payouts: payoutTexts(game).map((text, i) => (i < k ? String(base + (i < rest - base * k ? 1 : 0)) : text)),
  }
}

// Пустое поле — приза нет; не число — NaN
const payouts = (game: ClockGame) => payoutTexts(game).map((t) => (t.trim() === '' ? 0 : wholeField(t)))

// Почему «Записать» недоступна; призы и фонд сошлись — null
export function payoutsError(game: ClockGame): string | null {
  const sum = payouts(game).reduce((a, b) => a + b, 0)
  if (!Number.isSafeInteger(sum)) return 'Приз — целое число рублей'
  const fund = pool(game)
  if (sum === fund) return null
  const of = `призы — ${formatNumber(sum)} из ${rubText(fund)}`
  return sum < fund ? `Не хватает ${rubText(fund - sum)}: ${of}` : `Лишние ${rubText(sum - fund)}: ${of}`
}

export function clockResults(game: ClockGame): ClockStanding[] {
  const prizes = payouts(game)
  const left = playing(game).length
  return standings(game).map((player, i) => {
    const spent = paid(game, player.id)
    return { place: i + 1, player, out: i >= left, paid: spent, prize: prizes[i], net: prizes[i] - spent }
  })
}

// Вечер → обычная игра (как gameFromTournament у турнира с телефонов): бай-ин — «Закуп», ребай и аддон — «Докуп» на
// свою цену, приз — «Выход», по рублю за фишку. Денег не было или призы не сошлись с фондом — null
export function gameFromClock(clock: EveningClock, input: { name: string; date: string; now: string }, makeId: () => string): Game | null {
  const { game } = clock
  if (!game || pool(game) === 0 || payoutsError(game) !== null) return null
  const entries: Entry[] = []
  const add = (playerId: string, kind: Entry['kind'], chips: number, at: string) => {
    if (chips > 0) entries.push({ id: makeId(), playerId, kind, chips, at })
  }
  const iso = (ms: number) => new Date(ms).toISOString()
  const late = new Set(game.events.filter((e) => e.kind === 'join').map((e) => e.playerId))
  for (const p of game.players) if (!late.has(p.id)) add(p.id, 'buyin', game.buyIn, iso(clock.startedAt))
  for (const e of game.events) {
    if (e.kind === 'join') add(e.playerId, 'buyin', game.buyIn, iso(e.at))
    else if (e.kind === 'rebuy') add(e.playerId, 'rebuy', game.buyIn, iso(e.at))
    else if (e.kind === 'addon') add(e.playerId, 'rebuy', game.addon?.price ?? 0, iso(e.at))
  }
  const end = clock.endedAt === null ? input.now : iso(clock.endedAt)
  const places = new Map<string, number>()
  for (const r of clockResults(game)) {
    places.set(r.player.id, r.place)
    add(r.player.id, 'cashout', r.prize, end)
  }
  const closed = balance(playerTotals(game.players, entries, TOURNAMENT_RATE)).ok
  return {
    id: game.id,
    name: input.name,
    date: input.date,
    rate: TOURNAMENT_RATE,
    players: game.players.map((p) => ({ ...p, place: places.get(p.id) })), // место (Р-168) — копии: в часах его нет
    entries,
    ...(closed ? { closed } : {}),
    updatedAt: input.now,
  }
}

// ─── Разбор из памяти устройства ─────────────────────────────────────────────

// Условия словами: форма блока и разбор записи проверяют одно и то же
export function moneyError(m: ClockMoney): string | null {
  if (!isIntIn(m.buyIn, 0, CLOCK_MONEY_MAX)) return `Бай-ин — целое число рублей до ${formatNumber(CLOCK_MONEY_MAX)}, 0 — без денег`
  if (!isIntIn(m.stack, 1, STACK_MAX)) return `Стартовый стек — целое число фишек от 1 до ${formatNumber(STACK_MAX)}`
  if (!isIntIn(m.rebuyLevels, 0, REBUY_LEVELS_MAX)) return `Ребай — до конца уровня от 1 до ${REBUY_LEVELS_MAX}`
  if (m.addon && !(isIntIn(m.addon.price, 1, CLOCK_MONEY_MAX) && isIntIn(m.addon.chips, 1, STACK_MAX))) return ADDON_ERROR
  return m.prizes && prizesError(m.prizes)
}

// Битая запись — null
export function parseClockGame(x: unknown): ClockGame | null {
  if (!isRecord(x) || typeof x.id !== 'string') return null
  const { players, events, order, payouts } = x
  if (!Array.isArray(players) || players.length < 2 || !players.every(isPlayer)) return null
  if (!Array.isArray(events) || !events.every(isEvent)) return null
  const ids = new Set(players.map((p) => p.id))
  if (ids.size !== players.length || !events.every((e) => ids.has(e.playerId))) return null
  const addon = isRecord(x.addon) ? { price: x.addon.price as number, chips: x.addon.chips as number } : null
  const money = { buyIn: x.buyIn, stack: x.stack, rebuyLevels: x.rebuyLevels, addon, prizes: x.prizes ?? null } as ClockMoney
  if (moneyError(money) !== null) return null
  const game: ClockGame = { id: x.id, ...money, players, events }
  if (isTexts(order)) game.order = order
  if (isTexts(payouts) && payouts.length === players.length) game.payouts = payouts
  return game
}

function isPlayer(x: unknown): x is Player {
  return isRecord(x) && typeof x.id === 'string' && typeof x.name === 'string' && (x.regularId === undefined || typeof x.regularId === 'string')
}

function isEvent(x: unknown): x is ClockEvent {
  return (
    isRecord(x) &&
    typeof x.id === 'string' &&
    typeof x.playerId === 'string' &&
    ['out', 'rebuy', 'addon', 'join'].includes(x.kind as string) &&
    isIntIn(x.at, 0)
  )
}

function isTexts(x: unknown): x is string[] {
  return Array.isArray(x) && x.every((t) => typeof t === 'string')
}

function isIntIn(x: unknown, min: number, max: number = Number.MAX_SAFE_INTEGER): x is number {
  return Number.isSafeInteger(x) && (x as number) >= min && (x as number) <= max
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
