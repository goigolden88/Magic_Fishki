// Запись настроек между устройствами (#453, Р-164): настройки сливаются по полям, постоянные игроки — по человеку.
// Экранам и копии видны прежние Settings (settingsView); служебное — время правки у каждого человека, у порядка
// и у каждой настройки, метки убранных — лежит в той же записи необязательными полями. Старая версия их при
// сохранении теряет, а время у людей оставляет: всё, чего в записи нет, имеет смысл и без них (stateOf)
import { settingsWithDefaults, type Game, type Player, type Regular, type Settings } from '../model'

const FIELDS = ['defaultRate', 'quickAmounts', 'defaultBuyin', 'compareWindow'] as const
type TimeKey = (typeof FIELDS)[number] | 'order'

type Person = Regular & { updatedAt: string }

// Метка убранного: не истекает — старые игры ссылаются на его id всегда. movedTo — «этот id — тот же человек, что тот»
export type RegularMark = { id: string; updatedAt: string; movedTo?: string }

export type SettingsRecord = Partial<Omit<Settings, 'players'>> & {
  players?: (Regular & { updatedAt?: string })[]
  gone?: RegularMark[]
  times?: Partial<Record<TimeKey, string>> // есть times, а поля в нём нет — поле здесь не трогали ни разу
  updatedAt?: string
}

// Времени правки нет (запись до синхронизации, человек из старой версии) — самое раннее из известных
export const NO_TIME = new Date(0).toISOString()
// Не трогали ни разу: уступает любой правке, и без времени тоже
const NEVER = ''

type State = {
  updatedAt: string
  legacy: boolean // без times: запись старой версии
  values: Settings
  times: Record<TimeKey, string>
  people: Person[]
  gone: RegularMark[]
}

const isTime = (v: unknown): v is string => typeof v === 'string' && v !== ''
const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

function stateOf(record: SettingsRecord | undefined): State {
  const updatedAt = record === undefined ? NEVER : isTime(record.updatedAt) ? record.updatedAt : NO_TIME
  const times = record?.times
  const at = (key: TimeKey, value: unknown) => (value === undefined ? NEVER : times ? (times[key] ?? NEVER) : updatedAt)
  const people = (Array.isArray(record?.players) ? record.players : [])
    .filter((p) => typeof p?.id === 'string' && typeof p.name === 'string')
    .map((p) => ({ id: p.id, name: p.name, updatedAt: isTime(p.updatedAt) ? p.updatedAt : NO_TIME }))
  return {
    updatedAt,
    legacy: times === undefined,
    values: settingsWithDefaults(record),
    times: {
      defaultRate: at('defaultRate', record?.defaultRate),
      quickAmounts: at('quickAmounts', record?.quickAmounts),
      defaultBuyin: at('defaultBuyin', record?.defaultBuyin),
      compareWindow: at('compareWindow', record?.compareWindow),
      order: at('order', record?.players),
    },
    people,
    gone: (Array.isArray(record?.gone) ? record.gone : []).filter((m) => typeof m?.id === 'string' && isTime(m.updatedAt)).sort(byId),
  }
}

function recordOf(state: State, updatedAt: string): SettingsRecord {
  const times: SettingsRecord['times'] = {}
  for (const key of [...FIELDS, 'order'] as const) if (state.times[key] !== NEVER) times[key] = state.times[key]
  return { ...state.values, players: state.people, gone: state.gone, times, updatedAt }
}

// Содержимое строкой — без времени самой записи: одинаковое не переписывается и не отправляется
function textOf(s: State): string {
  return JSON.stringify([
    FIELDS.map((f) => [s.values[f], s.times[f]]),
    s.times.order,
    s.people.map((p) => [p.id, p.name, p.updatedAt]),
    s.gone.map((m) => [m.id, m.updatedAt, m.movedTo ?? null]),
  ])
}

// Время правки: сейчас, но позже всего, что уже есть, — часы устройства могли отстать
function after(now: string, ...known: string[]): string {
  const last = known.reduce((a, b) => (a > b ? a : b), NEVER)
  if (now > last) return now
  const ms = Date.parse(last)
  return Number.isFinite(ms) ? new Date(ms + 1).toISOString() : now
}

// По цепочке movedTo до последнего id; круг обрывается
function resolve(id: string, gone: ReadonlyMap<string, RegularMark>): string {
  const seen = new Set<string>()
  let at = id
  while (!seen.has(at)) {
    seen.add(at)
    const next = gone.get(at)?.movedTo
    if (next === undefined) return at
    at = next
  }
  return id
}

// Одно имя — один человек: остаётся id, заведённый раньше (ULID растёт со временем), остальные указывают на него.
// Время метки — время самого человека: позднее переименование на другом устройстве вернёт его отдельным
function joinSameNames(live: Map<string, Person>, gone: Map<string, RegularMark>): void {
  const ids = new Map<string, string>()
  for (const p of [...live.values()].sort(byId)) {
    const name = p.name.trim()
    const first = ids.get(name)
    if (name === '' || first === undefined) {
      ids.set(name, p.id)
      continue
    }
    live.delete(p.id)
    gone.set(p.id, { id: p.id, updatedAt: p.updatedAt, movedTo: first })
  }
}

// Живые по порядку ids; вместо «того же человека» — он сам, на первом из своих мест
function inOrder(ids: string[], live: ReadonlyMap<string, Person>, gone: ReadonlyMap<string, RegularMark>): Person[] {
  return [...new Set(ids.map((id) => resolve(id, gone)))].flatMap((id) => live.get(id) ?? [])
}

const idsOf = (list: readonly { id: string }[]) => list.map((p) => p.id)

// Один человек в обеих записях: имя — от поздней правки, при равном времени — first. Время то же, а имя другое —
// переименовала старая версия, она время человека не меняет: тогда правка — время её записи
function laterPerson(first: State, a: Person, second: State, b: Person): Person {
  const renamed = (s: State, p: Person): Person => (s.legacy && s.updatedAt > p.updatedAt ? { ...p, updatedAt: s.updatedAt } : p)
  if (a.updatedAt === b.updatedAt && a.updatedAt !== NO_TIME && a.name !== b.name) {
    a = renamed(first, a)
    b = renamed(second, b)
  }
  return b.updatedAt > a.updatedAt ? b : a
}

// От порядка записей итог не зависит: при равном времени побеждает более поздняя запись, при равных и записях —
// та, чьё содержимое больше как строка
function mergeStates(a: State, b: State): State {
  const aFirst = a.updatedAt === b.updatedAt ? textOf(a) >= textOf(b) : a.updatedAt > b.updatedAt
  const [first, second] = aFirst ? [a, b] : [b, a]
  const pick = (key: TimeKey) => (second.times[key] > first.times[key] ? second : first)

  const live = new Map(first.people.map((p) => [p.id, p]))
  for (const p of second.people) {
    const same = live.get(p.id)
    live.set(p.id, same ? laterPerson(first, same, second, p) : p)
  }
  const gone = new Map(first.gone.map((m) => [m.id, m]))
  for (const m of second.gone) {
    const same = gone.get(m.id)
    const last = !same || m.updatedAt > same.updatedAt ? m : same
    // Кто «тот же человек», остаётся известно, даже если позже его убрали и сами
    const movedTo = last.movedTo ?? same?.movedTo ?? m.movedTo
    gone.set(m.id, movedTo === undefined ? last : { ...last, movedTo })
  }
  // Живой человек и его метка вместе не лежат: что позже, то и остаётся
  for (const p of [...live.values()]) {
    const mark = gone.get(p.id)
    if (!mark) continue
    if (mark.updatedAt >= p.updatedAt) live.delete(p.id)
    else gone.delete(p.id)
  }
  joinSameNames(live, gone)

  const order = pick('order')
  return {
    updatedAt: first.updatedAt,
    legacy: false,
    values: {
      defaultRate: pick('defaultRate').values.defaultRate,
      players: [],
      quickAmounts: pick('quickAmounts').values.quickAmounts,
      defaultBuyin: pick('defaultBuyin').values.defaultBuyin,
      compareWindow: pick('compareWindow').values.compareWindow,
    },
    times: {
      defaultRate: pick('defaultRate').times.defaultRate,
      quickAmounts: pick('quickAmounts').times.quickAmounts,
      defaultBuyin: pick('defaultBuyin').times.defaultBuyin,
      compareWindow: pick('compareWindow').times.compareWindow,
      order: order.times.order,
    },
    people: inOrder([...idsOf(order.people), ...idsOf((order === first ? second : first).people)], live, gone),
    gone: [...gone.values()].sort(byId),
  }
}

export type SettingsMerge = {
  record: SettingsRecord
  write: boolean // записать record вместо здешней
  visible: boolean // изменилось то, что видят экраны: настройки, список или чьи это игры
}

const shown = (record: SettingsRecord | undefined) => JSON.stringify([settingsView(record), [...movedRegulars(record)]])

// Слить здешнюю запись с пришедшей. Итог равен пришедшей — она как есть, со своим временем: файл не меняется.
// Равен здешней, и она позже, — здешняя. Иначе — новая, позже обеих: старая версия берёт запись только с поздним
// временем, без этого два устройства переписывали бы файл по кругу
export function mergeSettings(local: SettingsRecord | undefined, remote: SettingsRecord, now: string): SettingsMerge {
  const mine = stateOf(local)
  const theirs = stateOf(remote)
  const merged = mergeStates(mine, theirs)
  const text = textOf(merged)
  let record: SettingsRecord
  if (text === textOf(theirs)) record = remote
  else if (local && text === textOf(mine) && mine.updatedAt > theirs.updatedAt) record = local
  else record = recordOf(merged, after(now, mine.updatedAt, theirs.updatedAt))
  return {
    record,
    write: record !== local && JSON.stringify(record) !== JSON.stringify(local),
    visible: shown(record) !== shown(local),
  }
}

// Правка на экране: before — что на нём было, next — что стало. Поверх записи пишется только разница: пришедшие,
// пока экран открыт, за убранных не сходят. before нет — разница с самой записью
export function editSettings(
  stored: SettingsRecord | undefined,
  next: Settings,
  before: Settings | undefined,
  now: string,
): SettingsRecord {
  const state = stateOf(stored)
  const at = after(now, state.updatedAt)
  const was = before ?? settingsView(stored)
  const want = settingsWithDefaults(next)
  const values = { ...state.values }
  const times = { ...state.times }
  const changed = (f: (typeof FIELDS)[number]) => {
    if (JSON.stringify(want[f]) === JSON.stringify(was[f])) return false
    times[f] = at
    return true
  }
  if (changed('defaultRate')) values.defaultRate = want.defaultRate
  if (changed('quickAmounts')) values.quickAmounts = want.quickAmounts
  if (changed('defaultBuyin')) values.defaultBuyin = want.defaultBuyin
  if (changed('compareWindow')) values.compareWindow = want.compareWindow

  const live = new Map(state.people.map((p) => [p.id, p]))
  const gone = new Map(state.gone.map((m) => [m.id, m]))
  const old = new Map(was.players.map((p) => [p.id, p]))
  const kept = new Set(idsOf(want.players))
  for (const { id, name } of want.players) {
    const prev = old.get(id)
    const target = resolve(id, gone) // пока экран открыт, его могли признать «тем же, что другой»
    if (prev ? prev.name === name : live.has(target)) continue
    live.set(target, { id: target, name, updatedAt: at })
    gone.delete(target)
  }
  for (const id of old.keys()) {
    const target = resolve(id, gone)
    if (kept.has(id) || kept.has(target) || !live.delete(target)) continue
    gone.set(target, { id: target, updatedAt: at })
  }
  joinSameNames(live, gone)

  // Переставили — только если поменялись местами те, кто был и остался; новые встают в конец и порядок не меняют
  const stayed = idsOf(was.players).filter((id) => kept.has(id))
  const moved = idsOf(want.players).filter((id) => old.has(id)).some((id, i) => id !== stayed[i])
  if (moved) times.order = at
  const [lead, rest] = moved ? [want.players, state.people] : [state.people, want.players]
  const people = inOrder([...idsOf(lead), ...idsOf(rest)], live, gone)
  return recordOf({ updatedAt: at, legacy: false, values, times, people, gone: [...gone.values()].sort(byId) }, at)
}

// Что видят экраны и копия: прежние Settings, люди — только { id, name }
export function settingsView(record: SettingsRecord | undefined): Settings {
  const settings = settingsWithDefaults(record)
  return { ...settings, players: settings.players.map(({ id, name }) => ({ id, name })) }
}

// Чьи это игры: id, признанный «тем же человеком», → id, под которым он в списке
export function movedRegulars(record: SettingsRecord | undefined): Map<string, string> {
  const marks = new Map((record?.gone ?? []).map((m) => [m.id, m]))
  const out = new Map<string, string>()
  for (const m of marks.values()) {
    const to = resolve(m.id, marks)
    if (to !== m.id) out.set(m.id, to)
  }
  return out
}

// Игра с верными regularId участников — при чтении; сама запись не меняется
export function withMovedRegulars(game: Game, moved: ReadonlyMap<string, string>): Game {
  if (!game.players.some((p) => p.regularId !== undefined && moved.has(p.regularId))) return game
  return {
    ...game,
    players: game.players.map((p) => {
      const to = p.regularId === undefined ? undefined : moved.get(p.regularId)
      return to === undefined ? p : { ...p, regularId: to }
    }),
  }
}

// ─── «Найти в играх» (#454, Р-165): люди из прошлых игр, которых статистика не видит ───

// listed — имя уже в списке, а эти игры с ним не связаны; removed — убран из списка здесь же;
// lost — связь ведёт на того, кого в списке нет; guest — связи не было
export type FoundStatus = 'listed' | 'removed' | 'lost' | 'guest'

export type FoundPlayer = {
  name: string // без пробелов по краям; одно имя — одна строка
  ids: string[] // потерянные id, ранний — первым; у гостя пусто
  games: number // закрытых игр мимо статистики, без демо; дважды в игре — одна
  status: FoundStatus
  picked: boolean // отмечен сразу
}

// Гостя отмечать сразу — с двух закрытых игр
const GUEST_GAMES = 2

// Новые первыми, без демо (Р-04)
const realGames = (games: readonly Game[]) =>
  games.filter((g) => !g.demo).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))

// Одно имя у двоих из списка (запись старой версии) — ранний id, как в joinSameNames
function byListedName(people: readonly Person[]): Map<string, Person> {
  const out = new Map<string, Person>()
  for (const p of [...people].sort(byId)) if (!out.has(p.name.trim())) out.set(p.name.trim(), p)
  return out
}

// Участник игры мимо списка — под каким именем его искать; связан с тем, кто в списке, — null.
// У потерянного id имя одно: из последней по дате игры. У гостя — своё
function strangers(stored: SettingsRecord | undefined, newestFirst: readonly Game[]) {
  const live = new Set(idsOf(stateOf(stored).people))
  const moved = movedRegulars(stored)
  const lostId = (p: Player) => (p.regularId === undefined ? undefined : (moved.get(p.regularId) ?? p.regularId))
  const names = new Map<string, string>()
  for (const p of newestFirst.flatMap((g) => g.players)) {
    const id = lostId(p)
    const name = p.name.trim()
    if (id !== undefined && name !== '' && !names.has(id)) names.set(id, name)
  }
  return (p: Player): { name: string; id: string | undefined } | null => {
    const id = lostId(p)
    if (id !== undefined && live.has(id)) return null
    const name = id === undefined ? p.name.trim() : names.get(id)
    return name ? { name, id } : null
  }
}

// Кто играл чаще — сверху, поровну — кто играл позже. games — как лежат в базе или как их отдаёт listGames
export function findInGames(stored: SettingsRecord | undefined, games: readonly Game[]): FoundPlayer[] {
  const { people, gone } = stateOf(stored)
  const listed = byListedName(people)
  const marks = new Set(idsOf(gone))
  const newestFirst = realGames(games)
  const stranger = strangers(stored, newestFirst)
  const found = new Map<string, { ids: Set<string>; games: number }>() // по порядку игр: кто играл позже — раньше
  for (const game of newestFirst) {
    const here = new Set<string>()
    for (const p of game.players) {
      const who = stranger(p)
      if (!who) continue
      const row = found.get(who.name) ?? { ids: new Set<string>(), games: 0 }
      if (who.id !== undefined) row.ids.add(who.id)
      if (game.closed && !here.has(who.name)) row.games += 1
      here.add(who.name)
      found.set(who.name, row)
    }
  }
  return [...found]
    .map(([name, row]): FoundPlayer => {
      const ids = [...row.ids].sort()
      const status: FoundStatus = listed.has(name)
        ? 'listed'
        : ids.some((id) => marks.has(id))
          ? 'removed'
          : ids.length > 0
            ? 'lost'
            : 'guest'
      const picked = status === 'listed' || status === 'lost' || (status === 'guest' && row.games >= GUEST_GAMES)
      return { name, ids, games: row.games, status, picked }
    })
    .sort((a, b) => b.games - a.games)
}

export type FoundAdded = {
  record: SettingsRecord | null // null — список не изменился
  games: Game[] // переписанные: в них был гость
  added: number // новых в списке
  linked: number // игр, что теперь видит статистика, — и открытых
}

// Время игры, которой поставили связь (Р-167): прежнее и миллисекунда — другое устройство связь примет, а правка человека,
// ещё не доехавшая оттуда, победит. Слияние сравнивает время строкой: прежнее без миллисекунд или не разобрать — now
function justAfter(before: string, now: string): string {
  const next = new Date(Date.parse(before) + 1)
  if (Number.isNaN(next.getTime())) return now
  const text = next.toISOString()
  return text > before ? text : now
}

// Отмеченные — в список, прошлые игры — за ними. Потерянный id возвращается (ранний, прочие указывают на него), и его
// игры не переписываются; имя уже в списке — потерянные id указывают на того, кто в списке; гостю в играх ставится
// regularId, а игре — время justAfter.Кого в играх уже не найти — мимо. games — как лежат в базе
export function addFound(
  stored: SettingsRecord | undefined,
  games: readonly Game[],
  names: readonly string[],
  now: string,
  makeId: () => string,
): FoundAdded {
  const state = stateOf(stored)
  const at = after(now, state.updatedAt)
  const live = new Map(state.people.map((p) => [p.id, p]))
  const gone = new Map(state.gone.map((m) => [m.id, m]))
  const listed = byListedName(state.people)
  const target = new Map<string, string>()
  const added: string[] = []
  let changed = false
  for (const { name, ids } of findInGames(stored, games)) {
    if (!names.includes(name)) continue
    const same = listed.get(name)
    const id = same?.id ?? ids[0] ?? makeId()
    target.set(name, id)
    if (!same) added.push(id)
    if (same && ids.length === 0) continue
    changed = true
    // Время — новое и у того, кто уже в списке: другое устройство могло тем временем признать его «тем же», что
    // потерянный id, — встречные метки убрали бы обоих
    live.set(id, { id, name: same?.name ?? name, updatedAt: at })
    gone.delete(id)
    for (const other of ids) if (other !== id) gone.set(other, { id: other, updatedAt: at, movedTo: id })
  }

  const stranger = strangers(stored, realGames(games))
  const rewritten: Game[] = []
  let linked = 0
  for (const game of games) {
    if (game.demo) continue
    let hit = false
    let guest = false
    const players = game.players.map((p) => {
      const who = stranger(p)
      const regularId = who ? target.get(who.name) : undefined
      if (!who || regularId === undefined) return p
      hit = true
      if (who.id !== undefined) return p
      guest = true
      return { ...p, regularId }
    })
    if (hit) linked += 1
    if (guest) rewritten.push({ ...game, players, updatedAt: justAfter(game.updatedAt, now) })
  }

  if (!changed) return { record: null, games: rewritten, added: 0, linked }
  joinSameNames(live, gone)
  const people = inOrder([...idsOf(state.people), ...added], live, gone)
  const record = recordOf({ ...state, updatedAt: at, legacy: false, people, gone: [...gone.values()].sort(byId) }, at)
  return { record, games: rewritten, added: added.length, linked }
}
