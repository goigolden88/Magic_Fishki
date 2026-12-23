// «Часы турнира» для настоящих фишек (#424, Р-154): уровни и перерывы одним списком шагов, без ставок и без сервера.
// Чистые функции, время — параметром now; часы не меняются на месте — каждая правка отдаёт новые. Где мы сейчас,
// считается от момента старта и пауз, а не тиками: телефон спал или страницу перезагрузили — ответ тот же.
// Предложение блайндов — clockBlinds.ts, настройка и слова экрана — clockForm.ts, игроки и деньги — clockGame.ts
import type { Level } from '../poker/tournament'
import { parseClockGame, type ClockGame } from './clockGame'

export type ClockStep = ({ kind: 'level'; minutes: number } & Level) | { kind: 'break'; minutes: number }

// Какой звук подать: начался уровень, начался перерыв, до следующего шага осталась минута
export type ClockSignal = { step: number; kind: 'level' | 'break' | 'minute' }

export type EveningClock = {
  v: 1
  steps: ClockStep[]
  startedAt: number
  pausedAt: number | null // часы стоят с этого момента
  pausedMs: number // сколько стояли раньше
  // Место в расписании = время игры + shiftMs: «Следующий» и «Предыдущий» двигают место, а время игры — нет
  shiftMs: number
  endedAt: number | null // «Закончить»: часы стоят навсегда
  signaled: ClockSignal | null // последний поданный сигнал; null — ещё ни одного или после перехода кнопкой
  // У часов, начатых до #426, этих полей нет
  stack?: number // стартовый стек из настройки
  game?: ClockGame // игроки и деньги; нет — часы ведут только время
}

export type ClockView = {
  status: 'running' | 'paused' | 'ended'
  index: number // номер шага с нуля
  step: ClockStep
  passedMs: number // сколько идёт шаг
  leftMs: number | null // до следующего шага; последний держится — null
  next: ClockStep | null
  breakInMs: number | null // до начала ближайшего перерыва впереди; больше их нет — null
  playedMs: number // сколько идёт игра: от старта без пауз, перерывы расписания входят
}

export type ClockResult = { ok: true; clock: EveningClock } | { ok: false; error: string }

export const STEP_MIN_MINUTES = 1
export const STEP_MAX_MINUTES = 120
const MINUTE = 60_000

export function stepsError(steps: ClockStep[]): string | null {
  for (const s of steps) {
    if (!isIntIn(s.minutes, STEP_MIN_MINUTES, STEP_MAX_MINUTES)) {
      return `Уровень и перерыв — от ${STEP_MIN_MINUTES} до ${STEP_MAX_MINUTES} минут, целым числом`
    }
    if (s.kind === 'break') continue
    if (!isIntIn(s.sb, 1) || !isIntIn(s.bb, 1)) return 'Блайнды — целые числа больше нуля'
    if (s.sb > s.bb) return 'Малый блайнд — не больше большого'
    if (!isIntIn(s.ante, 0)) return 'Анте — целое число, 0 — без анте'
  }
  if (steps[0]?.kind !== 'level' || steps[steps.length - 1].kind !== 'level') {
    return 'Первый и последний шаг — уровень, а не перерыв'
  }
  return null
}

export function startClock(steps: ClockStep[], now: number): ClockResult {
  return checked({ v: 1, steps, startedAt: now, pausedAt: null, pausedMs: 0, shiftMs: 0, endedAt: null, signaled: null })
}

export function clockView(clock: EveningClock, now: number): ClockView {
  const { steps } = clock
  const { index, passedMs, leftMs } = placeAt(clock, now)
  const nextBreak = steps.findIndex((s, i) => i > index && s.kind === 'break')
  return {
    status: clock.endedAt !== null ? 'ended' : clock.pausedAt !== null ? 'paused' : 'running',
    index,
    step: steps[index],
    passedMs,
    leftMs,
    next: steps[index + 1] ?? null,
    breakInMs: nextBreak === -1 ? null : startOf(steps, nextBreak) - startOf(steps, index) - passedMs,
    playedMs: playedMs(clock, now),
  }
}

export function pauseClock(clock: EveningClock, now: number): EveningClock {
  if (clock.endedAt !== null || clock.pausedAt !== null) return clock
  return { ...clock, pausedAt: stopMoment(clock, now) }
}

export function resumeClock(clock: EveningClock, now: number): EveningClock {
  if (clock.endedAt !== null || clock.pausedAt === null) return clock
  return { ...clock, pausedAt: null, pausedMs: clock.pausedMs + Math.max(0, now - clock.pausedAt) }
}

// «Закончить»: на паузе время игры остаётся тем, что было на ней
export function endClock(clock: EveningClock, now: number): EveningClock {
  return clock.endedAt !== null ? clock : { ...clock, endedAt: stopMoment(clock, now) }
}

// «Следующий» и «Предыдущий»: к началу соседнего шага; соседа нет или игра окончена — без изменений
export function jumpStep(clock: EveningClock, delta: 1 | -1, now: number): EveningClock {
  const to = placeAt(clock, now).index + delta
  if (clock.endedAt !== null || to < 0 || to >= clock.steps.length) return clock
  // Шаг начат заново — и его сигналы тоже
  return { ...clock, shiftMs: startOf(clock.steps, to) - playedMs(clock, now), signaled: null }
}

// «+1 минута» и «−1 минута» текущему шагу; короче уже прошедшего или вне пределов — без изменений
export function changeMinutes(clock: EveningClock, delta: 1 | -1, now: number): EveningClock {
  const { index } = placeAt(clock, now)
  const step = clock.steps[index]
  const result = editStep(clock, index, { ...step, minutes: step.minutes + delta }, now)
  return result.ok ? result.clock : clock
}

// Правка шага, который ещё не прошёл. Минуты текущего — больше прошедших: он остаётся текущим
export function editStep(clock: EveningClock, index: number, step: ClockStep, now: number): ClockResult {
  const place = placeAt(clock, now)
  const error = lockedError(clock, index, place.index, clock.steps.length - 1)
  if (error !== null) return { ok: false, error }
  if (index === place.index && step.minutes !== clock.steps[index].minutes && step.minutes * MINUTE <= place.passedMs) {
    return { ok: false, error: `Шаг идёт уже ${Math.floor(place.passedMs / MINUTE)} мин — короче не сделать` }
  }
  return checked({ ...clock, steps: clock.steps.map((s, i) => (i === index ? step : s)) })
}

// Новый шаг встаёт под номером index — после текущего. Последний уровень держался сверх своих минут —
// добавленный начинается сразу и с начала, а не с середины
export function addStep(clock: EveningClock, index: number, step: ClockStep, now: number): ClockResult {
  const place = placeAt(clock, now)
  const error = lockedError(clock, index, place.index + 1, clock.steps.length)
  if (error !== null) return { ok: false, error }
  const over = Math.max(0, place.passedMs - clock.steps[place.index].minutes * MINUTE)
  const steps = [...clock.steps.slice(0, index), step, ...clock.steps.slice(index)]
  return checked({ ...clock, steps, shiftMs: clock.shiftMs - over })
}

export function removeStep(clock: EveningClock, index: number, now: number): ClockResult {
  const error = lockedError(clock, index, placeAt(clock, now).index + 1, clock.steps.length - 1)
  if (error !== null) return { ok: false, error }
  return checked({ ...clock, steps: clock.steps.filter((_, i) => i !== index) })
}

// Сигнал, который пора подать, или null: подан, пауза, конец. Он всегда один — про то место, где мы сейчас:
// проспали несколько смен — только последняя. Подали — signalGiven
export function dueSignal(clock: EveningClock, now: number): ClockSignal | null {
  if (clock.pausedAt !== null || clock.endedAt !== null) return null
  const { index, leftMs } = placeAt(clock, now)
  const step = clock.steps[index]
  // У шага в одну минуту «осталась минута» — это его же начало
  const lastMinute = leftMs !== null && leftMs <= MINUTE && step.minutes > 1
  const signal: ClockSignal = { step: index, kind: lastMinute ? 'minute' : step.kind }
  return clock.signaled === null || signalOrder(signal) > signalOrder(clock.signaled) ? signal : null
}

export function signalGiven(clock: EveningClock, signal: ClockSignal): EveningClock {
  return { ...clock, signaled: signal }
}

// Часы из памяти устройства; битая или чужая запись — null («часов нет»)
export function parseEveningClock(text: string | null): EveningClock | null {
  let x: unknown
  try {
    x = JSON.parse(text ?? 'null')
  } catch {
    return null
  }
  if (!isRecord(x) || x.v !== 1) return null
  const steps = parseSteps(x.steps)
  if (steps === null) return null
  const { startedAt, pausedAt, pausedMs, shiftMs, endedAt } = x
  if (!isIntIn(startedAt, 0) || !isIntIn(pausedMs, 0) || !isIntIn(shiftMs, -Number.MAX_SAFE_INTEGER)) return null
  if (pausedAt !== null && !isIntIn(pausedAt, startedAt)) return null
  if (endedAt !== null && !isIntIn(endedAt, startedAt)) return null
  const signaled = x.signaled === null ? null : parseSignal(x.signaled)
  if (signaled === undefined) return null
  const clock: EveningClock = { v: 1, steps, startedAt, pausedAt, pausedMs, shiftMs, endedAt, signaled }
  if (isIntIn(x.stack, 1)) clock.stack = x.stack
  if (x.game === undefined) return clock
  const game = parseClockGame(x.game)
  return game && { ...clock, game }
}

// Расписание из памяти устройства — часов и черновика настройки (clockForm.ts); неверное — null
export function parseSteps(x: unknown): ClockStep[] | null {
  if (!Array.isArray(x)) return null
  const steps = x.map(parseStep)
  return steps.every((s) => s !== null) && stepsError(steps) === null ? steps : null
}

function parseStep(x: unknown): ClockStep | null {
  if (!isRecord(x)) return null
  // Числа и пределы проверяет stepsError: не число там — не целое
  const { minutes, sb, bb, ante } = x as Record<string, number>
  if (x.kind === 'break') return { kind: 'break', minutes }
  return x.kind === 'level' ? { kind: 'level', minutes, sb, bb, ante } : null
}

function parseSignal(x: unknown): ClockSignal | undefined {
  if (!isRecord(x) || !isIntIn(x.step, 0)) return undefined
  const { step, kind } = x
  return kind === 'level' || kind === 'break' || kind === 'minute' ? { step, kind } : undefined
}

// Шаг по времени: начала шагов — сумма минут предыдущих, поэтому правка текущего и будущих прошедшее не двигает
function placeAt(clock: EveningClock, now: number): { index: number; passedMs: number; leftMs: number | null } {
  const { steps } = clock
  let passedMs = Math.max(0, playedMs(clock, now) + clock.shiftMs)
  let index = 0
  while (index < steps.length - 1 && passedMs >= steps[index].minutes * MINUTE) {
    passedMs -= steps[index].minutes * MINUTE
    index++
  }
  return { index, passedMs, leftMs: index === steps.length - 1 ? null : steps[index].minutes * MINUTE - passedMs }
}

function startOf(steps: ClockStep[], index: number): number {
  return steps.slice(0, index).reduce((sum, s) => sum + s.minutes * MINUTE, 0)
}

// Часы телефона перевели назад — ноль, а не отрицательное время
function playedMs(clock: EveningClock, now: number): number {
  return Math.max(0, (clock.pausedAt ?? clock.endedAt ?? now) - clock.startedAt - clock.pausedMs)
}

// Момент паузы и конца — не раньше уже отсчитанного: иначе после возврата часов телефона вперёд пауза
// насчитала бы лишнее
function stopMoment(clock: EveningClock, now: number): number {
  return Math.max(now, clock.startedAt + clock.pausedMs)
}

function lockedError(clock: EveningClock, index: number, from: number, to: number): string | null {
  if (clock.endedAt !== null) return 'Игра окончена — расписание не меняется'
  if (index < from) return 'Этот шаг уже начался или прошёл'
  return isIntIn(index, from, to) ? null : 'Такого шага нет'
}

function checked(clock: EveningClock): ClockResult {
  const error = stepsError(clock.steps)
  return error === null ? { ok: true, clock } : { ok: false, error }
}

// Порядок сигналов: по шагам, в шаге — сначала начало, потом «осталась минута»
function signalOrder(s: ClockSignal): number {
  return s.step * 2 + (s.kind === 'minute' ? 1 : 0)
}

function isIntIn(x: unknown, min: number, max: number = Number.MAX_SAFE_INTEGER): x is number {
  return Number.isSafeInteger(x) && (x as number) >= min && (x as number) <= max
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
