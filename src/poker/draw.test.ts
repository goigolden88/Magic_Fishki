// Обмен своей игры (дро, #392, Р-143): по очереди от первого после кнопки, срок каждому, от 0 до пяти карт, ответ
// применяется сразу; при ва-банке обмены проходят все; кончилась колода — замешиваются ушедшие раньше; число сменённых
// видно всем, карты — только хозяину
import { describe, expect, it } from 'vitest'
import type { Card } from './cards'
import { DRAW_MS, DRAW_NOT_TURN, DRAW_OTHER, PICK_WAIT } from './cardPick'
import { deckFor, noBoardGame, shuffle, SHORT_DECK_GAME } from './game'
import { finishedHand, handFor, type HistoryHand } from './history'
import { ownGameDef, ownGameError, ownGamesError, parseOwnGames, seatsFor, type OwnGame } from './ownGame'
import { PROTOCOL_VERSION, type ClientBody } from './protocol'
import { bankOf, handle, nextDeadline, onTime, viewFor, type Settings, type TableState } from './table'
import { allin, call, check, fold, MODES, newTable, play, raise, stackedDeck, start, type Step } from './testing'
import type { RandomBytes } from './tokens'
import { DEFAULT_TOURNAMENT } from './tournament'

const ONE: OwnGame = {
  id: 'own-d',
  name: 'Дро',
  hole: 5,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [0],
  limit: 'nolimit',
  draw: 1,
}
const TWO: OwnGame = { ...ONE, board: [0, 0], draw: 2 }
const THREE: OwnGame = { ...ONE, board: [0, 0, 0], draw: 3 }

const ids = ['p0', 'p1', 'p2']
const phones = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [game], game: game.id, maxSeats: 6, ...extra })
const FULL = deckFor(ownGameDef(ONE))
// Ответ обмена: который обмен (с 1) и свежая колода — как от сервера
const swap = (from: string, cards: number[], draw = 1, now = 0, deck: Card[] = FULL): Step => ({ from, msg: { type: 'pickCards', cards, draw }, now, deck })
const send = (s: TableState, from: string, body: ClientBody, now = 0, deck?: Card[]) => handle(s, from, { ...body, v: PROTOCOL_VERSION }, now, deck)
const refused = (error: string) => ({ ok: false, error })

// Руки — с первого после кнопки (p1, p2, p0); дальше в колоде — что придёт
const HANDS: Card[][] = [
  ['As', 'Ad', '2c', '7d', '9h'],
  ['Kh', 'Kd', '3c', '8d', 'Th'],
  ['Qh', 'Qd', '4c', '6d', 'Jh'],
]
const NEXT: Card[] = ['5s', '5h', '5d', '8s', '8c', '9s']
const go: Step = start('p0', stackedDeck(HANDS, NEXT))
const PRE = [call('p0'), call('p1'), check('p2')]
const CHECKS = [check('p1'), check('p2'), check('p0')]
const ALLIN = [allin('p0'), call('p1'), call('p2')]
const table = (game: OwnGame, extra: Partial<Settings> = {}, stacks: Record<string, number> = {}) => newTable(ids, phones(game, extra), stacks)

// Круг торгов без повышений: чек, а есть что уравнять — колл
function passRound(s: TableState, rt: boolean): TableState {
  const stage = s.hand?.stage
  while (s.hand && s.hand.stage === stage && s.hand.toAct !== -1) {
    const seat = s.hand.seats[s.hand.toAct]
    s = play(s, [s.hand.currentBet > seat.bet ? call(seat.id) : check(seat.id)], rt)
  }
  return s
}

describe('описание с обменом', () => {
  const bad = (change: Record<string, unknown>) => ownGameError({ ...ONE, ...change })

  it('1–3 обмена, торгов на один больше; лоуболл и любой лимит — можно', () => {
    for (const g of [ONE, TWO, THREE]) expect(ownGameError(g)).toBeNull()
    for (const limit of ['nolimit', 'pot', 'fixed']) for (const lowball of ['2-7', 'A-5']) expect(bad({ limit, lowball })).toBeNull()
    expect(bad({ up: 0, preBoard: 0, hiLo: false })).toBeNull()
    expect(parseOwnGames([THREE])).toEqual([THREE])
  })

  it('каждый отказ — своей строкой', () => {
    const cases: [Record<string, unknown>, string][] = [
      ...[0, 4, 1.5, '1', null].map((draw): [Record<string, unknown>, string] => [{ draw }, 'обменов — от 1 до 3 (без обмена — когда не задано)']),
      [{ hole: 6 }, 'обмен — только с 5 картами на руках, а не 6'],
      [{ hole: 4 }, 'обмен — только с 5 картами на руках, а не 4'],
      [{ up: 1 }, 'обмен — только когда все карты закрытые, без открытых'],
      [{ deck: 36 }, 'обмен — только с колодой 52'],
      [{ fromHand: 2 }, 'обмен — рука из любых своих карт, «ровно N из руки» не бывает'],
      [{ hiLo: true }, 'обмен — не вместе с хай/лоу'],
      [{ preBoard: 1 }, 'обмен — не вместе с картой стола с руками'],
      [{ boards: 2 }, 'обмен — не вместе с несколькими бордами'],
      [{ discard: { after: 1, count: 1 } }, 'обмен — не вместе со сбросом'],
      [{ reveal: { after: 1, count: 1 } }, 'обмен — не вместе с «открыть свои»'],
      [{ flipAny: true }, 'обмен — не вместе с «открыть по желанию»'],
      [{ board: [3] }, 'обмен — только без общих карт'],
      [{ board: [0, 0] }, 'обменов 1 — кругов торгов должно быть 2, а их 3'],
      [{ draw: 3 }, 'обменов 3 — кругов торгов должно быть 4, а их 2'],
    ]
    for (const [change, error] of cases) expect(bad(change)).toBe(`„Дро“: ${error}`)
  })

  it('шаг обмена — первым в каждом круге, кроме первого; общих карт нет', () => {
    const def = ownGameDef(TWO)
    expect(def.rounds).toEqual([
      { street: 'preflop', deal: [{ kind: 'hole', down: 5, up: 0 }] },
      { street: 'flop', deal: [{ kind: 'draw', count: 5 }, { kind: 'board', count: 0 }] },
      { street: 'turn', deal: [{ kind: 'draw', count: 5 }, { kind: 'board', count: 0 }] },
    ])
    expect(noBoardGame(def)).toBe(true)
  })

  it('мест — не больше 6, и отказ не о нехватке карт', () => {
    expect(seatsFor(ONE)).toBe(6)
    expect(ownGamesError([ONE], 6)).toBeNull()
    expect(ownGamesError([ONE], 7)).toBe('„Дро“: за столом не больше 6')
  })
})

describe.each(MODES)('обмен по очереди — %s', (_, rt) => {
  it('ответ применяется сразу: новые карты на тех же местах, черёд — у следующего со своим полным сроком', () => {
    const s = play(table(ONE), [go, ...PRE], rt)
    expect(s.cardPick).toEqual({ hand: 1, kind: 'draw', count: 5, deadline: DRAW_MS, players: ['p1', 'p2', 'p0'], answers: {}, draw: 1, turn: 'p1' })
    expect(s.hand).toMatchObject({ stage: 'preflop', toAct: -1 })
    expect(nextDeadline(s)).toBe(DRAW_MS)
    const moves = s.hand!.log.length

    const one = play(s, [swap('p1', [4, 2, 3], 1, 5000)], rt)
    expect(one.hand!.cards!.hole.p1).toEqual(['As', 'Ad', '5s', '5h', '5d'])
    expect(one.hand!.cards!.discards).toEqual([{ street: 'preflop', playerId: 'p1', count: 3, cards: ['2c', '7d', '9h'], drawn: ['5s', '5h', '5d'] }])
    expect(one.cardPick).toMatchObject({ turn: 'p2', deadline: 5000 + DRAW_MS })
    // Хозяин видит новые, соседи — рубашки, число и чей черёд
    expect(viewFor(one, 'p1').hand!.cards!.hole.p1).toEqual(['As', 'Ad', '5s', '5h', '5d'])
    const seen = viewFor(one, 'p0')
    expect(seen.hand!.cards!.hole.p1).toEqual([null, null, null, null, null])
    expect(seen.hand!.cards!.discards).toEqual([{ street: 'preflop', playerId: 'p1', count: 3 }])
    expect(seen.cardPick).toMatchObject({ turn: 'p2', draw: 1, answers: {} })

    const done = play(one, [swap('p2', [2], 1, 6000), swap('p0', [], 1, 7000)], rt)
    expect(done.cardPick ?? null).toBeNull()
    expect(done.hand).toMatchObject({ stage: 'flop', toAct: 1 })
    expect(done.hand!.cards!.discards!.map((d) => d.count)).toEqual([3, 1, 0])
    expect(done.hand!.cards!.discards![2]).toEqual({ street: 'preflop', playerId: 'p0', count: 0, cards: [], drawn: [] })
    expect(done.hand!.log).toHaveLength(moves)
    const end = play(done, CHECKS, rt)
    expect(end.lastHand!.payouts).toEqual({ p1: 30 })
    expect(end.lastHand!.record!.shown.p2).toEqual(['Kh', 'Kd', '8s', '8d', 'Th'])
    expect(end.lastHand!.record!.discards!.map((d) => d.count)).toEqual([3, 1, 0])
  })

  it.each([
    [2, ['p1', 'p0']],
    [3, ['p1', 'p2', 'p0']],
    [6, ['p1', 'p2', 'p3', 'p4', 'p5', 'p0']],
  ])('порядок на %i: с первого после кнопки, кнопка — последней', (n, order) => {
    const all = Array.from({ length: n }, (_, i) => `p${i}`)
    let s = passRound(play(newTable(all, phones(ONE)), [start('p0', FULL)], rt), rt)
    for (const id of order) {
      expect(s.cardPick?.turn).toBe(id)
      s = play(s, [swap(id, [])], rt)
    }
    expect(s.hand?.stage).toBe('flop')
    expect(s.hand!.cards!.discards!.map((d) => d.playerId)).toEqual(order)
  })

  it('отказы: не свой черёд, дважды, прошлый обмен, после срока, чужой номер карты, без колоды; стол не меняется', () => {
    const s = play(table(TWO), [go, ...PRE, swap('p1', [2])], rt)
    const pick = (cards: number[], draw?: number): ClientBody => ({ type: 'pickCards', cards, draw })
    expect(send(s, 'p0', pick([0], 1), 0, FULL)).toEqual(refused(DRAW_NOT_TURN))
    expect(send(s, 'p1', pick([2], 1), 0, FULL)).toEqual(refused('Вы уже ответили'))
    expect(send(s, 'p2', pick([0], 2), 0, FULL)).toEqual(refused(DRAW_OTHER))
    expect(send(s, 'p2', pick([0]), 0, FULL)).toEqual(refused(DRAW_OTHER))
    expect(send(s, 'p2', pick([0], 1), DRAW_MS, FULL)).toEqual(refused('Время выбора вышло'))
    for (const cards of [[5], [-1], [0, 0]]) expect(send(s, 'p2', pick(cards, 1), 0, FULL)).toEqual(refused('Выбрать можно только свои закрытые карты'))
    for (const deck of [undefined, FULL.slice(1), deckFor(SHORT_DECK_GAME)]) {
      expect(send(s, 'p2', pick([0], 1), 0, deck)).toEqual(refused('Нет колоды — карты не сменить'))
    }
    expect(send(s, 'p2', { type: 'act', action: { type: 'check' } })).toEqual(refused(PICK_WAIT))
    expect(send(s, 'p0', { type: 'skip' })).toEqual(refused(PICK_WAIT))
    // «Не менять» колоды не требует; торги пошли — менять нечего
    const none = send(s, 'p2', pick([], 1))
    expect(none.ok && none.state.cardPick?.turn).toBe('p0')
    const flop = play(s, [swap('p2', []), swap('p0', [])], rt)
    expect(send(flop, 'p1', pick([2], 1), 0, FULL)).toEqual(refused('Выбора карт сейчас нет'))
    // Второй обмен: ответ на первый не принимается
    const second = play(flop, CHECKS, rt)
    expect(second.cardPick).toMatchObject({ draw: 2, turn: 'p1' })
    expect(send(second, 'p1', pick([2], 1), 0, FULL)).toEqual(refused(DRAW_OTHER))
  })

  it('все пять карт — новая рука целиком', () => {
    const s = play(table(ONE), [go, ...PRE, swap('p1', [0, 1, 2, 3, 4])], rt)
    expect(s.hand!.cards!.hole.p1).toEqual(NEXT.slice(0, 5))
  })

  it('срок вышел — «не меняет», следующему — полный; срок — как на ход, запас не тратится, «Перерыв» не останавливает', () => {
    const start = play(table(ONE, { turnSeconds: 20, timeBank: 30 }), [go, ...PRE], rt)
    expect(start.turn).toBeNull()
    expect(start.cardPick?.deadline).toBe(20_000)
    const s = play(start, [{ from: 'p0', msg: { type: 'pause', paused: true } }], rt)
    expect(onTime(s, 19_999)).toBeNull()
    const next = onTime(s, 20_500)!
    expect(next.cardPick).toMatchObject({ turn: 'p2', deadline: 40_500, answers: { p1: [] } })
    expect(next.hand!.cards!.hole.p1).toEqual(HANDS[0])
    expect(next.hand!.cards!.discards).toEqual([{ street: 'preflop', playerId: 'p1', count: 0, cards: [], drawn: [] }])
    expect(onTime(next, 20_500)).toBeNull()
    expect(bankOf(next, 'p1')).toBe(30_000)
    const flop = play(next, [{ from: 'p0', msg: { type: 'pause', paused: false }, now: 21_000 }, swap('p2', [], 1, 22_000), swap('p0', [], 1, 23_000)], rt)
    // Первый ход нового круга — с полным сроком
    expect(flop.turn).toMatchObject({ deadline: 43_000 })
  })

  it('вне сети ждут тот же срок: вернулся — меняет сам, нет — «не меняет»', () => {
    const s = play(table(ONE), [go, ...PRE, { from: 'p2', online: false }, swap('p1', [], 1, 1000)], rt)
    expect(s.cardPick).toMatchObject({ turn: 'p2', deadline: 1000 + DRAW_MS })
    expect(onTime(s, DRAW_MS)).toBeNull()
    expect(onTime(s, 1000 + DRAW_MS)!.cardPick?.turn).toBe('p0')
    const back = play(s, [{ from: 'p2', online: true }, swap('p2', [2], 1, 1000 + DRAW_MS - 1)], rt)
    expect(back.hand!.cards!.hole.p2).toEqual(['Kh', 'Kd', '5s', '8d', 'Th'])
  })

  it('турнир: отошедший не меняет сразу — и когда отошёл в свой черёд', () => {
    const settings = { format: 'tournament', tournament: DEFAULT_TOURNAMENT } as const
    const away = (from: string): Step => ({ from, msg: { type: 'sitOut', sittingOut: true } })
    const s = play(table(ONE, settings), [go, ...PRE, away('p2'), swap('p1', [])], rt)
    expect(s.cardPick?.turn).toBe('p0')
    expect(s.hand!.cards!.discards!.map((d) => [d.playerId, d.count])).toEqual([['p1', 0], ['p2', 0]])
    expect(play(s, [away('p0')], rt).hand?.stage).toBe('flop')
  })

  it('спасовавший не меняет; остался один — раздача кончается без обмена', () => {
    const s = play(table(ONE), [go, fold('p0'), call('p1'), check('p2')], rt)
    expect(s.cardPick?.players).toEqual(['p1', 'p2'])
    expect(send(s, 'p0', { type: 'pickCards', cards: [], draw: 1 })).toEqual(refused('Карты выбирают те, кто в раздаче'))
    const end = play(table(ONE), [go, fold('p0'), fold('p1')], rt)
    expect(end.hand).toBeNull()
    expect(end.cardPick ?? null).toBeNull()
    expect(end.lastHand!.record!.discards).toBeUndefined()
  })

  it('три обмена подряд, между ними — торги; у каждого обмена свой круг и номер', () => {
    let s = play(table(THREE), [go, ...PRE], rt)
    for (const [k, street] of (['preflop', 'flop', 'turn'] as const).entries()) {
      expect(s.cardPick).toMatchObject({ draw: k + 1, turn: 'p1', answers: {} })
      expect(s.hand?.stage).toBe(street)
      s = play(s, [swap('p1', [4], k + 1), swap('p2', [], k + 1), swap('p0', [], k + 1)], rt)
      expect(s.hand!.cards!.discards!.at(-1)?.street).toBe(street)
      if (k < 2) s = play(s, CHECKS, rt)
    }
    expect(s.hand?.stage).toBe('river')
    expect(s.hand!.cards!.hole.p1).toEqual(['As', 'Ad', '2c', '7d', '5d'])
    expect(play(s, CHECKS, rt).lastHand!.record!.discards).toHaveLength(9)
  })

  it('бомб-пот: взносы, обмен, торги; и когда взнос — ва-банк', () => {
    const extra = { bombPot: { bb: 2, every: 1, boards: 2 } }
    const s = play(table(ONE, extra), [go], rt)
    expect(s.hand).toMatchObject({ bomb: 20, stage: 'preflop', toAct: -1 })
    expect(s.hand!.cards!.boards).toBeUndefined()
    const swaps = [swap('p1', [2, 3, 4]), swap('p2', []), swap('p0', [])]
    expect(s.cardPick?.turn).toBe('p1')
    expect(play(s, swaps, rt).hand).toMatchObject({ stage: 'flop', toAct: 1 })
    const all = play(table(ONE, extra, { p0: 20, p1: 20, p2: 20 }), [go, ...swaps], rt)
    expect(all.lastHand!.payouts).toEqual({ p1: 60 })
  })

  it('лоуболл 2-7: банк берёт младшая рука после обмена', () => {
    const deck = stackedDeck([['2c', '3d', '4h', '7s', 'Kc'], ['Ah', 'Ad', '8s', '9c', 'Td']], ['5c'])
    const s = play(newTable(['p0', 'p1'], phones({ ...ONE, lowball: '2-7' })), [start('p0', deck), allin('p0'), call('p1'), swap('p1', [4]), swap('p0', [])], rt)
    expect(s.lastHand!.record!.hands.p1).toBe('Лоу 7-5-4-3-2')
    expect(s.lastHand!.payouts).toEqual({ p1: 2000 })
  })
})

describe.each(MODES)('обмен при ва-банке — %s', (_, rt) => {
  it('до первого обмена: проходят все три, по очереди, без торгов; вскрытие — после последнего', () => {
    let s = play(table(THREE), [go, ...ALLIN], rt)
    const moves = s.hand!.log.length
    for (const draw of [1, 2, 3]) {
      for (const id of ['p1', 'p2', 'p0']) {
        expect(s.hand?.stage).toBe('showdown')
        expect(s.lastHand).toBeNull()
        expect(s.cardPick).toMatchObject({ draw, turn: id, deadline: DRAW_MS })
        expect(send(s, id, { type: 'act', action: { type: 'check' } })).toEqual(refused(PICK_WAIT))
        s = play(s, [swap(id, id === 'p1' ? [draw + 1] : [], draw)], rt)
      }
    }
    expect(s.hand).toBeNull()
    expect(s.cardPick ?? null).toBeNull()
    const record = s.lastHand!.record!
    expect(record.log).toHaveLength(moves)
    expect(record.shown.p1).toEqual(['As', 'Ad', '5s', '5h', '5d'])
    expect(record.discards!.map((d) => d.street)).toEqual(['preflop', 'flop', 'turn'].flatMap((x) => [x, x, x]))
    // Последние карты — у хозяина в записи, у соседа — только число
    expect(viewFor(s, 'p1').lastHand!.record!.discards![6]).toEqual({ street: 'turn', playerId: 'p1', count: 1, cards: ['9h'], drawn: ['5d'] })
    expect(viewFor(s, 'p0').lastHand!.record!.discards![6]).toEqual({ street: 'turn', playerId: 'p1', count: 1 })
    expect(s.lastHand!.payouts).toEqual({ p1: 3000 })
  })

  it('на втором круге торгов — остаются обмены после него', () => {
    const none = (draw: number) => ['p1', 'p2', 'p0'].map((id) => swap(id, [], draw))
    const s = play(table(TWO), [go, ...PRE, ...none(1), allin('p1'), call('p2'), call('p0')], rt)
    expect(s.cardPick).toMatchObject({ draw: 2, turn: 'p1' })
    expect(play(s, none(2), rt).lastHand!.payouts).toEqual({ p1: 3000 })
  })

  it('трое с побочным банком: меняет и тот, у кого остались фишки', () => {
    const s = play(table(ONE, {}, { p1: 300, p2: 600 }), [go, raise('p0', 700), call('p1'), call('p2')], rt)
    expect(s.cardPick?.players).toEqual(['p1', 'p2', 'p0'])
    const end = play(s, [swap('p1', [2, 3, 4]), swap('p2', [2]), swap('p0', [])], rt)
    expect(end.lastHand!.payouts).toEqual({ p1: 900, p2: 600 })
    expect(end.players.map((p) => p.chips)).toEqual([400, 900, 600])
  })

  it('остальные отошли: второе касание «Сменить» следующим обменом не становится', () => {
    const settings = { format: 'tournament', tournament: DEFAULT_TOURNAMENT } as const
    const away = ['p2', 'p0'].map((from): Step => ({ from, msg: { type: 'sitOut', sittingOut: true } }))
    const s = play(table(THREE, settings), [go, ...ALLIN, ...away, swap('p1', [2])], rt)
    expect(s.cardPick).toMatchObject({ draw: 2, turn: 'p1', answers: {} })
    expect(send(s, 'p1', { type: 'pickCards', cards: [2], draw: 1 }, 0, FULL)).toEqual(refused(DRAW_OTHER))
  })

  it('никто не ответил — будильник доводит до вскрытия без колоды', () => {
    let s: TableState | null = play(table(ONE), [go, ...ALLIN], rt)
    for (const k of [1, 2, 3]) s = onTime(s as TableState, k * DRAW_MS)
    expect(s?.hand).toBeNull()
    expect(s?.lastHand?.payouts).toEqual({ p1: 3000 })
  })
})

describe('колода кончилась', () => {
  // Своя случайность — одна и та же каждый прогон
  const seeded = (seed: number): RandomBytes => {
    let x = seed
    return (b) => {
      for (let i = 0; i < b.length; i++) {
        x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff
        b[i] = x >> 16
      }
      return b
    }
  }

  it('шестеро, три обмена, каждый меняет все пять: карт хватает, повторов среди рук и остатка нет, своё же не приходит', () => {
    const six = Array.from({ length: 6 }, (_, i) => `p${i}`)
    for (const seed of [1, 2, 3, 4, 5]) {
      const random = seeded(seed)
      let s = passRound(play(newTable(six, phones(THREE)), [start('p0', shuffle(FULL, random))], false), false)
      for (const draw of [1, 2, 3]) {
        for (let k = 0; k < 6; k++) {
          const id = s.cardPick!.turn as string
          const gone = s.hand!.cards!.hole[id]
          s = play(s, [swap(id, [0, 1, 2, 3, 4], draw, 0, shuffle(FULL, random))], false)
          const cards = s.hand!.cards!
          const inPlay = [...Object.values(cards.hole).flat(), ...cards.deck]
          expect(Object.values(cards.hole).map((h) => h.length)).toEqual([5, 5, 5, 5, 5, 5])
          expect(inPlay.every((c) => FULL.includes(c as Card))).toBe(true)
          expect(new Set(inPlay).size).toBe(inPlay.length)
          expect(cards.hole[id].filter((c) => gone.includes(c))).toEqual([])
        }
        s = passRound(s, false)
      }
      expect(s.hand).toBeNull()
      expect(s.lastHand!.record!.discards!.every((d) => d.count === 5)).toBe(true)
    }
  })

  it('сначала — остаток, затем ушедшие раньше в порядке свежей колоды; без спасовавших и без своего сброса', () => {
    const s = play(table(ONE), [go, fold('p0'), call('p1'), check('p2'), swap('p1', [2, 3, 4])], false)
    // Осталось две карты; из ушедших раньше — только три карты p1: остальное считаем розданным соседу по столу
    const cards = s.hand!.cards!
    const rest = cards.deck.slice(0, 2)
    cards.hole.p0 = [...cards.hole.p0, ...cards.deck.slice(2)]
    cards.deck = rest
    const fresh = [...FULL].reverse()
    const next = play(s, [swap('p2', [0, 1, 2, 3], 1, 0, fresh)], false)
    const mixed = fresh.filter((c) => ['2c', '7d', '9h'].includes(c))
    expect(next.hand!.cards!.hole.p2).toEqual([...rest, mixed[0], mixed[1], 'Th'])
    expect(next.hand!.cards!.deck).toEqual([mixed[2]])
  })
})

// Утечка: в JSON телефона нет ни одной чужой сброшенной и пришедшей карты, свои — есть; как и порядка колоды
describe('чужие сменённые карты не уходят никому', () => {
  const VIEWERS = ['p0', 'p1', 'p2', 'watcher', null]
  const GONE: Record<string, Card[]> = { p1: ['2c', '7d', '9h', '5s'], p2: ['3c'], p0: ['Jh'] }
  const DRAWN: Record<string, Card[]> = { p1: ['5s', '5h', '5d', '8c'], p2: ['8s'], p0: ['9s'] }
  const none = (secrets: Record<string, Card[]>[], view: (id: string | null) => unknown) => {
    for (const me of VIEWERS) {
      const json = JSON.stringify(view(me))
      for (const [id, cards] of secrets.flatMap((x) => Object.entries(x))) {
        for (const card of cards) expect([me, card, json.includes(`"${card}"`)]).toEqual([me, card, id === me])
      }
    }
  }
  // publicHud — вид стола отдаётся как есть, если скрывать нечего
  const played = (game: OwnGame, betting: Step[]) => {
    const first = [swap('p1', [2, 3, 4]), swap('p2', [2]), swap('p0', [])]
    const second = [swap('p1', [2], 2), swap('p2', [], 2), swap('p0', [4], 2)]
    return play(table(game, { publicHud: true }), [go, ...PRE, ...first, ...CHECKS, ...second, ...betting], false)
  }

  it('в идущей раздаче и по ходу обмена', () => {
    none([GONE, DRAWN], (me) => viewFor(played(TWO, []), me))
    const middle = play(table(TWO), [go, ...PRE, swap('p1', [2, 3, 4])], false)
    none([{ p1: ['2c', '7d', '9h', '5s', '5h', '5d'] }], (me) => viewFor(middle, me))
    for (const me of VIEWERS) {
      expect(viewFor(middle, me).hand!.cards!.deck).toEqual([])
      expect(viewFor(middle, me).cardPick!.turn).toBe('p2')
      expect(viewFor(middle, me).hand!.cards!.discards!.map((d) => d.count)).toEqual([3])
    }
  })

  it('после вскрытия, где показали все: сброшенных нет, какие пришли — не сказано; прошлая раздача и история', () => {
    const before = played(TWO, CHECKS.slice(0, 2))
    const after = play(before, CHECKS.slice(2), false)
    const hand = finishedHand(before, after) as HistoryHand
    expect(after.lastHand!.record!.hidden).toEqual({})
    for (const view of [(me: string | null) => viewFor(after, me), (me: string | null) => handFor(hand, me)]) none([GONE], view)
    for (const me of VIEWERS) {
      for (const record of [viewFor(after, me).lastHand!.record!, handFor(hand, me).record!]) {
        expect(record.discards!.map((d) => d.count)).toEqual([3, 1, 0, 1, 0, 1])
        expect(record.discards!.filter((d) => 'cards' in d || 'drawn' in d).every((d) => d.playerId === me)).toBe(true)
      }
    }
  })

  it('взял без вскрытия: ни сброшенных, ни пришедших', () => {
    const before = played(TWO, [raise('p1', 50), fold('p2')])
    const after = play(before, [fold('p0')], false)
    none([GONE, DRAWN], (me) => viewFor(after, me))
    none([GONE, DRAWN], (me) => handFor(finishedHand(before, after) as HistoryHand, me))
  })
})
