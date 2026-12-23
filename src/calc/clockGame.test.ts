import { describe, expect, it } from 'vitest'
import type { Regular } from '../model'
import {
  averageStack,
  bust,
  cancelEvent,
  clockResults,
  clockSeats,
  gameFromClock,
  joinLate,
  movePlace,
  parseClockGame,
  payoutsError,
  payoutTexts,
  playing,
  pool,
  rebuy,
  resetPayouts,
  setPayout,
  splitPayouts,
  standings,
  takeAddon,
  unbust,
  winner,
  type ClockGame,
} from './clockGame'
import { gameFormError, gameOf, newGameForm, parseGameForm, withClockAddon, type ClockGameForm } from './clockGameForm'
import { endClock, parseEveningClock, startClock, type EveningClock } from './eveningClock'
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
