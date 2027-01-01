import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Game } from '../model'
import { allin, award, call, fold, newTable, play, raise, start, type Step } from '../poker/testing'
import type { TableState } from '../poker/table'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import {
  botsFinish,
  casinoFinish,
  casinoFinishStep,
  chipsBought,
  closedLine,
  ERASE_WAIT_MS,
  eraseWait,
  handsFate,
  handsPlayed,
  handsText,
  pokerAdded,
  roomFinish,
  type EraseState,
} from './finishGame'
import { addPoker } from './gameMode'

const NBSP = ' '
const MIN = 60_000
const rebuy = (from: string, amount: number): Step[] => [
  { from, msg: { type: 'rebuy', amount } },
  { from: 'h', msg: { type: 'rebuyAnswer', playerId: from, approve: true } },
]
// Раздача до конца: h — на кнопке, все сбрасывают, банк — большому блайнду
const hand = (): Step[] => [start('h'), fold('h'), fold('a'), award('h', [['b']])]

describe('«Стереть» без ответа сервера (#467)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const setup = () => {
    const states: EraseState[] = []
    const send = vi.fn(() => true)
    return { states, send, wait: eraseWait((s) => states.push(s)) }
  }

  it('ответа нет 10 секунд — кнопки снова работают, просьбу можно повторить', () => {
    const { states, send, wait } = setup()
    wait.ask(send)
    wait.ask(send) // пока ждём, вторая не уходит
    vi.advanceTimersByTime(ERASE_WAIT_MS - 1)
    expect(states).toEqual(['waiting'])
    vi.advanceTimersByTime(1)
    expect(states).toEqual(['waiting', 'silent'])
    wait.ask(send)
    expect(send).toHaveBeenCalledTimes(2)
    expect(states).toEqual(['waiting', 'silent', 'waiting'])
  })

  it('ответ пришёл вовремя или поздно — слов «не ответил» после него нет', () => {
    const { states, send, wait } = setup()
    wait.ask(send)
    wait.settle()
    vi.advanceTimersByTime(ERASE_WAIT_MS * 2)
    expect(states).toEqual(['waiting', 'idle'])

    const late = setup()
    late.wait.ask(late.send)
    vi.advanceTimersByTime(ERASE_WAIT_MS)
    late.wait.ask(late.send) // повторили — и тут ответ на первую
    late.wait.settle()
    vi.advanceTimersByTime(ERASE_WAIT_MS * 2)
    expect(late.states).toEqual(['waiting', 'silent', 'waiting', 'idle'])
  })

  it('не ушло — ждать нечего', () => {
    const { states, wait } = setup()
    wait.ask(() => false)
    vi.advanceTimersByTime(ERASE_WAIT_MS)
    expect(states).toEqual([])
  })
})

describe('«Записать» после «Сервер не ответил», а «Стереть» дошло (#474)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('раздачи остаются — и когда «стёрто» пришло раньше, чем игра легла', () => {
    const states: EraseState[] = []
    const wait = eraseWait((s) => states.push(s))
    wait.ask(() => true)
    vi.advanceTimersByTime(ERASE_WAIT_MS)
    expect(states.at(-1)).toBe('silent')
    // «Записать» нажато: ответа сервера ещё нет, потом он приходит, и только потом игра записана
    expect(handsFate({ erased: false, saving: true, saved: false })).toBe('none')
    expect(handsFate({ erased: true, saving: true, saved: false })).toBe('wait')
    expect(handsFate({ erased: true, saving: false, saved: true })).toBe('keep')
    // Сначала записана, потом «стёрто»
    expect(handsFate({ erased: true, saving: true, saved: true })).toBe('keep')
  })

  it('игра не записалась или её не записывали — раздачи стираются', () => {
    expect(handsFate({ erased: true, saving: false, saved: false })).toBe('erase')
    expect(handsFate({ erased: false, saving: false, saved: true })).toBe('none')
  })
})

describe('окно «Закончить игру» (#465)', () => {
  it('число раздач — словом в своей форме', () => {
    expect([1, 2, 5, 11, 12, 21, 43, 111].map(handsText)).toEqual([
      '1 раздача',
      '2 раздачи',
      '5 раздач',
      '11 раздач',
      '12 раздач',
      '21 раздача',
      '43 раздачи',
      '111 раздач',
    ])
  })

  it('кэш с докупом: «Записать» и второй шаг с раздачами и суммой закупов', () => {
    const s = play(newTable(['h', 'a', 'b']), [...rebuy('a', 500), ...hand()], false)
    const ask = roomFinish(s)
    expect(ask).toMatchObject({ title: 'Закончить игру?', save: 'Записать' })
    expect(ask.lines).toEqual([
      'Комната закроется у всех.',
      '«Записать» — итог ляжет в историю на этом телефоне.',
      '«Не сохранять» — в «Игры» ничего не попадёт, раздачи этого вечера сотрутся у всех за столом.',
    ])
    expect(ask.erase).toEqual([
      `У всех за столом сотрётся: 1 раздача. Закупы и докупы — 3${NBSP}500 фишек.`,
      'Кто сейчас не на связи — у того сотрётся, когда откроет стол снова, в течение 30 дней.',
      'Итога вечера и «кто кому должен» не останется нигде. Вернуть будет нельзя.',
      'Играли на деньги — сначала нажмите «Назад» и «Записать».',
    ])
  })

  it('докуп, одобренный во время раздачи, и ушедший — в сумме; идущая раздача — не в счёт и отменится', () => {
    const steps: Step[] = [
      ...hand(),
      start('h'),
      raise('a', 30), // кнопка сдвинулась: первым ходит a
      fold('b'),
      ...rebuy('b', 200),
      { from: 'h', msg: { type: 'remove', playerId: 'b' } },
      ...rebuy('a', 300),
    ]
    const s = play(newTable(['h', 'a', 'b']), steps, true)
    expect(s.approvedRebuys).toHaveLength(1)
    expect(s.players.map((p) => p.id)).toEqual(['h', 'a'])
    expect(handsPlayed(s)).toBe(1)
    expect(chipsBought(s)).toBe(3500)
    expect(roomFinish(s).lines[0]).toBe('Комната закроется у всех. Раздача не доиграна — она отменится, в итог пойдут стеки до неё.')
  })

  it('правка стека ведущим — не закуп', () => {
    expect(chipsBought(newTable(['h', 'a'], {}, { a: 5000 }))).toBe(2000)
  })

  it('ни одной раздачи — второго шага нет', () => {
    const s = newTable(['h', 'a'])
    expect(roomFinish(s).erase).toBeNull()
    expect(roomFinish(s).lines.at(-1)).toBe('«Не сохранять» — в «Игры» ничего не попадёт.')
    // Идёт первая — доигранных тоже нет
    expect(roomFinish(play(s, [start('h')], false)).erase).toBeNull()
  })

  // Трое, бай-ин 500 ₽, аддон — 300 ₽. h берёт всё, a делает ребай; перерыв — аддон берёт h
  function tournament(): TableState {
    const settings = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10, rebuyLevels: 1, addon: { price: 300, chips: 1000 } }
    let s = newTable(['h', 'a', 'b'], { sb: 10, bb: 20, startingStack: 1000, format: 'tournament', tournament: settings })
    s = play(s, [start('h'), allin('h'), call('a'), fold('b')], false)
    return play(
      s,
      [
        award('h', s.hand!.pots.map(() => ['h']), MIN),
        { from: 'a', msg: { type: 'tournamentRebuy' }, now: 2 * MIN },
        { from: 'h', msg: { type: 'pause', paused: true }, now: 3 * MIN },
        { from: 'h', msg: { type: 'tournamentAddon' }, now: 3 * MIN },
      ],
      false,
    )
  }

  it('турнир не окончен: вместо «Записать» — «Закрыть комнату», сумма — рублями с ребаем и аддоном', () => {
    const ask = roomFinish(tournament())
    expect(ask.save).toBe('Закрыть комнату')
    expect(ask.lines).toEqual([
      'Комната закроется у всех.',
      'Турнир не окончен — в историю он не запишется.',
      '«Закрыть комнату» — раздачи останутся у всех в «Прошлых вечерах».',
      '«Не сохранять» — в «Игры» ничего не попадёт, раздачи этого вечера сотрутся у всех за столом.',
    ])
    // Три входа и ребай по 500 ₽, аддон 300 ₽
    expect(ask.erase?.[0]).toBe(`У всех за столом сотрётся: 1 раздача. Бай-ины, ребаи и аддоны — 2${NBSP}300${NBSP}₽.`)
    expect(ask.erase?.at(-1)).toBe('Играли на деньги — сначала доиграйте турнир и запишите его.')
  })

  it('турнир окончен — «Записать»', () => {
    const s = structuredClone(tournament())
    s.tournament!.endedAt = 4 * MIN
    const ask = roomFinish(s)
    expect(ask.save).toBe('Записать')
    expect(ask.lines[1]).toBe('«Записать» — турнир ляжет в историю на этом телефоне.')
    expect(ask.erase?.at(-1)).toBe('Играли на деньги — сначала нажмите «Назад» и «Записать».')
  })

  it('«Комната закрыта» (#474): итог — в таблице, игра — у ведущего; недоигранный турнир не записан', () => {
    expect(closedLine(newTable(['h', 'a']))).toBe('Игра закончена, итог — в таблице. Сама игра записана на телефоне ведущего.')
    const t = structuredClone(tournament())
    expect(closedLine(t)).toBe('Турнир закрыт недоигранным — в историю он не записан.')
    t.tournament!.endedAt = 4 * MIN
    expect(closedLine(t)).toContain('итог — в таблице')
  })

  it('против ботов (#466): сколько сыграно, второго шага нет', () => {
    expect(botsFinish(43)).toEqual({
      title: 'Закончить игру?',
      lines: [
        'Сыграно: 43 раздачи. Недоигранная раздача пропадёт.',
        '«Закончить» — стол сотрётся, раздачи останутся в «Прошлых вечерах».',
        '«Не сохранять» — сотрутся и стол, и раздачи этой игры. Вернуть будет нельзя.',
      ],
      save: 'Закончить',
      erase: null,
    })
  })

  it('казино с раундами (#466): второй шаг — сколько раундов и участников сотрётся', () => {
    const ask = casinoFinish(3, 5, false)
    expect(ask).toMatchObject({ title: 'Закончить игру?', save: 'Записать' })
    expect(ask.lines).toEqual([
      '«Записать» — игра закроется, откроется её итог. В ней 3 раунда.',
      '«Не сохранять» — игра удалится, в «Играх» её не будет.',
    ])
    expect(ask.erase).toEqual([
      'Сотрётся игра: 3 раунда, 5 участников.',
      'Итога и «кто кому должен» не останется нигде. Вернуть будет нельзя.',
      'Играли на деньги — сначала нажмите «Назад» и «Записать».',
    ])
  })

  it('казино без раундов — второго шага нет; незаписанный раунд — первой строкой', () => {
    const ask = casinoFinish(0, 2, true)
    expect(ask.erase).toBeNull()
    expect(ask.lines).toEqual([
      'Раунд на столе не записан — он пропадёт в обоих случаях.',
      '«Записать» — игра закроется, откроется её итог. Записанных раундов в ней нет.',
      '«Не сохранять» — игра удалится, в «Играх» её не будет.',
    ])
    expect(casinoFinish(1, 21, true).erase?.[0]).toBe('Сотрётся игра: 1 раунд, 21 участник.')
  })
})

describe('казино: игра сменилась, пока открыто окно (#466, Р-173)', () => {
  const round = (id: string) => ({ id, at: '2027-01-01T20:00:00.000Z', amounts: [] })
  const shown: Game = {
    id: 'g',
    name: 'Вечер',
    date: '2027-01-01',
    rate: 1,
    mode: 'casino',
    players: [
      { id: 'a', name: 'Аня' },
      { id: 'b', name: 'Боря' },
    ],
    entries: [],
    casino: [round('r1')],
    updatedAt: '2027-01-01T20:00:00.000Z',
  }

  it('та же игра — дальше; удалена или закрыта — нет', () => {
    expect(casinoFinishStep(shown, { ...shown })).toBe('go')
    expect(casinoFinishStep(shown, undefined)).toBe('gone')
    expect(casinoFinishStep(shown, { ...shown, closed: true })).toBe('gone')
    expect(casinoFinishStep(shown, { ...addPoker(shown, 1), closed: true })).toBe('gone')
  })

  it('другие раунды или участники — в окне новые числа, и второе нажатие проходит', () => {
    const grown: Game = { ...shown, casino: [round('r1'), round('r2')] }
    expect(casinoFinishStep(shown, grown)).toBe('changed')
    expect(casinoFinishStep(grown, grown)).toBe('go')
    expect(casinoFinishStep(shown, { ...shown, players: [...shown.players, { id: 'c', name: 'Вика' }] })).toBe('changed')
  })

  it('добавили покер — окно закрыть, а не просить нажать ещё раз; записать или удалить игру отсюда нельзя никогда', () => {
    const mixed = addPoker(shown, 1)
    expect(casinoFinishStep(shown, mixed)).toBe('poker')
    expect(casinoFinishStep(mixed, mixed)).toBe('poker')
    expect(casinoFinishStep(shown, { ...mixed, casino: [round('r1'), round('r2')] })).toBe('poker')
  })

  it('слова под столом говорят, куда идти, а при незаписанном раунде — сначала записать его', () => {
    for (const pending of [false, true]) expect(pokerAdded(pending)).toMatch(/^В игру добавили покер\. .*«←\sИгра» → «Закрыть игру»\.$/)
    expect(pokerAdded(true)).toContain('Сначала запишите раунд')
    expect(pokerAdded(false)).not.toContain('раунд')
  })
})
