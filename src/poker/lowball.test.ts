// Лоуболл своей игры (#390, Р-139): шкалы 2-7 и A-5 — сравнение и названия рук, описание, раздача до итога
import { describe, expect, it } from 'vitest'
import { bestHand, compareHands, HOLDEM, OMAHA, winners, type Card, type Lowball as AnyLowball, type Variant } from './cards'
import { deckFor } from './game'
import { HI_LO_DECK_ERROR, ownGameDef, ownGameError, type OwnGame } from './ownGame'
import type { Settings, TableState } from './table'
import { allin, call, check, fold, MODES, newTable, play, stackedDeck, start, type Step } from './testing'

type Lowball = Exclude<AnyLowball, 'badugi'> // бадуги (#394) — рука не из пяти карт: badugi.test.ts
const cards = (text: string): Card[] => text.split(' ')
const scale = (lowball: Lowball, from: Variant = HOLDEM): Variant => ({ ...from, lowball })
// Ровно эта пятёрка: две «из руки», три «со стола»
const five = (lowball: Lowball, text: string) => bestHand(scale(lowball), cards(text).slice(0, 2), cards(text).slice(2))

// Слева — рука лучше, справа — хуже
const BETTER: Record<Lowball, [string, string, string][]> = {
  '2-7': [
    ['7-5-4-3-2 разных мастей — против одномастной (флеш)', '7c 5d 4h 3s 2c', '7c 5c 4c 3c 2c'],
    ['7-6-5-4-2 — против 8-5-4-3-2', '7c 6d 5h 4s 2c', '8c 5d 4h 3s 2c'],
    ['7-5-4-3-2 — против 7-6-4-3-2', '7c 5d 4h 3s 2c', '7d 6c 4h 3s 2c'],
    ['K-Q-J-T-8 — против A-5-4-3-2: туз старший', 'Kc Qd Jh Ts 8c', 'Ac 5d 4h 3s 2c'],
    ['A-5-4-3-2 (не стрит) — против пары двоек', 'Ac 5d 4h 3s 2c', '2c 2d 3h 4s 5c'],
    ['A-5-4-3-2 одной масти — флеш, а не стрит-флеш: против стрит-флеша', 'Ac 5c 4c 3c 2c', '6h 5h 4h 3h 2h'],
    ['флеш со старшим королём — против A-5-4-3-2 одной масти', 'Kd 9d 8d 4d 3d', 'Ac 5c 4c 3c 2c'],
    ['A-5-4-3-2 одной масти — против фулл-хауса', 'Ac 5c 4c 3c 2c', '2c 2d 2h 3s 3c'],
    ['тройка — против 6-5-4-3-2: это стрит', 'Ac Ad Ah Ks Qc', '6c 5d 4h 3s 2c'],
    ['6-5-4-3-2 — против флеша', '6c 5d 4h 3s 2c', '7c 5c 4c 3c 2c'],
    ['6-5-4-3-2 — против A-K-Q-J-T', '6c 5d 4h 3s 2c', 'Ac Kd Qh Js Tc'],
    ['A-K-Q-J-T разных мастей — против той же одной масти', 'Ac Kd Qh Js Tc', 'Ah Kh Qh Jh Th'],
    ['пара двоек с кикером 5 — против неё же с кикером 6', '2c 2d 5h 4s 3c', '2h 2s 6h 4d 3d'],
    ['пара двоек — против пары тузов', '2c 2d Ah Ks Qc', 'Ac Ad 4h 3s 2c'],
    ['пара троек с королём — против неё же с тузом', '3c 3d Kh 5s 4c', '3h 3s Ah 5d 4d'],
    ['две пары — против тройки', 'Ac Ad Kh Ks Qc', '2c 2d 2h 4s 3c'],
    ['каре — против стрит-флеша', 'Ac Ad Ah As Kc', '6h 5h 4h 3h 2h'],
  ],
  'A-5': [
    ['7-6-5-4-2 — против 8-5-4-3-2', '7c 6d 5h 4s 2c', '8c 5d 4h 3s 2c'],
    ['A-5-4-3-2 — против K-Q-J-T-8', 'Ac 5d 4h 3s 2c', 'Kc Qd Jh Ts 8c'],
    ['A-5-4-3-2 — против пары двоек', 'Ac 5d 4h 3s 2c', '2c 2d Ah 3s 4c'],
    ['A-5-4-3-2 одной масти — против 6-4-3-2-A', 'Ac 5c 4c 3c 2c', '6c 4d 3h 2s Ad'],
    ['6-4-3-2-A — против 6-5-4-3-2', '6c 4d 3h 2s Ac', '6d 5c 4h 3s 2c'],
    ['6-5-4-3-2 — против 7-5-4-3-2', '6d 5c 4h 3s 2c', '7c 5d 4h 3s 2c'],
    ['A-K-Q-J-T: туз младший — против K-Q-J-T-2', 'Ac Kd Qh Js Tc', 'Kc Qd Jh Ts 2c'],
    ['A-K-Q-J-T — против пары тузов', 'Ac Kd Qh Js Tc', 'Ac Ad 2h 3s 4c'],
    ['пара двоек с кикером 5 — против неё же с кикером 6', '2c 2d 5h 4s 3c', '2h 2s 6h 4d 3d'],
    ['пара тузов — против пары двоек', 'Ac Ad Kh Qs Jc', '2c 2d 3h 4s 5c'],
    ['пара пятёрок: туз-кикер — против двойки-кикера', '5c 5d Kh Qs Ac', '5h 5s Kd Qd 2c'],
    ['тройки и тузы — против троек и двоек', '3c 3d Ah As Kc', '3h 3s 2h 2s 4c'],
    ['тройка тузов — против тройки двоек', 'Ac Ad Ah Ks Qc', '2c 2d 2h 4s 3c'],
    ['тройка — против фулл-хауса', 'Kc Kd Kh Qs Jc', 'Ac Ad Ah 2s 2c'],
    ['фулл-хаус — против каре', 'Kc Kd Kh Qs Qc', 'Ac Ad Ah As 2c'],
  ],
}

describe.each(['2-7', 'A-5'] as Lowball[])('лоуболл %s: сравнение', (low) => {
  it.each(BETTER[low])('%s', (_, better, worse) => {
    expect(compareHands(five(low, better), five(low, worse))).toBeGreaterThan(0)
    expect(compareHands(five(low, worse), five(low, better))).toBeLessThan(0)
  })

  it('масти не сравниваются: одинаковые ранги — ничья', () => {
    expect(compareHands(five(low, '8c 6d 4h 3s 2c'), five(low, '8d 6h 4s 3c 2d'))).toBe(0)
    expect(compareHands(five(low, '9c 9d Ah 3s 2c'), five(low, '9h 9s Ad 3c 2d'))).toBe(0)
  })
})

describe('лоуболл: лучшая пятёрка и название', () => {
  it('A-5: лучшая рука — 5-4-3-2-A, масти любые', () => {
    expect(compareHands(five('A-5', 'Ac 5c 4c 3c 2c'), five('A-5', 'Ac 5d 4h 3s 2c'))).toBe(0)
    expect(five('A-5', 'Ac 5c 4c 3c 2c').name).toBe('Лоу 5-4-3-2-A')
    // 7-5-4-3-2 разных мастей и одной — ничья: флеш не считается
    expect(compareHands(five('A-5', '7c 5d 4h 3s 2c'), five('A-5', '7c 5c 4c 3c 2c'))).toBe(0)
  })

  it('семь карт: пятёрка — без спаренной, а в 2-7 — и мимо стрита', () => {
    expect(bestHand(scale('2-7'), cards('8c 6d'), cards('8h 4s 3c 2d Kh'))).toMatchObject({ name: 'Лоу 8-6-4-3-2', category: 'high' })
    expect(bestHand(scale('A-5'), cards('Ac 8d'), cards('6h 4s 3c Ad 8h'))).toMatchObject({
      name: 'Лоу 8-6-4-3-A',
      cards: ['8d', '6h', '4s', '3c', 'Ac'],
    })
    const run = [cards('7c 6d'), cards('5h 4s 3c Kd 9h')] as const
    expect(bestHand(scale('2-7'), ...run).name).toBe('Лоу 9-6-5-4-3')
    expect(bestHand(scale('A-5'), ...run).name).toBe('Лоу 7-6-5-4-3')
  })

  it('«ровно две из руки» — и для лоуболла: стол не спасает', () => {
    const wheel = cards('Ad 2s 3h 4c 5d')
    expect(bestHand(scale('A-5', OMAHA), cards('Kc Kh Qd Qs'), wheel).name).toBe('Лоу K-Q-3-2-A')
    expect(bestHand(scale('A-5'), cards('Kc Kh'), wheel).name).toBe('Лоу 5-4-3-2-A')
  })

  it('без пары — «Лоу …»: туз в 2-7 первым, в A-5 последним; остальное — словами старшей руки', () => {
    const name = (low: Lowball, text: string) => five(low, text).name
    expect(name('2-7', 'Ac 5d 4h 3s 2c')).toBe('Лоу A-5-4-3-2')
    expect(name('A-5', 'Ac Kd Qh Js Tc')).toBe('Лоу K-Q-J-T-A')
    expect(name('2-7', '7c 7d Ah 3s 2c')).toBe('Пара, семёрки')
    expect(name('2-7', 'Ac 5c 4c 3c 2c')).toBe('Флеш, старший туз')
    expect(name('2-7', '6c 5d 4h 3s 2c')).toBe('Стрит до шестёрки')
    expect(name('2-7', '6c 5c 4c 3c 2c')).toBe('Стрит-флеш до шестёрки')
    // Туз в A-5 сравнивается как 1, а называется тузом
    expect(name('A-5', 'Ac Ad 4h 3s 2c')).toBe('Пара, тузы')
    expect(name('A-5', 'Ac Ad Kh Ks 2c')).toBe('Две пары, короли и тузы')
    expect(name('A-5', 'Ac Ad Ah 3s 2c')).toBe('Тройка, тузы')
    expect(name('A-5', '2c 2d 2h As Ac')).toBe('Фулл-хаус, двойки и тузы')
    expect(name('A-5', 'Ac Ad Ah As 2c')).toBe('Каре, тузы')
  })
})

const LOW27: OwnGame = { id: 'own-27', name: 'Холдем 2-7', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', lowball: '2-7' }
const LOWA5: OwnGame = { ...LOW27, id: 'own-a5', name: 'Холдем A-5', lowball: 'A-5' }

describe('описание своей игры: lowball', () => {
  it('2-7 и A-5 — в варианте раздачи; нет поля — старшая рука, и в варианте его нет', () => {
    expect(ownGameError(LOW27)).toBeNull()
    expect(ownGameError(LOWA5)).toBeNull()
    expect(ownGameDef(LOW27).variant).toEqual({ ...HOLDEM, lowball: '2-7' })
    expect(ownGameDef(LOWA5).variant.lowball).toBe('A-5')
    const { lowball: _l, ...plain } = LOW27
    expect(ownGameError(plain)).toBeNull()
    expect('lowball' in ownGameDef(plain).variant).toBe(false)
  })

  it('с бордами, сбросом, открытиями, картой стола с руками и любым лимитом — можно', () => {
    expect(ownGameError({ ...LOW27, boards: 5 })).toBeNull()
    expect(ownGameError({ ...LOW27, hole: 3, discard: { after: 2, count: 1 } })).toBeNull()
    expect(ownGameError({ ...LOWA5, up: 1, reveal: { after: 1, count: 1 }, flipAny: true })).toBeNull()
    expect(ownGameError({ ...LOWA5, preBoard: 1, board: [2, 1, 1], limit: 'fixed' })).toBeNull()
    expect(ownGameError({ ...LOWA5, hiLo: false, limit: 'pot' })).toBeNull()
  })

  it('с хай/лоу и его порогом, колодой 36, старшинством шорт-дека, другим значением — отказ', () => {
    const both = '„Холдем 2-7“: лоуболл — не вместе с хай/лоу: весь банк берёт одна рука'
    expect(ownGameError({ ...LOW27, hiLo: true })).toBe(both)
    expect(ownGameError({ ...LOW27, hiLo: true, lowMax: 7 })).toBe(both)
    expect(ownGameError({ ...LOW27, lowMax: 7 })).toBe('„Холдем 2-7“: квалификатор лоу — только у хай/лоу')
    expect(ownGameError({ ...LOW27, deck: 36, order: 'shortdeck' })).toBe('„Холдем 2-7“: лоуболл — только с колодой 52')
    expect(ownGameError({ ...LOW27, deck: 36, order: 'shortdeck', hiLo: true })).toBe(HI_LO_DECK_ERROR)
    expect(ownGameError({ ...LOW27, order: 'shortdeck' })).toBe('„Холдем 2-7“: лоуболл — не вместе со старшинством как в шорт-деке')
    for (const lowball of ['high', '', null, true, 27]) {
      expect(ownGameError({ ...LOW27, lowball })).toBe('„Холдем 2-7“: лоуболл — 2-7, A-5 или бадуги (старшая рука — когда не задан)')
    }
  })
})

const own = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [game], game: game.id, ...extra })

// Раздача без ставок до итога: чек, а нельзя — колл
function checkDown(state: TableState, rt: boolean): TableState {
  let s = state
  for (let i = 0; i < 200 && s.hand && s.hand.toAct !== -1; i++) {
    const seat = s.hand.seats[s.hand.toAct]
    s = play(s, [seat.bet < s.hand.currentBet ? call(seat.id) : check(seat.id)], rt)
  }
  return s
}

// Хедз-ап: кнопка p0, сдают с p1. У p1 — младшие, у p0 — короли: по старшей руке брал бы p0
const SMALL = cards('3c 4d')
const KINGS = cards('Kh Ks')
const BOARD = cards('2d 7h 9s Jc Qd')

describe.each(MODES)('стол с лоуболлом: раздача до итога (%s)', (_, rt) => {
  it.each([LOW27, LOWA5])('$name: весь банк — младшей руке; в записи — её название и пятёрка, полей хай/лоу нет', (game) => {
    const s = play(newTable(['p0', 'p1'], own(game)), [start('p0', stackedDeck([SMALL, KINGS], BOARD)), allin('p0'), call('p1')], rt)
    expect(s.lastHand!.payouts).toEqual({ p1: 2000 })
    const r = s.lastHand!.record!
    expect(r.hands).toEqual({ p1: 'Лоу 9-7-4-3-2', p0: 'Лоу Q-J-9-7-2' })
    expect(r.best!.p1).toEqual(['9s', '7h', '4d', '3c', '2d'])
    expect(r.game.variant.lowball).toBe(game.lowball)
    expect(r.split).toBeUndefined()
    expect(r.lows).toBeUndefined()
  })

  it('порога нет: лучшая рука — пара, банк всё равно берётся', () => {
    const deck = stackedDeck([cards('2c 3d'), cards('4c 4d')], cards('Kd Kh Ks Qd Qh'))
    const s = play(newTable(['p0', 'p1'], own(LOW27)), [start('p0', deck), allin('p0'), call('p1')], rt)
    expect(s.lastHand!.record!.hands).toEqual({ p1: 'Пара, дамы', p0: 'Две пары, дамы и четвёрки' })
    expect(s.lastHand!.payouts).toEqual({ p1: 2000 })
  })

  it('побочные банки: короткий с лучшей рукой берёт основной, побочный — лучшая из остальных', () => {
    // Сдают с p1 (p1, p2, p0); у p1 стек 300
    const deck = stackedDeck([SMALL, cards('3h 5s'), cards('Kh Ks')], BOARD)
    const s = play(newTable(['p0', 'p1', 'p2'], own(LOW27), { p1: 300 }), [start('p0', deck), allin('p0'), allin('p1'), call('p2')], rt)
    expect(s.lastHand!.pots).toEqual([
      { amount: 900, winners: ['p1'] },
      { amount: 1400, winners: ['p2'] },
    ])
    expect(s.lastHand!.payouts).toEqual({ p1: 900, p2: 1400 })
  })

  it.each([
    [LOW27, '7c 5d 4h 3s 2c', 'Лоу 7-5-4-3-2'],
    [LOWA5, '5c 4c 3c 2c Ac', 'Лоу 5-4-3-2-A'],
  ] as const)('$name — ничья: лучшая рука на столе, банк пополам, нечётная фишка — первому от кнопки', (game, board, name) => {
    // p1 — пас с малым 5; p0 — олл-ин 1001 (одна вернулась), p2 — колл 1000: банк 2005
    const deck = stackedDeck([cards('9c 9d'), cards('Kh Qh'), cards('Jd Jh')], cards(board))
    const t = newTable(['p0', 'p1', 'p2'], own(game), { p0: 1001 })
    const s = play(t, [start('p0', deck), allin('p0'), fold('p1'), call('p2')], rt)
    expect(s.lastHand!.record!.hands).toEqual({ p0: name, p2: name })
    expect(s.lastHand!.pots).toEqual([{ amount: 2005, winners: ['p0', 'p2'] }])
    expect(s.lastHand!.payouts).toEqual({ p2: 1003, p0: 1002 })
  })

  it('«Прогнать несколько раз»: у каждого борда — своя младшая рука', () => {
    const second = cards('3h 4s 3d 4c 8h') // у p1 — две пары, у p0 — пара троек
    const choose = (from: string): Step => ({ from, msg: { type: 'runChoice', times: 2 } })
    const deck = stackedDeck([SMALL, KINGS], [...BOARD, ...second])
    const s = play(newTable(['p0', 'p1'], own(LOW27, { maxRuns: 2 })), [start('p0', deck), allin('p0'), call('p1'), choose('p0'), choose('p1')], rt)
    const runs = s.lastHand!.record!.runs!
    expect(runs.map((r) => r.winners)).toEqual([[['p1']], [['p0']]])
    expect(runs[1].hands).toEqual({ p1: 'Две пары, четвёрки и тройки', p0: 'Пара, тройки' })
    expect(s.lastHand!.payouts).toEqual({ p0: 1000, p1: 1000 })
  })

  it('два борда: каждый — своей младшей руке', () => {
    const second = cards('3h 4s 3d 4c 8h')
    // Каждый круг кладёт карты на каждый борд по порядку
    const board = [[0, 3], [3, 4], [4, 5]].flatMap(([a, b]) => [BOARD, second].flatMap((x) => x.slice(a, b)))
    const s = play(newTable(['p0', 'p1'], own({ ...LOW27, boards: 2 })), [start('p0', stackedDeck([SMALL, KINGS], board)), allin('p0'), call('p1')], rt)
    expect(s.lastHand!.record!.runs!.map((r) => r.winners)).toEqual([[['p1']], [['p0']]])
    expect(s.lastHand!.payouts).toEqual({ p0: 1000, p1: 1000 })
  })

  it.each([3, 4, 5])('%i борда или бордов: победители каждого — по шкале, выплаты — весь банк', (boards) => {
    const game: OwnGame = { ...LOWA5, boards }
    const ids = ['p0', 'p1', 'p2', 'p3']
    // Колода через одну: руки и борды разные
    const deck = deckFor(ownGameDef(game))
    const mixed = deck.map((_, i) => deck[(i * 19) % deck.length])
    const s = checkDown(play(newTable(ids, own(game)), [start('p0', mixed)], rt), rt)
    const r = s.lastHand!.record!
    expect(r.runs).toHaveLength(boards)
    for (const run of r.runs!) {
      const hands = ids.map((id) => ({ id, cards: r.shown[id] as Card[] }))
      const best = hands.map((h) => bestHand(scale('A-5'), h.cards, run.board)).reduce((a, b) => (compareHands(b, a) > 0 ? b : a))
      expect(run.winners[0].slice().sort()).toEqual(winners(scale('A-5'), run.board, hands).sort())
      for (const id of run.winners[0]) expect(run.hands[id]).toBe(best.name)
    }
    expect(Object.values(s.lastHand!.payouts).reduce((a, b) => a + b, 0)).toBe(40)
  })

  it('«Мак сам»: обязан открыться тот, у кого рука младше уже открытой', () => {
    const show = (p1: Card[], p0: Card[]) =>
      checkDown(play(newTable(['p0', 'p1'], own(LOW27, { muck: 'auto' })), [start('p0', stackedDeck([p1, p0], BOARD))], rt), rt).lastHand!
    // Первым открывает p1 (слева от кнопки). Его рука младше — короли p0 сбрасываются без показа
    const first = show(SMALL, KINGS)
    expect(first.payouts).toEqual({ p1: 20 })
    expect(first.record!.mucked).toEqual(['p0'])
    // Короли — первыми, младшая — второй: открыты оба
    const second = show(KINGS, SMALL)
    expect(second.payouts).toEqual({ p0: 20 })
    expect(second.record!.mucked).toBeUndefined()
    expect(Object.keys(second.record!.shown).sort()).toEqual(['p0', 'p1'])
  })

  it('сброс карт по ходу: рука — из оставшихся', () => {
    const game: OwnGame = { ...LOW27, hole: 3, discard: { after: 2, count: 1 } }
    const drop = (from: string, n: number): Step => ({ from, msg: { type: 'pickCards', cards: [n] } })
    // p1 сбрасывает короля, p0 — четвёрку: остались 3-4 и две дамы
    const deck = stackedDeck([cards('Kc 3c 4d'), cards('Qh Qs 4h')], BOARD)
    const s = play(newTable(['p0', 'p1'], own(game)), [start('p0', deck), allin('p0'), call('p1'), drop('p1', 0), drop('p0', 2)], rt)
    expect(s.lastHand!.record!.hands).toEqual({ p1: 'Лоу 9-7-4-3-2', p0: 'Лоу Q-J-9-7-2' })
    expect(s.lastHand!.payouts).toEqual({ p1: 2000 })
  })
})
