// Пятый круг торгов и игра без общих карт (#391, Р-128): описание, сдача, торги, ва-банк на каждом круге, вскрытие,
// банки, сброс и открытие после четвёртого круга, бомб-пот
import { describe, expect, it } from 'vitest'
import { bestHand, bestLow, HOLDEM, OMAHA, type Card } from './cards'
import { boardRunout, deckFor, HOLDEM_GAME, noBoardGame, OMAHA_GAME, runsPossible } from './game'
import { ownGameDef, ownGameError, ownGamesError, seatsFor, type OwnGame } from './ownGame'
import { bombPotError, DEFAULT_SETTINGS, type Settings, type TableState } from './table'
import { allin, call, check, fold, MODES, newTable, play, raise, stackedDeck, start, type Step } from './testing'

// Пять торгов со столом: 3-1-0-1 — четвёртый круг без карт
const FIVE: OwnGame = { id: 'own-five', name: 'Пять кругов', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 0, 1], limit: 'nolimit' }
// Без общих карт: пять карт на руках, пять торгов
const DRY: OwnGame = { ...FIVE, id: 'own-dry', name: 'Без стола', hole: 5, board: [0, 0, 0, 0] }

const STREETS = ['preflop', 'flop', 'turn', 'river', 'fifth']
const own = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [game], game: game.id, ...extra })
const toAct = (s: TableState) => (s.hand && s.hand.toAct >= 0 ? s.hand.seats[s.hand.toAct].id : null)
const chips = (s: TableState) => Object.fromEntries(s.players.map((p) => [p.id, p.chips]))

// Хедз-ап: кнопка p0, сдача — сначала p1
const P1_DRY: Card[] = ['2c', '7d', '9h', 'Js', 'Kc']
const P0_DRY: Card[] = ['Ah', 'Ad', '5s', '6c', '8d']
const BOARD: Card[] = ['7s', '8s', '9d', 'Td', '2h']
const dryDeck = () => stackedDeck([P1_DRY, P0_DRY])
const fiveDeck = () => stackedDeck([['2c', '3d'], ['Ah', 'Ad']], BOARD)

// Чек по кругу k раз от начала раздачи вдвоём: на первом круге кнопка доставляет, дальше первым ходит второй
const passed = (k: number): Step[] => (k === 0 ? [] : [call('p0'), check('p1'), ...Array.from({ length: k - 1 }, () => [check('p1'), check('p0')]).flat()])

describe('описание: до четырёх кругов стола и игра без общих карт', () => {
  const bad = (change: Record<string, unknown>) => ownGameError({ ...DRY, ...change })

  it('четыре круга — годятся, пять — нет; карт стола — по-прежнему 3–5', () => {
    expect(ownGameError(FIVE)).toBeNull()
    expect(ownGameError({ ...FIVE, board: [1, 1, 1, 1] })).toBeNull()
    expect(ownGameError({ ...FIVE, board: [1, 1, 1, 1, 1] })).toBe('„Пять кругов“: кругов карт стола — от 1 до 4')
    expect(ownGameError({ ...FIVE, board: [3, 1, 1, 1] })).toBe('„Пять кругов“: карт стола — от 3 до 5, а не 6')
  })

  it('без карт стола: 1–4 круга, своих от пяти, «любые из руки», один борд; остальное — отказ', () => {
    for (const board of [[0], [0, 0], [0, 0, 0], [0, 0, 0, 0]]) expect(bad({ board })).toBeNull()
    expect(bad({ hole: 7, limit: 'fixed', up: 4 })).toBeNull()
    expect(bad({ hiLo: true, limit: 'pot' })).toBeNull()
    expect(bad({ lowball: '2-7' })).toBeNull()
    expect(bad({ reveal: { after: 4, count: 1 }, flipAny: true })).toBeNull()
    expect(bad({ board: [0, 0, 0, 0, 0] })).toBe('„Без стола“: кругов карт стола — от 1 до 4')
    expect(bad({ hole: 4 })).toBe('„Без стола“: без карт стола рука — из своих: карт на руках — не меньше 5, а не 4')
    expect(bad({ fromHand: 2 })).toBe('„Без стола“: без карт стола рука — любые из своих, «ровно N из руки» не бывает')
    expect(bad({ boards: 2 })).toBe('„Без стола“: без карт стола бордов нет — несколько не выбрать')
    // Карта стола с руками — это уже стол, и одной мало
    expect(bad({ preBoard: 1 })).toBe('„Без стола“: карт стола — от 3 до 5, а не 1')
  })

  it('сброс без карт стола: после него своих — тоже не меньше пяти', () => {
    expect(bad({ hole: 7, discard: { after: 4, count: 2 } })).toBeNull()
    expect(bad({ hole: 6, discard: { after: 1, count: 2 } })).toBe(
      '„Без стола“: без карт стола рука — из своих, а после сброса на руках останется 4 — на 5 карт не хватит',
    )
  })

  it('мест — сколько хватает колоды: 5 карт — 10, 6 — 8, 7 — 7', () => {
    expect([5, 6, 7].map((hole) => seatsFor({ ...DRY, hole }))).toEqual([10, 8, 7])
    expect(ownGamesError([{ ...DRY, hole: 7 }], 8)).toBe('„Без стола“: за столом не больше 7 — карт на всех не хватит')
  })

  it('noBoardGame: только когда ни один круг не кладёт карт на стол', () => {
    expect(noBoardGame(ownGameDef(DRY))).toBe(true)
    expect([ownGameDef(FIVE), HOLDEM_GAME, OMAHA_GAME, undefined].map(noBoardGame)).toEqual([false, false, false, false])
    expect(ownGameDef(FIVE).rounds.map((r) => r.street)).toEqual(STREETS)
  })
})

describe('рука из своих карт', () => {
  it('лучшие пять из руки — и у семи карт; лоу и лоуболл — так же', () => {
    const variant = ownGameDef(DRY).variant
    const seven: Card[] = ['Ah', 'Ad', 'Ac', '5s', '5c', '8d', '2h']
    expect(bestHand(variant, seven, []).name).toBe('Фулл-хаус, тузы и пятёрки')
    expect(bestLow(variant, ['Ah', '2d', '3c', '5s', '7c', '7d', 'Kh'], [])?.name).toBe('Лоу 7-5-3-2-A')
    const low = ownGameDef({ ...DRY, lowball: '2-7' }).variant
    expect(bestHand(low, ['7h', '5d', '4c', '3s', '2c', 'Kd', 'Ks'], []).name).toBe('Лоу 7-5-4-3-2')
  })

  it('холдем и омаха без стола по-прежнему не считаются', () => {
    expect(() => bestHand(HOLDEM, ['Ah', 'Ad'], [])).toThrow('На столе должно быть от 3 до 5 карт, а не 0')
    expect(() => bestHand(OMAHA, ['Ah', 'Ad', 'Kh', 'Kd', 'Qh'], [])).toThrow('На столе должно быть от 3 до 5 карт, а не 0')
  })
})

describe.each(MODES)('пять кругов торгов — %s', (_, rt) => {
  it.each([
    [FIVE, fiveDeck, [0, 3, 4, 4, 5]],
    [DRY, dryDeck, [0, 0, 0, 0, 0]],
  ] as const)('$name: круги по порядку, первым на первом — кнопка, дальше — второй; в конце — вскрытие', (game, deck, boards) => {
    let s = play(newTable(['p0', 'p1'], own(game)), [start('p0', deck())], rt)
    for (let k = 0; k < 5; k++) {
      expect(s.hand?.stage).toBe(STREETS[k])
      expect(s.hand?.cards?.board).toHaveLength(boards[k])
      expect(toAct(s)).toBe(k === 0 ? 'p0' : 'p1')
      s = play(s, k === 0 ? [call('p0'), check('p1')] : [check('p1'), check('p0')], rt)
    }
    expect(s.hand).toBeNull()
    expect(s.lastHand?.record?.game.rounds.map((r) => r.street)).toEqual(STREETS)
    expect(s.lastHand?.record?.hands.p0).toBe('Пара, тузы')
    expect(s.lastHand?.payouts).toEqual({ p0: 20 })
  })

  it.each([0, 1, 2, 3, 4])('ва-банк на круге %i (с 0): досдаётся и вскрывается, со столом и без', (k) => {
    const shove = k === 0 ? [allin('p0'), call('p1')] : [allin('p1'), call('p0')]
    for (const [game, deck, size] of [
      [FIVE, fiveDeck, 5],
      [DRY, dryDeck, 0],
    ] as const) {
      const s = play(newTable(['p0', 'p1'], own(game)), [start('p0', deck()), ...passed(k), ...shove], rt)
      expect(s.hand).toBeNull()
      expect(s.lastHand?.record?.board).toHaveLength(size)
      expect(s.lastHand?.record?.log.at(-1)?.street).toBe(STREETS[k])
      expect(chips(s)).toEqual({ p0: 2000, p1: 0 })
    }
  })

  it('сброс и «Открыть свои карты» — после четвёртого круга, перед пятым', () => {
    const pick = (from: string, cards: number[]): Step => ({ from, msg: { type: 'pickCards', cards } })
    const drop: OwnGame = { ...DRY, hole: 7, discard: { after: 4, count: 2 } }
    const deck = stackedDeck([[...P1_DRY, '3h', '4h'], [...P0_DRY, 'Qh', 'Qd']])
    const waiting = play(newTable(['p0', 'p1'], own(drop, { maxSeats: 7 })), [start('p0', deck), ...passed(4)], rt)
    expect(waiting.hand?.stage).toBe('river')
    expect(waiting.cardPick).toMatchObject({ kind: 'discard', count: 2 })
    const after = play(waiting, [pick('p1', [5, 6]), pick('p0', [3, 4])], rt)
    expect(after.hand?.stage).toBe('fifth')
    expect(after.hand?.cards?.discards?.map((d) => d.street)).toEqual(['river', 'river'])
    const end = play(after, [check('p1'), check('p0')], rt)
    expect(end.lastHand?.record?.hands.p0).toBe('Две пары, тузы и дамы')

    const open: OwnGame = { ...FIVE, reveal: { after: 4, count: 1 } }
    const shown = play(newTable(['p0', 'p1'], own(open)), [start('p0', fiveDeck()), ...passed(4), pick('p1', [0]), pick('p0', [1])], rt)
    expect(shown.hand?.stage).toBe('fifth')
    expect(shown.hand?.cards?.open).toEqual({ p0: [1], p1: [0] })
  })
})

describe.each(MODES)('игра без общих карт — %s', (_, rt) => {
  it('втроём с коротким стеком: основной банк — ему, побочный — второй руке', () => {
    const t = newTable(['p0', 'p1', 'p2'], own(DRY), { p2: 100 })
    const deck = stackedDeck([P1_DRY, ['Qh', 'Qd', 'Qs', '3c', '4d'], P0_DRY])
    const s = play(t, [start('p0', deck), allin('p0'), call('p1'), call('p2')], rt)
    expect(s.lastHand?.record?.hands).toEqual({ p0: 'Пара, тузы', p1: 'Старшая карта, король', p2: 'Тройка, дамы' })
    expect(s.lastHand?.payouts).toEqual({ p2: 300, p0: 1800 })
  })

  it('все спасовали: банк без вскрытия, докручивать нечего', () => {
    const s = play(newTable(['p0', 'p1'], own(DRY)), [start('p0', dryDeck()), raise('p0', 30), fold('p1')], rt)
    expect(s.lastHand?.record).toMatchObject({ board: [], hands: {} })
    expect(s.lastHand?.runout).toBeUndefined()
    expect(chips(s)).toEqual({ p0: 1010, p1: 990 })
  })

  it('хай/лоу: банк пополам — старшей руке и лоу', () => {
    const deck = stackedDeck([['2c', '3d', '4h', '6s', '7c'], ['Ah', 'Ad', 'Ks', 'Kc', 'Qd']])
    const s = play(newTable(['p0', 'p1'], own({ ...DRY, hiLo: true })), [start('p0', deck), allin('p0'), call('p1')], rt)
    expect(s.lastHand?.record?.lows).toEqual({ p1: 'Лоу 7-6-4-3-2' })
    expect(s.lastHand?.payouts).toEqual({ p0: 1000, p1: 1000 })
  })

  it('лоуболл: банк — младшей руке', () => {
    const deck = stackedDeck([['2c', '3d', '4h', '5s', '7c'], ['Ah', 'Ad', 'Ks', 'Kc', 'Qd']])
    const s = play(newTable(['p0', 'p1'], own({ ...DRY, lowball: '2-7' })), [start('p0', deck), allin('p0'), call('p1')], rt)
    expect(s.lastHand?.payouts).toEqual({ p1: 2000 })
  })

  it('«Прогнать несколько раз» не предлагается: досдавать нечего', () => {
    const t = newTable(['p0', 'p1'], own(DRY, { maxRuns: 3 }))
    const dealt = play(t, [start('p0', dryDeck())], rt)
    expect(runsPossible(dealt.hand!.cards!)).toBe(1)
    expect(boardRunout(dealt.hand!.cards!, ['p1', 'p0'])).toEqual([])
    const s = play(dealt, [allin('p0'), call('p1')], rt)
    expect(s.runVote ?? null).toBeNull()
    expect(s.hand).toBeNull()
    expect(s.lastHand?.record?.runs).toBeUndefined()
  })

  it('бомб-пот, у стола два борда: у этой игры борд один — банк целиком старшей руке; торги — со второго круга', () => {
    const bombPot = { bb: 2, every: 1, boards: 2 }
    const s = play(newTable(['p0', 'p1'], own(DRY, { bombPot })), [start('p0', dryDeck())], rt)
    expect(s.hand).toMatchObject({ bomb: 20, stage: 'flop' })
    expect(s.hand?.cards?.boardCount).toBeUndefined()
    expect(s.hand?.cards?.boards).toBeUndefined()
    const end = play(s, Array.from({ length: 4 }, () => [check('p1'), check('p0')]).flat(), rt)
    expect(end.lastHand?.record?.runs).toBeUndefined()
    expect(end.lastHand?.payouts).toEqual({ p0: 40 })
  })

  it('настройка бордов бомб-пота остаётся: в «Миксе» у холдема — два борда', () => {
    const bombPot = { bb: 2, every: 1, boards: 2 }
    const mix: Settings = { ...DEFAULT_SETTINGS, ...own(DRY, { bombPot, mix: true, maxSeats: 6 }) }
    expect(bombPotError(mix, 'cash')).toBeNull()
    const s = play(newTable(['p0', 'p1'], { ...mix, game: 'holdem' }), [start('p0', deckFor(HOLDEM_GAME))], rt)
    expect(s.settings.bombPot).toEqual(bombPot)
    expect(s.hand?.cards?.boardCount).toBe(2)
  })
})
