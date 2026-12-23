// «Программа вечера» на экране стола (#422, Р-153): слова строки, подпись о пропущенных, кнопки ведущего и переход
// холдем ↔ стад, пока показано вскрытие. Правила смены — src/poker/program.test.ts
import { describe, expect, it } from 'vitest'
import { deckFor } from '../poker/game'
import type { OwnGame } from '../poker/ownGame'
import type { Program, ProgramLine } from '../poker/program'
import type { ClientBody } from '../poker/protocol'
import { gameFor, viewFor, type Settings, type TableState } from '../poker/table'
import { allin, call, newTable, play, sit, type Step } from '../poker/testing'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import { keepSkipped, programView, type SkippedNote } from './pokerProgram'
import { tableView } from './pokerView'

const STUD: OwnGame = {
  id: 'own-stud', name: '7-Card Stud', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'fixed', stud: 7, bringIn: true,
}
const RAZZ: OwnGame = { ...STUD, id: 'own-razz', name: 'Razz' }
const O7: OwnGame = { id: 'own-o7', name: 'Омаха-7', hole: 7, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }

const H: ProgramLine = { game: 'holdem' }
const HF: ProgramLine = { game: 'holdem', limit: 'fixed' }
const O: ProgramLine = { game: 'omaha' }
const R: ProgramLine = { game: RAZZ.id }
const ST: ProgramLine = { game: STUD.id }
const MIN = 60_000

const prog = (games: ProgramLine[], extra: Partial<Program> = {}): Program => ({ games, change: 'hands', every: 1, order: 'list', ...extra })
const tableOf = (n: number, program: Program, extra: Partial<Settings> = {}) =>
  newTable(Array.from({ length: n }, (_, i) => `p${i}`), { cards: 'phones', maxSeats: n > 7 ? 9 : 7, games: [STUD, RAZZ, O7], program, ...extra })
const msg = (from: string, body: ClientBody, now = 0): Step => ({ from, msg: body, now })
const deal = (s: TableState, now = 0) => play(s, [{ from: 'p0', msg: { type: 'start' }, deck: deckFor(gameFor(s.settings)!), now }], false)
function finish(s: TableState, now = 0): TableState {
  while (s.hand) s = play(s, [msg('p0', { type: 'skip' }, now)], false)
  return s
}
const hand = (s: TableState) => finish(deal(s))
const hands = (s: TableState, n: number) => Array.from({ length: n }).reduce<TableState>(hand, s)
const skip = (s: TableState, on = true) => play(s, [msg('p0', { type: 'programSkip', step: s.program!.step, on })], false)
const hold = (s: TableState, on = true) => play(s, [msg('p0', { type: 'programHold', step: s.program!.step, on })], false)
const view = (s: TableState, me = 'p1', now = 0) => programView(viewFor(s, me), me, now, keepSkipped(null, viewFor(s, me)))
const line = (s: TableState, now = 0) => view(s, 'p1', now)?.line

describe('строка программы', () => {
  it('раздачи: идущая — в счёте, склонение, последняя; во время раздачи и между ними', () => {
    let s = tableOf(3, prog([R, ST], { every: 5 }))
    expect(line(s)).toBe('Сейчас Razz · ещё 5 раздач · дальше 7-Card Stud')
    s = deal(s)
    expect(line(s)).toBe('Сейчас Razz · ещё 5 раздач · дальше 7-Card Stud')
    s = finish(s)
    expect(line(s)).toBe('Сейчас Razz · ещё 4 раздачи · дальше 7-Card Stud')
    s = hands(s, 2)
    expect(line(s)).toBe('Сейчас Razz · ещё 2 раздачи · дальше 7-Card Stud')
    s = hand(s)
    expect(line(s)).toBe('Сейчас Razz · последняя раздача · дальше 7-Card Stud')
    expect(line(deal(s))).toBe('Сейчас Razz · последняя раздача · дальше 7-Card Stud')
    expect(line(tableOf(3, prog([H, O], { every: 21 })))).toBe('Сейчас Холдем · ещё 21 раздача · дальше Омаха')
    expect(line(tableOf(3, prog([H, O], { every: 11 })))).toBe('Сейчас Холдем · ещё 11 раздач · дальше Омаха')
  })

  it('«по кругу»: до первой раздачи — «круг», дальше — по числу сданных в ней', () => {
    let s = tableOf(3, prog([H, O], { change: 'orbit' }))
    expect(line(s)).toBe('Сейчас Холдем · круг · дальше Омаха')
    s = deal(s)
    expect(line(s)).toBe('Сейчас Холдем · ещё 3 раздачи · дальше Омаха')
    s = hands(finish(s), 2)
    expect(line(s)).toBe('Новая игра: Омаха · круг · дальше Холдем')
  })

  it('минуты: до первой раздачи — весь срок, меньше минуты, срок вышел; на «Перерыве» стоят', () => {
    const t = tableOf(3, prog([H, O], { change: 'minutes', every: 12 }))
    expect(line(t, 99 * MIN)).toBe('Сейчас Холдем · ещё 12 мин · дальше Омаха')
    const s = deal(t, 0)
    expect(line(s, 0)).toBe('Сейчас Холдем · ещё 12 мин · дальше Омаха')
    expect(line(s, 90_000)).toBe('Сейчас Холдем · ещё 10 мин · дальше Омаха')
    expect(line(s, 11 * MIN)).toBe('Сейчас Холдем · ещё 1 мин · дальше Омаха')
    expect(line(s, 11 * MIN + 1)).toBe('Сейчас Холдем · меньше минуты · дальше Омаха')
    expect(line(s, 12 * MIN)).toBe('Сейчас Холдем · последняя раздача · дальше Омаха')
    const paused = play(finish(s, 4 * MIN), [msg('p0', { type: 'pause', paused: true }, 5 * MIN)], false)
    expect(line(paused, 50 * MIN)).toBe('Сейчас Холдем · ещё 7 мин · дальше Омаха')
  })

  it('одна игра с разным лимитом — с лимитом в названии, остальные — без', () => {
    const s = tableOf(3, prog([HF, O, H]))
    expect(line(s)).toBe('Сейчас Холдем, фикс-лимит · последняя раздача · дальше Омаха')
    expect(line(hand(s))).toBe('Новая игра: Омаха · последняя раздача · дальше Холдем, без лимита')
  })

  it('«дальше» — без неподходящих по числу игроков; подходит она одна — «дальше снова»', () => {
    expect(line(tableOf(8, prog([H, R, ST, O])))).toBe('Сейчас Холдем · последняя раздача · дальше Омаха')
    expect(line(tableOf(7, prog([H, R, ST, O])))).toBe('Сейчас Холдем · последняя раздача · дальше Razz')
    expect(line(tableOf(8, prog([H, R, ST])))).toBe('Сейчас Холдем · последняя раздача · дальше снова Холдем')
  })

  it('«Остаться» — без «ещё» и «дальше»; отмечен пропуск — «сменится после этой раздачи»', () => {
    const s = deal(tableOf(3, prog([R, ST], { every: 5 })))
    expect(line(hold(s))).toBe('Сейчас Razz · ведущий оставил игру')
    expect(line(skip(s))).toBe('Сейчас Razz · сменится после этой раздачи · дальше 7-Card Stud')
    expect(line(skip(hold(s)))).toBe('Сейчас Razz · сменится после этой раздачи · дальше 7-Card Stud')
    expect(line(skip(skip(s), false))).toBe('Сейчас Razz · ещё 5 раздач · дальше 7-Card Stud')
    // Сняли «Остаться», а раздач сыграно больше срока, — эта последняя
    const long = hold(deal(hands(hold(tableOf(3, prog([R, ST]))), 3)), false)
    expect(line(long)).toBe('Сейчас Razz · последняя раздача · дальше 7-Card Stud')
  })

  it('программы нет или турнир окончен — строки нет; турнир идёт — есть', () => {
    expect(view(newTable(['p0', 'p1'], { cards: 'phones' }))).toBeNull()
    const s = tableOf(3, prog([H, O]), { format: 'tournament', tournament: DEFAULT_TOURNAMENT })
    expect(line(deal(s))).toBe('Сейчас Холдем · последняя раздача · дальше Омаха')
    expect(view({ ...s, tournament: { ...deal(s).tournament!, endedAt: 1 } })).toBeNull()
  })
})

describe('смена заметна', () => {
  it('новая игра — между раздачами и всю её первую раздачу; первая игра вечера — не новая', () => {
    let s = tableOf(3, prog([R, ST], { every: 2 }))
    expect(view(s)!.isNew).toBe(false)
    s = deal(s)
    expect(view(s)!.isNew).toBe(false)
    s = hand(finish(s))
    expect(view(s)).toMatchObject({ isNew: true, line: 'Новая игра: 7-Card Stud · ещё 2 раздачи · дальше Razz' })
    s = deal(s)
    expect(view(s)!.isNew).toBe(true)
    s = finish(s)
    expect(view(s)).toMatchObject({ isNew: false, line: 'Сейчас 7-Card Stud · последняя раздача · дальше Razz' })
    // Пропустили между раздачами — тоже новая; тот же холдем с другим лимитом — новая
    expect(view(skip(hand(tableOf(3, prog([R, ST], { every: 5 })))))!.line).toBe('Новая игра: 7-Card Stud · ещё 5 раздач · дальше Razz')
    expect(view(hand(tableOf(3, prog([H, HF]))))!.line).toBe('Новая игра: Холдем, фикс-лимит · последняя раздача · дальше Холдем, без лимита')
  })

  it('пропущены из-за числа игроков — подпись до конца первой раздачи новой игры', () => {
    let note: SkippedNote | null = null
    const see = (s: TableState) => {
      note = keepSkipped(note, s)
      return programView(s, 'p1', 0, note)!
    }
    let s = tableOf(8, prog([H, R, ST, O], { every: 2 }))
    expect(see(s).skipped).toBeNull()
    s = hand(hand(s))
    const text = 'Razz и 7-Card Stud пропущены: они до 7 игроков, а за столом 8'
    expect(see(s)).toMatchObject({ skipped: text, line: 'Новая игра: Омаха · ещё 2 раздачи · дальше Холдем' })
    s = deal(s)
    expect(see(s).skipped).toBe(text)
    s = play(s, [msg('p0', { type: 'pause', paused: true })], false)
    expect(see(s).skipped).toBe(text)
    s = play(finish(s), [msg('p0', { type: 'pause', paused: false })], false)
    expect(see(s).skipped).toBeNull()
    expect(see(deal(s)).skipped).toBeNull()
  })

  it('подпись: одна игра, разные места, за концом прохода; восьмой встал — подписи нет; без памяти — нет', () => {
    const at = (games: ProgramLine[], n = 1) => hands(tableOf(8, prog(games)), n)
    expect(view(at([H, R, O]))!.skipped).toBe('Игра Razz пропущена: она до 7 игроков, а за столом 8')
    expect(view(at([H, R, { game: O7.id }, O]))!.skipped).toBe('Пропущены: Razz — до 7 игроков, Омаха-7 — до 6 игроков, а за столом 8')
    // Последняя игра прохода и первая нового; подошла та же игра — новой она не названа
    expect(view(at([R, H, ST], 1))).toMatchObject({
      skipped: '7-Card Stud и Razz пропущены: они до 7 игроков, а за столом 8',
      line: 'Сейчас Холдем · последняя раздача · дальше снова Холдем',
    })
    const s = at([H, R, O])
    expect(view(play(s, [msg('p7', { type: 'sitOut', sittingOut: true })], false))).toMatchObject({ skipped: null, line: 'Новая игра: Razz · последняя раздача · дальше Омаха' })
    expect(programView(deal(s), 'p1', 0, null)!.skipped).toBeNull()
    // Память — только для своего шага: программа ушла дальше без нас
    expect(keepSkipped({ step: 1, text: 'старое' }, deal(s))).toBeNull()
  })

  it('начатая игра перестала подходить посреди срока — сменилась с подписью', () => {
    const s = play(hand(tableOf(7, prog([R, H], { every: 5 }), { maxSeats: 9 })), [sit('p7', 'P7')], false)
    expect(view(s)).toMatchObject({ isNew: true, skipped: 'Игра Razz пропущена: она до 7 игроков, а за столом 8' })
  })
})

describe('кнопки ведущего', () => {
  it('только ведущему; отметка пропуска — во время раздачи, «Остаться» — всегда', () => {
    const s = tableOf(3, prog([R, ST], { every: 5 }))
    expect(view(s, 'p1')!.host).toBeNull()
    expect(view(s, 'p0')!.host).toEqual({ step: 1, skip: null, hold: false })
    expect(view(hold(s), 'p0')!.host).toEqual({ step: 1, skip: null, hold: true })
    const dealt = deal(s)
    expect(view(dealt, 'p0')!.host).toEqual({ step: 1, skip: false, hold: false })
    expect(view(skip(dealt), 'p0')!.host).toEqual({ step: 1, skip: true, hold: false })
    expect(view(skip(s), 'p0')!.host).toEqual({ step: 2, skip: null, hold: false })
  })
})

describe('пауза после вскрытия: игра стола уже следующая, а карты и руки — прошедшей', () => {
  const allIn = (s: TableState) => {
    s = deal(s)
    const first = s.hand!.seats[s.hand!.toAct].id
    if (s.settings.game === STUD.id) {
      while (s.hand) {
        const h = s.hand
        const seat = h.seats[h.toAct]
        const type = h.log.every((e) => e.type === 'ante') ? 'bringin' : h.currentBet > seat.bet ? 'call' : 'check'
        s = play(s, [msg(seat.id, { type: 'act', action: { type } })], false)
      }
      return s
    }
    return play(s, [allin(first), call(first === 'p0' ? 'p1' : 'p0')], false)
  }
  const shown = (s: TableState) => tableView(viewFor(s, 'p0'), 'p0', 0)

  it('стад → холдем: места и карты — раскладкой стада, до новой раздачи', () => {
    const s = allIn(tableOf(2, prog([ST, H]), { maxSeats: 7 }))
    expect([s.settings.game, s.program!.at]).toEqual(['holdem', 1])
    const v = shown(s)
    expect(v.stud).toEqual({ cards: 7, first: 3 })
    expect(v.seats.map((x) => x.cards?.length)).toEqual([7, 7])
    expect(v.seats.every((x) => x.handName !== null)).toBe(true)
    expect([v.board, v.bringIn]).toEqual([[], null])
    expect(shown(deal(s)).stud).toBeNull()
  })

  it('холдем → стад: борд и по две карты у мест, строка блайндов — уже стада', () => {
    const s = allIn(tableOf(2, prog([H, ST]), { maxSeats: 7 }))
    expect(s.settings.game).toBe(STUD.id)
    const v = shown(s)
    expect(v.stud).toBeNull()
    expect(v.board).toHaveLength(5)
    expect(v.seats.map((x) => x.cards?.length)).toEqual([2, 2])
    expect(v.seats.every((x) => x.handName !== null)).toBe(true)
    expect(v.bringIn).toContain('bring-in')
    expect(shown(deal(s)).stud).toEqual({ cards: 7, first: 3 })
  })
})
