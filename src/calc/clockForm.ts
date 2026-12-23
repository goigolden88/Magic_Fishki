// «Часы турнира» (#425, Р-154): настройка до «Начать» и слова экрана часов. Счёт времени — eveningClock.ts,
// предложение блайндов — clockBlinds.ts. Чистые функции: время — параметром
import {
  DEFAULT_CLOCK_BREAKS,
  planSteps,
  PLAYERS_MAX,
  PLAYERS_MIN,
  proposeBlinds,
  STACK_MAX,
  type BlindsInput,
  type BlindsPlan,
} from './clockBlinds'
import { averageStack, playing, pool, rubText, winner } from './clockGame'
import { gameFormCount, gameFormError, parseGameForm, type ClockGameForm } from './clockGameForm'
import { formatDuration } from './duration'
import {
  addStep,
  clockView,
  editStep,
  parseSteps,
  removeStep,
  stepsError,
  type ClockResult,
  type ClockStep,
  type EveningClock,
} from './eveningClock'
import { formatNumber, wholeField } from './format'
import { clockText } from './pokerView'
import { levelText } from './tournamentForm'

const MINUTE = 60_000

// Поля — строками, как их набрали
export type ClockForm = {
  hours: string // «3», «3,5»
  players: string
  stack: string
  smallChip: string
  levelOwn: boolean // длина уровня: нет — «Сама»
  levelMinutes: string
  breaks: boolean
  breakEvery: string
  breakMinutes: string
}

// Настройка до «Начать»: лежит в памяти устройства, пока часы не пошли
export type ClockDraft = {
  form: ClockForm
  base: ClockForm // поля, от которых посчитано расписание
  steps: ClockStep[]
  planned: number // столько первых шагов — план, остальные — запас, если затянулось
  edited: boolean // расписание правили руками: смена полей сама его не пересчитывает
  game?: ClockGameForm // «Игроки и деньги» (#426); нет — блок не открывали
}

// Перемена расписания — одна и та же у черновика и у идущих часов; add — новый шаг встаёт под номером index
export type StepChange =
  | { type: 'edit' | 'add'; index: number; step: ClockStep }
  | { type: 'remove'; index: number }

export const MINUTE_BUTTONS = ['−1 мин', '+1 мин'] as const // кнопки за «⚙», ими же говорит справка
export const CLOCK_HOURS_DEFAULT = 3
export const CLOCK_CHIP_DEFAULT = 5
const LEVEL_MINUTES_DEFAULT = 15

// Сначала — столько игроков, сколько постоянных, и закуп по умолчанию; то и другое — в пределах
export function newDraft(regulars: number, buyin: number): ClockDraft {
  const stack = Math.min(STACK_MAX, buyin)
  const form: ClockForm = {
    hours: String(CLOCK_HOURS_DEFAULT),
    players: String(Math.min(PLAYERS_MAX, Math.max(PLAYERS_MIN, regulars))),
    stack: String(stack),
    smallChip: String(stack >= CLOCK_CHIP_DEFAULT ? CLOCK_CHIP_DEFAULT : 1),
    levelOwn: false,
    levelMinutes: String(LEVEL_MINUTES_DEFAULT),
    breaks: true,
    breakEvery: String(DEFAULT_CLOCK_BREAKS.every),
    breakMinutes: String(DEFAULT_CLOCK_BREAKS.minutes),
  }
  return recount({ form, base: form, steps: [], planned: 0, edited: false })
}

export function formPlan(form: ClockForm): { ok: true; plan: BlindsPlan } | { ok: false; error: string } {
  return proposeBlinds(blindsInput(form))
}

// Сменили поля: расписание пересчитано само, а правленное руками — только по «Пересчитать» (recount).
// Поле не годится — расписание прежнее
export function withForm(draft: ClockDraft, form: ClockForm): ClockDraft {
  return draft.edited ? { ...draft, form } : recount({ ...draft, form })
}

export function recount(draft: ClockDraft): ClockDraft {
  const r = formPlan(draft.form)
  if (!r.ok) return draft
  const { plan } = r
  const steps = planSteps(plan)
  return { ...draft, base: draft.form, steps, planned: planned(steps, plan.levels.length), edited: false }
}

// «Игроки и деньги» (#426): выбрали людей — «Игроков» в расчёте блайндов берётся отсюда
export function withGame(draft: ClockDraft, game: ClockGameForm): ClockDraft {
  const next = { ...draft, game }
  const count = gameFormCount(game)
  if (!game.on || count < PLAYERS_MIN || count > PLAYERS_MAX) return next
  return withForm(next, { ...draft.form, players: String(count) })
}

// «Оставить правки»: поля — снова те, от которых посчитано расписание. Выбранных людей это не отменяет —
// «Игроков» остаётся по ним
export function keepEdits(draft: ClockDraft): ClockDraft {
  const form = draft.game?.on ? { ...draft.base, players: draft.form.players } : draft.base
  return { ...draft, form, base: form }
}

// Пора спросить «Пересчитать?»: расписание правили руками, а поля с тех пор другие
export function asksRecount(draft: ClockDraft): boolean {
  return draft.edited && JSON.stringify(blindsInput(draft.form)) !== JSON.stringify(blindsInput(draft.base))
}

// Почему «Начать» недоступна; null — можно
export function draftError(draft: ClockDraft): string | null {
  if (asksRecount(draft)) return 'Поля сверху изменились — ответьте там, пересчитать ли расписание'
  const plan = formPlan(draft.form)
  if (!plan.ok) return plan.error
  return stepsError(draft.steps) ?? (draft.game?.on ? gameFormError(draft.game) : null)
}

export function changeDraft(draft: ClockDraft, change: StepChange): { ok: true; draft: ClockDraft } | { ok: false; error: string } {
  const { index } = change
  const steps = [...draft.steps]
  let count = draft.planned
  if (change.type === 'edit') steps[index] = change.step
  else if (change.type === 'add') {
    steps.splice(index, 0, change.step)
    if (index <= count) count++
  } else {
    steps.splice(index, 1)
    if (index < count) count--
  }
  const error = stepsError(steps)
  if (error !== null) return { ok: false, error }
  return { ok: true, draft: { ...draft, steps, planned: Math.max(1, count), edited: true } }
}

export function changeClock(clock: EveningClock, change: StepChange, now: number): ClockResult {
  if (change.type === 'remove') return removeStep(clock, change.index, now)
  return (change.type === 'edit' ? editStep : addStep)(clock, change.index, change.step, now)
}

// Сколько длится план — для «Конец примерно в …»
export function plannedMs(draft: ClockDraft): number {
  return draft.steps.slice(0, draft.planned).reduce((sum, s) => sum + s.minutes * MINUTE, 0)
}

// Черновик из памяти устройства; битая или чужая запись — null («с начала»)
export function parseClockDraft(text: string): ClockDraft | null {
  let x: unknown
  try {
    x = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(x) || typeof x.edited !== 'boolean') return null
  const form = parseForm(x.form)
  const base = parseForm(x.base)
  const steps = parseSteps(x.steps)
  if (!form || !base || !steps) return null
  const count = x.planned
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > steps.length) return null
  const draft = { form, base, steps, planned: count, edited: x.edited }
  if (x.game === undefined) return draft
  const game = parseGameForm(x.game)
  return game && { ...draft, game }
}

// Номер уровня, на котором шаг index; у перерыва — уровня перед ним
export function levelNumber(steps: ClockStep[], index: number): number {
  return steps.slice(0, index + 1).filter((s) => s.kind === 'level').length
}

// «100/200, анте 25» или «Перерыв»
export function stepText(step: ClockStep): string {
  return step.kind === 'level' ? levelText(step) : 'Перерыв'
}

export type ClockFace = {
  tone: 'level' | 'minute' | 'break' // фон: уровень, его последняя минута, перерыв
  title: string
  notes: string[] // рядом с заголовком: «Пауза», «Последняя минута», «Последний уровень»
  time: string // до смены; у последнего уровня смены нет — сколько он идёт
  blindsLabel: string
  blinds: string
  ante: string | null
  facts: string[] // мельче: что дальше, когда перерыв, сколько идёт игра
}

export function clockFace(clock: EveningClock, now: number): ClockFace {
  const v = clockView(clock, now)
  const { step, index } = v
  const upcoming = clock.steps.slice(index + 1).find((s) => s.kind === 'level')
  const shown = step.kind === 'level' ? step : upcoming! // после перерыва всегда есть уровень (stepsError)
  const number = levelNumber(clock.steps, index)
  const lastMinute = v.leftMs !== null && v.leftMs <= MINUTE
  const played = `Идёт игра: ${formatDuration(Math.floor(v.playedMs / MINUTE))}`
  const breakIn = v.breakInMs === null ? [] : [`Перерыв через ${formatDuration(Math.ceil(v.breakInMs / MINUTE))}`]
  return {
    tone: step.kind === 'break' ? 'break' : lastMinute ? 'minute' : 'level',
    title: step.kind === 'break' ? 'Перерыв' : `Уровень ${number}`,
    notes: [
      ...(v.status === 'paused' ? ['Пауза'] : []),
      ...(lastMinute ? ['Последняя минута'] : []),
      ...(v.leftMs === null ? ['Последний уровень, идёт'] : []),
    ],
    time: clockText(v.leftMs ?? Math.floor(v.passedMs / 1000) * 1000),
    blindsLabel: step.kind === 'break' ? `После перерыва — уровень ${number + 1}` : 'Блайнды',
    blinds: `${formatNumber(shown.sb)}/${formatNumber(shown.bb)}`,
    ante: shown.ante > 0 ? `анте ${formatNumber(shown.ante)}` : null,
    facts: [...(step.kind === 'level' && upcoming ? [`Дальше: ${levelText(upcoming)}`] : []), ...breakIn, played],
  }
}

// Строка в карточке на «Играть» и над расписанием: «Уровень 3 · 100/200 · 12:34»
export function clockLine(clock: EveningClock, now: number): string {
  if (clock.endedAt !== null) return `Игра окончена · ${endedText(clock).played}`
  const face = clockFace(clock, now)
  const paused = clock.pausedAt !== null ? ['Пауза'] : []
  return [...paused, face.title, ...(face.tone === 'break' ? [] : [face.blinds]), face.time].join(' · ')
}

export function endedText(clock: EveningClock): { played: string; reached: string } {
  const v = clockView(clock, clock.endedAt ?? clock.startedAt)
  const number = levelNumber(clock.steps, v.index)
  const level = clock.steps.slice(0, v.index + 1).filter((s) => s.kind === 'level')[number - 1]
  return {
    played: `Играли ${formatDuration(Math.floor(v.playedMs / MINUTE))}`,
    reached: `Дошли до уровня ${number} — блайнды ${levelText(level)}`,
  }
}

// ─── Игроки и деньги на экране часов (#426) ──────────────────────────────────

// Сколько мс ребай ещё открыт; 'game' — уровень, до конца которого он идёт, не кончается; false — закрыт. Считается от
// места в расписании: перевели уровень кнопкой или поправили минуты — срок едет сам
export function rebuyLeft(clock: EveningClock, rebuyLevels: number, now: number): number | 'game' | false {
  const { steps } = clock
  const until = steps.findIndex((s, i) => s.kind === 'level' && levelNumber(steps, i) === rebuyLevels)
  if (until === -1 || until === steps.length - 1) return 'game'
  const v = clockView(clock, now)
  if (v.index > until) return false
  return steps.slice(v.index, until + 1).reduce((sum, s) => sum + s.minutes * MINUTE, 0) - v.passedMs
}

// Вопрос перед поздним ребаем; ещё открыт — null
export function lateRebuyText(clock: EveningClock, now: number): string | null {
  const levels = clock.game?.rebuyLevels ?? 0
  if (levels === 0 || rebuyLeft(clock, levels, now) !== false) return null
  const { index, step } = clockView(clock, now)
  // Перерыв сразу после срока: следующий уровень ещё не начался
  const justClosed = step.kind === 'break' && levelNumber(clock.steps, index) === levels
  return justClosed ? `Ребаи закрыты: уровень ${levels} кончился. Всё равно?` : `Ребаи закрыты с уровня ${levels + 1}. Всё равно?`
}

// Строки под блайндами: «Играют 6 из 8», средний стек, фонд, срок ребая. Остался один — только фонд; без игроков — ничего
export function gameFacts(clock: EveningClock, now: number): string[] {
  const { game } = clock
  if (!game) return []
  const fund = pool(game) > 0 ? [`Фонд ${rubText(pool(game))}`] : []
  if (winner(game)) return fund
  const left = game.rebuyLevels > 0 ? rebuyLeft(clock, game.rebuyLevels, now) : false
  const rebuy =
    left === false
      ? []
      : left === 'game'
        ? ['Ребаи — до конца игры']
        : [`Ребаи — до конца уровня ${game.rebuyLevels}, ещё ${formatDuration(Math.ceil(left / MINUTE))}`]
  return [
    `Играют ${playing(game).length} из ${game.players.length}`,
    `Средний стек ${formatNumber(averageStack(game))}`,
    ...fund,
    ...rebuy,
  ]
}

function blindsInput(form: ClockForm): BlindsInput {
  const hours = form.hours.trim().replace(',', '.')
  return {
    hours: hours === '' ? NaN : Number(hours),
    players: wholeField(form.players),
    stack: wholeField(form.stack),
    smallChip: wholeField(form.smallChip),
    breaks: form.breaks ? { every: wholeField(form.breakEvery), minutes: wholeField(form.breakMinutes) } : null,
    ...(form.levelOwn ? { levelMinutes: wholeField(form.levelMinutes) } : {}),
  }
}

// План — шаги до последнего его уровня; перерыв за ним — уже запас
function planned(steps: ClockStep[], levels: number): number {
  return steps.findIndex((_, i) => levelNumber(steps, i) === levels) + 1
}

function parseForm(x: unknown): ClockForm | null {
  if (!isRecord(x)) return null
  const { hours, players, stack, smallChip, levelOwn, levelMinutes, breaks, breakEvery, breakMinutes } = x
  const texts = [hours, players, stack, smallChip, levelMinutes, breakEvery, breakMinutes]
  if (!texts.every((t) => typeof t === 'string') || typeof levelOwn !== 'boolean' || typeof breaks !== 'boolean') return null
  return { hours, players, stack, smallChip, levelOwn, levelMinutes, breaks, breakEvery, breakMinutes } as ClockForm
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
