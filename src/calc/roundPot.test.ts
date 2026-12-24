// Банк круга до первого хода на нём (#441, Р-161): «Ход раздачи» идущей раздачи — в холдеме, дро и стаде; у законченной
// раздачи числа прежние, и на живых картах — тоже
import { describe, expect, it } from 'vitest'
import { finishedHand, type HistoryHand } from '../poker/history'
import type { OwnGame } from '../poker/ownGame'
import type { Settings, TableState } from '../poker/table'
import { allin, award, bet, call, check, fold, newTable, play, raise, stackedDeck, start, type Step } from '../poker/testing'
import { handMoney, handNet } from './handResult'
import { OWN_PRESETS, ownGameOf } from './ownGameForm'
import { liveHandView } from './pokerView'

const PHONES: Partial<Settings> = { cards: 'phones' }
const ANY = stackedDeck([]) // карты не важны
const preset = (name: string): OwnGame => ownGameOf(OWN_PRESETS.find((p) => p.form.name === name)!.form, 'own-game')
const own = (game: OwnGame): Partial<Settings> => ({ ...PHONES, games: [game], game: game.id, maxSeats: 6 })
const keep = (from: string): Step => ({ from, msg: { type: 'pickCards', cards: [], draw: 1 } }) // обмен: «Не менять»

// Стол из трёх (кнопка p0) или двух, раздача по шагам
const deal = (settings: Partial<Settings>, steps: Step[], ids = ['p0', 'p1', 'p2'], stacks: Record<string, number> = {}): TableState =>
  play(newTable(ids, settings, stacks), [start('p0', ANY), ...steps], false)
const last = (s: TableState, inBB = false) => {
  const street = liveHandView(s, inBB)!.streets.at(-1)!
  return [street.label, street.pot]
}
const inPot = (s: TableState) => s.hand!.seats.reduce((sum, x) => sum + x.committed, 0)
const OPEN = [call('p0'), call('p1'), check('p2')]
const HEADS_UP = [call('p0'), check('p1')]

describe('«Ход раздачи»: банк круга верен до первого хода на нём', () => {
  it('холдем: каждый круг сразу после открытия; в фишках и в ББ', () => {
    let s = deal(PHONES, HEADS_UP, ['p0', 'p1'])
    expect(last(s)).toEqual(['Флоп', 20])
    expect(last(s, true)).toEqual(['Флоп', 20]) // фишки: в ББ переводит экран, большой блайнд — рядом
    expect(liveHandView(s, true)!.bb).toBe(10)
    s = play(s, [raise('p1', 40), call('p0')], false)
    expect(last(s)).toEqual(['Тёрн', 100])
    s = play(s, [check('p1'), check('p0')], false)
    expect(last(s)).toEqual(['Ривер', 100])
    // После хода — то же число
    expect(last(play(s, [raise('p1', 50)], false))).toEqual(['Ривер', 100])
  })

  it('живые карты — так же', () => {
    const s = deal({}, OPEN)
    // Карт стола телефон не знает: круг в панели — с первого хода, а банк на нём посчитан и до него
    const seats = ['p0', 'p1', 'p2'].map((id) => ({ id, name: id, chips: 1000 }))
    const money = handMoney({ number: 1, pots: [], payouts: {}, live: { seats, button: 0, log: s.hand!.log } }, { sb: 5, bb: 10 })
    expect(money?.potAt).toMatchObject({ preflop: 15, flop: 30 })
    expect(last(play(s, [check('p1')], false))).toEqual(['Флоп', 30])
  })

  it('дро: «После обмена» — и пока меняются следующие, и после сдачи', () => {
    const game = preset('5-Card Draw')
    const swap = deal(own(game), [fold('p0'), call('p1'), check('p2'), keep('p1')])
    expect(swap.cardPick?.kind).toBe('draw')
    expect(last(swap)).toEqual(['После обмена', 20])
    const s = play(swap, [keep('p2')], false)
    expect(s.hand!.log.some((e) => e.street === 'flop')).toBe(false)
    expect(last(s)).toEqual(['После обмена', 20])
  })

  it('стад: «4-я улица» — от кнопки и с bring-in', () => {
    const s = deal(own(preset('7-Card Stud')), OPEN)
    expect(last(s)).toEqual(['4-я улица', 30])
    let b = deal(own({ ...preset('7-Card Stud'), bringIn: true }), [])
    const ante = inPot(b)
    expect(ante).toBeGreaterThan(0)
    const turn = () => b.hand!.seats[b.hand!.toAct].id
    b = play(b, [bet(turn(), { type: 'bringin' })], false)
    while (b.hand!.stage === 'preflop') b = play(b, [call(turn())], false)
    expect(last(b)).toEqual(['4-я улица', ante + 15])
  })

  it('анте, страддл, рестраддл, бомб-пот — всё вложенное', () => {
    expect(last(deal({ ...PHONES, ante: 2 }, OPEN))).toEqual(['Флоп', 36])
    expect(last(deal({ ...PHONES, straddle: true }, [call('p1'), call('p2'), check('p0')]))).toEqual(['Флоп', 60])
    const four = ['p0', 'p1', 'p2', 'p3']
    const marks = four.map((from): Step => ({ from, msg: { type: 'straddleNext', on: true } }))
    const t = play(newTable(four, { ...PHONES, straddle: 'optional', restraddle: true }), [...marks, start('p0', ANY)], false)
    expect(t.hand!.straddle).toBe(40)
    expect(last(play(t, [call('p1'), call('p2'), call('p3'), check('p0')], false))).toEqual(['Флоп', 160])
    expect(last(deal({ ...PHONES, bombPot: { bb: 2, every: 1, boards: 1 } }, []))).toEqual(['Флоп', 60])
  })

  it('короткий в ва-банке, двое играют дальше — в банке всё вложенное', () => {
    const s = deal(PHONES, [raise('p0', 100), allin('p1'), call('p2')], undefined, { p1: 40 })
    expect(s.hand!.pots).toEqual([])
    expect(last(s)).toEqual(['Флоп', 240])
    expect(inPot(s)).toBe(240)
  })

  it('лишняя, не уравненная ставка при ва-банке в банк не идёт', () => {
    // Дро ждёт обмена при ва-банке: торги закрыты, лишние 500 уже вернулись
    const s = deal(own(preset('5-Card Draw')), [allin('p0'), call('p1'), keep('p1')], ['p0', 'p1'], { p1: 500 })
    expect(s.hand!.returned).toEqual({ playerId: 'p0', amount: 500 })
    expect(last(s)).toEqual(['После обмена', 1000])
    // Банков ещё нет — лишнее считается само: сверх второго по вложенному
    const seats = [{ id: 'p0', name: 'P0', chips: 1000 }, { id: 'p1', name: 'P1', chips: 500 }]
    const money = handMoney({ number: 1, pots: [], payouts: {}, live: { seats, button: 0, log: s.hand!.log } }, { sb: 5, bb: 10 })
    expect(money?.potAt).toEqual({ preflop: 15, flop: 1000, turn: 1000, river: 1000, fifth: 1000 })
  })
})

describe('законченная раздача: числа прежние', () => {
  // Раздача до конца: запись истории и как изменились стеки
  function finish(settings: Partial<Settings>, steps: Step[], stacks: Record<string, number> = {}) {
    let s = newTable(['p0', 'p1', 'p2'], settings, stacks)
    const was = s.players.map((p) => p.chips)
    let hand: HistoryHand | null = null
    for (const step of [start('p0', ANY), ...steps]) {
      const next = play(s, [step], false)
      hand = finishedHand(s, next) ?? hand
      s = next
    }
    return { hand: hand!, nets: s.players.map((p, i) => p.chips - was[i]) }
  }

  it('живые карты, ва-банк с лишней ставкой: банк кругов, вложенное, итог', () => {
    const { hand, nets } = finish({}, [allin('p0'), call('p1'), fold('p2'), award('p0', [['p1']])], { p1: 500 })
    expect(hand.live).toBeDefined()
    const blinds = { sb: 5, bb: 10 }
    expect(handMoney(hand, blinds)).toEqual({
      committed: { p0: 500, p1: 500, p2: 10 },
      potAt: { preflop: 15, flop: 1010, turn: 1010, river: 1010, fifth: 1010 },
    })
    expect(nets).toEqual([-500, 510, -10])
    expect(['p0', 'p1', 'p2'].map((id) => handNet(hand, id, blinds))).toEqual(nets)
  })

  it('карты на телефонах: ставку не уравняли — она вернулась, банк круга её не знает', () => {
    const { hand, nets } = finish(PHONES, [...OPEN, raise('p1', 80), fold('p2'), fold('p0')])
    expect(handMoney(hand)).toEqual({
      committed: { p0: 10, p1: 10, p2: 10 },
      potAt: { preflop: 15, flop: 30, turn: 30, river: 30, fifth: 30 },
    })
    expect(['p0', 'p1', 'p2'].map((id) => handNet(hand, id))).toEqual(nets)
  })
})
