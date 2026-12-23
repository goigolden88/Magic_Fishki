// Обмен (дро, #400) на экране: полоса обмена, черёд и число у места, подписи кругов при одном и трёх обменах, строка
// обмена у меня и у соседа, ва-банк до первого обмена, свои последние карты в истории, выгрузка своей и чужой.
// Правила обмена — src/poker/draw.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../poker/cards'
import { finishedHand, handFor, type HistoryHand } from '../poker/history'
import type { OwnGame } from '../poker/ownGame'
import { viewFor, type Settings, type TableState } from '../poker/table'
import { allin, call, check, fold, newTable, play, raise, stackedDeck, start, type Step } from '../poker/testing'
import { firstDrawCards } from './drawView'
import { roomEvening, savedHands } from './evenings'
import { markPick, pickButton, pickReady, pickView, type PickView } from './pokerPick'
import { historyHandView, historyList, lastHandRecord, liveHandView, tableView } from './pokerView'

const ONE: OwnGame = { id: 'own-d', name: 'Дро', hole: 5, fromHand: 'any', deck: 52, order: 'standard', board: [0], limit: 'nolimit', draw: 1 }
const THREE: OwnGame = { ...ONE, board: [0, 0, 0], draw: 3 }
const ids = ['p0', 'p1', 'p2']

// Руки — с первого после кнопки (p1, p2, p0); дальше в колоде — что придёт
const HANDS: Card[][] = [
  ['As', 'Ad', '2c', '7d', '9h'],
  ['Kh', 'Kd', '3c', '8d', 'Th'],
  ['Qh', 'Qd', '4c', '6d', 'Jh'],
]
const NEXT: Card[] = ['5s', '5h', '5d', '8s', '8c', '9s']
const FULL = stackedDeck([])
const swap = (from: string, cards: number[], draw = 1): Step => ({ from, msg: { type: 'pickCards', cards, draw }, deck: FULL })
const PRE = [call('p0'), call('p1'), check('p2')]
const CHECKS = [check('p1'), check('p2'), check('p0')]
const ALLIN = [allin('p0'), call('p1'), call('p2')]
const none = (draw: number) => ['p1', 'p2', 'p0'].map((id) => swap(id, [], draw))
// p1 меняет три, p2 — одну, p0 — не меняет
const SWAPS = [swap('p1', [2, 3, 4]), swap('p2', [2]), swap('p0', [])]

const deal = (game: OwnGame, steps: Step[], extra: Partial<Settings> = {}): TableState =>
  play(newTable(ids, { cards: 'phones', games: [game], game: game.id, maxSeats: 6, ...extra }), [start('p0', stackedDeck(HANDS, NEXT)), ...steps], false)
const view = (s: TableState, me: string) => tableView(viewFor(s, me), me, 0)
const pickOf = (s: TableState, me: string, now = 0) => pickView(viewFor(s, me), me, now) as PickView
const label = (s: TableState, me = 'p1') => view(s, me).stageLabel
const live = (s: TableState, me: string) => liveHandView(viewFor(s, me))!.streets
// Раздача, какой её помнит телефон me: последний ответ — тот, что её кончил; видел телефон только сданные карты
const saved = (me: string, game: OwnGame, steps: Step[], extra: Partial<Settings> = {}) => {
  const before = deal(game, steps.slice(0, -1), extra)
  const after = play(before, steps.slice(-1), false)
  const hand = handFor(finishedHand(before, after) as HistoryHand, me)
  const seen = HANDS[['p1', 'p2', 'p0'].indexOf(me)]
  return savedHands(roomEvening('ABCDEF', viewFor(after, me), me), [hand], new Map([[1, seen]]))[0]
}

describe('полоса обмена', () => {
  it('мой черёд — «Ваш обмен» со своими картами; чужой — кто меняет', () => {
    const s = deal(ONE, PRE)
    expect(pickOf(s, 'p1', 6000)).toMatchObject({ kind: 'draw', line: 'Ваш обмен', left: 24, canChoose: true, cards: HANDS[0], closed: [0, 1, 2, 3, 4] })
    for (const me of ['p2', 'p0', 'watcher']) expect(pickOf(s, me)).toMatchObject({ line: 'P1 меняет карты', canChoose: false })
    const next = play(s, [swap('p1', [2])], false)
    expect(pickOf(next, 'p1')).toMatchObject({ line: 'P2 меняет карты', canChoose: false })
    expect(pickOf(next, 'p2')).toMatchObject({ line: 'Ваш обмен', canChoose: true })
  })

  it('отметить можно от нуля до всех: касание отмечает и снимает, кнопка — «Не менять» или «Сменить N»', () => {
    const pick = pickOf(deal(ONE, PRE), 'p1')
    let picked: number[] = []
    const buttons = [pickButton(pick, 0)]
    for (const i of [4, 0, 2, 1, 3]) {
      expect(pickReady(pick, picked.length)).toBe(true)
      picked = markPick(pick, picked, i)
      buttons.push(pickButton(pick, picked.length))
    }
    expect(buttons).toEqual(['Не менять', 'Сменить 1 карту', 'Сменить 2 карты', 'Сменить 3 карты', 'Сменить 4 карты', 'Сменить 5 карт'])
    expect(picked).toEqual([4, 0, 2, 1, 3])
    expect(pickReady(pick, 5)).toBe(true)
    expect(markPick(pick, picked, 2)).toEqual([4, 0, 1, 3])
    expect(markPick(pick, [], 5)).toEqual([])
  })

  it('каждый обмен — своя пауза: отметки прошлого не переходят; с торгами между обменами и при ва-банке', () => {
    const first = pickOf(deal(THREE, PRE), 'p1').key
    expect(pickOf(deal(THREE, [...PRE, swap('p1', [2])]), 'p2').key).toBe(first)
    expect(pickOf(deal(THREE, [...PRE, ...none(1), ...CHECKS]), 'p1').key).not.toBe(first)
    expect(pickOf(deal(THREE, [...ALLIN, ...none(1)]), 'p1').key).not.toBe(first)
  })
})

describe('стол во время обмена', () => {
  it('место того, чей черёд, — как при ходе, с отсчётом; после ответа — «сменил 2», «не менял» до конца следующих торгов', () => {
    const seats = (s: TableState) => view(s, 'p0').seats.map((x) => [x.toAct, x.turnLeft, x.swapped])
    expect(seats(deal(THREE, PRE))).toEqual([[false, null, null], [true, 30, null], [false, null, null]])
    const one = [...PRE, swap('p1', [2, 3])]
    expect(seats(deal(THREE, one))).toEqual([[false, null, null], [false, null, 'сменил 2'], [true, 30, null]])
    const marks = (steps: Step[], game = THREE) => view(deal(game, steps), 'p0').seats.map((x) => x.swapped)
    const all = [...one, swap('p2', []), swap('p0', [4])]
    expect(marks(all)).toEqual(['сменил 1', 'сменил 2', 'не менял'])
    expect(marks([...all, ...CHECKS.slice(0, 2)])).toEqual(['сменил 1', 'сменил 2', 'не менял'])
    // Торги кончились, идёт второй обмен — прежних пометок нет, новые — по ответам
    expect(marks([...all, ...CHECKS])).toEqual([null, null, null])
    expect(marks([...all, ...CHECKS, swap('p1', [], 2)])).toEqual([null, 'не менял', null])
  })

  it('ва-банк: торгов больше нет — пометка до следующего своего ответа; ва-банк после обмена её снимает', () => {
    const marks = (steps: Step[]) => view(deal(THREE, steps), 'p0').seats.map((x) => x.swapped)
    expect(marks([...ALLIN, ...SWAPS])).toEqual(['не менял', 'сменил 3', 'сменил 1'])
    expect(marks([...ALLIN, ...SWAPS, swap('p1', [], 2)])).toEqual(['не менял', 'не менял', 'сменил 1'])
    expect(marks([...PRE, ...SWAPS, allin('p1'), call('p2'), call('p0')])).toEqual([null, null, null])
  })

  it('что отмечено, пока человек выбирает, не видно никому: в виде стола — только чей черёд', () => {
    const s = deal(ONE, [...PRE, swap('p1', [2])])
    expect(viewFor(s, 'p0').cardPick).toMatchObject({ turn: 'p2', answers: {} })
  })

  it('мои новые карты — сразу, и рука — по ним; чужие — рубашкой', () => {
    const s = deal(ONE, [...PRE, swap('p1', [2, 3, 4])])
    expect(view(s, 'p1')).toMatchObject({ myCards: ['As', 'Ad', '5s', '5h', '5d'], myHand: 'Фулл-хаус, пятёрки и тузы' })
    expect(view(s, 'p2').seats[1].cards).toEqual([null, null, null, null, null])
  })
})

describe('подписи кругов', () => {
  it('один обмен: «До обмена», «Обмен», «После обмена» — и при ва-банке «Обмен»', () => {
    expect(label(deal(ONE, []))).toBe('До обмена')
    expect(label(deal(ONE, PRE))).toBe('Обмен')
    expect(label(deal(ONE, [...PRE, ...SWAPS]))).toBe('После обмена')
    expect(label(deal(ONE, ALLIN))).toBe('Обмен')
  })

  it('три обмена: номер обмена и круга; одинаково на столе, в «Ходе раздачи», прошлой раздаче и истории', () => {
    const steps: Step[] = [...PRE]
    const table = ['До обмена']
    for (const k of [1, 2, 3]) {
      expect(label(deal(THREE, steps))).toBe(`Обмен ${k} из 3`)
      steps.push(...none(k))
      table.push(label(deal(THREE, steps)))
      expect(live(deal(THREE, steps), 'p0').map((x) => x.label)).toEqual(table)
      steps.push(...CHECKS)
    }
    expect(table).toEqual(['До обмена', 'После 1-го обмена', 'После 2-го обмена', 'После 3-го обмена'])
    const h = historyHandView(saved('p1', THREE, steps))
    expect(h.streets.map((x) => x.label)).toEqual(table)
    expect(h.rounds.map((x) => x.label)).toEqual(table)
    expect(lastHandRecord(viewFor(deal(THREE, steps), 'p1'))!.rounds.map((x) => x.label)).toEqual(table)
    for (const k of [1, 2, 3]) expect(label(deal(THREE, [...ALLIN, ...[1, 2, 3].slice(0, k - 1).flatMap(none)]))).toBe(`Обмен ${k} из 3`)
  })

  it('бомб-пот: круг взноса — «Взнос», обмен — перед первыми торгами', () => {
    const s = deal(ONE, SWAPS, { bombPot: { bb: 2, every: 1, boards: 1 } })
    expect(live(s, 'p0')).toMatchObject([{ label: 'Взнос' }, { label: 'После обмена', moves: ['Обмен: P1 3, P2 1, вы не меняли'] }])
  })
})

describe('строка обмена', () => {
  it('перед торгами круга: у меня — с картами, у соседа — числом', () => {
    const s = deal(ONE, [...PRE, ...SWAPS, raise('p1', 20)])
    expect(live(s, 'p1')[1].moves).toEqual(['Обмен: вы 3 (2♣ 7♦ 9♥ → 5♠ 5♥ 5♦), P2 1, P0 не менял', 'P1: рейз до 20'])
    expect(live(s, 'p2')[1].moves[0]).toBe('Обмен: P1 3, вы 1 (3♣ → 8♠), P0 не менял')
    expect(live(s, 'p0')[1].moves[0]).toBe('Обмен: P1 3, P2 1, вы не меняли')
    expect(live(s, 'watcher')[1].moves[0]).toBe('Обмен: P1 3, P2 1, P0 не менял')
  })

  it('мои карты рубашкой (#427): «вы» и число, без карт, — и когда раздача кончилась; история — с картами', () => {
    const closed = (s: TableState, me: string) => liveHandView(viewFor(s, me), false, me, false)!.streets
    const s = deal(ONE, [...PRE, ...SWAPS, raise('p1', 20)])
    expect(closed(s, 'p1')[1].moves).toEqual(['Обмен: вы 3, P2 1, P0 не менял', 'P1: рейз до 20'])
    expect(closed(s, 'p2')[1].moves[0]).toBe('Обмен: P1 3, вы 1, P0 не менял')
    expect(closed(s, 'p0')[1].moves[0]).toBe('Обмен: P1 3, P2 1, вы не меняли')
    const steps = [...PRE, ...SWAPS, ...CHECKS]
    const end = deal(ONE, steps)
    expect(end.hand).toBeNull()
    expect(closed(end, 'p1')[1].moves[0]).toBe('Обмен: вы 3, P2 1, P0 не менял')
    const full = 'Обмен: вы 3 (2♣ 7♦ 9♥ → 5♠ 5♥ 5♦), P2 1, P0 не менял'
    expect(live(end, 'p1')[1].moves[0]).toBe(full)
    expect(lastHandRecord(viewFor(end, 'p1'), 'p1')!.rounds[1].moves[0]).toBe(full)
    expect(historyHandView(saved('p1', ONE, steps)).streets[1].moves[0]).toBe(full)
  })

  it('ва-банк до первого обмена: видны только круги, до которых дошло; в конце — все, со строками обменов', () => {
    const labels = (steps: Step[]) => live(deal(THREE, [...ALLIN, ...steps]), 'p0').map((x) => x.label)
    expect(labels([])).toEqual(['До обмена'])
    expect(labels(SWAPS)).toEqual(['До обмена', 'После 1-го обмена'])
    expect(labels([...SWAPS, ...none(2)])).toEqual(['До обмена', 'После 1-го обмена', 'После 2-го обмена'])
    const h = historyHandView(saved('p1', THREE, [...ALLIN, ...SWAPS, ...none(2), swap('p1', [0], 3), swap('p2', [], 3), swap('p0', [], 3)]))
    expect(h.streets.slice(1).map((x) => x.moves)).toEqual([
      ['Обмен: вы 3 (2♣ 7♦ 9♥ → 5♠ 5♥ 5♦), P2 1, P0 не менял'],
      ['Обмен: вы не меняли, P2 не менял, P0 не менял'],
      ['Обмен: вы 1 (A♠ → 8♣), P2 не менял, P0 не менял'],
    ])
    expect(h.odds).toBeNull()
  })
})

describe('история и выгрузка', () => {
  const FOLDS = [...PRE, ...SWAPS, raise('p1', 20), fold('p2'), call('p0')]

  it('«Моя рука» — последние карты, и когда обмен при ва-банке кончил раздачу', () => {
    const last = saved('p0', ONE, [...ALLIN, swap('p1', []), swap('p2', []), swap('p0', [2, 3])])
    expect(last.mine).toEqual(['Qh', 'Qd', '5s', '5h', 'Jh'])
    expect(historyList([last])[0].mine?.cards).toEqual(last.mine)
    expect(historyHandView(last)).toMatchObject({ drawn: true, mine: { cards: last.mine } })
    // Спасовавший после обмена: карт на вскрытии нет — последние из закрытых записи; сохранённые прежние не мешают
    const folded = saved('p2', ONE, FOLDS)
    expect(historyHandView({ ...folded, mine: HANDS[1] }).mine?.cards).toEqual(['Kh', 'Kd', '8s', '8d', 'Th'])
  })

  it('карты до первого обмена — откатом: сброшенная вернулась следующим обменом', () => {
    const own = [
      { street: 'preflop' as const, playerId: 'p1', count: 2, cards: ['2c', '7d'] as Card[], drawn: ['5s', '5h'] as Card[] },
      { street: 'flop' as const, playerId: 'p1', count: 0, cards: [], drawn: [] },
      { street: 'turn' as const, playerId: 'p1', count: 2, cards: ['As', '5h'] as Card[], drawn: ['2c', '8c'] as Card[] },
    ]
    expect(firstDrawCards(['2c', 'Ad', '5s', '8c', '9h'], own)).toEqual(HANDS[0])
  })

  it('своя: круги по обменам, свои сброшенные — в скобках, сдали — до обмена, вскрытие — последние', () => {
    const text = historyHandView(saved('p1', ONE, FOLDS)).text
    expect(text).toContain(
      [
        '*** DEALING HANDS ***',
        'Dealt to P1 [As Ad 2c 7d 9h]',
        'P0: calls 10',
        'P1: calls 5',
        'P2: checks',
        '*** FIRST DRAW ***',
        'P1: discards 3 cards [2c 7d 9h]',
        'P2: discards 1 card',
        'P0: stands pat',
        'P1: bets 20',
        'P2: folds',
        'P0: calls 20',
        '*** SHOW DOWN ***',
        'P0: shows [Qh Qd 4c 6d Jh]',
      ].join('\n'),
    )
    expect(text).toContain('P1: shows [As Ad 5s 5h 5d]')
    expect(text).toContain('P2 (big blind) folded after the First Draw')
    expect(text).not.toMatch(/HOLE CARDS|ROUND|FLOP|\[\]/)
  })

  it('чужая: сброшенных и пришедших карт соседа нет нигде', () => {
    const h = historyHandView(saved('p2', ONE, FOLDS))
    expect(h.text).toContain('Dealt to P2 [Kh Kd 3c 8d Th]')
    expect(h.text).toContain('P1: discards 3 cards\nP2: discards 1 card [3c]\nP0: stands pat')
    for (const card of ['2c', '7d', '9h']) expect(h.text).not.toContain(card)
    expect(JSON.stringify([h.streets, h.rounds])).not.toMatch(/2♣|7♦|9♥|5♠/)
  })

  it('три обмена при ва-банке — строки у кругов без ходов; спасовал до обмена — «folded before the Draw»', () => {
    const steps = [allin('p0'), fold('p1'), call('p2'), ...[1, 2, 3].flatMap((k) => [swap('p2', k === 3 ? [2] : [], k), swap('p0', [], k)])]
    const text = historyHandView(saved('p2', THREE, steps)).text
    expect(text).toContain(
      '*** FIRST DRAW ***\nP2: stands pat\nP0: stands pat\n*** SECOND DRAW ***\nP2: stands pat\nP0: stands pat\n*** THIRD DRAW ***\nP2: discards 1 card [3c]\nP0: stands pat\n*** SHOW DOWN ***',
    )
    expect(text).toContain('P1 (small blind) folded before the Draw')
    expect(text).toContain('Dealt to P2 [Kh Kd 3c 8d Th]')
  })
})
