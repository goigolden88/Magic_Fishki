// Страддл (#222, Р-91): UTG после блайндов вслепую ставит 2 ББ, ходит до флопа последним и может повысить
import { describe, expect, it } from 'vitest'
import { deckFor, HOLDEM_GAME, OMAHA_GAME, SHORT_DECK_GAME } from './game'
import { potLimit, straddleSeats } from './hand'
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

// Рестраддл (#378, Р-135): за страддлом UTG по часовой до кнопки отметившиеся удваивают вслепую
const CHAIN = { straddle: 'optional' as const, restraddle: true as const }
const links = (s: TableState) => s.hand?.log.filter((e) => e.type === 'straddle').map((e) => [e.playerId, e.bet, e.allIn])
const markAll = (players: string[]) => players.map((id) => mark(id))

describe('рестраддл: места цепочки', () => {
  it('от UTG до кнопки, звеньев — играющих минус два', () => {
    expect(straddleSeats(2, 0)).toEqual([])
    expect(straddleSeats(3, 0)).toEqual([0])
    expect(straddleSeats(4, 0)).toEqual([3, 0])
    expect(straddleSeats(6, 0)).toEqual([3, 4, 5, 0])
    expect(straddleSeats(9, 0)).toEqual([3, 4, 5, 6, 7, 8, 0])
    expect(straddleSeats(6, 4)).toEqual([1, 2, 3, 4])
  })
})

describe.each(MODES)('рестраддл — %s', (_, rt) => {
  it('цепочка из одного звена: отметка только у UTG — 2 ББ, как без рестраддла', () => {
    const s = play(newTable(ids(6), CHAIN), [mark('p3'), start('p0')], rt)
    expect(links(s)).toEqual([['p3', 20, false]])
    expect(s.hand?.straddle).toBe(20)
    expect(toAct(s)).toBe('p4')
  })

  it('6 за столом, отметки у UTG и двух следующих — 20 → 40 → 80, первым ходит кнопка, круг закрывается на третьем', () => {
    const s = play(newTable(ids(6), CHAIN), [...markAll(['p3', 'p4', 'p5']), start('p0')], rt)
    expect(links(s)).toEqual([
      ['p3', 20, false],
      ['p4', 40, false],
      ['p5', 80, false],
    ])
    expect(s.hand).toMatchObject({ straddle: 80, currentBet: 80, fullBet: 80, minRaise: 80 })
    expect(toAct(s)).toBe('p0')
    const called = play(s, ['p0', 'p1', 'p2', 'p3', 'p4'].map(call), rt)
    expect(called.hand?.stage).toBe('preflop')
    expect(toAct(called)).toBe('p5')
    expect(play(called, [check('p5')], rt).hand?.stage).toBe('flop')
  })

  it('до самой кнопки: 9 за столом, отметки у всех — семь звеньев 20 → … → 1280, первым ходит малый, последним — кнопка', () => {
    const players = ids(9)
    const stacks = Object.fromEntries(players.map((id) => [id, 2000]))
    const s = play(newTable(players, CHAIN, stacks), [...markAll(players), start('p0')], rt)
    expect(links(s)).toEqual([
      ['p3', 20, false],
      ['p4', 40, false],
      ['p5', 80, false],
      ['p6', 160, false],
      ['p7', 320, false],
      ['p8', 640, false],
      ['p0', 1280, false],
    ])
    expect(s.hand?.straddle).toBe(1280)
    expect(toAct(s)).toBe('p1')
    // Блайнды не ставили — их отметки на месте; поставившие звенья 2 и дальше — без отметки, UTG — тоже
    expect(['p1', 'p2'].map((id) => marked(s, id))).toEqual([true, true])
    expect(['p0', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'].map((id) => marked(s, id))).toEqual(Array(7).fill(undefined))
    const called = play(s, ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'].map(call), rt)
    expect(toAct(called)).toBe('p0')
    expect(play(called, [check('p0')], rt).hand?.stage).toBe('flop')
  })

  it('обрыв на первом без отметки: нет у UTG+1 — одно звено; отметки UTG+2 и UTG+3 остались', () => {
    const s = play(newTable(ids(6), CHAIN), [...markAll(['p3', 'p5', 'p0']), start('p0')], rt)
    expect(links(s)).toEqual([['p3', 20, false]])
    expect(toAct(s)).toBe('p4')
    expect([marked(s, 'p5'), marked(s, 'p0')]).toEqual([true, true])
    // UTG без отметки — цепочка не начинается, отметки остальных ждут
    const none = play(newTable(ids(6), CHAIN), [...markAll(['p4', 'p5']), start('p0')], rt)
    expect(none.hand?.straddle).toBeUndefined()
    expect(toAct(none)).toBe('p3')
    expect([marked(none, 'p4'), marked(none, 'p5')]).toEqual([true, true])
  })

  it('обрыв на нехватке фишек: у звена 3 меньше 8 ББ — его звена нет, звено 4 не ставится; отметка звена 3 осталась', () => {
    const s = play(newTable(ids(6), CHAIN, { p5: 79 }), [...markAll(['p3', 'p4', 'p5', 'p0']), start('p0')], rt)
    expect(links(s)).toEqual([
      ['p3', 20, false],
      ['p4', 40, false],
    ])
    expect(s.hand?.seats[5].bet).toBe(0)
    expect(toAct(s)).toBe('p5')
    expect([marked(s, 'p5'), marked(s, 'p0')]).toEqual([true, true])
    expect(marked(s, 'p4')).toBeUndefined()
  })

  it('ровно на звено — олл-ин звеном, следующий удваивает', () => {
    const s = play(newTable(ids(6), CHAIN, { p5: 80 }), [...markAll(['p3', 'p4', 'p5', 'p0']), start('p0')], rt)
    expect(links(s)).toEqual([
      ['p3', 20, false],
      ['p4', 40, false],
      ['p5', 80, true],
      ['p0', 160, false],
    ])
    expect(s.hand?.straddle).toBe(160)
    expect(toAct(s)).toBe('p1')
    expect(marked(s, 'p5')).toBeUndefined()
  })

  it('блайнды не участвуют: у SB и BB отметки — цепочка до кнопки без них; втроём — одно звено, вчетвером — два', () => {
    const six = play(newTable(ids(6), CHAIN), [...markAll(ids(6)), start('p0')], rt)
    expect(links(six)?.map((x) => x[0])).toEqual(['p3', 'p4', 'p5', 'p0'])
    expect(toAct(six)).toBe('p1')
    const three = play(newTable(ids(3), CHAIN), [...markAll(ids(3)), start('p0')], rt)
    expect(links(three)).toEqual([['p0', 20, false]])
    expect(toAct(three)).toBe('p1')
    const four = play(newTable(ids(4), CHAIN), [...markAll(ids(4)), start('p0')], rt)
    expect(links(four)).toEqual([
      ['p3', 20, false],
      ['p0', 40, false],
    ])
    expect(toAct(four)).toBe('p1')
    expect([marked(four, 'p1'), marked(four, 'p2')]).toEqual([true, true])
  })

  it('игрок не страддлит дважды: у каждого не больше одной записи страддла за раздачу', () => {
    for (const n of [3, 4, 6, 9]) {
      const stacks = Object.fromEntries(ids(n).map((id) => [id, 2000]))
      const s = play(newTable(ids(n), CHAIN, stacks), [...markAll(ids(n)), start('p0')], rt)
      const who = s.hand!.log.filter((e) => e.type === 'straddle').map((e) => e.playerId)
      expect(new Set(who).size).toBe(who.length)
      expect(who.length).toBe(n - 2)
    }
  })

  it('минимальный рейз — до удвоенного последнего звена; последний в цепочке может чек', () => {
    const s = play(newTable(ids(6), CHAIN, { p0: 5000 }), [...markAll(ids(6)), start('p0')], rt)
    expect(links(s)?.map((x) => x[1])).toEqual([20, 40, 80, 160])
    expect(tryMsg(s, 'p1', { type: 'act', action: { type: 'raise', to: 319 } })).toEqual({ ok: false, error: 'Минимум — до 320' })
    expect(play(s, [raise('p1', 320)], rt).hand?.currentBet).toBe(320)
    const called = play(s, ['p1', 'p2', 'p3', 'p4', 'p5'].map(call), rt)
    expect(toAct(called)).toBe('p0')
    expect(play(called, [check('p0')], rt).hand?.stage).toBe('flop')
  })

  it('поставивший BB вслепую доставляет разницу до своего звена', () => {
    // p4 вернулся с «Поставить BB и играть»: после блайндов у него 10, звено 2 — до 40
    const back = [
      { from: 'p4', msg: { type: 'sitOut', sittingOut: true } },
      start('p0'),
    ] as Step[]
    let s = play(newTable(ids(6), CHAIN), back, rt)
    s = foldOut(s, rt)
    s = play(s, [{ from: 'p4', msg: { type: 'sitOut', sittingOut: false, back: 'post' } }, ...markAll(['p4', 'p5']), start('p0')], rt)
    // Кнопка p1: малый p2, большой p3, UTG p4 (BB вслепую 10 → страддл 20), p5 — 40
    expect(s.hand?.log.filter((e) => e.type !== 'ante').map((e) => [e.type, e.playerId, e.bet])).toEqual([
      ['post', 'p4', 10],
      ['straddle', 'p4', 20],
      ['straddle', 'p5', 40],
    ])
    expect(s.hand?.seats.find((x) => x.id === 'p4')?.committed).toBe(20)
  })

  it('«Обязательный» с рестраддлом — UTG без отметки, звено 2 по отметке; UTG отметку не теряет', () => {
    const forced = { straddle: true, restraddle: true as const }
    const s = play(newTable(ids(6), forced), [...markAll(['p3', 'p4']), start('p0')], rt)
    expect(links(s)).toEqual([
      ['p3', 20, false],
      ['p4', 40, false],
    ])
    expect(marked(s, 'p3')).toBe(true)
    expect(marked(s, 'p4')).toBeUndefined()
    const bare = play(newTable(ids(6), forced), [start('p0')], rt)
    expect(links(bare)).toEqual([['p3', 20, false]])
  })

  it('без рестраддла — как в прошлой задаче: отметки следующих за UTG не ставят и ждут своей раздачи UTG', () => {
    const s = play(newTable(ids(6), OPTIONAL), [...markAll(['p3', 'p4', 'p5']), start('p0')], rt)
    expect(links(s)).toEqual([['p3', 20, false]])
    expect([marked(s, 'p4'), marked(s, 'p5')]).toEqual([true, true])
  })
})

describe('рестраддл: лимиты и настройка', () => {
  it('фикс-лимит — одно звено при отметках у всех', () => {
    const s = play(newTable(ids(6), { ...CHAIN, limit: 'fixed' }), [...markAll(ids(6)), start('p0')], false)
    expect(s.hand?.limit).toBe('fixed')
    expect(links(s)).toEqual([['p3', 20, false]])
    expect(s.hand?.raises).toBe(2)
    expect(toAct(s)).toBe('p4')
    // Отметки остальных ждут
    expect(['p4', 'p5', 'p0'].map((id) => marked(s, id))).toEqual([true, true, true])
  })

  it('«Микс» — по лимиту раздачи: фикс — одно звено, без лимита — цепочка', () => {
    const mix = { ...CHAIN, cards: 'phones' as const, mix: true, limit: 'fixed' as const }
    const fixed = play(newTable(ids(4), { ...mix, game: 'omaha' }), [...markAll(ids(4)), start('p0', deckFor(OMAHA_GAME))], false)
    expect(fixed.hand?.limit).toBe('fixed')
    expect(links(fixed)?.map((x) => x[1])).toEqual([20])
    const free = play(newTable(ids(4), { ...mix, game: 'shortdeck' }), [...markAll(ids(4)), start('p0', deckFor(SHORT_DECK_GAME))], false)
    expect(free.hand?.limit).toBeUndefined()
    expect(links(free)?.map((x) => x[1])).toEqual([20, 40])
  })

  it('пот-лимит: звенья — ставки круга, минимальный рейз пускается всегда', () => {
    // 4 за столом: банк 5 + 10 + 20 + 40 = 75; малый: колл 35 → до 40 + 75 + 35 = 150
    const s = play(newTable(ids(4), { ...CHAIN, game: 'omaha' }), [...markAll(ids(4)), start('p0')], false)
    expect(s.hand?.limit).toBe('pot')
    expect(links(s)?.map((x) => x[1])).toEqual([20, 40])
    expect(potLimit(s.hand!, s.hand!.seats[1])).toBe(150)
  })

  it('в турнире не действует', () => {
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10 }
    const s = play(newTable(ids(6), { format: 'tournament', straddle: true, restraddle: true, tournament }), [start('p0')], false)
    expect(s.hand?.log.some((e) => e.type === 'straddle')).toBe(false)
  })

  it('без страддла — отказ при создании; не true — отказ', () => {
    for (const settings of [{ restraddle: true }, { straddle: false, restraddle: true }]) {
      expect(createTable('p0', 'P0', settings as never, 0)).toEqual({ ok: false, error: 'Рестраддл — только вместе со страддлом' })
    }
    expect(createTable('p0', 'P0', { straddle: true, restraddle: 'да' } as never, 0)).toEqual({ ok: false, error: 'Рестраддл — включён или нет' })
    expect(createTable('p0', 'P0', { straddle: true, restraddle: true }, 0)).toMatchObject({ ok: true, state: { settings: { restraddle: true } } })
  })

  it('отметка: у обязательного с рестраддлом — можно, у обязательного без него — отказ', () => {
    const msg: ClientBody = { type: 'straddleNext', on: true }
    expect(tryMsg(newTable(ids(4), { straddle: true, restraddle: true }), 'p1', msg)).toMatchObject({ ok: true })
    expect(tryMsg(newTable(ids(4), { straddle: true }), 'p1', msg)).toEqual({ ok: false, error: 'Страддл за этим столом — не по желанию' })
  })
})
