// Бомб-пот (#338, Р-126): каждый ставит N BB в банк, блайндов и торгов до флопа нет, ход — с флопа от первого после
// кнопки; своё число бордов; по слову ведущего и само каждые N раздач; кнопка в нём не двигается
import { describe, expect, it } from 'vitest'
import { deckFor, GAMES, HOLDEM_GAME, OMAHA_GAME } from './game'
import { act as actOn, startHand, type Hand } from './hand'
import type { OwnGame } from './ownGame'
import { PROTOCOL_VERSION, type BetAction, type ClientBody } from './protocol'
import { BOMB_OFF, createTable, handle, showdownOrder, type BombPot, type Settings, type TableState } from './table'
import { DEFAULT_TOURNAMENT } from './tournament'
import { call, check, fold, MODES, newTable, play, raise, start, type Step } from './testing'

const BOMB: BombPot = { bb: 2, every: 0, boards: 1 }
const phones = (bombPot: BombPot = BOMB, extra: Partial<Settings> = {}): Partial<Settings> => ({ cards: 'phones', bombPot, ...extra })
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)
const HOLDEM = deckFor(HOLDEM_GAME)
const go = (deck = HOLDEM): Step => start('p0', deck)
const bombNext = (from: string, on = true): Step => ({ from, msg: { type: 'bombNext', on } })
const send = (s: TableState, from: string, body: ClientBody) => handle(s, from, { ...body, v: PROTOCOL_VERSION }, 0, HOLDEM)
const toAct = (s: TableState) => (s.hand && s.hand.toAct >= 0 ? s.hand.seats[s.hand.toAct].id : null)
const buttonId = (s: TableState) => s.hand!.seats[s.hand!.button].id
// Чей BB в обычной раздаче: хедз-ап — не кнопка, иначе второй после неё
const bbOf = (s: TableState) => s.hand!.seats[(s.hand!.button + (s.hand!.seats.length === 2 ? 1 : 2)) % s.hand!.seats.length].id
const player = (s: TableState, id: string) => s.players.find((p) => p.id === id)!

// Раздача до конца: ходящие по очереди сбрасывают — банк последнему (карты на телефонах — стол раздаёт сам)
function foldOut(s: TableState, rt: boolean): TableState {
  let t = s
  while (t.hand && t.hand.toAct !== -1) t = play(t, [fold(t.hand.seats[t.hand.toAct].id)], rt)
  return t
}

describe.each(MODES)('бомб-пот — %s', (_, rt) => {
  it('взнос с каждого в банк, без блайндов, анте и страддла; сразу флоп, ход — первому после кнопки', () => {
    const s = play(newTable(ids(4), phones(BOMB, { ante: 5, straddle: true })), [bombNext('p0'), go()], rt)
    const hand = s.hand!
    expect(hand.bomb).toBe(20)
    expect(hand.ante).toBeUndefined()
    expect(hand.straddle).toBeUndefined()
    expect(hand.stage).toBe('flop')
    expect(hand.cards?.board).toHaveLength(3)
    expect(hand.seats.map((x) => [x.committed, x.bet, x.chips])).toEqual(Array(4).fill([20, 0, 980]))
    expect(hand.log).toEqual(ids(4).map((id) => ({ street: 'preflop', playerId: id, type: 'ante', bet: 20, allIn: false })))
    expect(hand.currentBet).toBe(0)
    expect(toAct(s)).toBe('p1')
    // Мера ставок — BB стола: минимальная ставка 10
    expect(send(s, 'p1', { type: 'act', action: { type: 'raise', to: 9 } })).toEqual({ ok: false, error: 'Минимум — до 10' })
    // Чек по кругу — тёрн
    expect(play(s, ['p1', 'p2', 'p3', 'p0'].map(check), rt).hand?.stage).toBe('turn')
  })

  it('меньше взноса — олл-ин на всё; торгуются остальные, короткий борется за основной банк', () => {
    const s = play(newTable(ids(3), phones(), { p2: 15 }), [bombNext('p0'), go()], rt)
    expect(s.hand!.seats[2]).toMatchObject({ committed: 15, chips: 0, allIn: true })
    expect(s.hand!.log[2]).toEqual({ street: 'preflop', playerId: 'p2', type: 'ante', bet: 15, allIn: true })
    expect(toAct(s)).toBe('p1')
    const end = play(s, [raise('p1', 50), fold('p0')], rt)
    // Торги закрыты: p1 берёт побочный (5 + 5), основной — по картам: стеки сходятся
    expect(end.hand).toBeNull()
    expect(end.players.reduce((sum, p) => sum + p.chips, 0)).toBe(2015)
    expect(end.lastHand?.record?.bomb).toBe(20)
  })

  it('все, кроме одного, в олл-ине взносом — торгов нет: досдаётся и вскрывается, непокрытое — назад', () => {
    const s = play(newTable(['p0', 'p1'], phones(), { p1: 12 }), [bombNext('p0'), go()], rt)
    expect(s.hand).toBeNull()
    const last = s.lastHand!
    expect(last.record?.board).toHaveLength(5)
    expect(last.pots).toEqual([{ amount: 24, winners: expect.any(Array) }])
    expect(s.players.reduce((sum, p) => sum + p.chips, 0)).toBe(1012)
    // Все в олл-ине — тоже сразу
    const all = play(newTable(ids(3), phones(), { p0: 20, p1: 20, p2: 20 }), [bombNext('p0'), go()], rt)
    expect(all.hand).toBeNull()
    expect(all.lastHand?.pots.reduce((sum, p) => sum + p.amount, 0)).toBe(60)
  })

  it('хедз-ап: на флопе первым ходит не кнопка', () => {
    const s = play(newTable(['p0', 'p1'], phones()), [bombNext('p0'), go()], rt)
    expect(buttonId(s)).toBe('p0')
    expect(toAct(s)).toBe('p1')
    expect(s.hand!.seats.map((x) => x.committed)).toEqual([20, 20])
  })

  it('своя игра: первый круг торгов пропускается, карта стола с руками сдаётся', () => {
    const own: OwnGame = { id: 'own-k', name: 'Куршевель', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [2, 1, 1], limit: 'nolimit', preBoard: 1 }
    const s = play(newTable(ids(3), phones(BOMB, { games: [own], game: own.id })), [bombNext('p0'), go()], rt)
    expect(s.hand?.stage).toBe('flop')
    expect(s.hand?.cards?.board).toHaveLength(3)
    expect(Object.values(s.hand?.cards?.hole ?? {}).map((h) => h.length)).toEqual([2, 2, 2])
    expect(toAct(s)).toBe('p1')
  })

  it('пот-лимит на флопе: банк — взносы', () => {
    const s = play(newTable(ids(3), phones(BOMB, { game: 'omaha' })), [bombNext('p0'), go(deckFor(OMAHA_GAME))], rt)
    expect(s.hand?.limit).toBe('pot')
    expect(send(s, 'p1', { type: 'act', action: { type: 'raise', to: 61 } })).toEqual({ ok: false, error: 'Не больше банка: 60' })
    expect(play(s, [raise('p1', 60)], rt).hand?.currentBet).toBe(60)
  })

  it('фикс-лимит: флоп — второй круг из четырёх, малая ставка (BB)', () => {
    const s = play(newTable(ids(3), phones(BOMB, { limit: 'fixed' })), [bombNext('p0'), go()], rt)
    expect(s.hand?.raises).toBe(0)
    expect(send(s, 'p1', { type: 'act', action: { type: 'raise', to: 20 } })).toEqual({ ok: false, error: 'В фикс-лимите — ровно 10' })
    const bet = play(s, [raise('p1', 10), call('p2'), call('p0')], rt)
    expect(bet.hand?.stage).toBe('turn')
    // Тёрн — большая ставка
    expect(send(bet, 'p1', { type: 'act', action: { type: 'raise', to: 10 } })).toEqual({ ok: false, error: 'В фикс-лимите — ровно 20' })
  })

  it.each([1, 2, 5])('%i борд(ов): своё число вместо числа бордов игры', (boards) => {
    const s = play(newTable(['p0', 'p1', 'p2'], phones({ ...BOMB, boards })), [bombNext('p0'), go()], rt)
    const cards = s.hand!.cards!
    expect(cards.boardCount).toBe(boards > 1 ? boards : undefined)
    if (boards > 1) expect(cards.boards?.map((b) => b.length)).toEqual(Array(boards).fill(3))
    else expect(cards.boards).toBeUndefined()
    // Бордов больше одного — «Прогнать несколько раз» нет; в записи — борды
    const end = play(s, [raise('p1', 980), call('p2'), call('p0')], rt)
    expect(end.runVote ?? null).toBeNull()
    expect(end.lastHand?.record?.boards).toBe(boards > 1 ? boards : undefined)
    expect(end.lastHand?.record?.runs?.length ?? 1).toBe(boards)
  })

  it('борды игры (своя на 3 борда) бомб-пот заменяет своим числом', () => {
    const own: OwnGame = { id: 'own-3', name: 'Три борда', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', boards: 3 }
    const s = play(newTable(ids(3), phones(BOMB, { games: [own], game: own.id })), [bombNext('p0'), go()], rt)
    expect(s.hand?.cards?.boardCount).toBeUndefined()
    const normal = play(foldOut(s, rt), [go()], rt)
    expect(normal.hand?.cards?.boardCount).toBe(3)
  })

  it('слово ведущего: на следующую раздачу и во время раздачи; снять; отметка снимается с началом раздачи', () => {
    let s = play(newTable(ids(3), phones()), [bombNext('p0')], rt)
    expect(s.bombNext).toBe(true)
    s = play(s, [go()], rt)
    expect(s.hand?.bomb).toBe(20)
    expect(s.bombNext).toBeUndefined()
    // Во время раздачи — на следующую
    s = play(s, [bombNext('p0')], rt)
    expect(s.bombNext).toBe(true)
    s = play(foldOut(s, rt), [go()], rt)
    expect(s.hand?.bomb).toBe(20)
    // Сказал и снял — обычная
    s = play(foldOut(s, rt), [bombNext('p0'), bombNext('p0', false), go()], rt)
    expect(s.hand?.bomb).toBeUndefined()
    expect(s.hand?.stage).toBe('preflop')
    expect(s.bombNext).toBeUndefined()
  })

  it('слово — только ведущий и только при настройке', () => {
    const s = newTable(ids(3), phones())
    expect(send(s, 'p1', { type: 'bombNext', on: true })).toEqual({ ok: false, error: 'Это может только ведущий' })
    expect(send(newTable(ids(3), { cards: 'phones' }), 'p0', { type: 'bombNext', on: true })).toEqual({ ok: false, error: BOMB_OFF })
  })

  it('само каждые N: раздача, номер которой делится на N; совпало со словом — один бомб-пот', () => {
    let s = newTable(ids(3), phones({ ...BOMB, every: 3 }))
    const bombs: boolean[] = []
    for (let k = 1; k <= 6; k++) {
      s = play(s, [go()], rt)
      bombs.push(s.hand?.bomb === 20)
      s = foldOut(s, rt)
    }
    expect(bombs).toEqual([false, false, true, false, false, true])
    // Слово перед 9-й (тоже каждые 3) — бомб-пот один, следующая — обычная
    s = foldOut(play(s, [go()], rt), rt)
    s = foldOut(play(s, [go()], rt), rt)
    s = play(s, [bombNext('p0'), go()], rt)
    expect(s.hand?.number).toBe(9)
    expect(s.hand?.bomb).toBe(20)
    expect(s.bombNext).toBeUndefined()
    expect(play(foldOut(s, rt), [go()], rt).hand?.bomb).toBeUndefined()
  })

  it('кнопка в бомб-поте не двигается: обычные раздачи вокруг идут, будто его не было', () => {
    // Каждые 2 вчетвером: 1 — обычная, 2 — бомб-пот, 3 — обычная, …
    let s = newTable(ids(4), phones({ ...BOMB, every: 2 }))
    let plain = newTable(ids(4), { cards: 'phones' })
    const withBomb: string[][] = []
    const without: string[][] = []
    for (let k = 1; k <= 7; k++) {
      s = play(s, [go()], rt)
      if (!s.hand?.bomb) withBomb.push([buttonId(s), bbOf(s)])
      else expect(buttonId(s)).toBe(withBomb.at(-1)?.[0])
      s = foldOut(s, rt)
    }
    for (let k = 1; k <= 4; k++) {
      plain = play(plain, [go()], rt)
      without.push([buttonId(plain), bbOf(plain)])
      plain = foldOut(plain, rt)
    }
    expect(withBomb).toEqual(without)
    expect(withBomb.map(([b]) => b)).toEqual(['p0', 'p1', 'p2', 'p3'])
  })

  it('первая раздача — бомб-пот: кнопка та, что вышла бы, следующая обычная — с неё же', () => {
    let s = play(newTable(ids(3), phones()), [bombNext('p0'), go()], rt)
    expect(buttonId(s)).toBe('p0')
    s = play(foldOut(s, rt), [go()], rt)
    expect(buttonId(s)).toBe('p0')
    expect(bbOf(s)).toBe('p2')
  })

  it('«Поставить BB и играть» — долг остаётся на следующую обычную; «Отойду перед своим BB» в бомб-поте не срабатывает', () => {
    // c (место 2) пропустил раздачу 1 (кнопка h), вернулся с «Поставить BB»; раздача 2 — бомб-пот на кнопке h: он
    // платит взнос, BB вслепую — нет; раздача 3 — кнопка у c, BB вслепую — в ней
    let s = play(newTable(['h', 'c', 'a', 'b'], phones()), [{ from: 'c', msg: { type: 'sitOut', sittingOut: true } }, start('h', HOLDEM)], rt)
    s = foldOut(s, rt)
    s = play(s, [{ from: 'c', msg: { type: 'sitOut', sittingOut: false, back: 'post' } }, bombNext('h'), start('h', HOLDEM)], rt)
    expect(s.hand?.bomb).toBe(20)
    expect(buttonId(s)).toBe('h')
    expect(s.hand?.seats.map((x) => x.id)).toEqual(['h', 'c', 'a', 'b'])
    expect(s.hand?.log.map((e) => e.type)).toEqual(['ante', 'ante', 'ante', 'ante'])
    expect(player(s, 'c').postBB).toBe(true)
    s = play(foldOut(s, rt), [start('h', HOLDEM)], rt)
    expect(s.hand?.bomb).toBeUndefined()
    expect(buttonId(s)).toBe('c')
    expect(s.hand?.log).toEqual([{ street: 'preflop', playerId: 'c', type: 'post', bet: 10, allIn: false }])
    expect(player(s, 'c').postBB).toBeUndefined()

    // b отметил «Отойду перед своим BB»: в бомб-поте (BB был бы его) играет, встаёт перед обычной, где BB его
    let t = play(newTable(['h', 'a', 'b', 'c'], phones()), [{ from: 'b', msg: { type: 'sitOutBB', on: true } }, bombNext('h'), start('h', HOLDEM)], rt)
    expect(t.hand?.seats.map((x) => x.id)).toContain('b')
    expect(player(t, 'b').sitOutBB).toBe(true)
    t = play(foldOut(t, rt), [start('h', HOLDEM)], rt)
    expect(t.hand?.seats.map((x) => x.id)).toEqual(['h', 'a', 'c'])
    expect(player(t, 'b').sittingOut).toBe(true)
  })

  it('«Жду свой BB» в бомб-поте не срабатывает — ждёт обычной', () => {
    // c пропустил раздачу 1 и ждёт свой BB; раздача 2 — бомб-пот без него
    let s = play(newTable(['h', 'a', 'b', 'c'], phones()), [{ from: 'c', msg: { type: 'sitOut', sittingOut: true } }, start('h', HOLDEM)], rt)
    s = play(foldOut(s, rt), [{ from: 'c', msg: { type: 'sitOut', sittingOut: false, back: 'wait' } }, bombNext('h'), start('h', HOLDEM)], rt)
    expect(s.hand?.bomb).toBe(20)
    expect(s.hand?.seats.map((x) => x.id)).toEqual(['h', 'a', 'b'])
    expect(player(s, 'c')).toMatchObject({ sittingOut: true, waitBB: true })
  })
})

describe('бомб-пот: настройка стола', () => {
  const create = (settings: Partial<Settings>) => {
    const r = createTable('p0', 'P0', settings, 0)
    return r.ok ? null : r.error
  }

  it('только кэш и карты на телефонах', () => {
    expect(create(phones())).toBeNull()
    expect(create({ bombPot: BOMB })).toBe('Бомб-пот — только с картами на телефонах')
    expect(create(phones(BOMB, { format: 'tournament', tournament: DEFAULT_TOURNAMENT }))).toBe('Бомб-пот — только в кэше')
  })

  it('взнос 1–20 BB, каждые N — целое от 0, борды 1–5, без лишних полей', () => {
    expect(create(phones({ bb: 1, every: 0, boards: 1 }))).toBeNull()
    expect(create(phones({ bb: 20, every: 10, boards: 5 }))).toBeNull()
    expect(create(phones({ bb: 0, every: 0, boards: 2 }))).toBe('Бомб-пот: взнос — от 1 до 20 BB')
    expect(create(phones({ bb: 21, every: 0, boards: 2 }))).toBe('Бомб-пот: взнос — от 1 до 20 BB')
    expect(create(phones({ bb: 2, every: -1, boards: 2 }))).toBe('Бомб-пот: каждые N раздач — целое число, 0 — только по слову ведущего')
    expect(create(phones({ bb: 2, every: 1.5, boards: 2 }))).toBe('Бомб-пот: каждые N раздач — целое число, 0 — только по слову ведущего')
    expect(create(phones({ bb: 2, every: 0, boards: 0 }))).toBe('Бомб-пот: бордов — от 1 до 5')
    expect(create(phones({ bb: 2, every: 0, boards: 6 }))).toBe('Бомб-пот: бордов — от 1 до 5')
    expect(create(phones({ bb: 2, every: 0, boards: 2, x: 1 } as BombPot))).toBe('Бомб-пот — взнос, как часто и сколько бордов')
    expect(create(phones(true as unknown as BombPot))).toBe('Бомб-пот — взнос, как часто и сколько бордов')
  })

  it('бордов хватает карт на все места — в игре стола, а с «Миксом» — во всех играх', () => {
    expect(create(phones({ ...BOMB, boards: 5 }))).toBeNull()
    expect(create(phones({ ...BOMB, boards: 3 }, { game: 'omaha' }))).toBeNull()
    expect(create(phones({ ...BOMB, boards: 4 }, { game: 'omaha' }))).toBe('Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе')
    expect(create(phones({ ...BOMB, boards: 4 }, { mix: true }))).toBe('Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе')
    expect(create(phones({ ...BOMB, boards: 4 }, { game: 'omaha', maxSeats: 6 }))).toBeNull()
    // Своя игра в «Миксе»: 7 карт на руках вчетвером — не больше 4 бордов
    const seven: OwnGame = { id: 'own-7', name: 'Семь карт', hole: 7, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }
    expect(create(phones({ ...BOMB, boards: 5 }, { maxSeats: 4, games: [seven] }))).toBeNull()
    expect(create(phones({ ...BOMB, boards: 5 }, { maxSeats: 4, games: [seven], mix: true }))).toBe(
      'Бомб-пот: не больше 4 бордов — карт не хватит на 4 игроков в „Семь карт“',
    )
  })

  it('ведущий меняет между раздачами (tableSettings), null — выключить и снять слово', () => {
    let s = newTable(ids(3), { cards: 'phones' })
    s = play(s, [{ from: 'p0', msg: { type: 'tableSettings', bombPot: { bb: 3, every: 0, boards: 2 } } }], false)
    expect(s.settings.bombPot).toEqual({ bb: 3, every: 0, boards: 2 })
    s = play(s, [bombNext('p0'), { from: 'p0', msg: { type: 'tableSettings', bombPot: null } }], false)
    expect(s.settings.bombPot).toBeUndefined()
    expect(s.bombNext).toBeUndefined()
    expect(play(s, [go()], false).hand?.bomb).toBeUndefined()
    // Во время раздачи — нет; кривая настройка — отказ
    const during = play(newTable(ids(3), phones()), [go()], false)
    expect(send(during, 'p0', { type: 'tableSettings', bombPot: null })).toEqual({ ok: false, error: 'Настройки стола меняются между раздачами' })
    expect(send(s, 'p0', { type: 'tableSettings', bombPot: { bb: 30, every: 0, boards: 2 } })).toEqual({ ok: false, error: 'Бомб-пот: взнос — от 1 до 20 BB' })
    // Со следующей раздачи: 3 BB = 30
    const next = play(s, [{ from: 'p0', msg: { type: 'tableSettings', bombPot: { bb: 3, every: 1, boards: 1 } } }, go()], false)
    expect(next.hand?.bomb).toBe(30)
    // Турнир — отказ
    const t = newTable(ids(3), { cards: 'phones', format: 'tournament', tournament: DEFAULT_TOURNAMENT })
    expect(send(t, 'p0', { type: 'tableSettings', bombPot: BOMB })).toEqual({ ok: false, error: 'Бомб-пот — только в кэше' })
  })

  it('защита на старте: карт на заданные борды не хватает — бордов столько, сколько хватает', () => {
    // Проверку настройки обходим: 9 в омахе — карт на 3 борда
    const s = newTable(ids(9), phones(BOMB, { game: 'omaha' }))
    s.settings.bombPot = { bb: 2, every: 1, boards: 5 }
    const next = play(s, [go(deckFor(GAMES.omaha))], false)
    expect(next.hand?.cards?.boardCount).toBe(3)
  })
})

describe('бомб-пот: раздача и «Мак сам» (порядок вскрытия)', () => {
  const seats = (stacks: number[]) => stacks.map((chips, i) => ({ id: `p${i}`, chips }))
  const bomb = (stacks: number[]) => startHand(1, seats(stacks), 0, 5, 10, undefined, 0, 'nolimit', false, [], 20)
  const act = (hand: Hand, id: string, action: BetAction) => expect(actOn(hand, id, action)).toBeNull()

  it('торгов до флопа не было, никто не ставил — первым открывается первый после кнопки', () => {
    const hand = bomb([1000, 1000, 1000])
    for (let k = 0; k < 3; k++) for (const id of ['p1', 'p2', 'p0']) act(hand, id, { type: 'check' })
    expect(hand.stage).toBe('showdown')
    expect(showdownOrder(hand)).toEqual(['p1', 'p2', 'p0'])
  })

  it('ставка на ривере — первым открывается поставивший', () => {
    const hand = bomb([1000, 1000, 1000])
    for (let k = 0; k < 2; k++) for (const id of ['p1', 'p2', 'p0']) act(hand, id, { type: 'check' })
    act(hand, 'p1', { type: 'check' })
    act(hand, 'p2', { type: 'raise', to: 50 })
    act(hand, 'p0', { type: 'call' })
    act(hand, 'p1', { type: 'call' })
    expect(showdownOrder(hand)).toEqual(['p2', 'p0', 'p1'])
  })

  it('олл-ин взносом — торгов нет, порядок от первого после кнопки, непокрытое вернулось', () => {
    const hand = bomb([20, 20, 1000])
    expect(hand.stage).toBe('showdown')
    expect(hand.toAct).toBe(-1)
    expect(showdownOrder(hand)).toEqual(['p1', 'p2', 'p0'])
    const short = bomb([1000, 8, 1000])
    expect(short.stage).toBe('flop')
    expect(short.seats[1]).toMatchObject({ committed: 8, allIn: true })
  })
})
