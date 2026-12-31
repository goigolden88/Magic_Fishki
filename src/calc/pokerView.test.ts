import { describe, expect, it } from 'vitest'
import { bestHand, bestLow, HOLDEM, SHORT_DECK } from '../poker/cards'
import { finishedHand, handFor, keepHand, type HistoryHand } from '../poker/history'
import { allin, award, call, check, fold, newTable, play, raise, stackedDeck, start, type Step } from '../poker/testing'
import type { ClientBody } from '../poker/protocol'
import { hiddenOf, HOST_TAKEOVER_MS, onTime, viewFor, type TableState } from '../poker/table'
import type { SavedHand } from './evenings'
import { stackText } from './format'
import { finalStacks } from './pokerGame'
import { deckFor, HOLDEM_GAME } from '../poker/game'
import { ownGameDef, type OwnGame } from '../poker/ownGame'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import {
  actionsView,
  cardFace,
  dayTimeText,
  defaultWinners,
  historyHandView,
  historyList,
  lastHandLine,
  lastHandRecord,
  lastHandWins,
  liveHandView,
  myTurnMark,
  pauseNote,
  positionLabels,
  shortHand,
  shortLow,
  signalMark,
  straddleLine,
  tableView,
  toggleWinner,
  tournamentView,
  winnersReady,
} from './pokerView'

const three = (stacks: Record<string, number> = {}) => newTable(['p0', 'p1', 'p2'], {}, stacks)

describe('сделка поровну на экране турнира (#359)', () => {
  const MIN = 60_000
  const T = 2 * MIN
  const step = (from: string, msg: ClientBody, now = T): Step => ({ from, msg, now })
  // Четверо, фонд 1000 ₽, призы 50/30/20; c со 100 фишками выбыл в раздаче 1 — с фишками B 1110, H 1000, A 990
  function threeLeft(): TableState {
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 250, levelMinutes: 10, prizes: [50, 30, 20] }
    const base = structuredClone(newTable(['h', 'a', 'b', 'c'], { sb: 10, bb: 20, startingStack: 1000, format: 'tournament', tournament }))
    base.players.find((p) => p.id === 'c')!.chips = 100
    const s = play(base, [start('h'), allin('c'), fold('h'), fold('a'), call('b')], false)
    return play(s, [award('h', s.hand!.pots.map(() => ['b']), MIN)], false)
  }
  const shares = [
    { id: 'b', name: 'B', amount: 334 },
    { id: 'h', name: 'H', amount: 333 },
    { id: 'a', name: 'A', amount: 333 },
  ]

  it('можно предложить — игроку с фишками и ведущему; предпросмотр — доли каждому', () => {
    const s = threeLeft()
    expect(tournamentView(s, 'a', T)?.deal).toEqual({ canPropose: true, preview: { k: 3, shares }, vote: null, result: null })
    expect(tournamentView(s, 'c', T)?.deal).toMatchObject({ canPropose: false, preview: { k: 3 } })
    // До начала турнира — ни кнопки, ни долей
    expect(tournamentView(newTable(['h', 'a'], { format: 'tournament', tournament: DEFAULT_TOURNAMENT }), 'h', 0)?.deal).toEqual({
      canPropose: false,
      preview: null,
      vote: null,
      result: null,
    })
  })

  it('голосование: кто предложил, доли, секунды, мой ответ, кого ждём', () => {
    const s = play(threeLeft(), [step('b', { type: 'dealPropose' }), step('h', { type: 'dealVote', yes: true })], false)
    const mine = tournamentView(s, 'b', T + 10_500)?.deal
    expect(mine).toEqual({
      canPropose: false,
      preview: null,
      vote: { by: 'B', mine: true, shares, left: 50, answer: true, canAnswer: true, canCancel: true, waiting: ['A'] },
      result: null,
    })
    expect(tournamentView(s, 'a', T)?.deal.vote).toMatchObject({ mine: false, answer: null, canAnswer: true, canCancel: false, left: 60 })
    expect(tournamentView(s, 'c', T)?.deal.vote).toMatchObject({ canAnswer: false, canCancel: false })
  })

  it('итог: отказ — чей или «не ответили»; сделка состоялась — по сколько, места и призы — по долям', () => {
    const base = play(threeLeft(), [step('b', { type: 'dealPropose' })], false)
    const no = play(base, [step('a', { type: 'dealVote', yes: false })], false)
    expect(tournamentView(no, 'h', T)?.deal).toMatchObject({ canPropose: true, vote: null, result: { done: false, refusedBy: 'A' } })
    const silent = onTime(base, T + 60_000)!
    expect(tournamentView(silent, 'h', T + 60_000)?.deal.result).toEqual({ done: false, refusedBy: null })
    const done = play(base, [step('a', { type: 'dealVote', yes: true }), step('h', { type: 'dealVote', yes: true })], false)
    const v = tournamentView(done, 'h', T)!
    expect(v.ended).toBe(true)
    expect(v.deal).toEqual({ canPropose: false, preview: null, vote: null, result: { done: true, shares } })
    expect(v.results.map((r) => [r.name, r.prize])).toEqual([
      ['B', 334],
      ['H', 333],
      ['A', 333],
      ['C', 0],
    ])
  })

  it('знак (#442): кому предложили — раз; предложившему, ответившему и выбывшему — нет; новая сделка — новый знак', () => {
    const offered = play(threeLeft(), [step('b', { type: 'dealPropose' })], false)
    const mark = signalMark(offered, 'a')
    expect(mark).not.toBeNull()
    expect(signalMark(offered, 'h')).not.toBeNull()
    expect(signalMark(offered, 'b')).toBeNull()
    expect(signalMark(offered, 'c')).toBeNull()
    const answered = play(offered, [step('h', { type: 'dealVote', yes: true })], false)
    expect(signalMark(answered, 'h')).toBeNull()
    expect(signalMark(answered, 'a')).toBe(mark) // ответил другой — ждут меня так же, второго знака нет
    const again = play(offered, [step('b', { type: 'dealCancel' }, T + 5000), step('b', { type: 'dealPropose' }, T + 5000)], false)
    expect(signalMark(again, 'a')).not.toBeNull()
    expect(signalMark(again, 'a')).not.toBe(mark)
  })
})

describe('знак «стол ждёт вас» (#442)', () => {
  const ids = ['p0', 'p1', 'p2']
  const base: Omit<OwnGame, 'id' | 'name'> = { hole: 3, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }
  const DRAW: OwnGame = { ...base, id: 'own-d', name: 'Дро', hole: 5, board: [0, 0, 0], draw: 3 }
  const DISCARD: OwnGame = { ...base, id: 'own-c', name: 'Crazy Pineapple', discard: { after: 2, count: 1 } }
  const REVEAL: OwnGame = { ...base, id: 'own-r', name: 'Холдем с открытием', reveal: { after: 1, count: 1 } }
  const PRE = [call('p0'), call('p1'), check('p2')]
  const CHECKS = [check('p1'), check('p2'), check('p0')]
  const pick = (from: string, cards: number[], draw?: number): Step => ({ from, msg: { type: 'pickCards', cards, ...(draw ? { draw } : {}) } })
  const keep = (draw: number) => ['p1', 'p2', 'p0'].map((id) => pick(id, [], draw))
  const table = (game: OwnGame) => newTable(ids, { cards: 'phones', maxSeats: 6, games: [game], game: game.id })
  const deal = (game: OwnGame, steps: Step[]) => play(table(game), [start('p0', deckFor(ownGameDef(game))), ...steps], false)
  const markOf = (s: TableState, me: string) => signalMark(viewFor(s, me), me)
  // Метки, на которые телефон me подал бы знак за эти шаги, — как экран: сменилась на новую
  function signals(s: TableState, steps: Step[], me: string): string[] {
    const out: string[] = []
    let last: string | null = null
    for (const one of steps) {
      s = play(s, [one], true)
      const mark = markOf(s, me)
      if (mark !== null && mark !== last) out.push(mark)
      last = mark
    }
    return out
  }

  it('обмен: подошла моя очередь — знак, чужая и после ответа — нет', () => {
    const s = deal(DRAW, PRE)
    expect(markOf(s, 'p1')).not.toBeNull()
    for (const me of ['p2', 'p0', 'watcher']) expect(markOf(s, me)).toBeNull()
    const next = play(s, [pick('p1', [], 1)], false)
    expect(markOf(next, 'p1')).toBeNull()
    expect(markOf(next, 'p2')).not.toBeNull()
  })

  it('дро до последних торгов: ход и обмен — разные знаки, по одному на каждый; три обмена — три знака', () => {
    const first = start('p0', deckFor(ownGameDef(DRAW)))
    const steps = [first, ...PRE, ...keep(1), ...CHECKS, ...keep(2), ...CHECKS, ...keep(3), ...CHECKS.slice(0, 2)]
    for (const me of ids) {
      const all = signals(table(DRAW), steps, me)
      expect(new Set(all).size).toBe(all.length)
      expect(all.filter((m) => m.startsWith('pick-'))).toHaveLength(3)
      expect(all).toHaveLength(7) // и четыре хода
    }
    // Ва-банк: обмены подряд, торгов между ними нет
    const allIn = [first, allin('p0'), call('p1'), call('p2'), ...keep(1), ...keep(2), pick('p1', [], 3)]
    expect(signals(table(DRAW), allIn, 'p1').filter((m) => m.startsWith('pick-'))).toHaveLength(3)
  })

  it.each([
    ['сброс', DISCARD, [...PRE, ...CHECKS]],
    ['открытие своих карт', REVEAL, PRE],
  ] as [string, OwnGame, Step[]][])('%s: пауза началась — знак каждому, кто выбирает; ответил, сбросил, смотрит — нет', (_, game, steps) => {
    const s = deal(game, steps)
    for (const me of ids) expect(markOf(s, me)).not.toBeNull()
    expect(markOf(s, 'watcher')).toBeNull()
    const answered = play(s, [pick('p1', [0])], false)
    expect(markOf(answered, 'p1')).toBeNull()
    // Та же пауза: ответил сосед, связь пропала и вернулась — метка прежняя
    const back = play(answered, [{ from: 'p2', online: false }, { from: 'p2', online: true }], true)
    expect(markOf(back, 'p2')).toBe(markOf(s, 'p2'))
    const folded = deal(game, [fold('p0'), call('p1'), check('p2'), ...(game === DISCARD ? CHECKS.slice(0, 2) : [])])
    expect(markOf(folded, 'p1')).not.toBeNull()
    expect(markOf(folded, 'p0')).toBeNull()
  })

  it('отошёл в турнире — паузу карт из-за него не держат, знака нет', () => {
    const t = newTable(ids, { cards: 'phones', games: [DISCARD], game: DISCARD.id, format: 'tournament', tournament: DEFAULT_TOURNAMENT })
    const s = play(t, [start('p0', deckFor(ownGameDef(DISCARD))), ...PRE, ...CHECKS], false)
    expect(markOf(s, 'p2')).not.toBeNull()
    const away = play(s, [{ from: 'p2', msg: { type: 'sitOut', sittingOut: true } }], false)
    expect(away.cardPick).not.toBeNull()
    expect(markOf(away, 'p2')).toBeNull()
    expect(markOf(away, 'p1')).toBe(markOf(s, 'p1'))
  })

  it('«Сколько раз прогнать?»: выбирающему — знак; ответил или сбросил — нет, смена ответа — тоже', () => {
    const choose = (from: string, times: number): Step => ({ from, msg: { type: 'runChoice', times } })
    const t = newTable(ids, { cards: 'phones', maxRuns: 3 })
    const s = play(t, [start('p0', stackedDeck([])), allin('p0'), call('p1'), fold('p2')], false)
    const mark = markOf(s, 'p1')
    expect(mark).not.toBeNull()
    expect(markOf(s, 'p0')).not.toBeNull()
    expect(markOf(s, 'p2')).toBeNull()
    const one = play(s, [choose('p0', 2)], false)
    expect(markOf(one, 'p0')).toBeNull()
    expect(markOf(one, 'p1')).toBe(mark)
    expect(markOf(play(one, [choose('p0', 3)], false), 'p0')).toBeNull()
  })

  it('обычный ход — метка хода, как была; метка для хода заранее на выбор не отзывается', () => {
    const s = play(three(), [start('p0')], false)
    expect(signalMark(s, 'p0')).toBe(myTurnMark(s, 'p0'))
    expect(signalMark(s, 'p0')).toBe('1-0')
    expect(signalMark(s, 'p1')).toBeNull()
    expect(signalMark(three(), 'p0')).toBeNull()
    expect(myTurnMark(deal(DRAW, PRE), 'p1')).toBeNull()
  })
})

// Запись раздачи, как в копии на телефоне; без стола вечера — как записи до Р-54
const savedOf = (hand: HistoryHand): SavedHand => ({ evening: 'e', code: null, startedAt: 0, number: hand.number, hand })

describe('борды игры за столом (#337, Р-125)', () => {
  const two: OwnGame = { id: 'own-two', name: 'Двойной холдем', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', boards: 2 }
  const t = newTable(['p0', 'p1'], { cards: 'phones', games: [two], game: two.id })
  // Хедз-ап: кнопка p0, сдача с p1. Первый борд — тройка королей у p1, второй — тройка дам у p0
  const B1 = ['Ks', '7c', '3d', '8h', '4s']
  const B2 = ['Qs', '7d', '2c', '9h', '5s']
  const deck = stackedDeck([['Kc', 'Kd'], ['Qc', 'Qd']], [...B1.slice(0, 3), ...B2.slice(0, 3), B1[3], B2[3], B1[4], B2[4]])
  const pre = play(t, [start('p0', deck)], false)
  const flop = play(pre, [call('p0'), check('p1')], false)
  const noRuns = /[Пп]рог[он]/

  it('во время раздачи — все борды по порядку; рука — по каждому борду', () => {
    const v = tableView(viewFor(flop, 'p1'), 'p1', 0)
    expect(v.boards).toEqual([B1.slice(0, 3), B2.slice(0, 3)])
    expect(v.board).toEqual(B1.slice(0, 3))
    expect(v.runs).toBeNull()
    expect(v.myHand).toBe('Б1: тройка K · Б2: пара K')
    expect(tableView(viewFor(flop, 'p0'), 'p0', 0).myHand).toBe('Б1: пара Q · Б2: тройка Q')
  })

  it('рука коротко: у каждой комбинации — своё слово, ранг — значком; хай/лоу — с лоу', () => {
    const name = (hole: string, board: string) => shortHand(bestHand(HOLDEM, hole.split(' '), board.split(' ')))
    expect(name('Ah Jd', '8s 7c 4d 2c 9d')).toBe('старшая A')
    expect(name('Th Td', '8s 7c 4d 2c Kd')).toBe('пара 10')
    expect(name('Kh 7d', 'Ks 7c 2h 9d 3s')).toBe('две пары')
    expect(name('Qh Qd', 'Qs 7c 4d 2c 9d')).toBe('тройка Q')
    expect(name('Ah Kd', 'Qc Js Th 2d 3c')).toBe('стрит')
    expect(name('Ah 2h', '5h 8h Jh 3c 4d')).toBe('флеш')
    expect(name('Kh Kd', 'Ks 7c 7d 2h 3s')).toBe('фулл-хаус')
    expect(name('9h 9d', '9s 9c 2d 4h 5s')).toBe('каре 9')
    expect(name('9h 8h', '7h 6h 5h 2c 3d')).toBe('стрит-флеш')
    expect(name('Ah Kh', 'Qh Jh Th 2c 3d')).toBe('роял-флеш')
    expect(shortLow(bestLow(HOLDEM, ['Ac', '2d'], ['3h', '4s', '7c', 'Ks', '9d'])!)).toBe('лоу 7')
  })

  it('префлоп: борды пустые, руки ещё нет', () => {
    const v = tableView(viewFor(pre, 'p1'), 'p1', 0)
    expect(v.boards).toEqual([[], []])
    expect(v.myHand).toBeNull()
  })

  it('ход раздачи: у флопа — карты каждого борда, общих нет', () => {
    const live = liveHandView(viewFor(flop, 'p1'))
    expect(live?.streets.map((s) => s.label)).toEqual(['Префлоп', 'Флоп'])
    expect(live?.streets[1].board).toEqual([])
    expect(live?.streets[1].boards).toEqual([B1.slice(0, 3), B2.slice(0, 3)])
    expect(live?.boards).toEqual([B1.slice(0, 3), B2.slice(0, 3)])
    expect(JSON.stringify(live)).not.toMatch(noRuns)
  })

  it('после вскрытия — борды с победителями, как у прогонов; кулера и особой руки нет, слов «прогон» нет', () => {
    const s = play(flop, [allin('p1'), call('p0')], false)
    const v = tableView(viewFor(s, 'p1'), 'p1', 0)
    expect(v.boards).toBeNull()
    expect(v.runs?.map((r) => `${r.label}: ${r.winners}`)).toEqual(['Борд 1: P1 — Тройка, короли', 'Борд 2: P0 — Тройка, дамы'])
    expect(v.cooler).toBeNull()
    expect(v.special).toBeNull()
    const live = liveHandView(viewFor(s, 'p1'))
    expect(live?.ended).toBe(true)
    expect(live?.streets.map((x) => x.boards)).toEqual([
      [[], []],
      [B1.slice(0, 3), B2.slice(0, 3)],
      [B1.slice(0, 4), B2.slice(0, 4)],
      [B1, B2],
    ])
    expect(JSON.stringify([v, live, lastHandRecord(viewFor(s, 'p1'))])).not.toMatch(noRuns)
    const history = keepHand([], finishedHand(flop, s))
    const view = historyHandView(savedOf(handFor(history[0], 'p1')))
    expect(view.streets[1].boards).toEqual([B1.slice(0, 3), B2.slice(0, 3)])
    expect(view.runs).toHaveLength(2)
    expect(JSON.stringify(view)).not.toMatch(noRuns)
  })

  it('один борд — как прежде: бордов игры нет, у улиц — общие карты', () => {
    const one = play(newTable(['p0', 'p1', 'p2'], { cards: 'phones' }), [start('p0', stackedDeck([['2c', '7d'], ['Ah', 'Ad'], ['Kh', 'Qh']], ['2s', '7h', '9d'])), call('p0'), call('p1'), check('p2')], false)
    expect(tableView(one, 'p0', 0).boards).toBeNull()
    const live = liveHandView(one)
    expect(live?.streets[1].board).toEqual(['2s', '7h', '9d'])
    expect(Object.keys(live?.streets[1] ?? {})).not.toContain('boards')
  })
})

describe('открытия своих карт в ходе раздачи и истории (#341, Р-127)', () => {
  // Обязательно — после префлопа по 1, и по желанию в свой ход. Сдача с p1: p1 — K♠ 7♦, p2 — A♥ 2♣, p0 — Q♦ J♣
  const game: OwnGame = {
    id: 'own-open',
    name: 'Холдем с открытием',
    hole: 2,
    fromHand: 'any',
    deck: 52,
    order: 'standard',
    board: [3, 1, 1],
    limit: 'nolimit',
    reveal: { after: 1, count: 1 },
    flipAny: true,
  }
  const t = newTable(['p0', 'p1', 'p2'], { cards: 'phones', games: [game], game: game.id })
  const deck = stackedDeck([['Ks', '7d'], ['Ah', '2c'], ['Qd', 'Jc']], ['3h', '4h', '5h', '9s', '8s'])
  const flipStep = (from: string, cards: number[]): Step => ({ from, msg: { type: 'show', cards } })
  const pick = (from: string, cards: number[]): Step => ({ from, msg: { type: 'pickCards', cards } })
  // p0 (кнопка, первый на префлопе) открыл J♣ и уравнял; затем p1 и p2; после префлопа — обязательное открытие
  const pre = play(t, [start('p0', deck), flipStep('p0', [1]), call('p0'), call('p1'), check('p2')], false)
  const flop = play(pre, [pick('p1', [0]), pick('p2', [1]), pick('p0', [0])], false)
  const openedLine = 'После префлопа открыли: P1 K♠, P2 2♣, P0 Q♦'

  it('ход раздачи: открывший по желанию — на своём месте среди ходов; обязательное — строкой в конце круга', () => {
    const v = liveHandView(viewFor(flop, 'p2'))
    expect(v?.streets[0].moves).toEqual(['P0 открыл J♣', 'P0: колл до 10', 'P1: колл до 10', 'P2: чек', openedLine])
    // Открыл на флопе до хода
    const turn = play(flop, [flipStep('p1', [1]), check('p1')], false)
    expect(liveHandView(viewFor(turn, 'p0'))?.streets[1].moves).toEqual(['P1 открыл 7♦', 'P1: чек'])
  })

  it('«История» и прошлая раздача — те же строки; журнал ходов и деньги раздачи — как без открытий', () => {
    const end = play(flop, [flipStep('p1', [1]), fold('p1'), fold('p2')], false)
    const history = keepHand([], finishedHand(flop, end))
    const view = historyHandView(savedOf(handFor(history[0], 'p2')))
    expect(view.streets[0].moves).toEqual(['P0 открыл J♣', 'P0: колл до 10', 'P1: колл до 10', 'P2: чек', openedLine])
    expect(view.streets[1].moves).toEqual(['P1 открыл 7♦', 'P1: пас', 'P2: пас'])
    expect(view.rounds[0].moves.at(-1)).toBe(openedLine)
    expect(lastHandRecord(viewFor(end, 'p2'))?.rounds[1].moves).toEqual(['P1 открыл 7♦', 'P1: пас', 'P2: пас'])
    // Выгрузка для трекеров открытий не печатает
    expect(view.text).not.toMatch(/открыл/)
  })
})

describe('страддл по желанию за столом (#377, Р-135)', () => {
  const ids = ['p0', 'p1', 'p2', 'p3']

  it('кнопка — у кэша «по желанию»; между раздачами строка ставок без страддла; отметка — у места', () => {
    const t = newTable(ids, { straddle: 'optional' })
    expect(tableView(t, 'p1', 0)).toMatchObject({ canStraddle: true, straddleMark: 'utg', straddle: [] })
    const marked = play(t, [{ from: 'p3', msg: { type: 'straddleNext', on: true } }], false)
    expect(tableView(marked, 'p1', 0).seats.find((x) => x.id === 'p3')?.straddleNext).toBe(true)
    expect(tableView(marked, 'p1', 0).seats.find((x) => x.id === 'p2')?.straddleNext).toBe(false)
    // В раздаче — её страддл
    expect(tableView(play(marked, [start('p0')], false), 'p1', 0).straddle).toEqual([20])
  })

  it('обязательный — между раздачами 2 ББ, без кнопки; нет и турнир — без кнопки', () => {
    expect(tableView(newTable(ids, { straddle: true }), 'p1', 0)).toMatchObject({ canStraddle: false, straddleMark: null, straddle: [20] })
    expect(tableView(newTable(ids), 'p1', 0)).toMatchObject({ canStraddle: false, straddleMark: null, straddle: [] })
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10 }
    const cup = newTable(ids, { format: 'tournament', straddle: 'optional', restraddle: true, tournament })
    expect(tableView(cup, 'p1', 0)).toMatchObject({ canStraddle: false, straddleMark: null, straddle: [] })
  })
})

describe('рестраддл за столом (#378, Р-135)', () => {
  const six = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5']
  const marks = (players: string[]) => players.map((id) => ({ from: id, msg: { type: 'straddleNext' as const, on: true } }))

  it('отметка: по желанию с рестраддлом — «chain», обязательный с рестраддлом — «restraddle» (кнопка есть)', () => {
    expect(tableView(newTable(six, { straddle: 'optional', restraddle: true }), 'p1', 0)).toMatchObject({ canStraddle: true, straddleMark: 'chain' })
    expect(tableView(newTable(six, { straddle: true, restraddle: true }), 'p1', 0)).toMatchObject({
      canStraddle: true,
      straddleMark: 'restraddle',
      straddle: [20],
    })
  })

  it('в раздаче — суммы всех звеньев по журналу; между раздачами по желанию — пусто', () => {
    const t = play(newTable(six, { straddle: 'optional', restraddle: true }), marks(six), false)
    expect(tableView(t, 'p1', 0).straddle).toEqual([])
    const s = play(t, [start('p0')], false)
    expect(tableView(s, 'p1', 0).straddle).toEqual([20, 40, 80, 160])
  })

  it('строка над столом: до четырёх звеньев полностью, пять и больше — первое и последнее', () => {
    expect(straddleLine([20])).toBe('страддл 20')
    expect(straddleLine([20, 40, 80, 160])).toBe('страддл 20 → 40 → 80 → 160')
    expect(straddleLine([20, 40, 80, 160, 320, 640])).toBe('страддл 20 → … → 640')
    expect(straddleLine([20, 40, 80, 160, 320])).toBe('страддл 20 → … → 320')
  })

  it('ход раздачи: первое звено — «страддл», дальше — «рестраддл»', () => {
    const t = play(newTable(six, { straddle: 'optional', restraddle: true }), marks(['p3', 'p4', 'p5']), false)
    const live = liveHandView(play(t, [start('p0')], false))
    expect(live?.streets[0].moves).toEqual(['P3: страддл 20', 'P4: рестраддл 40', 'P5: рестраддл 80'])
  })
})

describe('бомб-пот за столом и в истории (#339, Р-126)', () => {
  // Трое, взнос 2 ББ = 20, само каждые 3 раздачи, 2 борда; у P2 — 12: олл-ин взносом
  const t = newTable(['p0', 'p1', 'p2'], { cards: 'phones', bombPot: { bb: 2, every: 3, boards: 2 } }, { p2: 12 })
  const deck = deckFor(HOLDEM_GAME)
  const mark = (on: boolean): Step => ({ from: 'p0', msg: { type: 'bombNext', on } })

  it('кнопка ведущего: видна только ведущему при включённом бомб-поте; отметка — строка «следующая — бомб-пот» у всех', () => {
    expect(tableView(t, 'p0', 0)).toMatchObject({ bomb: null, bombNext: false, bombMark: false })
    expect(tableView(t, 'p1', 0).bombMark).toBeNull()
    const marked = play(t, [mark(true)], false)
    expect(tableView(marked, 'p0', 0)).toMatchObject({ bombNext: true, bombMark: true })
    expect(tableView(marked, 'p1', 0)).toMatchObject({ bombNext: true, bombMark: null })
    // Повторное касание снимает
    expect(tableView(play(marked, [mark(false)], false), 'p1', 0).bombNext).toBe(false)
    // Без бомб-пота у стола — ни кнопки, ни строки
    expect(tableView(three(), 'p0', 0)).toMatchObject({ bomb: null, bombNext: false, bombMark: null })
  })

  it('раздача бомб-пота: плашка всю раздачу, два борда; ход раздачи — взнос «До флопа» вместо «Префлопа»', () => {
    const s = play(t, [mark(true), start('p0', deck)], false)
    const v = tableView(viewFor(s, 'p1'), 'p1', 0)
    expect(v.bomb).toBe('Бомб-пот · все по 2 ББ · 2 борда')
    expect(v.boards).toHaveLength(2)
    expect(v.bombNext).toBe(false) // отметка снята, вторая раздача — не по «каждые 3»
    const live = liveHandView(viewFor(s, 'p1'))
    expect(live?.streets[0]).toMatchObject({ label: 'До флопа', pot: 52, moves: ['Бомб-пот: все по 20', 'P2: 12, олл-ин'] })
    expect(live?.streets.map((x) => x.label)).not.toContain('Префлоп')
    // В ББ — как у ходов
    expect(liveHandView(viewFor(s, 'p1'), true)?.streets[0].moves).toEqual([`Бомб-пот: все по ${stackText(20, 10)}`, `P2: ${stackText(12, 10)}, олл-ин`])
  })

  it('«История»: пометка в списке, шапка — взнос вместо блайндов, первый круг — взнос; прошлая раздача — так же', () => {
    const s = play(t, [mark(true), start('p0', deck)], false)
    const end = play(s, [fold('p1')], false)
    expect(end.hand).toBeNull()
    const history = keepHand([], finishedHand(s, end))
    expect(historyList(history.map(savedOf))[0].bomb).toBe(true)
    const view = historyHandView(savedOf(history[0]))
    expect(view.head).toBe('Холдем, без лимита · бомб-пот, взнос 20')
    expect(view.streets[0]).toMatchObject({ label: 'До флопа', moves: ['Бомб-пот: все по 20', 'P2: 12, олл-ин'] })
    expect(view.streets.map((x) => x.label)).not.toContain('Префлоп')
    expect(view.rounds[0]).toEqual({ label: 'До флопа', moves: ['Бомб-пот: все по 20', 'P2: 12, олл-ин'] })
    expect(lastHandRecord(end)?.rounds[0]).toEqual({ label: 'До флопа', moves: ['Бомб-пот: все по 20', 'P2: 12, олл-ин'] })
    expect(tableView(end, 'p0', 0).bomb).toBeNull()
  })

  it('обычная раздача — без плашки и пометки; перед третьей — «следующая — бомб-пот» сама, по «каждые 3»', () => {
    const second = play(t, [start('p0', deck)], false)
    expect(second.hand?.bomb).toBeUndefined()
    const v = tableView(second, 'p1', 0)
    expect(v.bomb).toBeNull()
    expect(v.bombNext).toBe(false) // вторая — следом
    expect(liveHandView(second)?.streets[0].label).toBe('Префлоп')
    let s = second
    while (s.hand && s.hand.toAct !== -1) s = play(s, [fold(s.hand.seats[s.hand.toAct].id)], false)
    const history = keepHand([], finishedHand(second, s))
    expect(historyList(history.map(savedOf))[0]).not.toHaveProperty('bomb')
    expect(historyHandView(savedOf(history[0])).head).toMatch(/блайнды 5\/10$/)
    const next = play(s, [start('p0', deck)], false)
    // Идёт вторая — следующая, третья, бомб-пот: строка у всех и во время раздачи
    expect(tableView(next, 'p2', 0)).toMatchObject({ bomb: null, bombNext: true })
  })
})

describe('лимит в шапке раздачи из «Истории» (#422)', () => {
  const s = play(newTable(['p0', 'p1'], { cards: 'phones', limit: 'fixed' }), [start('p0', deckFor(HOLDEM_GAME))], false)
  const saved = savedOf(finishedHand(s, play(s, [fold('p0')], false))!)
  // Стол к концу вечера играет уже другую: омаха, пот-лимит
  const table = { me: 'p0', game: 'omaha' as const, limit: 'pot' as const, sb: 5, bb: 10, ante: 0, maxSeats: 9, tournament: false }

  it('из записи раздачи, а не стола; в старой записи поля нет — стола, как раньше', () => {
    expect(historyHandView({ ...saved, table }).head).toBe('Холдем, фикс-лимит · блайнды 5/10')
    const { limit: _limit, ...old } = saved.hand.record!
    expect(historyHandView({ ...saved, table, hand: { ...saved.hand, record: old } }).head).toBe('Холдем, пот-лимит · блайнды 5/10')
  })
})

describe('панель ставок при фикс-лимите (#333)', () => {
  const game: OwnGame = { id: 'own-fix', name: 'Холдем фикс', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'fixed' }
  const t = newTable(['p0', 'p1', 'p2'], { cards: 'phones', games: [game], game: game.id })

  it('до флопа: одна сумма «Рейз до 20», без быстрых сумм; повышения по кругу — 30, 40, дальше рейза нет', () => {
    let s = play(t, [start('p0', deckFor(ownGameDef(game)))], false)
    const first = actionsView(s, 'p0')
    expect(first).toMatchObject({ myTurn: true, call: 10, raise: { label: 'Рейз', min: 20, max: 20, quick: [] }, allIn: null })
    expect(first?.fixed).toBe('Фикс-лимит: ещё 3 повышения')
    s = play(s, [raise('p0', 20), raise('p1', 30), raise('p2', 40)], false)
    const capped = actionsView(s, 'p0')
    expect(capped?.raise).toBeNull()
    expect(capped?.allIn).toBeNull()
    expect(capped?.fixed).toBe('Потолок: повышать больше нельзя')
  })

  it('без лимита и пот-лимит — строки фикс-лимита нет', () => {
    const s = play(three(), [start('p0')], false)
    expect(actionsView(s, 'p0')?.fixed).toBeUndefined()
  })
})

describe('экран стола', () => {
  it('префлоп: кнопка, блайнды, банк, чей ход; кнопки хода — у того, чей ход', () => {
    const s = play(three(), [start('p0')], false)
    const v = tableView(s, 'p0', 0)
    expect(v.seats.map((x) => [x.name, x.chips, x.bet, x.button, x.position, x.toAct])).toEqual([
      ['P0', 1000, 0, true, 'BTN', true],
      ['P1', 995, 5, false, 'SB', false],
      ['P2', 990, 10, false, 'BB', false],
    ])
    expect([v.stageLabel, v.handNumber, v.pot, v.toActName]).toEqual(['Префлоп', 1, 15, 'P0'])
    expect(v.pots).toEqual([])
    expect(v.actions).toEqual({
      myTurn: true,
      check: false,
      call: 10,
      raise: {
        label: 'Рейз',
        min: 20,
        max: 1000,
        allIn: true,
        potLimit: null,
        // До флопа — «Мин» и множители ББ (Р-62)
        quick: [
          { label: 'Мин', to: 20 },
          { label: '2,5 ББ', to: 25 },
          { label: '3 ББ', to: 30 },
          { label: '4 ББ', to: 40 },
        ],
        // Ползунок (Р-69): банк после колла — 15 + 10; прилипает к быстрым суммам до флопа
        spot: { preflop: true, currentBet: 10, pot: 25, bb: 10, pre: [25, 30, 40] },
      },
      allIn: 1000,
    })
    // Не мой ход — те же кнопки, неактивны
    expect(tableView(s, 'p1', 0).actions).toMatchObject({ myTurn: false, check: false, call: 5 })
    expect(v.canStart).toBe(false)
  })

  it('хедз-ап: кнопка ставит малый блайнд; на новой улице — «Ставка» и «Чек»', () => {
    const s = play(newTable(['p0', 'p1']), [start('p0'), call('p0')], false)
    expect(tableView(s, 'p0', 0).seats.map((x) => [x.button, x.position, x.bet])).toEqual([
      [true, 'BTN/SB', 10],
      [false, 'BB', 10],
    ])
    const flop = play(s, [{ from: 'p1', msg: { type: 'act', action: { type: 'check' } } }], false)
    const v = tableView(flop, 'p1', 0)
    expect(v.stageLabel).toBe('Флоп')
    expect(v.actions).toMatchObject({ myTurn: true, check: true, call: 0, raise: { label: 'Ставка', min: 10 } })
  })

  it('подписи позиций — по числу играющих, от кнопки по ходу', () => {
    expect(positionLabels(2)).toEqual(['BTN/SB', 'BB'])
    expect(positionLabels(3)).toEqual(['BTN', 'SB', 'BB'])
    expect(positionLabels(4)).toEqual(['BTN', 'SB', 'BB', 'UTG'])
    expect(positionLabels(5)).toEqual(['BTN', 'SB', 'BB', 'UTG', 'CO'])
    expect(positionLabels(6)).toEqual(['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'])
    expect(positionLabels(7)).toEqual(['BTN', 'SB', 'BB', 'UTG', 'LJ', 'HJ', 'CO'])
    expect(positionLabels(8)).toEqual(['BTN', 'SB', 'BB', 'UTG', 'MP', 'LJ', 'HJ', 'CO'])
    expect(positionLabels(9)).toEqual(['BTN', 'SB', 'BB', 'UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO'])
  })

  it('позиции на местах: от кнопки; хедз-ап — «BTN/SB» и «BB»; не сданный — без позиции', () => {
    const ids = ['p0', 'p1', 'p2', 'p3', 'p4']
    const five = play(newTable(ids), [start('p0')], false)
    expect(tableView(five, 'p0', 0).seats.map((x) => x.position)).toEqual(['BTN', 'SB', 'BB', 'UTG', 'CO'])
    // Следующая раздача — кнопка у P1
    const next = play(five, [fold('p3'), fold('p4'), fold('p0'), fold('p1'), award('p0', [['p2']]), start('p0')], false)
    expect(tableView(next, 'p0', 0).seats.map((x) => x.position)).toEqual(['CO', 'BTN', 'SB', 'BB', 'UTG'])

    const heads = play(newTable(['p0', 'p1']), [start('p0')], false)
    expect(tableView(heads, 'p1', 0).seats.map((x) => x.position)).toEqual(['BTN/SB', 'BB'])

    const out = play(three(), [{ from: 'p1', msg: { type: 'sitOut', sittingOut: true } }, start('p0')], false)
    expect(tableView(out, 'p0', 0).seats.map((x) => [x.name, x.position, x.sittingOut])).toEqual([
      ['P0', 'BTN/SB', false],
      ['P1', null, true],
      ['P2', 'BB', false],
    ])
    // Между раздачами позиций нет
    expect(tableView(three(), 'p0', 0).seats.map((x) => x.position)).toEqual([null, null, null])
  })

  it('между раздачами: начать может только ведущий и когда двое с фишками', () => {
    const s = three()
    expect(tableView(s, 'p0', 0)).toMatchObject({ canStart: true, isHost: true, stage: null, actions: null, hostName: 'P0' })
    expect(tableView(s, 'p1', 0)).toMatchObject({ canStart: false, isHost: false })
    expect(tableView(newTable(['p0']), 'p0', 0).canStart).toBe(false)
    const out = play(s, [{ from: 'p1', msg: { type: 'sitOut', sittingOut: true } }, { from: 'p2', msg: { type: 'sitOut', sittingOut: true } }], false)
    expect(tableView(out, 'p0', 0).canStart).toBe(false)
  })

  it('побочный банк виден во время торгов, когда кто-то олл-ин; неуравненная ставка — не банк', () => {
    const s = play(three({ p1: 100 }), [start('p0'), call('p0'), allin('p1'), call('p2'), call('p0')], false)
    expect(tableView(s, 'p0', 0)).toMatchObject({ stageLabel: 'Флоп', pot: 300, pots: [] })
    // Флоп: первым ходит P2 (P1 олл-ин)
    const bet = play(s, [raise('p2', 200)], false)
    expect(tableView(bet, 'p0', 0)).toMatchObject({ pot: 500, pots: [] })
    const turn = play(bet, [call('p0')], false)
    expect(tableView(turn, 'p0', 0).pots).toEqual([
      {
        label: 'Основной банк',
        amount: 300,
        eligible: [
          { id: 'p0', name: 'P0' },
          { id: 'p1', name: 'P1' },
          { id: 'p2', name: 'P2' },
        ],
      },
      {
        label: 'Побочный банк',
        amount: 400,
        eligible: [
          { id: 'p0', name: 'P0' },
          { id: 'p2', name: 'P2' },
        ],
      },
    ])
    expect(tableView(turn, 'p1', 0).actions).toBeNull() // олл-ин — ходить нечем
  })

  it('неполный олл-ин не открывает торги ходившему: только колл или пас', () => {
    const s = play(three({ p1: 150 }), [start('p0'), raise('p0', 100), allin('p1'), call('p2')], false)
    expect(tableView(s, 'p0', 0).actions).toEqual({ myTurn: true, check: false, call: 50, raise: null, allIn: null })
  })

  it('не хватает на минимальный рейз — только олл-ин', () => {
    const s = play(three({ p0: 15 }), [start('p0')], false)
    expect(tableView(s, 'p0', 0).actions).toMatchObject({ call: 10, raise: null, allIn: 15 })
  })

  it('торги закрыты: банк с одним претендентом отмечен сам; «Раздать» — когда отмечены все', () => {
    const s = play(three(), [start('p0'), fold('p0'), fold('p1')], false)
    const v = tableView(s, 'p0', 0)
    expect([v.stage, v.stageLabel, v.actions, v.toActName]).toEqual(['showdown', 'Торги закрыты', null, null])
    expect(v.pots).toEqual([{ label: 'Банк', amount: 10, eligible: [{ id: 'p2', name: 'P2' }] }])
    expect(defaultWinners(s)).toEqual([['p2']])
    expect(winnersReady(s, defaultWinners(s))).toBe(true)

    const many = play(three({ p1: 100 }), [start('p0'), call('p0'), allin('p1'), call('p2'), call('p0')], false)
    const down = play(many, [raise('p2', 200), call('p0'), raise('p2', 700), call('p0')], false)
    expect(down.hand?.stage).toBe('showdown')
    expect(tableView(down, 'p0', 0).pots.map((p) => [p.label, p.amount])).toEqual([
      ['Основной банк', 300],
      ['Побочный банк', 1800],
    ])
    let winners = defaultWinners(down)
    expect(winners).toEqual([[], []])
    expect(winnersReady(down, winners)).toBe(false)
    winners = toggleWinner(winners, 0, 'p1')
    winners = toggleWinner(winners, 1, 'p0')
    winners = toggleWinner(winners, 1, 'p2')
    expect(winners).toEqual([['p1'], ['p0', 'p2']])
    expect(winnersReady(down, winners)).toBe(true)
    expect(toggleWinner(winners, 1, 'p0')).toEqual([['p1'], ['p2']])
  })

  it('«Взять ведение» — у остальных, когда ведущий вне сети дольше минуты', () => {
    const s = play(three(), [{ from: 'p0', online: false, now: 1000 }], false)
    expect(tableView(s, 'p1', 1000 + HOST_TAKEOVER_MS).canTakeHost).toBe(false)
    expect(tableView(s, 'p1', 1001 + HOST_TAKEOVER_MS).canTakeHost).toBe(true)
    expect(tableView(s, 'p0', 1001 + HOST_TAKEOVER_MS).canTakeHost).toBe(false)
    expect(tableView(s, 'p1', 1001 + HOST_TAKEOVER_MS).seats[0]).toMatchObject({ online: false, isHost: true })
  })

  it('запрос докупа: ведущий видит, кто и сколько; игрок — что ждёт', () => {
    const s = play(three(), [{ from: 'p1', msg: { type: 'rebuy', amount: 500 } }], false)
    expect(tableView(s, 'p0', 0).rebuyRequests).toEqual([{ playerId: 'p1', name: 'P1', amount: 500 }])
    expect(tableView(s, 'p1', 0).myRebuy).toBe(500)
    expect(tableView(s, 'p2', 0).myRebuy).toBeNull()
  })

  it('итог прошлой раздачи и стеки на конец игры', () => {
    const s = play(three(), [start('p0'), fold('p0'), fold('p1'), award('p0', [['p2']])], false)
    // Банк 10: неуравненные 5 из большого блайнда вернулись P2 до банка
    expect(lastHandWins(s)).toEqual([{ name: 'P2', amount: 10 }])
    expect(finalStacks(s)).toEqual([
      { name: 'P0', chips: 1000, buyIn: 1000, diff: 0, left: false },
      { name: 'P1', chips: 995, buyIn: 1000, diff: -5, left: false },
      { name: 'P2', chips: 1005, buyIn: 1000, diff: 5, left: false },
    ])
    // Между раздачами кнопка — у места прошлой раздачи
    expect(tableView(s, 'p0', 0).seats.map((x) => x.button)).toEqual([true, false, false])
  })
})

describe('экран стола: карты на телефонах', () => {
  const PHONES = { cards: 'phones' as const }
  // Кнопка p0, сдача с p1: p1 — Kh Qh, p2 — 2c 7d, p0 — Ah Ad
  const deck = stackedDeck([['Kh', 'Qh'], ['2c', '7d'], ['Ah', 'Ad']], ['2s', '7h', '9d', 'Jc', '3s'])

  it('в раздаче: у мест рубашки, свои — под пальцем, сбросивший — без карт; общие — по улицам', () => {
    let s = play(newTable(['p0', 'p1', 'p2'], PHONES), [start('p0', deck)], false)
    const v = tableView(viewFor(s, 'p1'), 'p1', 0)
    expect(v.phoneCards).toBe(true)
    expect(v.seats.map((x) => x.cards)).toEqual([
      [null, null],
      [null, null],
      [null, null],
    ])
    expect(v.myCards).toEqual(['Kh', 'Qh'])
    expect(v.board).toEqual([])
    s = play(s, [call('p0'), fold('p1'), check('p2')], false)
    const flop = tableView(viewFor(s, 'p0'), 'p0', 0)
    expect(flop.board).toEqual(['2s', '7h', '9d'])
    expect(flop.seats.map((x) => x.cards)).toEqual([[null, null], null, [null, null]])
    expect(flop.myCards).toEqual(['Ah', 'Ad'])
    expect(flop.canShow).toBeNull()
  })

  it('после вскрытия: карты дошедших и что у них — у мест и в записи прошлой раздачи', () => {
    const steps = [start('p0', deck), call('p0'), fold('p1'), check('p2'), raise('p2', 20), call('p0')]
    for (let k = 0; k < 2; k++) steps.push(check('p2'), check('p0'))
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), steps, false)
    const v = tableView(viewFor(s, 'p1'), 'p1', 0)
    expect(v.stage).toBeNull()
    expect(v.board).toEqual(['2s', '7h', '9d', 'Jc', '3s'])
    expect(v.seats.map((x) => [x.cards, x.handName])).toEqual([
      [['Ah', 'Ad'], 'Пара, тузы'],
      [null, null],
      [['2c', '7d'], 'Две пары, семёрки и двойки'],
    ])
    expect(v.myCards).toBeNull()
    // Пятёрка — только у победителя; на столе подсвечены её карты
    const five = ['7d', '7h', '2c', '2s', 'Jc']
    expect(v.seats.map((x) => x.best)).toEqual([null, null, five])
    expect(v.boardWin).toEqual(['2s', '7h', 'Jc'])
    expect(lastHandRecord(viewFor(s, 'p1'))).toEqual({
      number: 1,
      board: ['2s', '7h', '9d', 'Jc', '3s'],
      players: [
        // note — пометка мака (#279): без мака — null
        { name: 'P0', cards: ['Ah', 'Ad'], hand: 'Пара, тузы', best: null, won: 0, note: null },
        { name: 'P1', cards: null, hand: null, best: null, won: 0, note: null },
        { name: 'P2', cards: ['2c', '7d'], hand: 'Две пары, семёрки и двойки', best: five, won: 65, note: null },
      ],
      rounds: [
        { label: 'Префлоп', moves: ['P0: колл до 10', 'P1: пас', 'P2: чек'] },
        { label: 'Флоп', moves: ['P2: рейз до 20', 'P0: колл до 20'] },
        { label: 'Тёрн', moves: ['P2: чек', 'P0: чек'] },
        { label: 'Ривер', moves: ['P2: чек', 'P0: чек'] },
      ],
      odds: null, // торги закрылись на ривере
    })
  })

  it('строка «Прошлая …» (#384): взявший, сумма, комбинация; и в следующей раздаче — с той же записью', () => {
    const steps = [start('p0', deck), call('p0'), fold('p1'), check('p2'), raise('p2', 20), call('p0')]
    for (let k = 0; k < 2; k++) steps.push(check('p2'), check('p0'))
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), steps, false)
    expect(lastHandLine(viewFor(s, 'p1'))).toBe('Прошлая 1 · P2 +65 · Две пары, семёрки и двойки')
    // Новая раздача: строка и запись прошлой — те же; чужих закрытых карт новой в ней нет
    const next = play(s, [start('p0', deck)], false)
    expect(next.hand?.number).toBe(2)
    const view = viewFor(next, 'p1')
    expect(lastHandLine(view)).toBe('Прошлая 1 · P2 +65 · Две пары, семёрки и двойки')
    expect(lastHandRecord(view)).toEqual(lastHandRecord(viewFor(s, 'p1')))
  })

  it('строка «Прошлая …»: без вскрытия — без комбинации, карт взявшего у других нет; раздач не было — строки нет', () => {
    expect(lastHandLine(newTable(['p0', 'p1'], PHONES))).toBeNull()
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), [start('p0', deck), raise('p0', 30), fold('p1'), fold('p2')], false)
    // Банк 25: неуравненное из рейза вернулось P0 до банка
    expect(lastHandLine(viewFor(s, 'p1'))).toBe('Прошлая 1 · P0 +25')
    const next = viewFor(play(s, [start('p0', deck)], false), 'p1')
    expect(lastHandRecord(next)?.players[0].cards).toBeNull()
    // Живые карты: итог — по банкам, без записи
    const live = play(three(), [start('p0'), fold('p0'), fold('p1'), award('p0', [['p2']])], false)
    expect(lastHandLine(live)).toBe('Прошлая 1 · P2 +10')
  })

  it('строка «Прошлая …»: взяли несколько — первым главный банк и «ещё N»', () => {
    const side = stackedDeck([['Tc', 'Js'], ['Kd', 'Kh'], ['Ah', 'Ad']], ['As', 'Th', 'Jd', '4c', '3s'])
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES, { p0: 100, p1: 300, p2: 300 }), [start('p0', side), allin('p0'), allin('p1'), call('p2')], false)
    expect(lastHandLine(viewFor(s, 'p2'))).toBe('Прошлая 1 · P0 +300 · Тройка, тузы · ещё 1')
  })

  it('ва-банк до ривера (#116): шансы дошедших — в прошлой раздаче и в той же раздаче из истории', () => {
    const steps = [start('p0', deck), call('p0'), fold('p1'), check('p2'), allin('p2'), call('p0')]
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), steps, false)
    const odds = lastHandRecord(viewFor(s, 'p1'))?.odds
    expect(odds).toMatch(/^Шансы на ва-банке \(флоп\): P0 \d+ %, P2 \d+ %$/)
    const [p0, p2] = [...(odds ?? '').matchAll(/(\d+) %/g)].map((m) => Number(m[1]))
    expect(p0 + p2).toBe(100)
    expect(p2).toBeGreaterThan(p0) // у P2 две пары против пары тузов
    const before = play(newTable(['p0', 'p1', 'p2'], PHONES), steps.slice(0, -1), false)
    const history = keepHand([], finishedHand(before, s))
    expect(historyHandView(savedOf(handFor(history[0], 'p1'))).odds).toBe(odds)
  })

  it('побочный банк: пятёрка — у победителя каждого банка, на столе — карты обеих пятёрок', () => {
    // p0 — короткий: тройка тузов берёт основной; побочный p1 и p2 — у p1 две пары, у p2 пара королей
    const side = stackedDeck([['Tc', 'Js'], ['Kd', 'Kh'], ['Ah', 'Ad']], ['As', 'Th', 'Jd', '4c', '3s'])
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES, { p0: 100, p1: 300, p2: 300 }), [start('p0', side), allin('p0'), allin('p1'), call('p2')], false)
    expect(s.lastHand?.pots.map((p) => p.winners)).toEqual([['p0'], ['p1']])
    const v = tableView(viewFor(s, 'p2'), 'p2', 0)
    expect(v.seats.map((x) => x.best)).toEqual([['Ah', 'Ad', 'As', 'Jd', 'Th'], ['Js', 'Jd', 'Tc', 'Th', 'As'], null])
    expect(v.boardWin).toEqual(['As', 'Th', 'Jd'])
  })

  it('запись раздачи до пятёрок (#96) — только подписи, без ошибки', () => {
    const steps = [start('p0', deck), call('p0'), fold('p1'), check('p2'), raise('p2', 20), call('p0')]
    for (let k = 0; k < 2; k++) steps.push(check('p2'), check('p0'))
    const s = viewFor(play(newTable(['p0', 'p1', 'p2'], PHONES), steps, false), 'p1')
    delete s.lastHand?.record?.best
    const v = tableView(s, 'p1', 0)
    expect(v.seats.map((x) => [x.handName, x.best])).toEqual([
      ['Пара, тузы', null],
      [null, null],
      ['Две пары, семёрки и двойки', null],
    ])
    expect(v.boardWin).toBeNull()
    expect(lastHandRecord(s)?.players.map((p) => [p.hand, p.best])).toEqual([
      ['Пара, тузы', null],
      [null, null],
      ['Две пары, семёрки и двойки', null],
    ])
  })

  it('банк без вскрытия: «Показать» — у взявшего и у сбросивших (#278), каждому — свои', () => {
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), [start('p0', deck), raise('p0', 30), fold('p1'), fold('p2')], false)
    const folded = tableView(viewFor(s, 'p1'), 'p1', 0)
    expect([folded.boardWin, folded.seats.map((x) => x.best)]).toEqual([null, [null, null, null]]) // пятёрки нет
    expect(tableView(viewFor(s, 'p0'), 'p0', 0).canShow).toEqual({ cards: ['Ah', 'Ad'], shown: [false, false], won: true })
    const p1 = hiddenOf(s.lastHand?.record).p1
    expect(folded.canShow).toEqual({ cards: p1, shown: [false, false], won: false })
    const shown = play(s, [{ from: 'p0', msg: { type: 'show', cards: [1] } }], false)
    expect(tableView(viewFor(shown, 'p0'), 'p0', 0).canShow).toEqual({ cards: ['Ah', 'Ad'], shown: [false, true], won: true })
    expect(tableView(viewFor(shown, 'p1'), 'p1', 0).seats[0].cards).toEqual([null, 'Ad'])
    // Сбросивший показал обе — карточки больше нет, карты у его места видны всем
    const both = play(shown, [{ from: 'p1', msg: { type: 'show', cards: [0, 1] } }], false)
    expect(tableView(viewFor(both, 'p1'), 'p1', 0).canShow).toBeNull()
    expect(tableView(viewFor(both, 'p2'), 'p2', 0).seats[1].cards).toEqual(p1)
    expect(lastHandRecord(viewFor(both, 'p2'))?.players[1].cards).toEqual(p1)
    // Новая раздача — карточки нет
    const next = play(both, [start('p0', deck)], false)
    expect(tableView(viewFor(next, 'p2'), 'p2', 0).canShow).toBeNull()
  })

  it('моя комбинация сейчас (#105): с флопа и по улицам; префлоп, пас и чужие места — без неё', () => {
    let s = play(newTable(['p0', 'p1', 'p2'], PHONES), [start('p0', deck)], false)
    expect(tableView(viewFor(s, 'p0'), 'p0', 0).myHand).toBeNull() // префлоп
    s = play(s, [call('p0'), fold('p1'), check('p2')], false)
    const flop = tableView(viewFor(s, 'p0'), 'p0', 0)
    expect(flop.myHand).toBe('Пара, тузы')
    expect(flop.seats.every((x) => x.handName === null)).toBe(true) // у мест подписи нет
    expect(tableView(viewFor(s, 'p2'), 'p2', 0).myHand).toBe('Две пары, семёрки и двойки')
    expect(tableView(viewFor(s, 'p1'), 'p1', 0).myHand).toBeNull() // спасовал
    s = play(s, [check('p2'), check('p0')], false)
    expect(tableView(viewFor(s, 'p0'), 'p0', 0).myHand).toBe('Пара, тузы') // тёрн: Jc
    s = play(s, [check('p2'), check('p0')], false)
    expect(s.hand?.stage).toBe('river')
    expect(tableView(viewFor(s, 'p2'), 'p2', 0).myHand).toBe('Две пары, семёрки и двойки') // ривер: 3s
  })

  it('моя комбинация: тёрн меняет её; омаха — две из руки, шорт-дек — свой порядок', () => {
    // Хедз-ап: кнопка p0, сдача с p1; hole — [карты p1, карты p0]
    const omaha = stackedDeck([['Kh', 'Kc', 'Qd', 'Js'], ['9c', '9d', 'Ts', '8s']], ['Ah', '9h', '6h', '3h', '2c'])
    let s = play(newTable(['p0', 'p1'], { cards: 'phones', game: 'omaha' }), [start('p0', omaha), call('p0'), check('p1')], false)
    expect(tableView(viewFor(s, 'p0'), 'p0', 0).myHand).toBe('Тройка, девятки')
    s = play(s, [check('p1'), check('p0')], false)
    // На столе четыре черви, у p1 одна — по омахе флеша нет
    expect(tableView(viewFor(s, 'p1'), 'p1', 0).myHand).toBe('Пара, короли')

    const short = stackedDeck([['Ad', '9c'], ['Kd', 'Ks']], ['6c', '7d', '8s', 'Kh', 'Qc'], SHORT_DECK)
    s = play(newTable(['p0', 'p1'], { cards: 'phones', game: 'shortdeck' }), [start('p0', short), call('p0'), check('p1')], false)
    expect(tableView(viewFor(s, 'p1'), 'p1', 0).myHand).toBe('Стрит до девятки') // A-6-7-8-9

    const flush = stackedDeck([['Ah', 'Th'], ['Ks', '9s']], ['Kh', 'Kd', '9h', '7h', '6c'], SHORT_DECK)
    s = play(newTable(['p0', 'p1'], { cards: 'phones', game: 'shortdeck' }), [start('p0', flush), call('p0'), check('p1')], false)
    expect(tableView(viewFor(s, 'p1'), 'p1', 0).myHand).toBe('Пара, короли')
    s = play(s, [check('p1'), check('p0')], false)
    expect(tableView(viewFor(s, 'p1'), 'p1', 0).myHand).toBe('Флеш, старший туз') // тёрн: 7h
    expect(tableView(viewFor(s, 'p0'), 'p0', 0).myHand).toBe('Фулл-хаус, короли и девятки')
  })

  it('живые карты — карт на экране нет', () => {
    const s = play(three(), [start('p0')], false)
    const v = tableView(s, 'p0', 0)
    expect([v.phoneCards, v.board, v.myCards, v.canShow]).toEqual([false, [], null, null])
    const flop = tableView(play(s, [call('p0'), call('p1'), check('p2')], false), 'p1', 0)
    expect([flop.stage, flop.myHand]).toEqual(['flop', null])
    expect(v.seats.every((x) => x.cards === null && x.handName === null)).toBe(true)
    expect(lastHandRecord(s)).toBeNull()
  })

  it('карта на экране: ранг, масть значком, красные — черви и бубны', () => {
    expect(cardFace('Td')).toEqual({ rank: '10', suit: '♦', red: true })
    expect(cardFace('As')).toEqual({ rank: 'A', suit: '♠', red: false })
  })
})

describe('ход раздачи по касанию банка (#258)', () => {
  const PHONES = { cards: 'phones' as const }
  // Кнопка p0, сдача с p1: p1 — Kh Qh, p2 — 2c 7d, p0 — Ah Ad
  const hole = ['Kh', 'Qh', '2c', '7d', 'Ah', 'Ad']
  const deck = stackedDeck([['Kh', 'Qh'], ['2c', '7d'], ['Ah', 'Ad']], ['2s', '7h', '9d', 'Jc', '3s'])
  // Префлоп, флоп с ходами и тёрн с первым ходом
  const toTurn = [start('p0', deck), raise('p0', 30), fold('p1'), call('p2'), check('p2'), raise('p0', 40), call('p2'), check('p2')]
  const turnStreets = [
    { label: 'Префлоп', board: [], pot: 15, moves: ['P0: рейз до 30', 'P1: пас', 'P2: колл до 30'] },
    { label: 'Флоп', board: ['2s', '7h', '9d'], pot: 65, moves: ['P2: чек', 'P0: рейз до 40', 'P2: колл до 40'] },
    { label: 'Тёрн', board: ['2s', '7h', '9d', 'Jc'], pot: 145, moves: ['P2: чек'] },
  ]

  it('из текущей раздачи: улицы по порядку — общие карты, банк на начало, ходы; новая ставка — сразу', () => {
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), toTurn, false)
    expect(liveHandView(viewFor(s, 'p1'))).toEqual({ number: 1, ended: false, bb: 10, streets: turnStreets, boards: null })
    const next = play(s, [raise('p0', 100)], false)
    expect(liveHandView(viewFor(next, 'p1'))?.streets.at(-1)?.moves).toEqual(['P2: чек', 'P0: рейз до 100'])
    // Префлоп, ходов ещё нет: банк — блайнды
    const pre = play(newTable(['p0', 'p1', 'p2'], PHONES), [start('p0', deck)], false)
    expect(liveHandView(viewFor(pre, 'p0'))?.streets).toEqual([{ label: 'Префлоп', board: [], pot: 15, moves: [] }])
  })

  it('только общее: ни своих, ни чужих закрытых карт — и в полном столе сервера', () => {
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), toTurn, false)
    expect(s.hand?.cards?.hole.p2).toEqual(['2c', '7d']) // в столе сервера карты есть
    for (const table of [s, viewFor(s, 'p0'), viewFor(s, 'p2'), viewFor(s, null)]) {
      const text = JSON.stringify(liveHandView(table))
      for (const card of hole) expect(text).not.toContain(card)
    }
  })

  it('суммы в ББ раздачи; живые карты — те же ходы и банки, без общих карт', () => {
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), toTurn, false)
    expect(liveHandView(viewFor(s, 'p1'), true)?.streets[0].moves).toEqual(['P0: рейз до 3 ББ', 'P1: пас', 'P2: колл до 3 ББ'])
    const live = play(three(), toTurn.map((x) => ({ ...x, deck: undefined })), false)
    expect(liveHandView(live)?.streets).toEqual(turnStreets.map((x) => ({ ...x, board: [] })))
  })

  it('раздача кончилась — прошлая целиком, «закончена»; у живых карт журнала прошлой нет', () => {
    const steps = [...toTurn, check('p0'), check('p2'), check('p0')]
    const s = play(newTable(['p0', 'p1', 'p2'], PHONES), steps, false)
    const v = liveHandView(viewFor(s, 'p1'))
    expect(v?.ended).toBe(true)
    expect(v?.number).toBe(1)
    expect(v?.streets.map((x) => [x.label, x.moves.length])).toEqual([
      ['Префлоп', 3],
      ['Флоп', 3],
      ['Тёрн', 2],
      ['Ривер', 2],
    ])
    expect(v?.streets[3].board).toEqual(['2s', '7h', '9d', 'Jc', '3s'])
    const live = play(three(), [...steps.map((x) => ({ ...x, deck: undefined })), award('p0', [['p0']])], false)
    expect(live.hand).toBeNull()
    expect(liveHandView(live)).toBeNull()
  })

  it('настройка стола: нет поля и вкл — панель есть; выкл — нет, а журнал ходов в столе остаётся', () => {
    const on = play(newTable(['p0', 'p1', 'p2'], { ...PHONES, liveHand: true }), toTurn, false)
    expect(liveHandView(on)?.streets).toEqual(turnStreets)
    const off = play(newTable(['p0', 'p1', 'p2'], { ...PHONES, liveHand: false }), toTurn, false)
    expect(liveHandView(off)).toBeNull()
    expect(off.hand?.log).toHaveLength(on.hand?.log.length ?? -1)
    // Ведущий меняет между раздачами
    const changed = play(three(), [{ from: 'p0', msg: { type: 'tableSettings', liveHand: false } }], true)
    expect(changed.settings.liveHand).toBe(false)
    expect(() => play(three(), [{ from: 'p0', msg: { type: 'tableSettings', liveHand: 'да' as unknown as boolean } }], false)).toThrow(
      'Ход раздачи по касанию банка — включён или выключен',
    )
  })
})

describe('круг без новых карт (#335, Р-124): за столом и в ходе раздачи', () => {
  const pause: OwnGame = { id: 'own-pause', name: 'Холдем с паузой', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 0, 2], limit: 'nolimit' }
  // Хедз-ап: кнопка p0, сдача с p1
  const deck = stackedDeck([['2c', '7d'], ['Ah', 'Ad']], ['7s', '8s', '9d', 'Td', 'Js'])
  const flop = () => play(newTable(['p0', 'p1'], { cards: 'phones', games: [pause], game: pause.id }), [start('p0', deck), call('p0'), check('p1')], false)

  it('на флопе круга без карт в ходе раздачи ещё нет; на нём — «Тёрн — без новых карт», за столом — «Тёрн — торги без карт»', () => {
    const s = flop()
    expect(tableView(s, 'p0', 0).stageLabel).toBe('Флоп')
    expect(liveHandView(viewFor(s, 'p1'))?.streets.map((x) => x.label)).toEqual(['Префлоп', 'Флоп'])
    const turn = play(s, [check('p1'), check('p0')], false)
    expect(turn.hand?.stage).toBe('turn')
    expect(tableView(turn, 'p0', 0).stageLabel).toBe('Тёрн — торги без карт')
    expect(tableView(viewFor(turn, 'p1'), 'p1', 0).stageLabel).toBe('Тёрн — торги без карт')
    // Ходов на тёрне ещё нет, а раздача на нём — круг показан
    const streets = liveHandView(viewFor(turn, 'p1'))?.streets
    expect(streets?.map((x) => x.label)).toEqual(['Префлоп', 'Флоп', 'Тёрн — без новых карт'])
    expect(streets?.[2]).toMatchObject({ board: ['7s', '8s', '9d'], moves: [] })
    const river = play(turn, [check('p1'), check('p0')], false)
    expect(tableView(river, 'p0', 0).stageLabel).toBe('Ривер')
    expect(liveHandView(viewFor(river, 'p1'))?.streets[2].moves).toEqual(['P1: чек', 'P0: чек'])
  })

  it('кончилась пасом на флопе — в ходе прошлой раздачи тёрна нет', () => {
    const s = play(flop(), [raise('p1', 20), fold('p0')], false)
    const v = liveHandView(viewFor(s, 'p1'))
    expect(v?.ended).toBe(true)
    expect(v?.streets.map((x) => x.label)).toEqual(['Префлоп', 'Флоп'])
  })

  it('олл-ин на флопе — тёрн без ходов, ривер с картами', () => {
    const s = play(flop(), [allin('p1'), call('p0')], false)
    const v = liveHandView(viewFor(s, 'p1'))
    expect(v?.streets.map((x) => [x.label, x.moves.length, x.board.length])).toEqual([
      ['Префлоп', 2, 0],
      ['Флоп', 2, 3],
      ['Тёрн — без новых карт', 0, 3],
      ['Ривер', 0, 5],
    ])
  })
})

describe('экран стола: время на ход, перерыв, раздача «сама»', () => {
  const timed = () => newTable(['p0', 'p1', 'p2'], { turnSeconds: 30, autoStart: 'fast' })

  it('секунды на ход — у того, чей ход, и в центре; округление вверх, после срока — 0', () => {
    const s = play(timed(), [{ ...start('p0'), now: 1000 }], false)
    const v = tableView(s, 'p1', 1000 + 12_300)
    expect(v.turnLeft).toBe(18)
    expect(v.seats.map((x) => x.turnLeft)).toEqual([18, null, null])
    expect(tableView(s, 'p0', 1000 + 29_999).turnLeft).toBe(1)
    expect(tableView(s, 'p0', 1000 + 40_000).turnLeft).toBe(0)
    // Таймер выключен — секунд нет
    const off = tableView(play(three(), [start('p0')], false), 'p0', 0)
    expect([off.turnLeft, off.seats[0].turnLeft, off.paused, off.nextHandLeft]).toEqual([null, null, false, null])
  })

  it('запас времени (#223): пока идёт время на ход — свои секунды и свой запас; пошёл запас — «запас» у места', () => {
    const s = play(newTable(['p0', 'p1', 'p2'], { turnSeconds: 20, timeBank: 30 }), [{ ...start('p0'), now: 1000 }], false)
    const base = tableView(s, 'p0', 1000 + 5000)
    expect([base.turnLeft, base.turnBank, base.myBank]).toEqual([15, false, 30])
    expect(base.seats.map((x) => [x.turnLeft, x.turnBank])).toEqual([
      [15, false],
      [null, false],
      [null, false],
    ])
    // Чужой запас, пока не тратится, не виден: у мест его нет, а свой — у каждого свой
    expect(tableView(s, 'p1', 1000 + 5000).myBank).toBe(30)
    const bank = onTime(s, 1000 + 20_000)!
    const v = tableView(bank, 'p1', 1000 + 20_000 + 7_200) // от времени сервера, как turnLeft
    expect([v.turnLeft, v.turnBank]).toEqual([23, true])
    expect(v.seats.map((x) => [x.turnLeft, x.turnBank])).toEqual([
      [23, true],
      [null, false],
      [null, false],
    ])
    expect(tableView(bank, 'p0', 1000 + 20_000 + 30_000).turnLeft).toBe(0)
    // Запаса за столом нет или я не за столом — моего запаса нет
    expect(tableView(play(timed(), [start('p0')], false), 'p0', 0).myBank).toBeNull()
    expect(tableView(s, 'гость', 0).myBank).toBeNull()
  })

  it('перерыв — у всех «Перерыв», таймер не идёт; раздача «сама» — секунды до неё', () => {
    let s = play(timed(), [start('p0'), fold('p0'), fold('p1'), award('p0', [['p2']], 2000)], false)
    expect(tableView(s, 'p1', 2500).nextHandLeft).toBe(3)
    s = play(s, [{ from: 'p0', msg: { type: 'pause', paused: true } }], false)
    const v = tableView(s, 'p2', 2500)
    expect([v.paused, v.stageLabel, v.nextHandLeft]).toEqual([true, 'Перерыв', null])
  })

  it('перерыв по расписанию (#357): до него — мс по часам; идёт — до какого мгновения', () => {
    const t = { ...DEFAULT_TOURNAMENT, levelMinutes: 10, breaks: { every: 30, minutes: 5 } }
    let s = play(newTable(['p0', 'p1'], { format: 'tournament', tournament: t }), [start('p0'), fold('p0'), award('p0', [['p1']])], false)
    expect(tableView(s, 'p1', 12 * 60_000).tournament).toMatchObject({ breaks: { every: 30, minutes: 5 }, breakLeft: 18 * 60_000, breakUntil: null })
    s = onTime(s, 30 * 60_000)!
    const v = tableView(s, 'p1', 31 * 60_000)
    expect(v.paused).toBe(true)
    expect(v.tournament).toMatchObject({ stopped: true, breakLeft: null, breakUntil: 35 * 60_000, breakEndLeft: 4 * 60_000 })
    expect(dayTimeText(new Date(2026, 11, 17, 21, 5, 40).getTime())).toBe('21:05')
    // Полоса: до какого времени; раздача «сама» — начнётся сама, нет — ведущий
    const at = dayTimeText(35 * 60_000)
    expect(pauseNote(v, 'fast')).toBe(`Перерыв до ${at}: новая раздача начнётся сама`)
    expect(pauseNote(v, 'off')).toBe(`Перерыв до ${at}: новую раздачу начнёт ведущий`)
    // Ручной — как раньше
    const pause = (paused: boolean): Step => ({ from: 'p0', msg: { type: 'pause', paused }, now: 31 * 60_000 })
    const manual = play(s, [pause(false), pause(true)], false)
    expect(pauseNote(tableView(manual, 'p1', 31 * 60_000), 'fast')).toBe('Перерыв: новая не начнётся, пока ведущий не нажмёт «Продолжить»')
    // До начала турнира — без отсчёта
    expect(tableView(newTable(['p0', 'p1'], { format: 'tournament', tournament: t }), 'p0', 0).tournament).toMatchObject({ breakLeft: null, breakUntil: null })
  })

  it('метка «ваш ход» — новая на каждый мой ход, иначе null', () => {
    let s = play(timed(), [start('p0')], false)
    expect(myTurnMark(s, 'p0')).toBe('1-0')
    expect(myTurnMark(s, 'p1')).toBeNull()
    s = play(s, [call('p0'), call('p1'), check('p2')], false)
    // Флоп: первым — p1 после кнопки
    expect(myTurnMark(s, 'p1')).toBe('1-3')
  })

  it('ход по таймеру — в «Ходах» с пометкой «время вышло»', () => {
    const deck = stackedDeck([['2c', '3d'], ['Kh', 'Kd'], ['As', 'Ah']])
    let s = play(newTable(['p0', 'p1', 'p2'], { cards: 'phones', turnSeconds: 30 }), [start('p0', deck)], false)
    s = onTime(s, 30_000)! // p0 — пас по времени
    s = play(s, [fold('p1')], false)
    expect(lastHandRecord(s)?.rounds).toEqual([{ label: 'Префлоп', moves: ['P0: пас, время вышло', 'P1: пас'] }])
  })
})

describe('история раздач (#113)', () => {
  // Прогон с историей: после каждого сообщения — запись, как у комнаты и стола на телефоне
  function playKeeping(s: TableState, steps: Step[], history: HistoryHand[]): [TableState, HistoryHand[]] {
    for (const step of steps) {
      const next = play(s, [step], false)
      history = keepHand(history, finishedHand(s, next))
      s = next
    }
    return [s, history]
  }
  const showdown = stackedDeck([['Kh', 'Qh'], ['2c', '7d'], ['Ah', 'Ad']], ['2s', '7h', '9d', 'Jc', '3s'])
  // Вторая раздача: кнопка — p1, сдача с p2; p1 взял банк без вскрытия с Kc Ks
  const quiet = stackedDeck([['5c', '5d'], ['6c', '6d'], ['Kc', 'Ks']])

  it('карты на телефонах: список — новые сверху; раздача — как прошлая, плюс стеки и банки; без вскрытия — карты только взявшему', () => {
    const steps = [start('p0', showdown), call('p0'), fold('p1'), check('p2'), raise('p2', 20), call('p0')]
    for (let k = 0; k < 2; k++) steps.push(check('p2'), check('p0'))
    let [s, history] = playKeeping(newTable(['p0', 'p1', 'p2'], { cards: 'phones' }), steps, [])
    const last = lastHandRecord(viewFor(s, 'p1'))
    ;[s, history] = playKeeping(s, [start('p0', quiet), raise('p1', 30), fold('p2'), fold('p0')], history)

    // Записи телефона P1 без стола вечера (до Р-54): «я» — чьи закрытые в записи; в первой он сбросил (#278)
    expect(historyList(history.map((h) => savedOf(handFor(h, 'p1'))))).toEqual([
      { number: 2, board: [], wins: [{ name: 'P1', amount: 25 }], mine: { cards: ['Kc', 'Ks'], position: 'BTN', net: 15, bb: 10 } },
      { number: 1, board: ['2s', '7h', '9d', 'Jc', '3s'], wins: [{ name: 'P2', amount: 65 }], mine: { cards: ['Kh', 'Qh'], position: 'SB', net: -5, bb: 10 } },
    ])
    // У своего места в истории — и свои сброшенные (#278): блок «Показали» их не берёт, они в «Вам сдано»
    expect(historyHandView(savedOf(handFor(history[0], 'p1')))).toMatchObject({
      ...last,
      players: last!.players.map((p, i) => (i === 1 ? { ...p, cards: ['Kh', 'Qh'] } : p)),
      chips: [1000, 1000, 1000],
      pots: [{ label: 'Банк', amount: 65, winners: ['P2'] }],
    })
    // Карты сбросивших (#278) и взявшего без вскрытия — каждому только свои
    for (const me of ['p0', 'p2', null]) expect(JSON.stringify(history.map((h) => handFor(h, me)))).not.toContain('"Qh"')
    expect(JSON.stringify(handFor(history[0], 'p1'))).toContain('"Qh"')
    const cardsOf = (me: string) => historyHandView(savedOf(handFor(history[1], me))).players.map((p) => p.cards)
    expect(cardsOf('p1')).toEqual([null, ['Kc', 'Ks'], null])
    expect(cardsOf('p0')).toEqual([['6c', '6d'], null, null])
    expect(JSON.stringify(handFor(history[1], 'p0'))).not.toContain('"Kc"')
    expect(JSON.stringify(handFor(history[1], 'p0'))).not.toContain('"5c"')

    // «Показать» одну — запись той же раздачи переписана, а не добавлена
    ;[s, history] = playKeeping(s, [{ from: 'p1', msg: { type: 'show', cards: [1] } }], history)
    expect(history.map((h) => h.number)).toEqual([1, 2])
    expect(cardsOf('p0')).toEqual([['6c', '6d'], [null, 'Ks'], null])
    // Сбросивший показал обе — в истории их видят все, блок «Показали»
    ;[s, history] = playKeeping(s, [{ from: 'p2', msg: { type: 'show', cards: [0, 1] } }], history)
    expect(cardsOf('p0')).toEqual([['6c', '6d'], [null, 'Ks'], ['5c', '5d']])
  })

  it('запись до #278 (один взявший без вскрытия): история, «Вам сдано» и текст читаются как раньше', () => {
    const s = play(newTable(['p0', 'p1', 'p2'], { cards: 'phones' }), [start('p0', stackedDeck([['5c', '5d'], ['6c', '6d'], ['Kc', 'Ks']])), raise('p0', 30), fold('p1'), fold('p2')], false)
    const old: HistoryHand = structuredClone(s.lastHand!)
    old.record!.hidden = { playerId: 'p0', cards: ['Kc', 'Ks'] }
    // Без стола вечера (до Р-54): «я» — взявший без вскрытия
    expect(historyList([savedOf(old)])[0].mine?.cards).toEqual(['Kc', 'Ks'])
    const view = historyHandView(savedOf(old))
    expect(view.players.map((p) => p.cards)).toEqual([['Kc', 'Ks'], null, null])
    expect(view.text).toContain('Dealt to P0 [Kc Ks]')
    // Чужому телефону — без них
    expect(JSON.stringify(handFor(old, 'p1'))).not.toContain('"Kc"')
  })

  it('живые карты: без карт — места со стеками, ходы и банки', () => {
    const steps = [start('p0'), fold('p0'), call('p1'), check('p2')]
    for (let k = 0; k < 3; k++) steps.push(check('p1'), check('p2'))
    const [s, history] = playKeeping(three({ p2: 500 }), steps, [])
    expect(history).toEqual([]) // торги закрыты, банк ведущий ещё не раздал
    const [, done] = playKeeping(s, [award('p0', [['p2']])], history)
    expect(historyList(done.map(savedOf))).toEqual([{ number: 1, board: [], wins: [{ name: 'P2', amount: 20 }], mine: null }])
    expect(historyHandView(savedOf(done[0]))).toMatchObject({
      number: 1,
      board: [],
      players: [
        { name: 'P0', cards: null, hand: null, best: null, won: 0 },
        { name: 'P1', cards: null, hand: null, best: null, won: 0 },
        { name: 'P2', cards: null, hand: null, best: null, won: 20 },
      ],
      rounds: [
        { label: 'Префлоп', moves: ['P0: пас', 'P1: колл до 10', 'P2: чек'] },
        { label: 'Флоп', moves: ['P1: чек', 'P2: чек'] },
        { label: 'Тёрн', moves: ['P1: чек', 'P2: чек'] },
        { label: 'Ривер', moves: ['P1: чек', 'P2: чек'] },
      ],
      odds: null,
      chips: [1000, 1000, 500],
      pots: [{ label: 'Банк', amount: 20, winners: ['P2'] }],
    })
  })
})
