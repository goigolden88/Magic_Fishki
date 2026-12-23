import { describe, expect, it } from 'vitest'
import {
  blindsError,
  DEFAULT_CLOCK_BREAKS,
  EXTRA_LEVELS,
  planSteps,
  proposeBlinds,
  type BlindsInput,
  type BlindsPlan,
} from './clockBlinds'
import { stepsError } from './eveningClock'

const BASE: BlindsInput = { hours: 4, players: 8, stack: 5000, smallChip: 25, breaks: DEFAULT_CLOCK_BREAKS }

function plan(over: Partial<BlindsInput> = {}): BlindsPlan {
  const result = proposeBlinds({ ...BASE, ...over })
  if (!result.ok) throw new Error(result.error)
  return result.plan
}

const smalls = (p: BlindsPlan) => p.levels.map((l) => l.sb)

// Минут от старта до конца последнего уровня плана, с перерывами между уровнями
function planMinutes(p: BlindsPlan): number {
  const breaks = p.breaks ? Math.floor((p.levels.length - 1) / p.breaks.every) * p.breaks.minutes : 0
  return p.levels.length * p.levelMinutes + breaks
}

// Привычное число: 1; 1,5; 2; 2,5; 3; 4; 5; 6; 8 на степень десяти
const isRound = (n: number) => /^(1|15|2|25|3|4|5|6|8)0*$/.test(String(n))

describe('Предложение блайндов', () => {
  it.each([
    [{ hours: 4, players: 8, stack: 5000, smallChip: 25 }, 20, [25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 1000]],
    [{ hours: 3, players: 6, stack: 1000, smallChip: 5 }, 15, [5, 10, 15, 20, 25, 30, 50, 80, 100, 150]],
    [{ hours: 2, players: 5, stack: 200, smallChip: 1 }, 10, [1, 2, 3, 4, 5, 6, 8, 10, 20, 25]],
    [{ hours: 4, players: 8, stack: 5000, smallChip: 100 }, 30, [100, 200, 300, 400, 500, 600, 1000]],
  ])('образец %o', (input, minutes, sb) => {
    const p = plan(input)
    expect(p.levelMinutes).toBe(minutes)
    expect(smalls(p)).toEqual(sb)
  })

  it('большой блайнд — два малых, анте 0; запас — пять ступеней дальше', () => {
    const p = plan()
    expect(p.levels[0]).toEqual({ sb: 25, bb: 50, ante: 0 })
    expect(p.extra.map((l) => l.sb)).toEqual([1500, 2000, 2500, 3000, 4000])
  })

  it('длина уровня руками — блайнды пересчитаны под неё, последний — у той же цели', () => {
    const p = plan({ levelMinutes: 30 })
    expect(p.levelMinutes).toBe(30)
    expect(p.levels).toHaveLength(7)
    expect(p.levels[6].bb).toBe(2000)
  })

  it('коротких уровней больше, чем ступеней, — подряд и дальше цели', () => {
    const p = plan({ levelMinutes: 10 })
    expect(smalls(p)).toEqual([
      25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000,
    ])
  })

  it('стек меньше 20 больших блайндов — предупреждение, но не отказ', () => {
    expect(plan({ stack: 3900, smallChip: 100 }).warning).toMatch(/меньше 20 больших блайндов/)
    expect(plan({ stack: 4000, smallChip: 100 }).warning).toBeNull()
  })

  it('свойства на переборе часов, игроков, стеков, фишек, перерывов и длины уровня', () => {
    let checked = 0
    const breaksList = [DEFAULT_CLOCK_BREAKS, null, { every: 1, minutes: 60 }]
    for (let hours = 1; hours <= 12; hours += 0.5)
      for (const players of [2, 3, 5, 8, 10, 20])
        for (const stack of [100, 200, 1000, 1500, 5000, 10_000, 30_000, 10_000_000])
          for (const smallChip of [1, 2, 5, 10, 25, 100, 500, 1000])
            for (const breaks of breaksList)
              for (const levelMinutes of [undefined, 5, 60]) {
                if (smallChip > stack) continue
                const p = plan({ hours, players, stack, smallChip, breaks, levelMinutes })
                const all = [...p.levels, ...p.extra]
                const target = (players * stack) / 20
                const last = p.levels[p.levels.length - 1].bb
                const bad = [
                  p.levelMinutes % 5 !== 0 || p.levelMinutes < 5 || p.levelMinutes > 60,
                  levelMinutes !== undefined && p.levelMinutes !== levelMinutes,
                  p.levels.length < 1 || p.extra.length !== EXTRA_LEVELS,
                  all.some((l) => l.bb !== l.sb * 2 || l.ante !== 0 || l.sb % smallChip !== 0 || !isRound(l.sb)),
                  all.some((l, i) => i > 0 && l.sb <= all[i - 1].sb),
                  planMinutes(p) > hours * 60,
                  // До двадцатой части всех фишек дорастает всегда: ближайшая ступень — не ниже 1/√2 цели
                  p.levels.length > 1 && last < target * 0.7,
                  stepsError(planSteps(p)) !== null,
                ].indexOf(true)
                if (bad !== -1) expect.fail(`свойство ${bad}: ${JSON.stringify({ hours, players, stack, smallChip, breaks, levelMinutes })}`)
                checked++
              }
    expect(checked).toBeGreaterThan(50_000)
  })

  it('последний большой блайнд — около двадцатой части всех фишек', () => {
    for (const hours of [2, 3, 4, 5, 6, 8])
      for (const players of [4, 6, 8, 10])
        for (const [stack, smallChip] of [[200, 1], [1000, 5], [1500, 5], [5000, 25], [10_000, 25]]) {
          const p = plan({ hours, players, stack, smallChip })
          const share = p.levels[p.levels.length - 1].bb / (players * stack)
          expect(share, JSON.stringify({ hours, players, stack, smallChip })).toBeGreaterThan(1 / 20 / 1.35)
          expect(share, JSON.stringify({ hours, players, stack, smallChip })).toBeLessThan((1 / 20) * 1.35)
        }
  })
})

describe('Список шагов', () => {
  it('перерыв — после каждых четырёх уровней, последним шагом — уровень', () => {
    const steps = planSteps(plan())
    expect(steps.map((s) => (s.kind === 'break' ? `перерыв ${s.minutes}` : s.sb))).toEqual([
      25, 50, 100, 150, 'перерыв 10', 200, 250, 300, 400, 'перерыв 10', 500, 600, 1000, 1500, 'перерыв 10', 2000, 2500, 3000,
      4000,
    ])
    expect(steps[0]).toEqual({ kind: 'level', sb: 25, bb: 50, ante: 0, minutes: 20 })
  })

  it('без перерывов — одни уровни', () => {
    expect(planSteps(plan({ breaks: null })).every((s) => s.kind === 'level')).toBe(true)
  })
})

describe('Проверка чисел', () => {
  it.each([
    [{ hours: 0.5 }, /часов/],
    [{ hours: 12.5 }, /часов/],
    [{ hours: 3.25 }, /полчаса/],
    [{ players: 1 }, /Игроков/],
    [{ players: 21 }, /Игроков/],
    [{ stack: 0 }, /стек/],
    [{ stack: 99.5 }, /стек/],
    [{ smallChip: 0 }, /фишка/],
    [{ smallChip: 6000 }, /не больше стека/],
    [{ smallChip: 7 }, /номинал/],
    [{ breaks: { every: 0, minutes: 10 } }, /Перерыв/],
    [{ breaks: { every: 4, minutes: 0 } }, /Перерыв/],
    [{ levelMinutes: 12 }, /Уровень/],
    [{ levelMinutes: 65 }, /Уровень/],
  ])('%o — отказ словами', (over, message) => {
    const input = { ...BASE, ...over }
    expect(blindsError(input)).toMatch(message)
    expect(proposeBlinds(input).ok).toBe(false)
  })
})
