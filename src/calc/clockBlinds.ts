// «Часы турнира» (#424, Р-154): предложение блайндов для живых карт и настоящих фишек — от часов игры, числа
// игроков, стартового стека, мелкой фишки и перерывов. Счёт времени — eveningClock.ts. Шкала турнира на телефонах
// (buildLevels) своя: она не знает ни времени игры, ни мелкой фишки
import type { Level } from '../poker/tournament'
import type { ClockStep } from './eveningClock'

export type ClockBreaks = { every: number; minutes: number } // перерыв на minutes минут после каждых every уровней

export type BlindsInput = {
  hours: number // сколько играем: 1…12, шаг полчаса
  players: number
  stack: number // стартовый стек, фишек
  smallChip: number // самая мелкая фишка
  breaks: ClockBreaks | null // null — без перерывов
  levelMinutes?: number // длина уровня руками; нет поля — подбирается
}

export type BlindsPlan = {
  levelMinutes: number
  levels: Level[] // план: вместе с перерывами укладывается в часы игры
  extra: Level[] // запас EXTRA_LEVELS уровней — если затянулось
  breaks: ClockBreaks | null
  warning: string | null // стек мелкий для таких фишек; играть можно
}

export const HOURS_MIN = 1
export const HOURS_MAX = 12
export const PLAYERS_MIN = 2
export const PLAYERS_MAX = 20
export const STACK_MAX = 10_000_000
export const LEVEL_STEP = 5 // длина уровня — кратна 5 минутам, 5…60
export const LEVEL_MAX = 60
export const BREAK_EVERY_LEVELS_MAX = 20
export const BREAK_MINUTES_MAX = 60
export const EXTRA_LEVELS = 5
export const DEFAULT_CLOCK_BREAKS: ClockBreaks = { every: 4, minutes: 10 }

const RUNGS = [10, 15, 20, 25, 30, 40, 50, 60, 80] // ступени десятка, × 10: 1; 1,5; 2…
const TOP_POWER = 1e14 // последний десяток ступеней: большой блайнд остаётся точным целым
const GROWTH = 1.5 // желаемый рост блайндов за уровень
const START_STACK_SMALLS = 200 // первый малый — 1/200 стека (100 больших блайндов)
const END_CHIPS_SMALLS = 40 // последний малый — 1/40 всех фишек: большой — двадцатая часть
const MIN_START_BIGS = 20

export function blindsError(input: BlindsInput): string | null {
  const { hours, players, stack, smallChip, breaks, levelMinutes } = input
  if (!isIntIn(hours * 2, HOURS_MIN * 2, HOURS_MAX * 2)) return `Играем — от ${HOURS_MIN} до ${HOURS_MAX} часов, шаг — полчаса`
  if (!isIntIn(players, PLAYERS_MIN, PLAYERS_MAX)) return `Игроков — от ${PLAYERS_MIN} до ${PLAYERS_MAX}`
  if (!isIntIn(stack, 1, STACK_MAX)) return 'Стартовый стек — целое число фишек от 1 до 10 000 000'
  if (!isIntIn(smallChip, 1, stack)) return 'Мелкая фишка — целое число, не больше стека'
  // Кратных 7 или 12 среди привычных чисел нет или почти нет
  if (rungsFor(smallChip)[0] !== smallChip) return 'Мелкая фишка — привычный номинал: 1, 5, 25, 100, 500'
  if (breaks && !(isIntIn(breaks.every, 1, BREAK_EVERY_LEVELS_MAX) && isIntIn(breaks.minutes, 1, BREAK_MINUTES_MAX))) {
    return `Перерыв — после каждых 1–${BREAK_EVERY_LEVELS_MAX} уровней, длиной 1–${BREAK_MINUTES_MAX} минут`
  }
  if (levelMinutes !== undefined && !(isIntIn(levelMinutes, LEVEL_STEP, LEVEL_MAX) && levelMinutes % LEVEL_STEP === 0)) {
    return `Уровень — от ${LEVEL_STEP} до ${LEVEL_MAX} минут, шаг — ${LEVEL_STEP} минут`
  }
  return null
}

export function proposeBlinds(input: BlindsInput): { ok: true; plan: BlindsPlan } | { ok: false; error: string } {
  const error = blindsError(input)
  if (error !== null) return { ok: false, error }
  const { players, stack, smallChip, breaks } = input
  const total = input.hours * 60
  const rungs = rungsFor(smallChip)

  const top = Math.max(smallChip, stack / START_STACK_SMALLS)
  const first = rungs.filter((r) => r <= top).length - 1
  const target = Math.max(rungs[first], (players * stack) / END_CHIPS_SMALLS)

  const wanted = 1 + Math.log(target / rungs[first]) / Math.log(GROWTH)
  const levelMinutes = input.levelMinutes ?? bestLevelMinutes(total, breaks, wanted)
  // Ступени кончаются только у десятков самых коротких уровней при редкой фишке: тогда план короче, запас остаётся
  const count = Math.min(levelsThatFit(total, levelMinutes, breaks), rungs.length - first - EXTRA_LEVELS)

  const steps = climb(rungs, first, target, count)
  const last = steps[steps.length - 1]
  return {
    ok: true,
    plan: {
      levelMinutes,
      levels: steps.map((i) => level(rungs[i])),
      extra: rungs.slice(last + 1, last + 1 + EXTRA_LEVELS).map(level),
      breaks: breaks && { ...breaks },
      warning:
        stack < rungs[first] * 2 * MIN_START_BIGS
          ? `На старте меньше ${MIN_START_BIGS} больших блайндов — возьмите фишку мельче или стек больше`
          : null,
    },
  }
}

// План и запас одним списком шагов для часов: перерывы — после каждых every уровней, но не последним шагом
export function planSteps(plan: BlindsPlan): ClockStep[] {
  const { levelMinutes, breaks } = plan
  const levels = [...plan.levels, ...plan.extra]
  return levels.flatMap((l, i): ClockStep[] => {
    const step: ClockStep = { kind: 'level', ...l, minutes: levelMinutes }
    const rest = breaks !== null && (i + 1) % breaks.every === 0 && i + 1 < levels.length
    return rest ? [step, { kind: 'break', minutes: breaks.minutes }] : [step]
  })
}

// Привычные числа, кратные мелкой фишке, по возрастанию
function rungsFor(smallChip: number): number[] {
  const rungs: number[] = []
  for (let power = 1; power <= TOP_POWER; power *= 10) {
    for (const r of RUNGS) {
      const value = (r * power) / 10
      if (Number.isInteger(value) && value % smallChip === 0) rungs.push(value)
    }
  }
  return rungs
}

// Номера ступеней по уровням: ровный рост от первой до цели, каждый — ближайшая ступень, но выше прошлой.
// Не выше той, с которой до цели ещё хватит ступеней: иначе последний уровень проскочил бы цель. Уровней
// больше, чем ступеней до цели, — просто подряд и дальше цели
function climb(rungs: number[], first: number, target: number, count: number): number[] {
  const goal = nearest(rungs, target)
  const steps = [first]
  for (let i = 1; i < count; i++) {
    const even = rungs[first] * (target / rungs[first]) ** (i / (count - 1))
    steps.push(Math.max(steps[i - 1] + 1, Math.min(nearest(rungs, even), goal - (count - 1 - i))))
  }
  return steps
}

// Ближайшая ступень — по отношению, а не по разности: блайнды растут в разы
function nearest(rungs: number[], value: number): number {
  const up = rungs.findIndex((r) => r >= value)
  if (up <= 0) return 0
  return value / rungs[up - 1] <= rungs[up] / value ? up - 1 : up
}

// Длина уровня, при которой уровней ближе всего к желаемому; одинаково — длиннее: полнее занято время
function bestLevelMinutes(total: number, breaks: ClockBreaks | null, wanted: number): number {
  let best = LEVEL_STEP
  let bestGap = Infinity
  for (let minutes = LEVEL_STEP; minutes <= LEVEL_MAX; minutes += LEVEL_STEP) {
    const gap = Math.abs(levelsThatFit(total, minutes, breaks) - wanted)
    if (gap <= bestGap) [best, bestGap] = [minutes, gap]
  }
  return best
}

// Сколько уровней с перерывами между ними помещается в total минут; один — всегда (час и уровень до часа)
function levelsThatFit(total: number, minutes: number, breaks: ClockBreaks | null): number {
  const needed = (n: number) => n * minutes + (breaks ? Math.floor((n - 1) / breaks.every) * breaks.minutes : 0)
  let n = 1
  while (needed(n + 1) <= total) n++
  return n
}

function level(sb: number): Level {
  return { sb, bb: sb * 2, ante: 0 }
}

function isIntIn(x: number, min: number, max: number): boolean {
  return Number.isInteger(x) && x >= min && x <= max
}
