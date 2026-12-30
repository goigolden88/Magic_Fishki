// Модель данных — по docs/02-Архитектура.md

export type EntryKind = 'buyin' | 'rebuy' | 'cashout'

// Участник игры; имя — копия, правка постоянных его не трогает (Р-07).
// regularId — id постоянного игрока, если это он (Р-12); нет — гость.
// place — место в турнире, целое от 1 (Р-168); нет — игра не турнир, записана раньше или участника добавили руками
export type Player = { id: string; name: string; regularId?: string; place?: number }

// Постоянный игрок — один человек во всех играх: id не меняется при переименовании (Р-12)
export type Regular = { id: string; name: string }

export type Entry = {
  id: string
  playerId: string
  kind: EntryKind
  chips: number // целое, > 0
  at: string // ISO 8601, ставится само
}

// Доля участника в раунде казино: плюс — выиграл, минус — проиграл
export type CasinoAmount = { playerId: string; kopecks: number } // целое, не 0

// Раунд казино (Р-13): сумма долей — ноль
export type CasinoRound = {
  id: string
  amounts: CasinoAmount[]
  at: string // ISO 8601, ставится само
}

// Режим игры (Р-29): покер, покер и казино, только казино
export type GameMode = 'poker' | 'mixed' | 'casino'
export const GAME_MODES: GameMode[] = ['poker', 'mixed', 'casino']

export type Game = {
  id: string // ULID
  name: string // по умолчанию — дата
  date: string // YYYY-MM-DD, день игры
  rate: number // рублей за фишку: 0.5 — фишка по 50 копеек
  players: Player[]
  entries: Entry[]
  casino?: CasinoRound[] // раунды казино (Р-13); нет — казино не было
  mode?: GameMode // режим (Р-29); нет — по данным (gameMode)
  closed?: boolean // игра закрыта: записи не правятся без «Открыть снова»
  demo?: boolean // демо-данные — удаляются одной кнопкой
  updatedAt: string // ISO 8601; удалённая — в базе метка Tombstone (#301, store/db.ts)
}

export type Settings = {
  defaultRate: number // курс новой игры
  players: Regular[] // постоянные игроки: при новой игре отмечены (Р-07, Р-12)
  quickAmounts: number[] // быстрые суммы фишек у «Закуп», «Докуп», «Выход» (Р-07)
  defaultBuyin: number // закуп по умолчанию: при новой игре — вопрос «Записать всем закуп по N?» (Р-09)
  compareWindow: number // окно сравнения на карточке игрока: игр в тренде и в промежутке, MIN_WINDOW–MAX_WINDOW (Р-15)
}

export const DEFAULT_RATE = 0.5
export const DEFAULT_QUICK_AMOUNTS = [500, 1000, 2000]
export const DEFAULT_BUYIN = 1000
export const DEFAULT_WINDOW = 5
export const MIN_WINDOW = 3
export const MAX_WINDOW = 10

// Окно — целое от MIN_WINDOW до MAX_WINDOW
export function isWindow(n: unknown): n is number {
  return Number.isInteger(n) && (n as number) >= MIN_WINDOW && (n as number) <= MAX_WINDOW
}

// Запись settings прежних версий может не иметь новых полей — нет поля, значит умолчание.
// Окно вне 3–10 или не целое — тоже умолчание
export function settingsWithDefaults(stored?: Partial<Settings>): Settings {
  return {
    defaultRate: typeof stored?.defaultRate === 'number' ? stored.defaultRate : DEFAULT_RATE,
    players: Array.isArray(stored?.players) ? stored.players.map((r) => ({ ...r })) : [],
    quickAmounts: Array.isArray(stored?.quickAmounts) ? [...stored.quickAmounts] : [...DEFAULT_QUICK_AMOUNTS],
    defaultBuyin: typeof stored?.defaultBuyin === 'number' ? stored.defaultBuyin : DEFAULT_BUYIN,
    compareWindow: isWindow(stored?.compareWindow) ? stored.compareWindow : DEFAULT_WINDOW,
  }
}

// Постоянные игроки прежних версий — строки (база версии 1, копия формата 1): каждому — новый id, порядок тот же
export function regularsFromNames(names: string[], makeId: () => string): Regular[] {
  return names.map((name) => ({ id: makeId(), name }))
}

// Связь с постоянным игроком — по точному совпадению имени (Р-12). У кого связь уже есть
// или имени нет среди постоянных (гость) — как был; остальные поля участника не меняются
export function linkRegulars(players: Player[], regulars: Regular[]): Player[] {
  const byName = new Map<string, string>()
  for (const r of regulars) if (!byName.has(r.name)) byName.set(r.name, r.id)
  return players.map((p) => {
    const regularId = p.regularId === undefined ? byName.get(p.name) : undefined
    return regularId === undefined ? p : { ...p, regularId }
  })
}

// Участник, добавленный в игру по имени: имя постоянного — связь с ним, иначе гость
export function playerByName(name: string, regulars: Regular[], id: string): Player {
  return linkRegulars([{ id, name }], regulars)[0]
}

// Отмеченные постоянные → участники новой игры: у каждого свой id, имя — копией,
// так что правка постоянных игроков прошлые игры не трогает; связь — по id постоянного
export function playersFromRegulars(regulars: Regular[], makeId: () => string): Player[] {
  return regulars.map((r) => ({ id: makeId(), name: r.name, regularId: r.id }))
}

export const SAME_NAME = 'Такой участник уже есть'

// Гость к участникам по имени (Р-44): имя постоянного — связь с ним (Р-12), иначе гость без связи.
// Пустое имя или имя уже есть у участника — отказ: null
export function withGuest(players: Player[], name: string, regulars: Regular[], id: string): Player[] | null {
  const n = name.trim()
  if (!n || players.some((p) => p.name === n)) return null
  return [...players, playerByName(n, regulars, id)]
}

// Участники новой игры (Р-44): отмеченные постоянные, за ними гости по имени — связь по имени через
// все постоянные (regulars). Гость с именем, которое уже есть, не добавляется
export function newGamePlayers(
  picked: Regular[],
  guests: string[],
  regulars: Regular[],
  makeId: () => string,
): Player[] {
  let players = playersFromRegulars(picked, makeId)
  for (const name of guests) players = withGuest(players, name, regulars, makeId()) ?? players
  return players
}

export type NewGame = {
  name: string
  date: string // YYYY-MM-DD
  rate: number // «только казино» — курс из настроек (Р-29)
  players: Regular[] // отмеченные постоянные игроки
  guests?: string[] // гости по имени (Р-44); нет — только постоянные
  regulars?: Regular[] // все постоянные — связь гостя по имени (Р-12); нет — отмеченные
  buyin: number | null // «Да» на «Записать всем закуп?» — сумма; «Нет» — null (Р-09)
  now: string // ISO 8601: время закупов и updatedAt
  mode?: GameMode // выбор в «Новой игре» (Р-29); нет — «покер»
}

// Новая игра; с закупом — каждому участнику, и гостю тоже, одна запись buyin на эту сумму.
// «Только казино» — без закупа (Р-29)
export function createGame(input: NewGame, makeId: () => string): Game {
  const id = makeId()
  const players = newGamePlayers(input.players, input.guests ?? [], input.regulars ?? input.players, makeId)
  const mode = input.mode ?? 'poker'
  const buyin = mode === 'casino' ? null : input.buyin
  const entries: Entry[] =
    buyin === null ? [] : players.map((p) => ({ id: makeId(), playerId: p.id, kind: 'buyin', chips: buyin, at: input.now }))
  return {
    id,
    name: input.name,
    date: input.date,
    rate: input.rate,
    players,
    entries,
    mode,
    updatedAt: input.now,
  }
}

// Сдвиг элемента на шаг вверх (−1) или вниз (+1); за край — список как был
export function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const to = index + delta
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return list
  const next = [...list]
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}
