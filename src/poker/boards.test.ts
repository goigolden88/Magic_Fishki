// Борды 1–5 (#336, Р-125): каждый круг стола кладёт свои карты на каждый борд, каждый банк (и побочный) делится
// между бордами поровну, у каждого борда — свой победитель и свой лоу
import { describe, expect, it } from 'vitest'
import { allInOdds } from '../calc/allInOdds'
import type { Card } from './cards'
import { deckFor } from './game'
import { ownGameDef, type OwnGame } from './ownGame'
import { PROTOCOL_VERSION } from './protocol'
import { createTable, handle, viewFor, type Settings, type TableState } from './table'
import { allin, call, check, fold, MODES, newTable, play, raise, stackedDeck, start } from './testing'

const TWO: OwnGame = { id: 'own-two', name: 'Двойной борд', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', boards: 2 }

const own = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [game], game: game.id, ...extra })

// Колода, где руки лягут как задано (по порядку сдачи), а борды — каждый круг на каждый борд по порядку бордов
function boardsDeck(hole: Card[][], boards: Card[][], rounds = [3, 1, 1]): Card[] {
  const board: Card[] = []
  let at = 0
  for (const n of rounds) {
    for (const b of boards) board.push(...b.slice(at, at + n))
    at += n
  }
  return stackedDeck(hole, board)
}

// Раздача до конца без ставок: кто ходит — чек, а если нельзя — колл
function checkDown(state: TableState, rt: boolean): TableState {
  let s = state
  for (let i = 0; i < 200 && s.hand && s.hand.toAct !== -1; i++) {
    const seat = s.hand.seats[s.hand.toAct]
    s = play(s, [seat.bet < s.hand.currentBet ? call(seat.id) : check(seat.id)], rt)
  }
  return s
}

const sum = (m: Record<string, number> | undefined) => Object.values(m ?? {}).reduce((a, b) => a + b, 0)

// Хедз-ап: кнопка p0, сдача с p1. Первый борд — тройка королей у p1, второй — тройка дам у p0
const P1: Card[] = ['Kc', 'Kd']
const P0: Card[] = ['Qc', 'Qd']
const B1: Card[] = ['Ks', '7c', '3d', '8h', '4s']
const B2: Card[] = ['Qs', '7d', '2c', '9h', '5s']

describe.each(MODES)('борды (#336, %s)', (_, rt) => {
  it('сдача за столом: борды с первой сдачи, флоп — на каждый борд; телефону — без колоды', () => {
    let s = play(newTable(['p0', 'p1'], own(TWO)), [start('p0', boardsDeck([P1, P0], [B1, B2]))], rt)
    expect(s.hand?.cards?.boardCount).toBe(2)
    expect(s.hand?.cards?.boards).toEqual([[], []])
    s = play(s, [call('p0'), check('p1')], rt)
    expect(s.hand?.cards?.boards).toEqual([B1.slice(0, 3), B2.slice(0, 3)])
    expect(s.hand?.cards?.board).toEqual(B1.slice(0, 3))
    const view = viewFor(s, 'p1').hand?.cards
    expect(view?.deck).toEqual([])
    expect(view?.boards).toEqual([B1.slice(0, 3), B2.slice(0, 3)])
  })

  it('два борда, олл-ин до флопа: досдаются оба, банк пополам — у каждого борда свой победитель; в записи — пометка', () => {
    const s = play(newTable(['p0', 'p1'], own(TWO)), [start('p0', boardsDeck([P1, P0], [B1, B2])), allin('p0'), call('p1')], rt)
    expect(s.hand).toBeNull()
    const record = s.lastHand?.record
    expect(record?.boards).toBe(2)
    expect(record?.runs?.map((r) => r.board)).toEqual([B1, B2])
    expect(record?.board).toEqual(B1)
    expect(record?.runs?.map((r) => r.winners)).toEqual([[['p1']], [['p0']]])
    expect(record?.runs?.[1].hands).toEqual({ p0: 'Тройка, дамы', p1: 'Пара, короли' })
    expect(s.lastHand?.payouts).toEqual({ p0: 1000, p1: 1000 })
    expect(s.players.map((p) => p.chips)).toEqual([1000, 1000])
    // Шансы на ва-банке при бордах не считаются
    expect(allInOdds(record!)).toBeNull()
    // Телефону запись приходит с пометкой и бордами
    expect(viewFor(s, 'p0').lastHand?.record?.boards).toBe(2)
  })

  it('«Прогнать несколько раз» при бордах не предлагается, даже если стол разрешает', () => {
    const s = play(newTable(['p0', 'p1'], own(TWO, { maxRuns: 3 })), [start('p0', boardsDeck([P1, P0], [B1, B2])), allin('p0'), call('p1')], rt)
    expect(s.runVote).toBeNull()
    expect(s.hand).toBeNull()
    expect(s.lastHand?.record?.runs).toHaveLength(2)
    expect(s.lastHand?.record?.boards).toBe(2)
  })

  it('побочный банк: и основной, и побочный делятся по бордам, каждый — своим претендентам', () => {
    // Трое: кнопка p0, SB p1, BB p2; сдача с p1. Тузы p0, короли p1, дамы p2
    const A: Card[] = ['Ac', 'Ad']
    const K: Card[] = ['Kc', 'Kd']
    const Q: Card[] = ['Qc', 'Qd']
    const first: Card[] = ['2s', '7c', '9d', 'Jh', '4s'] // тузы, затем короли
    const second: Card[] = ['Qs', '7d', '2c', '9h', '5s'] // тройка дам
    const t = newTable(['p0', 'p1', 'p2'], own(TWO), { p0: 500 })
    const s = play(t, [start('p0', boardsDeck([K, Q, A], [first, second])), allin('p0'), allin('p1'), call('p2')], rt)
    // Основной 1500: первый борд — p0, второй — p2. Побочный 1000: первый — p1, второй — p2
    expect(s.lastHand?.pots).toEqual([
      { amount: 1500, winners: ['p0', 'p2'] },
      { amount: 1000, winners: ['p1', 'p2'] },
    ])
    expect(s.lastHand?.payouts).toEqual({ p0: 750, p1: 500, p2: 1250 })
  })

  it('хай/лоу: у каждого борда свой лоу; нет лоу на борде — его доля старшей руке', () => {
    const hiLo: OwnGame = { ...TWO, id: 'own-hl', name: 'Хай-лоу, два борда', hiLo: true }
    const low: Card[] = ['Ac', '2d']
    const kings: Card[] = ['Kc', 'Kd']
    const first: Card[] = ['3h', '4s', '8c', 'Ks', '9d'] // хай — тройка королей, лоу A-2-3-4-8
    const second: Card[] = ['Qs', 'Qh', '7c', 'Jd', '9s'] // лоу нет
    const s = play(newTable(['p0', 'p1'], own(hiLo)), [start('p0', boardsDeck([low, kings], [first, second])), allin('p0'), call('p1')], rt)
    const runs = s.lastHand?.record?.runs
    expect(runs?.map((r) => r.split)).toEqual([[{ hi: ['p0'], lo: ['p1'] }], [{ hi: ['p0'], lo: [] }]])
    // По 1000 на борд: первый — 500 и 500, второй — весь p0
    expect(s.lastHand?.payouts).toEqual({ p0: 1500, p1: 500 })
  })

  it('ничья на одном борде и нечётная фишка — по кругу от кнопки среди взявших', () => {
    // Трое: кнопка p0, SB p1, BB p2. p0 — олл-ин 1001, p1 — пас, p2 — колл всем стеком 1000. Банк 2005
    const P1x: Card[] = ['3c', '3d']
    const P2x: Card[] = ['7h', '8h']
    const P0x: Card[] = ['Ac', 'Ad']
    const royal: Card[] = ['As', 'Ks', 'Qs', 'Js', 'Ts'] // на столе роял-флеш — ничья
    const second: Card[] = ['2h', '5c', '9d', 'Jh', '4c'] // пара тузов у p0
    const t = newTable(['p0', 'p1', 'p2'], own(TWO), { p0: 1001 })
    const s = play(t, [start('p0', boardsDeck([P1x, P2x, P0x], [royal, second])), allin('p0'), fold('p1'), call('p2')], rt)
    expect(s.lastHand?.pots).toEqual([{ amount: 2005, winners: ['p0', 'p2'] }])
    expect(s.lastHand?.record?.runs?.map((r) => r.winners)).toEqual([[['p0', 'p2']], [['p0']]])
    // По 1002 на борд: первый — по 501, второй — 1002 p0; оставшаяся фишка — p2 (первый от кнопки из взявших)
    expect(s.lastHand?.payouts).toEqual({ p0: 1503, p2: 502 })
  })

  it('все спасовали на флопе — в записи оба борда, как были сданы; «Докрутить борд» нет', () => {
    const s = play(newTable(['p0', 'p1'], own(TWO)), [start('p0', boardsDeck([P1, P0], [B1, B2])), call('p0'), check('p1'), raise('p1', 20), fold('p0')], rt)
    expect(s.hand).toBeNull()
    const record = s.lastHand?.record
    expect(record?.boards).toBe(2)
    expect(record?.runs?.map((r) => r.board)).toEqual([B1.slice(0, 3), B2.slice(0, 3)])
    expect(record?.board).toEqual(B1.slice(0, 3))
    expect(s.lastHand?.runout).toBeUndefined()
    expect(s.lastHand?.payouts).toEqual({ p1: 20 })
  })

  it('«Мак сам» — по всем бордам: взявший второй борд открывается; проигравший на обоих — сброс без показа', () => {
    const muck = own(TWO, { muck: 'auto' })
    // p1 берёт первый борд, p0 — второй: открываются оба
    const both = checkDown(play(newTable(['p0', 'p1'], muck), [start('p0', boardsDeck([P1, P0], [B1, B2]))], rt), rt)
    expect(both.lastHand?.record?.mucked).toBeUndefined()
    expect(Object.keys(both.lastHand?.record?.shown ?? {}).sort()).toEqual(['p0', 'p1'])
    expect(both.lastHand?.payouts).toEqual({ p0: 10, p1: 10 })
    // p1 берёт оба: p0 сбрасывает без показа
    const lose: Card[] = ['2h', '7d', '9c', 'Js', '5h']
    const one = checkDown(play(newTable(['p0', 'p1'], muck), [start('p0', boardsDeck([P1, P0], [B1, lose]))], rt), rt)
    expect(one.lastHand?.record?.mucked).toEqual(['p0'])
    expect(Object.keys(one.lastHand?.record?.shown ?? {})).toEqual(['p1'])
    expect(one.lastHand?.payouts).toEqual({ p1: 20 })
  })

  it('холдем на 10 мест с 5 бордами: колоды 52 хватает — 20 карт на руках и 25 на бордах', () => {
    const five: OwnGame = { ...TWO, id: 'own-five', name: 'Пять бордов', boards: 5 }
    const ids = Array.from({ length: 10 }, (_, i) => `p${i}`)
    const s = checkDown(play(newTable(ids, own(five, { maxSeats: 10 })), [start('p0', deckFor(ownGameDef(five)))], rt), rt)
    const record = s.lastHand?.record
    expect(record?.boards).toBe(5)
    expect(record?.runs).toHaveLength(5)
    for (const r of record?.runs ?? []) expect(r.board).toHaveLength(5)
    const all = [...(record?.runs ?? []).flatMap((r) => r.board), ...Object.values(record?.shown ?? {}).flat()]
    expect(new Set(all).size).toBe(45)
    expect(sum(s.lastHand?.payouts)).toBe(100)
  })

  it('6 карт на руках и 3 борда на 7 мест — карт не хватит: стол не создаётся, старт отказывает', () => {
    const omaha6: OwnGame = { ...TWO, id: 'own-o6', name: 'Омаха-6', hole: 6, fromHand: 2, limit: 'pot', boards: undefined }
    expect(createTable('h', 'H', own({ ...omaha6, boards: 3 }, { maxSeats: 7 }), 0)).toEqual({
      ok: false,
      error: '„Омаха-6“: за столом не больше 6 — карт на всех не хватит',
    })
    // Сервер не доверяет столу вслепую: семеро уже сидят, а описание стало с тремя бордами
    const ids = Array.from({ length: 7 }, (_, i) => `p${i}`)
    const t = newTable(ids, own(omaha6, { maxSeats: 7 }))
    const changed = structuredClone(t)
    changed.settings.games = [{ ...omaha6, boards: 3 }]
    const deck = deckFor(ownGameDef(omaha6))
    const r = handle(changed, 'p0', { type: 'start', v: PROTOCOL_VERSION }, 0, deck)
    expect(r).toEqual({ ok: false, error: 'Карт в колоде на всех не хватит' })
    // С одним бордом те же семеро играют
    expect(play(t, [start('p0', deck)], rt).hand?.cards?.boardCount).toBeUndefined()
  })
})
