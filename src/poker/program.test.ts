// «Программа вечера» (#421, Р-153): проверка настройки, смена игры по сроку, пропуск неподходящей, порядок, кнопки
// ведущего, стад с bring-in, турнир, бомб-пот и свойство на случайных столах
import { describe, expect, it } from 'vitest'
import type { Card } from './cards'
import { deckFor, shuffle } from './game'
import type { OwnGame } from './ownGame'
import { alignProgram, lineSeats, NO_PROGRAM, type Program, type ProgramLine } from './program'
import { PROTOCOL_VERSION, type BetAction, type ClientBody } from './protocol'
import { bombPotError, createTable, gameFor, handle, limitFor, onTime, type Settings, type TableState } from './table'
import { allin, call, MODES, newTable, play, sit, stackedDeck, type Step } from './testing'
import { DEFAULT_TOURNAMENT } from './tournament'

const STUD: OwnGame = {
  id: 'own-stud', name: 'Стад', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'fixed', stud: 7, bringIn: true,
}
const DRAW: OwnGame = { id: 'own-draw', name: 'Дро', hole: 5, fromHand: 'any', deck: 52, order: 'standard', board: [0], limit: 'pot', draw: 1 }
const OMAHA7: OwnGame = { id: 'own-o7', name: 'Омаха-7', hole: 7, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }

const H: ProgramLine = { game: 'holdem' }
const O: ProgramLine = { game: 'omaha' }
const S: ProgramLine = { game: 'shortdeck' }
const ST: ProgramLine = { game: 'own-stud' }
const MIN = 60_000

const prog = (games: ProgramLine[], extra: Partial<Program> = {}): Program => ({ games, change: 'hands', every: 1, order: 'list', ...extra })
const set = (program: Program, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', games: [STUD], program, ...extra })
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)
const msg = (from: string, body: ClientBody, now = 0): Step => ({ from, msg: body, now })
const skip = (s: TableState, on = true, step = s.program!.step): Step => msg('p0', { type: 'programSkip', step, on })
const hold = (s: TableState, on = true, now = 0): Step => msg('p0', { type: 'programHold', step: s.program!.step, on }, now)
const player = (s: TableState, id: string) => s.players.find((p) => p.id === id)!
const chips = (s: TableState) => s.players.reduce((sum, p) => sum + p.chips, 0)

// Колода — как у сервера: по игре стола до раздачи
const deal = (s: TableState, rt = false, now = 0) => play(s, [{ from: 'p0', msg: { type: 'start' }, deck: deckFor(gameFor(s.settings)!), now }], rt)
// Раздача до конца: ведущий пропускает ход каждого — пас, чек или bring-in
function finish(s: TableState, rt = false, now = 0): TableState {
  while (s.hand) s = play(s, [msg('p0', { type: 'skip' }, now)], rt)
  return s
}
const hand = (s: TableState, rt = false, now = 0) => finish(deal(s, rt, now), rt, now)
// Сыграть n раздач: какими играми
function games(s: TableState, n: number, rt = false): { s: TableState; list: string[] } {
  const list: string[] = []
  for (let i = 0; i < n; i++) {
    s = deal(s, rt)
    list.push(s.hand!.cards!.game.id)
    s = finish(s, rt)
  }
  return { s, list }
}
const refuse = (s: TableState, from: string, body: Record<string, unknown>) => {
  const r = handle(s, from, { v: PROTOCOL_VERSION, ...body }, 0)
  return r.ok ? null : r.error
}

describe('настройка программы', () => {
  const error = (program: unknown, extra: Partial<Settings> = {}) => {
    const r = createTable('p0', 'P0', set(program as Program, extra), 0)
    return r.ok ? null : r.error
  }

  it('верная — стол создан; холдем с разным лимитом — разные строки', () => {
    expect(error(prog([H, { game: 'holdem', limit: 'fixed' }, O, S, ST]))).toBeNull()
    for (const every of [1, 50]) expect(error(prog([H, O], { every }))).toBeNull()
    for (const every of [5, 120]) expect(error(prog([H, O], { change: 'minutes', every }))).toBeNull()
    expect(error(prog([H, O], { change: 'orbit', every: undefined, order: 'random' }))).toBeNull()
  })

  it('отказы: живые карты, «Микс», число игр, чужая игра, повтор, срок, порядок', () => {
    expect(error(prog([H, O]), { cards: 'live', games: [] })).toBe('Программа вечера — только с картами на телефонах')
    expect(error(prog([H, O]), { mix: true })).toBe('Программа вечера и «Микс» — что-то одно')
    expect(error(prog([H]))).toBe('Программа вечера: игр — от 2 до 10')
    expect(error(prog(Array(11).fill(H)))).toBe('Программа вечера: игр — от 2 до 10')
    expect(error(prog([H, { game: 'own-none' }]))).toBe('Программа вечера: такой своей игры за этим столом нет')
    expect(error(prog([H, { game: 'poker' as never }]))).toBe('Программа вечера: игра — холдем, омаха, шорт-дек или своя')
    expect(error(prog([H, { game: 'omaha', limit: 'big' as never }]))).toBe('Программа вечера: лимит — пот-лимит, без лимита или фикс-лимит')
    // Лимит — тот, с которым игра пойдёт: у холдема пот-лимит не действует, у омахи без поля — он и есть
    expect(error(prog([H, { game: 'holdem', limit: 'pot' }]))).toBe('Программа вечера: холдем с тем же лимитом — дважды')
    expect(error(prog([O, { game: 'omaha', limit: 'pot' }]))).toBe('Программа вечера: омаха с тем же лимитом — дважды')
    expect(error(prog([ST, H, { game: 'own-stud', limit: 'pot' }]))).toBe('Программа вечера: „Стад“ с тем же лимитом — дважды')
    for (const every of [0, 51, 1.5, undefined]) expect(error(prog([H, O], { every }))).toBe('Программа вечера: менять каждые 1–50 раздач')
    for (const every of [4, 121]) expect(error(prog([H, O], { change: 'minutes', every }))).toBe('Программа вечера: менять каждые 5–120 минут')
    expect(error(prog([H, O], { change: 'day' as never }))).toBe('Программа вечера: менять — по кругу, каждые N раздач или каждые N минут')
    expect(error(prog([H, O], { order: 'back' as never }))).toBe('Программа вечера: порядок — по списку или случайный')
    for (const bad of [null, [], 'да', { ...prog([H, O]), junk: 1 }]) expect(error(bad)).toBe('Программа вечера — игры, когда менять и порядок')
    expect(error(prog([H, { ...O, junk: 1 } as never]))).toBe('Программа вечера: у каждой строки — игра и лимит')
  })

  it('места: своей игре хватать на всех не обязательно, но хоть одна игра набора вмещает стол', () => {
    expect(error(prog([H, ST]), { maxSeats: 9 })).toBeNull()
    expect(error(prog([ST, { game: DRAW.id }]), { games: [STUD, DRAW], maxSeats: 7 })).toBeNull()
    expect(error(prog([ST, { game: DRAW.id }]), { games: [STUD, DRAW], maxSeats: 8 })).toBe(
      'Программа вечера: ни одна игра не вмещает 8 игроков — больше всего мест 7',
    )
    // Своих игр — по-прежнему до восьми; без программы каждая вмещает все места
    const many = Array.from({ length: 9 }, (_, i) => ({ ...STUD, id: `own-${i}` as const }))
    expect(error(prog([H, O]), { games: many })).toBe('Своих игр за столом — не больше 8')
    expect(createTable('p0', 'P0', { cards: 'phones', games: [STUD], maxSeats: 9 }, 0)).toEqual({ ok: false, error: '„Стад“: за столом не больше 7' })
  })

  it('бомб-пот: борды — по каждой игре набора, но мест не больше, чем она вмещает', () => {
    const at = (lines: ProgramLine[], boards: number) => error(prog(lines), { games: [STUD, OMAHA7], bombPot: { bb: 2, every: 0, boards }, maxSeats: 9 })
    expect(at([H, ST], 5)).toBeNull()
    expect(at([H, O], 4)).toBe('Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе')
    expect(at([H, { game: OMAHA7.id }], 2)).toBeNull()
    expect(at([H, { game: OMAHA7.id }], 3)).toBe('Бомб-пот: не больше 2 бордов — карт не хватит на 6 игроков в „Омаха-7“')
    // Без программы — как раньше
    expect(bombPotError({ ...newTable(['p0'], { cards: 'phones' }).settings, bombPot: { bb: 2, every: 0, boards: 5 } }, 'cash')).toBeNull()
  })

  it('стол без программы: полей нет, сообщения — отказ', () => {
    const s = newTable(ids(3), { cards: 'phones' })
    expect('program' in s).toBe(false)
    expect(refuse(s, 'p0', { type: 'programSkip', step: 1, on: true })).toBe(NO_PROGRAM)
    expect(refuse(s, 'p0', { type: 'programHold', step: 1, on: true })).toBe(NO_PROGRAM)
  })
})

describe.each(MODES)('смена игры — %s', (_, rt) => {
  it('с первой игры набора; каждые 2 раздачи, по списку, по кругу; лимит — строки', () => {
    const lines: ProgramLine[] = [{ game: 'holdem', limit: 'fixed' }, O, H, S]
    let s = newTable(ids(3), set(prog(lines, { every: 2 }), { game: 'shortdeck', limit: 'nolimit' }))
    expect(s.settings).toMatchObject({ game: 'holdem', limit: 'fixed' })
    expect(s.program).toMatchObject({ pass: 1, order: [0, 1, 2, 3], at: 0, played: 0, next: 1, step: 1 })
    const seen: string[] = []
    for (let i = 0; i < 9; i++) {
      s = deal(s, rt)
      seen.push(`${s.hand!.cards!.game.id} ${s.hand!.limit ?? 'nolimit'}`)
      // Пока идёт раздача, игра стола — её
      expect(gameFor(s.settings)?.id).toBe(s.hand!.cards!.game.id)
      s = finish(s, rt)
      expect(s.lastHand!.record!.limit).toBe(seen[i].split(' ')[1])
    }
    const [a, b, c, d] = ['holdem fixed', 'omaha pot', 'holdem nolimit', 'shortdeck nolimit']
    expect(seen).toEqual([a, a, b, b, c, c, d, d, a])
    expect('limit' in newTable(['p0'], set(prog([H, O]), { limit: 'fixed' })).settings).toBe(false)
    expect(s.program).toMatchObject({ pass: 2, at: 0, played: 1, next: 1, step: 5 })
  })

  it('«по кругу»: столько раздач, скольких сдали в первой; ушли и пришли — число прежнее', () => {
    let s = newTable(ids(4), set(prog([H, O], { change: 'orbit' })))
    s = hand(s, rt)
    expect(s.program).toMatchObject({ orbit: 4, played: 1 })
    s = play(s, [msg('p0', { type: 'remove', playerId: 'p3' }), msg('p0', { type: 'remove', playerId: 'p2' })], rt)
    let r = games(s, 3, rt)
    expect(r.list).toEqual(['holdem', 'holdem', 'holdem'])
    expect(r.s.settings.game).toBe('omaha')
    // Омаху начали двое — две раздачи, хоть за стол и сел третий
    s = play(hand(r.s, rt), [sit('p5', 'P5')], rt)
    r = games(s, 2, rt)
    expect(r.list).toEqual(['omaha', 'holdem'])
  })

  it('«каждые N минут»: после раздачи, на которой срок вышел; вышел между раздачами — ещё одна', () => {
    let s = newTable(ids(3), set(prog([H, O], { change: 'minutes', every: 5 })))
    // До первой раздачи время не идёт
    s = finish(deal(s, rt, 60 * MIN), rt, 65 * MIN - 1)
    expect(s.settings.game).toBe('holdem')
    s = play(s, [msg('p1', { type: 'sitOutBB', on: false }, 70 * MIN)], rt)
    expect(s.settings.game).toBe('holdem')
    s = finish(deal(s, rt, 70 * MIN), rt, 70 * MIN)
    expect(s.settings.game).toBe('omaha')
    expect(s.program!.since).toBeUndefined()
    s = finish(deal(s, rt, 80 * MIN), rt, 85 * MIN)
    expect(s.settings.game).toBe('holdem')
  })

  it('«каждые N минут»: в «Перерыв» время не идёт, и когда он начался посреди раздачи', () => {
    const pause = (paused: boolean, now: number) => msg('p0', { type: 'pause', paused }, now)
    let s = deal(newTable(ids(3), set(prog([H, O], { change: 'minutes', every: 5 }))), rt, 0)
    s = finish(play(s, [pause(true, 2 * MIN)], rt), rt, 9 * MIN)
    expect(s.settings.game).toBe('holdem')
    s = play(s, [pause(false, 10 * MIN)], rt)
    expect(s.program).toMatchObject({ since: 8 * MIN, played: 1 })
    expect(s.program!.pausedAt).toBeUndefined()
    s = finish(deal(s, rt, 11 * MIN), rt, 13 * MIN - 1)
    expect(s.settings.game).toBe('holdem')
    s = finish(deal(s, rt, 13 * MIN), rt, 13 * MIN)
    expect(s.settings.game).toBe('omaha')
  })

  it('бомб-пот идёт в счёт', () => {
    let s = newTable(ids(3), set(prog([H, O], { every: 2 }), { bombPot: { bb: 2, every: 2, boards: 1 } }))
    s = deal(hand(s, rt), rt)
    expect(s.hand!.bomb).toBe(20)
    expect(finish(s, rt).settings.game).toBe('omaha')
  })

  it('раздача «сама» — новой игрой, с колодой по столу', () => {
    let s = hand(newTable(ids(3), set(prog([H, S]), { autoStart: 'fast' })), rt)
    expect(s.settings.game).toBe('shortdeck')
    s = onTime(s, s.nextHandAt!, deckFor(gameFor(s.settings)!))!
    expect(s.hand!.cards!.game.id).toBe('shortdeck')
  })
})

describe.each(MODES)('не подходит по числу игроков — %s', (_, rt) => {
  const seven = () => newTable(ids(7), set(prog([H, ST, O], { every: 2 })))

  it('восьмой сел — вместо стада омаха, встал до раздачи — снова стад со своим счётом', () => {
    let { s } = games(seven(), 2, rt)
    expect(s.settings.game).toBe('own-stud')
    const step = s.program!.step
    s = play(s, [sit('p7', 'P7')], rt)
    expect(s.settings.game).toBe('omaha')
    expect(s.program).toMatchObject({ at: 2, played: 0, next: 0, step: step + 1, back: { at: 1, played: 0 } })
    s = play(s, [msg('p7', { type: 'sitOut', sittingOut: true })], rt)
    expect(s.settings.game).toBe('own-stud')
    s = hand(s, rt)
    // Восьмой вернулся посреди стада — счёт стада ждёт
    s = play(s, [msg('p7', { type: 'sitOut', sittingOut: false })], rt)
    expect(s.settings.game).toBe('omaha')
    expect(s.program).toMatchObject({ played: 0, back: { at: 1, played: 1 } })
    s = play(s, [msg('p0', { type: 'remove', playerId: 'p7' })], rt)
    expect(s.program).toMatchObject({ at: 1, played: 1 })
    expect(s.program!.back).toBeUndefined()
    expect(games(s, 2, rt).list).toEqual(['own-stud', 'omaha'])
  })

  it('раздача началась — стад ушёл из прохода и вернулся в следующем', () => {
    let s = play(games(seven(), 2, rt).s, [sit('p7', 'P7')], rt)
    s = deal(s, rt)
    expect(s.program!.back).toBeUndefined()
    s = play(finish(s, rt), [msg('p0', { type: 'remove', playerId: 'p7' })], rt)
    expect(games(s, 5, rt).list).toEqual(['omaha', 'holdem', 'holdem', 'own-stud', 'own-stud'])
  })

  it('«ждущий свой BB» — в счёт, пропускающий и без фишек — нет', () => {
    let s = play(newTable(ids(8), set(prog([H, ST, O], { every: 2 }))), [msg('p7', { type: 'sitOut', sittingOut: true })], rt)
    s = hand(s, rt)
    expect(s.program!.next).toBe(1)
    s = play(s, [msg('p7', { type: 'sitOut', sittingOut: false, back: 'wait' })], rt)
    expect(s.program!.next).toBe(2)
    s = hand(s, rt)
    expect(player(s, 'p7').waitBB).toBe(true)
    expect(s.settings.game).toBe('omaha')
    s = play(s, [msg('p0', { type: 'setStack', playerId: 'p6', chips: 0 })], rt)
    expect(s.settings.game).toBe('own-stud')
  })

  it('подходит только одна — играется и дальше, проход за проходом', () => {
    const s = newTable(ids(7), set(prog([{ game: DRAW.id }, ST]), { games: [STUD, DRAW], maxSeats: 7 }))
    expect(s.settings.game).toBe('own-stud')
    const r = games(s, 3, rt)
    expect(r.list).toEqual(['own-stud', 'own-stud', 'own-stud'])
    expect(r.s.program!.pass).toBe(4)
  })

  it('выравнивание повторяемо: второй раз ничего не меняет', () => {
    let s = play(games(seven(), 2, rt).s, [sit('p7', 'P7')], rt)
    for (const t of [s, deal(s, rt), (s = hand(s, rt))]) {
      const again = structuredClone(t)
      alignProgram(again)
      expect(again).toEqual(t)
    }
  })
})

describe('случайный порядок', () => {
  const lines = [H, O, S, { game: 'holdem', limit: 'fixed' } as ProgramLine]
  const at = (now: number) => {
    const r = createTable('p0', 'P0', set(prog(lines, { order: 'random' })), now)
    if (!r.ok) throw new Error(r.error)
    return play(r.state, [sit('p1', 'P1'), sit('p2', 'P2')], false)
  }

  it('проход — без повторов, новый — заново перемешан и начинается не с последней; тот же стол — тот же порядок', () => {
    const orders = new Set<string>()
    for (let seed = 1; seed <= 12; seed++) {
      let s = at(1_766_000_000_000 + seed)
      const played: number[] = []
      for (let i = 0; i < 24; i++) {
        s = deal(s)
        const { order, at: k, next } = s.program!
        played.push(order[k])
        s = finish(s)
        expect(s.program!.order[s.program!.at]).toBe(next)
      }
      for (let i = 0; i < 24; i += 4) {
        const pass = played.slice(i, i + 4)
        expect([...pass].sort()).toEqual([0, 1, 2, 3])
        if (i > 0) expect(pass[0]).not.toBe(played[i - 1])
        orders.add(pass.join())
      }
      expect(at(1_766_000_000_000 + seed).program).toEqual(at(1_766_000_000_000 + seed).program)
    }
    expect(orders.size).toBeGreaterThan(10)
  })

  it('две игры — чередуются: новый проход с последней не начинается', () => {
    const r = createTable('p0', 'P0', set(prog([H, O], { order: 'random' })), 7)
    if (!r.ok) throw new Error(r.error)
    const { list } = games(play(r.state, [sit('p1', 'P1')], false), 10)
    for (let i = 1; i < list.length; i++) expect(list[i]).not.toBe(list[i - 1])
  })
})

describe.each(MODES)('ведущий: «Пропустить игру» — %s', (_, rt) => {
  const table = (extra: Partial<Program> = {}) => newTable(ids(3), set(prog([H, O, S], { every: 2, ...extra })))

  it('только ведущий; кривое сообщение — отказ', () => {
    const s = table()
    for (const type of ['programSkip', 'programHold']) {
      expect(refuse(s, 'p1', { type, step: 1, on: true })).toBe('Это может только ведущий')
      expect(refuse(s, 'p0', { type, step: 1 })).toBe('Неизвестное сообщение — обновите приложение')
      expect(refuse(s, 'p0', { type, on: true })).toBe('Неизвестное сообщение — обновите приложение')
    }
  })

  it('между раздачами — следующая сразу; двойное касание двух игр не пропускает', () => {
    const s = hand(table(), rt)
    const once = play(s, [skip(s)], rt)
    expect(once.settings.game).toBe('omaha')
    expect(once.program).toMatchObject({ at: 1, played: 0 })
    expect(play(once, [skip(s)], rt)).toEqual(once)
    // Снять отметку между раздачами нечего
    expect(play(once, [skip(once, false)], rt)).toEqual(once)
    expect(play(once, [skip(once)], rt).settings.game).toBe('shortdeck')
  })

  it('во время раздачи — отметка: игра та же до конца, снимается повторным касанием', () => {
    const s = deal(table(), rt)
    const marked = play(s, [skip(s), skip(s)], rt)
    expect(marked.program!.skip).toBe(true)
    expect(marked.settings.game).toBe('holdem')
    const off = play(marked, [skip(marked, false)], rt)
    expect(off.program!.skip).toBeUndefined()
    expect(finish(off, rt).settings.game).toBe('holdem')
    const done = finish(marked, rt)
    expect(done.settings.game).toBe('omaha')
    expect(done.program!.skip).toBeUndefined()
    // Второе касание долетело после раздачи — шаг уже другой
    expect(play(done, [skip(s)], rt)).toEqual(done)
  })

  it('отметка на последней раздаче срока — одна смена, а не две', () => {
    const s = deal(hand(table(), rt), rt)
    expect(finish(play(s, [skip(s)], rt), rt).settings.game).toBe('omaha')
  })

  it('последняя в проходе — первая нового', () => {
    let s = table()
    for (const game of ['omaha', 'shortdeck', 'holdem']) {
      s = play(s, [skip(s)], rt)
      expect(s.settings.game).toBe(game)
    }
    expect(s.program).toMatchObject({ pass: 2, at: 0 })
  })
})

describe.each(MODES)('ведущий: «Остаться на этой игре» — %s', (_, rt) => {
  const table = (extra: Partial<Program> = {}) => newTable(ids(3), set(prog([H, O, S], { every: 2, ...extra })))

  it('срок не меняет игру, счёт идёт; «Продолжить» после срока — смена сразу', () => {
    let s = table()
    s = play(s, [hold(s)], rt)
    const r = games(s, 3, rt)
    expect(r.list).toEqual(['holdem', 'holdem', 'holdem'])
    expect(r.s.program).toMatchObject({ hold: true, played: 3, at: 0 })
    s = play(r.s, [hold(r.s, false)], rt)
    expect(s.settings.game).toBe('omaha')
    expect(s.program!.hold).toBeUndefined()
  })

  it('«Продолжить» до срока — игра доигрывает его; во время раздачи — смена после неё', () => {
    let s = table()
    s = hand(play(s, [hold(s)], rt), rt)
    s = play(s, [hold(s, false)], rt)
    expect(s.program).toMatchObject({ at: 0, played: 1 })
    s = deal(play(s, [hold(s)], rt), rt)
    s = deal(finish(s, rt), rt)
    s = play(s, [hold(s, false)], rt)
    expect(s.settings.game).toBe('holdem')
    expect(finish(s, rt).settings.game).toBe('omaha')
  })

  it('минуты: «Продолжить» после срока — сразу, а без «Остаться» то же касание ничего не меняет', () => {
    const s = hand(table({ change: 'minutes', every: 5 }), rt)
    expect(play(s, [hold(s, false, 6 * MIN)], rt).settings.game).toBe('holdem')
    expect(play(s, [hold(s), hold(s, false, 6 * MIN)], rt).settings.game).toBe('omaha')
  })

  it('«Пропустить» при «Остаться» — следующая игра, и остаёмся на ней', () => {
    let s = table()
    s = play(s, [hold(s), skip(s)], rt)
    expect(s.program!.hold).toBe(true)
    const r = games(s, 3, rt)
    expect(r.list).toEqual(['omaha', 'omaha', 'omaha'])
    s = deal(r.s, rt)
    s = finish(play(s, [skip(s)], rt), rt)
    expect(s.settings.game).toBe('shortdeck')
    expect(s.program!.hold).toBe(true)
  })

  it('неподходящая пропускается и при «Остаться»', () => {
    let s = newTable(ids(7), set(prog([ST, H, O])))
    s = play(s, [hold(s), sit('p7', 'P7')], rt)
    expect(s.settings.game).toBe('holdem')
    expect(s.program!.hold).toBe(true)
    expect(play(s, [msg('p0', { type: 'remove', playerId: 'p7' })], rt).settings.game).toBe('own-stud')
  })

  it('чужой номер шага — ничего', () => {
    const s = table()
    expect(play(s, [msg('p0', { type: 'programHold', step: 9, on: true })], rt)).toEqual(s)
  })
})

describe.each(MODES)('стад с bring-in среди игр с блайндами — %s', (_, rt) => {
  it('анте и bring-in — из блайндов стола, дальше снова блайнды; отметки ждут игры с блайндами', () => {
    let s = hand(newTable(ids(4), set(prog([H, ST]), { straddle: 'optional' })), rt)
    s = play(s, [msg('p0', { type: 'sitOutBB', on: true }), msg('p2', { type: 'straddleNext', on: true })], rt)
    s = deal(s, rt)
    expect(s.hand).toMatchObject({ ante: 2, currentBet: 0, limit: 'fixed' })
    expect(s.hand!.seats).toHaveLength(4)
    s = finish(s, rt)
    expect(player(s, 'p0').sitOutBB).toBe(true)
    expect(player(s, 'p2').straddleNext).toBe(true)
    // Холдем: BB выпал p0 — встал; втроём UTG — кнопка p2, его страддл
    s = deal(s, rt)
    expect(s.hand!.ante).toBeUndefined()
    expect(s.hand!.seats.map((x) => [x.id, x.bet])).toEqual([['p1', 10], ['p2', 20], ['p3', 5]])
    expect(player(s, 'p0').sittingOut).toBe(true)
  })
})

describe.each(MODES)('турнир — %s', (_, rt) => {
  const cup = (program: Program, breaks = false): Partial<Settings> =>
    set(program, { format: 'tournament', tournament: { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10, antePct: 10, ...(breaks ? { breaks: { every: 10, minutes: 5 } } : {}) } })

  it('блайнды и анте — уровня и в стаде; кнопка — как без программы', () => {
    let s = newTable(ids(3), cup(prog([H, ST])))
    const buttons: (number | null)[] = []
    for (const [game, now, ante] of [['holdem', 0, 1], ['own-stud', 10 * MIN, 2], ['holdem', 20 * MIN, 2]] as const) {
      s = deal(s, rt, now)
      expect(s.hand!.cards!.game.id).toBe(game)
      expect(s.hand!.ante).toBe(ante)
      expect(s.hand!.bb).toBe([10, 15, 20][now / (10 * MIN)])
      s = finish(s, rt, now)
      buttons.push(s.buttonSeat)
      expect(chips(s)).toBe(3000)
    }
    expect(buttons).toEqual([0, 1, 2])
  })

  it('вылет освобождает место для стада; отошедший — в счёт', () => {
    let s = newTable(ids(8), cup(prog([H, ST, O])))
    s = play(s, [msg('p7', { type: 'sitOut', sittingOut: true })], rt)
    expect(s.program!.next).toBe(2)
    // Сдача — с p1; ва-банк двоих: у p3 — тузы, у p5 — короли; p5 вылетел
    const hole = [['2c', '3d'], ['4c', '5d'], ['Ah', 'As'], ['6c', '7d'], ['Kh', 'Ks'], ['8c', '9d'], ['2h', '4d'], ['3h', '5c']]
    s = play(s, [{ from: 'p0', msg: { type: 'start' }, deck: stackedDeck(hole, ['2s', '7h', '9s', 'Jc', 'Qd']) }], rt)
    while (s.hand && s.hand.toAct !== -1) {
      const id = s.hand.seats[s.hand.toAct].id
      const shoved = s.hand.log.some((e) => e.type === 'allin')
      s = play(s, [!shoved ? allin(id) : id === 'p5' ? call(id) : msg(id, { type: 'act', action: { type: 'fold' } })], rt)
    }
    expect(s.tournament!.out).toHaveLength(1)
    expect(chips(s)).toBe(8000)
    expect(s.settings.game).toBe('own-stud')
    expect(deal(s, rt).hand!.seats).toHaveLength(7)
  })

  it('перерыв по расписанию — время программы стоит; сделка кончает турнир как раньше', () => {
    let s = finish(deal(newTable(ids(3), cup(prog([H, ST], { change: 'minutes', every: 12 }), true)), rt, 0), rt, MIN)
    s = onTime(s, 10 * MIN)!
    expect(s).toMatchObject({ paused: true, program: { pausedAt: 10 * MIN } })
    s = onTime(s, 15 * MIN)!
    expect(s).toMatchObject({ paused: false, program: { since: 5 * MIN } })
    s = finish(deal(s, rt, 16 * MIN), rt, 17 * MIN - 1)
    expect(s.settings.game).toBe('holdem')
    s = finish(deal(s, rt, 17 * MIN), rt, 17 * MIN)
    expect(s.settings.game).toBe('own-stud')
    const stacks = s.players.map((p) => p.chips)
    s = play(s, [msg('p0', { type: 'dealPropose' }, 18 * MIN), ...['p1', 'p2'].map((id) => msg(id, { type: 'dealVote', yes: true }, 18 * MIN))], rt)
    expect(s.tournament!.endedAt).toBe(18 * MIN)
    expect(s.tournament!.deal!.players).toHaveLength(3)
    expect(s.players.map((p) => p.chips)).toEqual(stacks)
  })
})

// Случайные столы: садятся, уходят, пропускают, ждут свой BB — раздача всегда сдаётся, фишки сходятся, а программа
// пропускает только то, что не вмещает игроков. Срок и пропуск здесь считаются отдельно от программы
describe('свойство на случайных столах', () => {
  function random(seed: number): () => number {
    let a = seed
    return () => {
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  const OWN = [STUD, DRAW, OMAHA7]
  const LINES: ProgramLine[] = [H, O, S, { game: 'holdem', limit: 'fixed' }, ST, { game: DRAW.id }, { game: OMAHA7.id }]
  // Фишек за столом — сколько внесли по журналу минус унесённое
  const owed = (s: TableState) =>
    s.chipLog.reduce((sum, e) => sum + (e.kind === 'buyin' ? e.amount : e.kind === 'leave' ? -e.chips : e.kind === 'rebuyDeclined' ? 0 : e.to - e.from), 0)

  it.each([2, 3, 4, 5, 6, 7, 8, 9])('сначала %i игроков, 200 раздач', (n) => {
    const rnd = random(n * 7919)
    const pick = <T>(list: T[]): T => list[Math.floor(rnd() * list.length)]
    const deck = (cards: Card[]) => shuffle(cards, (b) => b.map(() => Math.floor(rnd() * 256)))
    const change = (['orbit', 'hands', 'minutes'] as const)[n % 3]
    const program = prog(LINES, { change, every: change === 'minutes' ? 5 : 2, order: n % 2 ? 'random' : 'list' })
    let s = newTable(ids(n), { cards: 'phones', games: OWN, maxSeats: 9, program, straddle: 'optional' })
    let now = 0
    const send = (from: string, body: ClientBody, cards?: Card[]) => {
      const r = handle(s, from, { v: PROTOCOL_VERSION, ...body }, now, cards)
      if (r.ok) s = r.state
      return r.ok ? null : r.error
    }
    let made = n
    let hands = 0
    let games = 0
    let last: { pass: number; order: number[]; at: number; over: boolean } | null = null
    let since = 0
    let played = 0
    let orbit = 0
    for (let turn = 0; hands < 200; turn++) {
      if (turn > 2000) throw new Error('Раздач не набирается')
      // Между раздачами: сел, ушёл, встал, вернулся, докупился, отметился
      for (let k = Math.floor(rnd() * 4); k > 0; k--) {
        const p = pick(s.players)
        const what = rnd()
        if (what < 0.3) send(`p${made++}`, { type: 'sit', name: `P${made}` })
        else if (what < 0.45) send('p0', { type: 'remove', playerId: p.id })
        else if (what < 0.65) send(p.id, { type: 'sitOut', sittingOut: true })
        else if (what < 0.9) send(p.id, { type: 'sitOut', sittingOut: false, back: pick(['wait', 'post']) })
        else send(p.id, { type: 'sitOutBB', on: rnd() < 0.5 })
      }
      for (const p of s.players) if (p.chips === 0 && rnd() < 0.7) send('p0', { type: 'setStack', playerId: p.id, chips: 1000 })
      const count = s.players.filter((p) => p.chips > 0 && (!p.sittingOut || p.waitBB)).length
      const fits = (i: number) => lineSeats(LINES[i], OWN) >= count
      now += Math.floor(rnd() * 3 * MIN)
      const error = send('p0', { type: 'start' }, deck(deckFor(gameFor(s.settings)!)))
      if (error) {
        expect(error).toBe('Нужно хотя бы двое с фишками')
        continue
      }
      hands++
      const { pass, order, at } = s.program!
      const record = s.hand ?? null
      const dealt = record ? record.seats.length : s.lastHand!.record!.seats.length
      expect(fits(order[at])).toBe(true)
      expect(dealt).toBeLessThanOrEqual(lineSeats(LINES[order[at]], OWN))
      expect([...order].sort()).toEqual(LINES.map((_, i) => i))
      const same = last !== null && last.pass === pass && last.at === at
      if (last) {
        // Срок не вышел — та же игра, если вмещает; вышел — дальше. Мимо — только то, что не вмещает
        if (!last.over && fits(last.order[last.at])) expect(same).toBe(true)
        else expect(same).toBe(false)
        const passed = last.pass === pass ? order.slice(last.at + 1, at) : [...last.order.slice(last.at + 1), ...order.slice(0, at)]
        if (!same) for (const i of passed) expect(fits(i)).toBe(false)
        expect(pass - last.pass).toBeLessThanOrEqual(1)
        if (pass !== last.pass && program.order === 'random' && LINES.some((_, i) => i !== order[at] && fits(i))) {
          expect(order[at]).not.toBe(last.order[last.at])
        }
      }
      if (!same) {
        games++
        since = now
        played = 0
        orbit = dealt
      }
      for (let moves = 0; s.hand; moves++) {
        if (moves > 400) throw new Error('Раздача не кончается')
        now += Math.floor(rnd() * 5000)
        const swap = s.cardPick
        if (swap) {
          const cards = [0, 1, 2, 3, 4].filter(() => rnd() < 0.4)
          expect(send(swap.turn!, { type: 'pickCards', cards, draw: swap.draw }, deck(deckFor(s.hand.cards!.game)))).toBeNull()
          continue
        }
        const h = s.hand
        const id = h.seats[h.toAct].id
        const tries: BetAction[] = [{ type: 'call' }, { type: 'check' }, { type: 'raise', to: h.currentBet + h.minRaise }, { type: 'bringin' }, { type: 'fold' }]
        const from = rnd() < 0.05 ? -1 : Math.floor(rnd() * tries.length)
        const list = from === -1 ? [{ type: 'allin' } as BetAction, ...tries] : [...tries.slice(from), ...tries.slice(0, from)]
        if (!list.some((action) => send(id, { type: 'act', action }) === null)) throw new Error('Ходить нечем')
      }
      played++
      expect(s.players.reduce((sum, p) => sum + p.chips, 0)).toBe(owed(s))
      expect(s.lastHand!.record!.limit).toBe(limitFor({ ...s.settings, ...LINES[order[at]], limit: LINES[order[at]].limit }))
      last = { pass, order, at, over: change === 'minutes' ? now - since >= 5 * MIN : played >= (change === 'orbit' ? orbit : 2) }
    }
    expect(games).toBeGreaterThan(20)
  }, 60_000)
})
