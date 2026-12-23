// Сброс своей игры на экране (#388): полоса выбора, «Сброс» в центре при ва-банке, рубашки соседей, подпись своей руки —
// из тех карт, что останутся, строка «Хода раздачи», шансов ва-банка нет; свои карты в истории — оставшиеся
import { describe, expect, it } from 'vitest'
import type { Card } from '../poker/cards'
import { PICK_MS } from '../poker/cardPick'
import { finishedHand, handFor, type HistoryHand } from '../poker/history'
import { type OwnGame } from '../poker/ownGame'
import { viewFor, type Settings, type TableState } from '../poker/table'
import { allin, call, check, newTable, play, stackedDeck, start, type Step } from '../poker/testing'
import { cardsChanged, roomEvening, savedHands } from './evenings'
import { pickView } from './pokerPick'
import { historyHandView, lastHandRecord, liveHandView, tableView } from './pokerView'

const CRAZY: OwnGame = {
  id: 'own-c',
  name: 'Crazy Pineapple',
  hole: 3,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [3, 1, 1],
  limit: 'nolimit',
  discard: { after: 2, count: 1 },
}
const ids = ['p0', 'p1', 'p2']
const drop = (from: string, cards: number[]): Step => ({ from, msg: { type: 'pickCards', cards } })
// Руки — с первого после кнопки: p1, p2, p0
const deal = (holes: Card[][], board: Card[], steps: Step[], game: OwnGame = CRAZY, extra: Partial<Settings> = {}): TableState =>
  play(newTable(ids, { cards: 'phones', games: [game], game: game.id, ...extra }), [start('p0', stackedDeck(holes, board)), ...steps], false)
const view = (s: TableState, me: string) => tableView(viewFor(s, me), me, 0)

const HOLES: Card[][] = [
  ['2c', 'As', 'Ad'],
  ['Kh', 'Kd', '3c'],
  ['Qh', 'Qd', '4c'],
]
const BOARD: Card[] = ['8s', '9h', 'Jc', '5d', '6c']
const PREFLOP = [call('p0'), call('p1'), check('p2')]
const FLOP = [check('p1'), check('p2'), check('p0')]
const ALLIN = [allin('p0'), call('p1'), call('p2')]
const DROPS = [drop('p1', [0]), drop('p2', [2]), drop('p0', [2])]

describe('сброс на экране стола', () => {
  it('полоса: выбирающему — «Сбросьте 1 карту», остальным — «Игроки сбрасывают карты», ответил — «Выбор отправлен»', () => {
    const s = deal(HOLES, BOARD, [...PREFLOP, ...FLOP, drop('p1', [0])])
    expect(pickView(viewFor(s, 'p2'), 'p2', 3000)).toMatchObject({
      line: 'Сбросьте 1 карту — коснитесь лишней',
      button: 'Сбросить',
      left: (PICK_MS - 3000) / 1000,
      canChoose: true,
      cards: HOLES[1],
      closed: [0, 1, 2],
    })
    expect(pickView(viewFor(s, 'p1'), 'p1', 0)).toMatchObject({ line: 'Выбор отправлен', canChoose: false, answer: [0] })
    expect(pickView(viewFor(s, 'p9'), 'p9', 0)).toMatchObject({ line: 'Игроки сбрасывают карты', canChoose: false, cards: null })
    const two = deal(HOLES, BOARD, PREFLOP, { ...CRAZY, hole: 4, discard: { after: 1, count: 2 } })
    expect(pickView(viewFor(two, 'p1'), 'p1', 0)?.line).toBe('Сбросьте 2 карты — коснитесь лишних')
  })

  it('в центре стола: обычная пауза — круг, при ва-банке — «Сброс», а не «Торги закрыты»', () => {
    expect(view(deal(HOLES, BOARD, [...PREFLOP, ...FLOP]), 'p1').stageLabel).toBe('Флоп')
    expect(view(deal(HOLES, BOARD, ALLIN), 'p1').stageLabel).toBe('Сброс')
    const vote = deal(HOLES, BOARD, [...ALLIN, ...DROPS], CRAZY, { maxRuns: 2 })
    expect(view(vote, 'p1').stageLabel).toBe('Торги закрыты')
  })

  it('после паузы у соседей рубашек стало меньше, у меня — оставшиеся карты', () => {
    const v = view(deal(HOLES, BOARD, [...PREFLOP, ...FLOP, ...DROPS]), 'p1')
    expect(v.seats.map((x) => x.cards?.length)).toEqual([2, 2, 2])
    expect(v.myCards).toEqual(['As', 'Ad'])
  })

  it('подпись руки до сброса — из тех, что останутся: стрита на трёх своих картах не обещает; ответил — по выбранным', () => {
    const holes: Card[][] = [['7c', '8d', '9s'], HOLES[1], HOLES[2]]
    const s = deal(holes, ['Tc', '6h', '2s', '3d', '4h'], [...PREFLOP])
    expect(s.hand?.stage).toBe('flop')
    expect(view(s, 'p1').myHand).toBe('Старшая карта, десятка')
    // Стрит на двух своих — обещать можно, а сбросил нужную — уже нет
    const wheel = deal(holes, ['Tc', 'Jh', '2s', '3d', '4h'], [...PREFLOP, ...FLOP])
    expect(view(wheel, 'p1').myHand).toBe('Старшая карта, валет')
    const straight = deal([['8d', '9s', '2c'], HOLES[1], HOLES[2]], ['Tc', 'Jh', '7s', '3d', '4h'], [...PREFLOP, ...FLOP])
    expect(view(straight, 'p1').myHand).toBe('Стрит до валета')
    expect(view(play(straight, [drop('p1', [1])], false), 'p1').myHand).toBe('Старшая карта, валет')
  })

  it('хай/лоу: обе половины — из одних и тех же оставшихся карт', () => {
    const game: OwnGame = { ...CRAZY, hiLo: true }
    // Пара тузов — если сбросить тройку, лоу 6-5-4-3-A — если сбросить туза: вместе их не обещаем
    const pair = deal([['Ah', 'As', '3d'], HOLES[1], HOLES[2]], ['4d', '5s', '6h', 'Td', 'Jd'], [...PREFLOP], game)
    expect(view(pair, 'p1').myHand).toBe('Пара, тузы')
    // Обе половины на одних картах: стрит 2-3 (лоу 6-5-4-3-A был бы лучше, но с ним стрита нет)
    const both = deal([['Ah', '3d', '2s'], HOLES[1], HOLES[2]], ['4d', '5s', '6h', 'Td', 'Jd'], [...PREFLOP], game)
    expect(view(both, 'p1').myHand).toBe('Стрит до шестёрки · лоу 6-5-4-3-2')
  })

  it('«Ход раздачи»: свой сброс — с картой, чужой — числом; шансов ва-банка нет', () => {
    const s = deal(HOLES, BOARD, [...PREFLOP, ...FLOP, ...DROPS])
    const line = 'После флопа сбросили: вы — 2♣, P2 1 карту, P0 1 карту'
    expect(liveHandView(viewFor(s, 'p1'))!.streets[1].moves.at(-1)).toBe(line)
    const end = deal(HOLES, BOARD, [...ALLIN, ...DROPS])
    const last = lastHandRecord(viewFor(end, 'p1'))!
    expect(last.odds).toBeNull()
    expect(last.rounds.find((r) => r.label === 'Флоп')!.moves).toEqual([line])
  })

  it('«Ход раздачи», мои карты рубашкой (#427): свой сброс — «вы 1 карту», без карты, — и когда раздача кончилась', () => {
    const line = 'После флопа сбросили: вы 1 карту, P2 1 карту, P0 1 карту'
    const closed = (s: TableState) => liveHandView(viewFor(s, 'p1'), false, 'p1', false)!.streets[1].moves.at(-1)
    expect(closed(deal(HOLES, BOARD, [...PREFLOP, ...FLOP, ...DROPS]))).toBe(line)
    const end = deal(HOLES, BOARD, [...ALLIN, ...DROPS])
    expect(end.hand).toBeNull()
    expect(closed(end)).toBe(line)
  })
})

describe('свои карты раздачи — оставшиеся, а не первые увиденные', () => {
  const s = deal(HOLES, BOARD, ALLIN)
  const end = play(s, DROPS, false)
  const evening = roomEvening('ABCDEF', viewFor(end, 'p1'), 'p1')
  const hand = handFor(finishedHand(play(s, DROPS.slice(0, 2), false), end) as HistoryHand, 'p1')

  it('карты сменились по ходу раздачи — запоминаются новые, те же — нет', () => {
    expect(cardsChanged(undefined, ['As'])).toBe(true)
    expect(cardsChanged(['2c', 'As', 'Ad'], ['As', 'Ad'])).toBe(true)
    expect(cardsChanged(['As', 'Ad'], ['As', 'Ad'])).toBe(false)
  })

  it('ва-банк: раздача кончилась тем же ответом, телефон запомнил три карты — в истории две', () => {
    const [saved] = savedHands(evening, [hand], new Map([[1, HOLES[0]]]))
    expect(saved.mine).toEqual(['As', 'Ad'])
    const h = historyHandView(saved)
    expect(h.mine?.cards).toEqual(['As', 'Ad'])
    expect(h.odds).toBeNull()
    // Выгрузка: сдали три — со сброшенной, сброс — строкой под «Флопом», вскрытие — оставшиеся
    expect(h.text).toContain('Dealt to P1 [As Ad 2c]')
    expect(h.streets[1]).toMatchObject({ label: 'Флоп', moves: ['После флопа сбросили: вы — 2♣, P2 1 карту, P0 1 карту'] })
    expect(h.text).toContain(
      '*** FLOP *** [8s 9h Jc]\nP1: discards 1 card [2c]\nP2: discards 1 card\nP0: discards 1 card\n*** TURN *** [8s 9h Jc] [5d]\n',
    )
    expect(h.text).toContain('P1: shows [As Ad]')
  })

  it('запомнены уже две — остаются как есть', () => {
    expect(savedHands(evening, [hand], new Map([[1, ['As', 'Ad']]]))[0].mine).toEqual(['As', 'Ad'])
  })
})

describe('история и выгрузка со сбросом (#389)', () => {
  // Раздача, какой её помнит телефон me: последний ответ — тот, что её кончил
  const saved = (me: string, steps: Step[], game: OwnGame = CRAZY, extra: Partial<Settings> = {}, holes = HOLES, board = BOARD) => {
    const before = deal(holes, board, steps.slice(0, -1), game, extra)
    const after = play(before, steps.slice(-1), false)
    const hand = handFor(finishedHand(before, after) as HistoryHand, me)
    const mine = holes[['p1', 'p2', 'p0'].indexOf(me)]
    return historyHandView(savedHands(roomEvening('ABCDEF', viewFor(after, me), me), [hand], new Map([[1, mine]]))[0])
  }

  it('с торгами: сброс — после ходов своей улицы, перед следующей; чужих сброшенных карт в тексте нет', () => {
    const h = saved('p2', [...PREFLOP, ...FLOP, ...DROPS, ...FLOP, ...FLOP])
    expect(h.text).toContain('P0: checks\nP1: discards 1 card\nP2: discards 1 card [3c]\nP0: discards 1 card\n*** TURN *** [8s 9h Jc] [5d]\nP1: checks')
    expect(h.text).toContain('Dealt to P2 [Kh Kd 3c]')
    for (const card of ['2c', '4c']) expect(h.text).not.toContain(card)
    expect(JSON.stringify(h.streets)).not.toMatch(/2♣|4♣/)
    expect(h.streets[1].moves.at(-1)).toBe('После флопа сбросили: P1 1 карту, вы — 3♣, P0 1 карту')
    expect(h.mine?.cards).toEqual(['Kh', 'Kd'])
  })

  it('две карты — «2 cards», свои — обе', () => {
    const irish: OwnGame = { ...CRAZY, name: 'Irish', hole: 4, discard: { after: 2, count: 2 } }
    const holes: Card[][] = [['2c', 'As', 'Ad', '2d'], ['Kh', 'Kd', '3c', '3d'], ['Qh', 'Qd', '4c', '4d']]
    const drops = [drop('p1', [0, 3]), drop('p2', [2, 3]), drop('p0', [2, 3])]
    const h = saved('p1', [...ALLIN, ...drops], irish, {}, holes)
    expect(h.text).toContain('P1: discards 2 cards [2c 2d]\nP2: discards 2 cards\nP0: discards 2 cards\n*** TURN ***')
    expect(h.text).toContain('Dealt to P1 [As Ad 2c 2d]')
    expect(h.streets[1].moves).toEqual(['После флопа сбросили: вы — 2♣ 2♦, P2 2 карты, P0 2 карты'])
  })

  it('два прогона: сброс — под общим флопом, до строк бордов', () => {
    const choose = ids.map((from): Step => ({ from, msg: { type: 'runChoice', times: 2 } }))
    const h = saved('p1', [...ALLIN, ...DROPS, ...choose], CRAZY, { maxRuns: 2 })
    expect(h.text).toContain('P0: discards 1 card\n*** FIRST TURN ***')
    expect(h.text.match(/discards/g)).toHaveLength(3)
  })

  it('бомб-пот со сбросом после первого круга: строка — сразу после взносов, в выгрузке — до флопа', () => {
    const pineapple: OwnGame = { ...CRAZY, name: 'Pineapple', discard: { after: 1, count: 1 } }
    const h = saved('p1', [...DROPS, ...FLOP, ...FLOP, ...FLOP], pineapple, { bombPot: { bb: 2, every: 1, boards: 1 } })
    expect(h.streets[0].moves).toEqual(['Бомб-пот: все по 20', 'После префлопа сбросили: вы — 2♣, P2 1 карту, P0 1 карту'])
    expect(h.text).toContain('Dealt to P1 [As Ad 2c]\nP1: discards 1 card [2c]\nP2: discards 1 card\nP0: discards 1 card\n*** FLOP ***')
  })
})
