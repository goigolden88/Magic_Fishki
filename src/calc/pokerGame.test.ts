import { describe, expect, it } from 'vitest'
import type { Game } from '../model'
import { allin, award, call, fold, newTable, play, raise, start, type Step } from '../poker/testing'
import type { ClientBody } from '../poker/protocol'
import { createTable, viewFor, type TableState } from '../poker/table'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import { finalStacks, gameFromTable, gameFromTournament, LEFT_NAME, tournamentResults } from './pokerGame'
import { balance, playerTotals } from './totals'
import { transfers } from './transfers'

const NOW = '2026-10-25T21:00:00.000Z'
const input = { name: '25 октября 2026', date: '2026-10-25', rate: 0.5, now: NOW }

function ids() {
  let n = 0
  return () => `id${++n}`
}

const toGame = (table: TableState) => gameFromTable(table, input, ids())

// Записи игры: имя, вид, фишки
function rows(g: Game): [string | undefined, string, number][] {
  const names = new Map(g.players.map((p) => [p.id, p.name]))
  return g.entries.map((e) => [names.get(e.playerId), e.kind, e.chips])
}

// Имя → место: в игре и на экране итогов турнира
const placesOf = (g: Game) => Object.fromEntries(g.players.map((p) => [p.name, p.place]))
const onScreen = (t: TableState) => Object.fromEntries(tournamentResults(t).map((r) => [r.name, r.place]))

const totals = (g: Game) => playerTotals(g.players, g.entries, g.rate)
const rebuy = (from: string, amount: number, now = 0): Step => ({ from, msg: { type: 'rebuy', amount }, now })
const approve = (host: string, playerId: string, now = 0): Step => ({
  from: host,
  msg: { type: 'rebuyAnswer', playerId, approve: true },
  now,
})
const remove = (host: string, playerId: string, now = 0): Step => ({ from: host, msg: { type: 'remove', playerId }, now })

describe('итог стола → игра в историю', () => {
  it('закуп, одобренный докуп и стек в конце — «Закуп», «Докуп», «Выход»; игра сходится и закрыта', () => {
    // Между раздачами p1 докупает 500; в раздаче p0 и p1 сбрасывают — блайнды забирает p2
    const s = play(
      newTable(['p0', 'p1', 'p2']),
      [
        rebuy('p1', 500, 60_000),
        approve('p0', 'p1', 60_000),
        { from: 'p1', msg: { type: 'rebuy', amount: 300 } },
        { from: 'p0', msg: { type: 'rebuyAnswer', playerId: 'p1', approve: false } },
        start('p0'),
        fold('p0'),
        fold('p1'),
        award('p0', [['p2']]),
      ],
      false,
    )
    const g = toGame(s)
    expect(g).toMatchObject({ name: input.name, date: '2026-10-25', rate: 0.5, closed: true, updatedAt: NOW })
    expect(g.players.map((p) => p.name)).toEqual(['P0', 'P1', 'P2'])
    expect(rows(g)).toEqual([
      ['P0', 'buyin', 1000],
      ['P1', 'buyin', 1000],
      ['P2', 'buyin', 1000],
      ['P1', 'rebuy', 500],
      ['P0', 'cashout', 1000],
      ['P1', 'cashout', 1495],
      ['P2', 'cashout', 1005],
    ])
    expect(g.entries[3].at).toBe(new Date(60_000).toISOString())
    expect(g.entries[6].at).toBe(NOW)
    expect(balance(totals(g))).toEqual({ chipsIn: 3500, chipsOut: 3500, diff: 0, ok: true })
    const id = (name: string) => g.players.find((p) => p.name === name)?.id
    expect(transfers(totals(g), g.rate)).toEqual([{ from: id('P1'), to: id('P2'), chips: 5, kopecks: 250 }])
  })

  it('ушедший до конца — «Выход» со стеком в момент ухода и его имя', () => {
    const s = play(newTable(['p0', 'p1', 'p2']), [remove('p0', 'p1', 90_000)], false)
    const g = toGame(s)
    expect(rows(g)).toEqual([
      ['P0', 'buyin', 1000],
      ['P1', 'buyin', 1000],
      ['P2', 'buyin', 1000],
      ['P1', 'cashout', 1000],
      ['P0', 'cashout', 1000],
      ['P2', 'cashout', 1000],
    ])
    expect(g.entries[3].at).toBe(new Date(90_000).toISOString())
    expect(g.closed).toBe(true)
  })

  it('постоянный связан с собой, гость — без связи; постоянный, севший снова, — тот же участник', () => {
    const created = createTable('h', 'Аня', {}, 0, 'r-anya')
    if (!created.ok) throw new Error(created.error)
    const s = play(
      created.state,
      [
        { from: 'g', msg: { type: 'sit', name: 'Петя' } },
        { from: 'd1', msg: { type: 'sit', name: 'Дима', regularId: 'r-dima' } },
        remove('h', 'd1', 1000),
        { from: 'd2', msg: { type: 'sit', name: 'Дима', regularId: 'r-dima' } },
      ],
      true,
    )
    const g = toGame(s)
    expect(g.players.map((p) => [p.name, p.regularId])).toEqual([
      ['Аня', 'r-anya'],
      ['Петя', undefined],
      ['Дима', 'r-dima'],
    ])
    expect('regularId' in g.players[1]).toBe(false)
    expect(rows(g).filter(([name]) => name === 'Дима')).toEqual([
      ['Дима', 'buyin', 1000],
      ['Дима', 'cashout', 1000],
      ['Дима', 'buyin', 1000],
      ['Дима', 'cashout', 1000],
    ])
  })

  it('ведущий правил стек — фишки не сходятся: игра открыта, расхождение видно, переводов нет', () => {
    const s = newTable(['p0', 'p1'], {}, { p1: 1500 })
    const g = toGame(s)
    expect(rows(g)).toEqual([
      ['P0', 'buyin', 1000],
      ['P1', 'buyin', 1000],
      ['P0', 'cashout', 1000],
      ['P1', 'cashout', 1500],
    ])
    expect(g.closed).toBeUndefined()
    expect(balance(totals(g))).toEqual({ chipsIn: 2000, chipsOut: 2500, diff: -500, ok: false })
    expect(transfers(totals(g), g.rate)).toEqual([])
  })

  it('«Закончить» во время раздачи — раздача отменяется: стеки до неё, докупы в ней — игрока, фишки сходятся', () => {
    // p0 — кнопка, p1 — малый, p2 — большой. p1 сбрасывает, докупает 200 и уходит;
    // p2 в раздаче докупает 300 — в стек после раздачи, которой не будет
    const s = play(
      newTable(['p0', 'p1', 'p2']),
      [
        start('p0'),
        raise('p0', 30),
        fold('p1'),
        rebuy('p1', 200),
        approve('p0', 'p1'),
        remove('p0', 'p1', 7),
        rebuy('p2', 300),
        approve('p0', 'p2'),
      ],
      true,
    )
    expect(s.hand?.stage).toBe('preflop')
    const g = toGame(s)
    expect(rows(g)).toEqual([
      ['P0', 'buyin', 1000],
      ['P1', 'buyin', 1000],
      ['P2', 'buyin', 1000],
      ['P1', 'rebuy', 200],
      ['P1', 'cashout', 1200], // 995 после малого блайнда + 200 докупа + 5 блайнда назад
      ['P2', 'rebuy', 300],
      ['P0', 'cashout', 1000],
      ['P2', 'cashout', 1300],
    ])
    expect(balance(totals(g)).ok).toBe(true)
    expect(g.closed).toBe(true)
  })

  it('проигравший всё — без «Выхода», игра сходится', () => {
    const s = play(newTable(['p0', 'p1']), [start('p0'), allin('p0'), call('p1'), award('p0', [['p0']])], false)
    const g = toGame(s)
    expect(rows(g)).toEqual([
      ['P0', 'buyin', 1000],
      ['P1', 'buyin', 1000],
      ['P0', 'cashout', 2000],
    ])
    expect(g.closed).toBe(true)
    const [p0, p1] = g.players.map((p) => p.id)
    expect(transfers(totals(g), g.rate)).toEqual([{ from: p1, to: p0, chips: 1000, kopecks: 50000 }])
  })

  it('уход, записанный до #60, — без имени: участник «Ушёл со стола»', () => {
    const s = play(newTable(['p0', 'p1']), [remove('p0', 'p1')], false)
    const leave = s.chipLog.at(-1)
    if (leave?.kind !== 'leave') throw new Error('нет ухода')
    delete leave.name
    delete leave.regularId
    const g = toGame(s)
    expect(g.players.map((p) => p.name)).toEqual(['P0', LEFT_NAME])
    expect(g.players[1].regularId).toBeUndefined()
  })

  it('стол не меняется', () => {
    const s = play(newTable(['p0', 'p1']), [start('p0')], false)
    const copy = structuredClone(s)
    toGame(s)
    expect(s).toEqual(copy)
  })
})

describe('таблица «Комната закрыта» (#470): все, кто играл', () => {
  const show = (s: TableState) => finalStacks(s).map((r) => [r.name, r.chips, r.diff, r.left])
  const sum = (s: TableState) => finalStacks(s).reduce((all, r) => all + r.diff, 0)
  const sit = (from: string, name: string, regularId?: string): Step => ({ from, msg: { type: 'sit', name, regularId } })
  // Кнопка p0; p1 сбрасывает малый блайнд: P0 0, P1 −5, P2 +5
  const oneHand = [start('p0'), fold('p0'), fold('p1'), award('p0', [['p2']])]

  it('убранный — ниже оставшихся, «ушёл раньше»; сумма разниц — ноль', () => {
    const s = play(newTable(['p0', 'p1', 'p2']), [...oneHand, remove('p0', 'p1')], false)
    expect(show(s)).toEqual([
      ['P0', 1000, 0, false],
      ['P2', 1005, 5, false],
      ['P1', 995, -5, true],
    ])
    expect(sum(s)).toBe(0)
  })

  it('вернувшийся под тем же номером — одной строкой: стек нынешний, разница — за весь вечер', () => {
    const s = play(newTable(['p0', 'p1', 'p2']), [...oneHand, remove('p0', 'p1'), sit('p1', 'P1')], false)
    expect(show(s)).toEqual([
      ['P0', 1000, 0, false],
      ['P1', 1000, -5, false],
      ['P2', 1005, 5, false],
    ])
    expect(sum(s)).toBe(0)
    // Ушёл снова — по-прежнему одна строка, внизу
    const again = play(s, [remove('p0', 'p1')], false)
    expect(show(again).map(([name, , diff, left]) => [name, diff, left])).toEqual([
      ['P0', 0, false],
      ['P2', 5, false],
      ['P1', -5, true],
    ])
  })

  it('раздача не доиграна: ушедшему из неё — поставленное назад, одобренный докуп — в стеке; сумма — ноль', () => {
    const s = play(
      newTable(['p0', 'p1', 'p2']),
      [start('p0'), raise('p0', 30), fold('p1'), remove('p0', 'p1'), rebuy('p2', 300), approve('p0', 'p2')],
      false,
    )
    expect(s.hand).not.toBeNull()
    expect(show(s)).toEqual([
      ['P0', 1000, 0, false],
      ['P2', 1300, 0, false],
      ['P1', 1000, 0, true],
    ])
  })

  it('люди и разницы — те же, что в записанной игре, и у гостя, которому стол пришёл с сервера', () => {
    const s = play(newTable(['p0', 'p1', 'p2']), [...oneHand, remove('p0', 'p1')], false)
    const g = toGame(s)
    const names = new Map(g.players.map((p) => [p.id, p.name]))
    const inGame = totals(g).map((t) => [names.get(t.playerId), t.chips]).sort()
    expect(finalStacks(viewFor(s, 'p2')).map((r) => [r.name, r.diff]).sort()).toEqual(inGame)
  })
})

describe('итог турнира с аддоном (#358) → игра', () => {
  const MIN = 60_000
  const at = (step: Step, now: number): Step => ({ ...step, now })
  const pause = (paused: boolean, now: number): Step => at({ from: 'h', msg: { type: 'pause', paused } }, now)
  const addon = (from: string, now: number): Step => ({ from, msg: { type: 'tournamentAddon' }, now })

  // Трое, бай-ин 500 ₽, стек 1000, аддон — 300 ₽ за 1000 фишек. Раздача 1: все сбросили до большого блайнда b;
  // перерыв — аддон берут h и a; раздача 2: все олл-ин, h накрывает всех и берёт всё — турнир окончен
  function played(): TableState {
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, addon: { price: 300, chips: 1000 } }
    let s = newTable(['h', 'a', 'b'], { sb: 10, bb: 20, startingStack: 1000, format: 'tournament', tournament })
    s = play(s, [start('h'), fold('h'), fold('a'), award('h', [['b']], MIN)], false)
    s = play(s, [pause(true, 2 * MIN), addon('h', 3 * MIN), addon('a', 4 * MIN), pause(false, 5 * MIN), at(start('h'), 5 * MIN)], false)
    while (s.hand && s.hand.stage !== 'showdown') s = play(s, [allin(s.hand.seats[s.hand.toAct].id)], false)
    const hand = s.hand!
    return play(s, [award('h', hand.pots.map((p) => (p.eligible.includes('h') ? ['h'] : [p.eligible[0]])), 6 * MIN)], false)
  }

  it('аддон — «Докуп» на его цену в минуту аддона; итог = приз − всё заплаченное; игра сходится', () => {
    const s = played()
    expect(s.tournament?.endedAt).toBe(6 * MIN)
    // Фонд: 3 входа по 500 ₽ и 2 аддона по 300 ₽ — всё первому
    const results = tournamentResults(s)
    expect(results.map((r) => [r.name, r.prize, r.net, r.addon])).toEqual([
      ['H', 2100, 1300, true],
      ['A', 0, -800, true],
      ['B', 0, -500, false],
    ])
    expect(results.reduce((sum, r) => sum + r.net, 0)).toBe(0)
    let n = 0
    const g = gameFromTournament(s, { name: 'Турнир', date: '2026-12-17', now: NOW }, () => `id${n++}`)
    expect(g.closed).toBe(true)
    expect(balance(totals(g)).ok).toBe(true)
    expect(rows(g)).toEqual([
      ['H', 'buyin', 500],
      ['A', 'buyin', 500],
      ['B', 'buyin', 500],
      ['H', 'rebuy', 300],
      ['A', 'rebuy', 300],
      ['H', 'cashout', 2100],
    ])
    expect(g.entries.filter((e) => e.kind === 'rebuy').map((e) => e.at)).toEqual([
      new Date(3 * MIN).toISOString(),
      new Date(4 * MIN).toISOString(),
    ])
  })
})

describe('итог турнира со сделкой (#359) → игра', () => {
  const MIN = 60_000
  const step = (from: string, msg: ClientBody, now: number): Step => ({ from, msg, now })

  // Четверо, бай-ин 250 ₽ (фонд 1000), призы 40/30/20/10; c со 100 фишками выбывает в раздаче 1, затем сделка
  // b, h и a: каждому по 300 ₽ (сумма мест 1…3), c — приз 4-го места
  function played(): TableState {
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 250, prizes: [40, 30, 20, 10] }
    const base = structuredClone(newTable(['h', 'a', 'b', 'c'], { sb: 10, bb: 20, startingStack: 1000, format: 'tournament', tournament }))
    base.players.find((p) => p.id === 'c')!.chips = 100
    const s = play(base, [start('h'), allin('c'), fold('h'), fold('a'), call('b')], false)
    return play(
      s,
      [
        award('h', s.hand!.pots.map(() => ['b']), MIN),
        step('a', { type: 'dealPropose' }, 2 * MIN),
        step('b', { type: 'dealVote', yes: true }, 2 * MIN),
        step('h', { type: 'dealVote', yes: true }, 2 * MIN),
      ],
      false,
    )
  }

  it('участникам — доли, выбывшему — приз места; итог и игра сходятся в ноль', () => {
    const s = played()
    expect(s.tournament?.endedAt).toBe(2 * MIN)
    const results = tournamentResults(s)
    expect(results.map((r) => [r.place, r.name, r.prize, r.net, r.deal])).toEqual([
      [1, 'B', 300, 50, true],
      [2, 'H', 300, 50, true],
      [3, 'A', 300, 50, true],
      [4, 'C', 100, -150, false],
    ])
    expect(results.reduce((sum, r) => sum + r.net, 0)).toBe(0)
    const g = gameFromTournament(s, { name: 'Турнир', date: '2026-12-17', now: NOW }, ids())
    expect(g.closed).toBe(true)
    expect(balance(totals(g)).ok).toBe(true)
    expect(rows(g).filter(([, kind]) => kind === 'cashout')).toEqual([
      ['B', 'cashout', 300],
      ['H', 'cashout', 300],
      ['A', 'cashout', 300],
      ['C', 'cashout', 100],
    ])
    expect(placesOf(g)).toEqual({ B: 1, H: 2, A: 3, C: 4 })
    expect(placesOf(g)).toEqual(onScreen(s))
  })
})

describe('место в турнире (Р-168) → участнику игры', () => {
  const MIN = 60_000
  // Четверо по местам h, a, b, c; у a и b стеки меньше — выбывают в одной раздаче, ребай открыт
  function table(): TableState {
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10, rebuyLevels: 1 }
    const s = structuredClone(newTable(['h', 'a', 'b', 'c'], { sb: 10, bb: 20, startingStack: 1000, format: 'tournament', tournament }))
    s.players.find((p) => p.id === 'a')!.chips = 300
    s.players.find((p) => p.id === 'b')!.chips = 500
    return s
  }
  // Все, чей ход, — олл-ин, кроме названных; банки берёт winner, а где его нет — первый из банка
  function busted(s: TableState, winner: string, now: number, folds: string[] = []): TableState {
    s = play(s, [{ ...start('h'), now }], false)
    while (s.hand && s.hand.stage !== 'showdown') {
      const id = s.hand.seats[s.hand.toAct].id
      s = play(s, [{ ...(folds.includes(id) ? fold(id) : allin(id)), now }], false)
    }
    return play(s, [award('h', s.hand!.pots.map((p) => (p.eligible.includes(winner) ? [winner] : [p.eligible[0]])), now)], false)
  }
  const toTournament = (s: TableState) => gameFromTournament(s, { name: 'Турнир', date: '2026-12-30', now: NOW }, ids())

  it('ушёл посреди турнира, двое выбыли в одной раздаче, один сделал ребай и выбыл снова — места как на экране итогов', () => {
    let s = busted(table(), 'h', MIN, ['c'])
    expect(s.tournament?.out.map((x) => x.playerId)).toEqual(['a', 'b'])
    s = play(s, [{ from: 'a', msg: { type: 'tournamentRebuy' }, now: 2 * MIN }, remove('h', 'c', 3 * MIN)], false)
    s = busted(s, 'h', 4 * MIN)
    s = play(s, [{ from: 'h', msg: { type: 'endTournament' }, now: 5 * MIN }], false)
    expect(s.tournament?.endedAt).toBe(5 * MIN)
    const g = toTournament(s)
    expect(placesOf(g)).toEqual({ H: 1, A: 2, C: 3, B: 4 })
    expect(placesOf(g)).toEqual(onScreen(s))
  })

  it('кэш-игра — без мест', () => {
    expect(toGame(newTable(['p0', 'p1'])).players.some((p) => 'place' in p)).toBe(false)
  })
})
