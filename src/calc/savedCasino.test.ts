import { describe, expect, it } from 'vitest'
import { buildDeck, HOLDEM, OMAHA } from '../poker/cards'
import { dealFromDeck } from './casinoDeal'
import { allShown, cardsShown, revealResume, secondsLeft, turning } from './casinoReveal'
import { formatRub } from './format'
import {
  casinoLine,
  lastCasino,
  lastCasinoPicked,
  parseLastCasino,
  parseSavedCasinoRound,
  restoredReveal,
  savedCasinoRound,
} from './savedCasino'

const PLAYERS = ['a', 'b', 'c']
const deal = dealFromDeck('holdem', ['a', 'b', 'c'], 3, buildDeck(HOLDEM))
const saved = savedCasinoRound('g1', deal, 10_000, 1)
const text = JSON.stringify(saved)

describe('parseSavedCasinoRound', () => {
  it('читает сохранённый раунд своей игры как был', () => {
    expect(parseSavedCasinoRound(text, 'g1', PLAYERS)).toEqual(saved)
  })

  it('омаха — по 4 карты', () => {
    const o = savedCasinoRound('g1', dealFromDeck('omaha', ['a', 'b'], 2, buildDeck(OMAHA)), 500, 0)
    expect(parseSavedCasinoRound(JSON.stringify(o), 'g1', PLAYERS)).toEqual(o)
  })

  it('чужая игра — null', () => {
    expect(parseSavedCasinoRound(text, 'g2', PLAYERS)).toBeNull()
  })

  it('участника нет в игре — null', () => {
    expect(parseSavedCasinoRound(text, 'g1', ['a', 'b'])).toBeNull()
  })

  it('битое и пустое — null', () => {
    for (const t of ['', '{', 'null', '[]', '42', '{"v":1}', text.slice(0, -5)]) {
      expect(parseSavedCasinoRound(t, 'g1', PLAYERS)).toBeNull()
    }
  })

  it('не та версия, ставка или число открытых — null', () => {
    const bad = [
      { ...saved, v: 2 },
      { ...saved, stake: 0 },
      { ...saved, stake: 1.5 },
      { ...saved, stake: '100' },
      { ...saved, opened: -1 },
      { ...saved, opened: 4 },
      { ...saved, opened: 0.5 },
    ]
    for (const b of bad) expect(parseSavedCasinoRound(JSON.stringify(b), 'g1', PLAYERS)).toBeNull()
  })

  it('карты не сходятся с раздачей — null', () => {
    const d = saved.deal
    const bad = [
      { ...d, kind: 'stud' },
      { ...d, ids: ['a'], hands: { a: d.hands.a } },
      { ...d, ids: ['a', 'a', 'b'] },
      { ...d, hands: { ...d.hands, a: [d.hands.a[0]] } },
      { ...d, hands: { ...d.hands, a: [d.hands.a[0], 'Zz'] } },
      { ...d, hands: { ...d.hands, a: [d.hands.b[0], d.hands.a[1]] } }, // карта дважды
      { ...d, boards: [] },
      { ...d, boards: [d.boards[0].slice(1)] },
      { ...d, hands: { a: d.hands.a, b: d.hands.b } },
    ]
    for (const b of bad) expect(parseSavedCasinoRound(JSON.stringify({ ...saved, deal: b }), 'g1', PLAYERS)).toBeNull()
  })
})

describe('restoredReveal', () => {
  it('открытые столы — целиком, без переворота; столы сами — на паузе', () => {
    const r = restoredReveal(3, 1, 5000, 1500, 100_000)
    expect(turning(r, 100_000)).toBe(false)
    expect(cardsShown(r, 100_000)).toBe(5)
    expect(r).toMatchObject({ opened: 1, paused: true, due: null, held: null })
    expect(secondsLeft(revealResume(r, 100_000), 100_000)).toBe(5)
  })

  it('кнопкой — без паузы; все открыты — итог сразу', () => {
    expect(restoredReveal(3, 1, null, 1500, 0).paused).toBe(false)
    const all = restoredReveal(2, 2, 5000, 1500, 0)
    expect(all.paused).toBe(false)
    expect(allShown(all, 0)).toBe(true)
  })

  it('ничего не открыто — первый стол лицом вниз', () => {
    const r = restoredReveal(2, 0, 3000, 0, 0)
    expect(cardsShown(r, 0)).toBe(0)
    expect(r.paused).toBe(true)
  })
})

// «Прошлый раз» (#376): выдуманные имена
const LAST = lastCasino(
  'g1',
  'holdem',
  3,
  10_000,
  [{ name: 'Аня', regularId: 'r1' }, { name: 'Гость Петя' }, { name: 'Боря', regularId: 'r2' }],
  '2026-12-19T20:00:00.000Z',
)

describe('parseLastCasino', () => {
  it('читает запись как была', () => {
    expect(parseLastCasino(JSON.stringify(LAST))).toEqual(LAST)
  })

  it('у гостя нет id постоянного', () => {
    expect(parseLastCasino(JSON.stringify(LAST))?.players[1]).toEqual({ name: 'Гость Петя' })
  })

  it('битая и пустая — null', () => {
    expect(parseLastCasino('')).toBeNull()
    expect(parseLastCasino('{')).toBeNull()
    expect(parseLastCasino('null')).toBeNull()
    expect(parseLastCasino('[]')).toBeNull()
  })

  it('чужого вида — null', () => {
    const bad: Record<string, unknown>[] = [
      { ...LAST, v: 2 },
      { ...LAST, gameId: '' },
      { ...LAST, kind: 'stud' },
      { ...LAST, tables: 0 },
      { ...LAST, tables: 1.5 },
      { ...LAST, stake: 0 },
      { ...LAST, stake: '100' },
      { ...LAST, at: 5 },
      { ...LAST, players: 'Аня' },
      { ...LAST, players: [{ name: 'Аня' }, { name: '' }] },
      { ...LAST, players: [{ name: 'Аня' }, { name: 'Боря', regularId: 7 }] },
      { ...LAST, players: [{ name: 'Аня' }, { name: 'Аня' }] },
    ]
    for (const b of bad) expect(parseLastCasino(JSON.stringify(b)), JSON.stringify(b)).toBeNull()
  })

  it('участников меньше двух — null', () => {
    expect(parseLastCasino(JSON.stringify({ ...LAST, players: [{ name: 'Аня' }] }))).toBeNull()
  })
})

describe('lastCasinoPicked', () => {
  it('сначала по id постоянного, затем по имени; кого нет — пропущен', () => {
    const players = [
      { id: 'p1', name: 'Анна', regularId: 'r1' }, // постоянную переименовали — найдена по id
      { id: 'p2', name: 'Гость Петя' },
      { id: 'p3', name: 'Вера', regularId: 'r3' },
    ]
    expect(lastCasinoPicked(LAST, players)).toEqual(['p1', 'p2'])
  })

  it('один участник игры — не дважды', () => {
    const last = lastCasino('g1', 'holdem', 1, 100, [{ name: 'Аня', regularId: 'r1' }, { name: 'Аня' }], '')
    expect(lastCasinoPicked(last, [{ id: 'p1', name: 'Аня', regularId: 'r1' }])).toEqual(['p1'])
  })
})

describe('casinoLine', () => {
  it('вариант, столы, ставка и участники', () => {
    expect(casinoLine('holdem', 3, 10_000, 5)).toBe(`Холдем · 3 стола · ${formatRub(10_000)} · участников 5`)
  })

  it('омаха, один стол, столы сами', () => {
    expect(casinoLine('omaha', 1, 50_000, 2, 5)).toBe(`Омаха · 1 стол · ${formatRub(50_000)} · участников 2 · сами через 5 с`)
  })

  it('ставки нет — «ставка ?»', () => {
    expect(casinoLine('holdem', 5, null, 4)).toBe('Холдем · 5 столов · ставка ? · участников 4')
  })
})
