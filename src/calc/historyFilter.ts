// Сортировка и отбор в «Истории раздач» (#294), как в покер-румах: итог в плюс или в минус, моя рука
// диапазоном (как в чартах, parseRange), позиция, до какой улицы дошла, было ли вскрытие; сортировка —
// новые, старые, по выигрышу, по проигрышу, по банку. Только экран: выбор живёт, пока открыт список,
// в хранилище, копию и синхронизацию не идёт; в записи раздачи нового поля нет — всё считается по ней.
// Чего у записи нет (меня нет в раздаче, итог неизвестен, живые карты — нет стола и вскрытия), то отбор
// по этому признаку раздачу не берёт; остальные признаки работают
import { noBoardGame, type GameDef } from '../poker/game'
import { ALL_STREETS, HOLDEM_STREETS, type Street } from '../poker/hand'
import type { HistoryHand } from '../poker/history'
import type { SavedHand } from './evenings'
import { boardAtOf, streetOpen } from './handText'
import { handClass } from './botRanges'
import { classIndex, parseRange } from './rangeText'
import { historyList, STAGE_LABELS, streetLabel, type HistoryItem } from './pokerView'

// Строка списка и признаки отбора: банк — всё, что разыграно (сумма банков); улица — до какой дошла
// (по картам стола; живые карты — null); вскрытие — дошёл ли кто-то до него (живые карты — null); game — описание игры
// раздачи: по нему слова улиц (streetPick); записи нет — null
export type HistoryRow = HistoryItem & { pot: number; street: Street | null; showdown: boolean | null; game: GameDef | null }

export type HistorySort = 'new' | 'old' | 'won' | 'lost' | 'pot'

export type HistoryPick = {
  sort: HistorySort
  result: 'all' | 'plus' | 'minus'
  range: string // пусто — без отбора по руке
  position: string | null
  street: Street | null
  showdown: 'all' | 'yes' | 'no'
}

export const NO_PICK: HistoryPick = { sort: 'new', result: 'all', range: '', position: null, street: null, showdown: 'all' }

export const SORT_LABELS: Record<HistorySort, string> = {
  new: 'Новые',
  old: 'Старые',
  won: 'По выигрышу',
  lost: 'По проигрышу',
  pot: 'По банку',
}

// Порядок позиций в выборе — от кнопки по кругу, как подписи мест (positionLabels)
const POSITION_ORDER = ['BTN', 'BTN/SB', 'SB', 'BB', 'UTG', 'UTG+1', 'UTG+2', 'UTG+3', 'MP', 'LJ', 'HJ', 'CO']

// До какой улицы дошла: последняя, к которой на столе хватает карт (своя игра, #224 — по её кругам); круг без новых
// карт (Р-124) — если до него дошли: ходы на нём, карты дальше или вскрытие (streetOpen). Имя улицы — номер круга,
// поэтому и у игры без общих карт (#391) «Флоп» отбирает второй круг
function streetOf(h: HistoryHand): Street | null {
  const record = h.record
  if (!record || !Array.isArray(record.board)) return null
  const rounds = Array.isArray(record.game?.rounds) && record.game.rounds.length > 0 ? record.game.rounds : null
  const at = boardAtOf(rounds ?? [])
  const streets = rounds ? rounds.map((r) => r.street) : HOLDEM_STREETS
  const log = Array.isArray(record.log) ? record.log : []
  const moved = Math.max(-1, ...log.map((e) => streets.indexOf(e.street)))
  const showdown = Object.keys(record.hands ?? {}).length > 0
  let reached: Street = 'preflop'
  streets.forEach((s, i) => {
    if (streetOpen(streets, at, i, record.board.length, showdown ? streets.length : moved)) reached = s
  })
  return reached
}

// Список истории с признаками отбора — новые сверху, как historyList
export function historyRows(hands: SavedHand[]): HistoryRow[] {
  const byNumber = new Map(hands.map((s) => [s.hand.number, s.hand]))
  return historyList(hands).map((item) => {
    const h = byNumber.get(item.number)
    const record = h?.record
    return {
      ...item,
      pot: (h?.pots ?? []).reduce((sum, p) => sum + p.amount, 0),
      street: h ? streetOf(h) : null,
      showdown: record ? Object.keys(record.hands ?? {}).length > 0 : null,
      game: record?.game ?? null,
    }
  })
}

// Что можно выбрать в этом списке: отбор по руке — если есть мои руки из двух карт (омаха и свои игры
// с другим числом карт — нет); итог и позиции — если я был в раздачах; улицы и вскрытие — если есть записи с картами;
// fifth (#391) — до пятого круга дошла хоть одна раздача: он бывает только у своих игр; нет таких — поля нет
export type PickOptions = { range: boolean; result: boolean; positions: string[]; streets: boolean; showdown: boolean; fifth?: true }

export function pickOptions(rows: HistoryRow[]): PickOptions {
  const positions = [...new Set(rows.flatMap((r) => (r.mine?.position ? [r.mine.position] : [])))]
  const rank = (p: string) => (POSITION_ORDER.includes(p) ? POSITION_ORDER.indexOf(p) : POSITION_ORDER.length)
  positions.sort((a, b) => rank(a) - rank(b))
  return {
    range: rows.some((r) => r.mine?.cards?.length === 2),
    result: rows.some((r) => r.mine && r.mine.net !== null),
    positions,
    streets: rows.some((r) => r.street !== null),
    ...(rows.some((r) => r.street === 'fifth') ? { fifth: true as const } : {}),
    showdown: rows.some((r) => r.showdown !== null),
  }
}

// Кнопки «Дошла до улицы» (#441, Р-161): ключ — номер круга (имя улицы), слова — streetLabel. В списке раздачи одной игры
// без общих карт (дро, стад, «Пять карт») — её круги её словами: «До обмена», «3-я улица», «Первый круг». Иначе — слова
// холдема, «Пятый круг» — только если до него доходили; note — под ними, когда в смеси есть и игра без общих карт.
// Раздачи без записи (живые карты) не считаются: улицы у них нет
export const STREETS_MIXED_NOTE = 'В дро и стаде — круг с тем же номером'

export function streetPick(rows: HistoryRow[]): { items: [Street, string][]; note: string | null } {
  const games = rows.flatMap((r) => (r.street === null ? [] : [r.game]))
  const kinds = new Map(games.map((g) => [JSON.stringify([g?.id, g?.rounds]), g]))
  const [first] = kinds.values()
  if (kinds.size === 1 && first && noBoardGame(first)) {
    return { items: first.rounds.map((r) => [r.street, streetLabel(r.street, first)]), note: null }
  }
  const streets = pickOptions(rows).fifth ? ALL_STREETS : HOLDEM_STREETS
  return { items: streets.map((s) => [s, STAGE_LABELS[s]]), note: games.some(noBoardGame) ? STREETS_MIXED_NOTE : null }
}

// Выбрано что-то, кроме обычного вида (новые сверху, без отбора)
export function isPicked(pick: HistoryPick): boolean {
  return (
    pick.sort !== NO_PICK.sort ||
    pick.result !== 'all' ||
    pick.range.trim() !== '' ||
    pick.position !== null ||
    pick.street !== null ||
    pick.showdown !== 'all'
  )
}

// Отбор и сортировка. Диапазон не разобран — ошибка (кусок, как в чартах), отбор по руке не идёт
export function pickHistory(rows: HistoryRow[], pick: HistoryPick): { rows: HistoryRow[]; rangeError: string | null } {
  let weights: number[] | null = null
  let rangeError: string | null = null
  if (pick.range.trim() !== '') {
    const parsed = parseRange(pick.range)
    if ('error' in parsed) rangeError = parsed.error
    else weights = parsed.weights
  }
  const inRange = (r: HistoryRow) => {
    const cards = r.mine?.cards
    if (!weights) return true
    if (!cards || cards.length !== 2) return false
    const k = classIndex(handClass(cards[0], cards[1]))
    return k >= 0 && weights[k] > 0
  }
  const net = (r: HistoryRow) => r.mine?.net ?? null
  const picked = rows.filter((r) => {
    if (pick.result === 'plus' && !((net(r) ?? 0) > 0)) return false
    if (pick.result === 'minus' && !((net(r) ?? 0) < 0)) return false
    if (pick.position !== null && r.mine?.position !== pick.position) return false
    if (pick.street !== null && r.street !== pick.street) return false
    if (pick.showdown === 'yes' && r.showdown !== true) return false
    if (pick.showdown === 'no' && r.showdown !== false) return false
    return inRange(r)
  })
  // Без итога — в конце списка по выигрышу и по проигрышу; равные — новые выше
  const byNet = (sign: 1 | -1) => (a: HistoryRow, b: HistoryRow) => {
    const x = net(a)
    const y = net(b)
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
    return sign * (y - x)
  }
  const compare: Record<HistorySort, (a: HistoryRow, b: HistoryRow) => number> = {
    new: () => 0,
    old: (a, b) => a.number - b.number,
    won: byNet(1),
    lost: byNet(-1),
    pot: (a, b) => b.pot - a.pot,
  }
  const sorted = [...picked].sort((a, b) => compare[pick.sort](a, b) || b.number - a.number)
  return { rows: sorted, rangeError }
}
