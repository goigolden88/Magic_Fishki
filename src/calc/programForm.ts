// «Программа вечера» в форме комнаты и в «Быстрой комнате» (#423, Р-158): готовые наборы, свой набор, подписи и разбор.
// Строка набора — ссылка (ProgramLine стола): встроенная игра с лимитом, id своей игры телефона или постоянный id игры
// готового набора. Описания подставляются при создании комнаты (programSettings): поправили свою игру — уйдёт новая.
// Правила смены — src/poker/program.ts, слова за столом — pokerProgram.ts
import { noBoardGame, type GameId, type Limit } from '../poker/game'
import { boardsOfOwn, isOwnGameId, OWN_GAMES_MAX, ownGameDef, type OwnGame, type OwnGameId } from '../poker/ownGame'
import {
  lineSeats,
  PROGRAM_GAMES_MAX,
  PROGRAM_GAMES_MIN,
  PROGRAM_HANDS_MAX,
  PROGRAM_MINUTES_MAX,
  PROGRAM_MINUTES_MIN,
  programError,
  type Program,
  type ProgramChange,
  type ProgramLine,
} from '../poker/program'
import { DEFAULT_SETTINGS, limitFor, type Settings } from '../poker/table'
import { everyText } from './bombPot'
import { parseChips, pluralForm } from './format'
import { limitText, OWN_PRESETS, ownGameOf, withBringIn, withLimit, type OwnGameForm } from './ownGameForm'

// Встроенные игры с каждым своим лимитом. У холдема и шорт-дека без лимита поля нет — как в настройках стола
const BUILT_IN: { line: ProgramLine & { game: GameId }; name: string; limit: Limit }[] = [
  { line: { game: 'holdem' }, name: 'Холдем', limit: 'nolimit' },
  { line: { game: 'holdem', limit: 'fixed' }, name: 'Холдем', limit: 'fixed' },
  { line: { game: 'omaha', limit: 'pot' }, name: 'Омаха', limit: 'pot' },
  { line: { game: 'omaha', limit: 'nolimit' }, name: 'Омаха', limit: 'nolimit' },
  { line: { game: 'omaha', limit: 'fixed' }, name: 'Омаха', limit: 'fixed' },
  { line: { game: 'shortdeck' }, name: 'Шорт-дек', limit: 'nolimit' },
]

// Игры готовых наборов — из готовых игр редактора, но со своими отличиями: стады — как в казино, с bring-in, «Омаха
// хай/лоу» — с фикс-лимитом. В «Своих играх» их нет. id постоянные: игра в двух местах — одно описание за столом
const preset = (name: string): OwnGameForm => (OWN_PRESETS.find((p) => p.form.name === name) ?? OWN_PRESETS[0]).form
const stud = (name: string): OwnGameForm => withBringIn(preset(name), true)

const OMAHA_8 = ownGameOf({ ...withLimit(preset('Омаха хай/лоу'), 'fixed'), name: 'Омаха хай/лоу (фикс)' }, 'own-set-omaha8')
const RAZZ = ownGameOf(stud('Razz'), 'own-set-razz')
const STUD = ownGameOf(stud('7-Card Stud'), 'own-set-stud')
const STUD_8 = ownGameOf(stud('Stud хай/лоу'), 'own-set-stud8')
const TRIPLE_DRAW = ownGameOf(preset('2-7 Triple Draw'), 'own-set-27td')

export const SET_GAMES: OwnGame[] = [OMAHA_8, RAZZ, STUD, STUD_8, TRIPLE_DRAW]

const HOLDEM_FIXED: ProgramLine = { game: 'holdem', limit: 'fixed' }
const lineOf = (game: OwnGame): ProgramLine => ({ game: game.id })

// Готовые наборы кнопками; первый — сначала
export const PROGRAM_SETS: { name: string; games: ProgramLine[] }[] = [
  { name: 'HORSE', games: [HOLDEM_FIXED, ...[OMAHA_8, RAZZ, STUD, STUD_8].map(lineOf)] },
  {
    name: '8 игр',
    games: [lineOf(TRIPLE_DRAW), HOLDEM_FIXED, ...[OMAHA_8, RAZZ, STUD, STUD_8].map(lineOf), { game: 'holdem' }, { game: 'omaha', limit: 'pot' }],
  },
]

export const PROGRAM_OWN_NAME = 'Свой'

const lineKey = (line: ProgramLine): string => `${line.game} ${line.limit ?? ''}`
const sameLines = (a: ProgramLine[], b: ProgramLine[]) => a.length === b.length && a.every((x, i) => lineKey(x) === lineKey(b[i]))

// Название набора: тот же, что готовый, и в том же порядке — его имя, иначе «Свой»
export function programName(games: ProgramLine[]): string {
  return PROGRAM_SETS.find((s) => sameLines(s.games, games))?.name ?? PROGRAM_OWN_NAME
}

// Форма: числа — строками, как их набрал ведущий. Выключили — набор помнится, пока форма открыта
export type ProgramForm = {
  on: boolean
  games: ProgramLine[]
  change: ProgramChange
  hands: string
  minutes: string
  order: Program['order']
}

export const PROGRAM_HANDS_DEFAULT = 8
export const PROGRAM_MINUTES_DEFAULT = 20

export const PROGRAM_CHANGE_CHOICES: [ProgramChange, string][] = [
  ['orbit', 'По кругу'],
  ['hands', 'Каждые N раздач'],
  ['minutes', 'Каждые N минут'],
]

export const PROGRAM_ORDER_CHOICES: [Program['order'], string][] = [
  ['list', 'По списку'],
  ['random', 'Случайный'],
]

export function programFormOf(p: Program | null | undefined): ProgramForm {
  return {
    on: Boolean(p),
    games: p?.games ?? PROGRAM_SETS[0].games,
    change: p?.change ?? 'orbit',
    hands: String((p?.change === 'hands' && p.every) || PROGRAM_HANDS_DEFAULT),
    minutes: String((p?.change === 'minutes' && p.every) || PROGRAM_MINUTES_DEFAULT),
    order: p?.order ?? 'list',
  }
}

// Строка набора на экране. mine — своя игра этого телефона
export type ProgramRow = { line: ProgramLine; name: string; limit: Limit; seats: number; game: OwnGame | null; mine: boolean }

function ownRow(game: OwnGame, mine: boolean): ProgramRow {
  return { line: lineOf(game), name: game.name, limit: game.limit, seats: lineSeats(lineOf(game), [game]), game, mine }
}

const builtInRow = ({ line, name, limit }: (typeof BUILT_IN)[number]): ProgramRow => ({ line, name, limit, seats: lineSeats(line), game: null, mine: false })

// Набор с описаниями: свои игры — какие они сейчас на телефоне (own); которых там уже нет — выпали
export function programRows(games: ProgramLine[], own: OwnGame[]): ProgramRow[] {
  return games.flatMap((line) => {
    if (!isOwnGameId(line.game)) {
      const found = BUILT_IN.find((b) => lineKey(b.line) === lineKey(line))
      return found ? [builtInRow(found)] : []
    }
    const ready = SET_GAMES.find((g) => g.id === line.game)
    const game = ready ?? own.find((g) => g.id === line.game)
    return game ? [ownRow(game, !ready)] : []
  })
}

// Набор без выпавших игр
export function liveLines(games: ProgramLine[], own: OwnGame[]): ProgramLine[] {
  return programRows(games, own).map((r) => r.line)
}

// Настройки стола с программой: первая игра набора, описания своих и готовых, места. Мест — обычное число, а если игры
// набора тесные все — сколько у самой вместительной. Игр осталось меньше двух — null: комната будет с обычной игрой
export function programSettings(p: Program, own: OwnGame[]): Partial<Settings> | null {
  const rows = programRows(p.games, own)
  if (rows.length < PROGRAM_GAMES_MIN) return null
  const games = rows.flatMap((r) => r.game ?? [])
  return {
    ...rows[0].line,
    ...(games.length > 0 ? { games } : {}),
    maxSeats: programSeats(rows),
    program: { ...p, games: rows.map((r) => r.line) },
  }
}

export function programSeats(rows: ProgramRow[]): number {
  return Math.min(DEFAULT_SETTINGS.maxSeats, Math.max(...rows.map((r) => r.seats)))
}

// Разбор формы: выключена — null; не годится — строка под полями: своя о числе игр, остальное — как скажет стол
export function programOf(form: ProgramForm, own: OwnGame[]): { ok: true; program: Program | null } | { ok: false; error: string } {
  if (!form.on) return { ok: true, program: null }
  const games = liveLines(form.games, own)
  if (games.length < PROGRAM_GAMES_MIN) return { ok: false, error: PROGRAM_FEW }
  const every = form.change === 'orbit' ? {} : { every: parseChips(form.change === 'hands' ? form.hands : form.minutes) ?? 0 }
  const program: Program = { games, change: form.change, ...every, order: form.order }
  const error = programError({ ...DEFAULT_SETTINGS, cards: 'phones', ...programSettings(program, own) }, limitFor)
  return error === null ? { ok: true, program } : { ok: false, error }
}

// Правка набора: на delta строк вниз (−1 — выше), убрать
export function moveLine(games: ProgramLine[], index: number, delta: number): ProgramLine[] {
  const to = index + delta
  if (to < 0 || to >= games.length) return games
  const next = [...games]
  next.splice(to, 0, ...next.splice(index, 1))
  return next
}

export function removeLine(games: ProgramLine[], index: number): ProgramLine[] {
  return games.filter((_, i) => i !== index)
}

// «Добавить игру» — группами: встроенные с каждым лимитом, игры готовых наборов, свои игры телефона. off — нельзя: уже в
// наборе, в наборе PROGRAM_GAMES_MAX игр или описаний уже OWN_GAMES_MAX
export type ProgramOption = { row: ProgramRow; off: boolean }

export function programOptions(games: ProgramLine[], own: OwnGame[]): [string, ProgramOption[]][] {
  const inSet = new Set(games.map(lineKey))
  const full = games.length >= PROGRAM_GAMES_MAX
  const ownFull = ownCount(games) >= OWN_GAMES_MAX
  const option = (row: ProgramRow): ProgramOption => ({ row, off: full || inSet.has(lineKey(row.line)) || (row.game !== null && ownFull) })
  const groups: [string, ProgramOption[]][] = [
    ['Встроенные', BUILT_IN.map((b) => option(builtInRow(b)))],
    ['Из готовых наборов', SET_GAMES.map((g) => option(ownRow(g, false)))],
    ['Свои игры', own.map((g) => option(ownRow(g, true)))],
  ]
  return groups.filter(([, list]) => list.length > 0)
}

function ownCount(games: ProgramLine[]): number {
  return new Set(games.map((l) => l.game).filter(isOwnGameId)).size
}

// Меньше двух игр — «Создать» неактивна, строка — почему
export const PROGRAM_FEW = `В программе — от ${PROGRAM_GAMES_MIN} до ${PROGRAM_GAMES_MAX} игр: добавьте ещё`

// Почему больше не добавить; можно — null
export function programFullNote(games: ProgramLine[]): string | null {
  if (games.length >= PROGRAM_GAMES_MAX) return `Больше не добавить: в программе — до ${PROGRAM_GAMES_MAX} игр`
  if (ownCount(games) >= OWN_GAMES_MAX) return `Своих игр и игр готовых наборов вместе — до ${OWN_GAMES_MAX}: больше стол не берёт. Встроенную добавить можно`
  return null
}

// Своих игр из набора больше нет на телефоне: «Из набора выпала 1 игра — её больше нет в «Своих играх»»; все на месте — null
export function programGoneNote(games: ProgramLine[], own: OwnGame[]): string | null {
  const gone = games.length - programRows(games, own).length
  if (gone === 0) return null
  const what = `${pluralForm(gone, 'выпала', 'выпали', 'выпало')} ${gone} ${pluralForm(gone, 'игра', 'игры', 'игр')}`
  return `Из набора ${what} — ${gone === 1 ? 'её' : 'их'} больше нет в «Своих играх» этого телефона`
}

const upTo = (seats: number) => `до ${seats} ${pluralForm(seats, 'игрока', 'игроков', 'игроков')}`

// Подписи о местах: «Razz, 7-Card Stud, Stud хай/лоу — до 7 игроков: сядет больше — пропустятся» — своя у каждого числа
// мест; все игры тесные — «За столом не больше 7 мест: …»
export function programSeatsNotes(rows: ProgramRow[]): string[] {
  if (rows.length === 0) return []
  const seats = programSeats(rows)
  const tight = rows.filter((r) => r.seats < seats)
  const notes = [...new Set(tight.map((r) => r.seats))].map((n) => {
    const names = tight.filter((r) => r.seats === n).map((r) => r.name)
    return `${names.join(', ')} — ${upTo(n)}: сядет больше — ${names.length === 1 ? 'пропустится' : 'пропустятся'}`
  })
  if (seats < DEFAULT_SETTINGS.maxSeats) notes.push(`За столом не больше ${seats} мест: больше не вмещает ни одна игра набора`)
  return notes
}

// «фикс-лимит · до 7 игроков», у своей — «фикс-лимит · до 7 игроков · своя игра»
export function programRowText(r: ProgramRow): string {
  return [limitText(r.limit), upTo(r.seats), ...(r.mine ? ['своя игра'] : [])].join(' · ')
}

// Есть ли в наборе игра с несколькими бордами: прогона в ней нет
export function programHasBoards(rows: ProgramRow[]): boolean {
  return rows.some((r) => r.game !== null && boardsOfOwn(r.game) > 1)
}

// Есть ли в наборе игра без общих карт (#441: стад, дро): прогона в ней тоже нет
export function programHasNoBoard(rows: ProgramRow[]): boolean {
  return rows.some((r) => r.game !== null && noBoardGame(ownGameDef(r.game)))
}

// Подпись под «Менять игру» и «Порядок»
export function programChangeHint(change: ProgramChange): string {
  if (change === 'orbit') return 'Каждую игру — столько раздач, скольких сдали в её первой раздаче: кнопка D обойдёт стол.'
  if (change === 'hands') return `От 1 до ${PROGRAM_HANDS_MAX} раздач каждой игры.`
  return `От ${PROGRAM_MINUTES_MIN} до ${PROGRAM_MINUTES_MAX} минут на игру; вышли посреди раздачи — игра сменится после неё.`
}

export function programOrderHint(order: Program['order']): string {
  return order === 'list' ? 'Игры — сверху вниз, после последней — снова первая.' : 'Каждый проход набора — в новом порядке; каждая игра в нём — один раз.'
}

// «Микс» и программа — одно из двух; само ничего не выключается
export const PROGRAM_NOT_WITH_MIX = 'Вместе с «Миксом» нельзя: снимите «Батон предлагает игру перед раздачей» — и включайте программу.'
export const MIX_NOT_WITH_PROGRAM = 'Вместе с «Программой вечера» нельзя: игры и так сменяются сами.'

// «HORSE, по кругу», «Свой набор: 4 игры, каждые 20 мин» — в строке под «Быстрой комнатой»
export function programLineText(p: Program): string {
  const name = programName(p.games)
  const n = p.games.length
  const set = name === PROGRAM_OWN_NAME ? `Свой набор: ${n} ${pluralForm(n, 'игра', 'игры', 'игр')}` : name
  const when = p.change === 'orbit' ? 'по кругу' : p.change === 'hands' ? everyText(p.every ?? 1) : `каждые ${p.every} мин`
  return `${set}, ${when}`
}

const FIELDS = ['games', 'change', 'every', 'order']

// Из памяти телефона или копии; не похоже — null, «программы нет». Своей игры может уже не быть на телефоне — ссылка
// остаётся: выпадет при создании, и форма это скажет
export function parseProgram(raw: unknown): Program | null {
  if (!isRecord(raw) || Object.keys(raw).some((k) => !FIELDS.includes(k))) return null
  const { games: list, change, every, order } = raw
  if (!Array.isArray(list) || list.length < PROGRAM_GAMES_MIN || list.length > PROGRAM_GAMES_MAX) return null
  const games = list.map(parseLine)
  if (!games.every((l) => l !== null)) return null
  if (new Set(games.map(lineKey)).size !== games.length || ownCount(games) > OWN_GAMES_MAX) return null
  if (order !== 'list' && order !== 'random') return null
  if (change === 'orbit') return { games, change, order }
  if (change !== 'hands' && change !== 'minutes') return null
  const [min, max] = change === 'hands' ? [1, PROGRAM_HANDS_MAX] : [PROGRAM_MINUTES_MIN, PROGRAM_MINUTES_MAX]
  if (typeof every !== 'number' || !Number.isInteger(every) || every < min || every > max) return null
  return { games, change, every, order }
}

function parseLine(raw: unknown): ProgramLine | null {
  if (!isRecord(raw)) return null
  if (isOwnGameId(raw.game)) return { game: raw.game as OwnGameId }
  return BUILT_IN.find((b) => b.line.game === raw.game && b.line.limit === raw.limit)?.line ?? null
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
