// Комната: один стол, его игроки и их соединения. Тонкая обёртка над правилами
// src/poker/: сама правил покера не держит. Памяти между сообщениями нет — объект
// засыпает, поэтому стол читается из хранилища на каждом сообщении и пишется после.
// Хранилище, соединения, часы и «освободить место в реестре» — снаружи (index.ts, тесты)
import {
  CLOSE_ENDED,
  CLOSE_NO_ROOM,
  CLOSE_REPLACED,
  CLOSE_SILENT,
  CLOSE_VERSION,
  ERASED,
  ERASED_DAYS,
  FINISHED,
  NO_ROOM,
  PING,
  PONG,
  PROTOCOL_VERSION,
  SILENT_MS,
  VERSION_ERROR,
  type RosterEntry,
  type ServerMessage,
} from '../../src/poker/protocol'
import { deckFor, shuffle } from '../../src/poker/game'
import { buildDeck, HOLDEM, type Card } from '../../src/poker/cards'
import { finishedHand, handFor, type HistoryHand } from '../../src/poker/history'
import {
  createTable,
  gameFor,
  handle,
  nextDeadline,
  onTime,
  setOnline,
  tableStartedAt,
  viewFor,
  type Settings,
  type TableState,
} from '../../src/poker/table'
import { canRejoin, issueToken, type RandomBytes } from '../../src/poker/tokens'
import { isAvatar } from '../../src/poker/avatar'

// Отказ «комнаты нет» и коды закрытия соединения — общие с экраном, в протоколе
export { CLOSE_ENDED, CLOSE_NO_ROOM, CLOSE_REPLACED, CLOSE_SILENT, CLOSE_VERSION, NO_ROOM, SILENT_MS }

// Комната без ходов дольше этого — стирается
export const IDLE_MS = 24 * 60 * 60 * 1000

// Пока за столом кто-то в сети — будильник раз в CHECK_MS ищет замолчавших. Худший случай
// от пропажи телефона до «вне сети»: PING_MS + SILENT_MS + CHECK_MS — меньше минуты (#64)
export const CHECK_MS = 20_000

export type RoomRecord = {
  code: string
  table: TableState
  tokens: Record<string, string> // игрок → токен возврата
  roster?: RosterEntry[] // постоянные, отмеченные ведущим; у комнат протокола 1 поля нет
  lastMoveAt: number
}

// Часть хранилища объекта, которая нужна комнате (DurableObjectStorage)
export type RoomStorage = {
  get<T>(key: string): Promise<T | undefined>
  put<T>(key: string, value: T): Promise<void>
  list<T>(options: { prefix: string }): Promise<Map<string, T>> // по возрастанию ключа
  deleteAll(): Promise<void>
  getAlarm(): Promise<number | null>
  setAlarm(time: number): Promise<void>
  deleteAlarm(): Promise<void>
}

// Соединение. Отметка «кто это» переживает сон объекта (serializeAttachment)
export type Peer = {
  send(text: string): void
  close(code: number, reason: string): void
  playerId(): string | null
  setPlayerId(id: string, now: number): void
  lastSeen(): number // последний признак жизни: PING или вход
}

export type RoomEnv = {
  storage: RoomStorage
  peers: () => Peer[] // все открытые соединения комнаты
  release: (code: string) => Promise<void> // освободить место в реестре комнат
  random?: RandomBytes // случайность тасовки; нет — Web Crypto (тесты подменяют)
}

const KEY = 'room'

// История раздач вечера (#113): каждая раздача — своей записью «hand:000012», не в столе — стол
// пишется целиком и уходит телефонам на каждый ход. Номер с нулями — по порядку ключей.
// Стирается вместе с комнатой (deleteAll в end)
export const HAND_PREFIX = 'hand:'
export const handKey = (number: number) => HAND_PREFIX + String(number).padStart(6, '0')

// Аватарки игроков (#298, Р-113): id игрока → id рисунка набора или своя картинка — одной записью, не в столе
// (стол уходит всем на каждый ход, картинка — до 8 000 знаков). Телефону — при входе (avatars) и при смене
// (avatar). Стирается вместе с комнатой (deleteAll в end); убранного со стола — сразу
export const AVATARS_KEY = 'avatars'
type Avatars = Record<string, string>

// «Не сохранять» (#465): от комнаты остаётся одна отметка — какой вечер стёрт (startedAt — начало, как у телефона) и до
// какого мига её помнить. Вернувшийся к столу по ней стирает свою копию раздач; комнаты при этом нет (isAlive)
export const ERASED_KEY = 'erased'
export const ERASED_MS = ERASED_DAYS * 24 * 60 * 60 * 1000
export type ErasedMark = { startedAt: number; until: number }

export async function initRoom(
  env: RoomEnv,
  code: string,
  name: unknown,
  settings: Partial<Settings>,
  now: number,
  roster: RosterEntry[] = [],
  regularId: string | null = null,
): Promise<{ ok: true; playerId: string; token: string } | { ok: false; error: string }> {
  if (await env.storage.get<RoomRecord>(KEY)) return { ok: false, error: 'Комната с таким кодом уже есть' }
  const playerId = newPlayerId()
  // Ведущий из постоянных — под именем из списка, как и остальные
  const regular = roster.find((r) => r.id === regularId)
  const hostName = regular ? regular.name : typeof name === 'string' ? name : ''
  const created = createTable(playerId, hostName, settings, now, regular ? regular.id : null)
  if (!created.ok) return created
  const token = issueToken()
  // Ведущий ещё не подключился — вне сети, пока не войдёт
  const table = setOnline(created.state, playerId, false, now)
  // Код достался новой комнате — отметка прежней больше не нужна (#465)
  if (await env.storage.get<ErasedMark>(ERASED_KEY)) await env.storage.deleteAll()
  await env.storage.put<RoomRecord>(KEY, { code, table, tokens: { [playerId]: token }, roster, lastMoveAt: now })
  await env.storage.setAlarm(now + IDLE_MS)
  return { ok: true, playerId, token }
}

export async function isAlive(env: RoomEnv): Promise<boolean> {
  return (await env.storage.get<RoomRecord>(KEY)) !== undefined
}

// Новое соединение: комната есть — список, из кого выбрать себя; нет — сказать и закрыть
export async function open(env: RoomEnv, peer: Peer): Promise<void> {
  const room = await env.storage.get<RoomRecord>(KEY)
  if (room) return sendLobby(peer, room)
  return sendGone(env, peer)
}

// Комнаты нет. Закончили без записи (#465) — сказать это и какой вечер стереть: стола уже нет; иначе — «Комнаты нет»
async function sendGone(env: RoomEnv, peer: Peer): Promise<void> {
  const mark = await env.storage.get<ErasedMark>(ERASED_KEY)
  if (mark) {
    send(peer, { type: 'ended', table: null, reason: ERASED, erased: mark.startedAt })
    peer.close(CLOSE_ENDED, 'room ended')
    return
  }
  send(peer, { type: 'error', error: NO_ROOM })
  peer.close(CLOSE_NO_ROOM, 'no room')
}

export async function message(env: RoomEnv, peer: Peer, raw: string, now: number): Promise<void> {
  // Признаку жизни отвечает платформа (index.ts); дошёл сюда — ответить самим, а не «обновите»
  if (raw === PING) {
    try {
      peer.send(PONG)
    } catch {
      // уже закрыто
    }
    return
  }
  const msg = parse(raw)
  if (!msg || msg.v !== PROTOCOL_VERSION) {
    send(peer, { type: 'error', error: VERSION_ERROR })
    peer.close(CLOSE_VERSION, 'update the app')
    return
  }
  const room = await env.storage.get<RoomRecord>(KEY)
  if (!room) return sendGone(env, peer)
  const me = peer.playerId()
  if (msg.type === 'join') {
    if (me) return send(peer, { type: 'error', error: 'Вы уже за столом' })
    return join(env, room, peer, msg, now)
  }
  if (!me) return send(peer, { type: 'error', error: 'Сначала войдите в комнату' })
  if (msg.type === 'finish') {
    if (me !== room.table.hostId) return send(peer, { type: 'error', error: 'Это может только ведущий' })
    return msg.erase === true ? end(env, room, ERASED, now + ERASED_MS) : end(env, room, FINISHED)
  }
  if (msg.type === 'reseat') return reseat(env, room, peer, me, msg.playerId, now)
  if (msg.type === 'history') return sendHistory(env, peer, me)
  if (msg.type === 'avatar') return changeAvatar(env, me, msg.avatar)
  const r = handle(room.table, me, msg, now, deckOn(env, room.table, msg.type))
  if (!r.ok) return send(peer, { type: 'error', error: r.error })
  await keepHand(env, room.table, r.state)
  room.table = r.state
  room.lastMoveAt = now
  // Убранный со стола не вернётся по токену: войдёт новым; его аватарка стирается
  const gone = Object.keys(room.tokens).filter((id) => !r.state.players.some((p) => p.id === id))
  for (const id of gone) delete room.tokens[id]
  if (gone.length > 0) await forgetAvatars(env, gone)
  await save(env, room, now)
  // Новый срок хода или раздачи «сама» — будильник не позже него
  await wake(env, room, now)
}

// Колода к сообщению: новая раздача, «Перемешать места» и ответ обмена; остальным не нужна
function deckOn(env: RoomEnv, table: TableState, type: unknown): Card[] | undefined {
  if (type === 'start') return newDeck(env, table)
  if (type === 'shuffleSeats') return seatDeck(env)
  return type === 'pickCards' ? drawDeck(env, table) : undefined
}

// Ответ обмена (дро, #392) — заново перемешанная полная колода игры этой раздачи, а не стола: ведущий мог сменить игру
// посреди неё. Нужна, когда остаток раздачи кончился: порядок замешанных карт — случайный, а не порядок сброса.
// Обмена нет — не тасуется; будильнику не нужна: «не меняет» карт не берёт
function drawDeck(env: RoomEnv, table: TableState): Card[] | undefined {
  const game = table.hand?.cards?.game
  return game && table.cardPick?.kind === 'draw' ? shuffle(deckFor(game), env.random) : undefined
}

// Новая раздача с картами на телефонах — колоду тасует комната, стол её только сдаёт.
// Один путь и для «Начать раздачу» ведущего, и для раздачи «сама» из будильника
function newDeck(env: RoomEnv, table: TableState): Card[] | undefined {
  const game = gameFor(table.settings)
  return game ? shuffle(deckFor(game), env.random) : undefined
}

// «Перемешать места» (#316): рассадка и карты розыгрыша кнопки — по колоде 52 карт, перемешанной здесь, при любых
// картах стола: случайность — с сервера, у всех телефонов одна
function seatDeck(env: RoomEnv): Card[] {
  return shuffle(buildDeck(HOLDEM), env.random)
}

// Соединение закрылось: у игрока не осталось других — он вне сети
export async function close(env: RoomEnv, peer: Peer, now: number): Promise<void> {
  const me = peer.playerId()
  if (!me) return
  if (env.peers().some((p) => p !== peer && p.playerId() === me)) return
  const room = await env.storage.get<RoomRecord>(KEY)
  if (!room) return
  room.table = setOnline(room.table, me, false, now)
  await save(env, room, now)
}

// Будильник один на всё: сутки без ходов — стереть; иначе найти пропавших молча, истёкший ход
// сделать за игрока, начать раздачу «сама» — и завести снова на ближайший срок. Может сработать
// повторно или раньше срока: комнаты уже нет — ничего, а отметку «без записи» (#465) — стереть в её срок; срок хода
// сверяет со столом сам стол (onTime).
// Ход по таймеру и раздача «сама» lastMoveAt не двигают — брошенная комната стирается через IDLE_MS
export async function alarm(env: RoomEnv, now: number): Promise<void> {
  const room = await env.storage.get<RoomRecord>(KEY)
  if (!room) return forgetErased(env, now)
  if (now - room.lastMoveAt >= IDLE_MS) return end(env, room, 'Сутки без ходов — комната закрыта')
  const online = () => room.table.players.filter((p) => p.online).length
  const before = online()
  // Телефон сел или пропала сеть — соединение не закрылось, но признаков жизни нет.
  // Вне сети — с последнего признака, а не с момента проверки
  for (const p of env.peers()) {
    const id = p.playerId()
    const seen = p.lastSeen()
    if (!id || now - seen <= SILENT_MS) continue
    p.close(CLOSE_SILENT, 'silent')
    if (!env.peers().some((q) => q.playerId() === id)) room.table = setOnline(room.table, id, false, seen)
  }
  // В сети по столу, а соединения нет (сервер перезапускался и закрытия не видел)
  for (const pl of room.table.players) {
    if (pl.online && !env.peers().some((q) => q.playerId() === pl.id)) room.table = setOnline(room.table, pl.id, false, now)
  }
  let changed = online() !== before
  const timed = onTime(room.table, now, newDeck(env, room.table))
  if (timed) {
    await keepHand(env, room.table, timed)
    room.table = timed
    changed = true
  }
  if (changed) await save(env, room, now)
  await env.storage.setAlarm(nextAlarm(room, now))
}

async function forgetErased(env: RoomEnv, now: number): Promise<void> {
  const mark = await env.storage.get<ErasedMark>(ERASED_KEY)
  if (!mark) return
  if (now >= mark.until) await env.storage.deleteAll()
  else await env.storage.setAlarm(mark.until)
}

// Ближайшее из: срок хода или раздачи «сама» (идут и без ведущего в сети); кто-то в сети —
// проверка через CHECK_MS; сутки после последнего хода
function nextAlarm(room: RoomRecord, now: number): number {
  const times = [room.lastMoveAt + IDLE_MS]
  if (room.table.players.some((p) => p.online)) times.push(now + CHECK_MS)
  const deadline = nextDeadline(room.table)
  if (deadline !== null) times.push(deadline)
  return Math.min(...times)
}

// Ближе назначенный будильник не отодвигаем; нужен раньше — переводим
async function wake(env: RoomEnv, room: RoomRecord, now: number): Promise<void> {
  const at = await env.storage.getAlarm()
  const next = nextAlarm(room, now)
  if (at === null || at > next) await env.storage.setAlarm(next)
}

async function join(
  env: RoomEnv,
  room: RoomRecord,
  peer: Peer,
  msg: Record<string, unknown>,
  now: number,
): Promise<void> {
  const playerId = typeof msg.playerId === 'string' ? msg.playerId : ''
  const token = typeof msg.token === 'string' ? msg.token : ''
  let id = playerId
  if (canRejoin(room.tokens, room.table, playerId, token).ok) {
    // Одно соединение на игрока: старое закрываем
    for (const p of env.peers()) {
      if (p !== peer && p.playerId() === id) p.close(CLOSE_REPLACED, 'joined elsewhere')
    }
    room.table = setOnline(room.table, id, true, now)
  } else {
    // Нет токена или он чужой — новым игроком, а не на чужое место.
    // Отказ — причина и свежий список: пока выбирал, место могли занять
    id = newPlayerId()
    const sit = sitMessage(room, msg)
    const r = 'error' in sit ? sit : handle(room.table, id, { v: PROTOCOL_VERSION, type: 'sit', ...sit }, now)
    if (!r.ok) {
      send(peer, { type: 'error', error: r.error })
      return sendLobby(peer, room)
    }
    room.table = r.state
    room.tokens[id] = issueToken()
  }
  room.lastMoveAt = now
  peer.setPlayerId(id, now)
  send(peer, { type: 'welcome', playerId: id, token: room.tokens[id] })
  // Аватарки (#298): своя — с входом (нет поля — прежняя), вошедшему — все заданные в комнате, до стола
  const avatars = await loadAvatars(env)
  const changed = 'avatar' in msg && putAvatar(avatars, id, msg.avatar)
  if (changed) await env.storage.put<Avatars>(AVATARS_KEY, avatars)
  send(peer, { type: 'avatars', avatars }) // и пустые: после обрыва телефон забывает прежние
  await save(env, room, now)
  if (changed) broadcastAvatar(env, id, avatars[id] ?? null, peer)
  // Игрок в сети — проверки живости идут
  await wake(env, room, now)
}

async function loadAvatars(env: RoomEnv): Promise<Avatars> {
  return (await env.storage.get<Avatars>(AVATARS_KEY)) ?? {}
}

// Аватарка игрока в записи: id набора или картинка не длиннее предела (isAvatar) — ставится, null — стирается
// (по умолчанию); остальное (чужого вида, длиннее предела) отбрасывается. Вернёт, изменилась ли запись
function putAvatar(avatars: Avatars, id: string, avatar: unknown): boolean {
  if (avatar === null) {
    if (!(id in avatars)) return false
    delete avatars[id]
    return true
  }
  if (!isAvatar(avatar) || avatars[id] === avatar) return false
  avatars[id] = avatar
  return true
}

// Сменил аватарку за столом — всем вошедшим одна новая; стол не трогается и не рассылается
async function changeAvatar(env: RoomEnv, me: string, avatar: unknown): Promise<void> {
  const avatars = await loadAvatars(env)
  if (!putAvatar(avatars, me, avatar)) return
  await env.storage.put<Avatars>(AVATARS_KEY, avatars)
  broadcastAvatar(env, me, avatars[me] ?? null)
}

function broadcastAvatar(env: RoomEnv, playerId: string, avatar: string | null, except?: Peer): void {
  for (const p of env.peers()) {
    if (p !== except && p.playerId()) send(p, { type: 'avatar', playerId, avatar })
  }
}

async function forgetAvatars(env: RoomEnv, ids: string[]): Promise<void> {
  const avatars = await loadAvatars(env)
  if (!ids.some((id) => id in avatars)) return
  for (const id of ids) delete avatars[id]
  await env.storage.put<Avatars>(AVATARS_KEY, avatars)
}

// Посадка: под постоянным — имя из списка комнаты; гостем — своё
function sitMessage(
  room: RoomRecord,
  msg: Record<string, unknown>,
): { name: unknown; regularId?: string } | { ok: false; error: string } {
  if (typeof msg.regularId !== 'string') return { name: msg.name }
  const regular = (room.roster ?? []).find((r) => r.id === msg.regularId)
  if (!regular) return { ok: false, error: 'Такого игрока нет в списке комнаты' }
  return { name: regular.name, regularId: regular.id }
}

// Пересадить: новый токен игрока — ведущему, для ссылки на другое устройство.
// Старый токен больше не пускает, соединения игрока закрываются
async function reseat(env: RoomEnv, room: RoomRecord, peer: Peer, me: string, playerId: unknown, now: number): Promise<void> {
  if (me !== room.table.hostId) return send(peer, { type: 'error', error: 'Это может только ведущий' })
  if (typeof playerId !== 'string' || !room.table.players.some((p) => p.id === playerId)) {
    return send(peer, { type: 'error', error: 'Такого игрока нет за столом' })
  }
  if (playerId === me) return send(peer, { type: 'error', error: 'Себя не пересадить — сначала передайте ведение' })
  const token = issueToken()
  room.tokens[playerId] = token
  for (const p of env.peers()) {
    if (p.playerId() === playerId) p.close(CLOSE_REPLACED, 'reseated')
  }
  room.table = setOnline(room.table, playerId, false, now)
  send(peer, { type: 'reseated', playerId, token })
  await save(env, room, now)
}

// Ход стола окончил раздачу (ходом, по таймеру) или «Показать» поменял её запись — записать в историю.
// Пишется до стола: телефон, получивший новый стол, уже найдёт раздачу в истории
async function keepHand(env: RoomEnv, before: TableState, after: TableState): Promise<void> {
  const hand = finishedHand(before, after)
  if (hand) await env.storage.put<HistoryHand>(handKey(hand.number), hand)
}

// История раздач — только запросившему: все раздачи вечера с первой, в его виде
async function sendHistory(env: RoomEnv, peer: Peer, me: string): Promise<void> {
  const hands = await env.storage.list<HistoryHand>({ prefix: HAND_PREFIX })
  send(peer, { type: 'history', hands: [...hands.values()].map((h) => handFor(h, me)) })
}

function sendLobby(peer: Peer, room: RoomRecord): void {
  const seated = room.table.players.flatMap((p) => (p.regularId ? [p.regularId] : []))
  // Стол закрыт (#313) — входящему видно до выбора; открыт — поля нет
  const closed = room.table.settings.closed === true ? { closed: true as const } : {}
  send(peer, { type: 'lobby', roster: room.roster ?? [], seated, ...closed })
}

// Конец комнаты: хранилище стёрто. eraseUntil (#465) — «Не сохранять»: всем — ещё и начало вечера, а в хранилище до этого
// мига остаётся одна отметка — для тех, кого сейчас нет на связи
async function end(env: RoomEnv, room: RoomRecord, reason: string, eraseUntil?: number): Promise<void> {
  const startedAt = tableStartedAt(room.table)
  await env.storage.deleteAlarm()
  await env.storage.deleteAll()
  if (eraseUntil !== undefined) {
    await env.storage.put<ErasedMark>(ERASED_KEY, { startedAt, until: eraseUntil })
    await env.storage.setAlarm(eraseUntil)
  }
  const erased = eraseUntil !== undefined ? { erased: startedAt } : {}
  for (const p of env.peers()) {
    send(p, { type: 'ended', table: viewFor(room.table, p.playerId()), reason, ...erased })
    p.close(CLOSE_ENDED, 'room ended')
  }
  await env.release(room.code)
}

// Сохранить и разослать стол всем, кто вошёл, — каждому свой вид: без колоды и чужих закрытых карт;
// с временем сервера — отсчёт хода на телефоне от остатка
async function save(env: RoomEnv, room: RoomRecord, now: number): Promise<void> {
  await env.storage.put<RoomRecord>(KEY, room)
  for (const p of env.peers()) {
    const id = p.playerId()
    if (id) send(p, { type: 'state', table: viewFor(room.table, id), now })
  }
}

type Body = ServerMessage extends infer M ? (M extends { v: number } ? Omit<M, 'v'> : never) : never

function send(peer: Peer, body: Body): void {
  try {
    peer.send(JSON.stringify({ v: PROTOCOL_VERSION, ...body }))
  } catch {
    // Соединение уже закрыто — игрок получит стол, когда вернётся
  }
}

function parse(raw: string): Record<string, unknown> | null {
  try {
    const x: unknown = JSON.parse(raw)
    return typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function newPlayerId(): string {
  return issueToken().slice(0, 12)
}
