// Итог стола покера онлайн → обычная игра в историю (Р-14, Р-20). Пишет телефон ведущего:
// закуп при посадке — «Закуп», одобренный докуп — «Докуп», стек в конце или при уходе — «Выход».
// Правка стека записей не даёт — если фишки не сошлись, игра показывает расхождение, как ручная
import type { Entry, Game, Player } from '../model'
import type { TableState } from '../poker/table'
import { addonTaken, buyIns, paid, payouts, standings } from '../poker/tournament'
import { balance, playerTotals } from './totals'

export type TableGameInput = {
  name: string
  date: string // YYYY-MM-DD
  rate: number // курс из настроек ведущего (Р-02)
  now: string // ISO 8601: время выходов тех, кто за столом, и updatedAt
}

// Ушедший до #60 — в журнале без имени
export const LEFT_NAME = 'Ушёл со стола'

// Участники и записи стола — одни для игры в истории (gameFromTable) и таблицы «Комната закрыта» (finalStacks).
// stacks — последний стек участника (id — в players): сначала ушедшие, по порядку ухода, затем сидящие, по местам
type TableLedger = { players: Player[]; entries: Entry[]; stacks: Map<string, number>; seatedIds: Set<string> }

function tableLedger(table: TableState, now: string, makeId: () => string): TableLedger {
  // Кто это за столом: сидящие — из стола, ушедшие — из записи ухода
  const info = new Map<string, { name: string; regularId: string | null }>()
  for (const e of table.chipLog) {
    if (e.kind === 'leave') info.set(e.playerId, { name: e.name ?? LEFT_NAME, regularId: e.regularId ?? null })
  }
  for (const p of table.players) info.set(p.id, { name: p.name, regularId: p.regularId })

  // Участник игры — по порядку посадки; постоянный, севший снова, — тот же участник
  const players: Player[] = []
  const byTableId = new Map<string, Player>()
  const byRegular = new Map<string, Player>()
  function playerOf(tableId: string): Player {
    const known = byTableId.get(tableId)
    if (known) return known
    const { name, regularId } = info.get(tableId) ?? { name: LEFT_NAME, regularId: null }
    let player = regularId ? byRegular.get(regularId) : undefined
    if (!player) {
      player = regularId ? { id: makeId(), name, regularId } : { id: makeId(), name }
      players.push(player)
      if (regularId) byRegular.set(regularId, player)
    }
    byTableId.set(tableId, player)
    return player
  }

  const entries: Entry[] = []
  function add(tableId: string, kind: Entry['kind'], chips: number, at: string) {
    const player = playerOf(tableId)
    if (chips > 0) entries.push({ id: makeId(), playerId: player.id, kind, chips, at })
  }

  const stacks = new Map<string, number>()
  const seatedIds = new Set<string>()
  function setStack(tableId: string, chips: number): string {
    const { id } = playerOf(tableId)
    stacks.delete(id) // вернувшийся — на своё новое место в порядке
    stacks.set(id, chips)
    return id
  }

  // Раздача не доиграна — она отменяется: у сидящих стек до неё (players[].chips),
  // ушедшим из неё возвращается поставленное
  const hand = table.hand
  const inHand = new Map((hand?.seats ?? []).map((s) => [s.id, s.committed]))
  const seated = new Set(table.players.map((p) => p.id))

  for (const e of table.chipLog) {
    const at = new Date(e.at).toISOString()
    if (e.kind === 'buyin') add(e.playerId, 'buyin', e.amount, at)
    else if (e.kind === 'rebuy') add(e.playerId, 'rebuy', e.to - e.from, at)
    else if (e.kind === 'leave') {
      const refund = seated.has(e.playerId) ? 0 : (inHand.get(e.playerId) ?? 0)
      add(e.playerId, 'cashout', e.chips + refund, at)
      setStack(e.playerId, e.chips + refund)
    }
  }
  // Докуп, одобренный во время раздачи, ещё не в стеке — он тоже игрока
  for (const r of table.approvedRebuys) add(r.playerId, 'rebuy', r.amount, now)
  for (const p of [...table.players].sort((a, b) => a.seat - b.seat)) {
    const pending = table.approvedRebuys.filter((r) => r.playerId === p.id).reduce((sum, r) => sum + r.amount, 0)
    add(p.id, 'cashout', p.chips + pending, now)
    seatedIds.add(setStack(p.id, p.chips + pending))
  }
  return { players, entries, stacks, seatedIds }
}

export type FinalStack = {
  name: string
  chips: number // стек сейчас, у ушедшего — с каким ушёл
  buyIn: number // все закупы и докупы, и до возвращения за стол
  diff: number // всё выведенное − buyIn
  left: boolean // ушёл или убран раньше конца
}

// Конец кэш-игры на экране: сидящие — по местам, ниже — ушедшие раньше. Участники те же, что в записанной игре, поэтому
// и сумма разниц та же: ноль, если ведущий не правил стеки
export function finalStacks(table: TableState): FinalStack[] {
  let n = 0
  const { players, entries, stacks, seatedIds } = tableLedger(table, '', () => String(++n))
  const totals = new Map(playerTotals(players, entries, 1).map((t) => [t.playerId, t]))
  const names = new Map(players.map((p) => [p.id, p.name]))
  const rows = [...stacks].map(([id, chips]) => ({
    name: names.get(id) ?? LEFT_NAME,
    chips,
    buyIn: totals.get(id)?.chipsIn ?? 0,
    diff: totals.get(id)?.chips ?? 0,
    left: !seatedIds.has(id),
  }))
  return [...rows.filter((r) => !r.left), ...rows.filter((r) => r.left)]
}

export function gameFromTable(table: TableState, input: TableGameInput, makeId: () => string): Game {
  const id = makeId()
  const { players, entries } = tableLedger(table, input.now, makeId)

  // Сошлось — игра закрыта и сразу в статистике; не сошлось — открыта, чтобы поправить
  const closed = balance(playerTotals(players, entries, input.rate)).ok
  return {
    id,
    name: input.name,
    date: input.date,
    rate: input.rate,
    players,
    entries,
    ...(closed ? { closed } : {}),
    updatedAt: input.now,
  }
}

// Курс турнира: бай-ин и призы — в рублях, в игру они пишутся фишками по рублю
export const TOURNAMENT_RATE = 1

// Итог турнира (#78, Р-28) → обычная игра той же моделью: каждый бай-ин — «Закуп» (вход — при
// «Начать турнир») или «Докуп» (ребай), аддон (#358) — «Докуп» на его цену, приз — «Выход»; у каждого
// итог = приз − всё заплаченное.
// Призы делят весь фонд — игра в ноль. Пишет телефон ведущего, когда турнир окончен
export function gameFromTournament(table: TableState, input: Omit<TableGameInput, 'rate'>, makeId: () => string): Game {
  const id = makeId()
  const t = table.settings.tournament
  const clock = table.tournament
  const info = new Map<string, { name: string; regularId: string | null }>()
  for (const e of table.chipLog) {
    if (e.kind === 'leave') info.set(e.playerId, { name: e.name ?? LEFT_NAME, regularId: e.regularId ?? null })
  }
  for (const p of table.players) info.set(p.id, { name: p.name, regularId: p.regularId })

  // Участники — кто играл с начала, по местам за столом
  const byTableId = new Map<string, Player>()
  const players: Player[] = (clock?.entrants ?? []).map((tableId) => {
    const { name, regularId } = info.get(tableId) ?? { name: LEFT_NAME, regularId: null }
    const player: Player = regularId ? { id: makeId(), name, regularId } : { id: makeId(), name }
    byTableId.set(tableId, player)
    return player
  })

  const entries: Entry[] = []
  function add(tableId: string, kind: Entry['kind'], chips: number, at: string) {
    const player = byTableId.get(tableId)
    if (player && chips > 0) entries.push({ id: makeId(), playerId: player.id, kind, chips, at })
  }
  if (t && clock) {
    // Вход — в минуту «Начать турнир»; поздняя регистрация (#312) — в минуту посадки
    const satAt = new Map<string, number>()
    for (const e of table.chipLog) if (e.kind === 'buyin') satAt.set(e.playerId, e.at)
    for (const tableId of clock.entrants) {
      const at = Math.max(clock.startedAt, satAt.get(tableId) ?? clock.startedAt)
      add(tableId, 'buyin', t.buyIn, new Date(at).toISOString())
    }
    // Ребай — «Докуп» на бай-ин; аддон (#358) — «Докуп» на его цену, в минуту аддона
    for (const e of table.chipLog) {
      if (e.kind === 'rebuy') add(e.playerId, 'rebuy', t.buyIn, new Date(e.at).toISOString())
      else if (e.kind === 'addon') add(e.playerId, 'rebuy', e.price, new Date(e.at).toISOString())
    }
    // Место — участнику (Р-168); приз — по местам, со сделкой (#359) — доли её участников (payouts)
    const prizes = payouts(table)
    standings(table).forEach((s, i) => {
      const player = byTableId.get(s.playerId)
      if (player) player.place = s.place
      add(s.playerId, 'cashout', prizes[i] ?? 0, input.now)
    })
  }

  const closed = balance(playerTotals(players, entries, TOURNAMENT_RATE)).ok
  return {
    id,
    name: input.name,
    date: input.date,
    rate: TOURNAMENT_RATE,
    players,
    entries,
    ...(closed ? { closed } : {}),
    updatedAt: input.now,
  }
}

export type TournamentResult = {
  place: number
  name: string
  buyIns: number // вход и ребаи — для подписи
  addon: boolean // брал аддон (#358)
  prize: number // ₽
  net: number // ₽: приз − всё заплаченное (бай-ины и аддон)
  deal: boolean // участник сделки (#359): приз — доля, а не приз места
}

// Итог турнира на экране: место, имя, бай-инов, аддон, приз (со сделкой — доля, payouts), участник сделки и итог
// в рублях (приз − всё заплаченное)
export function tournamentResults(table: TableState): TournamentResult[] {
  const t = table.settings.tournament
  const clock = table.tournament
  if (!t || !clock) return []
  const names = new Map<string, string>()
  for (const e of table.chipLog) if (e.kind === 'leave') names.set(e.playerId, e.name ?? LEFT_NAME)
  for (const p of table.players) names.set(p.id, p.name)
  const prizes = payouts(table)
  const dealers = new Set(clock.deal?.players ?? [])
  return standings(table).map((s, i) => {
    const prize = prizes[i] ?? 0
    return {
      place: s.place,
      name: names.get(s.playerId) ?? LEFT_NAME,
      buyIns: buyIns(table, s.playerId),
      addon: addonTaken(table, s.playerId),
      deal: dealers.has(s.playerId),
      prize,
      net: prize - paid(table, t, s.playerId),
    }
  })
}
