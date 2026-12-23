import { describe, expect, it } from 'vitest'
import {
  addStep,
  changeMinutes,
  clockView,
  dueSignal,
  editStep,
  endClock,
  jumpStep,
  parseEveningClock,
  pauseClock,
  removeStep,
  resumeClock,
  signalGiven,
  startClock,
  stepsError,
  type ClockResult,
  type ClockSignal,
  type ClockStep,
  type EveningClock,
} from './eveningClock'

const MIN = 60_000
const HOUR = 60 * MIN
const T0 = 1_800_000_000_000

const level = (sb: number, minutes: number): ClockStep => ({ kind: 'level', sb, bb: sb * 2, ante: 0, minutes })
const rest = (minutes: number): ClockStep => ({ kind: 'break', minutes })

// Начала шагов: 0, 20, 40, 50, 80 мин; последний держится
const STEPS = [level(25, 20), level(50, 20), rest(10), level(100, 30), level(150, 20)]

function ok(result: ClockResult): EveningClock {
  if (!result.ok) throw new Error(result.error)
  return result.clock
}

const errorOf = (result: ClockResult) => (result.ok ? null : result.error)
const start = (steps = STEPS) => ok(startClock(steps, T0))
const at = (minutes: number) => T0 + minutes * MIN

// Подать всё, что пора, раз в секунду с from по to минуту
function ring(clock: EveningClock, from: number, to: number): { clock: EveningClock; given: string[] } {
  const given: string[] = []
  for (let now = at(from); now <= at(to); now += 1000) {
    const signal = dueSignal(clock, now)
    if (!signal) continue
    given.push(`${signal.step} ${signal.kind}`)
    clock = signalGiven(clock, signal)
  }
  return { clock, given }
}

describe('Расписание', () => {
  it.each([
    [[], /Первый и последний/],
    [[rest(10), level(25, 20)], /Первый и последний/],
    [[level(25, 20), rest(10)], /Первый и последний/],
    [[level(25, 0)], /минут/],
    [[level(25, 121)], /минут/],
    [[level(25, 1.5)], /минут/],
    [[level(2.5, 20)], /Блайнды/],
    [[{ ...level(25, 20), bb: 20 } as ClockStep], /не больше большого/],
    [[{ ...level(25, 20), ante: -1 } as ClockStep], /Анте/],
  ])('ошибка словами: %o', (steps, message) => {
    expect(stepsError(steps)).toMatch(message)
    expect(startClock(steps, T0).ok).toBe(false)
  })

  it('верное — без ошибки', () => expect(stepsError(STEPS)).toBeNull())
})

describe('Где мы сейчас', () => {
  it('шаг, остаток, следующее, перерыв и время игры', () => {
    expect(clockView(start(), at(25))).toEqual({
      status: 'running',
      index: 1,
      step: STEPS[1],
      passedMs: 5 * MIN,
      leftMs: 15 * MIN,
      next: STEPS[2],
      breakInMs: 15 * MIN,
      playedMs: 25 * MIN,
    })
  })

  it('перерыв через несколько уровней; в самом перерыве ближайший — следующий, а его нет', () => {
    expect(clockView(start(), at(5)).breakInMs).toBe(35 * MIN)
    const v = clockView(start(), at(45))
    expect(v).toMatchObject({ index: 2, leftMs: 5 * MIN, breakInMs: null })
  })

  it('перерыв кончился — следующий уровень идёт сам, ровно в свой миг', () => {
    expect(clockView(start(), at(50) - 1).index).toBe(2)
    expect(clockView(start(), at(50))).toMatchObject({ index: 3, passedMs: 0, leftMs: 30 * MIN })
  })

  it.each([
    [1, 0, MIN],
    [60, 3, 10 * MIN],
    [24 * 60, 4, 24 * HOUR - 80 * MIN],
  ])('телефон спал %i мин — место верное', (minutes, index, passedMs) => {
    const clock = parseEveningClock(JSON.stringify(start()))!
    expect(clockView(clock, at(minutes))).toMatchObject({ index, passedMs, playedMs: minutes * MIN })
  })

  it('последний уровень держится', () => {
    expect(clockView(start(), at(500))).toMatchObject({ index: 4, leftMs: null, next: null, breakInMs: null })
  })

  it('часы телефона перевели назад — время не отрицательное', () => {
    expect(clockView(start(), T0 - HOUR)).toMatchObject({ index: 0, passedMs: 0, playedMs: 0, leftMs: 20 * MIN })
    // Пауза, нажатая при отставших часах, лишнего не насчитывает, когда их вернут
    const back = resumeClock(pauseClock(start(), T0 - HOUR), at(10))
    expect(clockView(back, at(15)).playedMs).toBe(5 * MIN)
    // Часы отстали, пока стояла пауза
    const paused = resumeClock(pauseClock(start(), at(10)), at(5))
    expect(paused.pausedMs).toBe(0)
  })
})

describe('Пауза и конец', () => {
  it('на паузе всё стоит, после — с того же места', () => {
    const paused = pauseClock(start(), at(25))
    expect(clockView(paused, at(25 + 600))).toMatchObject({ status: 'paused', index: 1, passedMs: 5 * MIN, playedMs: 25 * MIN })
    const back = resumeClock(paused, at(125))
    expect(clockView(back, at(126))).toMatchObject({ status: 'running', index: 1, passedMs: 6 * MIN, playedMs: 26 * MIN })
    const twice = resumeClock(pauseClock(back, at(130)), at(140))
    expect(clockView(twice, at(141)).playedMs).toBe(31 * MIN)
  })

  it('повторная пауза и лишнее «Продолжить» ничего не меняют', () => {
    const paused = pauseClock(start(), at(5))
    expect(pauseClock(paused, at(10))).toBe(paused)
    const clock = start()
    expect(resumeClock(clock, at(10))).toBe(clock)
  })

  it('конец: время игры не растёт, часы больше не трогаются', () => {
    const ended = endClock(start(), at(25))
    expect(clockView(ended, at(1000))).toMatchObject({ status: 'ended', index: 1, passedMs: 5 * MIN, playedMs: 25 * MIN })
    expect(pauseClock(ended, at(30))).toBe(ended)
    expect(resumeClock(ended, at(30))).toBe(ended)
    expect(jumpStep(ended, 1, at(30))).toBe(ended)
    expect(changeMinutes(ended, 1, at(30))).toBe(ended)
    expect(endClock(ended, at(30))).toBe(ended)
    expect(errorOf(editStep(ended, 4, level(500, 20), at(30)))).toMatch(/окончена/)
    expect(errorOf(addStep(ended, 5, level(500, 20), at(30)))).toMatch(/окончена/)
    expect(errorOf(removeStep(ended, 4, at(30)))).toMatch(/окончена/)
  })

  it('конец на паузе — время игры до паузы', () => {
    const ended = endClock(pauseClock(start(), at(25)), at(60))
    expect(clockView(ended, at(90))).toMatchObject({ status: 'ended', playedMs: 25 * MIN })
    expect(resumeClock(ended, at(70))).toBe(ended)
  })
})

// Каждая правка — на ходу и на паузе, на 25-й минуте: идёт шаг 1, прошло 5 минут
describe.each([
  ['на ходу', () => start(), at(25)],
  ['на паузе', () => pauseClock(start(), at(25)), at(300)],
])('Правки %s', (_, make, now) => {
  const before = { index: 1, passedMs: 5 * MIN, playedMs: 25 * MIN }

  it('«+1» и «−1» меняют только длину текущего шага', () => {
    const plus = changeMinutes(make(), 1, now)
    expect(clockView(plus, now)).toMatchObject({ ...before, leftMs: 16 * MIN })
    expect(clockView(changeMinutes(make(), -1, now), now)).toMatchObject({ ...before, leftMs: 14 * MIN })
    expect(plus.steps.filter((s, i) => s !== STEPS[i])).toHaveLength(1)
  })

  it('«−1» не короче прошедшего, шаг остаётся текущим', () => {
    let clock = make()
    for (let i = 0; i < 30; i++) clock = changeMinutes(clock, -1, now)
    expect(clock.steps[1].minutes).toBe(6)
    expect(clockView(clock, now)).toMatchObject({ ...before, leftMs: MIN })
  })

  it('«+1» — не дольше 120 минут', () => {
    let clock = make()
    for (let i = 0; i < 200; i++) clock = changeMinutes(clock, 1, now)
    expect(clock.steps[1].minutes).toBe(120)
  })

  it('правка текущего и будущих, добавить и убрать — прошедшее на месте', () => {
    const edits = [
      editStep(make(), 1, level(60, 40), now),
      editStep(make(), 3, level(500, 5), now),
      editStep(make(), 2, rest(60), now),
      addStep(make(), 2, level(75, 15), now),
      addStep(make(), 5, level(200, 15), now),
      removeStep(make(), 2, now),
      removeStep(make(), 4, now),
    ]
    for (const e of edits) expect(clockView(ok(e), now)).toMatchObject(before)
    expect(ok(edits[3]).steps[2]).toEqual(level(75, 15))
    expect(ok(edits[4]).steps[5]).toEqual(level(200, 15))
    expect(ok(edits[5]).steps).toEqual([STEPS[0], STEPS[1], STEPS[3], STEPS[4]])
  })

  it('прошедшее заперто, начатый не убрать, неверное — словами', () => {
    expect(errorOf(editStep(make(), 0, level(30, 20), now))).toMatch(/уже начался или прошёл/)
    expect(errorOf(addStep(make(), 1, level(30, 20), now))).toMatch(/уже начался или прошёл/)
    expect(errorOf(removeStep(make(), 1, now))).toMatch(/уже начался или прошёл/)
    expect(errorOf(editStep(make(), 5, level(30, 20), now))).toMatch(/нет/)
    expect(errorOf(editStep(make(), 1, level(50, 5), now))).toMatch(/идёт уже 5 мин/)
    expect(errorOf(editStep(make(), 3, level(50, 121), now))).toMatch(/минут/)
    expect(errorOf(addStep(make(), 5, rest(10), now))).toMatch(/последний/)
  })

  it('«Следующий» и «Предыдущий» — к началу соседнего, время игры не меняется', () => {
    const next = jumpStep(make(), 1, now)
    expect(clockView(next, now)).toMatchObject({ index: 2, passedMs: 0, leftMs: 10 * MIN, playedMs: 25 * MIN })
    const prev = jumpStep(make(), -1, now)
    expect(clockView(prev, now)).toMatchObject({ index: 0, passedMs: 0, leftMs: 20 * MIN, playedMs: 25 * MIN })
    expect(clockView(jumpStep(next, -1, now), now)).toMatchObject({ index: 1, passedMs: 0 })
    expect(jumpStep(prev, -1, now)).toBe(prev)
  })
})

describe('Последний уровень сверх своих минут', () => {
  it('добавленный уровень начинается сразу и с начала', () => {
    const clock = ok(addStep(start(), 5, level(200, 15), at(300)))
    expect(clockView(clock, at(300))).toMatchObject({ index: 5, passedMs: 0, playedMs: 300 * MIN })
  })

  it('блайнды правятся, «+1» и «Следующий» — без изменений', () => {
    const clock = start()
    expect(ok(editStep(clock, 4, level(300, 20), at(300))).steps[4]).toEqual(level(300, 20))
    expect(changeMinutes(clock, 1, at(300))).toBe(clock)
    expect(jumpStep(clock, 1, at(300))).toBe(clock)
  })
})

describe('Сигналы', () => {
  it('за всю игру — каждый ровно один', () => {
    expect(ring(start(), 0, 200).given).toEqual([
      '0 level', '0 minute', '1 level', '1 minute', '2 break', '2 minute', '3 level', '3 minute', '4 level',
    ])
  })

  it('проспали несколько смен — один, про текущее место', () => {
    const { clock } = ring(start(), 0, 1)
    expect(ring(clock, 55, 60).given).toEqual(['3 level'])
    expect(ring(clock, 49.5, 49.9).given).toEqual(['2 minute'])
  })

  it('на паузе и после конца — ни одного', () => {
    expect(ring(pauseClock(start(), at(19.5)), 19.5, 60).given).toEqual([])
    expect(ring(endClock(start(), at(19.5)), 19.5, 60).given).toEqual([])
  })

  it('после «+1 минуты» «осталась минута» не повторяется', () => {
    const { clock } = ring(start(), 0, 19.5)
    expect(ring(changeMinutes(clock, 1, at(19.5)), 19.5, 20.9).given).toEqual([])
  })

  it('переход кнопкой — начало шага звучит, и назад тоже', () => {
    const { clock } = ring(start(), 0, 25)
    expect(ring(jumpStep(clock, 1, at(25)), 25, 26).given).toEqual(['2 break'])
    expect(ring(jumpStep(clock, -1, at(25)), 25, 26).given).toEqual(['0 level'])
  })

  it('шаг в одну минуту — только начало', () => {
    expect(ring(start([level(25, 1), level(50, 1), level(75, 5)]), 0, 10).given).toEqual(['0 level', '1 level', '2 level'])
  })

  it('часы телефона отстали — поданное не повторяется', () => {
    const { clock } = ring(start(), 0, 25)
    expect(dueSignal(clock, at(5))).toBeNull()
  })
})

describe('Разбор сохранённого', () => {
  it('записали и прочли — те же часы', () => {
    const signal: ClockSignal = { step: 1, kind: 'level' }
    const clock = signalGiven(pauseClock(jumpStep(start(), 1, at(5)), at(6)), signal)
    expect(parseEveningClock(JSON.stringify(clock))).toEqual(clock)
    const ended = endClock(clock, at(9))
    expect(parseEveningClock(JSON.stringify(ended))).toEqual(ended)
  })

  it.each([null, '', '{', 'null', '1', '"x"', '[]', '{}'])('%s — часов нет', (text) => {
    expect(parseEveningClock(text)).toBeNull()
  })

  it.each([
    { v: 2 },
    { steps: null },
    { steps: [] },
    { steps: [null] },
    { steps: [{ kind: 'pause', minutes: 5 }] },
    { steps: [{ kind: 'level', minutes: 20, sb: '25', bb: 50, ante: 0 }] },
    { steps: [{ kind: 'level', minutes: 20, sb: 25, bb: 50 }] },
    { steps: [rest(10)] },
    { startedAt: '2026' },
    { startedAt: null },
    { pausedAt: 'x' },
    { pausedAt: T0 - 1 },
    { pausedMs: -1 },
    { shiftMs: 0.5 },
    { endedAt: undefined },
    { signaled: { step: 0, kind: 'gong' } },
    { signaled: { step: -1, kind: 'level' } },
    { signaled: 'level' },
  ])('битая запись %o — часов нет', (over) => {
    expect(parseEveningClock(JSON.stringify({ ...start(), ...over }))).toBeNull()
  })
})
