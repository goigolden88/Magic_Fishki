import { describe, expect, it } from 'vitest'
import { allInOdds, random } from '../calc/allInOdds'
import { HOLDEM, OMAHA, SHORT_DECK, type Card } from './cards'
import { deckFor, HOLDEM_GAME, isDeckOf, OMAHA_GAME, SHORT_DECK_GAME, shuffle, type GameDef } from './game'
import { ownGameDef, ownGameError, ownGamesError, parseOwnGames, seatsFor, type OwnGame } from './ownGame'
import { PROTOCOL_VERSION, VERSION_ERROR, type ClientBody } from './protocol'
import type { RandomBytes } from './tokens'
import { createTable, gameFor, handle, limitFor, viewFor, type Settings, type TableState } from './table'
import { allin, call, check, fold, MODES, newTable, play, stackedDeck, start, type Step } from './testing'

// Встроенные, записанные своими играми
const OWN_HOLDEM: OwnGame = { id: 'own-holdem', name: 'Свой холдем', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }
const OWN_OMAHA: OwnGame = { ...OWN_HOLDEM, id: 'own-omaha', name: 'Своя омаха', hole: 4, fromHand: 2, limit: 'pot' }
const OWN_SHORT: OwnGame = { ...OWN_HOLDEM, id: 'own-short', name: 'Свой шорт-дек', deck: 36, order: 'shortdeck' }
const omahaOf = (hole: number): OwnGame => ({ ...OWN_OMAHA, id: `own-omaha${hole}`, name: `Омаха-${hole}`, hole })

// Одна и та же случайность для обеих колод
function bytesOf(seed: number): RandomBytes {
  const next = random(seed)
  return (b) => {
    for (let i = 0; i < b.length; i++) b[i] = Math.floor(next() * 256)
    return b
  }
}

const own = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [game], game: game.id, ...extra })

// Раздача до конца без ставок: кто ходит — чек, а если нельзя — колл
function checkDown(state: TableState, rt: boolean): TableState {
  let s = state
  for (let i = 0; i < 100 && s.hand && s.hand.toAct !== -1; i++) {
    const seat = s.hand.seats[s.hand.toAct]
    const action = seat.bet < s.hand.currentBet ? { type: 'call' as const } : { type: 'check' as const }
    s = play(s, [{ from: seat.id, msg: { type: 'act', action } }], rt)
  }
  return s
}

// Итог раздачи без мест и времени: карты, лучшие руки, банки и выплаты
const outcome = (s: TableState) => {
  const r = s.lastHand?.record
  return { board: r?.board, shown: r?.shown, hands: r?.hands, best: r?.best, pots: s.lastHand?.pots, payouts: s.lastHand?.payouts }
}

describe('своя игра: описание в GameDef', () => {
  it('холдем, омаха и шорт-дек своими играми — те же правило руки и круги, что у встроенных', () => {
    for (const [mine, builtIn] of [
      [OWN_HOLDEM, HOLDEM_GAME],
      [OWN_OMAHA, OMAHA_GAME],
      [OWN_SHORT, SHORT_DECK_GAME],
    ] as [OwnGame, GameDef][]) {
      const def = ownGameDef(mine)
      expect(def).toMatchObject({ id: mine.id, name: mine.name })
      expect(def.variant).toEqual(builtIn.variant)
      expect(def.rounds).toEqual(builtIn.rounds)
      expect(deckFor(def)).toEqual(deckFor(builtIn))
    }
    expect(ownGameDef(OWN_HOLDEM).variant).toEqual(HOLDEM)
    expect(ownGameDef(OWN_OMAHA).variant).toEqual(OMAHA)
    expect(ownGameDef(OWN_SHORT).variant).toEqual(SHORT_DECK)
  })

  it('открытые (#226): «3 карты, из них 1 открытая» — сначала закрытые по кругу, затем открытые', () => {
    const three: OwnGame = { ...OWN_HOLDEM, id: 'own-3', name: 'Три', hole: 3, up: 1 }
    expect(ownGameDef(three).rounds[0]).toEqual({ street: 'preflop', deal: [{ kind: 'hole', down: 2, up: 1 }] })
    expect(ownGameDef({ ...three, up: 0 }).rounds[0].deal).toEqual([{ kind: 'hole', down: 3, up: 0 }])
    // Хедз-ап: кнопка p0, сдача с p1 — p1, p0 по две закрытые, затем по одной открытой
    const t = newTable(['p0', 'p1'], own(three))
    const s = play(t, [start('p0', stackedDeck([['2c', '3c', '4c'], ['2d', '3d', '4d']]))], false)
    expect(s.hand?.cards?.hole).toEqual({ p1: ['2c', '3c', '4c'], p0: ['2d', '3d', '4d'] })
    expect(s.hand?.cards?.open).toEqual({ p0: [2], p1: [2] })
  })

  it.each(MODES)('сдают и считают руки так же, как встроенные: та же колода — те же карты, победители и выплаты (%s)', (_, rt) => {
    const pairs: [OwnGame, GameDef, Partial<Settings>][] = [
      [OWN_HOLDEM, HOLDEM_GAME, { game: 'holdem' }],
      [OWN_OMAHA, OMAHA_GAME, { game: 'omaha', limit: 'pot' }],
      [OWN_SHORT, SHORT_DECK_GAME, { game: 'shortdeck' }],
    ]
    for (const [mine, builtIn, settings] of pairs) {
      for (let seed = 1; seed <= 6; seed++) {
        const ids = ['p0', 'p1', 'p2', 'p3', 'p4'].slice(0, 2 + (seed % 4))
        const a = newTable(ids, { cards: 'phones', ...settings })
        const b = newTable(ids, own(mine))
        expect(limitFor(b.settings)).toBe(limitFor(a.settings))
        const deckA = shuffle(deckFor(builtIn), bytesOf(seed))
        const deckB = shuffle(deckFor(ownGameDef(mine)), bytesOf(seed))
        expect(deckB).toEqual(deckA)
        const doneA = checkDown(play(a, [start('p0', deckA)], rt), rt)
        const doneB = checkDown(play(b, [start('p0', deckB)], rt), rt)
        expect(doneB.lastHand?.record?.game).toMatchObject({ id: mine.id, name: mine.name })
        expect(outcome(doneB)).toEqual(outcome(doneA))
        expect(doneB.players).toEqual(doneA.players)
      }
    }
  })
})

describe('омаха на 5, 6 и 7 карт («ровно 2»)', () => {
  // Хедз-ап: кнопка p0, сдача — сначала p1. На столе четыре пики: у p0 одна пика (и ни одной пары со столом
  // старше четвёрок), у p1 — две двойки к двойке на столе. По правилу «любые» у p0 был бы роял-флеш
  const P0: Card[] = ['Ts', '3c', '4d', '3h', '4h', '5c', '6c']
  const P1: Card[] = ['2c', '2h', '7d', '8c', '9d', '7h', '8h']
  const BOARD: Card[] = ['As', 'Ks', 'Qs', 'Js', '2d']

  it.each([5, 6, 7])('%i карт: сдача, лучшая рука — ровно две из руки, банк — сильнейшему', (hole) => {
    const game = omahaOf(hole)
    expect(ownGameError(game)).toBeNull()
    const t = newTable(['p0', 'p1'], own(game, { maxSeats: seatsFor(game) }))
    const deck = stackedDeck([P1.slice(0, hole), P0.slice(0, hole)], BOARD)
    const dealt = play(t, [start('p0', deck)], false)
    expect(dealt.hand?.cards?.hole.p0).toEqual(P0.slice(0, hole))
    expect(dealt.hand?.cards?.hole.p1).toEqual(P1.slice(0, hole))
    expect(dealt.hand?.limit).toBe('pot')
    const done = checkDown(dealt, false)
    const record = done.lastHand?.record
    expect(record?.board).toEqual(BOARD)
    expect(record?.hands).toEqual({ p0: 'Пара, четвёрки', p1: 'Тройка, двойки' })
    expect(record?.best?.p1).toEqual(['2c', '2h', '2d', 'As', 'Ks'])
    expect(done.lastHand?.pots).toEqual([{ amount: 20, winners: ['p1'] }])
    expect(done.lastHand?.payouts).toEqual({ p1: 20 })
    expect(done.players.map((p) => p.chips)).toEqual([990, 1010])
  })

  it('с тремя игроками — два банка: основной и побочный по своим претендентам', () => {
    const game: OwnGame = { ...omahaOf(6), limit: 'nolimit' }
    // p2 — короткий стек, у него лучшая рука; основной банк — ему, побочный — p1 против p0
    const t = newTable(['p0', 'p1', 'p2'], own(game, { maxSeats: 6 }), { p2: 100 })
    const P2: Card[] = ['Kd', 'Kh', '9c', '9h', '5d', '6d'] // ровно две: KdKh + Ks — тройка королей
    // Кнопка p0; сдача с p1: p1, p2, p0
    const deck = stackedDeck([P1.slice(0, 6), P2, P0.slice(0, 6)], BOARD)
    const s = play(t, [start('p0', deck), allin('p0'), call('p1'), call('p2')], false)
    const r = checkDown(s, false)
    expect(r.lastHand?.record?.hands.p2).toBe('Тройка, короли')
    expect(r.lastHand?.pots).toEqual([
      { amount: 300, winners: ['p2'] },
      { amount: 1800, winners: ['p1'] },
    ])
    expect(r.lastHand?.payouts).toEqual({ p2: 300, p1: 1800 })
  })
})

describe('своя игра: отказы описания', () => {
  const bad = (change: Record<string, unknown>) => ownGameError({ ...OWN_OMAHA, ...change })

  it('карт на руках 1 и 8', () => {
    expect(bad({ hole: 1, fromHand: 'any' })).toBe('„Своя омаха“: карт на руках — от 2 до 7')
    expect(bad({ hole: 8 })).toBe('„Своя омаха“: карт на руках — от 2 до 7')
  })

  it('из руки «ровно 0» и «ровно 6», «ровно 3» при двух картах, «ровно 1» при трёх картах стола', () => {
    expect(bad({ fromHand: 0 })).toBe('„Своя омаха“: из руки — любые или ровно от 1 до 4')
    expect(bad({ hole: 7, fromHand: 6 })).toBe('„Своя омаха“: из руки — любые или ровно от 1 до 5')
    expect(bad({ fromHand: 1.5 })).toBe('„Своя омаха“: из руки — любые или ровно от 1 до 4')
    expect(bad({ hole: 2, fromHand: 3 })).toBe('„Своя омаха“: из руки ровно 3, а карт на руках 2')
    // bestHand берёт со стола ровно 5 − N
    expect(bad({ fromHand: 1, board: [3] })).toBe('„Своя омаха“: из руки ровно 1 — нужно карт стола 4, а их 3')
    expect(bad({ fromHand: 1, board: [3, 1] })).toBeNull()
    expect(bad({ hole: 5, fromHand: 5, board: [3] })).toBeNull()
  })

  it('карт стола 2 и 6; круг из −1 и из 4 карт; пять кругов (#391: четыре — можно)', () => {
    expect(bad({ board: [2] })).toBe('„Своя омаха“: карт стола — от 3 до 5, а не 2')
    expect(bad({ board: [3, 3] })).toBe('„Своя омаха“: карт стола — от 3 до 5, а не 6')
    expect(bad({ board: [-1, 3] })).toBe('„Своя омаха“: в круге стола — от 0 до 3 карт')
    expect(bad({ board: [4, 1] })).toBe('„Своя омаха“: в круге стола — от 0 до 3 карт')
    expect(bad({ board: [1, 1, 1, 1, 1] })).toBe('„Своя омаха“: кругов карт стола — от 1 до 4')
    expect(bad({ board: [] })).toBe('„Своя омаха“: кругов карт стола — от 1 до 4')
    expect(bad({ board: [1, 1, 1, 1] })).toBeNull()
    expect(bad({ board: [1, 1, 1] })).toBeNull()
    expect(bad({ board: [2, 3] })).toBeNull()
  })

  it('круг без карт (#335, Р-124): 0 в круге годится; кругов — 1–4 (#391), всего карт стола — 3–5', () => {
    expect(bad({ board: [3, 0, 2] })).toBeNull()
    expect(bad({ board: [0, 3] })).toBeNull()
    expect(bad({ board: [0, 0, 3] })).toBeNull()
    expect(bad({ board: [3, 2, 0] })).toBeNull()
    expect(bad({ board: [3, 0, 0] })).toBeNull()
    // Кругов — не больше четырёх и с кругом без карт
    expect(bad({ board: [3, 0, 1, 1] })).toBeNull()
    expect(bad({ board: [3, 0, 1, 0, 1] })).toBe('„Своя омаха“: кругов карт стола — от 1 до 4')
    // Всего — от 3 до 5: круг без карт карт не прибавляет. Ни одной (#391) — только если рука собирается из своих
    expect(bad({ board: [0] })).toBe('„Своя омаха“: без карт стола рука — из своих: карт на руках — не меньше 5, а не 4')
    expect(bad({ board: [2, 0] })).toBe('„Своя омаха“: карт стола — от 3 до 5, а не 2')
    expect(bad({ board: [3, 3, 0] })).toBe('„Своя омаха“: карт стола — от 3 до 5, а не 6')
    // С картой с руками (#331): 1 + 0-2-0 = 3
    expect(bad({ preBoard: 1, board: [0, 2, 0] })).toBeNull()
    expect(bad({ preBoard: 1, board: [0, 1, 0] })).toBe('„Своя омаха“: карт стола — от 3 до 5, а не 2')
    // «Ровно N» — со стола 5 − N, круг без карт не в счёт
    expect(bad({ hole: 4, fromHand: 2, board: [3, 0] })).toBeNull()
    expect(bad({ hole: 4, fromHand: 1, board: [3, 0] })).toBe('„Своя омаха“: из руки ровно 1 — нужно карт стола 4, а их 3')
    expect(bad({ hole: 4, fromHand: 1, board: [3, 0, 1] })).toBeNull()
    expect(ownGameDef({ ...OWN_HOLDEM, board: [3, 0, 2] }).rounds.slice(1)).toEqual([
      { street: 'flop', deal: [{ kind: 'board', count: 3 }] },
      { street: 'turn', deal: [{ kind: 'board', count: 0 }] },
      { street: 'river', deal: [{ kind: 'board', count: 2 }] },
    ])
    expect(seatsFor({ ...OWN_OMAHA, hole: 7, board: [3, 0, 2] })).toBe(6)
  })

  it('открытых (#226): меньше 0, не меньше карт на руках, не целое — отказ; 0 и нет поля — годится', () => {
    expect(bad({ up: -1 })).toBe('„Своя омаха“: открытых карт — от 0 до 3, хотя бы одна закрытая')
    expect(bad({ up: 4 })).toBe('„Своя омаха“: открытых карт — от 0 до 3, хотя бы одна закрытая')
    expect(bad({ up: 5 })).toBe('„Своя омаха“: открытых карт — от 0 до 3, хотя бы одна закрытая')
    expect(bad({ up: 1.5 })).toBe('„Своя омаха“: открытых карт — от 0 до 3, хотя бы одна закрытая')
    expect(bad({ up: '1' })).toBe('„Своя омаха“: открытых карт — от 0 до 3, хотя бы одна закрытая')
    expect(bad({ up: null })).toBe('„Своя омаха“: открытых карт — от 0 до 3, хотя бы одна закрытая')
    expect(bad({ up: 0 })).toBeNull()
    expect(bad({ up: 3 })).toBeNull()
    expect(ownGameError(OWN_OMAHA)).toBeNull()
  })

  it('квалификатор лоу (#331): 7, 9 и «без» — только у хай/лоу; 8 — без поля; другое — отказ', () => {
    const hiLo = (change: Record<string, unknown>) => bad({ hiLo: true, ...change })
    expect(hiLo({ lowMax: 7 })).toBeNull()
    expect(hiLo({ lowMax: 9 })).toBeNull()
    expect(hiLo({ lowMax: null })).toBeNull()
    expect(hiLo({})).toBeNull()
    for (const lowMax of [8, 6, 10, '9', 9.5, false]) expect(hiLo({ lowMax })).toBe('„Своя омаха“: квалификатор лоу — без, 7, 8 или 9 (8 — когда не задан)')
    expect(bad({ lowMax: 9 })).toBe('„Своя омаха“: квалификатор лоу — только у хай/лоу')
    expect(bad({ hiLo: false, lowMax: null })).toBe('„Своя омаха“: квалификатор лоу — только у хай/лоу')
  })

  it('карта стола с руками (#331): 0 и 1 — годится, 2, −1, не целое — отказ; всего карт стола — с ней', () => {
    expect(bad({ preBoard: 1, board: [2, 1, 1] })).toBeNull()
    expect(bad({ preBoard: 0 })).toBeNull()
    for (const preBoard of [2, -1, 0.5, '1', null]) expect(bad({ preBoard })).toBe('„Своя омаха“: карт стола с руками — от 0 до 1')
    // Всего — от 3 до 5, считая карту с руками
    expect(bad({ preBoard: 1 })).toBe('„Своя омаха“: карт стола — от 3 до 5, а не 6')
    expect(bad({ preBoard: 1, board: [3, 1] })).toBeNull()
    expect(bad({ preBoard: 1, board: [1] })).toBe('„Своя омаха“: карт стола — от 3 до 5, а не 2')
    // «Ровно N» — тоже считая её: ровно 2 из руки — со стола 3 (1 с руками + 2)
    expect(bad({ preBoard: 1, board: [1, 1], fromHand: 2 })).toBeNull()
    expect(bad({ preBoard: 1, board: [1, 1], fromHand: 1 })).toBe('„Своя омаха“: из руки ровно 1 — нужно карт стола 4, а их 3')
  })

  it('борды (#336, Р-125): 2–5 — годится; 1 — без поля; 0, 6, не целое — отказ; мест меньше двух — отказ', () => {
    for (const boards of [2, 3, 4, 5]) expect(bad({ boards })).toBeNull()
    for (const boards of [1, 0, 6, -2, 2.5, '2', null]) expect(bad({ boards })).toBe('„Своя омаха“: бордов — от 2 до 5 (1 — когда не задано)')
    expect(ownGameDef({ ...OWN_OMAHA, boards: 3 }).boards).toBe(3)
    expect('boards' in ownGameDef(OWN_OMAHA)).toBe(false)
    // Колода 36, 7 карт на руках, 5 бордов по 5 карт: ⌊(36 − 25) / 7⌋ = 1 место
    expect(bad({ deck: 36, order: 'shortdeck', hole: 7, boards: 5 })).toBe('„Своя омаха“: на 2 игроков с 5 бордами карт не хватит')
    expect(bad({ deck: 36, order: 'shortdeck', hole: 5, boards: 5 })).toBeNull()
    expect(parseOwnGames([{ ...OWN_OMAHA, boards: 2 }])).toEqual([{ ...OWN_OMAHA, boards: 2 }])
  })

  it('открыть свои (#340, Р-127): после круга 1…кругов − 1, открыть 1…закрытых; иначе — отказ; шаг flip — в начале следующего круга', () => {
    // Своя омаха: 4 карты на руках, кругов торгов 4
    for (const after of [1, 2, 3]) for (const count of [1, 4]) expect(bad({ reveal: { after, count } })).toBeNull()
    for (const after of [0, 4, 1.5, '1', null]) {
      expect(bad({ reveal: { after, count: 1 } })).toBe('„Своя омаха“: открыть свои — после круга торгов от 1 до 3')
    }
    for (const count of [0, 5, 2.5, null]) expect(bad({ reveal: { after: 1, count } })).toBe('„Своя омаха“: открыть свои — от 1 до 4 закрытых карт')
    // Открытые по описанию (#226) — не в счёт: закрытых 4 − 1
    expect(bad({ up: 1, reveal: { after: 1, count: 4 } })).toBe('„Своя омаха“: открыть свои — от 1 до 3 закрытых карт')
    // Круг без карт стола (#335) — тоже круг торгов: кругов стола два — после 1 или 2
    expect(bad({ board: [3, 2], reveal: { after: 3, count: 1 } })).toBe('„Своя омаха“: открыть свои — после круга торгов от 1 до 2')
    for (const reveal of [null, 1, [], { after: 1, count: 1, extra: 1 }]) {
      expect(bad({ reveal })).toBe('„Своя омаха“: открыть свои — после какого круга и сколько карт')
    }
    // Описание раздачи: flip — первым шагом круга после круга торгов after, до его карт стола
    const def = ownGameDef({ ...OWN_OMAHA, reveal: { after: 2, count: 3 } })
    expect(def.rounds.map((r) => r.deal)).toEqual([
      [{ kind: 'hole', down: 4, up: 0 }],
      [{ kind: 'board', count: 3 }],
      [{ kind: 'flip', count: 3 }, { kind: 'board', count: 1 }],
      [{ kind: 'board', count: 1 }],
    ])
    expect(parseOwnGames([{ ...OWN_OMAHA, reveal: { after: 1, count: 1 } }])).toEqual([{ ...OWN_OMAHA, reveal: { after: 1, count: 1 } }])
  })

  it('открыть по желанию (#341, Р-127): true — годится, вместе с обязательным тоже; «нельзя» — без поля; в описании раздачи — flipAny', () => {
    expect(bad({ flipAny: true })).toBeNull()
    expect(bad({ flipAny: true, reveal: { after: 1, count: 1 } })).toBeNull()
    for (const flipAny of [false, 1, 'да', null]) expect(bad({ flipAny })).toBe('„Своя омаха“: открыть по желанию — да или без поля')
    expect(ownGameDef({ ...OWN_OMAHA, flipAny: true }).flipAny).toBe(true)
    expect('flipAny' in ownGameDef(OWN_OMAHA)).toBe(false)
    expect(parseOwnGames([{ ...OWN_OMAHA, flipAny: true }])).toEqual([{ ...OWN_OMAHA, flipAny: true }])
  })

  it('сброс (#388): границы и запреты — каждый отказ своей строкой; шаг discard — первым в круге; мест — как без сброса', () => {
    // Своя омаха: 4 карты, ровно 2 из руки, кругов торгов 4
    for (const after of [1, 2, 3]) for (const count of [1, 2]) expect(bad({ discard: { after, count } })).toBeNull()
    for (const after of [0, 4, 1.5, '1', null]) {
      expect(bad({ discard: { after, count: 1 } })).toBe('„Своя омаха“: сброс — после круга торгов от 1 до 3')
    }
    expect(bad({ board: [3, 2], discard: { after: 3, count: 1 } })).toBe('„Своя омаха“: сброс — после круга торгов от 1 до 2')
    for (const count of [0, -1, 1.5, '1', null]) expect(bad({ discard: { after: 1, count } })).toBe('„Своя омаха“: сброс — хотя бы одна карта')
    // Открытые по описанию сбросить нельзя: закрытых 4 − 2
    expect(bad({ up: 2, discard: { after: 1, count: 3 } })).toBe('„Своя омаха“: сбросить можно только закрытые карты — не больше 2')
    expect(bad({ discard: { after: 1, count: 3 } })).toBe('„Своя омаха“: из руки ровно 2, а после сброса на руках останется 1')
    const any = { fromHand: 'any' }
    expect(bad({ ...any, discard: { after: 1, count: 2 } })).toBeNull()
    expect(bad({ ...any, discard: { after: 1, count: 3 } })).toBe('„Своя омаха“: после сброса на руках — не меньше 2 карт, а останется 1')
    expect(bad({ ...any, board: [3], discard: { after: 1, count: 3 } })).toBe('„Своя омаха“: после сброса на руках 1 и на столе 3 — на руку из 5 карт не хватит')
    const discard = { after: 1, count: 1 }
    expect(bad({ discard, reveal: { after: 2, count: 1 } })).toBe('„Своя омаха“: сброс — не вместе с «открыть свои»')
    expect(bad({ discard, flipAny: true })).toBe('„Своя омаха“: сброс — не вместе с «открыть по желанию»')
    for (const x of [null, 1, [], { ...discard, extra: 1 }]) expect(bad({ discard: x })).toBe('„Своя омаха“: сброс — после какого круга и сколько карт')
    // С остальным конструктором — можно
    expect(bad({ discard, up: 1, hiLo: true, boards: 2, preBoard: 1, board: [2, 1, 1] })).toBeNull()
    for (const limit of ['nolimit', 'pot', 'fixed']) expect(bad({ discard, limit })).toBeNull()
    expect(bad({ discard, deck: 36, order: 'shortdeck' })).toBeNull()

    const game: OwnGame = { ...OWN_OMAHA, discard: { after: 2, count: 2 } }
    expect(ownGameDef(game).rounds.map((r) => r.deal)).toEqual([
      [{ kind: 'hole', down: 4, up: 0 }],
      [{ kind: 'board', count: 3 }],
      [{ kind: 'discard', count: 2 }, { kind: 'board', count: 1 }],
      [{ kind: 'board', count: 1 }],
    ])
    expect(seatsFor({ ...game, hole: 7 })).toBe(seatsFor({ ...OWN_OMAHA, hole: 7 }))
    expect(parseOwnGames([game])).toEqual([game])
  })

  it('старое описание без новых полей — годится и даёт прежний GameDef', () => {
    expect(ownGameError(OWN_OMAHA)).toBeNull()
    expect(parseOwnGames([OWN_OMAHA])).toEqual([OWN_OMAHA])
    expect(ownGameDef(OWN_OMAHA).rounds).toEqual(OMAHA_GAME.rounds)
    expect('lowMax' in ownGameDef({ ...OWN_OMAHA, hiLo: true }).variant).toBe(false)
  })

  it('название пустое, из пробелов, длиннее 24 знаков', () => {
    expect(bad({ name: '' })).toBe('У своей игры нет названия')
    expect(bad({ name: '   ' })).toBe('У своей игры нет названия')
    expect(bad({ name: 'О'.repeat(25) })).toBe('Название своей игры — не длиннее 24 знаков')
    expect(bad({ name: 'О'.repeat(24) })).toBeNull()
    expect(bad({ name: 7 })).toBe('У своей игры нет названия')
  })

  it('колода 40, лимит не тот, старшинство не то', () => {
    expect(bad({ deck: 40 })).toBe('„Своя омаха“: колода — 52 или 36 карт')
    expect(bad({ limit: 'spread' })).toBe('„Своя омаха“: лимит — без лимита, пот-лимит или фикс-лимит')
    expect(ownGameError({ ...OWN_OMAHA, limit: 'fixed' })).toBeNull()
    expect(bad({ order: 'lowball' })).toBe('„Своя омаха“: старшинство — обычное или как в шорт-деке')
  })

  it('лишние и битые поля, id без приставки', () => {
    expect(bad({ flip: 1 })).toBe('В описании своей игры лишнее поле «flip»')
    expect(bad({ hole: '4' })).toBe('„Своя омаха“: карт на руках — от 2 до 7')
    expect(bad({ board: '3,1,1' })).toBe('„Своя омаха“: кругов карт стола — от 1 до 4')
    expect(bad({ board: [3, '1', 1] })).toBe('„Своя омаха“: в круге стола — от 0 до 3 карт')
    expect(ownGameError(null)).toBe('Своя игра — не описание игры')
    expect(ownGameError([OWN_OMAHA])).toBe('Своя игра — не описание игры')
    expect(bad({ id: 'omaha6' })).toBe('Своя игра без верного id')
    expect(bad({ id: 'omaha' })).toBe('Своя игра без верного id')
    expect(bad({ id: 'own-' })).toBe('Своя игра без верного id')
    expect(bad({ id: undefined })).toBe('Своя игра без верного id')
  })

  it('из памяти и копии: битые и повторы — мимо, не список — пусто', () => {
    expect(parseOwnGames([OWN_OMAHA, { ...OWN_OMAHA, hole: 9 }, OWN_HOLDEM, { ...OWN_OMAHA, name: 'Повтор' }])).toEqual([OWN_OMAHA, OWN_HOLDEM])
    expect(parseOwnGames('битое')).toEqual([])
    expect(parseOwnGames(null)).toEqual([])
  })
})

describe('своя игра: версия протокола', () => {
  it('19 — старое приложение (18) за стол не пускают: «обновите приложение»', () => {
    expect(PROTOCOL_VERSION).toBeGreaterThanOrEqual(19) // свои игры — с версии 19; 20 — страддл (#222)
    const r = handle(newTable(['p0', 'p1'], own(OWN_HOLDEM)), 'p0', { v: 18, type: 'start' }, 0, deckFor(HOLDEM_GAME))
    expect(r).toEqual({ ok: false, error: VERSION_ERROR })
  })
})

describe('своя игра: места за столом', () => {
  it('меньшее из 10 и ⌊(колода − карты стола) / карт на руках⌋', () => {
    expect(seatsFor(omahaOf(7))).toBe(6)
    expect(seatsFor({ ...omahaOf(5), deck: 36 })).toBe(6)
    expect(seatsFor({ ...omahaOf(7), deck: 36 })).toBe(4)
    expect(seatsFor(OWN_HOLDEM)).toBe(10)
    expect(seatsFor(OWN_OMAHA)).toBe(10)
    expect(seatsFor(OWN_SHORT)).toBe(10)
    // Карта стола с руками (#331) — тоже карта стола: 7 на руках, стол 1 + 2-1-1 → ⌊(52 − 5) / 7⌋ = 6
    expect(seatsFor({ ...omahaOf(7), preBoard: 1, board: [2, 1, 1] })).toBe(6)
    // 36 карт, 4 на руках: стол 3-1 → ⌊32 / 4⌋ = 8; с картой с руками 1 + 3-1 → ⌊31 / 4⌋ = 7
    expect(seatsFor({ ...omahaOf(4), deck: 36, board: [3, 1] })).toBe(8)
    expect(seatsFor({ ...omahaOf(4), deck: 36, preBoard: 1, board: [3, 1] })).toBe(7)
    // Борды (#336): карты стола × борды. Омаха-6 с 3 бордами: ⌊(52 − 15) / 6⌋ = 6; холдем с 5 бордами: ⌊27 / 2⌋ → 10
    expect(seatsFor({ ...omahaOf(6), boards: 3 })).toBe(6)
    expect(seatsFor({ ...OWN_HOLDEM, boards: 5 })).toBe(10)
    expect(seatsFor({ ...omahaOf(7), boards: 2 })).toBe(6)
    expect(seatsFor({ ...omahaOf(7), boards: 3 })).toBe(5)
  })

  it('стол, где мест больше, чем хватит карт на любую его свою игру, — отказ', () => {
    const omaha7 = omahaOf(7)
    expect(createTable('h', 'H', own(omaha7, { maxSeats: 9 }), 0)).toEqual({
      ok: false,
      error: '„Омаха-7“: за столом не больше 6 — карт на всех не хватит',
    })
    expect(createTable('h', 'H', own(omaha7, { maxSeats: 6 }), 0).ok).toBe(true)
    // И когда эта игра — не текущая, а одна из своих для «Микса»
    expect(createTable('h', 'H', { cards: 'phones', mix: true, maxSeats: 7, games: [OWN_HOLDEM, omaha7] }, 0)).toMatchObject({ ok: false })
    expect(ownGamesError([OWN_HOLDEM, omaha7], 6)).toBeNull()
    // «Программа вечера» (#421) — места не проверяются, остальное — да
    expect(ownGamesError([OWN_HOLDEM, omaha7], null)).toBeNull()
    expect(ownGamesError([omaha7, omaha7], null)).toMatch(/дважды$/)
  })
})

describe.each(MODES)('стол со своими играми (%s)', (_, rt) => {
  const refuse = (s: TableState, from: string, body: ClientBody, deck?: Card[]) => {
    const r = handle(s, from, { ...body, v: PROTOCOL_VERSION }, 0, deck)
    return r.ok ? null : r.error
  }
  const created = (settings: Partial<Settings>) => {
    const r = createTable('h', 'H', settings, 0)
    return r.ok ? null : r.error
  }

  it('settings.games — до восьми, id без повторов; game — встроенная или своя игра стола; своя — только на телефонах', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ ...OWN_HOLDEM, id: `own-g${i}` }) as OwnGame)
    expect(created({ cards: 'phones', games: many.slice(0, 8) })).toBeNull()
    expect(created({ cards: 'phones', games: many })).toBe('Своих игр за столом — не больше 8')
    expect(created({ cards: 'phones', games: [OWN_HOLDEM, { ...OWN_OMAHA, id: OWN_HOLDEM.id }] })).toBe('Своя игра „Своя омаха“ — дважды')
    expect(created({ cards: 'phones', games: [{ ...OWN_HOLDEM, hole: 8 }] })).toBe('„Свой холдем“: карт на руках — от 2 до 7')
    expect(created({ cards: 'phones', games: 'нет' as never })).toBe('Свои игры — списком')
    expect(created({ cards: 'phones', game: 'own-nope', games: [OWN_HOLDEM] })).toBe('Такой своей игры за этим столом нет')
    expect(created({ cards: 'phones', game: 'own-nope' })).toBe('Такой своей игры за этим столом нет')
    expect(created({ ...own(OWN_HOLDEM), cards: 'live' })).toBe('Свои игры — только с картами на телефонах')
    expect(created({ cards: 'live', game: OWN_HOLDEM.id })).toBe('Своя игра — только с картами на телефонах')
    expect(created({ cards: 'live', games: [] })).toBeNull()
    expect(created({ cards: 'phones', game: 'stud' as never })).toBe('Игра — холдем, омаха или шорт-дек')
  })

  it('старые столы без games — как раньше: холдем, омаха — пот-лимит, шорт-дек — без лимита', () => {
    expect(gameFor(newTable(['p0', 'p1'], { cards: 'phones' }).settings)).toBe(HOLDEM_GAME)
    expect(gameFor(newTable(['p0', 'p1'], { cards: 'phones', game: 'omaha' }).settings)).toBe(OMAHA_GAME)
    expect(limitFor({ ...newTable(['p0', 'p1'], { game: 'omaha' }).settings })).toBe('pot')
    expect(limitFor({ ...newTable(['p0', 'p1'], { game: 'shortdeck' }).settings })).toBe('nolimit')
    expect(gameFor(newTable(['p0', 'p1']).settings)).toBeNull()
  })

  it('раздача своей игры: колода 36, круги стола 1-2-2, лимит из описания', () => {
    const game: OwnGame = { id: 'own-odd', name: 'Чудная', hole: 3, fromHand: 'any', deck: 36, order: 'shortdeck', board: [1, 2, 2], limit: 'pot' }
    const t = newTable(['p0', 'p1', 'p2'], own(game))
    const def = gameFor(t.settings)!
    expect(def).toEqual(ownGameDef(game))
    expect(limitFor(t.settings)).toBe('pot')
    expect(refuse(t, 'p0', { type: 'start' }, deckFor(HOLDEM_GAME))).toBe('Нет колоды — раздача не начата')
    const deck = shuffle(deckFor(def), bytesOf(7))
    expect(isDeckOf(def, deck)).toBe(true)
    let s = play(t, [start('p0', deck)], rt)
    expect(s.hand?.limit).toBe('pot')
    expect(s.hand?.cards?.hole.p0).toHaveLength(3)
    expect(s.hand?.cards?.board).toEqual([])
    // Префлоп: p0 (кнопка) — колл, p1 — колл, p2 — чек; на «флопе» — одна карта
    s = play(s, [call('p0'), call('p1'), { from: 'p2', msg: { type: 'act', action: { type: 'check' } } }], rt)
    expect(s.hand?.stage).toBe('flop')
    expect(s.hand?.cards?.board).toHaveLength(1)
    const done = checkDown(s, rt)
    expect(done.lastHand?.record?.board).toHaveLength(5)
    expect(done.lastHand?.record?.game.rounds.map((r) => r.street)).toEqual(['preflop', 'flop', 'turn', 'river'])
    expect(Object.values(done.lastHand?.payouts ?? {}).reduce((a, b) => a + b, 0)).toBe(30)
  })

  it('фикс-лимит (#333): лимит раздачи — из описания своей игры; рейз — ровно размер круга', () => {
    const game: OwnGame = { ...OWN_HOLDEM, id: 'own-fix', name: 'Холдем фикс', limit: 'fixed' }
    const t = newTable(['p0', 'p1', 'p2'], own(game))
    expect(limitFor(t.settings)).toBe('fixed')
    const s = play(t, [start('p0', shuffle(deckFor(ownGameDef(game)), bytesOf(3)))], rt)
    expect(s.hand?.limit).toBe('fixed')
    // Блайнды 5/10, до флопа — малая ставка: рейз ровно до 20
    expect(refuse(s, 'p0', { type: 'act', action: { type: 'raise', to: 50 } })).toBe('В фикс-лимите — ровно 20')
    expect(play(s, [{ from: 'p0', msg: { type: 'act', action: { type: 'raise', to: 20 } } }], rt).hand?.currentBet).toBe(20)
  })

  it('карта стола с руками (#331, «Куршевель»): сдаётся после рук, видна всем до первого хода; торги и делёж — как прежде', () => {
    const game: OwnGame = { id: 'own-k', name: 'Куршевель', hole: 5, fromHand: 2, deck: 52, order: 'standard', preBoard: 1, board: [2, 1, 1], limit: 'pot' }
    expect(ownGameDef(game).rounds).toEqual([
      { street: 'preflop', deal: [{ kind: 'hole', down: 5, up: 0 }, { kind: 'board', count: 1 }] },
      { street: 'flop', deal: [{ kind: 'board', count: 2 }] },
      { street: 'turn', deal: [{ kind: 'board', count: 1 }] },
      { street: 'river', deal: [{ kind: 'board', count: 1 }] },
    ])
    // Хедз-ап: кнопка p0, сдача с p1. У p1 — короли (тройка с королём стола), у p0 — дамы
    const P1: Card[] = ['Kc', 'Kd', 'Ah', '2h', '9s']
    const P0: Card[] = ['Qc', 'Qd', 'Jc', 'Jd', 'Ts']
    const BOARD: Card[] = ['Ks', '7c', '3d', '8h', '4s']
    const t = newTable(['p0', 'p1'], own(game, { maxSeats: seatsFor(game) }))
    let s = play(t, [start('p0', stackedDeck([P1, P0], BOARD))], rt)
    expect(s.hand?.cards?.hole).toEqual({ p1: P1, p0: P0 })
    expect(s.hand?.stage).toBe('preflop')
    expect(s.hand?.log).toEqual([])
    expect(s.hand?.cards?.board).toEqual(['Ks'])
    // Видна всем: и игрокам, и зрителю
    expect(viewFor(s, 'p0').hand?.cards?.board).toEqual(['Ks'])
    expect(viewFor(s, null).hand?.cards?.board).toEqual(['Ks'])
    s = play(s, [call('p0'), check('p1')], rt)
    expect(s.hand?.stage).toBe('flop')
    expect(s.hand?.cards?.board).toEqual(['Ks', '7c', '3d'])
    const done = checkDown(s, rt)
    const record = done.lastHand?.record
    expect(record?.board).toEqual(BOARD)
    expect(record?.hands).toEqual({ p1: 'Тройка, короли', p0: 'Пара, дамы' })
    expect(done.lastHand?.payouts).toEqual({ p1: 20 })
  })

  it('«Прогнать несколько раз» (Р-58) — по описанию своей игры: каждый борд своей длины', () => {
    const game: OwnGame = { ...omahaOf(5), id: 'own-two', name: 'Два круга', board: [3, 2], limit: 'nolimit' }
    const t = newTable(['p0', 'p1'], own(game, { maxRuns: 2, maxSeats: 6 }))
    const choose = (from: string): Step => ({ from, msg: { type: 'runChoice', times: 2 } })
    const s = play(t, [start('p0', shuffle(deckFor(ownGameDef(game)), bytesOf(3))), allin('p0'), call('p1'), choose('p0'), choose('p1')], rt)
    const runs = s.lastHand?.record?.runs
    expect(runs).toHaveLength(2)
    for (const r of runs ?? []) expect(r.board).toHaveLength(5)
    expect(Object.values(s.lastHand?.payouts ?? {}).reduce((a, b) => a + b, 0)).toBe(2000)
  })

  describe('круг торгов без новых карт (#335, Р-124): «Холдем с паузой», стол 3-0-2', () => {
    const pause: OwnGame = { ...OWN_HOLDEM, id: 'own-pause', name: 'Холдем с паузой', board: [3, 0, 2] }
    // Хедз-ап: кнопка p0, сдача с p1. У p1 — тройка королей, у p0 — пара дам
    const P1: Card[] = ['Kc', 'Kd']
    const P0: Card[] = ['Qc', 'Qd']
    const BOARD: Card[] = ['Ks', '7c', '3d', '8h', '4s']
    const deck = () => stackedDeck([P1, P0], BOARD)
    const flop = (settings: Partial<Settings> = {}) =>
      play(newTable(['p0', 'p1'], own(pause, settings)), [start('p0', deck()), call('p0'), check('p1')], rt)

    it('после флопа — торги без новых карт, затем две карты; банк — сильнейшему', () => {
      let s = flop()
      expect(s.hand?.stage).toBe('flop')
      expect(s.hand?.cards?.board).toEqual(BOARD.slice(0, 3))
      s = play(s, [check('p1'), check('p0')], rt)
      // Тёрн — круг торгов, а карт не прибавилось
      expect(s.hand?.stage).toBe('turn')
      expect(s.hand?.cards?.board).toEqual(BOARD.slice(0, 3))
      expect(s.hand?.toAct).not.toBe(-1)
      s = play(s, [{ from: 'p1', msg: { type: 'act', action: { type: 'raise', to: 20 } } }, call('p0')], rt)
      expect(s.hand?.stage).toBe('river')
      expect(s.hand?.cards?.board).toEqual(BOARD)
      const done = checkDown(s, rt)
      const record = done.lastHand?.record
      expect(record?.board).toEqual(BOARD)
      expect(record?.log.filter((e) => e.street === 'turn').map((e) => e.type)).toEqual(['raise', 'call'])
      expect(record?.hands).toEqual({ p1: 'Тройка, короли', p0: 'Пара, дамы' })
      expect(done.lastHand?.payouts).toEqual({ p1: 60 })
    })

    it('пас на круге без карт — «Докрутить борд» показывает две карты ривера', () => {
      const s = play(flop(), [check('p1'), check('p0'), { from: 'p1', msg: { type: 'act', action: { type: 'raise', to: 20 } } }, fold('p0')], rt)
      expect(s.hand).toBeNull()
      expect(s.lastHand?.record?.board).toEqual(BOARD.slice(0, 3))
      expect(s.lastHand?.runout).toEqual(BOARD.slice(3))
    })

    it('олл-ин на флопе, до круга без карт: стол досдаётся до конца, шансы на ва-банке — с флопа', () => {
      const s = play(flop(), [allin('p1'), call('p0')], rt)
      const record = s.lastHand?.record
      expect(record?.board).toEqual(BOARD)
      expect(record?.hands).toEqual({ p1: 'Тройка, короли', p0: 'Пара, дамы' })
      expect(s.lastHand?.payouts).toEqual({ p1: 2000 })
      const odds = allInOdds(record!)
      expect(odds?.street).toBe('flop')
      expect(odds?.players.map((p) => p.id)).toEqual(['p0', 'p1'])
    })

    it('олл-ин на самом круге без карт — досдаётся ривер', () => {
      const s = play(flop(), [check('p1'), check('p0'), allin('p1'), call('p0')], rt)
      expect(s.lastHand?.record?.board).toEqual(BOARD)
      expect(allInOdds(s.lastHand!.record!)?.street).toBe('turn')
    })

    it('«Прогнать несколько раз» (Р-58) с флопа: у каждого борда флоп общий и свои две карты', () => {
      const choose = (from: string): Step => ({ from, msg: { type: 'runChoice', times: 2 } })
      const s = play(flop({ maxRuns: 2 }), [allin('p1'), call('p0'), choose('p0'), choose('p1')], rt)
      const runs = s.lastHand?.record?.runs
      expect(runs).toHaveLength(2)
      for (const r of runs ?? []) {
        expect(r.board).toHaveLength(5)
        expect(r.board.slice(0, 3)).toEqual(BOARD.slice(0, 3))
      }
      expect(Object.values(s.lastHand?.payouts ?? {}).reduce((a, b) => a + b, 0)).toBe(2000)
    })

    it('круг без карт — последним (3-2-0): олл-ин на тёрне — стол полный, прогнать больше одного раза нечего', () => {
      const last: OwnGame = { ...pause, id: 'own-last', board: [3, 2, 0] }
      const t = newTable(['p0', 'p1'], own(last, { maxRuns: 2 }))
      let s = play(t, [start('p0', deck()), call('p0'), check('p1'), check('p1'), check('p0')], rt)
      expect(s.hand?.stage).toBe('turn')
      expect(s.hand?.cards?.board).toEqual(BOARD)
      s = play(s, [allin('p1'), call('p0')], rt)
      expect(s.runVote).toBeNull()
      expect(s.lastHand?.record?.runs).toBeUndefined()
      expect(s.lastHand?.record?.board).toEqual(BOARD)
      expect(s.lastHand?.payouts).toEqual({ p1: 2000 })
    })
  })

  it('«Микс» (Р-57): батон предлагает свою игру стола; чужой id — отказ; после смены — её колода и лимит', () => {
    const omaha6 = omahaOf(6)
    const t = newTable(['p0', 'p1', 'p2', 'p3'], { cards: 'phones', mix: true, games: [OWN_HOLDEM, omaha6], maxSeats: 6 })
    const after = play(t, [start('p0', deckFor(HOLDEM_GAME)), fold('p3'), fold('p0'), fold('p1')], rt)
    expect(refuse(after, 'p0', { type: 'mixPropose', game: 'own-other' })).toBe('Такой своей игры за этим столом нет')
    const vote = (from: string): Step => ({ from, msg: { type: 'mixVote', yes: true } })
    const changed = play(after, [{ from: 'p0', msg: { type: 'mixPropose', game: omaha6.id } }, vote('p1'), vote('p2'), vote('p3')], rt)
    expect(changed.mixResult).toMatchObject({ from: 'holdem', game: omaha6.id, changed: true })
    expect(changed.settings.game).toBe(omaha6.id)
    expect(limitFor(changed.settings)).toBe('pot')
    const next = play(changed, [start('p0', shuffle(deckFor(ownGameDef(omaha6)), bytesOf(5)))], rt)
    expect(next.hand?.cards?.game).toEqual(ownGameDef(omaha6))
    expect(next.hand?.cards?.hole.p1).toHaveLength(6)
    expect(next.hand?.limit).toBe('pot')
    expect(checkDown(next, rt).lastHand?.record?.game.name).toBe('Омаха-6')
  })
})
