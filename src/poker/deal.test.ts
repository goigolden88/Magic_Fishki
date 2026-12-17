// Сделка поровну в турнире (#359, Р-129): доли, предложение, голосование, срок, итог
import { describe, expect, it } from 'vitest'
import { PROTOCOL_VERSION, type ClientBody } from './protocol'
import {
  DEAL_VOTE_MS,
  DEAL_WAIT,
  dealProposeError,
  handle,
  mixProposeError,
  nextDeadline,
  onTime,
  type Result,
  type Settings,
  type TableState,
} from './table'
import { allin, award, call, fold, MODES, newTable, play, start, type Step } from './testing'
import { dealShares, DEFAULT_TOURNAMENT, payouts, standings, type TournamentSettings } from './tournament'

const MIN = 60_000
const T = 2 * MIN // время предложения
const send = (s: TableState, from: string, body: ClientBody, now = T): Result => handle(s, from, { v: PROTOCOL_VERSION, ...body }, now)
const ok = (r: Result): TableState => {
  if (!r.ok) throw new Error(r.error)
  return r.state
}
const at = (step: Step, now: number): Step => ({ ...step, now })
const propose = (from: string, now = T): Step => ({ from, msg: { type: 'dealPropose' }, now })
const vote = (from: string, yes: boolean, now = T): Step => ({ from, msg: { type: 'dealVote', yes }, now })

// Турнир: блайнды 10/20, стек 1000, уровень 10 минут, бай-ин 250 ₽
function cup(t: Partial<TournamentSettings> = {}, s: Partial<Settings> = {}): Partial<Settings> {
  return {
    sb: 10,
    bb: 20,
    startingStack: 1000,
    format: 'tournament',
    tournament: { ...DEFAULT_TOURNAMENT, buyIn: 250, levelMinutes: 10, ...t },
    ...s,
  }
}

// Четверо, фонд 1000 ₽; c со 100 фишками выбывает в раздаче 1 (кнопка h, блайнды a и b, первым ходит c):
// с фишками b 1110, h 1000, a 990
function threeLeft(t: Partial<TournamentSettings> = { prizes: [50, 30, 20] }, s: Partial<Settings> = {}, rt = false): TableState {
  const base = structuredClone(newTable(['h', 'a', 'b', 'c'], cup(t, s)))
  base.players.find((p) => p.id === 'c')!.chips = 100
  const hand = play(base, [start('h'), allin('c'), fold('h'), fold('a'), call('b')], rt)
  return play(hand, [award('h', hand.hand!.pots.map(() => ['b']), MIN)], rt)
}

// Ребай в журнале фишек — у кого он уже был
function withRebuys(s: TableState, ids: string[]): TableState {
  const next = structuredClone(s)
  for (const id of ids) next.chipLog.push({ kind: 'rebuy', playerId: id, by: id, from: 0, to: 1000, at: 0 })
  return next
}

describe('доли сделки', () => {
  it('трое, призы 50/30/20 от 1000 ₽ — по 333, лишний рубль первому по стеку', () => {
    const s = threeLeft()
    expect(standings(s).map((x) => x.playerId)).toEqual(['b', 'h', 'a', 'c'])
    expect(dealShares(s)).toEqual({ players: ['b', 'h', 'a'], amounts: [334, 333, 333] })
    // Без сделки — призы мест
    expect(payouts(s)).toEqual([500, 300, 200, 0])
  })

  it('оставшихся больше призовых мест — делят весь фонд, выбывшие — 0', () => {
    const s = ok(send(threeLeft({ prizes: [100] }), 'b', { type: 'dealPropose' }))
    expect(s.dealVote?.amounts).toEqual([334, 333, 333])
    const done = play(s, [vote('h', true), vote('a', true)], false)
    expect(payouts(done)).toEqual([334, 333, 333, 0])
  })

  it('выбывший на 4-м месте при 4 призах получает своё, оставшиеся — поровну места 1…3', () => {
    const s = threeLeft({ prizes: [40, 30, 20, 10] })
    expect(dealShares(s)?.amounts).toEqual([300, 300, 300])
    const done = play(s, [propose('h'), vote('a', true), vote('b', true)], false)
    expect(done.tournament?.deal).toEqual({ at: T, players: ['b', 'h', 'a'], amounts: [300, 300, 300] })
    expect(payouts(done)).toEqual([300, 300, 300, 100])
  })

  it('с фишками меньше двоих или турнир не начат — долей нет', () => {
    expect(dealShares(newTable(['h', 'a'], cup()))).toBeNull()
    const base = structuredClone(newTable(['h', 'g'], cup({ rebuyLevels: 2 })))
    base.players[1].chips = 100
    const hand = play(base, [start('h'), allin('h'), allin('g')], false)
    expect(dealShares(play(hand, [award('h', hand.hand!.pots.map(() => ['h']), MIN)], false))).toBeNull()
  })
})

describe('предложить сделку', () => {
  it('каждый отказ — словами', () => {
    const refuse = (s: TableState, from: string, error: string, now = T) => expect(send(s, from, { type: 'dealPropose' }, now)).toEqual({ ok: false, error })
    refuse(newTable(['h', 'a']), 'a', 'Сделка — только в турнире')
    refuse(newTable(['h', 'a'], cup()), 'a', 'Турнир ещё не начат')
    const three = threeLeft({ prizes: [100] })
    // Остался один, ребай закрыт — турнир окончен
    const two = structuredClone(newTable(['h', 'g'], cup()))
    two.players[1].chips = 100
    const heads = play(two, [start('h'), allin('h'), allin('g')], false)
    refuse(play(heads, [award('h', heads.hand!.pots.map(() => ['h']), MIN)], false), 'h', 'Турнир окончен')
    refuse(play(three, [start('h')], false), 'b', 'Сделка — между раздачами')
    // Остался один, ждём ребай
    const wait = structuredClone(newTable(['h', 'g'], cup({ rebuyLevels: 2 })))
    wait.players[1].chips = 100
    const waitHand = play(wait, [start('h'), allin('h'), allin('g')], false)
    refuse(play(waitHand, [award('h', waitHand.hand!.pots.map(() => ['h']), MIN)], false), 'h', 'Сделка — когда с фишками двое и больше')
    refuse(threeLeft({ prizes: [100], lateRegLevels: 1 }), 'b', 'Сделка — когда закрыта поздняя регистрация')
    refuse(threeLeft({ prizes: [100], rebuyLevels: 1 }), 'b', 'Сделка — когда закрыт ребай или каждый из оставшихся уже делал ребай')
    // c выбыл и не ведущий
    refuse(three, 'c', 'Сделку предлагает игрок с фишками или ведущий')
    const voting = ok(send(three, 'b', { type: 'dealPropose' }))
    refuse(voting, 'h', 'Сделка уже обсуждается')
    const mixing = structuredClone(three)
    mixing.mixVote = { after: 1, by: 'h', from: 'holdem', game: 'omaha', deadline: T + MIN, voters: ['a', 'b'], answers: {} }
    refuse(mixing, 'b', 'Идёт голосование за игру')
  })

  it('поздняя регистрация и ребай закрылись по часам — можно', () => {
    const s = threeLeft({ prizes: [100], lateRegLevels: 1, rebuyLevels: 1 })
    expect(dealProposeError(s, 'b', 10 * MIN - 1)).toBe('Сделка — когда закрыта поздняя регистрация')
    expect(dealProposeError(s, 'b', 10 * MIN)).toBeNull()
  })

  it('ребай открыт, а каждый оставшийся уже делал ребай — можно; хоть один без ребая — отказ; выбывший не держит', () => {
    // c выбыл и ещё может сделать ребай — сделке не мешает
    const s = threeLeft({ prizes: [100], rebuyLevels: 2 })
    expect(dealProposeError(withRebuys(s, ['b', 'h', 'a']), 'b', T)).toBeNull()
    expect(dealProposeError(withRebuys(s, ['b', 'h']), 'b', T)).toBe(
      'Сделка — когда закрыт ребай или каждый из оставшихся уже делал ребай',
    )
    // Сделка состоялась — ребай закрыт и выбывшему
    const done = play(withRebuys(s, ['b', 'h', 'a']), [propose('b'), vote('h', true), vote('a', true)], false)
    expect(send(done, 'c', { type: 'tournamentRebuy' }, T + 1)).toEqual({ ok: false, error: 'Турнир окончен' })
  })

  it('предлагает игрок с фишками (он сразу «да») или ведущий без фишек (только предлагает)', () => {
    const s = ok(send(threeLeft(), 'a', { type: 'dealPropose' }))
    expect(s.dealVote).toEqual({ by: 'a', players: ['b', 'h', 'a'], amounts: [334, 333, 333], deadline: T + DEAL_VOTE_MS, answers: { a: true } })
    // Ведущий выбыл: h со 100 фишками, c — с полным стеком
    const base = structuredClone(newTable(['h', 'a', 'b', 'c'], cup({ prizes: [50, 30, 20] })))
    base.players[0].chips = 100
    // Кнопка h, блайнды a и b, первым ходит c: c сбросил, h олл-ин, a сбросил, b коллирует
    const hand = play(base, [start('h'), fold('c'), allin('h'), fold('a'), call('b')], false)
    const out = play(hand, [award('h', hand.hand!.pots.map(() => ['b']), MIN)], false)
    expect(out.tournament?.out.map((b) => b.playerId)).toEqual(['h'])
    const byHost = ok(send(out, 'h', { type: 'dealPropose' }))
    expect(byHost.dealVote).toMatchObject({ by: 'h', players: ['b', 'c', 'a'], answers: {} })
  })
})

describe.each(MODES)('голосование за сделку (%s)', (_, rt) => {
  it('«Нет» одного — сделки нет сразу, отказ — до начала следующей раздачи', () => {
    const s = play(threeLeft(undefined, {}, rt), [propose('b'), vote('h', true), vote('a', false)], rt)
    expect(s.dealVote).toBeNull()
    expect(s.dealResult).toEqual({ refusedBy: 'a' })
    expect(s.tournament?.endedAt).toBeNull()
    expect(s.tournament?.deal).toBeUndefined()
    const next = play(s, [at(start('h'), T + 1)], rt)
    expect(next.hand).not.toBeNull()
    expect(next.dealResult).toBeNull()
  })

  it('ответ меняется до итога; не участник и без голосования — отказ', () => {
    const s = play(threeLeft(undefined, {}, rt), [propose('b'), vote('h', true)], rt)
    expect(send(s, 'c', { type: 'dealVote', yes: true })).toEqual({ ok: false, error: 'Вы в этой сделке не участвуете' })
    expect(send(threeLeft(), 'h', { type: 'dealVote', yes: true })).toEqual({ ok: false, error: 'Сделки сейчас нет' })
    const changed = play(s, [vote('h', false)], rt)
    expect(changed.dealResult).toEqual({ refusedBy: 'h' })
  })

  it('все «да» — сделка: турнир окончен сейчас, раздача не начинается', () => {
    const s = play(threeLeft(undefined, { autoStart: 'fast' }, rt), [propose('b'), vote('h', true), vote('a', true, T + 5000)], rt)
    expect(s.dealVote).toBeNull()
    expect(s.tournament).toMatchObject({ endedAt: T + 5000, deal: { at: T + 5000, players: ['b', 'h', 'a'], amounts: [334, 333, 333] } })
    expect(s.nextHandAt).toBeNull()
    expect(nextDeadline(s)).toBeNull()
    expect(send(s, 'h', { type: 'start' }, T + 6000)).toEqual({ ok: false, error: 'Турнир окончен' })
    expect(send(s, 'b', { type: 'dealPropose' }, T + 6000)).toEqual({ ok: false, error: 'Турнир окончен' })
  })

  it('пока идёт голосование — раздача не начинается, «Перерыв» — можно; срок — в будильнике', () => {
    const before = threeLeft(undefined, { autoStart: 'fast' }, rt)
    expect(before.nextHandAt).toBe(MIN + 3000)
    const s = play(before, [propose('b', MIN + 1000)], rt)
    expect(s.nextHandAt).toBeNull()
    expect(nextDeadline(s)).toBe(MIN + 1000 + DEAL_VOTE_MS)
    expect(send(s, 'h', { type: 'start' }, MIN + 2000)).toEqual({ ok: false, error: DEAL_WAIT })
    const paused = ok(send(s, 'h', { type: 'pause', paused: true }, MIN + 2000))
    expect(paused.paused).toBe(true)
    expect(paused.dealVote).not.toBeNull()
    expect(send(paused, 'h', { type: 'pause', paused: false }, MIN + 3000).ok).toBe(true)
  })

  it('молчание до срока — сделки нет («не ответили»), раздача «сама» взводится', () => {
    const s = play(threeLeft(undefined, { autoStart: 'fast' }, rt), [propose('b'), vote('h', true)], rt)
    const deadline = T + DEAL_VOTE_MS
    expect(onTime(s, deadline - 1)).toBeNull()
    const after = onTime(rt ? JSON.parse(JSON.stringify(s)) : s, deadline)!
    expect(after.dealVote).toBeNull()
    expect(after.dealResult).toEqual({ refusedBy: null })
    expect(after.tournament?.endedAt).toBeNull()
    expect(after.nextHandAt).toBe(deadline + 3000)
  })

  it('отмена — предложивший или ведущий; итога нет', () => {
    const s = play(threeLeft(undefined, {}, rt), [propose('b')], rt)
    expect(send(s, 'a', { type: 'dealCancel' })).toEqual({ ok: false, error: 'Отменить сделку может предложивший или ведущий' })
    for (const who of ['b', 'h']) {
      const cancelled = ok(send(s, who, { type: 'dealCancel' }))
      expect(cancelled.dealVote).toBeNull()
      expect(cancelled.dealResult).toBeNull()
    }
    expect(send(threeLeft(), 'h', { type: 'dealCancel' })).toEqual({ ok: false, error: 'Сделки сейчас нет' })
  })

  it('ведущий убрал участника — голосование снято; выбывшего — идёт дальше', () => {
    const s = play(threeLeft(undefined, {}, rt), [propose('b'), vote('h', true)], rt)
    const removed = play(s, [{ from: 'h', msg: { type: 'remove', playerId: 'a' }, now: T + 1 }], rt)
    expect(removed.dealVote).toBeNull()
    expect(removed.dealResult).toBeNull()
    const outRemoved = play(s, [{ from: 'h', msg: { type: 'remove', playerId: 'c' }, now: T + 1 }], rt)
    expect(outRemoved.dealVote?.answers).toEqual({ b: true, h: true })
  })

  it('«Микс» не предлагают, пока идёт сделка', () => {
    const s = structuredClone(play(threeLeft(undefined, {}, rt), [propose('b')], rt))
    s.settings.mix = true
    s.buttonSeat = 0
    expect(mixProposeError(s, 'h')).toBe(DEAL_WAIT)
  })
})
