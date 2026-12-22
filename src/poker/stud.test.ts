// Стад «от кнопки» (#395, Р-148): описание, раздача по улицам, кто что видит, ва-банк, банки, лимит, мак, бомб-пот, HUD
import { describe, expect, it } from 'vitest'
import type { Card } from './cards'
import { boardRunout, noBoardGame, runsPossible, studOf } from './game'
import { handFor, type HistoryHand } from './history'
import { ownGameDef, ownGameError, ownGamesError, seatsFor, type OwnGame, type OwnStud } from './ownGame'
import { hiddenOf, recordFor, viewFor, type Settings, type TableState } from './table'
import { allin, call, check, fold, MODES, newTable, play, raise, start, type Step } from './testing'

const SEVEN: OwnGame = { id: 'own-stud7', name: 'Стад семь', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'nolimit', stud: 7 }
const STUD5: OwnGame = { ...SEVEN, id: 'own-stud5', name: 'Стад пять', hole: 5, board: [0, 0, 0], stud: 5 }

const STREETS = ['preflop', 'flop', 'turn', 'river', 'fifth']
// Сколько карт каждому — перед каждыми торгами, какие номера открыты
const PLAN: Record<OwnStud, { counts: number[]; up: number[]; closed: number[] }> = {
  7: { counts: [3, 4, 5, 6, 7], up: [2, 3, 4, 5], closed: [0, 1, 6] },
  5: { counts: [2, 3, 4, 5], up: [1, 2, 3, 4], closed: [0] },
}
const GAMES: [string, OwnGame, OwnStud][] = [
  ['семь карт', SEVEN, 7],
  ['пять карт', STUD5, 5],
]

const own = (game: OwnGame, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', maxSeats: 7, games: [game], game: game.id, ...extra })
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)
const toAct = (s: TableState) => (s.hand && s.hand.toAct >= 0 ? s.hand.seats[s.hand.toAct].id : null)
const chips = (s: TableState) => Object.fromEntries(s.players.map((p) => [p.id, p.chips]))

// Колода, где каждому — свои карты по порядку сдачи. order — кому сдают, с первого после кнопки (кнопка p0 — последней);
// gone — кто спасовал: номер круга, с которого ему уже не сдают
function studDeck(hands: Record<string, Card[]>, order: string[], stud: OwnStud, gone: Record<string, number> = {}): Card[] {
  const top: Card[] = []
  let from = 0
  PLAN[stud].counts.forEach((to, round) => {
    for (let k = from; k < to; k++) for (const id of order) if (round < (gone[id] ?? 9)) top.push(hands[id][k])
    from = to
  })
  const all = 'shdc'.split('').flatMap((s) => '23456789TJQKA'.split('').map((r) => `${r}${s}` as Card))
  return [...top, ...all.filter((c) => !top.includes(c))]
}

// Все уравнивают или чекают, пока не наступит круг street (null — до конца раздачи)
function passTo(s: TableState, street: string | null, rt: boolean): TableState {
  for (let i = 0; i < 60 && s.hand && s.hand.stage !== street; i++) {
    const seat = s.hand.seats[s.hand.toAct]
    s = play(s, [s.hand.currentBet > seat.bet ? call(seat.id) : check(seat.id)], rt)
  }
  return s
}

// Вдвоём: кнопка p0, сдают сначала p1. У p0 — пара тузов с первой улицы, у p1 — ничего
const H0: Card[] = ['Ah', 'Ad', '5s', '6c', '8d', 'Js', '9h']
const H1: Card[] = ['2c', '7d', '9s', 'Jc', 'Kc', '4h', '3s']
const duel = (stud: OwnStud) => studDeck({ p0: H0, p1: H1 }, ['p1', 'p0'], stud)

describe('описание стада', () => {
  const bad = (change: Record<string, unknown>) => ownGameError({ ...SEVEN, ...change })

  it('оба вида годятся; хай/лоу, лоуболл 2-7 и A-5, любой лимит — тоже', () => {
    for (const game of [SEVEN, STUD5]) {
      expect(ownGameError(game)).toBeNull()
      for (const limit of ['nolimit', 'pot', 'fixed'] as const) expect(ownGameError({ ...game, limit })).toBeNull()
      for (const lowball of ['2-7', 'A-5'] as const) expect(ownGameError({ ...game, lowball })).toBeNull()
      expect(ownGameError({ ...game, hiLo: true, lowMax: null })).toBeNull()
    }
  })

  it('поля не отвечают виду — отказ своей строкой', () => {
    expect(bad({ stud: 6 })).toBe('„Стад семь“: стад — на 5 или на 7 карт (не стад — когда не задано)')
    expect(bad({ stud: null })).toBe('„Стад семь“: стад — на 5 или на 7 карт (не стад — когда не задано)')
    expect(bad({ hole: 5 })).toBe('„Стад семь“: стад на 7 карт — и на руках 7, а не 5')
    expect(bad({ up: 3 })).toBe('„Стад семь“: стад — открытых карт всегда 4, а не 3')
    expect(bad({ up: undefined })).toBe('„Стад семь“: стад — открытых карт всегда 4, а не 0')
    expect(bad({ deck: 36 })).toBe('„Стад семь“: стад — только с колодой 52')
    expect(bad({ fromHand: 2 })).toBe('„Стад семь“: стад — рука из любых своих карт, «ровно N из руки» не бывает')
    expect(bad({ board: [0, 0, 0] })).toBe('„Стад семь“: стад на 7 карт — кругов торгов должно быть 5, а их 4')
    expect(ownGameError({ ...STUD5, board: [0, 0, 0, 0] })).toBe('„Стад пять“: стад на 5 карт — кругов торгов должно быть 4, а их 5')
  })

  it('с чем стад не сочетается', () => {
    expect(bad({ board: [3, 1, 1, 0] })).toBe('„Стад семь“: стад — только без общих карт')
    expect(bad({ preBoard: 1 })).toBe('„Стад семь“: стад — не вместе с картой стола с руками')
    expect(bad({ boards: 2 })).toBe('„Стад семь“: стад — не вместе с несколькими бордами')
    expect(bad({ discard: { after: 1, count: 1 } })).toBe('„Стад семь“: стад — не вместе со сбросом')
    expect(bad({ draw: 1 })).toBe('„Стад семь“: стад — не вместе с обменом карт')
    expect(bad({ reveal: { after: 1, count: 1 } })).toBe('„Стад семь“: стад — не вместе с «открыть свои»')
    expect(bad({ flipAny: true })).toBe('„Стад семь“: стад — не вместе с «открыть по желанию»')
    // Бадуги без обмена — прежний отказ, с обменом — отказ стада
    expect(bad({ lowball: 'badugi' })).toContain('бадуги — только с обменом карт')
    expect(bad({ lowball: 'badugi', draw: 1 })).toBe('„Стад семь“: стад — не вместе с бадуги')
  })

  it('мест — до семи у обоих видов, и отказ — не о нехватке карт', () => {
    expect([seatsFor(SEVEN), seatsFor(STUD5)]).toEqual([7, 7])
    expect(ownGamesError([SEVEN, STUD5], 7)).toBeNull()
    expect(ownGamesError([SEVEN], 8)).toBe('„Стад семь“: за столом не больше 7')
    expect(ownGamesError([STUD5], 8)).toBe('„Стад пять“: за столом не больше 7')
  })

  it.each(GAMES)('%s: раскладка — шагами hole по кругам, карт стола нет', (_, game, stud) => {
    const def = ownGameDef(game)
    expect(def.rounds.map((r) => r.street)).toEqual(STREETS.slice(0, PLAN[stud].counts.length))
    expect(noBoardGame(def)).toBe(true)
    expect(studOf(def)).toEqual({ counts: PLAN[stud].counts, up: PLAN[stud].up })
    // Игра без стада — не стад, и описание у неё прежнее
    const { stud: _s, ...dry } = game
    expect(studOf(ownGameDef(dry))).toBeNull()
    expect(ownGameDef(dry).rounds[1].deal).toEqual([{ kind: 'board', count: 0 }])
  })
})

describe.each(MODES)('стад: раздача — %s', (_, rt) => {
  it.each(GAMES)('%s, вдвоём: карты по улицам, первым ходит кнопка, дальше — второй', (_n, game, stud) => {
    let s = play(newTable(['p0', 'p1'], own(game)), [start('p0', duel(stud))], rt)
    expect(s.hand!.seats.map((x) => x.bet)).toEqual([5, 10])
    const { counts, up } = PLAN[stud]
    counts.forEach((n, k) => {
      expect(s.hand!.stage).toBe(STREETS[k])
      expect(s.hand!.cards!.hole).toEqual({ p0: H0.slice(0, n), p1: H1.slice(0, n) })
      expect(s.hand!.cards!.open).toEqual({ p0: up.filter((i) => i < n), p1: up.filter((i) => i < n) })
      expect(s.hand!.cards!.board).toEqual([])
      expect(toAct(s)).toBe(k === 0 ? 'p0' : 'p1')
      s = play(s, k === 0 ? [call('p0'), check('p1')] : [check('p1'), check('p0')], rt)
    })
    expect(s.hand).toBeNull()
    expect(s.lastHand!.record!.shown).toEqual({ p0: H0.slice(0, stud), p1: H1.slice(0, stud) })
    expect(s.lastHand!.payouts).toEqual({ p0: 20 })
  })

  it.each(GAMES)('%s, всемером: у каждого полная рука, карты разные; первый круг — после большого блайнда', (_n, game, stud) => {
    let s = play(newTable(ids(7), own(game)), [start('p0', studDeck({}, [], stud))], rt)
    expect(toAct(s)).toBe('p3')
    s = passTo(s, STREETS[1], rt)
    expect(toAct(s)).toBe('p1')
    s = passTo(s, STREETS[PLAN[stud].counts.length - 1], rt)
    const cards = s.hand!.cards!
    expect(Object.values(cards.hole).map((h) => h.length)).toEqual(ids(7).map(() => stud))
    expect(new Set(Object.values(cards.hole).flat()).size).toBe(7 * stud)
    expect(cards.deck).toHaveLength(52 - 7 * stud)
    s = passTo(s, null, rt)
    expect(Object.values(chips(s)).reduce((a, b) => a + b)).toBe(7000)
  })

  it.each([0, 1, 2, 3])('пас на круге %i (с 0): спасовавшему больше не сдают, остальным — их карты', (k) => {
    const hands: Record<string, Card[]> = { p0: H0, p1: H1, p2: ['Tc', 'Th', '2s', '3h', '4s', '5h', '6d'] }
    // Пасует p1: он ходит первым после кнопки, на первом круге — после p0
    let s = play(newTable(ids(3), own(SEVEN)), [start('p0', studDeck(hands, ['p1', 'p2', 'p0'], 7, { p1: k + 1 }))], rt)
    s = passTo(s, STREETS[k], rt)
    s = play(s, k === 0 ? [call('p0'), fold('p1'), check('p2')] : [fold('p1'), check('p2'), check('p0')], rt)
    const had = PLAN[7].counts[k]
    expect(s.hand!.cards!.hole).toEqual({ p0: H0.slice(0, had + 1), p1: H1.slice(0, had), p2: hands.p2.slice(0, had + 1) })
    s = passTo(s, null, rt)
    const record = s.lastHand!.record!
    expect(record.shown.p0).toEqual(H0)
    expect(record.shown.p2).toEqual(hands.p2)
    // В записи: открытые спасовавшего — открыты, закрытые — только ему
    expect(record.shown.p1).toEqual(H1.slice(0, had).map((c, i) => (PLAN[7].up.includes(i) ? c : null)))
    expect(hiddenOf(record).p1).toEqual(H1.slice(0, had))
    expect(hiddenOf(recordFor(record, 'p1'))).toEqual({ p1: H1.slice(0, had) })
    for (const other of ['p0', null]) expect(hiddenOf(recordFor(record, other))).toEqual({})
  })

  it('ва-банк на первой улице, трое с разными стеками: карты сданы до конца, банк и побочный — разным рукам', () => {
    const hands: Record<string, Card[]> = {
      p0: H0, // пара тузов
      p1: H1, // ничего
      p2: ['Qh', 'Qd', 'Qs', '3c', '4d', '7s', '2h'], // тройка дам, стек 100
    }
    const t = newTable(ids(3), own(SEVEN, { maxRuns: 3 }), { p2: 100 })
    const s = play(t, [start('p0', studDeck(hands, ['p1', 'p2', 'p0'], 7)), allin('p0'), call('p1'), call('p2')], rt)
    expect(s.runVote ?? null).toBeNull()
    expect(s.hand).toBeNull()
    expect(s.lastHand!.record!.shown).toEqual(hands)
    expect(s.lastHand!.payouts).toEqual({ p2: 300, p0: 1800 })
    expect(s.lastHand!.record!.runs).toBeUndefined()
    expect(s.lastHand!.runout).toBeUndefined()
  })

  it('один ва-банк, двое торгуются дальше: ему сдают карты каждой улицы', () => {
    let s = play(newTable(ids(3), own(SEVEN), { p0: 100 }), [start('p0', studDeck({ p0: H0, p1: H1, p2: ['Tc', 'Th', '2s', '3h', '4s', 'Qh', '6d'] }, ['p1', 'p2', 'p0'], 7)), allin('p0'), call('p1'), call('p2')], rt)
    for (const n of [4, 5, 6, 7]) {
      expect(s.hand!.cards!.hole.p0).toEqual(H0.slice(0, n))
      s = play(s, [check('p1'), check('p2')], rt)
    }
    expect(s.lastHand!.payouts).toEqual({ p0: 300 })
  })

  it('«Прогнать несколько раз» и «Докрутить» — нечего', () => {
    const s = play(newTable(['p0', 'p1'], own(SEVEN, { maxRuns: 3 })), [start('p0', duel(7))], rt)
    expect(runsPossible(s.hand!.cards!)).toBe(1)
    expect(boardRunout(s.hand!.cards!, ['p1', 'p0'])).toEqual([])
    const end = play(s, [fold('p0')], rt)
    expect(end.lastHand!.runout).toBeUndefined()
    expect(chips(end)).toEqual({ p0: 995, p1: 1005 })
  })

  it('хай/лоу: банк пополам; A-5: весь банк — младшей руке', () => {
    const low: Card[] = ['2c', '3d', '4h', '6s', '7c', 'Kd', 'Kh']
    const deck = studDeck({ p0: H0, p1: low }, ['p1', 'p0'], 7)
    const shove = [start('p0', deck), allin('p0'), call('p1')]
    const hiLo = play(newTable(['p0', 'p1'], own({ ...SEVEN, hiLo: true })), shove, rt)
    expect(hiLo.lastHand!.record!.lows).toEqual({ p1: 'Лоу 7-6-4-3-2' })
    expect(hiLo.lastHand!.payouts).toEqual({ p0: 1000, p1: 1000 })
    const razz = play(newTable(['p0', 'p1'], own({ ...SEVEN, lowball: 'A-5' })), shove, rt)
    expect(razz.lastHand!.record!.hands).toEqual({ p0: 'Лоу 9-8-6-5-A', p1: 'Лоу 7-6-4-3-2' })
    expect(razz.lastHand!.payouts).toEqual({ p1: 2000 })
  })

  it.each(GAMES)('%s, фикс-лимит: малая ставка на первых двух кругах, большая — на остальных', (_n, game, stud) => {
    let s = play(newTable(['p0', 'p1'], own({ ...game, limit: 'fixed' })), [start('p0', duel(stud)), call('p0'), check('p1')], rt)
    const sizes = stud === 7 ? [10, 20, 20, 20] : [10, 20, 20]
    for (const size of sizes) {
      expect(() => play(s, [raise('p1', size + 10)], rt)).toThrow(`В фикс-лимите — ровно ${size}`)
      s = play(s, [raise('p1', size), call('p0')], rt)
    }
    expect(s.hand).toBeNull()
  })

  it('«Мак сам»: проигравший не открывается — открытые карты видны, закрытые только ему; взявший — весь', () => {
    // Первым открывает p1 (ставок на последнем круге не было — первый после кнопки), его бьёт p0; p2 слабее — сброс
    const hands: Record<string, Card[]> = { p0: H0, p1: ['Kc', 'Kd', '9s', 'Jc', '7c', '4h', '3s'], p2: ['Tc', '2h', '2s', '3h', '4s', '8h', '6d'] }
    let s = play(newTable(ids(3), own(SEVEN, { muck: 'auto' })), [start('p0', studDeck(hands, ['p1', 'p2', 'p0'], 7))], rt)
    s = passTo(s, null, rt)
    const record = s.lastHand!.record!
    expect(record.mucked).toEqual(['p2'])
    expect(record.shown).toEqual({ p0: H0, p1: hands.p1, p2: [null, null, '2s', '3h', '4s', '8h', null] })
    const seen = recordFor(record, 'p1')
    expect(hiddenOf(seen)).toEqual({})
    expect(Object.keys(seen.hands).sort()).toEqual(['p0', 'p1'])
    expect(hiddenOf(recordFor(record, 'p2'))).toEqual({ p2: hands.p2 })
  })

  it('бомб-пот: первый круг без торгов, борд один — карт уже четыре, ход первого после кнопки', () => {
    const s = play(newTable(['p0', 'p1'], own(SEVEN, { bombPot: { bb: 2, every: 1, boards: 2 } })), [start('p0', duel(7))], rt)
    expect(s.hand).toMatchObject({ bomb: 20, stage: 'flop' })
    expect(s.hand!.cards!.hole).toEqual({ p0: H0.slice(0, 4), p1: H1.slice(0, 4) })
    expect(s.hand!.cards!.boards).toBeUndefined()
    expect(toAct(s)).toBe('p1')
    expect(passTo(s, null, rt).lastHand!.payouts).toEqual({ p0: 40 })
  })

  it('страддл и анте — как у остальных игр', () => {
    const s = play(newTable(ids(4), own(SEVEN, { straddle: true, ante: 1 })), [start('p0', studDeck({}, [], 7))], rt)
    expect(s.hand).toMatchObject({ straddle: 20, currentBet: 20, ante: 1 })
    expect(toAct(s)).toBe('p0')
  })

  it('HUD считает первый круг: повышение на 3-й улице — VPIP и PFR, на следующей — нет', () => {
    const first = passTo(play(newTable(['p0', 'p1'], own(SEVEN)), [start('p0', duel(7)), raise('p0', 30), call('p1')], rt), null, rt).hud!
    expect([first.p0.hands, first.p0.vpip, first.p0.pfr, first.p1.vpip, first.p1.pfr]).toEqual([1, 1, 1, 1, 0])
    const later = passTo(play(newTable(['p0', 'p1'], own(SEVEN)), [start('p0', duel(7)), call('p0'), check('p1'), raise('p1', 30), call('p0')], rt), null, rt).hud!
    expect([later.p1.vpip, later.p1.pfr, later.p1.raises]).toEqual([0, 0, 1])
  })
})

describe('стад: чужие закрытые карты не уходят на телефон', () => {
  // Все чужие закрытые карты стола: ни одной нет в виде телефона viewer — нигде, целиком по тексту
  const leaks = (s: TableState, viewer: string | null): string[] => {
    const text = JSON.stringify(viewFor(s, viewer))
    const cards = s.hand!.cards!
    const secret = Object.entries(cards.hole).flatMap(([id, hole]) => (id === viewer ? [] : hole.filter((_, i) => !cards.open[id].includes(i))))
    return [...secret, ...cards.deck].filter((c) => text.includes(`"${c}"`)) as string[]
  }

  it.each(GAMES)('%s: на каждой улице — сосед, зритель и null; номера карт не меняются', (_n, game, stud) => {
    let s = play(newTable(ids(7), own(game)), [start('p0', studDeck({}, [], stud))], false)
    // Один спасовал: его карты в виде — так же
    s = play(s, [fold('p3')], false)
    PLAN[stud].counts.forEach((n, k) => {
      s = passTo(s, STREETS[k], false)
      for (const viewer of ['p1', 'p3', 'чужой', null]) {
        expect(leaks(s, viewer)).toEqual([])
        const view = viewFor(s, viewer).hand!.cards!
        for (const id of ids(7)) {
          const hole = s.hand!.cards!.hole[id]
          expect(hole).toHaveLength(id === 'p3' ? PLAN[stud].counts[0] : n)
          expect(view.hole[id]).toEqual(id === viewer ? hole : hole.map((c, i) => (PLAN[stud].closed.includes(i) ? null : c)))
        }
      }
    })
  })

  it.each(GAMES)('%s: семеро ва-банк на первой улице — до последнего ответа закрытые закрыты, затем вскрытие с полными руками', (_n, game, stud) => {
    let s = play(newTable(ids(7), own(game)), [start('p0', studDeck({}, [], stud))], false)
    for (let i = 0; i < 7; i++) {
      for (const viewer of ['p1', 'чужой', null]) expect(leaks(s, viewer)).toEqual([])
      s = play(s, [i === 0 ? allin(toAct(s)!) : call(toAct(s)!)], false)
    }
    expect(s.hand).toBeNull()
    const record = s.lastHand!.record!
    expect(Object.values(record.shown).map((c) => c.length)).toEqual(ids(7).map(() => stud))
    expect(Object.values(chips(s)).reduce((a, b) => a + b)).toBe(7000)
  })

  it('история: спасовавший видит свои закрытые, остальные — только его открытые; «Показать» открывает выбранное', () => {
    let s = play(newTable(['p0', 'p1'], own(SEVEN)), [start('p0', duel(7)), call('p0'), check('p1'), fold('p1')], false)
    const last = s.lastHand as HistoryHand
    expect(hiddenOf(handFor(last, 'p1').record).p1).toEqual(H1.slice(0, 4))
    expect(JSON.stringify(handFor(last, 'p0'))).not.toMatch(/"2c"|"7d"/)
    const showStep: Step = { from: 'p1', msg: { type: 'show', cards: [0] } }
    s = play(s, [showStep], false)
    expect(s.lastHand!.record!.shown.p1).toEqual(['2c', null, '9s', 'Jc'])
  })
})
