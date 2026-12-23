import { describe, expect, it } from 'vitest'
import { deckFor, HOLDEM_GAME, OMAHA_GAME } from '../poker/game'
import type { HistoryHand } from '../poker/history'
import { gameFor, hiddenOf } from '../poker/table'
import { allin, call, check, fold, newTable, play, raise, stackedDeck, start } from '../poker/testing'
import { allInOdds, equity, percents } from './allInOdds'
import { botsEvening, eveningTable, roomEvening, savedHands, type EveningTable, type SavedHand } from './evenings'
import { handsFileName, handsText, handText } from './handText'
import type { OwnGame } from '../poker/ownGame'
import { historyHandView } from './pokerView'

const PHONES = { cards: 'phones' as const }

// Трое: кнопка P0, малый P1, большой P2. Раздача 1 — до вскрытия, раздача 2 — все сбросили на рейз P1
function evening() {
  const t = newTable(['p0', 'p1', 'p2'], PHONES)
  const deck = stackedDeck([['Kh', 'Qh'], ['2c', '7d'], ['Ah', 'Ad']], ['2s', '7h', '9d', 'Jc', '3s'])
  const streets = [check('p1'), check('p0')]
  const s1 = play(t, [start('p0', deck), raise('p0', 30), call('p1'), fold('p2'), ...streets, ...streets, ...streets], false)
  const first = s1.lastHand as HistoryHand
  const s2 = play(s1, [start('p0', deckFor(HOLDEM_GAME)), raise('p1', 30), fold('p2'), fold('p0')], false)
  const second = s2.lastHand as HistoryHand
  return { table: s2, first, second }
}

function saved(me: string | null, hand: HistoryHand, mine?: string[]): SavedHand {
  const { table } = evening()
  const e = roomEvening('KQ7MZP', table, me)
  return savedHands(e, [hand], mine ? new Map([[hand.number, mine]]) : undefined)[0]
}

describe('своя игра (#224): выгрузка и история называют её названием, улицы — по её кругам', () => {
  const game: OwnGame = { id: 'own-o5', name: 'Омаха-5', hole: 5, fromHand: 2, deck: 52, order: 'standard', board: [2, 2, 1], limit: 'pot' }
  const t = newTable(['p0', 'p1'], { cards: 'phones', games: [game], game: game.id })
  // Хедз-ап: кнопка P0, сдача — сначала P1
  const hole = [
    ['2c', '3c', '4c', '5c', '6c'],
    ['Ah', 'Ad', 'Kh', 'Kd', 'Qh'],
  ]
  const deck = stackedDeck(hole, ['7s', '8s', '9d', 'Td', 'Js'])
  const pass = [check('p1'), check('p0')]
  const s = play(t, [start('p0', deck), call('p0'), check('p1'), ...pass, ...pass, ...pass], false)
  const hand = s.lastHand as HistoryHand
  const one = savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand], new Map([[hand.number, hole[1]]]))[0]

  it('шапка — названием и лимитом своей игры, улицы — по две, две и одной карте', () => {
    expect(one.table?.game).toBe('own-o5')
    const text = handText(one)
    expect(text.split('\n')[0]).toMatch(/^PokerStars Hand #\d+0001: Омаха-5 Pot Limit \(5\/10\) - /)
    expect(text).toContain('Dealt to P0 [Ah Ad Kh Kd Qh]')
    expect(text).toContain('*** FLOP *** [7s 8s]\nP1: checks')
    expect(text).toContain('*** TURN *** [7s 8s] [9d Td]')
    expect(text).toContain('*** RIVER *** [7s 8s 9d Td] [Js]')
    expect(text).toContain('Board [7s 8s 9d Td Js]')
  })

  it('история раздачи: шапка — названием, у улиц — карты стола к ним', () => {
    const view = historyHandView(one)
    expect(view.head).toBe('Омаха-5, пот-лимит · блайнды 5/10')
    expect(view.streets.map((x) => x.board.length)).toEqual([0, 2, 4, 5])
  })
})

describe('фикс-лимит (#333): лимит раздачи — из стола вечера', () => {
  const game: OwnGame = { id: 'own-fix', name: 'Холдем фикс', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'fixed' }
  const t = newTable(['p0', 'p1'], { cards: 'phones', games: [game], game: game.id })
  const hole = [
    ['2c', '7d'],
    ['Ah', 'Ad'],
  ]
  const deck = stackedDeck(hole, ['7s', '8s', '9d', 'Td', 'Js'])
  const pass = [check('p1'), check('p0')]
  // До флопа: P0 — рейз до 20 (ровно малая ставка сверху), P1 — колл
  const s = play(t, [start('p0', deck), raise('p0', 20), call('p1'), ...pass, ...pass, ...pass], false)
  const hand = s.lastHand as HistoryHand
  const one = savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand], new Map([[hand.number, hole[1]]]))[0]

  it('стол вечера помнит фикс-лимит', () => {
    expect(one.table?.limit).toBe('fixed')
  })

  it('выгрузка: «Limit», в скобках — ставки BB/2 BB, а не блайнды', () => {
    expect(handText(one).split('\n')[0]).toMatch(/^PokerStars Hand #\d+0001: Холдем фикс Limit \(10\/20\) - /)
  })

  it('«История»: раздача подписана «фикс-лимит»', () => {
    expect(historyHandView(one).head).toBe('Холдем фикс, фикс-лимит · блайнды 5/10')
  })
})

// Фикс-лимит у встроенных игр (#334): подписи берут лимит из стола вечера, а тот — из limitFor
describe('фикс-лимит у холдема и омахи (#334): «История» и выгрузка', () => {
  // Хедз-ап: кнопка P0 ходит первой и сбрасывает — раздача кончилась
  function one(settings: Parameters<typeof newTable>[1], deck = deckFor(HOLDEM_GAME)): SavedHand {
    const s = play(newTable(['p0', 'p1'], { cards: 'phones', ...settings }), [start('p0', deck), fold('p0')], false)
    return savedHands(roomEvening('KQ7MZP', s, 'p0'), [s.lastHand as HistoryHand])[0]
  }

  it('холдем: «Холдем, фикс-лимит» и «Hold\'em Limit (10/20)»', () => {
    const h = one({ limit: 'fixed' })
    expect(h.table?.limit).toBe('fixed')
    expect(historyHandView(h).head).toBe('Холдем, фикс-лимит · блайнды 5/10')
    expect(handText(h).split('\n')[0]).toMatch(/^PokerStars Hand #\d+0001: Hold'em Limit \(10\/20\) - /)
  })

  it('омаха: «Омаха, фикс-лимит» и «Omaha Limit (10/20)»', () => {
    const h = one({ game: 'omaha', limit: 'fixed' }, deckFor(OMAHA_GAME))
    expect(historyHandView(h).head).toBe('Омаха, фикс-лимит · блайнды 5/10')
    expect(handText(h).split('\n')[0]).toMatch(/^PokerStars Hand #\d+0001: Omaha Limit \(10\/20\) - /)
  })

  it('холдем после «Микса» с омахи пот-лимит (в столе limit «pot») — без лимита', () => {
    const h = one({ mix: true, game: 'holdem', limit: 'pot' })
    expect(h.table?.limit).toBe('nolimit')
    expect(historyHandView(h).head).toBe('Холдем, без лимита · блайнды 5/10')
    expect(handText(h).split('\n')[0]).toMatch(/^PokerStars Hand #\d+0001: Hold'em No Limit \(5\/10\) - /)
  })
})

// «Программа вечера» (#421): стол к концу вечера помнит лимит последней игры, а у раздачи — свой
describe('лимит раздачи — из её записи (#421)', () => {
  const own: OwnGame = { id: 'own-o5', name: 'Омаха-5', hole: 5, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }
  const games = [{ game: 'holdem' as const, limit: 'fixed' as const }, { game: own.id }, { game: 'shortdeck' as const }]
  let s = newTable(['p0', 'p1'], { cards: 'phones', games: [own], program: { games, change: 'hands', every: 1, order: 'list' } })
  const hands: HistoryHand[] = []
  for (let i = 0; i < 3; i++) {
    s = play(s, [start('p0', deckFor(gameFor(s.settings)!))], false)
    s = play(s, [fold(s.hand!.seats[s.hand!.toAct].id)], false)
    hands.push(s.lastHand as HistoryHand)
  }
  // Вечер записан, когда за столом снова холдем с фикс-лимитом; ещё раз — когда шорт-дек без лимита
  const heads = (list: HistoryHand[], limit: EveningTable['limit']) => {
    const e = roomEvening('KQ7MZP', s, 'p0')
    return savedHands({ ...e, table: { ...e.table!, game: 'shortdeck', limit } }, list).map((h) => handText(h).split('\n')[0].replace(/^.*?: | - .*$/g, ''))
  }

  it('выгрузка называет лимит каждой раздачи, что бы ни стояло у стола', () => {
    for (const limit of ['nolimit', 'fixed'] as const) {
      expect(heads(hands, limit)).toEqual(["Hold'em Limit (10/20)", 'Омаха-5 Pot Limit (5/10)', "6+ Hold'em No Limit (5/10)"])
    }
  })

  it('старые записи без поля — как раньше: по столу вечера', () => {
    const old = hands.map((h) => {
      const record = { ...h.record! }
      delete record.limit
      return { ...h, record }
    })
    expect(heads(old, 'nolimit')).toEqual(["Hold'em No Limit (5/10)", 'Омаха-5 No Limit (5/10)', "6+ Hold'em No Limit (5/10)"])
  })
})

describe('карта стола с руками (#331, «Куршевель»): выгрузка, история и шансы на ва-банке', () => {
  const game: OwnGame = { id: 'own-k', name: 'Куршевель', hole: 5, fromHand: 2, deck: 52, order: 'standard', preBoard: 1, board: [2, 1, 1], limit: 'pot' }
  const t = newTable(['p0', 'p1'], { cards: 'phones', games: [game], game: game.id })
  const hole = [
    ['2c', '3c', '4c', '5c', '6c'],
    ['Ah', 'Ad', 'Kh', 'Kd', 'Qh'],
  ]
  const deck = stackedDeck(hole, ['7s', '8s', '9d', 'Td', 'Js'])
  const pass = [check('p1'), check('p0')]
  const s = play(t, [start('p0', deck), call('p0'), check('p1'), ...pass, ...pass, ...pass], false)
  const hand = s.lastHand as HistoryHand
  const one = savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand], new Map([[hand.number, hole[1]]]))[0]

  it('выгрузка: карта стола — строкой после карт на руках, до ходов префлопа; флоп — с ней', () => {
    const text = handText(one)
    expect(text).toContain('*** HOLE CARDS ***\nDealt to P0 [Ah Ad Kh Kd Qh]\nBoard dealt with hole cards [7s]\nP0: calls 5')
    expect(text).toContain('*** FLOP *** [7s] [8s 9d]')
    expect(text).toContain('*** TURN *** [7s 8s 9d] [Td]')
    expect(text).toContain('*** RIVER *** [7s 8s 9d Td] [Js]')
    expect(text).toContain('Board [7s 8s 9d Td Js]')
  })

  it('история раздачи: карта — у «Префлопа»', () => {
    const view = historyHandView(one)
    expect(view.streets.map((x) => x.board)).toEqual([['7s'], ['7s', '8s', '9d'], ['7s', '8s', '9d', 'Td'], ['7s', '8s', '9d', 'Td', 'Js']])
  })

  it('ва-банк до флопа: шансы считают карту стола известной', () => {
    // У P1 — 7s на столе ни к чему; ва-банк префлоп и колл — шансы по столу из одной известной карты
    const nl: OwnGame = { ...game, limit: 'nolimit' }
    const table = newTable(['p0', 'p1'], { cards: 'phones', games: [nl], game: nl.id })
    const allIn = play(table, [start('p0', deck), allin('p0'), call('p1')], false).lastHand!.record!
    expect(allIn.board).toHaveLength(5)
    const odds = allInOdds(allIn)
    expect(odds?.street).toBe('preflop')
    const pre = equity(allIn.game.variant, [hole[1], hole[0]], ['7s'], 5)!
    const none = equity(allIn.game.variant, [hole[1], hole[0]], [], 5)!
    // Места по порядку: P0 (у него hole[1]), P1
    expect(odds?.players.map((p) => p.id)).toEqual(['p0', 'p1'])
    expect(odds?.players.map((p) => p.percent)).toEqual(percents(pre))
    expect(pre).not.toEqual(none)
  })
})

describe('круг без новых карт (#335, Р-124): выгрузка и история раздачи', () => {
  const pause: OwnGame = { id: 'own-pause', name: 'Холдем с паузой', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 0, 2], limit: 'nolimit' }
  // Хедз-ап: кнопка P0, сдача — сначала P1
  const hole = [
    ['2c', '7d'],
    ['Ah', 'Ad'],
  ]
  const deck = () => stackedDeck(hole, ['7s', '8s', '9d', 'Td', 'Js'])
  const pass = [check('p1'), check('p0')]
  function one(game: OwnGame, steps: Parameters<typeof play>[1], settings: Parameters<typeof newTable>[1] = {}): SavedHand {
    const t = newTable(['p0', 'p1'], { cards: 'phones', games: [game], game: game.id, ...settings })
    const s = play(t, [start('p0', deck()), ...steps], false)
    const hand = s.lastHand as HistoryHand
    return savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand], new Map([[hand.number, hole[1]]]))[0]
  }
  const labels = (h: SavedHand) => historyHandView(h).streets.map((x) => x.label)

  it('до конца: тёрн — без новых карт, с ходами; в выгрузке — без пустых скобок', () => {
    const h = one(pause, [call('p0'), check('p1'), ...pass, ...pass, ...pass])
    const text = handText(h)
    expect(text).toContain('*** FLOP *** [7s 8s 9d]\nP1: checks')
    expect(text).toContain('*** TURN *** [7s 8s 9d]\nP1: checks\nP0: checks')
    expect(text).toContain('*** RIVER *** [7s 8s 9d] [Td Js]')
    expect(text).not.toContain('[]')
    const view = historyHandView(h)
    expect(view.streets.map((x) => x.label)).toEqual(['Префлоп', 'Флоп', 'Тёрн — без новых карт', 'Ривер'])
    expect(view.streets.map((x) => x.board.length)).toEqual([0, 3, 3, 5])
    expect(view.streets[2].moves).toEqual(['P1: чек', 'P0: чек'])
  })

  it('все спасовали на флопе — круга без карт нет ни в истории, ни в выгрузке', () => {
    const h = one(pause, [call('p0'), check('p1'), raise('p1', 20), fold('p0')])
    expect(labels(h)).toEqual(['Префлоп', 'Флоп'])
    const text = handText(h)
    expect(text).not.toContain('TURN')
    expect(text).toContain('(small blind) folded on the Flop')
  })

  it('олл-ин на флопе — круг без карт показан без ходов: карты дальше открывались', () => {
    const h = one(pause, [call('p0'), check('p1'), allin('p1'), call('p0')])
    const view = historyHandView(h)
    expect(view.streets.map((x) => x.label)).toEqual(['Префлоп', 'Флоп', 'Тёрн — без новых карт', 'Ривер'])
    expect(view.streets[2].moves).toEqual([])
    const text = handText(h)
    expect(text).toContain('*** TURN *** [7s 8s 9d]\n*** RIVER *** [7s 8s 9d] [Td Js]')
    expect(text).not.toContain('[]')
  })

  it('олл-ин на флопе и два прогона: круг без карт — общий, у бордов — только ривер', () => {
    const choose = (from: string) => ({ from, msg: { type: 'runChoice' as const, times: 2 } })
    const h = one(pause, [call('p0'), check('p1'), allin('p1'), call('p0'), choose('p0'), choose('p1')], { maxRuns: 2 })
    expect(h.hand.record?.runs).toHaveLength(2)
    const text = handText(h)
    expect(text).toContain('*** TURN *** [7s 8s 9d]\n*** FIRST RIVER *** [7s 8s 9d] [Td Js]')
    expect(text).toContain('*** SECOND RIVER *** [7s 8s 9d] [')
    expect(text).not.toContain('FIRST TURN')
    expect(text).not.toContain('[]')
    expect(labels(h)).toEqual(['Префлоп', 'Флоп', 'Тёрн — без новых карт'])
  })

  it('первый круг без карт (0-3-2): «*** FLOP ***» без скобок; пас до него — флопа нет', () => {
    const first: OwnGame = { ...pause, id: 'own-first', board: [0, 3, 2] }
    const h = one(first, [call('p0'), check('p1'), ...pass, ...pass, ...pass])
    const text = handText(h)
    expect(text).toContain('*** FLOP ***\nP1: checks')
    expect(text).toContain('*** TURN *** [7s 8s 9d]')
    expect(text).toContain('*** RIVER *** [7s 8s 9d] [Td Js]')
    expect(text).not.toContain('[]')
    expect(labels(h)).toEqual(['Префлоп', 'Флоп — без новых карт', 'Тёрн', 'Ривер'])
    const folded = one(first, [raise('p0', 30), fold('p1')])
    expect(labels(folded)).toEqual(['Префлоп'])
    expect(handText(folded)).not.toContain('FLOP')
  })

  it('круг без карт последним (3-2-0): олл-ин на тёрне — ривер есть: раздача дошла до вскрытия', () => {
    const last: OwnGame = { ...pause, id: 'own-last', board: [3, 2, 0] }
    const h = one(last, [call('p0'), check('p1'), ...pass, allin('p1'), call('p0')])
    expect(labels(h)).toEqual(['Префлоп', 'Флоп', 'Тёрн', 'Ривер — без новых карт'])
    expect(handText(h)).toContain('*** RIVER *** [7s 8s 9d Td Js]\n*** SHOW DOWN ***')
    // Пас на тёрне — ривера нет
    const folded = one(last, [call('p0'), check('p1'), ...pass, raise('p1', 20), fold('p0')])
    expect(labels(folded)).toEqual(['Префлоп', 'Флоп', 'Тёрн'])
    expect(handText(folded)).not.toContain('RIVER')
  })
})

describe('борды игры (#337, Р-125): выгрузка и история раздачи', () => {
  const five: OwnGame = { id: 'own-five', name: 'Пять бордов', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', boards: 5 }
  // Хедз-ап: кнопка P0, сдача — сначала P1
  const hole = [
    ['2c', '7d'],
    ['Ah', 'Ad'],
  ]
  const boards = [
    ['7s', '8s', '9d', 'Td', 'Js'],
    ['2s', '3s', '4d', '5d', '6h'],
    ['Kc', 'Qc', 'Jc', 'Tc', '9c'],
    ['2h', '3h', '4h', '5h', '7h'],
    ['Ks', 'Qs', '8d', '8c', '3d'],
  ]
  // Каждый круг стола — на каждый борд по порядку бордов
  const deck = () => stackedDeck(hole, [0, 3, 4].flatMap((at, k) => boards.flatMap((b) => b.slice(at, [3, 4, 5][k]))))
  const pass = [check('p1'), check('p0')]
  function one(steps: Parameters<typeof play>[1]): SavedHand {
    const t = newTable(['p0', 'p1'], { cards: 'phones', games: [five], game: five.id, maxRuns: 3 })
    const s = play(t, [start('p0', deck()), ...steps], false)
    const hand = s.lastHand as HistoryHand
    return savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand], new Map([[hand.number, hole[1]]]))[0]
  }

  it('до вскрытия: каждая улица — у каждого из пяти бордов своей строкой, без «Hand was run»', () => {
    const h = one([call('p0'), check('p1'), ...pass, ...pass, ...pass])
    expect(h.hand.record?.boards).toBe(5)
    const text = handText(h)
    const ord = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH']
    const flops = ord.map((o, b) => `*** ${o} FLOP *** [${boards[b].slice(0, 3).join(' ')}]`)
    expect(text).toContain(`${flops.join('\n')}\nP1: checks`)
    expect(text).toContain(`*** FIFTH TURN *** [Ks Qs 8d] [8c]\nP1: checks`)
    expect(text).toContain(`*** FIFTH RIVER *** [Ks Qs 8d 8c] [3d]\nP1: checks`)
    for (const [b, o] of ord.entries()) {
      expect(text).toContain(`*** ${o} SHOW DOWN ***`)
      expect(text).toContain(`${o} Board [${boards[b].join(' ')}]`)
    }
    expect(text).not.toContain('Hand was run')
    expect(text).not.toMatch(/\*\*\* (FLOP|TURN|RIVER) \*\*\*/)
    expect(text).not.toContain('[]')
  })

  it('пас на флопе: флоп всех бордов, без вскрытия и без тёрна', () => {
    const h = one([call('p0'), check('p1'), raise('p1', 20), fold('p0')])
    const text = handText(h)
    expect(text).toContain('*** FIFTH FLOP *** [Ks Qs 8d]')
    expect(text).not.toContain('TURN')
    expect(text).not.toContain('SHOW DOWN')
    expect(text).not.toContain('Hand was run')
  })

  it('история: у улицы — карты каждого борда, общих нет; слов «прогон» нет', () => {
    const h = one([call('p0'), check('p1'), ...pass, ...pass, ...pass])
    const view = historyHandView(h)
    expect(view.streets.map((x) => x.label)).toEqual(['Префлоп', 'Флоп', 'Тёрн', 'Ривер'])
    expect(view.streets.map((x) => x.board)).toEqual([[], [], [], []])
    expect(view.streets[0].boards).toEqual([[], [], [], [], []])
    expect(view.streets[1].boards).toEqual(boards.map((b) => b.slice(0, 3)))
    expect(view.streets[3].boards).toEqual(boards)
    expect(view.runs?.map((r) => r.label)).toEqual(['Борд 1', 'Борд 2', 'Борд 3', 'Борд 4', 'Борд 5'])
    expect(JSON.stringify(view)).not.toMatch(/[Пп]рог[он]/)
  })
})

describe('страддл (#222): выгрузка и история раздачи', () => {
  // Вчетвером: кнопка P0, малый P1, большой P2, страддл P3 — 20. P0 повышает до 60, все пас — 40 вернулись P0
  const t = newTable(['p0', 'p1', 'p2', 'p3'], { ...PHONES, straddle: true })
  const s = play(t, [start('p0', deckFor(HOLDEM_GAME)), raise('p0', 60), fold('p1'), fold('p2'), fold('p3')], false)
  const hand = s.lastHand as HistoryHand
  const one = savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand])[0]

  it('строка «posts straddle» после блайндов, рейз — от страддла', () => {
    const text = handText(one)
    expect(text).toContain('P1: posts small blind 5\nP2: posts big blind 10\nP3: posts straddle 20\n*** HOLE CARDS ***')
    expect(text).toContain('P0: raises 40 to 60\nP1: folds\nP2: folds\nP3: folds\nUncalled bet (40) returned to P0\nP0 collected 55 from pot')
  })

  it('история: «страддл 20» в шапке и первым ходом префлопа, банк префлопа — с ним', () => {
    const view = historyHandView(one)
    expect(view.head).toBe('Холдем, без лимита · блайнды 5/10, страддл 20')
    expect(view.streets[0].moves).toEqual(['P3: страддл 20', 'P0: рейз до 60', 'P1: пас', 'P2: пас', 'P3: пас'])
    expect(view.streets[0].pot).toBe(35)
  })
})

describe('рестраддл (#378): выгрузка и история раздачи', () => {
  // Шестеро, отметки у всех: страддл P3 — 20, рестраддл P4 — 40, P5 — 80, P0 (кнопка) — 160.
  // P1 повышает до 320, все пас — 160 вернулись P1
  const players = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5']
  const marks = players.map((id) => ({ from: id, msg: { type: 'straddleNext' as const, on: true } }))
  const t = play(newTable(players, { ...PHONES, straddle: 'optional', restraddle: true }), marks, false)
  const s = play(t, [start('p0', deckFor(HOLDEM_GAME)), raise('p1', 320), ...['p2', 'p3', 'p4', 'p5', 'p0'].map(fold)], false)
  const hand = s.lastHand as HistoryHand
  const one = savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand])[0]

  it('строка «posts straddle» на каждое звено, рейз — от последнего', () => {
    const text = handText(one)
    expect(text).toContain(
      'P1: posts small blind 5\nP2: posts big blind 10\nP3: posts straddle 20\nP4: posts straddle 40\nP5: posts straddle 80\nP0: posts straddle 160\n*** HOLE CARDS ***',
    )
    expect(text).toContain('P1: raises 160 to 320\nP2: folds\nP3: folds\nP4: folds\nP5: folds\nP0: folds\nUncalled bet (160) returned to P1\nP1 collected 470 from pot')
  })

  it('история: вся цепочка в шапке, звенья — своими строками, банк префлопа и итог — с ними', () => {
    const view = historyHandView(one)
    expect(view.head).toBe('Холдем, без лимита · блайнды 5/10, страддл 20 → 40 → 80 → 160')
    expect(view.streets[0].moves.slice(0, 5)).toEqual([
      'P3: страддл 20',
      'P4: рестраддл 40',
      'P5: рестраддл 80',
      'P0: рестраддл 160',
      'P1: рейз до 320',
    ])
    expect(view.streets[0].pot).toBe(5 + 10 + 20 + 40 + 80 + 160)
    expect(hand.payouts).toEqual({ p1: 470 })
  })
})

describe('бомб-пот (#338): выгрузка и история раздачи', () => {
  // Трое, взнос 2 BB = 20 с каждого; блайндов нет. Флоп: P1 ставит 40, P2 и P0 пас — 40 вернулись P1
  const t = newTable(['p0', 'p1', 'p2'], { ...PHONES, bombPot: { bb: 2, every: 1, boards: 1 } })
  const s = play(t, [start('p0', deckFor(HOLDEM_GAME)), raise('p1', 40), fold('p2'), fold('p0')], false)
  const hand = s.lastHand as HistoryHand
  const one = savedHands(roomEvening('KQ7MZP', s, 'p0'), [hand])[0]

  it('взносы — строками «posts the ante», блайндов нет ни в ходах, ни в итоге', () => {
    const text = handText(one)
    expect(text).toContain('P0: posts the ante 20\nP1: posts the ante 20\nP2: posts the ante 20\n*** HOLE CARDS ***')
    expect(text).not.toContain('small blind')
    expect(text).not.toContain('big blind')
    expect(text).toContain('*** FLOP *** [')
    expect(text).toContain('P1: bets 40\nP2: folds\nP0: folds\nUncalled bet (40) returned to P1\nP1 collected 60 from pot')
    expect(text).toContain('Seat 1: P0 (button) folded on the Flop')
  })

  it('история: банк флопа — сумма взносов, у раздачи итог без блайндов', () => {
    const view = historyHandView(one)
    const flop = view.streets.find((x) => x.moves.includes('P1: рейз до 40'))
    expect(flop?.pot).toBe(60)
  })
})

describe('выгрузка раздачи текстом покер-румов', () => {
  const { first, second } = evening()

  it('шапка, места, блайнды, ходы по улицам, вскрытие и итог', () => {
    const text = handText(saved('p2', first, ['2c', '7d']))
    const lines = text.split('\n')
    expect(lines[0]).toMatch(/^PokerStars Hand #\d+0001: Hold'em No Limit \(5\/10\) - \d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/)
    expect(lines[1]).toBe("Table 'Стол KQ7MZP' 9-max Seat #1 is the button")
    expect(lines.slice(2, 5)).toEqual(['Seat 1: P0 (1000 in chips)', 'Seat 2: P1 (1000 in chips)', 'Seat 3: P2 (1000 in chips)'])
    expect(text).toContain('P1: posts small blind 5\nP2: posts big blind 10\n*** HOLE CARDS ***\nDealt to P2 [2c 7d]')
    expect(text).toContain('P0: raises 20 to 30\nP1: calls 25\nP2: folds\n*** FLOP *** [2s 7h 9d]\nP1: checks\nP0: checks')
    expect(text).toContain('*** TURN *** [2s 7h 9d] [Jc]')
    expect(text).toContain('*** RIVER *** [2s 7h 9d Jc] [3s]')
    expect(text).toMatch(/\*\*\* SHOW DOWN \*\*\*\nP0: shows \[Ah Ad\] \(.+\)\nP1: shows \[Kh Qh\] \(.+\)\nP0 collected 70 from pot/)
    expect(text).toContain('*** SUMMARY ***\nTotal pot 70 | Rake 0\nBoard [2s 7h 9d Jc 3s]')
    expect(text).toMatch(/Seat 1: P0 \(button\) showed \[Ah Ad\] and won \(70\) with .+/)
    expect(text).toMatch(/Seat 2: P1 \(small blind\) showed \[Kh Qh\] and lost with .+/)
    expect(text).toContain('Seat 3: P2 (big blind) folded before Flop')
  })

  it('банк без вскрытия: непокрытая ставка вернулась, карты взявшего — только ему', () => {
    const hidden = hiddenOf(second.record)
    expect(Object.keys(hidden).sort()).toEqual(['p0', 'p1', 'p2'])
    const cards = hidden.p1.join(' ')

    // У сбросившего (#278) — свои карты из записи, чужих закрытых нет
    const theirs = handText(saved('p0', second))
    expect(theirs).toContain('P1: raises 20 to 30\nP2: folds\nP0: folds\nUncalled bet (20) returned to P1\nP1 collected 25 from pot')
    expect(theirs).toContain('Total pot 25 | Rake 0')
    expect(theirs).not.toContain(cards)
    expect(theirs).not.toContain(hidden.p2.join(' '))
    expect(theirs).toContain(`Dealt to P0 [${hidden.p0.join(' ')}]`)

    const mine = handText(saved('p1', second))
    expect(mine).toContain(`Dealt to P1 [${cards}]`)
    expect(mine).toContain('Seat 2: P1 (button) collected (25)')
  })

  it('чужие карты видны только вскрытые: карт сбросившего соседа в файле нет', () => {
    const text = handText(saved('p0', first))
    expect(text).toContain('Dealt to P0 [Ah Ad]')
    expect(text).not.toContain('2c 7d')
  })

  it('живые карты: без карт, блайнды — стола', () => {
    const live: HistoryHand = {
      number: 4,
      pots: [{ amount: 20, winners: ['a'] }],
      payouts: { a: 20 },
      live: {
        seats: [
          { id: 'a', name: 'Аня', chips: 500 },
          { id: 'b', name: 'Боря', chips: 400 },
        ],
        button: 0,
        log: [
          { street: 'preflop', playerId: 'a', type: 'call', bet: 10, allIn: false },
          { street: 'preflop', playerId: 'b', type: 'check', bet: 10, allIn: false },
          { street: 'flop', playerId: 'b', type: 'raise', bet: 20, allIn: false },
          { street: 'flop', playerId: 'a', type: 'fold', bet: 10, allIn: false },
        ],
      },
    }
    const table: EveningTable = { me: null, game: 'holdem', limit: 'nolimit', sb: 5, bb: 10, ante: 0, maxSeats: 9, tournament: false }
    const text = handText({ evening: 'local-X', code: null, startedAt: 0, number: 4, hand: live, table })
    expect(text).toContain("Hold'em No Limit (5/10)")
    expect(text).toContain("Table 'Стол на телефоне' 9-max Seat #1 is the button")
    expect(text).toContain('Аня: posts small blind 5\nБоря: posts big blind 10\n*** HOLE CARDS ***\nАня: calls 5\nБоря: checks\n*** FLOP ***\nБоря: bets 20\nАня: folds')
    expect(text).toContain('Uncalled bet (20) returned to Боря')
    expect(text).not.toContain('Dealt to')
  })

  it('все вечера — по порядку начала, в вечере — по номеру; против ботов — свой стол', () => {
    const { table, first: h1, second: h2 } = evening()
    const late = { ...roomEvening('KQ7MZP', table, 'p0'), id: 'late', startedAt: 10_000 }
    const bots = botsEvening('B1', table, 'p0')
    const text = handsText([...savedHands(late, [h2, h1]), ...savedHands(bots, [h1])])
    const heads = text.split('\n').filter((l) => l.startsWith('Table '))
    expect(heads).toEqual([
      "Table 'Против ботов' 9-max Seat #1 is the button",
      "Table 'Стол KQ7MZP' 9-max Seat #1 is the button",
      "Table 'Стол KQ7MZP' 9-max Seat #2 is the button",
    ])
    expect(text.split('\n\n\n')).toHaveLength(3)
    expect(handsText([])).toBe('')
  })

  it('омаха пот-лимит — в шапке; имена файлов', () => {
    const { table } = evening()
    const omaha = { ...eveningTable(table, 'p0'), game: 'omaha' as const, limit: 'pot' as const }
    const live: HistoryHand = { number: 1, pots: [], payouts: {}, live: { seats: [], button: 0, log: [] } }
    expect(handText({ evening: 'x', code: 'AAAAAA', startedAt: 0, number: 1, hand: live, table: omaha })).toContain('Omaha Pot Limit (5/10)')
    expect(handsFileName('2026-11-06')).toBe('fishki-hands-2026-11-06.txt')
    expect(handsFileName('2026-11-06', true)).toBe('fishki-hands-all-2026-11-06.txt')
  })
})
