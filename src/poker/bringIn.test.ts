// Стад с bring-in (#397, Р-151): описание, анте и bring-in, кто платит и кто говорит первым, короткие стеки, «Отойду» и
// возврат, «Микс», турнир, бомб-пот, вскрытие, HUD, фишки до последней
import { describe, expect, it } from 'vitest'
import { invested } from '../calc/invested'
import { handMoney, handNet } from '../calc/handResult'
import { bringInAnte, bringInSize } from './bringIn'
import type { Card } from './cards'
import { deckFor } from './game'
import type { HistoryHand } from './history'
import { ownGameDef, ownGameError, type OwnGame } from './ownGame'
import { PROTOCOL_VERSION, type BetAction } from './protocol'
import { gameFor, handle, onTime, returnOwesBB, showdownOrder, type Settings, type TableState } from './table'
import { allin, bet, call, check, fold, MODES, newTable, play, raise, start, type Step } from './testing'
import { DEFAULT_TOURNAMENT } from './tournament'

const SEVEN: OwnGame = {
  id: 'own-stud7', name: 'Стад семь', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'fixed', stud: 7, bringIn: true,
}
const FIVE: OwnGame = { ...SEVEN, id: 'own-stud5', name: 'Стад пять', hole: 5, board: [0, 0, 0], stud: 5 }
const RAZZ: OwnGame = { ...SEVEN, id: 'own-razz', name: 'Razz', lowball: 'A-5' }
const LOW27: OwnGame = { ...SEVEN, id: 'own-low27', name: 'Стад 2-7', lowball: '2-7' }
const HILO: OwnGame = { ...SEVEN, id: 'own-hilo', name: 'Стад хай/лоу', hiLo: true }

const own = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', maxSeats: 7, games: [game], game: game.id, ...extra })
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)
const toAct = (s: TableState) => (s.hand && s.hand.toAct >= 0 ? s.hand.seats[s.hand.toAct].id : null)
const chips = (s: TableState) => Object.fromEntries(s.players.map((p) => [p.id, p.chips]))
const player = (s: TableState, id: string) => s.players.find((p) => p.id === id)!
const dealt = (s: TableState) => s.hand!.seats.map((x) => x.id)
const bringin = (from: string): Step => bet(from, { type: 'bringin' })
const ALL = '23456789TJQKA'.split('').flatMap((r) => 'cdhs'.split('').map((s) => `${r}${s}` as Card))

// Колода семикарточного стада, где у каждого — свои открытые карты по улицам (3-я, 4-я, …); остальное — чем придётся. order —
// кому сдают, с первого после кнопки (кнопка — последней); без него — первая раздача стола: кнопка p0
function upDeck(open: Record<string, Card[]>, order = [...Object.keys(open).filter((id) => id !== 'p0'), 'p0']): Card[] {
  const named = Object.values(open).flat()
  const rest = ALL.filter((c) => !named.includes(c))
  const out: Card[] = []
  for (let k = 0; k < 7; k++) for (const id of order) out.push((k >= 2 && open[id][k - 2]) || (rest.shift() as Card))
  return [...out, ...rest]
}

const fail = (s: TableState, from: string, action: BetAction): string => {
  const r = handle(s, from, { v: PROTOCOL_VERSION, type: 'act', action }, 0)
  if (r.ok) throw new Error(`Ход ${from} ${action.type} прошёл`)
  return r.error
}

// Все уравнивают или чекают, пока раздача не дойдёт до круга street (null — до конца)
function passTo(s: TableState, street: string | null, rt = false): TableState {
  for (let i = 0; i < 80 && s.hand && s.hand.stage !== street; i++) {
    const seat = s.hand.seats[s.hand.toAct]
    const due = s.hand.log.every((e) => e.type === 'ante') && s.hand.stage === 'preflop'
    s = play(s, [due ? bringin(seat.id) : s.hand.currentBet > seat.bet ? call(seat.id) : check(seat.id)], rt)
  }
  return s
}

// Раздача до конца: кто обязан — ставит bring-in, остальные пасуют
function finish(s: TableState, rt = false): TableState {
  for (let i = 0; i < 40 && s.hand; i++) {
    const id = toAct(s)!
    const r = handle(s, id, { v: PROTOCOL_VERSION, type: 'act', action: { type: 'fold' } }, 0)
    s = r.ok ? r.state : play(s, [bringin(id)], rt)
  }
  return s
}

const three = (extra: Partial<Settings> = {}, stacks: Record<string, number> = {}, game = SEVEN) => newTable(ids(3), own(game, extra), stacks)
// Младшая открытая — у p1 (двойка треф); дальше по кругу p2, p0
const DOORS: Record<string, Card[]> = { p0: ['Kh'], p1: ['2c'], p2: ['9d'] }

describe('описание стада с bring-in', () => {
  it('только у стада и только с фикс-лимитом; переходит в описание раздачи', () => {
    for (const game of [SEVEN, FIVE, RAZZ, LOW27, HILO]) {
      expect(ownGameError(game)).toBeNull()
      expect(ownGameDef(game).bringIn).toBe(true)
    }
    const { bringIn: _b, ...button } = SEVEN
    expect(ownGameError(button)).toBeNull()
    expect('bringIn' in ownGameDef(button)).toBe(false)
    for (const limit of ['nolimit', 'pot'] as const) {
      expect(ownGameError({ ...SEVEN, limit })).toBe('„Стад семь“: bring-in — только с фикс-лимитом')
    }
    const { stud: _s, ...dry } = SEVEN
    expect(ownGameError(dry)).toBe('„Стад семь“: bring-in — только у стада: его ставит младшая открытая карта')
    for (const bad of [false, 1, null]) expect(ownGameError({ ...SEVEN, bringIn: bad })).toBe('„Стад семь“: bring-in — да или без поля')
  })

  it('размеры — из блайндов и анте стола', () => {
    expect([bringInAnte(0, 10), bringInAnte(3, 10), bringInAnte(0, 4), bringInAnte(0, 29)]).toEqual([2, 3, 1, 5])
    expect([bringInSize(5, 10), bringInSize(10, 10), bringInSize(5, 5), bringInSize(1, 2), bringInSize(2, 2), bringInSize(1, 1)]).toEqual([5, 5, 2, 1, 1, 1])
  })
})

describe.each(MODES)('первый круг — %s', (_, rt) => {
  const go = (extra: Partial<Settings> = {}, stacks: Record<string, number> = {}) => play(three(extra, stacks), [start('p0', upDeck(DOORS))], rt)

  it('анте с каждого, блайндов нет; ходит младшая открытая, кнопка движется', () => {
    const s = go({ straddle: true })
    expect(s.hand).toMatchObject({ ante: 2, currentBet: 0, button: 0, limit: 'fixed' })
    expect(s.hand!.straddle).toBeUndefined()
    expect(s.hand!.seats.map((x) => [x.chips, x.bet, x.committed])).toEqual([[998, 0, 2], [998, 0, 2], [998, 0, 2]])
    expect(s.hand!.log.map((e) => [e.type, e.bet])).toEqual([['ante', 2], ['ante', 2], ['ante', 2]])
    expect(toAct(s)).toBe('p1')
    const next = play(finish(s, rt), [start('p0', upDeck(DOORS, ['p2', 'p0', 'p1']))], rt)
    expect(next.hand!.button).toBe(1)
    expect(toAct(next)).toBe('p1')
    expect(go({ ante: 3 }).hand).toMatchObject({ ante: 3 })
  })

  it('пас и чек плательщика — отказ; bring-in не в свой черёд — тоже', () => {
    let s = go()
    const text = 'Ставить обязана ваша открытая карта: bring-in 5 или сразу 10 — ни паса, ни чека'
    for (const type of ['fold', 'check', 'call'] as const) expect(fail(s, 'p1', { type })).toBe(text)
    expect(fail(s, 'p1', { type: 'raise', to: 7 })).toBe('В фикс-лимите — ровно 10')
    expect(fail(s, 'p1', { type: 'allin' })).toBe('В фикс-лимите — ровно 10')
    expect(fail(s, 'p2', { type: 'bringin' })).toBe('Сейчас не ваш ход')
    s = play(s, [bringin('p1')], rt)
    expect(s.hand!.log.at(-1)).toEqual({ street: 'preflop', playerId: 'p1', type: 'bringin', bet: 5, allIn: false })
    expect(fail(s, 'p2', { type: 'bringin' })).toBe('Bring-in сейчас не ставят')
    expect(fail(s, 'p2', { type: 'check' })).toBe('Нельзя чек: нужно уравнять 5')
  })

  it('все уравняли — круг закрыт, bring-in ещё раз не ходит', () => {
    const s = play(go(), [bringin('p1'), call('p2'), call('p0')], rt)
    expect(s.hand).toMatchObject({ stage: 'flop', currentBet: 0 })
    expect(s.hand!.seats.map((x) => x.committed)).toEqual([7, 7, 7])
  })

  it('дополнение и три повышения, дальше — потолок; ход возвращается к bring-in', () => {
    let s = play(go(), [bringin('p1')], rt)
    expect(fail(s, 'p2', { type: 'raise', to: 15 })).toBe('В фикс-лимите — ровно 10')
    s = play(s, [raise('p2', 10), raise('p0', 20), raise('p1', 30), raise('p2', 40)], rt)
    expect(fail(s, 'p0', { type: 'raise', to: 50 })).toBe('Потолок: повышать больше нельзя — можно уравнять или сбросить')
    s = play(s, [call('p0'), call('p1')], rt)
    expect(s.hand!.stage).toBe('flop')
    expect(s.hand!.seats.map((x) => x.committed)).toEqual([42, 42, 42])
  })

  it('сразу полная ставка — тоже дополнение, и повышений после неё три', () => {
    const s = play(go(), [raise('p1', 10), raise('p2', 20), raise('p0', 30), raise('p1', 40)], rt)
    expect(s.hand!.log[3]).toMatchObject({ playerId: 'p1', type: 'raise', bet: 10 })
    expect(fail(s, 'p2', { type: 'raise', to: 50 })).toMatch(/^Потолок/)
  })

  it('все спасовали — bring-in забирает анте, ставка возвращается', () => {
    const s = play(go(), [bringin('p1'), fold('p2'), fold('p0')], rt)
    expect(s.hand).toBeNull()
    expect(chips(s)).toEqual({ p0: 998, p1: 1004, p2: 998 })
    expect(s.lastHand!.payouts).toEqual({ p1: 6 })
  })

  it('олл-ин между bring-in и полной — неполный: следующий дополняет до полной, а сам bring-in повышать не может', () => {
    const s = play(go({}, { p2: 9 }), [bringin('p1'), allin('p2')], rt)
    expect(s.hand).toMatchObject({ currentBet: 7, fullBet: 0, raises: 0 })
    const full = play(s, [raise('p0', 10)], rt)
    expect(full.hand).toMatchObject({ currentBet: 10, fullBet: 10, raises: 1 })
    expect(play(full, [raise('p1', 20)], rt).hand!.raises).toBe(2)
    const called = play(s, [call('p0')], rt)
    expect(fail(called, 'p1', { type: 'raise', to: 10 })).toMatch(/^Неполный олл-ин не открывает торги/)
    expect(play(called, [call('p1')], rt).hand!.stage).toBe('flop')
  })

  it('время вышло и «Пропустить» — bring-in ставится сам', () => {
    const s = go({ turnSeconds: 30 })
    const timed = onTime(s, 30_000)!
    expect(timed.hand!.log.at(-1)).toEqual({ street: 'preflop', playerId: 'p1', type: 'bringin', bet: 5, allIn: false, timeout: true })
    expect(toAct(timed)).toBe('p2')
    const skipped = play(s, [{ from: 'p0', msg: { type: 'skip' } }], rt)
    expect(skipped.hand!.log.at(-1)).toEqual({ street: 'preflop', playerId: 'p1', type: 'bringin', bet: 5, allIn: false })
    // Дальше «Пропустить» — как обычно
    expect(play(skipped, [{ from: 'p0', msg: { type: 'skip' } }], rt).hand!.log.at(-1)).toMatchObject({ playerId: 'p2', type: 'fold' })
  })

  it('вдвоём: платит младшая карта, хоть на кнопке, хоть нет; повышений — без потолка', () => {
    const duel = (p0: Card, p1: Card) => play(newTable(['p0', 'p1'], own(SEVEN)), [start('p0', upDeck({ p0: [p0], p1: [p1] }))], rt)
    expect(toAct(duel('3c', 'Ad'))).toBe('p0')
    let s = duel('Ad', '3c')
    expect(toAct(s)).toBe('p1')
    s = play(s, [bringin('p1'), raise('p0', 10), raise('p1', 20), raise('p0', 30), raise('p1', 40), raise('p0', 50), call('p1')], rt)
    expect(s.hand!.seats.map((x) => x.committed)).toEqual([52, 52])
  })

  it('блайнды равны — bring-in половина; большой 1 — ставка одна и она полная', () => {
    const at = (sb: number, bb: number) => play(three({ sb, bb }), [start('p0', upDeck(DOORS)), bringin('p1')], rt)
    expect(at(10, 10).hand).toMatchObject({ ante: 2, currentBet: 5, raises: 0 })
    expect(at(1, 2).hand).toMatchObject({ ante: 1, currentBet: 1, raises: 0 })
    const one = at(1, 1)
    expect(one.hand).toMatchObject({ ante: 1, currentBet: 1, fullBet: 1, raises: 1 })
    expect(one.hand!.log.at(-1)).toMatchObject({ type: 'bringin', bet: 1 })
    const top = play(one, [raise('p2', 2), raise('p0', 3), raise('p1', 4)], rt)
    expect(fail(top, 'p2', { type: 'raise', to: 5 })).toMatch(/^Потолок/)
    const due = play(three({ sb: 1, bb: 1 }), [start('p0', upDeck(DOORS))], rt)
    expect(fail(due, 'p1', { type: 'check' })).toBe('Ставить обязана ваша открытая карта: 1 — ни паса, ни чека')
  })
})

describe('кто платит bring-in', () => {
  const payer = (game: OwnGame, doors: Record<string, Card>, stacks: Record<string, number> = {}) =>
    toAct(play(newTable(Object.keys(doors), own(game), stacks), [start('p0', upDeck(Object.fromEntries(Object.entries(doors).map(([id, c]) => [id, [c]]))))], false))

  it('старшая рука и хай/лоу: двойка младше всех, туз старше; равны — ♣, ♦, ♥, ♠ от младшей', () => {
    for (const game of [SEVEN, HILO]) {
      expect(payer(game, { p0: 'Ac', p1: 'Kc', p2: '3s' })).toBe('p2')
      expect(payer(game, { p0: '4s', p1: '4h', p2: '4d', p3: '4c' })).toBe('p3')
      expect(payer(game, { p0: '4s', p1: '4h', p2: '4d' })).toBe('p2')
      expect(payer(game, { p0: '4s', p1: '4h' })).toBe('p1')
    }
  })

  it('A-5: старшая, туз — младший, ♠ раньше ♣; 2-7: туз старше короля', () => {
    expect(payer(RAZZ, { p0: 'Ac', p1: 'Kc', p2: '3s' })).toBe('p1')
    expect(payer(RAZZ, { p0: 'As', p1: '2c', p2: 'Ah' })).toBe('p1')
    expect(payer(LOW27, { p0: 'Kc', p1: 'Ac', p2: '3s' })).toBe('p1')
    for (const game of [RAZZ, LOW27]) {
      expect(payer(game, { p0: '4c', p1: '4d', p2: '4h', p3: '4s' })).toBe('p3')
      expect(payer(game, { p0: '4c', p1: '4d', p2: '4h' })).toBe('p2')
      expect(payer(game, { p0: '4c', p1: '4d' })).toBe('p1')
    }
  })

  it('пять карт — по единственной открытой', () => {
    const deck = ['7c', '8c', '9c', 'Kd', '3d', 'Qd'] as Card[]
    const s = play(three({}, {}, FIVE), [start('p0', [...deck, ...ALL.filter((c) => !deck.includes(c))])], false)
    expect(toAct(s)).toBe('p2')
    expect(passTo(s, null).hand).toBeNull()
  })

  it('ва-банк от анте не платит, даже если его карта младше', () => {
    for (const stack of [1, 2]) expect(payer(SEVEN, { p0: 'Kh', p1: '2c', p2: '9d' }, { p1: stack })).toBe('p2')
    expect(payer(SEVEN, { p0: 'Kh', p1: '2c', p2: '9d' }, { p1: 3 })).toBe('p1')
  })
})

describe('короткие стеки: анте 2, bring-in 5', () => {
  const sum = (s: TableState) => Object.values(chips(s)).reduce((a, b) => a + b)

  it('3 — bring-in вышел единицей, уравнивать остальным — полный', () => {
    let s = play(three({}, { p1: 3 }), [start('p0', upDeck(DOORS)), bringin('p1')], false)
    expect(s.hand!.log.at(-1)).toEqual({ street: 'preflop', playerId: 'p1', type: 'bringin', bet: 1, allIn: true })
    expect(s.hand).toMatchObject({ currentBet: 5, fullBet: 0 })
    s = play(s, [call('p2'), call('p0')], false)
    expect(s.hand!.seats.map((x) => x.committed)).toEqual([7, 3, 7])
    expect(sum(passTo(s, null))).toBe(2003)
    // Уравнял один — лишнее вернулось
    const one = play(play(three({}, { p1: 3 }), [start('p0', upDeck(DOORS)), bringin('p1')], false), [fold('p2'), call('p0')], false)
    expect(one.hand).toBeNull()
    expect(one.lastHand!.pots.reduce((a, p) => a + p.amount, 0)).toBe(8)
    expect(sum(one)).toBe(2003)
  })

  it('3 — «олл-ин» плательщика и есть его bring-in', () => {
    const s = play(three({}, { p1: 3 }), [start('p0', upDeck(DOORS)), allin('p1')], false)
    expect(s.hand!.log.at(-1)).toMatchObject({ type: 'bringin', bet: 1, allIn: true })
  })

  it('7 — ровно bring-in; 9 — ещё и неполный олл-ин на 7', () => {
    const s = play(three({}, { p1: 7 }), [start('p0', upDeck(DOORS)), bringin('p1')], false)
    expect(s.hand!.log.at(-1)).toMatchObject({ bet: 5, allIn: true })
    const nine = play(three({}, { p1: 9 }), [start('p0', upDeck(DOORS)), allin('p1')], false)
    expect(nine.hand!.log.at(-1)).toMatchObject({ type: 'allin', bet: 7, allIn: true })
    expect(nine.hand).toMatchObject({ currentBet: 7, raises: 0 })
    expect(play(nine, [raise('p2', 10)], false).hand!.raises).toBe(1)
  })

  it('с фишками меньше двух — bring-in нет, карты досданы до вскрытия', () => {
    for (const stacks of [{ p1: 1, p2: 2 }, { p0: 2, p1: 1, p2: 2 }] as Record<string, number>[]) {
      const t = three({}, stacks)
      const s = play(t, [start('p0', upDeck(DOORS))], false)
      expect(s.hand).toBeNull()
      const record = s.lastHand!.record!
      expect(record.log.map((e) => e.type)).toEqual(['ante', 'ante', 'ante'])
      expect(Object.values(record.shown).map((c) => c.length)).toEqual([7, 7, 7])
      expect(sum(s)).toBe(sum(t))
    }
  })
})

describe('следующие круги: первой — лучшая открытая рука', () => {
  // Открытые p0, p1, p2 к пятой улице; кто первый на четвёртой и на пятой
  const first = (game: OwnGame, open: Record<string, Card[]>, streets = ['flop', 'turn']) => {
    let s = play(newTable(Object.keys(open), own(game)), [start('p0', upDeck(open))], false)
    return streets.map((street) => {
      s = passTo(s, street)
      return toAct(s)
    })
  }

  it('пара старше старших карт, тройка — двух пар, каре — тройки', () => {
    expect(first(SEVEN, { p0: ['Ac', 'Kd', 'Qh'], p1: ['3c', '9d', '9h'], p2: ['4c', '4d', 'Js'] })).toEqual(['p2', 'p1'])
    expect(
      first(SEVEN, { p0: ['Ac', 'Ad', 'Kh', 'Ks'], p1: ['3c', '3d', '3h', '7s'], p2: ['4c', 'Jd', 'Js', '8c'] }, ['flop', 'turn', 'river']),
    ).toEqual(['p0', 'p1', 'p1'])
    expect(first(SEVEN, { p0: ['Ac', 'Ad', 'Ah', 'Ks'], p1: ['3c', '3d', '3h', '3s'] }, ['turn', 'river'])).toEqual(['p0', 'p1'])
  })

  it('стриты и флеши не считаются, кикер — считается', () => {
    expect(first(SEVEN, { p0: ['5h', '6h', '7h', '8h'], p1: ['2c', '9d', 'Js', 'Kc'] }, ['river'])).toEqual(['p1'])
    expect(first(SEVEN, { p0: ['9c', '9d', '5h'], p1: ['9h', '9s', '6h'] }, ['turn'])).toEqual(['p1'])
  })

  it('A-5 — младшая, туз младший, пара хуже; 2-7 — туз старший; хай/лоу — как старшая', () => {
    const open: Record<string, Card[]> = { p0: ['Ac', '7d', '2h'], p1: ['8c', '6d', '3h'], p2: ['4c', '4d', '2s'] }
    expect(first(RAZZ, open)).toEqual(['p0', 'p0'])
    expect(first(LOW27, open)).toEqual(['p1', 'p1'])
    expect(first(HILO, open)).toEqual(['p2', 'p2'])
  })

  it('равны — первый по кругу после кнопки', () => {
    expect(first(SEVEN, { p0: ['Ac', 'Kd'], p1: ['Ad', 'Kh'], p2: ['As', 'Kc'], p3: ['2c', '3d'] }, ['flop'])).toEqual(['p1'])
    expect(first(SEVEN, { p0: ['Ac', 'Kd'], p1: ['2c', '3d'], p2: ['3c', '4d'], p3: ['Ad', 'Kh'] }, ['flop'])).toEqual(['p3'])
  })

  it('ва-банкующий со старшей открытой рукой первым не говорит; ставить первый не обязан', () => {
    const open: Record<string, Card[]> = { p0: ['Ac', 'Ad'], p1: ['2c', '3d'], p2: ['9d', 'Kd'], p3: ['8d', '4h'] }
    let s = play(newTable(ids(4), own(SEVEN), { p0: 7 }), [start('p0', upDeck(open)), bringin('p1'), call('p2'), call('p3'), call('p0')], false)
    expect(s.hand!.seats[0].allIn).toBe(true)
    expect([s.hand!.stage, toAct(s)]).toEqual(['flop', 'p2'])
    s = play(s, [check('p2')], false)
    expect(toAct(s)).toBe('p3')
  })

  it('спасовавший не в счёт; ставка — большой блайнд на первых двух кругах и два больших дальше', () => {
    const open: Record<string, Card[]> = { p0: ['Ac', 'Ad'], p1: ['2c', '3d'], p2: ['9d', 'Kd'] }
    let s = play(three(), [start('p0', upDeck(open)), bringin('p1'), call('p2'), fold('p0')], false)
    expect(toAct(s)).toBe('p2')
    for (const size of [10, 20, 20, 20]) {
      const [a, b] = toAct(s) === 'p2' ? ['p2', 'p1'] : ['p1', 'p2']
      expect(fail(s, a, { type: 'raise', to: size + 5 })).toBe(`В фикс-лимите — ровно ${size}`)
      s = play(s, [raise(a, size), call(b)], false)
    }
    expect(s.hand).toBeNull()
  })
})

describe('вскрытие и HUD', () => {
  it('bring-in — не ставка, которая открывается первой; дополнение — ставка', () => {
    // Ходы на первом круге, дальше — ва-банк: последний круг торгов — первый
    const order = (steps: Step[], stacks: Record<string, number>) => {
      const s = play(three({}, stacks), [start('p0', upDeck(DOORS)), ...steps.slice(0, -1)], false)
      const over = structuredClone(s.hand!)
      // Последний ход кончает раздачу — порядок считаем по её журналу
      const end = play(s, steps.slice(-1), false)
      over.log = end.lastHand!.record!.log
      return showdownOrder(over)
    }
    // Короткий bring-in 1, олл-ин на 2 — уравнивание, а не ставка: первый после кнопки
    expect(order([bringin('p1'), allin('p2'), call('p0')], { p1: 3, p2: 4 })).toEqual(['p1', 'p2', 'p0'])
    expect(order([bringin('p1'), raise('p2', 10), call('p0'), call('p1')], { p1: 9, p2: 12 })).toEqual(['p2', 'p0', 'p1'])
  })

  const hudAfter = (steps: Step[], stacks: Record<string, number> = {}) =>
    finishAll(play(three({}, stacks), [start('p0', upDeck(DOORS)), ...steps], false)).hud!
  const finishAll = (s: TableState) => passTo(s, null)
  const pre = (h: NonNullable<TableState['hud']>, id: string) => [h[id].vpip, h[id].pfr]

  it('bring-in — не VPIP; уравнявший — VPIP; дополнивший — VPIP и PFR; кражи нет', () => {
    const called = hudAfter([bringin('p1'), call('p2'), fold('p0')])
    expect([pre(called, 'p1'), pre(called, 'p2'), pre(called, 'p0')]).toEqual([[0, 0], [1, 0], [0, 0]])
    const full = hudAfter([bringin('p1'), raise('p2', 10), fold('p0'), call('p1')])
    expect([pre(full, 'p1'), pre(full, 'p2')]).toEqual([[1, 0], [1, 1]])
    // Олл-ин ровно до большого блайнда — тоже дополнение
    const shove = hudAfter([bringin('p1'), allin('p2'), call('p0'), call('p1')], { p2: 12 })
    expect(pre(shove, 'p2')).toEqual([1, 1])
    const own = hudAfter([raise('p1', 10), call('p2'), fold('p0')])
    expect(pre(own, 'p1')).toEqual([1, 1])
    // Короткий bring-in: олл-ин меньше полного — уравнивание
    const short = hudAfter([bringin('p1'), allin('p2'), call('p0')], { p1: 3, p2: 4 })
    expect(pre(short, 'p2')).toEqual([1, 0])
    for (const h of [called, full, shove, own, short]) for (const c of Object.values(h)) expect([c.stealChances, c.steals]).toEqual([0, 0])
  })
})

describe.each(MODES)('«Отойду» и возврат — %s', (_, rt) => {
  const out = (from: string): Step => ({ from, msg: { type: 'sitOut', sittingOut: true } })
  const back = (from: string, how?: 'post' | 'wait'): Step => ({ from, msg: { type: 'sitOut', sittingOut: false, ...(how ? { back: how } : {}) } })
  const deck = (s: TableState) => deckFor(gameFor(s.settings)!)
  const go = (s: TableState) => play(s, [start('p0', deck(s))], rt)

  it('вернувшийся играет со следующей раздачи — без выбора и долга', () => {
    let s = go(play(newTable(ids(4), own(SEVEN)), [out('p3')], rt))
    expect(dealt(s)).toEqual(['p0', 'p1', 'p2'])
    s = finish(s, rt)
    expect(returnOwesBB(s, 'p3')).toBe(false)
    s = play(s, [back('p3')], rt)
    expect(player(s, 'p3').postBB).toBeUndefined()
    s = go(s)
    expect(dealt(s)).toEqual(ids(4))
    expect(s.hand!.log.map((e) => e.type)).toEqual(['ante', 'ante', 'ante', 'ante'])
  })

  it('отметка «Отойду перед своим BB» ждёт и не срабатывает', () => {
    let s = play(newTable(ids(3), own(SEVEN)), ids(3).map((from): Step => ({ from, msg: { type: 'sitOutBB', on: true } })), rt)
    for (let i = 0; i < 4; i++) {
      s = go(s)
      expect(dealt(s)).toEqual(ids(3))
      s = finish(s, rt)
    }
    for (const p of s.players) expect(p.sitOutBB).toBe(true)
  })

  // Батон прошлой раздачи предлагает игру, остальные — «за»
  function change(s: TableState, game: Settings['game']): TableState {
    const by = s.players.find((p) => p.seat === s.buttonSeat)!.id
    const voters = s.players.filter((p) => p.id !== by && !p.sittingOut).map((p) => p.id)
    return play(s, [{ from: by, msg: { type: 'mixPropose', game: game! } }, ...voters.map((from): Step => ({ from, msg: { type: 'mixVote', yes: true } }))], rt)
  }
  const mix = () => newTable(ids(4), own(SEVEN, { mix: true, game: 'holdem', straddle: 'optional' }))

  it('«Микс»: холдем → стад → холдем: ждавший свой BB сыграл сразу, отметки дождались холдема', () => {
    // Раздача 1 — без p3, раздача 2 — ещё и без p1
    let s = finish(go(play(mix(), [out('p3')], rt)), rt)
    s = finish(go(play(s, [out('p1')], rt)), rt)
    // p1 вернулся с «Поставить BB», p3 ждёт свой BB, p2 отметил «Отойду» и страддл
    expect([returnOwesBB(s, 'p1'), returnOwesBB(s, 'p3')]).toEqual([true, true])
    s = play(s, [back('p1', 'post'), back('p3', 'wait')], rt)
    s = play(s, [{ from: 'p2', msg: { type: 'sitOutBB', on: true } }, { from: 'p2', msg: { type: 'straddleNext', on: true } }], rt)
    s = go(change(s, SEVEN.id))
    expect(s.hand!.cards!.game.bringIn).toBe(true)
    expect(dealt(s)).toEqual(ids(4))
    expect(s.hand!.log.map((e) => e.type)).toEqual(['ante', 'ante', 'ante', 'ante'])
    expect(player(s, 'p3').sittingOut).toBe(false)
    expect(player(s, 'p3').waitBB).toBeUndefined()
    expect(player(s, 'p1').postBB).toBe(true)
    expect(player(s, 'p2')).toMatchObject({ sitOutBB: true, straddleNext: true, sittingOut: false })
    // Снова холдем: BB выпал p2 — встал; p1 на малом доставил до BB; p3 — без долга, BB его обычный
    s = go(change(finish(s, rt), 'holdem'))
    expect(dealt(s)).toEqual(['p0', 'p1', 'p3'])
    expect(s.hand!.seats.map((x) => x.bet)).toEqual([0, 10, 10])
    expect(s.hand!.log).toEqual([{ street: 'preflop', playerId: 'p1', type: 'post', bet: 10, allIn: false }])
    expect(player(s, 'p2')).toMatchObject({ sittingOut: true })
  })

  it('отметки «Поставить BB» и страддла в стаде не тратятся, в холдеме — срабатывают', () => {
    let s = mix()
    s = { ...s, settings: { ...s.settings, game: SEVEN.id }, players: s.players.map((p) => ({ ...p, postBB: true, straddleNext: true })) }
    s = go(s)
    for (const p of s.players) expect(p).toMatchObject({ postBB: true, straddleNext: true })
    s = go(change(finish(s, rt), 'holdem'))
    const n = s.hand!.seats.length
    const utg = s.hand!.seats[(s.hand!.button + 3) % n].id
    expect(s.hand!.log.filter((e) => e.type === 'post')).toHaveLength(3)
    expect(s.hand!.log.find((e) => e.type === 'straddle')).toMatchObject({ playerId: utg, bet: 20 })
    for (const p of s.players) expect(p.postBB).toBeUndefined()
  })

  it('играет один, второй ждёт BB — раздача «сама» взводится, оба в игре', () => {
    let s = finish(go(play(newTable(ids(3), own(SEVEN, { mix: true, game: 'holdem', autoStart: 'fast' })), [out('p2')], rt)), rt)
    s = play(s, [back('p2', 'wait'), out('p1')], rt)
    expect(s.nextHandAt).toBeNull()
    s = { ...s, settings: { ...s.settings, game: SEVEN.id } }
    s = play(s, [{ from: 'p0', msg: { type: 'look', felt: 'blue' } }], rt)
    expect(s.nextHandAt).toBe(3000)
    s = onTime(s, 3000, deck(s))!
    expect(dealt(s)).toEqual(['p0', 'p2'])
  })
})

describe('турнир', () => {
  const cup = (antePct: number): Partial<Settings> => ({
    sb: 10, bb: 20, startingStack: 1000, format: 'tournament', tournament: { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10, antePct },
  })

  it('анте уровня, а без него — пятая часть большого; отошедший плательщик ставит bring-in сам', () => {
    const away: Step = { from: 'p1', msg: { type: 'sitOut', sittingOut: true } }
    let s = play(three(cup(10)), [away, start('p0', upDeck(DOORS))], false)
    expect(s.hand!.ante).toBe(2)
    expect(s.hand!.log.at(-1)).toEqual({ street: 'preflop', playerId: 'p1', type: 'bringin', bet: 10, allIn: false })
    expect(toAct(s)).toBe('p2')
    // Дальше за отошедшего — как обычно: повысили — пас
    s = play(s, [raise('p2', 20), call('p0')], false)
    expect(s.hand!.log.at(-1)).toMatchObject({ playerId: 'p1', type: 'fold' })
    expect(play(three(cup(0)), [start('p0', upDeck(DOORS))], false).hand!.ante).toBe(4)
  })

  it('без фишек после раздачи — выбыл', () => {
    const t = three(cup(10))
    const s = play({ ...t, players: t.players.map((p) => (p.id === 'p0' ? p : { ...p, chips: 1 })) }, [start('p0', upDeck(DOORS))], false)
    expect(s.hand).toBeNull()
    expect(s.tournament!.out).toHaveLength(s.players.filter((p) => p.chips === 0).length)
    expect(s.players.reduce((a, p) => a + p.chips, 0)).toBe(1002)
  })
})

describe('бомб-пот', () => {
  it('взносы вместо анте, bring-in нет, второй круг начинает лучшая открытая рука', () => {
    const open: Record<string, Card[]> = { p0: ['Ac', 'Kd'], p1: ['2c', '3d'], p2: ['9d', '9c'] }
    let s = play(three({ bombPot: { bb: 2, every: 1, boards: 1 } }), [start('p0', upDeck(open))], false)
    expect(s.hand).toMatchObject({ bomb: 20, stage: 'flop', currentBet: 0, raises: 0 })
    expect(s.hand!.ante).toBeUndefined()
    expect(toAct(s)).toBe('p2')
    expect(fail(s, 'p2', { type: 'bringin' })).toBe('Bring-in сейчас не ставят')
    s = play(s, [raise('p2', 10), call('p0'), fold('p1')], false)
    s = passTo(s, null)
    expect(Object.values(chips(s)).reduce((a, b) => a + b)).toBe(3000)
    expect(s.hud!.p2.hands).toBe(0)
  })

  it('каждая раздача — бомб-пот: ждавший BB всё равно в игре', () => {
    let s = three({ bombPot: { bb: 2, every: 1, boards: 1 } })
    s = { ...s, players: s.players.map((p) => (p.id === 'p2' ? { ...p, sittingOut: true, waitBB: true, outAt: 0 } : p)) }
    s = play(s, [start('p0', upDeck(DOORS))], false)
    expect(dealt(s)).toEqual(ids(3))
  })
})

describe('фишки сходятся до последней', () => {
  // Свои случайные числа — чтобы прогон повторялся
  function random(seed: number): () => number {
    let a = seed
    return () => {
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  it.each([2, 3, 4, 5, 6, 7])('случайные ходы, %i игроков: сумма стеков та же, вложенное по записи — ушедшее из стеков', (n) => {
    const rnd = random(n * 1000)
    const pick = <T>(list: T[]): T => list[Math.floor(rnd() * list.length)]
    for (let round = 0; round < 60; round++) {
      const [sb, bb] = pick([[5, 10], [5, 10], [10, 10], [1, 1], [1, 2]])
      const game = pick([SEVEN, FIVE, RAZZ, LOW27, HILO])
      const extra: Partial<Settings> = {
        sb, bb, ante: pick([0, 0, 3]), muck: pick([undefined, 'auto' as const]), ...(rnd() < 0.15 ? { bombPot: { bb: 2, every: 1, boards: 1 } } : {}),
      }
      const stacks = Object.fromEntries(ids(n).map((id) => [id, pick([1, 2, 3, 7, 9, 12, 40, 200, 1000])]))
      let s = newTable(ids(n), own(game, extra), stacks)
      const total = Object.values(stacks).reduce((a, b) => a + b)
      const deck = [...ALL]
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1))
        ;[deck[i], deck[j]] = [deck[j], deck[i]]
      }
      s = play(s, [start('p0', deck)], false)
      let moves = 0
      while (s.hand) {
        const hand = s.hand
        const id = toAct(s)!
        const size = hand.fullBet + (hand.stage === 'preflop' || hand.stage === 'flop' ? bb : 2 * bb)
        const tries: BetAction[] = [{ type: 'call' }, { type: 'check' }, { type: 'bringin' }, { type: 'raise', to: size }, { type: 'allin' }, { type: 'fold' }]
        for (let i = tries.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1))
          ;[tries[i], tries[j]] = [tries[j], tries[i]]
        }
        const ok = tries.map((action) => handle(s, id, { v: PROTOCOL_VERSION, type: 'act', action }, 0)).find((r) => r.ok)
        if (!ok?.ok) throw new Error(`Ходить нечем: ${JSON.stringify(hand.log)}`)
        s = ok.state
        // Вдвоём повышать можно без потолка — раздача всё равно кончается фишками
        if (++moves > 400) throw new Error('Раздача не кончается')
        if (s.hand) expect(s.hand.seats.reduce((a, x) => a + x.chips + x.committed, 0)).toBe(total)
      }
      const last = s.lastHand!
      const record = last.record!
      expect(Object.values(chips(s)).reduce((a, b) => a + b)).toBe(total)
      const put = invested(record)
      const money = handMoney(last as HistoryHand)!
      for (const id of ids(n)) {
        const gone = stacks[id] - player(s, id).chips + (last.payouts[id] ?? 0)
        expect(put.get(id)).toBe(gone)
        expect(money.committed[id]).toBe(gone)
        expect(handNet(last as HistoryHand, id)).toBe(player(s, id).chips - stacks[id])
        expect(s.hud![id].net).toBe(Math.round(((player(s, id).chips - stacks[id]) * 100) / bb))
      }
      expect(money.potAt.preflop).toBe(record.log.filter((e) => e.type === 'ante').reduce((a, e) => a + e.bet, 0))
    }
  })
})
