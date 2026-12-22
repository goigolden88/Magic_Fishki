// Бадуги (#394, Р-146): набор карт разных рангов и мастей из четырёх своих — сравнение и названия, описание своей игры,
// раздача с обменами до итога, восемь мест
import { describe, expect, it } from 'vitest'
import { bestHand, buildDeck, combinations, compareHands, HOLDEM, winners, type Card, type Variant } from './cards'
import { deckFor, noBoardGame, shuffle } from './game'
import { HI_LO_DECK_ERROR, ownGameDef, ownGameError, ownGamesError, parseOwnGames, seatsFor, type OwnGame } from './ownGame'
import type { Settings, TableState } from './table'
import { allin, call, check, MODES, newTable, play, stackedDeck, start, type Step } from './testing'
import type { RandomBytes } from './tokens'

const cards = (text: string): Card[] => text.split(' ')
const BADUGI: Variant = { ...HOLDEM, lowball: 'badugi' }
const hand = (text: string) => bestHand(BADUGI, cards(text), [])

describe('бадуги: сравнение', () => {
  it.each([
    ['4-3-2-A разномастные — против 5-3-2-A', '4c 3d 2h As', '5c 3d 2h As'],
    ['5-3-2-A — против K-Q-J-T разномастных', '5c 3d 2h As', 'Kc Qd Jh Ts'],
    ['K-Q-J-T четырёх мастей — против 3-2-A тремя мастями', 'Kc Qd Jh Ts', '3c 2d Ah As'],
    ['3-2-A тремя мастями — против 4-2-A', '3c 2d Ah As', '4c 2d Ah As'],
    ['старшая равна — решает следующая: 9-4-3-2 против 9-5-2-A', '9c 4d 3h 2s', '9d 5c 2s Ah'],
    ['три карты K-Q-J — против двух 2-A', 'Kc Qd Jh Js', '2c Ad Ac Kc'],
    ['две карты K-Q — против одной: туза', 'Kc Kd Qc Qd', 'As 5s 9s Ks'],
    ['четыре туза — против четырёх двоек', 'As Ah Ad Ac', '2s 2h 2d 2c'],
  ])('%s', (_, better, worse) => {
    expect(compareHands(hand(better), hand(worse))).toBeGreaterThan(0)
    expect(compareHands(hand(worse), hand(better))).toBeLessThan(0)
  })

  it('наборы одних рангов разных мастей — ничья', () => {
    expect(compareHands(hand('7c 5d 3h As'), hand('7d 5c 3s Ah'))).toBe(0)
    expect(compareHands(hand('7c 4d 2h 2d'), hand('7s 4h 2c 7h'))).toBe(0)
    const two = [{ id: 'a', cards: cards('7c 5d 3h As') }, { id: 'b', cards: cards('7d 5c 3s Ah') }, { id: 'c', cards: cards('8c 4d 2h Ad') }]
    expect(winners(BADUGI, [], two)).toEqual(['a', 'b'])
  })

  it('лучшая рука — 4-3-2-A четырёх мастей, худшая — четыре короля', () => {
    const [top, bottom] = [hand('4c 3d 2h As'), hand('Kc Kd Kh Ks')]
    const all = combinations(buildDeck(BADUGI), 4).filter((_, i) => i % 61 === 0)
    for (const own of all) {
      const r = bestHand(BADUGI, own, [])
      expect(compareHands(top, r) >= 0 && compareHands(r, bottom) >= 0).toBe(true)
    }
  })
})

describe('бадуги: набор и название', () => {
  it.each([
    ['четыре масти, четыре ранга', '7c Ah 5d 3s', 'Бадуги 7-5-3-A', '7c 5d 3s Ah'],
    ['пара: из неё — та, что по масти', '7d 4c 7c 2h', 'Три карты 7-4-2', '7d 4c 2h'],
    ['наборов несколько — лучший: 4-3-A, а не 4-3-2', 'As 2s 3h 4d', 'Три карты 4-3-A', '4d 3h As'],
    ['три карты одной масти — младшая из них и четвёртая', '9h 5h Kh Ac', 'Две карты 5-A', '5h Ac'],
    ['четыре карты одной масти — одна, младшая', 'Kd 9d 4d 7d', 'Одна карта 4', '4d'],
    ['четыре карты одной масти с тузом — туз', 'Kd 9d Ad 7d', 'Одна карта A', 'Ad'],
    ['четыре короля — один', 'Ks Kh Kd Kc', 'Одна карта K', 'Ks'],
  ])('%s', (_, own, name, best) => {
    expect(hand(own)).toMatchObject({ name, cards: cards(best), category: null })
  })

  it('рука — ровно четыре своих, без карт стола', () => {
    expect(() => bestHand(BADUGI, cards('As 2h 3d'), [])).toThrow('Бадуги — из 4 своих карт без карт стола, а не 3 и 0')
    expect(() => bestHand(BADUGI, cards('As 2h 3d 4c 5c'), [])).toThrow('а не 5 и 0')
    expect(() => bestHand(BADUGI, cards('As 2h 3d 4c'), cards('5c 6c 7c'))).toThrow('а не 4 и 3')
  })
})

const GAME: OwnGame = {
  id: 'own-b',
  name: 'Бадуги',
  hole: 4,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [0, 0, 0],
  limit: 'fixed',
  lowball: 'badugi',
  draw: 3,
}

describe('описание с бадуги', () => {
  const bad = (change: Record<string, unknown>) => ownGameError({ ...GAME, ...change })

  it('четыре закрытые, 1–3 обмена, любой лимит; в варианте раздачи — badugi, обмен — четырёх карт', () => {
    expect(ownGameError(GAME)).toBeNull()
    expect(bad({ draw: 1, board: [0], limit: 'nolimit' })).toBeNull()
    expect(bad({ draw: 2, board: [0, 0], limit: 'pot' })).toBeNull()
    expect(parseOwnGames([GAME])).toEqual([GAME])
    const def = ownGameDef(GAME)
    expect(def.variant).toEqual(BADUGI)
    expect(noBoardGame(def)).toBe(true)
    expect(def.rounds[0].deal).toEqual([{ kind: 'hole', down: 4, up: 0 }])
    expect(def.rounds[3].deal[0]).toEqual({ kind: 'draw', count: 4 })
  })

  it('каждый отказ — своей строкой', () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ draw: undefined }, 'бадуги — только с обменом карт, от 1 до 3 обменов'],
      [{ draw: undefined, hole: 2, board: [3, 1, 1] }, 'бадуги — только с обменом карт, от 1 до 3 обменов'],
      [{ hole: 5 }, 'бадуги — только с 4 картами на руках, а не 5'],
      [{ hole: 3 }, 'бадуги — только с 4 картами на руках, а не 3'],
      [{ lowball: undefined }, 'обмен — только с 5 картами на руках, а не 4'],
      [{ lowball: '2-7' }, 'обмен — только с 5 картами на руках, а не 4'],
      [{ hiLo: true }, 'бадуги — не вместе с хай/лоу: весь банк берёт одна рука'],
      [{ deck: 36 }, 'бадуги — только с колодой 52'],
      [{ order: 'shortdeck' }, 'бадуги — не вместе со старшинством как в шорт-деке'],
      [{ draw: 4 }, 'обменов — от 1 до 3 (без обмена — когда не задано)'],
      [{ up: 1 }, 'обмен — только когда все карты закрытые, без открытых'],
      [{ fromHand: 2 }, 'обмен — рука из любых своих карт, «ровно N из руки» не бывает'],
      [{ boards: 2 }, 'обмен — не вместе с несколькими бордами'],
      [{ discard: { after: 1, count: 1 } }, 'обмен — не вместе со сбросом'],
      [{ board: [0, 0] }, 'обменов 3 — кругов торгов должно быть 4, а их 3'],
    ]
    for (const [change, error] of cases) expect(bad(change)).toBe(`„Бадуги“: ${error}`)
    expect(bad({ hiLo: true, deck: 36 })).toBe(HI_LO_DECK_ERROR)
  })

  it('мест — до 8', () => {
    expect(seatsFor(GAME)).toBe(8)
    expect(ownGamesError([GAME], 8)).toBeNull()
    expect(ownGamesError([GAME], 9)).toBe('„Бадуги“: за столом не больше 8')
  })
})

const FULL = deckFor(ownGameDef(GAME))
const phones = (extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [GAME], game: GAME.id, maxSeats: 8, ...extra })
const NL: Partial<Settings> = { games: [{ ...GAME, limit: 'nolimit' }] }
const swap = (from: string, picked: number[], draw: number, deck: Card[] = FULL): Step => ({ from, msg: { type: 'pickCards', cards: picked, draw }, deck })
const none = (...ids: string[]) => [1, 2, 3].flatMap((draw) => ids.map((id) => swap(id, [], draw)))

// Круг торгов без повышений: чек, а есть что уравнять — колл
function passRound(s: TableState, rt: boolean): TableState {
  const stage = s.hand?.stage
  while (s.hand && s.hand.stage === stage && s.hand.toAct !== -1) {
    const seat = s.hand.seats[s.hand.toAct]
    s = play(s, [s.hand.currentBet > seat.bet ? call(seat.id) : check(seat.id)], rt)
  }
  return s
}

// Руки — с первого после кнопки: p1, p2, p0
const FOUR = cards('As 3h 5d 7c')
const THREE = cards('2s 4h 7d 7h')
const ONE = cards('Kh Kd Ks Kc')

describe.each(MODES)('стол бадуги: раздача до итога (%s)', (_, rt) => {
  const three = (extra: Partial<Settings> = {}, stacks: Record<string, number> = {}) => newTable(['p0', 'p1', 'p2'], phones({ ...NL, ...extra }), stacks)

  it('банк — у кого больше карт разных рангов и мастей; в записи — название и карты набора', () => {
    const s = play(three(), [start('p0', stackedDeck([FOUR, THREE, ONE])), allin('p0'), call('p1'), call('p2'), ...none('p1', 'p2', 'p0')], rt)
    const r = s.lastHand!.record!
    expect(r.hands).toEqual({ p1: 'Бадуги 7-5-3-A', p2: 'Три карты 7-4-2', p0: 'Одна карта K' })
    expect(r.best).toEqual({ p1: cards('7c 5d 3h As'), p2: cards('7d 4h 2s'), p0: ['Kh'] })
    expect(r.board).toEqual([])
    expect(s.lastHand!.payouts).toEqual({ p1: 3000 })
  })

  it('побочный банк — лучшей из остальных', () => {
    const s = play(three({}, { p1: 300 }), [start('p0', stackedDeck([FOUR, ONE, THREE])), allin('p0'), allin('p1'), call('p2'), ...none('p1', 'p2', 'p0')], rt)
    expect(s.lastHand!.pots).toEqual([
      { amount: 900, winners: ['p1'] },
      { amount: 1400, winners: ['p0'] },
    ])
  })

  it('ничья наборов разных мастей — банк пополам', () => {
    const deck = stackedDeck([cards('As 2h 3d 5c'), cards('Ah 2s 3c 5d'), ONE])
    const s = play(three(), [start('p0', deck), allin('p0'), call('p1'), call('p2'), ...none('p1', 'p2', 'p0')], rt)
    expect(s.lastHand!.payouts).toEqual({ p1: 1500, p2: 1500 })
  })

  it('сменить можно все четыре: рука — из пришедших', () => {
    const deck = stackedDeck([ONE, THREE], cards('4c 3d 2h As'))
    const s = play(newTable(['p0', 'p1'], phones(NL)), [start('p0', deck), allin('p0'), call('p1'), swap('p1', [0, 1, 2, 3], 1), swap('p0', [], 1)], rt)
    expect(s.hand!.cards!.hole.p1).toEqual(cards('4c 3d 2h As'))
    const end = play(s, [2, 3].flatMap((draw) => [swap('p1', [], draw), swap('p0', [], draw)]), rt)
    expect(end.lastHand!.record!.hands.p1).toBe('Бадуги 4-3-2-A')
    expect(end.lastHand!.payouts).toEqual({ p1: 2000 })
  })

  it('«Мак сам»: обязан открыться тот, у кого рука сильнее уже открытой', () => {
    const show = (p1: Card[], p0: Card[]) => {
      let s = passRound(play(newTable(['p0', 'p1'], phones({ muck: 'auto' })), [start('p0', stackedDeck([p1, p0]))], rt), rt)
      for (const draw of [1, 2, 3]) s = passRound(play(s, [swap('p1', [], draw), swap('p0', [], draw)], rt), rt)
      return s.lastHand!
    }
    const first = show(FOUR, THREE)
    expect(first.payouts).toEqual({ p1: 20 })
    expect(first.record!.mucked).toEqual(['p0'])
    const second = show(THREE, FOUR)
    expect(second.payouts).toEqual({ p0: 20 })
    expect(second.record!.mucked).toBeUndefined()
  })
})

describe('восемь мест', () => {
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

  it('каждый меняет все четыре на каждом обмене: карт хватает, повторов нет, своё же не приходит', () => {
    const eight = Array.from({ length: 8 }, (_, i) => `p${i}`)
    for (const seed of [1, 2, 3, 4, 5]) {
      const random = seeded(seed)
      let s = passRound(play(newTable(eight, phones()), [start('p0', shuffle(FULL, random))], false), false)
      for (const draw of [1, 2, 3]) {
        for (let k = 0; k < 8; k++) {
          const id = s.cardPick!.turn as string
          const gone = s.hand!.cards!.hole[id]
          s = play(s, [swap(id, [0, 1, 2, 3], draw, shuffle(FULL, random))], false)
          const { hole, deck } = s.hand!.cards!
          const inPlay = [...Object.values(hole).flat(), ...deck]
          expect(Object.values(hole).map((h) => h.length)).toEqual(eight.map(() => 4))
          expect(inPlay.every((c) => FULL.includes(c as Card))).toBe(true)
          expect(new Set(inPlay).size).toBe(inPlay.length)
          expect(hole[id].filter((c) => gone.includes(c))).toEqual([])
        }
        s = passRound(s, false)
      }
      expect(s.hand).toBeNull()
      expect(s.lastHand!.record!.discards).toHaveLength(24)
      expect(Object.values(s.lastHand!.payouts).reduce((a, b) => a + b, 0)).toBe(80)
    }
  })
})
