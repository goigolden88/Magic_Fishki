// Страддл (#222, Р-91): UTG после блайндов вслепую ставит 2 ББ, ходит до флопа последним и может повысить
import { describe, expect, it } from 'vitest'
import { deckFor, HOLDEM_GAME } from './game'
import { potLimit } from './hand'
import { PROTOCOL_VERSION, type ClientBody } from './protocol'
import { createTable, handle, type TableState } from './table'
import { allin, award, call, check, fold, MODES, newTable, play, raise, start, type Step } from './testing'
import { DEFAULT_TOURNAMENT } from './tournament'

const toAct = (s: TableState) => (s.hand && s.hand.toAct >= 0 ? s.hand.seats[s.hand.toAct].id : null)
const tryMsg = (s: TableState, from: string, msg: ClientBody) => handle(s, from, { ...msg, v: PROTOCOL_VERSION }, 0)
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)
const pot = (s: TableState) => s.hand?.seats.reduce((sum, x) => sum + x.committed, 0)

describe.each(MODES)('страддл — %s', (_, roundtrip) => {
  // Кнопка p0, малый p1, большой p2, UTG — p3; втроём UTG — кнопка p0
  it.each([
    [3, 'p0', 'p1'],
    [4, 'p3', 'p0'],
    [6, 'p3', 'p4'],
    [9, 'p3', 'p4'],
  ])('%i играющих: UTG %s ставит 2 ББ, первым ходит %s, круг закрывается на страддле', (n, utg, first) => {
    const players = ids(n)
    const s = play(newTable(players, { straddle: true }), [start('p0')], roundtrip)
    const hand = s.hand!
    expect(hand.straddle).toBe(20)
    expect(hand.currentBet).toBe(20)
    expect(hand.log).toEqual([{ street: 'preflop', playerId: utg, type: 'straddle', bet: 20, allIn: false }])
    expect(hand.seats.find((x) => x.id === utg)?.bet).toBe(20)
    expect(toAct(s)).toBe(first)
    // Все по кругу уравнивают — малый и большой тоже; последний ход до флопа — у страддла
    const u = players.indexOf(utg)
    const callers = Array.from({ length: n - 1 }, (_, k) => players[(u + 1 + k) % n])
    expect(callers).toContain('p2') // большой блайнд в круге не пропущен
    const called = play(s, callers.map(call), roundtrip)
    expect(called.hand?.stage).toBe('preflop')
    expect(toAct(called)).toBe(utg)
    expect(pot(called)).toBe(20 * n)
  })

  it('все уравняли — страддл может чек (флоп) или рейз: минимум до 4 ББ, повторный — по обычному правилу', () => {
    const s = play(newTable(ids(4), { straddle: true }), [start('p0'), call('p0'), call('p1'), call('p2')], roundtrip)
    expect(toAct(s)).toBe('p3')
    expect(play(s, [check('p3')], roundtrip).hand?.stage).toBe('flop')
    expect(tryMsg(s, 'p3', { type: 'act', action: { type: 'raise', to: 39 } })).toEqual({ ok: false, error: 'Минимум — до 40' })
    expect(play(s, [raise('p3', 40)], roundtrip).hand?.currentBet).toBe(40)
    const raised = play(s, [raise('p3', 70)], roundtrip)
    expect(raised.hand?.currentBet).toBe(70)
    expect(toAct(raised)).toBe('p0')
    // Рейз на 50 — следующий минимум: ещё на 50
    expect(tryMsg(raised, 'p0', { type: 'act', action: { type: 'raise', to: 119 } })).toEqual({ ok: false, error: 'Минимум — до 120' })
    expect(play(raised, [raise('p0', 120)], roundtrip).hand?.currentBet).toBe(120)
  })

  it('первый ходящий: минимальный рейз — до 4 ББ, затем по обычному правилу', () => {
    const s = play(newTable(ids(4), { straddle: true }), [start('p0')], roundtrip)
    expect(tryMsg(s, 'p0', { type: 'act', action: { type: 'raise', to: 39 } })).toEqual({ ok: false, error: 'Минимум — до 40' })
    expect(tryMsg(s, 'p0', { type: 'act', action: { type: 'check' } })).toEqual({ ok: false, error: 'Нельзя чек: нужно уравнять 20' })
    const raised = play(s, [raise('p0', 60)], roundtrip)
    expect(tryMsg(raised, 'p1', { type: 'act', action: { type: 'raise', to: 99 } })).toEqual({ ok: false, error: 'Минимум — до 100' })
    // Все сбросили на рейз — страддл тоже может сбросить; непокрытые 40 — назад, банк 5 + 10 + 20 + 20
    const folded = play(raised, [fold('p1'), fold('p2'), fold('p3'), award('p0', [['p0']])], roundtrip)
    expect(folded.lastHand?.payouts).toEqual({ p0: 55 })
  })

  it('двое в раздаче — страддла нет', () => {
    const s = play(newTable(['p0', 'p1'], { straddle: true }), [start('p0')], roundtrip)
    expect(s.hand?.straddle).toBeUndefined()
    expect(s.hand?.currentBet).toBe(10)
    expect(s.hand?.log).toEqual([])
    expect(toAct(s)).toBe('p0')
  })

  it('у UTG меньше 2 ББ — в этой раздаче страддла нет; ровно 2 ББ — страддл олл-ин', () => {
    const short = play(newTable(ids(4), { straddle: true }, { p3: 19 }), [start('p0')], roundtrip)
    expect(short.hand?.straddle).toBeUndefined()
    expect(short.hand?.currentBet).toBe(10)
    expect(short.hand?.seats[3].bet).toBe(0)
    expect(toAct(short)).toBe('p3')
    // С анте: до ставки у UTG 25 − 10 = 15 — меньше 2 ББ
    const afterAnte = play(newTable(ids(4), { straddle: true, ante: 10 }, { p3: 25 }), [start('p0')], roundtrip)
    expect(afterAnte.hand?.straddle).toBeUndefined()
    expect(afterAnte.hand?.log.map((e) => e.type)).toEqual(['ante', 'ante', 'ante', 'ante'])
    // Анте забрало всё — тоже без страддла
    expect(play(newTable(ids(4), { straddle: true, ante: 10 }, { p3: 10 }), [start('p0')], roundtrip).hand?.straddle).toBeUndefined()
    const exact = play(newTable(ids(4), { straddle: true }, { p3: 20 }), [start('p0')], roundtrip)
    expect(exact.hand?.log).toEqual([{ street: 'preflop', playerId: 'p3', type: 'straddle', bet: 20, allIn: true }])
    expect(exact.hand?.currentBet).toBe(20)
    expect(toAct(exact)).toBe('p0')
  })

  it('с анте: анте, блайнды, страддл — по порядку; банк сходится', () => {
    const s = play(newTable(ids(4), { straddle: true, ante: 5 }), [start('p0')], roundtrip)
    expect(s.hand?.log.map((e) => [e.type, e.playerId, e.bet])).toEqual([
      ['ante', 'p0', 5],
      ['ante', 'p1', 5],
      ['ante', 'p2', 5],
      ['ante', 'p3', 5],
      ['straddle', 'p3', 20],
    ])
    expect(s.hand?.seats.map((x) => [x.bet, x.committed])).toEqual([
      [0, 5],
      [5, 10],
      [10, 15],
      [20, 25],
    ])
    const flop = play(s, [call('p0'), call('p1'), call('p2'), check('p3')], roundtrip)
    expect(flop.hand?.stage).toBe('flop')
    expect(pot(flop)).toBe(4 * 5 + 4 * 20)
    expect(flop.hand?.seats.map((x) => x.chips)).toEqual([975, 975, 975, 975])
  })

  it('после флопа порядок хода прежний — первый после кнопки', () => {
    const four = play(newTable(ids(4), { straddle: true }), [start('p0'), call('p0'), call('p1'), call('p2'), check('p3')], roundtrip)
    expect(four.hand?.stage).toBe('flop')
    expect(toAct(four)).toBe('p1')
    // Втроём страддл — кнопка: после флопа он ходит последним
    const three = play(newTable(ids(3), { straddle: true }), [start('p0'), call('p1'), call('p2'), check('p0')], roundtrip)
    expect(three.hand?.stage).toBe('flop')
    expect(toAct(three)).toBe('p1')
    expect(toAct(play(three, [check('p1'), check('p2')], roundtrip))).toBe('p0')
  })

  it('кнопка переходит — страддл ставит следующий за новым большим', () => {
    // Все сбросили на страддл — банк p3; следующая раздача: кнопка p1, большой p3, страддл p0
    const s = play(
      newTable(ids(4), { straddle: true }),
      [start('p0'), fold('p0'), fold('p1'), fold('p2'), award('p0', [['p3']]), start('p0')],
      roundtrip,
    )
    expect(s.hand?.button).toBe(1)
    expect(s.hand?.log).toEqual([{ street: 'preflop', playerId: 'p0', type: 'straddle', bet: 20, allIn: false }])
    expect(toAct(s)).toBe('p1')
  })

  it('олл-ин первого ходящего над страддлом — страддл может уравнять', () => {
    const s = play(newTable(ids(4), { straddle: true }, { p0: 300 }), [start('p0'), allin('p0'), fold('p1'), fold('p2')], roundtrip)
    expect(toAct(s)).toBe('p3')
    expect(play(s, [call('p3')], roundtrip).hand?.stage).toBe('showdown')
  })
})

describe('страддл: пот-лимит (омаха)', () => {
  it('предел первого ходящего — колл 2 ББ плюс банк с ним', () => {
    // Банк 5 + 10 + 20 = 35, колл 20 → до 20 + 35 + 20 = 75
    const s = play(newTable(ids(4), { game: 'omaha', straddle: true }), [start('p0')], false)
    expect(s.hand?.limit).toBe('pot')
    expect(potLimit(s.hand!, s.hand!.seats[0])).toBe(75)
    expect(tryMsg(s, 'p0', { type: 'act', action: { type: 'raise', to: 76 } })).toEqual({ ok: false, error: 'Не больше банка: 75' })
    expect(play(s, [raise('p0', 75)], false).hand?.currentBet).toBe(75)
  })
})

describe('страддл: настройка стола', () => {
  it('столы без поля и с «нет» — как раньше: ставка круга — ББ, первым ходит следующий за ним', () => {
    for (const settings of [{}, { straddle: false }]) {
      const s = play(newTable(ids(4), settings), [start('p0')], false)
      expect(s.hand?.straddle).toBeUndefined()
      expect(s.hand?.currentBet).toBe(10)
      expect(s.hand?.log).toEqual([])
      expect(toAct(s)).toBe('p3')
    }
  })

  it('в турнире страддл не действует', () => {
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10 }
    const s = play(newTable(ids(4), { format: 'tournament', straddle: true, tournament }), [start('p0')], false)
    expect(s.settings.format).toBe('tournament')
    expect(s.hand?.straddle).toBeUndefined()
    expect(s.hand?.currentBet).toBe(s.hand?.bb)
    expect(s.hand?.log.some((e) => e.type === 'straddle')).toBe(false)
  })

  it('не «нет», не «обязательный» и не «по желанию» — отказ при создании', () => {
    const error = 'Страддл — нет, обязательный или по желанию'
    for (const straddle of ['да', 'forced', 1]) expect(createTable('p0', 'P0', { straddle } as never, 0)).toEqual({ ok: false, error })
    expect(createTable('p0', 'P0', { straddle: 'optional' }, 0)).toMatchObject({ ok: true, state: { settings: { straddle: 'optional' } } })
  })
})

// Страддл по желанию (#377, Р-135): отметка «Страддл в мою раздачу UTG» — в ближайшей раздаче, где он UTG
const OPTIONAL = { straddle: 'optional' as const }
const mark = (from: string, on = true, playerId?: string): Step => ({
  from,
  msg: { type: 'straddleNext', on, ...(playerId !== undefined ? { playerId } : {}) },
})
const marked = (s: TableState, id: string) => s.players.find((p) => p.id === id)?.straddleNext
const PHONES = deckFor(HOLDEM_GAME)
// Раздача до конца: ходящие по очереди сбрасывают, банк последнему (живые карты — ведущий p0 отдаёт его сам)
function foldOut(s: TableState, rt: boolean): TableState {
  let t = s
  while (t.hand && t.hand.toAct !== -1) t = play(t, [fold(t.hand.seats[t.hand.toAct].id)], rt)
  if (t.hand && t.settings.cards !== 'phones') {
    const left = t.hand.seats.filter((x) => !x.folded).map((x) => x.id)
    t = play(t, [award('p0', [left])], rt)
  }
  return t
}

describe.each(MODES)('страддл по желанию — %s', (_, rt) => {
  it('без отметок страддла нет ни у кого', () => {
    let s = newTable(ids(4), OPTIONAL)
    for (let k = 0; k < 4; k++) {
      s = play(s, [start('p0')], rt)
      expect(s.hand?.straddle).toBeUndefined()
      expect(s.hand?.currentBet).toBe(10)
      s = foldOut(s, rt)
    }
  })

  it('отметка у UTG — 2 ББ, ходит последним; отметка снята', () => {
    const s = play(newTable(ids(4), OPTIONAL), [mark('p3'), start('p0')], rt)
    expect(s.hand?.straddle).toBe(20)
    expect(s.hand?.log).toEqual([{ street: 'preflop', playerId: 'p3', type: 'straddle', bet: 20, allIn: false }])
    expect(toAct(s)).toBe('p0')
    expect(marked(s, 'p3')).toBeUndefined()
    const called = play(s, ['p0', 'p1', 'p2'].map(call), rt)
    expect(called.hand?.stage).toBe('preflop')
    expect(toAct(called)).toBe('p3')
  })

  it('отметка у не-UTG — ждёт до раздачи, где он UTG', () => {
    let s = play(newTable(ids(4), OPTIONAL), [mark('p1'), start('p0')], rt)
    // Кнопка p0 — UTG p3; p1 ждёт
    expect(s.hand?.straddle).toBeUndefined()
    expect(marked(s, 'p1')).toBe(true)
    s = foldOut(s, rt)
    // Кнопка p1 — UTG p0; кнопка p2 — UTG p1
    s = play(s, [start('p0')], rt)
    expect(s.hand?.straddle).toBeUndefined()
    expect(marked(s, 'p1')).toBe(true)
    s = play(foldOut(s, rt), [start('p0')], rt)
    expect(s.hand?.log).toEqual([{ street: 'preflop', playerId: 'p1', type: 'straddle', bet: 20, allIn: false }])
    expect(marked(s, 'p1')).toBeUndefined()
    // Следующая — снова без страддла
    s = play(foldOut(s, rt), [start('p0')], rt)
    expect(s.hand?.straddle).toBeUndefined()
  })

  it('отметка во время раздачи — со следующей; снять можно когда угодно', () => {
    let s = play(newTable(ids(4), OPTIONAL), [start('p0'), mark('p0')], rt)
    expect(s.hand?.straddle).toBeUndefined()
    expect(marked(s, 'p0')).toBe(true)
    s = play(foldOut(s, rt), [start('p0')], rt)
    expect(s.hand?.log).toEqual([{ street: 'preflop', playerId: 'p0', type: 'straddle', bet: 20, allIn: false }])
    const off = play(newTable(ids(4), OPTIONAL), [mark('p3'), mark('p3', false), start('p0')], rt)
    expect(off.hand?.straddle).toBeUndefined()
    expect(marked(off, 'p3')).toBeUndefined()
  })

  it('у UTG с отметкой меньше 2 ББ — страддла нет, отметка снята', () => {
    const s = play(newTable(ids(4), OPTIONAL, { p3: 19 }), [mark('p3'), start('p0')], rt)
    expect(s.hand?.straddle).toBeUndefined()
    expect(s.hand?.currentBet).toBe(10)
    expect(toAct(s)).toBe('p3')
    expect(marked(s, 'p3')).toBeUndefined()
  })

  it('вдвоём UTG нет — страддла нет, отметка ждёт', () => {
    const s = play(newTable(['p0', 'p1'], OPTIONAL), [mark('p0'), mark('p1'), start('p0')], rt)
    expect(s.hand?.straddle).toBeUndefined()
    expect(marked(s, 'p0')).toBe(true)
    expect(marked(s, 'p1')).toBe(true)
  })

  it('бомб-пот отметку не трогает — страддл в следующей обычной', () => {
    const settings = { ...OPTIONAL, cards: 'phones' as const, bombPot: { bb: 2, every: 0, boards: 1 } }
    let s = play(newTable(ids(4), settings), [mark('p3'), { from: 'p0', msg: { type: 'bombNext', on: true } }, start('p0', PHONES)], rt)
    expect(s.hand?.bomb).toBe(20)
    expect(marked(s, 'p3')).toBe(true)
    // Кнопка в бомб-поте не двигается: следующая обычная — кнопка p0, UTG p3
    s = play(foldOut(s, rt), [start('p0', PHONES)], rt)
    expect(s.hand?.bomb).toBeUndefined()
    expect(s.hand?.log.find((e) => e.type === 'straddle')).toMatchObject({ playerId: 'p3', bet: 20 })
    expect(marked(s, 'p3')).toBeUndefined()
  })

  it('встал из-за стола — отметка снята', () => {
    const s = play(newTable(ids(4), OPTIONAL), [mark('p3'), { from: 'p3', msg: { type: 'sitOut', sittingOut: true } }], rt)
    expect(marked(s, 'p3')).toBeUndefined()
  })

  it('ведущий ставит и снимает за игрока; игрок за другого — отказ; нет такого игрока — отказ', () => {
    const s = play(newTable(ids(4), OPTIONAL), [mark('p0', true, 'p3')], rt)
    expect(marked(s, 'p3')).toBe(true)
    expect(play(s, [start('p0')], rt).hand?.straddle).toBe(20)
    expect(marked(play(s, [mark('p0', false, 'p3')], rt), 'p3')).toBeUndefined()
    expect(tryMsg(s, 'p1', { type: 'straddleNext', on: true, playerId: 'p2' })).toEqual({ ok: false, error: 'Это может только ведущий' })
    expect(tryMsg(s, 'p0', { type: 'straddleNext', on: true, playerId: 'x' })).toEqual({ ok: false, error: 'Такого игрока нет за столом' })
  })
})

describe('страддл по желанию: где отметки нет', () => {
  const msg: ClientBody = { type: 'straddleNext', on: true }

  it('турнир — отказ', () => {
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10 }
    const s = newTable(ids(4), { format: 'tournament', straddle: 'optional', tournament })
    expect(tryMsg(s, 'p1', msg)).toEqual({ ok: false, error: 'В турнире страддла нет' })
  })

  it('стол без «по желанию» (нет или обязательный) — отказ', () => {
    for (const settings of [{}, { straddle: false }, { straddle: true }]) {
      expect(tryMsg(newTable(ids(4), settings), 'p1', msg)).toEqual({ ok: false, error: 'Страддл за этим столом — не по желанию' })
    }
  })

  it('обязательный и старое straddle: true — как раньше, отметки не нужны', () => {
    const s = play(newTable(ids(4), { straddle: true }), [start('p0')], false)
    expect(s.hand?.straddle).toBe(20)
    expect(s.hand?.log).toEqual([{ street: 'preflop', playerId: 'p3', type: 'straddle', bet: 20, allIn: false }])
  })
})
