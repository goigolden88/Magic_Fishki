// Стад (#402, Р-149): карты по улицам в «Ходе раздачи», истории, прошлой раздаче и выгрузке — кому какая карта пришла.
// Правила — src/poker/stud.test.ts, стол на экране — studView.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../poker/cards'
import { finishedHand, handFor, type HistoryHand } from '../poker/history'
import type { OwnGame, OwnStud } from '../poker/ownGame'
import { viewFor, type Settings, type TableState } from '../poker/table'
import { allin, call, check, fold, newTable, play, raise, start, type Step } from '../poker/testing'
import { localEvening, roomEvening, savedHands, type SavedHand } from './evenings'
import { historyHandView, historyList, lastHandRecord, liveHandView } from './pokerView'
import type { StreetDealt } from './studStreets'

const SEVEN: OwnGame = { id: 'own-stud7', name: 'Стад семь', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'nolimit', stud: 7 }
const FIVE: OwnGame = { ...SEVEN, id: 'own-stud5', name: 'Стад пять', hole: 5, board: [0, 0, 0], stud: 5 }
const PLAN: Record<OwnStud, { counts: number[]; closed: number[]; labels: string[]; heads: string[]; folds: string[] }> = {
  7: {
    counts: [3, 4, 5, 6, 7],
    closed: [0, 1, 6],
    labels: ['3-я улица', '4-я улица', '5-я улица', '6-я улица', '7-я улица'],
    heads: ['3rd STREET', '4th STREET', '5th STREET', '6th STREET', 'RIVER'],
    folds: ['3rd Street', '4th Street', '5th Street', '6th Street', 'River'],
  },
  5: {
    counts: [2, 3, 4, 5],
    closed: [0],
    labels: ['2-я улица', '3-я улица', '4-я улица', '5-я улица'],
    heads: ['2nd STREET', '3rd STREET', '4th STREET', '5th STREET'],
    folds: ['2nd Street', '3rd Street', '4th Street', '5th Street'],
  },
}
const GAMES: [string, OwnGame, OwnStud][] = [
  ['семь карт', SEVEN, 7],
  ['пять карт', FIVE, 5],
]

// Трое, кнопка p0: сдают и ходят p1, p2, p0. У p0 — пара тузов, у p2 — пара десяток, у p1 — ничего
type Hands = Record<string, Card[]>
const HANDS: Hands = {
  p0: ['Ah', 'Ad', '5s', '6c', '8d', 'Js', '9h'],
  p1: ['2c', '7d', '9s', 'Jc', 'Kc', '4h', '3s'],
  p2: ['Tc', 'Th', '2s', '3h', '4s', 'Qh', '6d'],
}
const ORDER = ['p1', 'p2', 'p0']
const NAMES: Record<string, string> = { p0: 'P0', p1: 'P1', p2: 'P2' }

// gone — с какой улицы (с 0) игроку уже не сдают
function deck(stud: OwnStud, hands: Hands, gone: Record<string, number> = {}): Card[] {
  const top: Card[] = []
  let from = 0
  PLAN[stud].counts.forEach((to, k) => {
    for (let i = from; i < to; i++) for (const id of ORDER) if (k < (gone[id] ?? 9)) top.push(hands[id][i])
    from = to
  })
  const all = 'shdc'.split('').flatMap((s) => '23456789TJQKA'.split('').map((r) => `${r}${s}` as Card))
  return [...top, ...all.filter((c) => !top.includes(c))]
}

type Deal = { game: OwnGame; steps: Step[]; gone?: Record<string, number>; hands?: Hands; extra?: Partial<Settings>; stacks?: Record<string, number> }
const deal = (d: Deal): TableState =>
  play(
    newTable(['p0', 'p1', 'p2'], { cards: 'phones', maxSeats: 7, games: [d.game], game: d.game.id, ...d.extra }, d.stacks),
    [start('p0', deck(d.game.stud as OwnStud, d.hands ?? HANDS, d.gone)), ...d.steps],
    false,
  )

// Раздача, какой её помнит телефон me: последний ответ — тот, что её кончил; свои карты видел только с первой улицы
function saved(me: string, d: Deal, then: Step[] = []): SavedHand {
  const before = deal({ ...d, steps: d.steps.slice(0, -1) })
  const over = play(before, d.steps.slice(-1), false)
  let hand = finishedHand(before, over) as HistoryHand
  const after = play(over, then, false)
  if (then.length > 0) hand = finishedHand(over, after) as HistoryHand
  const first = PLAN[d.game.stud as OwnStud].counts[0]
  const seen = new Map([[1, (d.hands ?? HANDS)[me].slice(0, first)]])
  return savedHands(roomEvening('ABCDEF', viewFor(after, me), me), [handFor(hand, me)], seen)[0]
}

const OPEN = [call('p0'), call('p1'), check('p2')]
const ROUND = [check('p1'), check('p2'), check('p0')]
// До улицы k (с 0) — без ставок
const to = (k: number): Step[] => (k === 0 ? [] : [...OPEN, ...Array.from({ length: k - 1 }, () => ROUND).flat()])
const all = (stud: OwnStud) => to(PLAN[stud].counts.length)
const ALLIN = [allin('p0'), call('p1'), call('p2')]

// Карты по улицам коротко: игрок → карты каждой улицы, где ему сдали
const byPlayer = (streets: { dealt?: StreetDealt[] }[]) => {
  const out: Record<string, (Card | null)[][]> = {}
  for (const s of streets) for (const p of s.dealt ?? []) (out[p.id] ??= []).push(p.cards)
  return out
}
// Как эти карты пришли: по улицам stud, до улицы last включительно; hide — закрытые не видны
const came = (stud: OwnStud, cards: Card[], last: number, hide: boolean) =>
  PLAN[stud].counts.slice(0, last + 1).map((n, k) => cards.map((c, i) => (hide && PLAN[stud].closed.includes(i) ? null : c)).slice(PLAN[stud].counts[k - 1] ?? 0, n))

describe('«Ход раздачи» стада', () => {
  it.each(GAMES)('%s: на каждой улице — кому какая карта пришла: свои — все, чужие закрытые — закрыты; несданных нет', (_, game, stud) => {
    PLAN[stud].counts.forEach((_n, k) => {
      const s = deal({ game, steps: to(k) })
      for (const table of [s, viewFor(s, 'p0')]) {
        const v = liveHandView(table, false, 'p0')!
        expect(v.streets.map((x) => x.label)).toEqual(PLAN[stud].labels.slice(0, k + 1))
        expect(byPlayer(v.streets)).toEqual({
          p0: came(stud, HANDS.p0, k, false),
          p1: came(stud, HANDS.p1, k, true),
          p2: came(stud, HANDS.p2, k, true),
        })
        expect(v.streets[0].dealt!.map((p) => [p.name, p.mine])).toEqual([['P0', true], ['P1', undefined], ['P2', undefined]])
      }
      // Чей телефон, не сказано, — закрыты все, и в полном столе
      expect(byPlayer(liveHandView(s)!.streets).p0).toEqual(came(stud, HANDS.p0, k, true))
    })
  })

  it('спасовал — дальше его в раздаче нет; раздача кончилась — та же запись целиком', () => {
    const d: Deal = { game: SEVEN, steps: [...to(1), fold('p1'), check('p2'), check('p0')], gone: { p1: 2 } }
    const v = liveHandView(viewFor(deal(d), 'p0'), false, 'p0')!
    expect(v.streets.map((x) => x.dealt!.map((p) => p.id))).toEqual([['p0', 'p1', 'p2'], ['p0', 'p1', 'p2'], ['p0', 'p2']])
    const end = viewFor(deal({ ...d, steps: [...to(1), fold('p1'), fold('p2')] }), 'p1')
    const ended = liveHandView(end, false, 'p1')!
    expect(ended).toMatchObject({ ended: true })
    expect(byPlayer(ended.streets)).toEqual({ p0: came(7, HANDS.p0, 1, true), p1: came(7, HANDS.p1, 1, false), p2: came(7, HANDS.p2, 1, true) })
    expect(byPlayer(lastHandRecord(end, 'p1')!.rounds)).toEqual(byPlayer(ended.streets))
  })

  // Мои закрытые (#427) — номера среди карт улицы: игрок → по улицам, где ему сдали
  const closedOf = (streets: { dealt?: StreetDealt[] }[], id: string) =>
    streets.flatMap((s) => (s.dealt ?? []).filter((p) => p.id === id).map((p) => p.closed))

  it.each(GAMES)('%s: мои закрытые помечены на своей улице, открытые и карты соседей — нет', (_, game, stud) => {
    const s = deal({ game, steps: to(PLAN[stud].counts.length - 1) })
    const first = stud === 7 ? [0, 1] : [0]
    const rest = PLAN[stud].counts.slice(1).map((_n, k) => (stud === 7 && k === 3 ? [0] : undefined))
    for (const table of [s, viewFor(s, 'p0')]) {
      for (const open of [true, false]) {
        const { streets } = liveHandView(table, false, 'p0', open)!
        expect(closedOf(streets, 'p0')).toEqual([first, ...rest])
        for (const id of ['p1', 'p2']) expect(closedOf(streets, id).every((x) => x === undefined)).toBe(true)
        // Сами карты приходят все и при выключенном: рубашкой их кладёт экран
        expect(byPlayer(streets).p0).toEqual(came(stud, HANDS.p0, PLAN[stud].counts.length - 1, false))
      }
    }
  })

  it('раздача кончилась: без вскрытия мои закрытые помечены по-прежнему, вскрытые и показанные — их видят все — нет', () => {
    const folded = deal({ game: SEVEN, steps: [...to(1), fold('p1'), fold('p2')] })
    for (const me of ['p0', 'p1']) expect(closedOf(liveHandView(viewFor(folded, me), false, me, false)!.streets, me)).toEqual([[0, 1], undefined])
    const showed = play(folded, [{ from: 'p1', msg: { type: 'show', cards: [1] } }], false)
    expect(closedOf(liveHandView(viewFor(showed, 'p1'), false, 'p1', false)!.streets, 'p1')).toEqual([[0], undefined])
    const shown = deal({ game: SEVEN, steps: all(7) })
    expect(closedOf(liveHandView(viewFor(shown, 'p1'), false, 'p1', false)!.streets, 'p1').every((x) => x === undefined)).toBe(true)
  })

  it('другие игры — без этого поля', () => {
    const { stud: _s, ...dry } = SEVEN
    const s = play(newTable(['p0', 'p1'], { cards: 'phones', maxSeats: 4, games: [dry], game: dry.id }), [start('p0', deck(7, HANDS))], false)
    expect(JSON.stringify(liveHandView(s, false, 'p0'))).not.toContain('dealt')
  })
})

describe('история стада', () => {
  it.each(GAMES)('%s, вскрытие: карты всех по улицам, моя рука — вся', (_, game, stud) => {
    const h = saved('p1', { game, steps: all(stud) })
    const v = historyHandView(h)
    expect(v.streets.map((x) => x.label)).toEqual(PLAN[stud].labels)
    const last = PLAN[stud].counts.length - 1
    expect(byPlayer(v.streets)).toEqual(Object.fromEntries(Object.entries(HANDS).map(([id, cards]) => [id, came(stud, cards, last, false)])))
    expect(byPlayer(v.rounds)).toEqual(byPlayer(v.streets))
    expect(v.mine?.cards).toEqual(HANDS.p1.slice(0, stud))
    expect(historyList([h])[0].mine?.cards).toEqual(HANDS.p1.slice(0, stud))
  })

  it.each(GAMES)('%s: пас на каждой улице — карты по неё, моя рука у спасовавшего — столько же', (_, game, stud) => {
    PLAN[stud].counts.forEach((n, k) => {
      const rest = Array.from({ length: PLAN[stud].counts.length - 1 - k }, () => [check('p2'), check('p0')]).flat()
      const steps = [...to(k), ...(k === 0 ? [call('p0'), fold('p1'), check('p2')] : [fold('p1'), check('p2'), check('p0')]), ...rest]
      const d: Deal = { game, steps, gone: { p1: k + 1 } }
      const mine = historyHandView(saved('p1', d))
      expect(byPlayer(mine.streets).p1).toEqual(came(stud, HANDS.p1, k, false))
      expect(mine.mine?.cards).toEqual(HANDS.p1.slice(0, n))
      expect(mine.streets).toHaveLength(PLAN[stud].counts.length)
      expect(mine.text).toContain(`Seat 2: P1 (small blind) folded on the ${PLAN[stud].folds[k]}`)
      const other = historyHandView(saved('p0', d))
      expect(byPlayer(other.streets).p1).toEqual(came(stud, HANDS.p1, k, true))
      // Открытые спасовавшего — у улиц, а не во «Вскрытии»: он ничего не показывал
      expect(other.players[1].cards).toBeNull()
      expect(other.text).not.toMatch(/P1: shows/)
    })
  })

  it.each(GAMES)('%s, ва-банк на первой улице: остальные — с картами, без ходов; моя рука — вся, хотя видел я только первые', (_, game, stud) => {
    const h = saved('p2', { game, steps: ALLIN })
    const v = historyHandView(h)
    expect(v.streets.map((x) => x.label)).toEqual(PLAN[stud].labels)
    expect(v.streets.slice(1).every((x) => x.moves.length === 0 && x.dealt!.length === 3)).toBe(true)
    expect(v.rounds.map((x) => x.label)).toEqual(PLAN[stud].labels)
    expect(h.mine).toEqual(HANDS.p2.slice(0, stud))
    // Записана раньше, с неполной рукой, — всё равно вся
    expect(historyHandView({ ...h, mine: HANDS.p2.slice(0, 2) }).mine?.cards).toEqual(HANDS.p2.slice(0, stud))
    const heads = PLAN[stud].heads.map((x) => `*** ${x} ***`)
    expect(v.text.split('\n').filter((x) => /STREET|RIVER/.test(x))).toEqual(heads)
  })

  it('все спасовали — улиц после паса нет, карт взявшего у других нет', () => {
    const d: Deal = { game: SEVEN, steps: [...to(2), fold('p1'), fold('p2')] }
    const v = historyHandView(saved('p1', d))
    expect(v.streets.map((x) => x.label)).toEqual(PLAN[7].labels.slice(0, 3))
    expect(byPlayer(v.streets).p0).toEqual(came(7, HANDS.p0, 2, true))
    expect(v.players.map((p) => p.cards)).toEqual([null, HANDS.p1.slice(0, 5), null])
    expect(v.text).not.toMatch(/6th STREET|RIVER|shows/)
    expect(v.mine?.cards).toEqual(HANDS.p1.slice(0, 5))
    // У взявшего — свои закрытые
    expect(byPlayer(historyHandView(saved('p0', d)).streets).p0).toEqual(came(7, HANDS.p0, 2, false))
  })

  it('бомб-пот: первая улица — взнос с картами на руках, дальше — по одной', () => {
    const v = historyHandView(saved('p1', { game: SEVEN, steps: Array.from({ length: 4 }, () => ROUND).flat(), extra: { bombPot: { bb: 2, every: 1, boards: 1 } } }))
    expect(v.streets.map((x) => x.label)).toEqual(['Взнос', ...PLAN[7].labels.slice(1)])
    expect(byPlayer(v.streets).p1).toEqual(came(7, HANDS.p1, 4, false))
    expect(v.text).toContain('*** 3rd STREET ***\nDealt to P0 [5s]\nDealt to P1 [2c 7d 9s]\nDealt to P2 [2s]\n*** 4th STREET ***')
  })

  it('«Мак сам»: сбросивший без показа — закрытые закрыты у других, у него — все; пометка — «сбросил без показа»', () => {
    // Первым открывает p1 с королями, p2 слабее — сброс
    const hands: Hands = { ...HANDS, p1: ['Kc', 'Kd', '9s', 'Jc', '7c', '4h', '3s'], p2: ['Tc', '2h', '2s', '3h', '4s', '8h', '6d'] }
    const d: Deal = { game: SEVEN, steps: all(7), hands, extra: { muck: 'auto' } }
    const other = historyHandView(saved('p1', d))
    expect(byPlayer(other.streets).p2).toEqual(came(7, hands.p2, 4, true))
    expect(other.players[2]).toMatchObject({ cards: null, hand: null, note: 'сбросил без показа' })
    expect(other.text).toContain('P2: mucks hand')
    expect(other.text).not.toMatch(/P2: shows|Tc|2h|6d/)
    expect(other.text).toContain('Seat 3: P2 (big blind) mucked')
    const mine = historyHandView(saved('p2', d))
    expect(byPlayer(mine.streets).p2).toEqual(came(7, hands.p2, 4, false))
    expect(mine.players[2]).toMatchObject({ cards: hands.p2, note: 'не показаны' })
    expect(mine.text).toContain('*** RIVER ***\nDealt to P2 [6d]\n')
  })

  it('«Показать» часть карт: показанная — картой на своей улице, остальные закрыты; в выгрузке — строкой shows', () => {
    const d: Deal = { game: SEVEN, steps: [...to(1), fold('p1'), fold('p2')] }
    const show: Step = { from: 'p1', msg: { type: 'show', cards: [1] } }
    const v = historyHandView(saved('p0', d, [show]))
    expect(byPlayer(v.streets).p1).toEqual([[null, '7d', '9s'], ['Jc']])
    expect(v.players[1].cards).toEqual([null, '7d', '9s', 'Jc'])
    expect(v.text).toContain('Dealt to P1 [9s]')
    expect(v.text).toContain('P1: shows [7d 9s Jc]')
    expect(v.text).not.toContain('2c')
    // Показавшему — по-прежнему все свои
    expect(byPlayer(historyHandView(saved('p1', d, [show])).streets).p1).toEqual([['2c', '7d', '9s'], ['Jc']])
  })
})

describe('выгрузка стада', () => {
  const steps = [...to(2), raise('p1', 20), fold('p2'), call('p0'), check('p1'), check('p0'), check('p1'), check('p0')]
  const d: Deal = { game: SEVEN, steps, gone: { p2: 3 } }

  it('своя: улицы по числу карт, под каждой — кому что пришло; свои закрытые — у меня', () => {
    const text = historyHandView(saved('p1', d)).text
    expect(text).toContain(
      [
        'P2: posts big blind 10',
        '*** 3rd STREET ***',
        'Dealt to P0 [5s]',
        'Dealt to P1 [2c 7d 9s]',
        'Dealt to P2 [2s]',
        'P0: calls 10',
        'P1: calls 5',
        'P2: checks',
        '*** 4th STREET ***',
        'Dealt to P0 [6c]',
        'Dealt to P1 [Jc]',
        'Dealt to P2 [3h]',
        'P1: checks',
        'P2: checks',
        'P0: checks',
        '*** 5th STREET ***',
        'Dealt to P0 [8d]',
        'Dealt to P1 [Kc]',
        'Dealt to P2 [4s]',
        'P1: bets 20',
        'P2: folds',
        'P0: calls 20',
        '*** 6th STREET ***',
        'Dealt to P0 [Js]',
        'Dealt to P1 [4h]',
        'P1: checks',
        'P0: checks',
        '*** RIVER ***',
        'Dealt to P1 [3s]',
        'P1: checks',
        'P0: checks',
        '*** SHOW DOWN ***',
        'P0: shows [Ah Ad 5s 6c 8d Js 9h] (Пара, тузы)',
      ].join('\n'),
    )
    expect(text).toContain('Seat 3: P2 (big blind) folded on the 5th Street')
    expect(text).not.toMatch(/HOLE CARDS|ROUND|\[\]/)
  })

  it('чужая: закрытых карт соседей нет — ни в тексте, ни на экране; у вскрывшихся — только в shows', () => {
    const h = historyHandView(saved('p0', d))
    for (const card of ['Tc', 'Th']) expect(JSON.stringify(h)).not.toContain(card)
    const dealt = h.text.split('\n').filter((x) => x.startsWith('Dealt to P1'))
    expect(dealt).toEqual(['Dealt to P1 [9s]', 'Dealt to P1 [Jc]', 'Dealt to P1 [Kc]', 'Dealt to P1 [4h]'])
    expect(h.text).toContain('P1: shows [2c 7d 9s Jc Kc 4h 3s]')
    expect(h.text).toContain('*** RIVER ***\nDealt to P0 [9h]\nP1: checks')
  })

  it('пять карт: «2nd STREET»…«5th STREET», одна закрытая', () => {
    const text = historyHandView(saved('p0', { game: FIVE, steps: all(5) })).text
    expect(text).toContain('*** 2nd STREET ***\nDealt to P0 [Ah Ad]\nDealt to P1 [7d]\nDealt to P2 [Th]\n')
    expect(text).toContain('*** 5th STREET ***\nDealt to P0 [8d]\nDealt to P1 [Kc]\nDealt to P2 [4s]\n')
    expect(text).not.toMatch(/HOLE CARDS|RIVER|ROUND/)
  })

  it('телефон без игрока (общий): открытые — у всех, закрытые — только у взявшего без вскрытия', () => {
    const before = deal({ game: SEVEN, steps: [...to(1), fold('p1')] })
    const after = play(before, [fold('p2')], false)
    const h = savedHands(localEvening('1', after), [finishedHand(before, after) as HistoryHand])[0]
    const v = historyHandView(h)
    expect(byPlayer(v.streets)).toEqual({ p0: came(7, HANDS.p0, 1, false), p1: came(7, HANDS.p1, 1, true), p2: came(7, HANDS.p2, 1, true) })
    expect(v.text).toContain(`Dealt to ${NAMES.p0} [Ah Ad 5s]\nDealt to P1 [9s]`)
  })
})
