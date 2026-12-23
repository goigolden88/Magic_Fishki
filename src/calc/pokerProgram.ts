// «Программа вечера» на экране стола (#422, Р-153): строка под блайндами — во что играем, сколько осталось и что дальше,
// подпись о пропущенных играх и кнопки ведущего. Правила смены — в src/poker/program.ts, здесь — только слова
import { isOwnGameId } from '../poker/ownGame'
import { lineSeats, lineSettings, mayBeDealt, type ProgramLine, type ProgramState } from '../poker/program'
import { limitFor, type TableState } from '../poker/table'
import { pluralForm } from './format'
import { limitText } from './ownGameForm'
import { GAME_CHOICES } from './quickRoom'

export type ProgramView = {
  line: string // «Сейчас Razz · ещё 4 раздачи · дальше 7-Card Stud»
  isNew: boolean // игра сменилась: перед её первой раздачей и всю её — строка выделена
  skipped: string | null // какие игры пропущены из-за числа игроков — до конца первой раздачи новой
  // Кнопки ведущего: step — шаг программы, который он видит; skip — отмечено ли «Пропустить» на конец раздачи (null —
  // между раздачами: смена сразу, отмечать нечего); hold — включено «Остаться на этой игре». Не ведущему — null
  host: { step: number; skip: boolean | null; hold: boolean } | null
}

// Подпись о пропущенных играх и шаг программы, к которому она относится. С началом раздачи стол пропущенных уже не
// помнит (ProgramState.back снят), поэтому до конца первой раздачи подпись держит телефон — keepSkipped
export type SkippedNote = { step: number; text: string | null }

const MINUTE = 60_000

// null — программы у стола нет или турнир окончен
export function programView(table: TableState, me: string, now: number, note: SkippedNote | null): ProgramView | null {
  const p = table.settings.program
  const s = table.program
  if (!p || !s || typeof table.tournament?.endedAt === 'number') return null
  const at = s.order[s.at]
  const isNew = newGame(table, p.games[at], s)
  const name = lineName(table, at)
  const parts = [isNew ? `Новая игра: ${name}` : `Сейчас ${name}`]
  const next = s.next === at ? `дальше снова ${name}` : `дальше ${lineName(table, s.next)}`
  if (s.skip) parts.push('сменится после этой раздачи', next)
  else if (s.hold) parts.push('ведущий оставил игру')
  else parts.push(leftText(table, s, now), next)
  return {
    line: parts.join(' · '),
    isNew,
    skipped: note?.step === s.step ? note.text : null,
    host: me === table.hostId ? { step: s.step, skip: table.hand ? s.skip === true : null, hold: s.hold === true } : null,
  }
}

// Что помнить о пропущенных после нового вида стола: между раздачами — как есть сейчас; идёт первая раздача игры — что
// видели перед ней; дальше — ничего
export function keepSkipped(prev: SkippedNote | null, table: TableState): SkippedNote | null {
  const s = table.program
  if (!s) return null
  if (!table.hand) return { step: s.step, text: skippedText(table) }
  return prev?.step === s.step && s.played === 0 ? prev : null
}

// Сменилась ли игра: ещё не сыграна ни одна её раздача, а прошлая раздача стола — другой игры или с другим лимитом.
// Первая игра вечера и та же самая после пропущенных — не новые
function newGame(table: TableState, line: ProgramLine, s: ProgramState): boolean {
  const last = table.lastHand?.record
  if (!last || s.played > 0) return false
  return last.game.id !== line.game || (last.limit ?? 'nolimit') !== limitFor(lineSettings(table.settings, line))
}

// Сколько ещё играть: раздачи — вместе с идущей; срок вышел — играется последняя
function leftText(table: TableState, s: ProgramState, now: number): string {
  const p = table.settings.program
  const every = p?.every ?? 0
  const last = 'последняя раздача'
  if (p?.change === 'minutes') {
    const passed = s.since === undefined ? 0 : Math.max(0, (s.pausedAt ?? now) - s.since)
    const left = every * MINUTE - passed
    if (left <= 0) return last
    return left < MINUTE ? 'меньше минуты' : `ещё ${Math.floor(left / MINUTE)} мин`
  }
  const total = p?.change === 'orbit' ? s.orbit : every
  if (total === undefined) return 'круг'
  const left = total - s.played
  return left <= 1 ? last : `ещё ${left} ${pluralForm(left, 'раздача', 'раздачи', 'раздач')}`
}

// Название строки набора; та же игра есть в наборе ещё раз — с лимитом: «Холдем, фикс-лимит»
function lineName(table: TableState, index: number): string {
  const games = table.settings.program?.games ?? []
  const line = games[index]
  const id = line.game
  const name = isOwnGameId(id)
    ? (table.settings.games?.find((g) => g.id === id)?.name ?? 'Своя игра')
    : (GAME_CHOICES.find(([x]) => x === id)?.[1] ?? 'Холдем')
  const twice = games.filter((x) => x.game === id).length > 1
  return twice ? `${name}, ${limitText(limitFor(lineSettings(table.settings, line)))}` : name
}

// «Razz и 7-Card Stud пропущены: они до 7 игроков, а за столом 8»; мест у них поровну нет — у каждой своё
function skippedText(table: TableState): string | null {
  const lines = skippedLines(table.program)
  if (lines.length === 0) return null
  const games = table.settings.program?.games ?? []
  const seats = lines.map((i) => lineSeats(games[i], table.settings.games))
  const names = lines.map((i) => lineName(table, i))
  const at = `а за столом ${mayBeDealt(table)}`
  if (seats.some((n) => n !== seats[0])) return `Пропущены: ${names.map((name, k) => `${name} — ${upTo(seats[k])}`).join(', ')}, ${at}`
  if (names.length === 1) return `Игра ${names[0]} пропущена: она ${upTo(seats[0])}, ${at}`
  return `${names.slice(0, -1).join(', ')} и ${names[names.length - 1]} пропущены: они ${upTo(seats[0])}, ${at}`
}

const upTo = (seats: number) => `до ${seats} ${pluralForm(seats, 'игрока', 'игроков', 'игроков')}`

// Строки набора между той, чья очередь (back), и той, что сдадут: за концом прохода — ещё и начало нового
function skippedLines(s: ProgramState | undefined): number[] {
  const due = s?.back
  if (!s || !due) return []
  const list = due.pass === s.pass ? due.order.slice(due.at, s.at) : [...due.order.slice(due.at), ...s.order.slice(0, s.at)]
  return [...new Set(list)]
}
