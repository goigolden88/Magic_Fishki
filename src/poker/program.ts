// «Программа вечера» (#421, Р-153): за вечер стол играет несколько игр по очереди, и сменяются они сами, между
// раздачами. Набор, порядок и срок смены — настройка стола (Settings.program), где программа стоит — поле стола
// (TableState.program). Программа, как «Микс», переписывает settings.game и settings.limit: колода, правила и лимит
// следующей раздачи идут за ними сами. Колоду сервер тасует по настройкам до раздачи, поэтому игра следующей
// раздачи стоит в них заранее — alignProgram после каждой перемены стола. Чистые функции; зовёт их table.ts
import { cardsNeeded, deckFor, GAMES, shuffle, type GameId, type Limit } from './game'
import { isOwnGameId, SEATS_MAX, seatsFor, type OwnGame, type TableGameId } from './ownGame'
import type { Settings, TableState } from './table'
import type { RandomBytes } from './tokens'

// Строка набора: встроенная игра со своим лимитом (правила — как у стола, limitFor) или своя игра стола — её лимит
// из описания
export type ProgramLine = { game: TableGameId; limit?: Limit }

// Когда менять: orbit — «по кругу» (столько раздач, скольких сдали в первой раздаче игры), hands — каждые every
// раздач, minutes — каждые every минут
export type ProgramChange = 'orbit' | 'hands' | 'minutes'

export type Program = {
  games: ProgramLine[] // PROGRAM_GAMES_MIN…PROGRAM_GAMES_MAX, без точных повторов
  change: ProgramChange
  every?: number // у hands и minutes — сколько; у orbit не смотрится
  order: 'list' | 'random' // по списку или каждый проход набора заново перемешан
}

export const PROGRAM_GAMES_MIN = 2
export const PROGRAM_GAMES_MAX = 10
export const PROGRAM_HANDS_MAX = 50
export const PROGRAM_MINUTES_MIN = 5
export const PROGRAM_MINUTES_MAX = 120

// Место в программе: проход набора (с 1), его порядок (номера строк games) и которая по счёту в нём игра (с 0).
// since и orbit появляются с первой раздачей игры — до неё полей нет, игра ещё не начата
export type ProgramSpot = {
  pass: number
  order: number[]
  at: number
  played: number // сыграно раздач этой игры
  since?: number // начало первой раздачи, мс; «Перерыв» сдвигает его вперёд — на нём время не идёт
  orbit?: number // «по кругу»: скольких сдали в первой раздаче — столько раздач и играть
}

// Где стоит программа — у стола и у всех телефонов. Само место — игра, которую сдают сейчас или сдадут следующей
export type ProgramState = ProgramSpot & {
  step: number // номер шага, растёт с каждой сменой места: «Пропустить» и «Остаться» с чужим номером ничего не меняют
  next: number // номер строки games, что дальше, — при нынешнем числе игроков
  seed: number // случайность порядка — время создания стола: порядок игр не тайна, с колодой раздачи не связан
  hold?: true // «Остаться на этой игре»: по сроку не меняется
  skip?: true // «Пропустить игру» во время раздачи — сменится после неё
  pausedAt?: number // идёт «Перерыв» — с этого мгновения
  // Чья очередь на деле, когда следующей сдадут другую игру: эта не вмещает игроков. Ушёл лишний до начала раздачи —
  // она снова на месте со своим счётом; раздача началась — поля нет, до следующего прохода её не будет.
  // at может стоять за концом прохода: порядок нового складывается только к раздаче, по тогдашнему числу игроков
  back?: ProgramSpot
}

// Сколько мест вмещает строка набора
export function lineSeats(line: ProgramLine, games: OwnGame[] = []): number {
  if (isOwnGameId(line.game)) {
    const own = games.find((g) => g.id === line.game)
    return own ? seatsFor(own) : 0
  }
  const game = GAMES[line.game]
  let n = SEATS_MAX
  while (n > 0 && cardsNeeded(game, n) > deckFor(game).length) n--
  return n
}

// Настройки стола с игрой строки: лимит — строки, не задан — поля нет (как у стола без него)
export function lineSettings(settings: Settings, line: ProgramLine): Settings {
  if (settings.game === line.game && settings.limit === line.limit) return settings
  const s: Settings = { ...settings, game: line.game }
  if (line.limit === undefined) delete s.limit
  else s.limit = line.limit
  return s
}

const FIELDS = ['games', 'change', 'every', 'order']
const LINE_FIELDS = ['game', 'limit']
const LIMITS: unknown[] = ['nolimit', 'pot', 'fixed'] satisfies Limit[]
const NAMES: Record<GameId, string> = { holdem: 'холдем', omaha: 'омаха', shortdeck: 'шорт-дек' }

// Почему программа не годится — строкой для человека; годится — null. Свои игры стола уже проверены. limitOf — лимит,
// с которым игра пойдёт на деле (limitFor стола): «холдем» и «холдем, пот-лимит» — одна и та же строка
export function programError(s: Settings, limitOf: (s: Settings) => Limit): string | null {
  const p: unknown = s.program
  if (!isRecord(p) || Object.keys(p).some((k) => !FIELDS.includes(k))) return 'Программа вечера — игры, когда менять и порядок'
  if (s.cards !== 'phones') return 'Программа вечера — только с картами на телефонах'
  if (s.mix) return 'Программа вечера и «Микс» — что-то одно'
  const lines = p.games
  if (!Array.isArray(lines) || lines.length < PROGRAM_GAMES_MIN || lines.length > PROGRAM_GAMES_MAX) {
    return `Программа вечера: игр — от ${PROGRAM_GAMES_MIN} до ${PROGRAM_GAMES_MAX}`
  }
  const seen = new Set<string>()
  let seats = 0
  for (const line of lines as unknown[]) {
    if (!isRecord(line) || Object.keys(line).some((k) => !LINE_FIELDS.includes(k))) return 'Программа вечера: у каждой строки — игра и лимит'
    const own = isOwnGameId(line.game) ? s.games?.find((g) => g.id === line.game) : undefined
    if (isOwnGameId(line.game)) {
      if (!own) return 'Программа вечера: такой своей игры за этим столом нет'
    } else if (typeof line.game !== 'string' || !Object.hasOwn(GAMES, line.game)) return 'Программа вечера: игра — холдем, омаха, шорт-дек или своя'
    if (line.limit !== undefined && !LIMITS.includes(line.limit)) return 'Программа вечера: лимит — пот-лимит, без лимита или фикс-лимит'
    const good = line as ProgramLine
    const key = `${good.game} ${limitOf(lineSettings(s, good))}`
    if (seen.has(key)) return `Программа вечера: ${own ? `„${own.name}“` : NAMES[good.game as GameId]} с тем же лимитом — дважды`
    seen.add(key)
    seats = Math.max(seats, lineSeats(good, s.games))
  }
  if (p.change === 'hands') {
    if (!isIntIn(p.every, 1, PROGRAM_HANDS_MAX)) return `Программа вечера: менять каждые 1–${PROGRAM_HANDS_MAX} раздач`
  } else if (p.change === 'minutes') {
    if (!isIntIn(p.every, PROGRAM_MINUTES_MIN, PROGRAM_MINUTES_MAX)) {
      return `Программа вечера: менять каждые ${PROGRAM_MINUTES_MIN}–${PROGRAM_MINUTES_MAX} минут`
    }
  } else if (p.change !== 'orbit') return 'Программа вечера: менять — по кругу, каждые N раздач или каждые N минут'
  if (p.order !== 'list' && p.order !== 'random') return 'Программа вечера: порядок — по списку или случайный'
  if (seats < s.maxSeats) return `Программа вечера: ни одна игра не вмещает ${s.maxSeats} игроков — больше всего мест ${seats}`
  return null
}

// Программа нового стола — на первой игре первого прохода; игру в настройки ставит alignProgram
export function newProgram(p: Program, now: number): ProgramState {
  const order = passOrder(p, now, 1, null, () => true)
  return { pass: 1, order, at: 0, played: 0, step: 1, next: order[1], seed: now }
}

// Игра следующей раздачи — в настройки стола: та, чья очередь, а не вмещает всех, кого могут сдать, — ближайшая
// подходящая. Во время раздачи игра не трогается, пересчитывается только «что дальше». Повторный вызов ничего не
// меняет. Программы нет — ничего
export function alignProgram(table: TableState): void {
  const p = table.settings.program
  let s = table.program
  if (!p || !s) return
  const count = mayBeDealt(table)
  const fits = (i: number) => lineSeats(p.games[i], table.settings.games) >= count
  if (!table.hand) {
    const due = s.back ?? s
    const spot = pick(p, s.seed, due, fits)
    const moved = spot.pass !== s.pass || spot.at !== s.at || lineOf(spot) !== lineOf(s)
    s = {
      ...spotOf(spot),
      step: moved ? s.step + 1 : s.step,
      next: s.next,
      seed: s.seed,
      ...(s.hold ? { hold: true as const } : {}),
      ...(s.pausedAt !== undefined ? { pausedAt: s.pausedAt } : {}),
      ...(spot !== due ? { back: spotOf(due) } : {}),
    }
    table.program = s
    table.settings = lineSettings(table.settings, p.games[lineOf(s)])
  }
  s.next = lineOf(pick(p, s.seed, after(s), fits))
}

// Раздача началась, сдали dealt: пропущенные до неё игры ушли из прохода; первая раздача игры — срок пошёл
export function programHandStarted(table: TableState, dealt: number, now: number): void {
  const s = table.program
  if (!s) return
  delete s.back
  if (s.since !== undefined) return
  s.since = now
  if (table.settings.program?.change === 'orbit') s.orbit = dealt
}

// Раздача окончена: отмечено «Пропустить» или вышел срок, а «Остаться» не стоит, — очередь следующей игры. Саму игру
// ставит alignProgram
export function programHandEnded(table: TableState, now: number): void {
  const p = table.settings.program
  const s = table.program
  if (!p || !s) return
  s.played++
  if (s.skip || (!s.hold && termOver(p, s, s, now))) s.back = after(s)
  delete s.skip
}

// «Перерыв» и «Продолжить» (и по расписанию турнира): время игры стоит
export function pauseProgram(table: TableState, paused: boolean, now: number): void {
  const s = table.program
  if (!s) return
  if (paused) {
    s.pausedAt = now
    return
  }
  if (s.pausedAt === undefined) return
  for (const spot of [s, s.back]) if (spot?.since !== undefined) spot.since += now - s.pausedAt
  delete s.pausedAt
}

export const NO_PROGRAM = 'Программы вечера за этим столом нет'
const UNKNOWN = 'Неизвестное сообщение — обновите приложение'

// «Пропустить игру»: между раздачами — очередь следующей сразу; во время раздачи — отметка (on) или снять её. step — шаг,
// который ведущий видел: он уже другой — ничего, поэтому двойное касание двух игр не пропустит
export function skipGame(table: TableState, step: unknown, on: unknown): string | null {
  const s = table.program
  if (!s) return NO_PROGRAM
  if (typeof step !== 'number' || typeof on !== 'boolean') return UNKNOWN
  if (step !== s.step) return null
  if (!table.hand) {
    if (on) s.back = after(s)
  } else if (on) s.skip = true
  else delete s.skip
  return null
}

// «Остаться на этой игре» (on) и «Продолжить программу»: продолжили между раздачами, а срок уже вышел, — очередь
// следующей игры сразу; во время раздачи — решит её конец. step — как у skipGame
export function holdGame(table: TableState, step: unknown, on: unknown, now: number): string | null {
  const p = table.settings.program
  const s = table.program
  if (!p || !s) return NO_PROGRAM
  if (typeof step !== 'number' || typeof on !== 'boolean') return UNKNOWN
  if (step !== s.step) return null
  if (on) s.hold = true
  else if (s.hold) {
    delete s.hold
    const due = s.back ?? s
    if (!table.hand && termOver(p, s, due, now)) s.back = after(due)
  }
  return null
}

// Кого могут сдать в следующей раздаче, какая бы игра ни выпала: с фишками и не пропускают, и «ждущие свой BB» — любому из
// них BB может выпасть, а в игре без блайндов они в раздаче сразу; турнир — все с фишками
export function mayBeDealt(table: TableState): number {
  const tournament = table.settings.format === 'tournament'
  return table.players.filter((p) => p.chips > 0 && (tournament || !p.sittingOut || p.waitBB === true)).length
}

function lineOf(spot: ProgramSpot): number {
  return spot.order[spot.at]
}

function spotOf({ pass, order, at, played, since, orbit }: ProgramSpot): ProgramSpot {
  return { pass, order, at, played, ...(since !== undefined ? { since } : {}), ...(orbit !== undefined ? { orbit } : {}) }
}

// Очередь — за местом spot; оно последнее в проходе — за его концом
function after(spot: ProgramSpot): ProgramSpot {
  return { pass: spot.pass, order: spot.order, at: spot.at + 1, played: 0 }
}

// Срок игры вышел; ещё не начата — нет
function termOver(p: Program, s: ProgramState, spot: ProgramSpot, now: number): boolean {
  if (spot.since === undefined) return false
  if (p.change === 'minutes') return (s.pausedAt ?? now) - spot.since >= (p.every as number) * 60_000
  return spot.played >= ((p.change === 'orbit' ? spot.orbit : p.every) as number)
}

// Ближайшая подходящая от места due: сначала до конца прохода, затем — с начала нового. Хоть одна подходит всегда:
// какая-то игра набора вмещает все места стола (programError). Подходит сама due — она же и возвращается
function pick(p: Program, seed: number, due: ProgramSpot, fits: (line: number) => boolean): ProgramSpot {
  for (let at = due.at; at < due.order.length; at++) {
    if (fits(due.order[at])) return at === due.at ? due : { pass: due.pass, order: due.order, at, played: 0 }
  }
  // Последняя игра прохода — начатая due или та, что стояла перед ней
  const last = due.order[due.since !== undefined ? due.at : due.at - 1]
  const order = passOrder(p, seed, due.pass + 1, last, fits)
  return { pass: due.pass + 1, order, at: order.findIndex(fits), played: 0 }
}

// Порядок прохода. Случайный — свой у каждого прохода: первой — не последняя игра прошлого (last), и не она же первой из
// подходящих, если подходит хоть одна другая
function passOrder(p: Program, seed: number, pass: number, last: number | null, fits: (line: number) => boolean): number[] {
  const list = p.games.map((_, i) => i)
  if (p.order === 'list') return list
  const random = seededBytes(seed, pass)
  const others = list.some((i) => i !== last && fits(i))
  for (;;) {
    const order = shuffle(list, random)
    if (order[0] !== last && !(others && order.find(fits) === last)) return order
  }
}

// Повторяемая случайность (mulberry32) — только для порядка игр
function seededBytes(seed: number, pass: number): RandomBytes {
  let a = ((seed % 0x1_0000_0000) + Math.imul(pass, 0x9e3779b1)) | 0
  return (bytes) => {
    for (let i = 0; i < bytes.length; i++) {
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      bytes[i] = (t ^ (t >>> 14)) >>> 24
    }
    return bytes
  }
}

function isIntIn(x: unknown, min: number, max: number): boolean {
  return typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
