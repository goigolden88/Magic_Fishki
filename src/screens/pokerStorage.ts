import { parseBotTable, type BotTable } from '../calc/botTable'
import { parseClockDraft } from '../calc/clockForm'
import { parseEveningClock, type EveningClock } from '../calc/eveningClock'
import { botsEvening } from '../calc/evenings'
import { isLastGame, parseLastGame, type LastGame, type LastGameKind } from '../calc/lastGame'
import { parseLocalTable, type LocalTable } from '../calc/localTable'
import { serverBase, type SavedSeat } from '../calc/pokerLink'
import { parseLabels, parseNotes, type NoteLabels, type PlayerNotes } from '../calc/playerNotes'
import { BET_STEP_DEFAULT, parseBetStep, type BetStep } from '../calc/pokerLayout'
import { isOwnBackUrl } from '../calc/ownBack'
import { isAvatarPicture, myAvatar } from '../poker/avatar'
import { isDefaultLook, MY_LOOK_DEFAULT, parseMyLook, type MyLook } from '../calc/pokerLook'
import { parseQuickBets, QUICK_BETS_DEFAULT, type QuickBets } from '../calc/quickBets'
import { parseQuickRoom, type QuickRoom } from '../calc/quickRoom'
import { parseDockSize, parseTableSize, tableFitVars, type DockSize } from '../calc/tableFit'
import { THEME_KEY } from '../calc/theme'
import { parseVideoPoker } from '../calc/videoPoker'
import type { Card } from '../poker/cards'
import { parseOwnGames, type OwnGame } from '../poker/ownGame'
import { markLocalDirty } from '../store/db'
import type { CSSProperties } from 'react'

// Покер онлайн: пароль компании, свой адрес сервера, места в комнатах, «кто я» ведущего, записанные итоги,
// звук «ваш ход», «карты всегда открыты», «анимация карт», стол на этом телефоне и стол против ботов, «Часы турнира» (#425), «Видеопокер» (#458),
// последняя открытая игра для «Продолжить» (#209), «HUD у мест: коротко / подробно» (#243), своя рубашка картинкой (#220),
// своя аватарка картинкой и «Аватарки: показывать / не показывать» (#298) —
// данные этого устройства,
// а не игр: в localStorage, не в IndexedDB и не в копию (Р-19, Р-21, Р-38).
// Заметки об игроках и подписи их цветов (Р-56), личный «Вид стола» (Р-61), своя «Быстрая комната», показ в ББ
// и быстрые ставки (Р-62), размер стола и панели ставок (Р-63), шаг колеса и «−»/«+» (Р-69), свои игры (Р-85) —
// тоже в localStorage, но в копию идут
const PASSWORD_KEY = 'fishki.poker.password'
const SERVER_KEY = 'fishki.poker.server'
const SEATS_KEY = 'fishki.poker.seats'
const ME_KEY = 'fishki.poker.me'
const GAMES_KEY = 'fishki.poker.games'
const LOCAL_KEY = 'fishki.poker.local'
const BOTS_KEY = 'fishki.poker.bots'
const CHECK_KEY = 'fishki.poker.check'
const SOUND_KEY = 'fishki.poker.sound'
const OPEN_KEY = 'fishki.poker.open'
const ANIM_KEY = 'fishki.poker.anim'
const NOTES_KEY = 'fishki.poker.notes'
const LABELS_KEY = 'fishki.poker.noteLabels'
const LOOK_KEY = 'fishki.poker.look'
const OWN_BACK_KEY = 'fishki.poker.ownBack'
const QUICK_ROOM_KEY = 'fishki.poker.quickRoom'
const OWN_GAMES_KEY = 'fishki.poker.ownGames'
const BB_KEY = 'fishki.poker.bigBlinds'
const BETS_KEY = 'fishki.poker.quickBets'
const TABLE_SIZE_KEY = 'fishki.poker.tableSize'
const DOCK_SIZE_KEY = 'fishki.poker.dockSize'
const BET_STEP_KEY = 'fishki.poker.betStep'
const LAST_KEY = 'fishki.poker.last'
const MINE_KEY = 'fishki.poker.mine'
const HUD_DETAIL_KEY = 'fishki.poker.hudDetail'
const AVATAR_KEY = 'fishki.poker.avatar' // своя картинка аватарки (#298): только это устройство
const AVATARS_SHOWN_KEY = 'fishki.poker.avatarsShown' // «Аватарки: не показывать» (#298): 'off'
const SEATED_KEY = 'fishki.poker.seated' // «Стол: как сидим» (#315): 'on'
const CLOCK_KEY = 'fishki.poker.clock' // «Часы турнира» (#425): идущие или законченные
const CLOCK_DRAFT_KEY = 'fishki.poker.clockDraft' // их настройка до «Начать»
const CLOCK_SOUND_KEY = 'fishki.poker.clockSound' // звук часов: 'off'
const VIDEO_KEY = 'fishki.poker.video' // «Видеопокер» (#458): счёт и раздача
const SIGNALED_KEY = 'fishki.poker.signaled' // поданный знак «стол ждёт вас» (#460): в sessionStorage, не в localStorage

// Синхронизация между устройствами (#264): ключи, что входят в копию, — при каждой смене значения время правки
// в SYNC_STAMPS_KEY ({ ключ: ISO }) и отметка «не отправлено» в базе (store/db.ts). Слияние — по ключу целиком,
// позднее побеждает. Остальные ключи — этого устройства, не синхронизируются
const SYNC_STAMPS_KEY = 'fishki.sync.stamps'
const SYNCED_KEYS: ReadonlySet<string> = new Set([
  NOTES_KEY,
  LABELS_KEY,
  LOOK_KEY,
  OWN_GAMES_KEY,
  QUICK_ROOM_KEY,
  BB_KEY,
  BETS_KEY,
  TABLE_SIZE_KEY,
  DOCK_SIZE_KEY,
  BET_STEP_KEY,
  THEME_KEY,
])

// Время правки синхронизируемых ключей; битое или нет — пусто
export function loadSyncStamps(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(read(SYNC_STAMPS_KEY) || '{}')
    const out: Record<string, string> = {}
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out
    for (const [key, at] of Object.entries(parsed as Record<string, unknown>)) if (typeof at === 'string') out[key] = at
    return out
  } catch {
    return {}
  }
}

// Синхронизируемый ключ записан (и стёрт — тоже правка): время — сейчас, отметка — сразу после записи.
// База не открылась — отметки нет, значение на месте
export function stampSynced(key: string) {
  if (!SYNCED_KEYS.has(key)) return
  try {
    localStorage.setItem(SYNC_STAMPS_KEY, JSON.stringify({ ...loadSyncStamps(), [key]: new Date().toISOString() }))
  } catch {
    // нет места или запрещено — время не запомним
  }
  markLocalDirty(key).catch(() => {})
}

// Синхронизация (#265, prefs.json): синхронизируемые ключи как есть — значение (null — стёрт) и время правки.
// Ключ без времени правки (значение с до #264) — с началом отсчёта: правка с другого устройства его побеждает.
// Ни значения, ни времени — ключа нет
const EPOCH = new Date(0).toISOString()

export type SyncedPref = { key: string; value: string | null; updatedAt: string }

export function syncedPrefs(): SyncedPref[] {
  const stamps = loadSyncStamps()
  const out: SyncedPref[] = []
  for (const key of SYNCED_KEYS) {
    let value: string | null = null
    try {
      value = localStorage.getItem(key)
    } catch {
      return []
    }
    const at = stamps[key]
    if (at === undefined && value === null) continue
    out.push({ key, value, updatedAt: at ?? EPOCH })
  }
  return out
}

// Влить ключи с другого устройства: по ключу целиком побеждает поздний. Записывается мимо stampSynced —
// отметки «не отправлено» нет, время правки — пришедшее. Копии в памяти страницы сбрасываются: следующее чтение
// возьмёт новое (стол на экране сам не перерисовывается). Вернёт ключи, что изменились
export function applySyncedPrefs(records: readonly { key?: unknown; value?: unknown; updatedAt?: unknown }[]): string[] {
  const stamps = loadSyncStamps()
  const applied: string[] = []
  for (const r of records) {
    if (typeof r.key !== 'string' || !SYNCED_KEYS.has(r.key) || typeof r.updatedAt !== 'string') continue
    if (r.value !== null && typeof r.value !== 'string') continue
    const local = stamps[r.key]
    if (local !== undefined && local >= r.updatedAt) continue
    try {
      if (r.value === null) localStorage.removeItem(r.key)
      else localStorage.setItem(r.key, r.value)
    } catch {
      continue
    }
    stamps[r.key] = r.updatedAt
    applied.push(r.key)
  }
  if (applied.length === 0) return applied
  try {
    localStorage.setItem(SYNC_STAMPS_KEY, JSON.stringify(stamps))
  } catch {
    // время не запомним — следующий проход сравнит заново
  }
  notesState = undefined
  myLook = undefined
  bigBlinds = undefined
  quickBets = undefined
  betStep = undefined
  tableSize = undefined
  dockSize = undefined
  return applied
}

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

// Значение не изменилось — синхронизируемому ключу времени правки не ставим (восстановление пишет всё подряд)
function write(key: string, value: string) {
  try {
    const before = localStorage.getItem(key) ?? ''
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
    if (before !== value) stampSynced(key)
  } catch {
    // нет места или запрещено — просто не запомним
  }
}

export const loadPassword = () => read(PASSWORD_KEY)
export const savePassword = (password: string) => write(PASSWORD_KEY, password)

// Свой адрес сервера; пусто — постоянный
export const loadServer = () => read(SERVER_KEY)
export const saveServer = (server: string) => write(SERVER_KEY, server.trim())

// Звук «ваш ход» на этом устройстве (#75); сначала — включён
export const loadTurnSound = () => read(SOUND_KEY) !== 'off'
export const saveTurnSound = (on: boolean) => write(SOUND_KEY, on ? '' : 'off')

// О чём знак «стол ждёт вас» уже подан (#460, Р-167): метка signalMark — на комнату и игрока, null — не ждут, ключа нет.
// В sessionStorage: перезагрузку и выход из комнаты переживает, у второй вкладки — своя. Память недоступна — null
const signaledKey = (code: string, playerId: string) => `${SIGNALED_KEY}.${code}/${playerId}`

export function loadSignaled(code: string, playerId: string): string | null {
  try {
    return sessionStorage.getItem(signaledKey(code, playerId))
  } catch {
    return null
  }
}

export function saveSignaled(code: string, playerId: string, mark: string | null) {
  try {
    if (mark === null) sessionStorage.removeItem(signaledKey(code, playerId))
    else sessionStorage.setItem(signaledKey(code, playerId), mark)
  } catch {
    // запрещено или нет места — до ухода с экрана помнит сам экран
  }
}

// «Карты всегда открыты» на этом устройстве (#86): свои карты лицом без пальца; сначала — выключено
export const loadOpenCards = () => read(OPEN_KEY) === 'on'
export const saveOpenCards = (on: boolean) => write(OPEN_KEY, on ? 'on' : '')

// «Анимация карт» на этом устройстве (#133): раздача прилетает к местам по одной — за столом покера и казино.
// Свой выбор человека главнее; не выбирал — включена, а при системном «Уменьшить движение» — выключена
export function loadCardAnim(): boolean {
  const own = read(ANIM_KEY)
  if (own === 'on') return true
  if (own === 'off') return false
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return true
  }
}
export const saveCardAnim = (on: boolean) => write(ANIM_KEY, on ? 'on' : 'off')

// Кто из постоянных — ведущий на этом телефоне: отмечен в новой комнате сразу
export const loadMe = () => read(ME_KEY)
export const saveMe = (regularId: string) => write(ME_KEY, regularId)

// Места по кодам комнат: с ним возврат на своё место без выбора. Сервер комнаты (#83) — необязательное поле:
// места, запомненные раньше, его не имеют и читаются как были
export function loadSeats(): Record<string, SavedSeat> {
  try {
    const parsed: unknown = JSON.parse(read(SEATS_KEY) || '{}')
    const out: Record<string, SavedSeat> = {}
    if (parsed && typeof parsed === 'object') {
      for (const [code, seat] of Object.entries(parsed as Record<string, unknown>)) {
        const { playerId, token, server } = (seat ?? {}) as Record<string, unknown>
        if (typeof playerId !== 'string' || typeof token !== 'string') continue
        const base = typeof server === 'string' && server.trim() ? serverBase(server) : null
        out[code] = base ? { playerId, token, server: base } : { playerId, token }
      }
    }
    return out
  } catch {
    return {}
  }
}

export function loadSeat(code: string): SavedSeat | null {
  return loadSeats()[code] ?? null
}

export function saveSeat(code: string, seat: SavedSeat | null) {
  const seats = loadSeats()
  if (seat) seats[code] = seat
  else delete seats[code]
  write(SEATS_KEY, Object.keys(seats).length ? JSON.stringify(seats) : '')
  if (!seat) forgetLastGame('room', code)
}

// Последняя открытая незаконченная игра (#209) — полоса «Продолжить» на «Играть»: пишется при открытии стола,
// стирается вместе со столом («Закончить», «Удалить стол», выход из комнаты), если запись про него
export function loadLastGame(): LastGame | null {
  return parseStored(LAST_KEY, parseLastGame)
}

export function saveLastGame(kind: LastGameKind, code?: string, server?: string) {
  const game: LastGame = kind === 'room' && code ? { kind, at: Date.now(), code, ...(server ? { server } : {}) } : { kind, at: Date.now() }
  write(LAST_KEY, JSON.stringify(game))
}

function forgetLastGame(kind: LastGameKind, code?: string) {
  if (isLastGame(loadLastGame(), kind, code)) write(LAST_KEY, '')
}

// Свои карты комнаты, пока раздача не записана в «Прошлые вечера» (#239): перезагрузил телефон посреди раздачи,
// а она кончилась — сервер их уже не пришлёт. Вечер (код и начало стола, `roomEvening`) → номер раздачи → карты;
// записали раздачу — её карты отсюда стираются, вечер без карт — тоже
type PendingMine = Record<string, Record<string, Card[]>>

function loadAllMine(): PendingMine {
  try {
    const parsed: unknown = JSON.parse(read(MINE_KEY) || '{}')
    const out: PendingMine = {}
    if (!parsed || typeof parsed !== 'object') return out
    for (const [evening, hands] of Object.entries(parsed as Record<string, unknown>)) {
      if (!hands || typeof hands !== 'object') continue
      for (const [number, cards] of Object.entries(hands as Record<string, unknown>)) {
        if (!Array.isArray(cards) || cards.length === 0 || !cards.every((c) => typeof c === 'string')) continue
        ;(out[evening] ??= {})[number] = cards as Card[]
      }
    }
    return out
  } catch {
    return {}
  }
}

function writeAllMine(all: PendingMine) {
  write(MINE_KEY, Object.keys(all).length ? JSON.stringify(all) : '')
}

export function loadPendingMine(evening: string): Map<number, Card[]> {
  return new Map(Object.entries(loadAllMine()[evening] ?? {}).map(([n, cards]) => [Number(n), cards]))
}

export function savePendingMine(evening: string, number: number, cards: Card[]) {
  const all = loadAllMine()
  ;(all[evening] ??= {})[String(number)] = cards
  writeAllMine(all)
}

export function clearPendingMine(evening: string, numbers: number[]) {
  const all = loadAllMine()
  const hands = all[evening]
  if (!hands) return
  for (const n of numbers) delete hands[String(n)]
  if (Object.keys(hands).length === 0) delete all[evening]
  writeAllMine(all)
}

// Итог какого стола уже записан игрой: «код/место» → id игры. Повторное «Закончить игру»
// второй игры не пишет. Место — потому что код освобождается и достаётся новой комнате
const GAMES_KEPT = 20

function loadGames(): [string, string][] {
  try {
    const parsed: unknown = JSON.parse(read(GAMES_KEY) || '[]')
    return Array.isArray(parsed)
      ? parsed.filter((x): x is [string, string] => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string')
      : []
  } catch {
    return []
  }
}

export function loadRecordedGame(code: string, playerId: string): string | null {
  return loadGames().find(([key]) => key === `${code}/${playerId}`)?.[1] ?? null
}

// Записан ли здесь итог стола с этим кодом (#474): место уже забыто — комната закрыта, а к столу вернулись по ссылке
export function hasRecordedGame(code: string): boolean {
  return loadGames().some(([key]) => key.startsWith(`${code}/`))
}

export function saveRecordedGame(code: string, playerId: string, gameId: string) {
  const key = `${code}/${playerId}`
  const games = [...loadGames().filter(([k]) => k !== key), [key, gameId] as [string, string]].slice(-GAMES_KEPT)
  write(GAMES_KEY, JSON.stringify(games))
}

// Стол на этом телефоне (Р-21): один на устройстве, весь стол целиком — после каждого изменения.
// Копия — и в памяти страницы: без памяти браузера (приватный режим) стол живёт до закрытия
let localTable: LocalTable | null | undefined // undefined — ещё не читали

export function loadLocalTable(): LocalTable | null {
  if (localTable === undefined) localTable = parseLocalTable(read(LOCAL_KEY))
  return localTable
}

// false — память браузера не приняла: после закрытия стол пропадёт
export function saveLocalTable(local: LocalTable): boolean {
  localTable = local
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(local))
    return true
  } catch {
    return false
  }
}

export function clearLocalTable() {
  localTable = null
  write(LOCAL_KEY, '')
  forgetLastGame('local')
}

// Стол против ботов (#117, Р-38): свой ключ — со «Столом на этом телефоне» не мешают друг другу.
// Так же: весь стол после каждого хода, копия — в памяти страницы
let botTable: BotTable | null | undefined // undefined — ещё не читали

export function loadBotTable(): BotTable | null {
  if (botTable === undefined) botTable = parseBotTable(read(BOTS_KEY))
  return botTable
}

// false — память браузера не приняла: после закрытия стол пропадёт
export function saveBotTable(bots: BotTable): boolean {
  botTable = bots
  try {
    localStorage.setItem(BOTS_KEY, JSON.stringify(bots))
    return true
  } catch {
    return false
  }
}

// Удалили вечер идущего стола с ботами (#242): его «История раздач» — тоже, иначе при следующем заходе за стол
// стёртые раздачи записались бы заново. Стол и фишки на месте, следующие раздачи пишутся в тот же вечер.
// deleted — удалён ли вечер по id
export function forgetBotHistory(deleted: (eveningId: string) => boolean): void {
  const bots = loadBotTable()
  if (!bots || bots.history.length === 0 || !deleted(botsEvening(bots.id, bots.table, bots.meId).id)) return
  saveBotTable({ ...bots, history: [] })
}

export function clearBotTable() {
  botTable = null
  write(BOTS_KEY, '')
  forgetLastGame('bots')
}

// «Часы турнира» (#425, Р-154): часы на устройстве одни — и черновик их настройки до «Начать». Не в копию и не в
// синхронизацию. Часы бывают открыты в двух вкладках, поэтому память читается каждый раз — перемена ложится на
// свежее, а не на то, что эта вкладка помнит; разбирается, только если строка другая: тот же объект — тем же.
// Память запись не приняла — дальше живёт копия страницы, до закрытия
function sharedValue<T>(key: string, parse: (text: string) => T | null) {
  let text = ''
  let value: T | null = null
  let volatile = false
  const listeners = new Set<() => void>()

  function load(): T | null {
    if (volatile) return value
    const stored = read(key)
    if (stored !== text) {
      text = stored
      value = stored ? parse(stored) : null
    }
    return value
  }

  function save(next: T | null) {
    value = next
    text = next === null ? '' : JSON.stringify(next)
    try {
      if (text) localStorage.setItem(key, text)
      else localStorage.removeItem(key)
      volatile = false
    } catch {
      volatile = true
    }
    for (const listener of listeners) listener()
  }

  function subscribe(listener: () => void): () => void {
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) listener()
    }
    listeners.add(listener)
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  }

  return { load, save, subscribe }
}

const clock = sharedValue(CLOCK_KEY, parseEveningClock)
export const loadClock = clock.load
export const saveClock = clock.save // null — «Удалить часы»
export const subscribeClock = clock.subscribe

// Перемена идущих часов: change получает часы из памяти устройства; вернула их же — писать нечего
export function updateClock(change: (clock: EveningClock) => EveningClock) {
  const before = loadClock()
  if (!before) return
  const after = change(before)
  if (after !== before) saveClock(after)
}

const clockDraft = sharedValue(CLOCK_DRAFT_KEY, parseClockDraft)
export const loadClockDraft = clockDraft.load
export const saveClockDraft = clockDraft.save
export const subscribeClockDraft = clockDraft.subscribe

// Видеопокер (#458, Р-166): счёт и последняя раздача с отметками — после каждого касания. Как часы: память читается
// каждый раз, две вкладки видят одну раздачу; битая запись — null, экран начнёт новый счёт
const videoPoker = sharedValue(VIDEO_KEY, parseVideoPoker)
export const loadVideoPoker = videoPoker.load
export const saveVideoPoker = videoPoker.save
export const subscribeVideoPoker = videoPoker.subscribe

// Звук часов — свой: «ваш ход» от него не зависит. Сначала — включён
export const loadClockSound = () => read(CLOCK_SOUND_KEY) !== 'off'
export const saveClockSound = (on: boolean) => write(CLOCK_SOUND_KEY, on ? '' : 'off')

// Заметки об игроках и подписи цветов (Р-56): копия — в памяти страницы, экраны подписаны на перемены —
// заметка, поправленная за столом, сразу видна у всех мест с этим именем
export type NotesState = { notes: PlayerNotes; labels: NoteLabels }

let notesState: NotesState | undefined // undefined — ещё не читали
const notesListeners = new Set<() => void>()

function parseStored<T>(key: string, parse: (raw: unknown) => T | null): T | null {
  try {
    return parse(JSON.parse(read(key) || '{}'))
  } catch {
    return null
  }
}

export function loadNotes(): NotesState {
  notesState ??= {
    notes: parseStored(NOTES_KEY, parseNotes) ?? {},
    labels: parseStored(LABELS_KEY, parseLabels) ?? {},
  }
  return notesState
}

export function saveNotes(next: NotesState) {
  notesState = next
  write(NOTES_KEY, Object.keys(next.notes).length ? JSON.stringify(next.notes) : '')
  write(LABELS_KEY, Object.keys(next.labels).length ? JSON.stringify(next.labels) : '')
  for (const listener of notesListeners) listener()
}

export function subscribeNotes(listener: () => void): () => void {
  notesListeners.add(listener)
  return () => notesListeners.delete(listener)
}

// Личный «Вид стола» (Р-61): сукно, рубашка, колода — на этом телефоне, в копию идёт.
// Копия — в памяти страницы: каждая карта на экране спрашивает колоду, память браузера читается раз
let myLook: MyLook | undefined // undefined — ещё не читали

export function loadMyLook(): MyLook {
  myLook ??= parseStored(LOOK_KEY, parseMyLook) ?? MY_LOOK_DEFAULT
  return myLook
}

export function saveMyLook(next: MyLook) {
  myLook = next
  write(LOOK_KEY, isDefaultLook(next) ? '' : JSON.stringify(next))
  lookChanged()
}

// Своя рубашка картинкой (#220): data URL сжатой картинки — только на этом устройстве, на сервер и в копию не идёт.
// Копия — в памяти страницы; строка не прошла проверку — картинки нет
let ownBack: string | null | undefined // undefined — ещё не читали

export function loadOwnBack(): string | null {
  if (ownBack === undefined) {
    const stored = read(OWN_BACK_KEY)
    ownBack = isOwnBackUrl(stored) ? stored : null
  }
  return ownBack
}

export const hasOwnBack = () => loadOwnBack() !== null

// Запись с ответом: браузер отказал (нет места, запрещено) — false, прежняя картинка остаётся.
// null — стереть картинку
export function saveOwnBack(url: string | null): boolean {
  try {
    if (url === null) localStorage.removeItem(OWN_BACK_KEY)
    else if (isOwnBackUrl(url)) localStorage.setItem(OWN_BACK_KEY, url)
    else return false
  } catch {
    return false
  }
  ownBack = url
  lookChanged()
  return true
}

// Своя аватарка картинкой (#298, Р-113): data URL 96 × 96 — на этом устройстве; в копию и синхронизацию не идёт,
// в комнату уходит при входе и при смене (useRoom). Как своя рубашка: копия в памяти страницы, запись с ответом
let avatarPicture: string | null | undefined // undefined — ещё не читали

export function loadAvatarPicture(): string | null {
  if (avatarPicture === undefined) {
    const stored = read(AVATAR_KEY)
    avatarPicture = isAvatarPicture(stored) ? stored : null
  }
  return avatarPicture
}

export function saveAvatarPicture(url: string | null): boolean {
  try {
    if (url === null) localStorage.removeItem(AVATAR_KEY)
    else if (isAvatarPicture(url)) localStorage.setItem(AVATAR_KEY, url)
    else return false
  } catch {
    return false
  }
  avatarPicture = url
  lookChanged()
  return true
}

// Своя аватарка за столом: выбор «Моего вида стола» и картинка устройства; null — по умолчанию, по имени
export const loadMyAvatar = (): string | null => myAvatar(loadMyLook().avatar, loadAvatarPicture())

// «Аватарки: показывать / не показывать» (#298) — этого устройства для всех столов, сначала — показывать;
// в копию не идёт. Смена — как смена вида: стол перерисовывается сразу
let avatarsShown: boolean | undefined // undefined — ещё не читали

export function loadAvatarsShown(): boolean {
  avatarsShown ??= read(AVATARS_SHOWN_KEY) !== 'off'
  return avatarsShown
}

export function saveAvatarsShown(on: boolean) {
  avatarsShown = on
  write(AVATARS_SHOWN_KEY, on ? '' : 'off')
  lookChanged()
}

// «Стол: я внизу / как сидим» (#315, Р-116) — этого устройства для всех столов, сначала — «я внизу»; в копию не идёт.
// Смена — как смена вида: стол перерисовывается сразу
let seatedView: boolean | undefined // undefined — ещё не читали

export function loadSeatedView(): boolean {
  seatedView ??= read(SEATED_KEY) === 'on'
  return seatedView
}

export function saveSeatedView(on: boolean) {
  seatedView = on
  write(SEATED_KEY, on ? 'on' : '')
  lookChanged()
}

// Вид стола сменили (свой вид, размер стола или панели) — стол на экране перерисовывается сразу (#243:
// «⚙» за столом). Снимок — номер смены: сам вид стол читает как прежде
let lookVersion = 0
const lookListeners = new Set<() => void>()

function lookChanged() {
  lookVersion++
  for (const listener of lookListeners) listener()
}

export const lookVersionNow = () => lookVersion

export function subscribeLook(listener: () => void): () => void {
  lookListeners.add(listener)
  return () => lookListeners.delete(listener)
}

// «HUD у мест: коротко / подробно» (#243): коротко — «VPIP/PFR · N», подробно — ещё 3-бет (#241).
// Настройка этого устройства для всех столов, сначала — коротко; в копию не идёт
let hudDetailed: boolean | undefined // undefined — ещё не читали
const hudDetailedListeners = new Set<() => void>()

export function loadHudDetailed(): boolean {
  hudDetailed ??= read(HUD_DETAIL_KEY) === 'on'
  return hudDetailed
}

export function saveHudDetailed(on: boolean) {
  hudDetailed = on
  write(HUD_DETAIL_KEY, on ? 'on' : '')
  for (const listener of hudDetailedListeners) listener()
}

export function subscribeHudDetailed(listener: () => void): () => void {
  hudDetailedListeners.add(listener)
  return () => hudDetailedListeners.delete(listener)
}

// Покер-рум на этом телефоне (Р-62): своя «Быстрая комната», суммы за столом в больших блайндах, свои быстрые ставки.
// В копию идут. null — не задано здесь: начальные значения, а восстановление из копии может их дописать
export function loadQuickRoom(): QuickRoom | null {
  return parseStored(QUICK_ROOM_KEY, parseQuickRoom)
}

export function saveQuickRoom(room: QuickRoom | null) {
  write(QUICK_ROOM_KEY, room ? JSON.stringify(room) : '')
}

// Свои игры (#224, Р-85): описания на телефоне ведущего, в копию идут. Нет или битое значение — пустой список
export function loadOwnGames(): OwnGame[] {
  try {
    return parseOwnGames(JSON.parse(read(OWN_GAMES_KEY) || '[]'))
  } catch {
    return []
  }
}

// Пустой список — ключ стирается
export function saveOwnGames(games: OwnGame[]) {
  write(OWN_GAMES_KEY, games.length > 0 ? JSON.stringify(games) : '')
}

// «Стеки и ставки в больших блайндах»: только показ за столом. Копия в памяти страницы — спрашивает каждое место.
// Одна настройка на галочку в «Настройках» и касание своего места за столом (Р-64): подписчики узнают о смене
let bigBlinds: boolean | null | undefined // undefined — ещё не читали
const bigBlindsListeners = new Set<() => void>()

export function loadBigBlindsChoice(): boolean | null {
  if (bigBlinds === undefined) {
    const raw = read(BB_KEY)
    bigBlinds = raw === 'on' ? true : raw === 'off' ? false : null
  }
  return bigBlinds
}

export const loadBigBlinds = () => loadBigBlindsChoice() === true

export function saveBigBlinds(on: boolean) {
  bigBlinds = on
  write(BB_KEY, on ? 'on' : 'off')
  for (const listener of bigBlindsListeners) listener()
}

export function subscribeBigBlinds(listener: () => void): () => void {
  bigBlindsListeners.add(listener)
  return () => bigBlindsListeners.delete(listener)
}

// Свои быстрые ставки: копия в памяти страницы — стол спрашивает их при каждой перемене
let quickBets: QuickBets | null | undefined // undefined — ещё не читали

export function loadQuickBetsChoice(): QuickBets | null {
  if (quickBets === undefined) quickBets = parseStored(BETS_KEY, parseQuickBets)
  return quickBets
}

export const loadQuickBets = (): QuickBets => loadQuickBetsChoice() ?? QUICK_BETS_DEFAULT

// null — «Сбросить»: снова начальные
export function saveQuickBets(bets: QuickBets | null) {
  quickBets = bets
  write(BETS_KEY, bets ? JSON.stringify(bets) : '')
}

// Шаг колеса мыши и «−»/«+» у ползунка (Р-69): «1 ББ» или «0,5 ББ», в копию идёт. null — не выбран: 1 ББ.
// Подписчики — панель хода: выбор в «Настройках» действует на столе сразу
let betStep: BetStep | null | undefined // undefined — ещё не читали
const betStepListeners = new Set<() => void>()

export function loadBetStepChoice(): BetStep | null {
  if (betStep === undefined) betStep = parseBetStep(read(BET_STEP_KEY))
  return betStep
}

export const loadBetStep = (): BetStep => loadBetStepChoice() ?? BET_STEP_DEFAULT

export function saveBetStep(step: BetStep | null) {
  betStep = step
  write(BET_STEP_KEY, step ?? '')
  for (const listener of betStepListeners) listener()
}

export function subscribeBetStep(listener: () => void): () => void {
  betStepListeners.add(listener)
  return () => betStepListeners.delete(listener)
}

// Размер стола и панели ставок на широком окне (Р-63): свой выбор этого устройства, в копию идёт.
// null — не задано: стол во всё место, панель «Средняя». Копия в памяти страницы — стол спрашивает при каждой перемене
let tableSize: number | null | undefined // undefined — ещё не читали
let dockSize: DockSize | null | undefined

export function loadTableSizeChoice(): number | null {
  if (tableSize === undefined) {
    const raw = read(TABLE_SIZE_KEY)
    tableSize = raw ? parseTableSize(Number(raw)) : null
  }
  return tableSize
}

export function saveTableSize(size: number | null) {
  tableSize = size
  write(TABLE_SIZE_KEY, size === null ? '' : String(size))
  lookChanged()
}

export function loadDockSizeChoice(): DockSize | null {
  if (dockSize === undefined) dockSize = parseDockSize(read(DOCK_SIZE_KEY))
  return dockSize
}

export function saveDockSize(size: DockSize | null) {
  dockSize = size
  write(DOCK_SIZE_KEY, size ?? '')
  lookChanged()
}

// Переменные CSS обёртки стола: размер стола и панели (действуют только на широком окне — styles.css)
export const tableFitStyle = (): CSSProperties => tableFitVars(loadTableSizeChoice(), loadDockSizeChoice()) as CSSProperties

// «Что нового» (#261): последний прочитанный id записи CHANGES — у каждого устройства свой, в копию не идёт.
// null — ключа нет (свежая установка или обновилась с версии без окна); память не читается — и тогда null,
// а окно не показывается вовсе: проверяет storageWorks
const WHATS_NEW_KEY = 'fishki.whatsNew.seen'

export function loadSeenChange(): number | null {
  const raw = read(WHATS_NEW_KEY)
  const id = Number(raw)
  return raw !== '' && Number.isInteger(id) && id >= 0 ? id : null
}

export const saveSeenChange = (id: number) => write(WHATS_NEW_KEY, String(id))

// Память браузера работает: записать и прочитать
export function storageWorks(): boolean {
  try {
    localStorage.setItem(CHECK_KEY, '1')
    const back = localStorage.getItem(CHECK_KEY)
    localStorage.removeItem(CHECK_KEY)
    return back === '1'
  } catch {
    return false
  }
}
