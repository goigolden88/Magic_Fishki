import { describe, expect, it } from 'vitest'
import type { Regular } from '../model'
import {
  averageStack,
  bust,
  cancelEvent,
  clockResults,
  clockSeats,
  extraPlayers,
  gameFromClock,
  joinLate,
  movePlace,
  parseClockGame,
  payoutsError,
  payoutsNote,
  payoutsReset,
  payoutTexts,
  playing,
  pool,
  rebuy,
  removeExtra,
  resetPayouts,
  setPayout,
  splitPayouts,
  standings,
  takeAddon,
  unbust,
  winner,
  type ClockGame,
} from './clockGame'
import { rebuyLeft } from './clockForm'
import {
  fixMoney,
  gameFormError,
  gameOf,
  moneyForm,
  newGameForm,
  parseGameForm,
  withClockAddon,
  type ClockGameForm,
  type ClockMoneyForm,
} from './clockGameForm'
import { clockView, endClock, parseEveningClock, startClock, type EveningClock } from './eveningClock'
import { playerTotals } from './totals'
import { transfers } from './transfers'

const T0 = 1_800_000_000_000
const MIN = 60_000

const people = (names: string) => [...names].map((name) => ({ id: name, name }))

// Игроки — буквы: «АБВ»; бай-ин 100, стек 1000, аддон 50 ₽ за 500
function gameWith(names = 'АБВ', part: Partial<ClockGame> = {}): ClockGame {
  return {
    id: 'G',
    buyIn: 100,
    stack: 1000,
    rebuyLevels: 2,
    addon: { price: 50, chips: 500 },
    prizes: null,
    players: people(names),
    events: [],
    ...part,
  }
}

// Касания строкой: «-А» вылет, «+А» ребай, «^А» вернуть, «*А» аддон, «!Г» опоздавший
function play(game: ClockGame, moves: string): ClockGame {
  return moves.split(' ').reduce((g, move) => {
    const who = move[1]
    const n = g.events.length + 1
    const at = T0 + n * MIN
    const id = `${move}${n}`
    if (move[0] === '-') return bust(g, who, at, id)
    if (move[0] === '+') return rebuy(g, who, at, id)
    if (move[0] === '^') return unbust(g, who)
    if (move[0] === '*') return takeAddon(g, who, at, id)
    return joinLate(g, { id: who, name: who }, at, id)
  }, game)
}

const undo = (game: ClockGame, move: string) => cancelEvent(game, game.events.find((e) => e.id.startsWith(move))!.id)
const order = (game: ClockGame) => standings(game).map((p) => p.name).join('')
const left = (game: ClockGame) => playing(game).map((p) => p.name).join('')
const places = (game: ClockGame) => clockSeats(game).map((s) => s.place)
const sumNet = (game: ClockGame) => clockResults(game).reduce((sum, r) => sum + r.net, 0)

function clockOf(game: ClockGame): EveningClock {
  const r = startClock([{ kind: 'level', sb: 5, bb: 10, ante: 0, minutes: 20 }], T0)
  if (!r.ok) throw new Error(r.error)
  return { ...r.clock, game }
}

let ids = 0
const record = (clock: EveningClock) =>
  gameFromClock(clock, { name: 'Турнир', date: '2026-12-23', now: '2026-12-23T23:00:00.000Z' }, () => `id${++ids}`)

describe('Места', () => {
  it('вылетел позже — место выше; играющие — без места', () => {
    const game = play(gameWith('АБВГ'), '-Б -Г')
    expect(places(game)).toEqual([null, 4, null, 3])
    expect(left(game)).toBe('АВ')
    expect(order(game)).toBe('АВГБ')
    expect(winner(game)).toBeNull()
    expect(winner(play(game, '-А'))?.name).toBe('В')
  })

  it('«Вернуть» — места остальных пересчитаны, денег не прибавилось', () => {
    const game = play(gameWith('АБВГ'), '-Б -Г')
    const back = play(game, '^Б')
    expect(places(back)).toEqual([null, null, null, 4])
    expect(pool(back)).toBe(pool(game))
    expect(order(play(back, '-Б -В'))).toBe('АВБГ')
  })

  it('ребай возвращает, второй вылет — по новому месту в очереди', () => {
    const game = play(gameWith('АБВ'), '-А +А -Б -А')
    expect(order(game)).toBe('ВАБ')
    expect(pool(game)).toBe(400)
    // «Вернуть» отменяет только последний вылет: ребай — на месте
    const back = play(game, '^А')
    expect(left(back)).toBe('АВ')
    expect(pool(back)).toBe(400)
  })

  it('ребай сняли — снова вне игры, с места первого вылета', () => {
    expect(places(undo(play(gameWith('АБВГ'), '-А -Б +А'), '+А'))).toEqual([4, 3, null, null])
    expect(places(undo(play(gameWith('АБВГ'), '-А +А -Б -А'), '+А'))).toEqual([4, 3, null, null])
  })

  it('сняли ребай победителя — выигрывает тот, кто вылетел после него', () => {
    const game = undo(play(gameWith('АБ'), '-А +А -Б'), '+А')
    expect(winner(game)?.name).toBe('Б')
    expect(order(game)).toBe('БА')
    expect(averageStack(game)).toBe(2000)
  })

  it('последний не вылетает; вылетевший — второй раз тоже', () => {
    const game = play(gameWith('АБ'), '-А')
    expect(play(game, '-Б')).toBe(game)
    expect(play(game, '-А')).toBe(game)
    expect(play(game, '^Б')).toBe(game)
    expect(play(game, '+Б')).toBe(game)
  })

  it('опоздавший: ещё один бай-ин, места сдвигаются; снять — ушёл со всем, что за ним', () => {
    const game = play(gameWith('АБВ'), '-А !Г -Г +Г')
    expect(places(game)).toEqual([4, null, null, null])
    expect(pool(game)).toBe(500)
    const undone = undo(game, '!Г')
    expect(undone.players).toHaveLength(3)
    expect(undone.events.map((e) => e.playerId)).toEqual(['А'])
    expect(pool(undone)).toBe(300)
  })

  it('опоздавший с тем же именем или двадцать первый — не добавлен', () => {
    const game = gameWith('АБ')
    expect(play(game, '!А')).toBe(game)
    const known = gameWith('АБ', { players: [{ id: '1', name: 'Аня', regularId: 'r1' }, { id: '2', name: 'Б' }] })
    expect(joinLate(known, { id: '3', name: 'Анна', regularId: 'r1' }, T0, 'e')).toBe(known)
    const full = gameWith('АБВГДЕЖЗИКЛМНОПРСТУФ')
    expect(play(full, '!Ц')).toBe(full)
  })

  it('порядок оставшихся ставит ведущий; дальше своих мест не сдвинуть', () => {
    const game = play(gameWith('АБВГ'), '-Б')
    const moved = movePlace(game, 'Г', -1)
    expect(order(moved)).toBe('АГВБ')
    expect(order(movePlace(moved, 'Г', -1))).toBe('ГАВБ')
    expect(movePlace(game, 'А', -1)).toBe(game)
    expect(movePlace(game, 'Г', 1)).toBe(game)
    // Поставленный порядок переживает вылет одного из них
    expect(order(play(moved, '-А'))).toBe('ГВАБ')
  })
})

describe('Фишки и деньги', () => {
  it('средний стек — все выданные фишки на оставшихся', () => {
    const game = play(gameWith('АБВГ'), '-А -Б')
    expect(averageStack(game)).toBe(2000)
    expect(averageStack(play(game, '+А'))).toBe(1667)
    expect(averageStack(play(game, '*В'))).toBe(2250)
  })

  it('аддон — играющему и один раз; снять — можно взять снова', () => {
    const game = play(gameWith('АБВ'), '*А -Б')
    expect(pool(game)).toBe(350)
    expect(play(game, '*А')).toBe(game)
    expect(play(game, '*Б')).toBe(game)
    expect(pool(undo(game, '*А'))).toBe(300)
    expect(play(gameWith('АБ', { addon: null }), '*А').events).toHaveLength(0)
  })

  it('фонд не делится на проценты — остаток первому', () => {
    const game = gameWith('АБВГД', { buyIn: 33, prizes: [50, 30, 20] })
    expect(pool(game)).toBe(165)
    expect(payoutTexts(game)).toEqual(['83', '49', '33', '0', '0'])
    expect(payoutsError(game)).toBeNull()
  })

  it('мест больше, чем призов, — остальным ноль; призы по числу игроков', () => {
    expect(payoutTexts(gameWith('АБВГД')).map(Number)).toEqual([325, 175, 0, 0, 0])
    expect(payoutTexts(gameWith('АБВГДЕЖЗ')).map(Number)).toEqual([400, 240, 160, 0, 0, 0, 0, 0])
  })

  it('призы руками: не сошлись с фондом — словами; новое событие — снова по процентам', () => {
    const game = play(gameWith('АБВ'), '-А')
    const plain = (g: ClockGame) => payoutsError(g)?.replace(/\s/g, ' ') ?? null
    const less = setPayout(game, 0, '200')
    expect(plain(less)).toBe('Не хватает 100 ₽: призы — 200 из 300 ₽')
    expect(plain(setPayout(less, 1, '1 000'))).toBe('Лишние 900 ₽: призы — 1 200 из 300 ₽')
    expect(plain(setPayout(less, 1, '100'))).toBeNull()
    expect(plain(setPayout(less, 1, 'сто'))).toMatch(/целое/)
    expect(plain(setPayout(setPayout(less, 1, '100'), 2, ''))).toBeNull()
    expect(payoutTexts(resetPayouts(less))).toEqual(['300', '0', '0'])
    expect(payoutTexts(play(less, '+А'))).toEqual(['400', '0', '0'])
  })

  it('«Поделить поровну» — оставшимся, приз вылетевшего цел; рубль, что не делится, — сверху', () => {
    const game = play(gameWith('АБВГД', { prizes: [50, 30, 20] }), '-Д -Г -В')
    expect(payoutTexts(splitPayouts(game))).toEqual(['200', '200', '100', '0', '0'])
    const three = splitPayouts(play(gameWith('АБВГД'), '-Д -Г'))
    expect(payoutTexts(three)).toEqual(['167', '167', '166', '0', '0'])
    expect(payoutsError(three)).toBeNull()
  })

  it('сумма итогов — ноль: ребаи, аддоны, опоздавший, правка призов', () => {
    const game = play(gameWith('АБВГ'), '-А +А *Б !Д -Д +Д -Д -В -А')
    expect(pool(game)).toBe(100 * 7 + 50)
    expect(sumNet(game)).toBe(0)
    expect(sumNet(splitPayouts(game))).toBe(0)
    const byHand = setPayout(setPayout(game, 0, '500'), 1, '250')
    expect(payoutsError(byHand)).toBeNull()
    expect(sumNet(byHand)).toBe(0)
  })
})

describe('Вечер в «Игры»', () => {
  const finished = () => play(gameWith('АБВГ'), '-А +А *Б !Д -Д -В -А -Г')

  it('обычная игра: деньги, время записей и переводы', () => {
    const clock = endClock(clockOf(finished()), T0 + 200 * MIN)
    const game = record(clock)!
    expect(game).toMatchObject({ id: 'G', name: 'Турнир', date: '2026-12-23', rate: 1, closed: true })
    expect(game.players.map((p) => p.name)).toEqual(['А', 'Б', 'В', 'Г', 'Д'])
    const of = (playerId: string) => game.entries.filter((e) => e.playerId === playerId).map((e) => `${e.kind} ${e.chips}`)
    expect(of('А')).toEqual(['buyin 100', 'rebuy 100'])
    expect(of('Б')).toEqual(['buyin 100', 'rebuy 50', 'cashout 423'])
    expect(of('Г')).toEqual(['buyin 100', 'cashout 227'])
    expect(of('Д')).toEqual(['buyin 100'])
    const at = (playerId: string, kind: string) => game.entries.find((e) => e.playerId === playerId && e.kind === kind)!.at
    expect(at('А', 'buyin')).toBe(new Date(T0).toISOString())
    expect(at('Д', 'buyin')).toBe(new Date(T0 + 4 * MIN).toISOString())
    expect(at('Б', 'cashout')).toBe(new Date(T0 + 200 * MIN).toISOString())
    const totals = playerTotals(game.players, game.entries, game.rate)
    expect(totals.reduce((sum, t) => sum + t.kopecks, 0)).toBe(0)
    expect(transfers(totals, game.rate).reduce((sum, t) => sum + t.kopecks, 0)).toBe((273 + 127) * 100)
  })

  it('запись повторно — та же игра', () => {
    const clock = clockOf(finished())
    const first = record(clock)!
    const second = record(parseEveningClock(JSON.stringify(clock))!)!
    expect(second.id).toBe(first.id)
    const bare = (g: typeof first) => g.entries.map(({ id: _, ...e }) => e)
    expect(bare(second)).toEqual(bare(first))
  })

  // Место каждого в записанной игре — то же, что на экране итогов (Р-168)
  const placesOf = (clock: EveningClock) => Object.fromEntries(record(clock)!.players.map((p) => [p.name, p.place]))
  const onScreen = (game: ClockGame) => Object.fromEntries(clockResults(game).map((r) => [r.player.name, r.place]))

  it('места — как на экране итогов: ребай, «Вернуть», снятый ребай, опоздавший, порядок ведущего, поровну, призы руками', () => {
    expect(placesOf(clockOf(finished()))).toEqual({ А: 3, Б: 1, В: 4, Г: 2, Д: 5 })
    const base = () => gameWith('АБВГ')
    const games = [
      finished(),
      play(base(), '-А +А -Б -А -В'),
      play(base(), '-А -Б ^А -В -А'),
      undo(play(base(), '-А +А -Б -А -В'), '+А'),
      movePlace(play(base(), '-Б'), 'Г', -1),
      splitPayouts(movePlace(play(base(), '-Б'), 'Г', -1)),
      setPayout(setPayout(play(base(), '-Б -В -Г'), 0, '0'), 3, '400'),
    ]
    for (const game of games) {
      expect(placesOf(clockOf(game))).toEqual(onScreen(game))
      expect(Object.values(placesOf(clockOf(game))).sort()).toEqual(game.players.map((_, i) => i + 1))
    }
  })

  it('повторная запись после правки вылета — места свежие, людей не прибавилось; в самих часах мест нет', () => {
    const clock = clockOf(play(gameWith('АБВ'), '-А -Б'))
    const before = structuredClone(clock)
    expect(placesOf(clock)).toEqual({ А: 3, Б: 2, В: 1 })
    expect(clock).toEqual(before)
    const fixed = clockOf(play(clock.game!, '^А -А'))
    expect(record(fixed)!.id).toBe(record(clock)!.id)
    expect(placesOf(fixed)).toEqual(onScreen(fixed.game!))
    expect(placesOf(fixed)).not.toEqual(placesOf(clock))
  })

  it('записывать нечего или призы не сошлись — игры нет', () => {
    expect(record(clockOf(gameWith('АБ', { buyIn: 0 })))).toBeNull()
    expect(record(clockOf(setPayout(gameWith('АБ'), 0, '5')))).toBeNull()
    expect(record({ ...clockOf(gameWith()), game: undefined })).toBeNull()
  })

  it('бай-ин 0, но был аддон — вечер с деньгами', () => {
    const game = record(clockOf(play(gameWith('АБ', { buyIn: 0 }), '*А -Б')))!
    expect(game.entries.map((e) => `${e.playerId} ${e.kind} ${e.chips}`)).toEqual(['А rebuy 50', 'А cashout 50'])
    expect(game.players).toHaveLength(2)
    expect(game.closed).toBe(true)
  })
})

describe('Форма «Игроки и деньги»', () => {
  const REGULARS: Regular[] = [
    { id: 'r1', name: 'Аня' },
    { id: 'r2', name: 'Боря' },
    { id: 'r3', name: 'Вера' },
  ]
  const form = (part: Partial<ClockGameForm> = {}): ClockGameForm => ({ ...newGameForm(REGULARS), ...part })
  let n = 0
  const make = (f: ClockGameForm) => gameOf(f, 1000, REGULARS, () => `p${++n}`)

  it('отмеченные и гости; имя постоянного — он и есть', () => {
    const r = make(form({ picked: REGULARS.slice(0, 1), guests: ['Гоша', 'Вера'], buyIn: '100', rebuy: true, rebuyLevels: '2' }))
    if (!r.ok) throw new Error(r.error)
    expect(r.game.players.map((p) => [p.name, p.regularId])).toEqual([
      ['Аня', 'r1'],
      ['Гоша', undefined],
      ['Вера', 'r3'],
    ])
    expect(r.game).toMatchObject({ buyIn: 100, stack: 1000, rebuyLevels: 2, addon: null, prizes: null, events: [] })
  })

  it('имя отмеченного — нынешнее, удалённый из постоянных — как был', () => {
    const r = make(form({ picked: [{ id: 'r1', name: 'Анна' }, { id: 'нет', name: 'Дима' }] }))
    expect(r.ok && r.game.players.map((p) => p.name)).toEqual(['Аня', 'Дима'])
  })

  it.each<[Partial<ClockGameForm>, RegExp]>([
    [{ picked: [], guests: ['Аня'] }, /от 2 до 20 человек, сейчас 1/],
    [{ guests: Array.from({ length: 18 }, (_, i) => `Гость ${i}`) }, /сейчас 21/],
    [{ buyIn: '' }, /Бай-ин/],
    [{ buyIn: '10,5' }, /Бай-ин/],
    [{ rebuy: true, rebuyLevels: '0' }, /Ребай/],
    [{ addon: true, addonPrice: '0', addonChips: '100' }, /Аддон/],
    [{ prizesOwn: true, prizes: ['50', '40'] }, /в сумме — 100/],
    [{ prizesOwn: true, prizes: ['40', '30', '20', '10'] }, /Призовых мест 4, а играют 3/],
  ])('%o — не годится', (part, error) => {
    expect(gameFormError(form(part))).toMatch(error)
    expect(make(form(part))).toMatchObject({ ok: false })
  })

  it('без денег — бай-ин 0, призы не спрашиваются', () => {
    const r = make(form({ buyIn: '0', prizesOwn: true, prizes: ['1'] }))
    expect(r).toMatchObject({ ok: true, game: { buyIn: 0, prizes: null } })
  })

  it('«Аддон» берёт бай-ин и стек, набранное остаётся', () => {
    const on = withClockAddon(form({ buyIn: '100' }), true, '5000')
    expect(on).toMatchObject({ addon: true, addonPrice: '100', addonChips: '5000' })
    expect(withClockAddon(withClockAddon({ ...on, addonPrice: '70' }, false, ''), true, '1')).toMatchObject({ addonPrice: '70' })
  })

  it('записали и прочли — то же; битая — null', () => {
    const f = form({ guests: ['Гоша'] })
    expect(parseGameForm(JSON.parse(JSON.stringify(f)))).toEqual(f)
    for (const bad of [null, 1, {}, { ...f, picked: [1] }, { ...f, guests: null }, { ...f, on: 1 }]) expect(parseGameForm(bad)).toBeNull()
  })
})

describe('Ошиблись до «Начать» (#439)', () => {
  const fix = (game: ClockGame, part: Partial<ClockMoneyForm>, stack = game.stack) => fixMoney(game, { ...moneyForm(game), ...part }, stack)
  function fixed(game: ClockGame, part: Partial<ClockMoneyForm>, stack = game.stack): ClockGame {
    const r = fix(game, part, stack)
    if (!r.ok) throw new Error(r.error)
    return r.game
  }

  it('бай-ин, стек и аддон другие — фонд, средний стек и призы пересчитаны, события те же', () => {
    const game = play(gameWith('АБВГ'), '-А +А *Б -В')
    const next = fixed(game, { buyIn: '200', addonPrice: '70', addonChips: '600' }, 2000)
    expect(pool(next)).toBe(5 * 200 + 70)
    expect(averageStack(next)).toBe(Math.round((5 * 2000 + 600) / 3))
    expect(payoutTexts(next)).toEqual(['1070', '0', '0', '0'])
    expect(clockSeats(next).map((s) => s.paid)).toEqual([400, 270, 200, 200])
    expect(next.events).toEqual(game.events)
    expect(next.players).toEqual(game.players)
    expect(sumNet(next)).toBe(0)
  })

  it('уровень и время часов — прежние, срок ребая — новый; вечер пишется на исправленные деньги', () => {
    const steps = [1, 2, 3].map((n) => ({ kind: 'level' as const, sb: 5 * n, bb: 10 * n, ante: 0, minutes: 20 }))
    const clock = { ...clockOf(play(gameWith('АБ'), '-А')), steps }
    const now = T0 + 25 * MIN
    const next = { ...clock, game: fixed(clock.game!, { buyIn: '500', rebuyLevels: '1' }) }
    expect(clockView(next, now)).toEqual(clockView(clock, now))
    expect(rebuyLeft(clock, clock.game!.rebuyLevels, now)).toBe(15 * MIN)
    expect(rebuyLeft(next, next.game.rebuyLevels, now)).toBe(false)
    const game = record(parseEveningClock(JSON.stringify(next))!)!
    expect(game.entries.map((e) => `${e.playerId} ${e.kind} ${e.chips}`)).toEqual(['А buyin 500', 'Б buyin 500', 'Б cashout 1000'])
    expect(game).toMatchObject({ id: 'G', closed: true })
  })

  it('проценты призов — свои и обратно по числу игроков', () => {
    const own = fixed(gameWith('АБВ'), { prizesOwn: true, prizes: ['60', '40'] })
    expect(payoutTexts(own)).toEqual(['180', '120', '0'])
    expect(moneyForm(own)).toMatchObject({ prizesOwn: true, prizes: ['60', '40'] })
    expect(payoutTexts(fixed(own, { prizesOwn: false }))).toEqual(['300', '0', '0'])
  })

  it('ничего не тронули — всё как было, и у часов без ребая и аддона', () => {
    for (const game of [play(gameWith('АБВ'), '-А +А *Б'), gameWith('АБ', { rebuyLevels: 0, addon: null, prizes: [70, 30], buyIn: 50 })]) {
      expect(fixed(game, {})).toEqual(game)
    }
  })

  it.each<[Partial<ClockMoneyForm>, number, RegExp]>([
    [{ buyIn: '' }, 1000, /Бай-ин/],
    [{ buyIn: '10,5' }, 1000, /Бай-ин/],
    [{}, 0, /Стартовый стек/],
    [{}, NaN, /Стартовый стек/],
    [{ rebuyLevels: '0' }, 1000, /Ребай/],
    [{ addonPrice: '0' }, 1000, /Аддон/],
    [{ prizesOwn: true, prizes: ['50', '40'] }, 1000, /в сумме — 100/],
    [{ prizesOwn: true, prizes: ['40', '30', '20', '10'] }, 1000, /Призовых мест 4, а играют 3/],
  ])('%o, стек %d — не сохраняется, ошибка названа', (part, stack, error) => {
    const r = fix(gameWith('АБВ'), part, stack)
    expect(r.ok ? 'сохранено' : r.error).toMatch(error)
  })

  it('взятый ребай и аддон не выключить: сказано, кто брал; сняли — можно', () => {
    const game = play(gameWith('АБВ'), '-Б +Б -А +А *В')
    const error = (g: ClockGame, part: Partial<ClockMoneyForm>) => {
      const r = fix(g, part)
      return r.ok ? null : r.error
    }
    expect(error(game, { rebuy: false })).toBe('Ребай уже брали: А, Б. Сначала снимите его в «Игроках»')
    expect(error(game, { addon: false })).toBe('Аддон уже брали: В. Сначала снимите его в «Игроках»')
    expect(error(undo(game, '*В'), { addon: false })).toBeNull()
    expect(error(undo(undo(game, '+А'), '+Б'), { rebuy: false })).toBeNull()
    expect(fixed(gameWith('АБ'), { rebuy: false, addon: false })).toMatchObject({ rebuyLevels: 0, addon: null })
  })

  it('лишнего убрать: пока за ним ничего не записано и играть остаются двое', () => {
    const names = (g: ClockGame) => extraPlayers(g).map((p) => p.name).join('')
    const game = play(gameWith('АБВГ'), '*А !Д')
    expect(names(game)).toBe('БВГ') // у «А» аддон, опоздавший «Д» снимается своей отметкой
    const less = removeExtra(game, 'Б')
    expect(less.players.map((p) => p.name).join('')).toBe('АВГД')
    expect(pool(less)).toBe(450)
    expect(averageStack(less)).toBe(1125)
    expect(removeExtra(game, 'А')).toBe(game)
    expect(removeExtra(game, 'Д')).toBe(game)
    // Вылет отменили — за игроком снова ничего нет
    expect(names(play(gameWith('АБВ'), '-А ^А'))).toBe('АБВ')
    // Останется один — нельзя
    const two = play(gameWith('АБВ'), '-А')
    expect(names(two)).toBe('')
    expect(removeExtra(two, 'Б')).toBe(two)
  })

  it('убрали лишнего — призы руками сброшены, а свои проценты сходятся с фондом и на меньше мест', () => {
    const game = setPayout(gameWith('АБВ', { prizes: [50, 30, 20] }), 0, '1')
    const less = removeExtra(game, 'В')
    expect(payoutTexts(less)).toEqual(['140', '60'])
    expect(payoutsError(less)).toBeNull()
    expect(parseClockGame(JSON.parse(JSON.stringify(less)))).toEqual(less)
  })

  it('призы руками: до сброса сказано, что их сбросит, после — «Призы снова по процентам»', () => {
    const game = play(gameWith('АБВ'), '-А')
    const byHand = setPayout(game, 0, '200')
    expect(payoutsNote(game, null)).toBeNull()
    expect(payoutsNote(byHand, null)).toMatch(/Вылет, ребай, аддон .* вернёт их к процентам/)
    for (const next of [play(byHand, '+А'), play(byHand, '-Б'), play(byHand, '*Б'), fixed(byHand, { buyIn: '300' })]) {
      const reset = payoutsReset(byHand, next, null)
      expect(payoutsNote(next, reset)).toBe('Призы снова по процентам')
      // Строка держится и после следующей перемены, а поправили снова — опять предупреждение
      const later = play(next, '^А')
      expect(payoutsNote(later, payoutsReset(next, later, reset))).toBe('Призы снова по процентам')
      const again = setPayout(next, 0, '5')
      expect(payoutsReset(next, again, reset)).toBeNull()
      // Другие часы её не показывают
      expect(payoutsNote({ ...next, id: 'другая' }, reset)).toBeNull()
    }
    expect(payoutsReset(game, play(game, '+А'), null)).toBeNull()
  })

  it('правка условий, не меняющая ни фонда, ни процентов, призов руками не сбрасывает', () => {
    const byHand = setPayout(gameWith('АБВ'), 0, '200')
    expect(fixed(byHand, { rebuyLevels: '5' }, 3000).payouts).toEqual(byHand.payouts)
    expect(fixed(byHand, { prizesOwn: true, prizes: ['60', '40'] }).payouts).toBeUndefined()
  })
})

describe('Память устройства', () => {
  it('записали и прочли — тот же блок, с порядком и призами', () => {
    const game = setPayout(movePlace(play(gameWith('АБВГ'), '-А +А *Б -В'), 'Г', -1), 0, '1')
    expect(parseClockGame(JSON.parse(JSON.stringify(game)))).toEqual(game)
    const clock = { ...clockOf(game), stack: 1000 }
    expect(parseEveningClock(JSON.stringify(clock))).toEqual(clock)
  })

  it('часы без игроков читаются как раньше; битый блок — часов нет', () => {
    const { game: _, ...bare } = clockOf(gameWith())
    expect(parseEveningClock(JSON.stringify(bare))).toEqual(bare)
    const good = gameWith()
    for (const bad of [
      { players: [] },
      { players: [{ id: 'А' }, { id: 'Б' }] },
      { buyIn: -1 },
      { rebuyLevels: 0.5 },
      { addon: { price: 1 } },
      { prizes: [50] },
      { events: [{ id: '1', playerId: 'нет', kind: 'out', at: T0 }] },
      { events: [{ id: '1', playerId: 'А', kind: 'что', at: T0 }] },
    ]) {
      expect(parseEveningClock(JSON.stringify(clockOf({ ...good, ...bad } as ClockGame)))).toBeNull()
    }
  })
})
