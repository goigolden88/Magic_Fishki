import { describe, expect, it } from 'vitest'
import { buildDeck, HOLDEM, type Card } from '../../src/poker/cards'
import { deckFor, HOLDEM_GAME, shuffle } from '../../src/poker/game'
import { drawSeats, SHUFFLE_BETWEEN } from '../../src/poker/seatDraw'
import type { RandomBytes } from '../../src/poker/tokens'
import type { HistoryHand } from '../../src/poker/history'
import type { OwnGame } from '../../src/poker/ownGame'
import { ERASED, FINISHED, PING_MS, PROTOCOL_VERSION, VERSION_ERROR } from '../../src/poker/protocol'
import { RUN_VOTE_MS } from '../../src/poker/runs'
import { AUTO_START_MS, hiddenOf, HOST_TAKEOVER_MS, SHOWDOWN_MIN_MS, type Settings, type TableState } from '../../src/poker/table'
import { STREET_TOTAL_MS } from '../../src/calc/dealAnimation'
import { roomEvening, roomEveningId } from '../../src/calc/evenings'
import {
  alarm,
  CHECK_MS,
  close,
  CLOSE_ENDED,
  CLOSE_NO_ROOM,
  CLOSE_REPLACED,
  CLOSE_SILENT,
  CLOSE_VERSION,
  ERASED_MS,
  HAND_PREFIX,
  handKey,
  IDLE_MS,
  initRoom,
  isAlive,
  message,
  NO_ROOM,
  open,
  SILENT_MS,
  type RoomRecord,
} from './room'
import { FakePeer, fakeRoom } from './testing'

const send = (r: ReturnType<typeof fakeRoom>, peer: FakePeer, body: Record<string, unknown>, now = 0) =>
  message(r.env, peer, JSON.stringify({ v: PROTOCOL_VERSION, ...body }), now)

const connect = async (r: ReturnType<typeof fakeRoom>) => {
  const peer = new FakePeer()
  r.peers.push(peer)
  await open(r.env, peer)
  return peer
}

const tableOf = (peer: FakePeer) => {
  const states = peer.sent.filter((m) => m.type === 'state')
  return states.at(-1)?.table as TableState
}

const stored = (r: ReturnType<typeof fakeRoom>) => r.storage.get<RoomRecord>('room')

// Присланное после списка входа (его комната шлёт сразу при подключении)
const afterLobby = (peer: FakePeer) => peer.sent.filter((m) => m.type !== 'lobby')

// Комната с ведущим «Ведущий» (вошёл по токену) и игроком «Гость»
async function twoPlayers(settings: Partial<Settings> = {}) {
  const r = fakeRoom()
  const created = await initRoom(r.env, 'ABCDEF', 'Ведущий', settings, 0)
  if (!created.ok) throw new Error(created.error)
  const host = await connect(r)
  await send(r, host, { type: 'join', playerId: created.playerId, token: created.token })
  const guest = await connect(r)
  await send(r, guest, { type: 'join', name: 'Гость' })
  const welcome = guest.sent.find((m) => m.type === 'welcome') as { playerId: string; token: string }
  return { r, host, guest, hostId: created.playerId, hostToken: created.token, guestId: welcome.playerId, guestToken: welcome.token }
}

describe('комната', () => {
  it('создание: ведущий за столом вне сети, будильник через сутки', async () => {
    const r = fakeRoom()
    const created = await initRoom(r.env, 'ABCDEF', 'Ведущий', { startingStack: 500 }, 1000)
    expect(created.ok).toBe(true)
    const room = await stored(r)
    expect(room?.code).toBe('ABCDEF')
    expect(room?.table.players).toMatchObject([{ name: 'Ведущий', chips: 500, online: false }])
    expect(r.storage.alarmAt).toBe(1000 + IDLE_MS)
  })

  it('кривые настройки — комнаты нет', async () => {
    const r = fakeRoom()
    expect(await initRoom(r.env, 'ABCDEF', 'Ведущий', { sb: 20, bb: 10 }, 0)).toEqual({
      ok: false,
      error: 'Блайнды — целые числа, малый не больше большого',
    })
    expect(await stored(r)).toBeUndefined()
  })

  it('своя игра (#224): комната создаётся, сервер тасует её колоду и сдаёт по её описанию', async () => {
    const short5: OwnGame = { id: 'own-s5', name: 'Шорт-5', hole: 5, fromHand: 2, deck: 36, order: 'shortdeck', board: [3, 1, 1], limit: 'pot' }
    const { r, host, guest, hostId, guestId } = await twoPlayers({ cards: 'phones', games: [short5], game: short5.id, maxSeats: 6 })
    expect(tableOf(guest).settings.games).toEqual([short5])
    await send(r, host, { type: 'start' }, 1000)
    const cards = tableOf(guest).hand?.cards
    expect(cards?.game).toMatchObject({ id: 'own-s5', name: 'Шорт-5' })
    expect(tableOf(guest).hand?.limit).toBe('pot')
    // Свои карты видны, чужие — рубашкой; все — из колоды 36
    expect(cards?.hole[guestId]).toHaveLength(5)
    expect(cards?.hole[hostId]).toEqual([null, null, null, null, null])
    const all = (await stored(r))?.table.hand?.cards
    const dealt = [...(all?.hole[guestId] ?? []), ...(all?.hole[hostId] ?? []), ...(all?.deck ?? [])]
    expect(dealt).toHaveLength(36)
    expect(dealt.every((c) => c !== null && !'2345'.includes(c[0]))).toBe(true)
  })

  it('своя игра с неверным описанием — комнаты нет', async () => {
    const omaha7: OwnGame = { id: 'own-o7', name: 'Омаха-7', hole: 7, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }
    for (const [settings, error] of [
      [{ games: [{ ...omaha7, hole: 8 }], maxSeats: 6 }, '„Омаха-7“: карт на руках — от 2 до 7'],
      [{ games: [omaha7], maxSeats: 10 }, '„Омаха-7“: за столом не больше 6 — карт на всех не хватит'],
      [{ games: Array.from({ length: 9 }, (_, i) => ({ ...omaha7, id: `own-g${i}` })), maxSeats: 6 }, 'Своих игр за столом — не больше 8'],
      [{ games: [{ ...omaha7, name: 'О'.repeat(200) }], maxSeats: 6 }, 'Название своей игры — не длиннее 24 знаков'],
    ] as [Partial<Settings>, string][]) {
      const r = fakeRoom()
      expect(await initRoom(r.env, 'ABCDEF', 'Ведущий', { cards: 'phones', ...settings }, 0)).toEqual({ ok: false, error })
      expect(await stored(r)).toBeUndefined()
    }
  })

  it('двое подключились — ход одного сразу видят оба', async () => {
    const { r, host, guest, hostId, guestId } = await twoPlayers()
    expect(host.last()).toMatchObject({ v: PROTOCOL_VERSION, type: 'state' })
    expect(tableOf(host).players.map((p) => [p.id, p.online])).toEqual([
      [hostId, true],
      [guestId, true],
    ])
    await send(r, host, { type: 'start' })
    expect(tableOf(host).hand?.number).toBe(1)
    expect(tableOf(guest)).toEqual(tableOf(host))
    // Хедз-ап: кнопка — ведущий, ходит первым
    await send(r, host, { type: 'act', action: { type: 'call' } })
    expect(tableOf(guest).hand?.seats.map((s) => s.bet)).toEqual([10, 10])
  })

  it('отказ стола — только тому, кто прислал; стол не меняется', async () => {
    const { r, host, guest } = await twoPlayers()
    const before = await stored(r)
    const sentToHost = host.sent.length
    await send(r, guest, { type: 'start' })
    expect(guest.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Это может только ведущий' })
    expect(host.sent.length).toBe(sentToHost)
    expect(await stored(r)).toEqual(before)
  })

  it('переподключение с токеном — на своё место со своим стеком', async () => {
    const { r, host, guest, guestId, guestToken } = await twoPlayers()
    await send(r, host, { type: 'setStack', playerId: guestId, chips: 1234 })
    guest.close(1006, '')
    await close(r.env, guest, 5)
    expect(tableOf(host).players.find((p) => p.id === guestId)).toMatchObject({ online: false, offlineSince: 5 })

    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: guestId, token: guestToken })
    expect(afterLobby(back)[0]).toEqual({ v: PROTOCOL_VERSION, type: 'welcome', playerId: guestId, token: guestToken })
    const me = tableOf(back).players.find((p) => p.id === guestId)
    expect(me).toMatchObject({ seat: 1, chips: 1234, online: true })
    expect(tableOf(back).players.length).toBe(2)
  })

  it('чужой токен — вход новым игроком, а не на чужое место', async () => {
    const { r, hostId } = await twoPlayers()
    const thief = await connect(r)
    await send(r, thief, { type: 'join', playerId: hostId, token: 'не тот', name: 'Чужой' })
    const welcome = afterLobby(thief)[0] as { type: string; playerId: string }
    expect(welcome.type).toBe('welcome')
    expect(welcome.playerId).not.toBe(hostId)
    const table = tableOf(thief)
    expect(table.players.map((p) => p.name)).toEqual(['Ведущий', 'Гость', 'Чужой'])
    expect(table.hostId).toBe(hostId)
  })

  it('без токена и без имени — не садится', async () => {
    const { r } = await twoPlayers()
    const peer = await connect(r)
    await send(r, peer, { type: 'join' })
    expect(afterLobby(peer)).toEqual([{ v: PROTOCOL_VERSION, type: 'error', error: 'Нужно имя' }])
    expect(peer.playerId()).toBeNull()
  })

  it('вход с того же места на другом телефоне — старое соединение закрывается, игрок в сети', async () => {
    const { r, guest, guestId, guestToken, host } = await twoPlayers()
    const other = await connect(r)
    await send(r, other, { type: 'join', playerId: guestId, token: guestToken })
    expect(guest.closed).not.toBeNull()
    await close(r.env, guest, 9)
    expect(tableOf(host).players.find((p) => p.id === guestId)?.online).toBe(true)
  })

  it('сон между сообщениями: стол каждый раз поднимается из хранилища', async () => {
    const { r, host, guest, guestId } = await twoPlayers()
    // Память объекта пуста: всё, что есть у комнаты, — хранилище и отметки на соединениях
    await send(r, host, { type: 'start' })
    const afterStart = await stored(r)
    expect(afterStart?.table.hand?.number).toBe(1)
    r.storage.data.set('room', JSON.stringify(afterStart)) // как после пробуждения
    await send(r, host, { type: 'act', action: { type: 'raise', to: 40 } })
    await send(r, guest, { type: 'act', action: { type: 'call' } })
    const room = await stored(r)
    expect(room?.table.hand?.stage).toBe('flop')
    expect(tableOf(guest)).toEqual(room?.table)
    expect(guest.playerId()).toBe(guestId)
  })

  it('старая версия приложения — «обновите», в комнату не попадает', async () => {
    const { r } = await twoPlayers()
    const before = await stored(r)
    const old = await connect(r)
    await message(r.env, old, JSON.stringify({ v: PROTOCOL_VERSION - 1, type: 'join', name: 'Старый' }), 0)
    expect(afterLobby(old)).toEqual([{ v: PROTOCOL_VERSION, type: 'error', error: VERSION_ERROR }])
    expect(old.closed?.code).toBe(CLOSE_VERSION)
    expect(old.playerId()).toBeNull()
    expect(await stored(r)).toEqual(before)
  })

  it('кода нет — «комнаты нет», соединение закрыто', async () => {
    const r = fakeRoom()
    const peer = await connect(r)
    expect(peer.sent).toEqual([{ v: PROTOCOL_VERSION, type: 'error', error: NO_ROOM }])
    expect(peer.closed?.code).toBe(CLOSE_NO_ROOM)
  })

  it('ведущий завершает игру — комната стирается, все получают итоговый стол', async () => {
    const { r, host, guest } = await twoPlayers()
    await send(r, guest, { type: 'finish' })
    expect(guest.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Это может только ведущий' })

    await send(r, host, { type: 'finish' })
    for (const peer of [host, guest]) {
      expect(peer.last()).toMatchObject({ type: 'ended', reason: 'Ведущий завершил игру' })
      expect(peer.closed?.code).toBe(CLOSE_ENDED)
    }
    expect(r.storage.data.size).toBe(0)
    expect(r.storage.alarmAt).toBeNull()
    expect(r.released).toEqual(['ABCDEF'])
  })

  it('«Не сохранять» (#465): только ведущий; всем — начало вечера, тот же вечер, что у телефона; вернувшийся получает его же', async () => {
    const r = fakeRoom()
    const created = await initRoom(r.env, 'ABCDEF', 'Ведущий', {}, 7000)
    if (!created.ok) throw new Error(created.error)
    const host = await connect(r)
    await send(r, host, { type: 'join', playerId: created.playerId, token: created.token }, 8000)
    const guest = await connect(r)
    await send(r, guest, { type: 'join', name: 'Гость' }, 9000)
    const stranger = await connect(r) // ещё на «Кто вы?»
    const evening = roomEvening('ABCDEF', tableOf(guest), guest.playerId())
    const now = 60_000

    await send(r, guest, { type: 'finish', erase: true }, now)
    expect(guest.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Это может только ведущий' })
    expect(await stored(r)).toBeDefined()

    await send(r, host, { type: 'finish', erase: true }, now)
    for (const peer of [host, guest, stranger]) {
      const last = peer.last() as { type: string; erased: number; table: TableState }
      expect(last).toMatchObject({ type: 'ended', reason: ERASED })
      expect(roomEveningId('ABCDEF', last.erased)).toBe(evening.id)
      expect(last.table.players).toHaveLength(2)
      expect(peer.closed?.code).toBe(CLOSE_ENDED)
    }
    // Место в реестре свободно сразу, комнаты нет, в хранилище — одна отметка
    expect(r.released).toEqual(['ABCDEF'])
    expect(await isAlive(r.env)).toBe(false)
    expect([...r.storage.data.keys()]).toEqual(['erased'])
    expect(r.storage.alarmAt).toBe(now + ERASED_MS)

    // Ответа не дождался и попросил ещё раз (#467): вечер тот же, отметка и её срок — прежние
    await send(r, host, { type: 'finish', erase: true }, now + 11_000)
    expect(host.last()).toMatchObject({ type: 'ended', reason: ERASED, erased: evening.startedAt })
    expect([...r.storage.data.keys()]).toEqual(['erased'])
    expect(r.storage.alarmAt).toBe(now + ERASED_MS)

    // Не был на связи — вернулся за 30 дней: то же, без стола
    const late = await connect(r)
    expect(late.sent).toEqual([{ v: PROTOCOL_VERSION, type: 'ended', table: null, reason: ERASED, erased: evening.startedAt }])
    expect(late.closed?.code).toBe(CLOSE_ENDED)

    // Будильник раньше срока отметку не стирает, в срок — хранилище пустое, дальше — «Комнаты нет»
    await alarm(r.env, now + IDLE_MS)
    expect(r.storage.data.size).toBe(1)
    expect(r.storage.alarmAt).toBe(now + ERASED_MS)
    await alarm(r.env, now + ERASED_MS)
    expect(r.storage.data.size).toBe(0)
    expect((await connect(r)).sent).toEqual([{ v: PROTOCOL_VERSION, type: 'error', error: NO_ROOM }])
    expect(r.released).toEqual(['ABCDEF'])
  })

  it('«Не сохранять» (#465): новая комната с тем же кодом живёт, старая отметка ей не мешает', async () => {
    const { r, host } = await twoPlayers()
    await send(r, host, { type: 'finish', erase: true }, 1000)
    // Кривые настройки — комнаты нет, отметка на месте
    expect((await initRoom(r.env, 'ABCDEF', 'Новый', { sb: 20, bb: 10 }, 2000)).ok).toBe(false)
    expect([...r.storage.data.keys()]).toEqual(['erased'])

    const created = await initRoom(r.env, 'ABCDEF', 'Новый', {}, 2000)
    if (!created.ok) throw new Error(created.error)
    expect(await isAlive(r.env)).toBe(true)
    expect([...r.storage.data.keys()]).toEqual(['room'])
    expect(r.storage.alarmAt).toBe(2000 + IDLE_MS)
    const next = await connect(r)
    expect(next.sent[0]).toMatchObject({ type: 'lobby' })
    await send(r, next, { type: 'join', playerId: created.playerId, token: created.token }, 3000)
    // Обычный конец — без отметки, хранилище пустое
    await send(r, next, { type: 'finish' }, 4000)
    expect(next.last()).toMatchObject({ type: 'ended', reason: FINISHED })
    expect(next.last()).not.toHaveProperty('erased')
    expect(r.storage.data.size).toBe(0)
    expect(r.storage.alarmAt).toBeNull()
  })

  it('сутки без ходов — комната стирается; ход был — будильник переносится', async () => {
    const { r, host, guest } = await twoPlayers()
    await send(r, host, { type: 'start' }, 1000)
    // Оба на связи всё это время — признаки жизни шли
    host.ping(IDLE_MS)
    guest.ping(IDLE_MS)
    await alarm(r.env, IDLE_MS)
    expect(r.storage.alarmAt).toBe(1000 + IDLE_MS)
    expect(await stored(r)).toBeDefined()

    await alarm(r.env, 1000 + IDLE_MS)
    expect(await stored(r)).toBeUndefined()
    expect(host.last()).toMatchObject({ type: 'ended' })
    expect(host.last()).not.toHaveProperty('erased') // раздачи на телефонах остаются (#465)
    expect(r.storage.data.size).toBe(0)
    expect(r.released).toEqual(['ABCDEF'])
    // Повтор будильника — комнаты уже нет, ничего не ломается
    await alarm(r.env, 2 * IDLE_MS)
    expect(r.released).toEqual(['ABCDEF'])
  })

  it('убрать игрока, который ещё в раздаче, нельзя — стол не меняется', async () => {
    const { r, host, guestId } = await twoPlayers()
    await send(r, host, { type: 'start' })
    const before = await stored(r)
    await send(r, host, { type: 'remove', playerId: guestId })
    expect(host.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Игрок в раздаче — уберите после неё' })
    expect(await stored(r)).toEqual(before)
  })

  it('убранный со стола по старому токену не возвращается на место', async () => {
    const { r, host, guestId, guestToken } = await twoPlayers()
    await send(r, host, { type: 'remove', playerId: guestId })
    expect((await stored(r))?.tokens[guestId]).toBeUndefined()
    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: guestId, token: guestToken, name: 'Гость' })
    expect((afterLobby(back)[0] as { playerId: string }).playerId).not.toBe(guestId)
  })

  it('«Стол закрыт» (#313): без токена — отказ и свежий список с пометкой; по токену — на своё место; открыли — входят', async () => {
    const { r, host, guest, guestId, guestToken } = await twoPlayers()
    await send(r, guest, { type: 'closeTable', closed: true })
    expect(guest.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Это может только ведущий' })
    await send(r, host, { type: 'closeTable', closed: true })
    expect(tableOf(guest).settings.closed).toBe(true)
    // Новый по ссылке — отказ с причиной и список входа, в котором стол закрыт
    const stranger = await connect(r)
    expect(stranger.sent).toEqual([{ v: PROTOCOL_VERSION, type: 'lobby', roster: [], seated: [], closed: true }])
    await send(r, stranger, { type: 'join', name: 'Чужой' })
    expect(stranger.sent.slice(1)).toEqual([
      { v: PROTOCOL_VERSION, type: 'error', error: 'Стол закрыт ведущим' },
      { v: PROTOCOL_VERSION, type: 'lobby', roster: [], seated: [], closed: true },
    ])
    expect(stranger.playerId()).toBeNull()
    expect((await stored(r))?.table.players).toHaveLength(2)
    // Свой после обрыва — по токену, на своё место
    guest.close(1006, '')
    await close(r.env, guest, 5)
    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: guestId, token: guestToken })
    expect(afterLobby(back)[0]).toEqual({ v: PROTOCOL_VERSION, type: 'welcome', playerId: guestId, token: guestToken })
    expect(tableOf(back).players.find((p) => p.id === guestId)).toMatchObject({ seat: 1, online: true })
    // Убранный по старому токену на закрытый стол не возвращается
    await send(r, host, { type: 'remove', playerId: guestId })
    const removed = await connect(r)
    await send(r, removed, { type: 'join', playerId: guestId, token: guestToken, name: 'Гость' })
    expect(afterLobby(removed)).toEqual([{ v: PROTOCOL_VERSION, type: 'error', error: 'Стол закрыт ведущим' }])
    // Открыли — ссылка снова работает, пометки в списке нет
    await send(r, host, { type: 'closeTable', closed: false })
    const late = await connect(r)
    expect(late.sent[0]).toEqual({ v: PROTOCOL_VERSION, type: 'lobby', roster: [], seated: [] })
    await send(r, late, { type: 'join', name: 'Чужой' })
    expect(afterLobby(late)[0]).toMatchObject({ type: 'welcome' })
  })
})

// Комната с картами на телефонах: ведущий и двое гостей
async function cardsRoom(settings: Partial<Settings> = {}) {
  const r = fakeRoom()
  const created = await initRoom(r.env, 'ABCDEF', 'Ведущий', { cards: 'phones', ...settings }, 0)
  if (!created.ok) throw new Error(created.error)
  const host = await connect(r)
  await send(r, host, { type: 'join', playerId: created.playerId, token: created.token })
  const guests: { peer: FakePeer; id: string; token: string }[] = []
  for (const name of ['Гость', 'Третий']) {
    const peer = await connect(r)
    await send(r, peer, { type: 'join', name })
    const w = peer.sent.find((m) => m.type === 'welcome') as { playerId: string; token: string }
    guests.push({ peer, id: w.playerId, token: w.token })
  }
  return { r, host, hostId: created.playerId, guests }
}

// Карты, которых этот игрок видеть не должен: колода и чужие закрытые — по столу в хранилище
function secretsFor(room: RoomRecord | undefined, me: string): string[] {
  const cards = room?.table.hand?.cards
  if (!cards) return []
  const others = Object.entries(cards.hole).filter(([id]) => id !== me).flatMap(([, c]) => c)
  return [...cards.deck, ...others].filter((c): c is string => c !== null)
}

const leaked = (peer: FakePeer, secrets: string[]) => {
  const text = JSON.stringify(peer.sent)
  return secrets.filter((c) => text.includes(`"${c}"`))
}

describe('карты на телефонах', () => {
  it('каждому телефону — свои карты; чужих закрытых и колоды в присланном нет', async () => {
    const { r, host, hostId, guests } = await cardsRoom()
    await send(r, host, { type: 'start' })
    const room = await stored(r)
    expect(room?.table.hand?.cards?.deck).toHaveLength(52 - 6)
    for (const { peer, id } of [{ peer: host, id: hostId }, ...guests]) {
      expect(leaked(peer, secretsFor(room, id))).toEqual([])
      const mine = tableOf(peer).hand?.cards?.hole[id]
      expect(mine).toEqual(room?.table.hand?.cards?.hole[id])
      expect(mine?.every((c) => typeof c === 'string')).toBe(true)
      expect(tableOf(peer).hand?.cards?.deck).toEqual([])
    }
  })

  it('омаха (#80): каждому четыре карты, чужих нет; раздача — с пот-лимитом', async () => {
    const { r, host, hostId, guests } = await cardsRoom({ game: 'omaha' })
    await send(r, host, { type: 'start' })
    const room = await stored(r)
    expect(room?.table.hand?.cards?.game.id).toBe('omaha')
    expect(room?.table.hand?.limit).toBe('pot')
    expect(room?.table.hand?.cards?.deck).toHaveLength(52 - 12)
    for (const { peer, id } of [{ peer: host, id: hostId }, ...guests]) {
      expect(leaked(peer, secretsFor(room, id))).toEqual([])
      expect(tableOf(peer).hand?.cards?.hole[id]).toHaveLength(4)
    }
  })

  it('колода — новая каждую раздачу, тасует комната', async () => {
    const { r, host } = await cardsRoom()
    await send(r, host, { type: 'start' })
    const first = (await stored(r))?.table.hand?.cards?.hole
    await send(r, host, { type: 'finish' })
    const again = await cardsRoom()
    await send(again.r, again.host, { type: 'start' })
    // 6 карт из 52 — совпасть случайно почти невозможно
    expect((await stored(again.r))?.table.hand?.cards?.hole).not.toEqual(first)
  })

  it('вышел посреди раздачи и вернулся по токену — его карты на месте', async () => {
    const { r, host, guests } = await cardsRoom()
    await send(r, host, { type: 'start' })
    const [g] = guests
    const mine = (await stored(r))?.table.hand?.cards?.hole[g.id]
    g.peer.close(1006, '')
    await close(r.env, g.peer, 5)
    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: g.id, token: g.token })
    expect(tableOf(back).hand?.cards?.hole[g.id]).toEqual(mine)
    expect(leaked(back, secretsFor(await stored(r), g.id))).toEqual([])
  })

  it('«Пересадить» на новое устройство — карты там же', async () => {
    const { r, host, guests } = await cardsRoom()
    await send(r, host, { type: 'start' })
    const [g] = guests
    await send(r, host, { type: 'reseat', playerId: g.id })
    const reseated = host.sent.find((m) => m.type === 'reseated') as { token: string }
    const phone = await connect(r)
    await send(r, phone, { type: 'join', playerId: g.id, token: reseated.token })
    expect(tableOf(phone).hand?.cards?.hole[g.id]).toEqual((await stored(r))?.table.hand?.cards?.hole[g.id])
  })

  it('сон между сообщениями: раздача с картами доигрывается из хранилища, банк — сам', async () => {
    const { r, host, guests } = await cardsRoom()
    await send(r, host, { type: 'start' })
    // На троих первой ходит кнопка — ведущий
    for (const peer of [host, guests[0].peer]) {
      r.storage.data.set('room', JSON.stringify(await stored(r))) // как после пробуждения
      await send(r, peer, { type: 'act', action: { type: 'allin' } })
    }
    r.storage.data.set('room', JSON.stringify(await stored(r)))
    await send(r, guests[1].peer, { type: 'act', action: { type: 'fold' } })
    const room = await stored(r)
    expect(room?.table.hand).toBeNull()
    expect(room?.table.lastHand?.record?.board).toHaveLength(5)
    expect(Object.keys(room?.table.lastHand?.record?.shown ?? {})).toHaveLength(2)
    expect(room?.table.players.reduce((sum, p) => sum + p.chips, 0)).toBe(3000)
    expect(tableOf(guests[1].peer).lastHand?.record?.board).toEqual(room?.table.lastHand?.record?.board)
  })

  it('конец комнаты посреди раздачи — в итоговом столе тоже только свои карты', async () => {
    const { r, host, hostId, guests } = await cardsRoom()
    await send(r, host, { type: 'start' })
    const room = await stored(r)
    await send(r, host, { type: 'finish' })
    const ended = guests[0].peer.last() as { type: string; table: TableState }
    expect(ended.type).toBe('ended')
    expect(ended.table.hand?.cards?.hole[hostId]).toEqual([null, null])
    expect(leaked(guests[0].peer, secretsFor(room, guests[0].id))).toEqual([])
  })

  it('все спасовали до ривера (#297): остаток борда — в итоге раздачи, в ходе раздачи и в историю — нет', async () => {
    const { r, host, guests } = await cardsRoom()
    await send(r, host, { type: 'start' })
    const board = ((await stored(r))?.table.hand?.cards?.deck ?? []).slice(0, 5)
    expect(board).toHaveLength(5)
    // На троих первой ходит кнопка — ведущий; за ним малый блайнд
    await send(r, host, { type: 'act', action: { type: 'fold' } })
    expect(leaked(guests[0].peer, board)).toEqual([])
    await send(r, guests[0].peer, { type: 'act', action: { type: 'fold' } })
    const room = await stored(r)
    expect(room?.table.hand).toBeNull()
    expect(room?.table.lastHand?.record?.board).toEqual([])
    expect(room?.table.lastHand?.runout).toEqual(board)
    for (const peer of [host, guests[0].peer, guests[1].peer]) expect(tableOf(peer).lastHand?.runout).toEqual(board)
    for (const [key, value] of r.storage.data) if (key !== 'room') expect(JSON.stringify(value)).not.toContain('runout')
  })

  it('комната без настройки карт — живые, как раньше: колоды у раздачи нет', async () => {
    const { r, host } = await twoPlayers()
    await send(r, host, { type: 'start' })
    expect((await stored(r))?.table.hand?.cards).toBeUndefined()
  })
})

// Мак на вскрытии (#279): раздача с картами, подложенными в хранилище после «Начать». hole — по местам от кнопки:
// первый слева от неё, …, кнопка последней; stacks — остаток стека у мест так же, по порядку (нет — как был)
async function rig(r: ReturnType<typeof fakeRoom>, hole: Card[][], board: Card[], stacks: (number | null)[] = []) {
  const room = (await stored(r)) as RoomRecord
  const hand = room.table.hand as NonNullable<TableState['hand']>
  const n = hand.seats.length
  const ids = Array.from({ length: n }, (_, k) => hand.seats[(hand.button + 1 + k) % n].id)
  const cards = hand.cards as NonNullable<typeof hand.cards>
  cards.hole = Object.fromEntries(ids.map((id, k) => [id, hole[k]]))
  const used = [...hole.flat(), ...board]
  cards.deck = [...board, ...deckFor(HOLDEM_GAME).filter((c) => !used.includes(c))]
  stacks.forEach((chips, k) => {
    const seat = hand.seats.find((s) => s.id === ids[k])
    if (seat && chips !== null) seat.chips = chips
  })
  r.storage.data.set('room', JSON.stringify(room))
  return ids
}

// Ходы по очереди: ход — от того, чья очередь; 'pass' — чек, а есть что уравнять — колл
async function moves(r: ReturnType<typeof fakeRoom>, peers: Map<string, FakePeer>, list: (Record<string, unknown> | 'pass')[]) {
  for (const m of list) {
    const hand = (await stored(r))?.table.hand
    if (!hand) throw new Error('раздача уже кончилась')
    const seat = hand.seats[hand.toAct]
    const action = m === 'pass' ? { type: hand.currentBet > seat.bet ? 'call' : 'check' } : m
    await send(r, peers.get(seat.id) as FakePeer, { type: 'act', action })
  }
}

const recordOf = (peer: FakePeer) => tableOf(peer).lastHand?.record

describe('мак на вскрытии (#279)', () => {
  const BOARD: Card[] = ['2s', '7h', '9d', 'Jc', '3c']

  async function headsUp(settings: Partial<Settings>, hole: Card[][]) {
    const t = await twoPlayers({ cards: 'phones', ...settings })
    await send(t.r, t.host, { type: 'start' })
    const ids = await rig(t.r, hole, BOARD)
    const peers = new Map([
      [t.hostId, t.host],
      [t.guestId, t.guest],
    ])
    return { ...t, ids, peers }
  }

  it('двое на вскрытии, проигравший второй — сброшен: его карт и руки нет в виде соперника', async () => {
    // Хедз-ап, ставок на ривере нет — первым открывает первый слева от кнопки: у него тузы, у кнопки — король старший
    const t = await headsUp({ muck: 'auto' }, [['Ah', 'Ad'], ['Kh', 'Qh']])
    const [first, second] = t.ids
    await moves(t.r, t.peers, Array(8).fill('pass'))
    const room = await stored(t.r)
    expect(room?.table.lastHand?.record?.mucked).toEqual([second])
    const winner = t.peers.get(first) as FakePeer
    const loser = t.peers.get(second) as FakePeer
    expect(recordOf(winner)?.shown).toEqual({ [first]: ['Ah', 'Ad'] })
    expect(recordOf(winner)?.hands[second]).toBeUndefined()
    expect(recordOf(winner)?.best?.[second]).toBeUndefined()
    expect(JSON.stringify(winner.sent.filter((m) => m.type === 'state').at(-1))).not.toContain('"Kh"')
    expect(hiddenOf(recordOf(loser))).toEqual({ [second]: ['Kh', 'Qh'] })
    expect(recordOf(loser)?.hands[second]).toBe(room?.table.lastHand?.record?.hands[second])
    // История раздач — так же
    await send(t.r, winner, { type: 'history' })
    const history = winner.last() as { type: string; hands: HistoryHand[] }
    expect(JSON.stringify(history.hands)).not.toContain('"Kh"')
  })

  it('проигравший первый — открыт', async () => {
    const t = await headsUp({ muck: 'auto' }, [['Kh', 'Qh'], ['Ah', 'Ad']])
    await moves(t.r, t.peers, Array(8).fill('pass'))
    const record = (await stored(t.r))?.table.lastHand?.record
    expect(Object.keys(record?.shown ?? {}).sort()).toEqual([...t.ids].sort())
    expect(record?.mucked).toBeUndefined()
  })

  it('олл-ин, торговаться больше некому, — открыты все', async () => {
    const t = await headsUp({ muck: 'auto' }, [['Ah', 'Ad'], ['Kh', 'Qh']])
    await moves(t.r, t.peers, [{ type: 'allin' }, 'pass'])
    const record = (await stored(t.r))?.table.lastHand?.record
    expect(Object.keys(record?.shown ?? {}).sort()).toEqual([...t.ids].sort())
    expect(record?.mucked).toBeUndefined()
  })

  it('без поля muck — как раньше: открыты оба', async () => {
    const t = await headsUp({}, [['Ah', 'Ad'], ['Kh', 'Qh']])
    await moves(t.r, t.peers, Array(8).fill('pass'))
    const record = (await stored(t.r))?.table.lastHand?.record
    expect(Object.keys(record?.shown ?? {}).sort()).toEqual([...t.ids].sort())
    expect(record?.mucked).toBeUndefined()
  })

  it('побочный банк, взятый вторым, — второй открыт; хуже его — сброшен', async () => {
    const { r, host, hostId, guests } = await cardsRoom({ muck: 'auto' })
    const peers = new Map([[hostId, host], ...guests.map((g) => [g.id, g.peer] as [string, FakePeer])])
    await send(r, host, { type: 'start' })
    // Слева от кнопки (малый блайнд) — 95 в стеке и тузы: олл-ин, основной банк его; побочный — короли у дам
    const [short, kings, queens] = await rig(r, [['Ah', 'Ad'], ['Kh', 'Kd'], ['Qh', 'Qd']], BOARD, [95])
    await moves(r, peers, ['pass', { type: 'allin' }, 'pass', 'pass', { type: 'raise', to: 50 }, 'pass', 'pass', 'pass', 'pass', 'pass'])
    const last = (await stored(r))?.table.lastHand
    expect(last?.pots.map((p) => p.winners)).toEqual([[short], [kings]])
    expect(Object.keys(last?.record?.shown ?? {}).sort()).toEqual([short, kings].sort())
    expect(last?.record?.mucked).toEqual([queens])
    expect(JSON.stringify(recordOf(peers.get(kings) as FakePeer))).not.toContain('"Qd"')
  })

  it('хай/лоу: взявший лоу открыт, хуже по обеим — сброшен', async () => {
    const game: OwnGame = { id: 'own-h8', name: 'Холдем хай/лоу', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', hiLo: true }
    const { r, host, hostId, guests } = await cardsRoom({ muck: 'auto', games: [game], game: game.id })
    const peers = new Map([[hostId, host], ...guests.map((g) => [g.id, g.peer] as [string, FakePeer])])
    await send(r, host, { type: 'start' })
    expect((await stored(r))?.table.hand?.cards?.game.hiLo).toBe(true)
    // У этой игры та же колода из 52, что у холдема: первый слева от кнопки — тройка королей, второй — валеты, кнопка — лоу
    const [kings, jacks, low] = await rig(r, [['Ks', 'Kd'], ['Jc', 'Jh'], ['Ah', '3c']], ['2s', '4h', '7d', 'Kc', 'Qs'])
    await moves(r, peers, Array(12).fill('pass'))
    const record = (await stored(r))?.table.lastHand?.record
    expect(record?.split).toEqual([{ hi: [kings], lo: [low] }])
    expect(Object.keys(record?.shown ?? {}).sort()).toEqual([kings, low].sort())
    expect(record?.mucked).toEqual([jacks])
  })

  it('другой режим — отказ', async () => {
    const created = await initRoom(fakeRoom().env, 'ABCDEF', 'Ведущий', { cards: 'phones', muck: 'other' as 'auto' }, 0)
    expect(created).toMatchObject({ ok: false, error: 'Вскрытие — все открывают, мак сам или мак по выбору' })
  })
})

describe('мак по выбору (#286)', () => {
  const BOARD: Card[] = ['2s', '7h', '9d', 'Jc', '3c']
  const LOSER: Card[] = ['Kh', 'Qh']

  // Карт проигравшего в тексте нет. Смотреть — только присланное после rig: до него у раздачи колода случайная,
  // и победителю могли прийти свои Kh или Qh (#319)
  const noLoserCards = (value: unknown) => {
    const text = JSON.stringify(value)
    for (const card of LOSER) expect(text).not.toContain(`"${card}"`)
  }

  // Хедз-ап, ставок нет: первым открывает первый слева от кнопки (тузы), кнопка (король старший) — решает
  async function decided() {
    const t = await twoPlayers({ cards: 'phones', muck: 'manual', autoStart: 'fast' })
    await send(t.r, t.host, { type: 'start' })
    const [winner, loser] = await rig(t.r, [['Ah', 'Ad'], LOSER], BOARD)
    const peers = new Map([
      [t.hostId, t.host],
      [t.guestId, t.guest],
    ])
    const winnerPeer = peers.get(winner) as FakePeer
    const riggedFrom = winnerPeer.sent.length
    await moves(t.r, peers, Array(8).fill('pass'))
    // Присланное победителю за раздачу мака — после подложенных карт
    const winnerSince = () => winnerPeer.sent.slice(riggedFrom)
    return { ...t, peers, winner: winnerPeer, loser: peers.get(loser) as FakePeer, loserId: loser, winnerSince }
  }

  it('пауза: банк отдан, карт решающего нет у соперника, будильник — на конец паузы', async () => {
    const t = await decided()
    const table = (await stored(t.r))?.table as TableState
    expect(table.hand).toBeNull()
    expect(table.muckVote).toMatchObject({ players: [t.loserId], answers: {} })
    expect(table.nextHandAt).toBeNull()
    expect(t.r.storage.alarmAt).toBe(table.muckVote?.deadline)
    expect(recordOf(t.winner)?.shown[t.loserId]).toBeUndefined()
    noLoserCards(t.winnerSince())
    expect(tableOf(t.loser).muckVote?.players).toEqual([t.loserId])
    // Ведущий во время паузы раздачу не начинает
    await send(t.r, t.host, { type: 'start' })
    expect(t.host.last()).toMatchObject({ type: 'error', error: 'Игроки решают, показать ли карты, — подождите несколько секунд' })
  })

  it('«Сбросить» — карт нет у соперника и в истории; раздача «сама» — после паузы', async () => {
    const t = await decided()
    await send(t.r, t.loser, { type: 'muck', show: false }, 5000)
    const table = (await stored(t.r))?.table as TableState
    expect(table.muckVote).toBeNull()
    expect(table.nextHandAt).toBe(5000 + AUTO_START_MS.fast)
    expect(recordOf(t.winner)?.mucked).toEqual([t.loserId])
    expect(recordOf(t.winner)?.shown[t.loserId]).toBeUndefined()
    expect(recordOf(t.winner)?.hands[t.loserId]).toBeUndefined()
    noLoserCards(t.winnerSince())
    await send(t.r, t.winner, { type: 'history' })
    const history = t.winner.last() as { type: string; hands: HistoryHand[] }
    expect(history.type).toBe('history')
    expect(history.hands.length).toBeGreaterThan(0)
    noLoserCards(history.hands)
    // Второй ответ — отказ
    await send(t.r, t.loser, { type: 'muck', show: true }, 5000)
    expect(t.loser.last()).toMatchObject({ type: 'error', error: 'Выбора «показать или сбросить» сейчас нет' })
  })

  it('«Показать» — карты видны сопернику и в истории', async () => {
    const t = await decided()
    await send(t.r, t.loser, { type: 'muck', show: true })
    expect(recordOf(t.winner)?.shown[t.loserId]).toEqual(['Kh', 'Qh'])
    expect(recordOf(t.winner)?.mucked).toBeUndefined()
    await send(t.r, t.winner, { type: 'history' })
    expect(JSON.stringify(t.winner.last())).toContain('"Kh"')
  })

  it('не ответил — будильник в конце паузы открывает карты и взводит раздачу «сама»', async () => {
    const t = await decided()
    const deadline = (await stored(t.r))?.table.muckVote?.deadline as number
    await alarm(t.r.env, deadline)
    const table = (await stored(t.r))?.table as TableState
    expect(table.muckVote).toBeNull()
    expect(table.nextHandAt).toBe(deadline + AUTO_START_MS.fast)
    expect(recordOf(t.winner)?.shown[t.loserId]).toEqual(['Kh', 'Qh'])
  })

  it('ответ чужого — отказ', async () => {
    const t = await decided()
    await send(t.r, t.winner, { type: 'muck', show: false })
    expect(t.winner.last()).toMatchObject({ type: 'error', error: 'Показать или сбросить решает тот, кто проиграл на вскрытии' })
  })
})

const ROSTER = [
  { id: 'r-anna', name: 'Анна' },
  { id: 'r-boris', name: 'Борис' },
  { id: 'r-vera', name: 'Вера' },
]

// Комната с отмеченными постоянными; ведущий — Анна
async function withRoster() {
  const r = fakeRoom()
  const created = await initRoom(r.env, 'ABCDEF', 'кто угодно', {}, 0, ROSTER, 'r-anna')
  if (!created.ok) throw new Error(created.error)
  const host = await connect(r)
  await send(r, host, { type: 'join', playerId: created.playerId, token: created.token })
  return { r, host, hostId: created.playerId }
}

describe('вход по списку постоянных', () => {
  it('при подключении — список отмеченных и кто из них уже за столом', async () => {
    const { r, host } = await withRoster()
    expect(tableOf(host).players).toMatchObject([{ name: 'Анна', regularId: 'r-anna' }])
    const peer = await connect(r)
    expect(peer.sent).toEqual([{ v: PROTOCOL_VERSION, type: 'lobby', roster: ROSTER, seated: ['r-anna'] }])
    expect((await stored(r))?.roster).toEqual(ROSTER)
  })

  it('выбрал себя — садится под именем из списка, связь с постоянным на месте', async () => {
    const { r, host } = await withRoster()
    const boris = await connect(r)
    await send(r, boris, { type: 'join', regularId: 'r-boris', name: 'Боря' })
    expect(afterLobby(boris)[0]).toMatchObject({ type: 'welcome' })
    expect(tableOf(host).players.map((p) => [p.name, p.regularId])).toEqual([
      ['Анна', 'r-anna'],
      ['Борис', 'r-boris'],
    ])
    // Гость — своё имя, без связи
    const guest = await connect(r)
    await send(r, guest, { type: 'join', name: 'Гость Гена' })
    expect(tableOf(host).players.at(-1)).toMatchObject({ name: 'Гость Гена', regularId: null })
    expect((await connect(r)).sent[0]).toMatchObject({ type: 'lobby', seated: ['r-anna', 'r-boris'] })
  })

  it('место уже занято или игрока нет в списке — отказ и свежий список', async () => {
    const { r } = await withRoster()
    const first = await connect(r)
    await send(r, first, { type: 'join', regularId: 'r-vera' })
    const second = await connect(r)
    await send(r, second, { type: 'join', regularId: 'r-vera' })
    expect(second.sent.slice(1)).toEqual([
      { v: PROTOCOL_VERSION, type: 'error', error: 'Этот игрок уже за столом' },
      { v: PROTOCOL_VERSION, type: 'lobby', roster: ROSTER, seated: ['r-anna', 'r-vera'] },
    ])
    expect(second.playerId()).toBeNull()
    const stranger = await connect(r)
    await send(r, stranger, { type: 'join', regularId: 'r-нет', name: 'Чужой' })
    expect(afterLobby(stranger)).toEqual([{ v: PROTOCOL_VERSION, type: 'error', error: 'Такого игрока нет в списке комнаты' }])
  })
})

describe('пересадить на другое устройство', () => {
  it('ведущий получает новый токен игрока; старое устройство отключено и по старому токену не войдёт', async () => {
    const { r, host, guest, guestId, guestToken } = await twoPlayers()
    await send(r, host, { type: 'reseat', playerId: guestId }, 7)
    const reseated = host.sent.find((m) => m.type === 'reseated') as { playerId: string; token: string }
    expect(reseated.playerId).toBe(guestId)
    expect(reseated.token).not.toBe(guestToken)
    expect(guest.closed?.code).toBe(CLOSE_REPLACED)
    expect(tableOf(host).players.find((p) => p.id === guestId)).toMatchObject({ online: false, offlineSince: 7 })

    const old = await connect(r)
    await send(r, old, { type: 'join', playerId: guestId, token: guestToken })
    expect(afterLobby(old)[0]).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Нужно имя' })

    const phone = await connect(r)
    await send(r, phone, { type: 'join', playerId: guestId, token: reseated.token })
    expect(afterLobby(phone)[0]).toEqual({ v: PROTOCOL_VERSION, type: 'welcome', playerId: guestId, token: reseated.token })
    expect(tableOf(phone).players.find((p) => p.id === guestId)).toMatchObject({ seat: 1, online: true })
  })

  it('только ведущий, только сидящего и не себя', async () => {
    const { r, host, guest, hostId, guestId } = await twoPlayers()
    await send(r, guest, { type: 'reseat', playerId: hostId })
    expect(guest.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Это может только ведущий' })
    await send(r, host, { type: 'reseat', playerId: 'никто' })
    expect(host.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Такого игрока нет за столом' })
    await send(r, host, { type: 'reseat', playerId: hostId })
    expect(host.last()).toMatchObject({ type: 'error' })
    expect(guest.closed).toBeNull()
    expect((await stored(r))?.tokens[guestId]).toBeDefined()
  })
})

describe('«Перемешать места» (#316)', () => {
  // Предсказуемая «случайность» комнаты: колоду тасует сервер, а не телефон
  const fixed: RandomBytes = (b) => {
    for (let i = 0; i < b.length; i++) b[i] = (i * 37 + 11) % 256
    return b
  }

  it('колода — с сервера: рассадка и карты розыгрыша по ней, у всех телефонов одни; присланная колода — мимо', async () => {
    const { r, host, guests } = await cardsRoom({ cards: 'live' })
    r.env.random = fixed
    const before = (await stored(r))!.table.players
    const expected = drawSeats(before, before.map((p) => p.id), shuffle(buildDeck(HOLDEM), fixed))
    await send(r, host, { type: 'shuffleSeats', deck: buildDeck(HOLDEM) }, 5)
    const room = await stored(r)
    expect(room?.table.seatDraw).toEqual({ at: 5, cards: expected.cards, button: expected.button })
    expect(Object.fromEntries(room!.table.players.map((p) => [p.id, p.seat]))).toEqual(expected.seats)
    for (const peer of [host, ...guests.map((g) => g.peer)]) {
      expect(tableOf(peer).seatDraw).toEqual(room?.table.seatDraw)
      expect(tableOf(peer).players).toEqual(room?.table.players)
    }
  })

  it('и при картах на телефонах — первая раздача с кнопкой у старшей карты', async () => {
    const { r, host } = await cardsRoom()
    await send(r, host, { type: 'shuffleSeats' })
    const drawn = (await stored(r))!.table
    const winner = drawn.seatDraw!.button
    expect(Object.values(drawn.seatDraw!.cards)).toHaveLength(3)
    await send(r, host, { type: 'start' })
    const room = await stored(r)
    const hand = room!.table.hand!
    expect(hand.seats[hand.button].id).toBe(winner)
    expect(room?.table.seatDraw).toBeNull()
  })

  it('не ведущий и во время раздачи — отказ', async () => {
    const { r, host, guests } = await cardsRoom()
    await send(r, guests[0].peer, { type: 'shuffleSeats' })
    expect(guests[0].peer.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Это может только ведущий' })
    await send(r, host, { type: 'start' })
    await send(r, host, { type: 'shuffleSeats' })
    expect(host.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: SHUFFLE_BETWEEN })
  })
})

// Вечер по часам, шаг — секунда: кто жив, подаёт признак жизни (beats), будильник срабатывает,
// когда назначен. Идёт до `until` или конца; возвращает момент, когда `until` стало верным
async function run(
  r: ReturnType<typeof fakeRoom>,
  peers: FakePeer[],
  beats: (peer: FakePeer, t: number) => boolean,
  from: number,
  to: number,
  until: (t: number) => boolean = () => false,
): Promise<number | null> {
  for (let t = from; t <= to; t += 1000) {
    for (const p of peers) if (!p.closed && beats(p, t)) p.ping(t)
    if (r.storage.alarmAt !== null && r.storage.alarmAt <= t) await alarm(r.env, t)
    if (until(t)) return t
  }
  return null
}

const everyPing = (_: FakePeer, t: number) => t % PING_MS === 0
const playerOf = (peer: FakePeer, id: string) => tableOf(peer).players.find((p) => p.id === id)

describe('кто вне сети и с какого момента', () => {
  it('вход заводит проверки живости; никого в сети — будильник снова на сутки', async () => {
    const { r, host, guest } = await twoPlayers()
    expect(r.storage.alarmAt).toBe(CHECK_MS)
    host.close(1006, '')
    await close(r.env, host, 1000)
    guest.close(1006, '')
    await close(r.env, guest, 1000)
    await alarm(r.env, CHECK_MS)
    expect(r.storage.alarmAt).toBe(IDLE_MS)
  })

  it('телефон ведущего пропал молча — вне сети меньше чем через минуту, «Взять ведение» — меньше чем через две', async () => {
    // Пропал в разные моменты между признаками жизни и проверками
    for (const gone of [1000, 7000, 14_000, 15_000, 29_000, 41_000]) {
      const { r, host, guest, hostId, guestId } = await twoPlayers()
      const beats = (p: FakePeer, t: number) => everyPing(p, t) && (p !== host || t < gone)
      const off = await run(r, [host, guest], beats, 0, gone + 120_000, () => playerOf(guest, hostId)?.online === false)
      expect(off).not.toBeNull()
      expect(off! - gone).toBeLessThanOrEqual(60_000)
      expect(host.closed?.code).toBe(CLOSE_SILENT)
      // Вне сети — с последнего признака жизни
      const since = playerOf(guest, hostId)!.offlineSince!
      expect(since).toBeLessThanOrEqual(gone)
      expect(since).toBeGreaterThan(gone - PING_MS - 1000)

      await send(r, guest, { type: 'takeHost' }, since + HOST_TAKEOVER_MS)
      expect(guest.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Ведущий вне сети меньше минуты — подождите' })
      const take = since + HOST_TAKEOVER_MS + 1
      expect(take - gone).toBeLessThanOrEqual(120_000)
      await send(r, guest, { type: 'takeHost' }, take)
      expect(tableOf(guest).hostId).toBe(guestId)
    }
  })

  it('пропал обычный игрок — вне сети меньше чем через минуту, ведущий пропускает его ход', async () => {
    const { r, host, guest, guestId } = await twoPlayers()
    await send(r, host, { type: 'start' })
    await send(r, host, { type: 'act', action: { type: 'call' } })
    const gone = 5000
    const beats = (p: FakePeer, t: number) => everyPing(p, t) && (p !== guest || t < gone)
    const off = await run(r, [host, guest], beats, 0, 120_000, () => playerOf(host, guestId)?.online === false)
    expect(off! - gone).toBeLessThanOrEqual(60_000)
    const hand = tableOf(host).hand
    await send(r, host, { type: 'skip' })
    expect(host.last()).toMatchObject({ type: 'state' })
    expect(tableOf(host).hand).not.toEqual(hand)
  })

  it('вернулся — снова в сети на своём месте; ведение назад само не переходит', async () => {
    const { r, host, guest, hostId, hostToken, guestId } = await twoPlayers()
    const beats = (p: FakePeer, t: number) => everyPing(p, t) && p !== host
    await run(r, [host, guest], beats, 0, 60_000)
    expect(playerOf(guest, hostId)?.online).toBe(false)
    await send(r, guest, { type: 'takeHost' }, 200_000)
    expect(tableOf(guest).hostId).toBe(guestId)

    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: hostId, token: hostToken }, 210_000)
    expect(playerOf(guest, hostId)).toMatchObject({ seat: 0, online: true, offlineSince: null })
    expect(tableOf(back).hostId).toBe(guestId)
    // Живёт дальше — проверки его не трогают
    const later = await run(r, [back, guest], everyPing, 210_000, 400_000, () => playerOf(guest, hostId)?.online === false)
    expect(later).toBeNull()
  })

  it('экран погас на 20 секунд — «вне сети» не появляется', async () => {
    const { r, host, guest, guestId } = await twoPlayers()
    // Экран тёмный с 16-й по 36-ю секунду: признаков нет; включился — признак сразу
    const beats = (p: FakePeer, t: number) => (p !== guest ? everyPing(p, t) : t === 36_000 || (everyPing(p, t) && (t < 16_000 || t > 36_000)))
    const off = await run(r, [host, guest], beats, 0, 200_000, () => playerOf(host, guestId)?.online === false)
    expect(off).toBeNull()
    expect(guest.closed).toBeNull()
  })

  it('экран погас дольше — вне сети, а после включения снова в сети', async () => {
    const { r, host, guest, guestId, guestToken } = await twoPlayers()
    const beats = (p: FakePeer, t: number) => everyPing(p, t) && (p !== guest || t < 16_000)
    await run(r, [host, guest], beats, 0, 70_000)
    expect(playerOf(host, guestId)?.online).toBe(false)
    // Проснулся: соединение закрыто сервером — экран открывает новое с тем же местом
    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: guestId, token: guestToken }, 75_000)
    expect(playerOf(host, guestId)?.online).toBe(true)
  })

  it('закрытие соединения после проверки — «вне сети с» не сдвигается', async () => {
    const { r, host, guest, hostId } = await twoPlayers()
    host.ping(15_000)
    guest.ping(50_000)
    await alarm(r.env, 50_000)
    expect(playerOf(guest, hostId)).toMatchObject({ online: false, offlineSince: 15_000 })
    await close(r.env, host, 90_000)
    expect(playerOf(guest, hostId)?.offlineSince).toBe(15_000)
  })

  it('двое жмут «Взять ведение» почти разом — ведение у одного, второму понятный отказ', async () => {
    const { r, host, guest, hostId, guestId } = await twoPlayers()
    const third = await connect(r)
    await send(r, third, { type: 'join', name: 'Третий' })
    const beats = (p: FakePeer, t: number) => everyPing(p, t) && p !== host
    await run(r, [host, guest, third], beats, 0, 60_000)
    expect(playerOf(guest, hostId)?.online).toBe(false)
    await send(r, guest, { type: 'takeHost' }, 100_000)
    await send(r, third, { type: 'takeHost' }, 100_001)
    expect(tableOf(third).hostId).toBe(guestId)
    expect(third.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Ведущий в сети — ведение не взять' })
  })

  it('сервер перезапустился: закрытий не видел — проверка ставит «вне сети», переподключились — снова в сети', async () => {
    const { r, host, guest, hostId, hostToken, guestId, guestToken } = await twoPlayers()
    // Перезапуск: соединения оборваны, а закрытия комната не получила
    host.close(1006, '')
    guest.close(1006, '')
    await alarm(r.env, CHECK_MS)
    const room = await stored(r)
    expect(room?.table.players.map((p) => p.online)).toEqual([false, false])
    expect(r.storage.alarmAt).toBe(IDLE_MS)

    const h = await connect(r)
    await send(r, h, { type: 'join', playerId: hostId, token: hostToken }, 30_000)
    const g = await connect(r)
    await send(r, g, { type: 'join', playerId: guestId, token: guestToken }, 31_000)
    expect(tableOf(g).players.map((p) => p.online)).toEqual([true, true])
    expect(r.storage.alarmAt).toBe(30_000 + CHECK_MS)
    const off = await run(r, [h, g], everyPing, 31_000, 200_000, () => tableOf(g).players.some((p) => !p.online))
    expect(off).toBeNull()
  })

  it('молчание измеряется порогом SILENT_MS: тишина ровно на пороге — ещё в сети', async () => {
    const { r, guest, hostId, host } = await twoPlayers()
    host.ping(10_000)
    guest.ping(10_000 + SILENT_MS)
    await alarm(r.env, 10_000 + SILENT_MS)
    expect(playerOf(guest, hostId)?.online).toBe(true)
    await alarm(r.env, 10_001 + SILENT_MS)
    expect(playerOf(guest, hostId)?.online).toBe(false)
  })
})

const T = 30_000 // время на ход в тестах — 30 с
const foldBody = { type: 'act', action: { type: 'fold' } }

describe('время на ход и раздача «сама» — будильником комнаты', () => {
  it('ведущий вне сети — его ход истекает сам; у телефонов — стол и время сервера', async () => {
    const { r, host, guest, hostId } = await twoPlayers({ turnSeconds: 30 })
    await send(r, host, { type: 'start' }, 1000)
    expect(guest.last()).toMatchObject({ type: 'state', now: 1000 })
    expect(tableOf(guest).turn).toEqual({ hand: 1, move: 0, deadline: 1000 + T })
    host.close(1006, '')
    await close(r.env, host, 2000)
    guest.ping(CHECK_MS)
    await alarm(r.env, CHECK_MS)
    // Ближайшее — срок хода, раньше следующей проверки живости
    expect(r.storage.alarmAt).toBe(1000 + T)
    guest.ping(1000 + T)
    await alarm(r.env, 1000 + T)
    expect(tableOf(guest).hand?.log).toMatchObject([{ playerId: hostId, type: 'fold', timeout: true }])
    expect(guest.last()).toMatchObject({ type: 'state', now: 1000 + T })
    // Ход по таймеру — не ход людей: сутки без ходов считаются от старта
    expect((await stored(r))?.lastMoveAt).toBe(1000)
  })

  it('будильник сработал дважды — второй раз ничего не делает', async () => {
    const { r, host, guest } = await twoPlayers({ turnSeconds: 30 })
    await send(r, host, { type: 'start' }, 1000)
    await send(r, host, { type: 'act', action: { type: 'call' } }, 2000)
    for (const p of [host, guest]) p.ping(2000 + T)
    await alarm(r.env, 2000 + T)
    expect(tableOf(guest).hand?.stage).toBe('flop') // гость — чек по времени
    const before = await stored(r)
    const sent = guest.sent.length
    await alarm(r.env, 2000 + T)
    expect(guest.sent.length).toBe(sent)
    expect(await stored(r)).toEqual(before)
    // Сработал раньше срока — тоже ничего
    await alarm(r.env, 2000 + T + 1)
    expect(guest.sent.length).toBe(sent)
  })

  it('запас времени (#223): при создании и в настройках стола доходит до стола; будильник — на конец запаса', async () => {
    const { r, host, guest, hostId } = await twoPlayers({ turnSeconds: 30, timeBank: 15 })
    expect(tableOf(guest).settings.timeBank).toBe(15)
    expect(tableOf(guest).timeBank).toEqual({ [hostId]: 15_000, [tableOf(guest).players[1].id]: 15_000 })
    await send(r, host, { type: 'tableSettings', timeBank: 30 }, 500)
    expect(tableOf(guest).settings.timeBank).toBe(30)
    await send(r, host, { type: 'start' }, 1000)
    for (const p of [host, guest]) p.ping(1000 + T)
    await alarm(r.env, 1000 + T)
    // Время на ход вышло — ход ведущего продлён на его запас, хода за него нет
    expect(tableOf(guest).turn).toEqual({ hand: 1, move: 0, deadline: 1000 + T + 30_000, bank: { playerId: hostId, from: 1000 + T } })
    expect(tableOf(guest).hand?.log).toEqual([])
    expect(r.storage.alarmAt).toBe(1000 + T + CHECK_MS)
    for (const p of [host, guest]) p.ping(1000 + T + 30_000)
    await alarm(r.env, 1000 + T + 30_000)
    expect(tableOf(guest).hand?.log).toMatchObject([{ playerId: hostId, type: 'fold', timeout: true }])
    expect(tableOf(guest).timeBank?.[hostId]).toBe(0)
  })

  it('«Прогнать несколько раз» (#167): выбор дошедших — прогон дважды; не ответили до срока — будильник, один борд', async () => {
    const both = await twoPlayers({ cards: 'phones', maxRuns: 2 })
    await send(both.r, both.host, { type: 'start' }, 1000)
    await send(both.r, both.host, { type: 'act', action: { type: 'allin' } }, 2000)
    await send(both.r, both.guest, { type: 'act', action: { type: 'call' } }, 3000)
    expect(tableOf(both.guest).runVote).toMatchObject({ max: 2, deadline: 3000 + RUN_VOTE_MS, answers: {} })
    expect(both.r.storage.alarmAt).toBe(3000 + RUN_VOTE_MS)
    await send(both.r, both.host, { type: 'runChoice', times: 2 }, 4000)
    await send(both.r, both.guest, { type: 'runChoice', times: 2 }, 5000)
    const done = (await stored(both.r))?.table
    expect(done?.hand).toBeNull()
    expect(done?.lastHand?.record?.runs).toHaveLength(2)
    expect(Object.values(done?.lastHand?.payouts ?? {}).reduce((a, b) => a + b, 0)).toBe(2000)

    const silent = await twoPlayers({ cards: 'phones', maxRuns: 2 })
    await send(silent.r, silent.host, { type: 'start' }, 1000)
    await send(silent.r, silent.host, { type: 'act', action: { type: 'allin' } }, 2000)
    await send(silent.r, silent.guest, { type: 'act', action: { type: 'call' } }, 3000)
    await send(silent.r, silent.host, { type: 'runChoice', times: 2 }, 4000)
    for (const p of [silent.host, silent.guest]) p.ping(3000 + RUN_VOTE_MS)
    await alarm(silent.r.env, 3000 + RUN_VOTE_MS)
    const table = tableOf(silent.guest)
    expect(table.hand).toBeNull()
    expect(table.runVote).toBeNull()
    expect(table.lastHand?.record?.board).toHaveLength(5)
    expect(table.lastHand?.record?.runs).toBeUndefined()
  })

  it('никого в сети — будильник прямо на срок хода', async () => {
    const { r, host, guest } = await twoPlayers({ turnSeconds: 30 })
    await send(r, host, { type: 'start' }, 1000)
    for (const p of [host, guest]) {
      p.close(1006, '')
      await close(r.env, p, 2000)
    }
    await alarm(r.env, CHECK_MS)
    expect(r.storage.alarmAt).toBe(1000 + T)
  })

  it('карты на телефонах: раздача «сама» сдаёт карты, каждому — только свои', async () => {
    const { r, host, hostId, guests } = await cardsRoom({ autoStart: 'fast' })
    await send(r, host, { type: 'start' }, 1000)
    // На троих первой ходит кнопка — ведущий; двое сбросили — банк третьему без вскрытия
    await send(r, host, foldBody, 2000)
    await send(r, guests[0].peer, foldBody, 3000)
    expect((await stored(r))?.table.nextHandAt).toBe(3000 + AUTO_START_MS.fast)
    expect(r.storage.alarmAt).toBe(3000 + AUTO_START_MS.fast)
    const everyone = [{ peer: host, id: hostId }, ...guests]
    const sentBefore = everyone.map(({ peer }) => peer.sent.length)
    await alarm(r.env, 3000 + AUTO_START_MS.fast)
    const room = await stored(r)
    expect(room?.table.hand?.number).toBe(2)
    expect(room?.table.hand?.cards?.deck).toHaveLength(52 - 6)
    everyone.forEach(({ peer, id }, i) => {
      expect(tableOf(peer).hand?.cards?.hole[id]?.every((c) => typeof c === 'string')).toBe(true)
      // Карты прошлой раздачи вернулись в колоду (свои в её записи взявший видит) — смотрим новую раздачу
      const text = JSON.stringify(peer.sent.slice(sentBefore[i]).map((m) => (m.table as TableState | undefined)?.hand))
      expect(secretsFor(room, id).filter((c) => text.includes(`"${c}"`))).toEqual([])
    })
  })

  it('ва-банк с докруткой: раздача «сама» — после докрутки и 6 с вскрытия (#384)', async () => {
    const { r, host, guest, hostId, guestId } = await twoPlayers({ cards: 'phones', autoStart: 'fast' })
    const peers = new Map([
      [hostId, host],
      [guestId, guest],
    ])
    await send(r, host, { type: 'start' }, 1000)
    // У взявшего (слева от кнопки, тузы) фишек меньше — у проигравшей кнопки после раздачи остаются
    await rig(r, [['Ah', 'Ad'], ['Kh', 'Qh']], ['2s', '7h', '9d', 'Jc', '3c'], [300, null])
    for (const [type, now] of [['allin', 2000], ['call', 3000]] as const) {
      const hand = (await stored(r))?.table.hand as NonNullable<TableState['hand']>
      await send(r, peers.get(hand.seats[hand.toAct].id) as FakePeer, { type: 'act', action: { type } }, now)
    }
    const table = (await stored(r))?.table as TableState
    expect(table.hand).toBeNull()
    expect(table.lastHand?.record?.board).toHaveLength(5)
    expect(table.players.every((p) => p.chips > 0)).toBe(true)
    expect(table.nextHandAt).toBe(3000 + 3 * STREET_TOTAL_MS + SHOWDOWN_MIN_MS)
    expect(r.storage.alarmAt).toBe(3000 + 3 * STREET_TOTAL_MS + SHOWDOWN_MIN_MS)
  })

  it('брошенная комната: все ушли — раздачи идут, пока не пропускают, и через сутки комната стирается', async () => {
    const { r, host, guests } = await cardsRoom({ turnSeconds: 10, autoStart: 'fast' })
    await send(r, host, { type: 'start' }, 1000)
    for (const p of [host, ...guests.map((g) => g.peer)]) {
      p.close(1006, '')
      await close(r.env, p, 2000)
    }
    let last = 0
    for (let n = 0; n < 200 && r.storage.alarmAt !== null; n++) {
      last = r.storage.alarmAt
      await alarm(r.env, last)
    }
    expect(r.released).toEqual(['ABCDEF'])
    expect(last).toBe(1000 + IDLE_MS)
  })
})

describe('«Программа вечера» (#421): колода — по игре, которую сдадут', () => {
  const program: Settings['program'] = { games: [{ game: 'holdem' }, { game: 'shortdeck' }], change: 'hands', every: 1, order: 'list' }
  // Все карты идущей раздачи: сколько в колоде и есть ли двойки — пятёрки
  const deckOf = async (r: ReturnType<typeof fakeRoom>) => {
    const cards = (await stored(r))!.table.hand!.cards!
    const all = [...cards.deck, ...Object.values(cards.hole).flat()] as Card[]
    return [cards.game.id, all.length, all.some((c) => '2345'.includes(c[0]))]
  }
  // На троих первой ходит кнопка: раздача 1 — ведущий, раздача 2 — первый гость
  const foldTwo = async (t: Awaited<ReturnType<typeof cardsRoom>>, from: number, now: number) => {
    const peers = [t.host, ...t.guests.map((g) => g.peer)]
    for (const k of [from, from + 1]) await send(t.r, peers[k % 3], foldBody, now)
  }

  it('по кнопке ведущего: холдем → шорт-дек → холдем; программа — у всех телефонов, и после переподключения', async () => {
    const t = await cardsRoom({ program })
    for (const [i, expected] of [['holdem', 52, true], ['shortdeck', 36, false], ['holdem', 52, true]].entries()) {
      await send(t.r, t.host, { type: 'start' }, 1000 * i)
      expect(await deckOf(t.r)).toEqual(expected)
      await foldTwo(t, i, 1000 * i)
    }
    const state = (await stored(t.r))!.table.program
    expect(state).toMatchObject({ pass: 2, at: 1, step: 4 })
    const [g] = t.guests
    expect(tableOf(g.peer).program).toEqual(state)
    const back = await connect(t.r)
    await send(t.r, back, { type: 'join', playerId: g.id, token: g.token }, 9000)
    expect(tableOf(back).program).toEqual(state)
  })

  it('раздача «сама» по будильнику — тоже', async () => {
    const t = await cardsRoom({ program, autoStart: 'fast' })
    await send(t.r, t.host, { type: 'start' }, 1000)
    await foldTwo(t, 0, 2000)
    for (const [k, expected] of [['shortdeck', 36, false], ['holdem', 52, true]].entries()) {
      const at = (await stored(t.r))!.table.nextHandAt!
      await alarm(t.r.env, at)
      expect(await deckOf(t.r)).toEqual(expected)
      await foldTwo(t, k + 1, at + 1000)
    }
  })

  it('ведущий пропустил игру на отсчёте — будильник сдаёт уже следующую', async () => {
    const t = await cardsRoom({ program: { ...program, every: 5 }, autoStart: 'fast' })
    await send(t.r, t.host, { type: 'start' }, 1000)
    await foldTwo(t, 0, 2000)
    await send(t.r, t.host, { type: 'programSkip', step: 1, on: true }, 3000)
    await alarm(t.r.env, 2000 + AUTO_START_MS.fast)
    expect(await deckOf(t.r)).toEqual(['shortdeck', 36, false])
  })
})

describe('обмен карт (дро, #392)', () => {
  const DRAW: OwnGame = { id: 'own-d', name: 'Дро', hole: 5, fromHand: 'any', deck: 52, order: 'standard', board: [0], limit: 'nolimit', draw: 1 }

  // Комната на троих в начале обмена (мгновение 1000): первым меняет первый гость, кнопка — ведущий
  async function drawing(settings: Partial<Settings> = {}) {
    const t = await cardsRoom({ games: [DRAW], game: DRAW.id, maxSeats: 6, ...settings })
    const peers = new Map([[t.hostId, t.host], ...t.guests.map((g) => [g.id, g.peer] as [string, FakePeer])])
    for (const body of [{ type: 'start' }, ...['call', 'call', 'check'].map((type) => ({ type: 'act', action: { type } }))]) {
      const hand = (await stored(t.r))?.table.hand
      await send(t.r, hand ? (peers.get(hand.seats[hand.toAct].id) as FakePeer) : t.host, body, 1000)
    }
    return t
  }

  it('свежая колода приходит с ответом — по игре раздачи, даже если у стола игра уже другая; карты видит только хозяин', async () => {
    const { r, host, guests } = await drawing()
    const [g1, g2] = guests
    // Остаток раздачи кончился — весь обмен из свежей колоды; игру стола сменили посреди раздачи
    const room = (await stored(r)) as RoomRecord
    const before = room.table.hand!.cards!.hole
    room.table.hand!.cards!.deck = []
    room.table.settings.game = 'shortdeck'
    r.storage.data.set('room', JSON.stringify(room))
    const sent = [host, g2.peer].map((p) => p.sent.length)

    await send(r, g1.peer, { type: 'pickCards', cards: [0, 1, 2, 3, 4], draw: 1 }, 2000)
    const cards = (await stored(r))!.table.hand!.cards!
    const drawn = cards.hole[g1.id] as Card[]
    expect(new Set([...Object.values(cards.hole).flat(), ...cards.deck]).size).toBe(52 - 5)
    expect(drawn.filter((c) => before[g1.id].includes(c))).toEqual([])
    expect(tableOf(g1.peer).hand?.cards?.hole[g1.id]).toEqual(drawn)
    for (const [i, peer] of [host, g2.peer].entries()) {
      const text = JSON.stringify(peer.sent.slice(sent[i]))
      expect([...drawn, ...before[g1.id]].filter((c) => text.includes(`"${c}"`))).toEqual([])
      expect(tableOf(peer).hand?.cards?.discards).toEqual([{ street: 'preflop', playerId: g1.id, count: 5 }])
      expect(tableOf(peer).cardPick).toMatchObject({ turn: g2.id, answers: {} })
    }
    // Вернулся по токену — новые карты и что сбросил на месте
    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: g1.id, token: g1.token }, 3000)
    expect(tableOf(back).hand?.cards?.hole[g1.id]).toEqual(drawn)
    expect(tableOf(back).hand?.cards?.discards).toEqual([{ street: 'preflop', playerId: g1.id, count: 5, cards: before[g1.id], drawn }])
  })

  it('будильник двигает черёд: не ответил — «не меняет», следующему — полный срок', async () => {
    const { r, host, guests } = await drawing({ turnSeconds: 10 })
    const all = [host, ...guests.map((g) => g.peer)]
    const before = (await stored(r))!.table.hand!.cards!
    expect(r.storage.alarmAt).toBe(1000 + 10_000)
    for (const p of all) p.ping(11_000)
    await alarm(r.env, 11_000)
    const table = (await stored(r))!.table
    expect(table.cardPick).toMatchObject({ turn: guests[1].id, deadline: 21_000 })
    expect(table.hand!.cards!.hole).toEqual(before.hole)
    expect(table.hand!.cards!.deck).toEqual(before.deck)
    expect(r.storage.alarmAt).toBe(21_000)
    expect(tableOf(host).hand?.cards?.discards).toEqual([{ street: 'preflop', playerId: guests[0].id, count: 0 }])
  })

  it('мест больше шести — комнаты нет', async () => {
    const created = await initRoom(fakeRoom().env, 'ABCDEF', 'Ведущий', { cards: 'phones', games: [DRAW], game: DRAW.id, maxSeats: 7 }, 0)
    expect(created).toEqual({ ok: false, error: '„Дро“: за столом не больше 6' })
  })
})

// Запросить историю раздач — ответ приходит только запросившему
async function historyOf(r: ReturnType<typeof fakeRoom>, peer: FakePeer): Promise<HistoryHand[]> {
  await send(r, peer, { type: 'history' })
  const m = peer.last() as { type: string; hands: HistoryHand[] }
  expect(m.type).toBe('history')
  return m.hands
}

const handKeys = (r: ReturnType<typeof fakeRoom>) => [...r.storage.data.keys()].filter((k) => k.startsWith(HAND_PREFIX))

describe('история раздач вечера (#113)', () => {
  it('карты на телефонах: раздача — своей записью; карты взявшего без вскрытия — только ему, «Показать» — всем', async () => {
    const { r, host, hostId, guests } = await cardsRoom()
    const [g1, g2] = guests
    expect(await historyOf(r, host)).toEqual([])
    // Кнопка — ведущий: он и первый гость сбросили — банк второму гостю без вскрытия
    await send(r, host, { type: 'start' })
    await send(r, host, foldBody)
    const othersSent = [host, g1.peer].map((p) => p.sent.length)
    await send(r, g1.peer, foldBody)
    // Закрытые по игрокам (#278): взявший без вскрытия и двое сбросивших
    const hidden = hiddenOf((await stored(r))?.table.lastHand?.record)
    expect(Object.keys(hidden).sort()).toEqual([hostId, g1.id, g2.id].sort())
    const cards = hidden[g2.id] ?? []
    expect(handKeys(r)).toEqual([handKey(1)])

    const mine = await historyOf(r, g2.peer)
    expect(mine[0].record?.hidden).toEqual({ [g2.id]: cards })
    for (const [peer, id] of [[host, hostId], [g1.peer, g1.id]] as const) {
      const hands = await historyOf(r, peer)
      expect(hands.map((h) => h.number)).toEqual([1])
      expect(hands[0].record?.hidden).toEqual({ [id]: hidden[id] })
      expect(hands[0].record?.seats.map((s) => s.name)).toEqual(['Ведущий', 'Гость', 'Третий'])
    }
    // Ни в истории, ни в столе чужим его карты не ушли
    for (const [i, peer] of [host, g1.peer].entries()) {
      const text = JSON.stringify(peer.sent.slice(othersSent[i]))
      expect(cards.filter((c) => text.includes(`"${c}"`))).toEqual([])
    }

    // «Показать» одну после раздачи — запись переписана: она видна всем, вторая — по-прежнему только ему
    await send(r, g2.peer, { type: 'show', cards: [0] })
    const shown = await historyOf(r, host)
    expect(shown[0].record?.shown[g2.id]).toEqual([cards[0], null])
    expect(JSON.stringify(shown)).not.toContain(`"${cards[1]}"`)

    // Вторая раздача: ведущий пропускает ходы двоих — банк большому блайнду
    await send(r, host, { type: 'start' })
    await send(r, host, { type: 'skip' })
    await send(r, host, { type: 'skip' })
    expect(handKeys(r)).toEqual([handKey(1), handKey(2)])
    const both = await historyOf(r, g1.peer)
    expect(both.map((h) => h.number)).toEqual([1, 2])
    expect(both[0].record?.shown[g2.id]).toEqual([cards[0], null])
    // Карты сбросивших в показанные не попадают
    expect(Object.keys(both[1].record?.shown ?? {})).toEqual([])
  })

  it('сбросивший (#278): «Показать» одну и обе после раздачи; в раздаче и после новой — отказ; чужим закрытые не уходят', async () => {
    const { r, host, hostId, guests } = await cardsRoom()
    const [g1, g2] = guests
    const startSent = [host, g1.peer, g2.peer].map((p) => p.sent.length)
    // Кнопка — ведущий: сбросил первым; во время раздачи показать нельзя
    await send(r, host, { type: 'start' })
    await send(r, host, foldBody)
    await send(r, host, { type: 'show', cards: [0] })
    expect(host.last()).toMatchObject({ type: 'error', error: 'Показать карты можно, когда раздача кончится, — до новой' })
    // Первый гость сбросил — банк второму без вскрытия
    await send(r, g1.peer, foldBody)
    const hidden = hiddenOf((await stored(r))?.table.lastHand?.record)
    const hostCards = hidden[hostId]
    const g1Cards = hidden[g1.id]
    expect(hostCards).toHaveLength(2)
    expect(g1Cards).toHaveLength(2)

    // Ведущий показывает одну: её видят все, вторую — никто, кроме него
    await send(r, host, { type: 'show', cards: [1] })
    expect(tableOf(g2.peer).lastHand?.record?.shown[hostId]).toEqual([null, hostCards[1]])
    expect((await historyOf(r, g1.peer))[0].record?.shown[hostId]).toEqual([null, hostCards[1]])
    for (const [i, peer] of [g1.peer, g2.peer].entries()) {
      expect(JSON.stringify(peer.sent.slice(startSent[i + 1]))).not.toContain(`"${hostCards[0]}"`)
    }
    // Закрытые первого гостя — ни ведущему, ни второму гостю
    for (const [i, peer] of [host, g2.peer].entries()) {
      const text = JSON.stringify(peer.sent.slice(startSent[i === 0 ? 0 : 2]))
      expect(g1Cards.filter((c) => text.includes(`"${c}"`))).toEqual([])
    }

    // Первый гость показывает обе разом — видны всем, в истории тоже
    await send(r, g1.peer, { type: 'show', cards: [0, 1] })
    expect(tableOf(host).lastHand?.record?.shown[g1.id]).toEqual(g1Cards)
    expect((await historyOf(r, g2.peer))[0].record?.shown[g1.id]).toEqual(g1Cards)
    expect(Object.keys(hiddenOf((await stored(r))?.table.lastHand?.record)).sort()).toEqual([hostId, g2.id].sort())

    // Новая раздача — прошлую показать поздно
    await send(r, host, { type: 'start' })
    await send(r, host, { type: 'show', cards: [0] })
    expect(host.last()).toMatchObject({ type: 'error', error: 'Показать карты можно, когда раздача кончится, — до новой' })
  })

  it('живые карты, 150 раздач: стол на каждый ход не растёт; вошедший позже получает всю историю; стирается с комнатой', async () => {
    const { r, host, guest } = await twoPlayers()
    const sizes: number[] = []
    for (let n = 1; n <= 150; n++) {
      await send(r, host, { type: 'start' })
      await send(r, host, { type: 'skip' }) // кнопка — малый блайнд — пас
      const pots = (await stored(r))?.table.hand?.pots ?? []
      await send(r, host, { type: 'award', winners: pots.map((p) => p.eligible) })
      if (n === 10 || n === 150) sizes.push(JSON.stringify(guest.last()).length)
    }
    expect(guest.last()).toMatchObject({ type: 'state' })
    // Растут только числа (стеки, счётчики HUD) — на знаки, а не на раздачи
    expect(sizes[1] - sizes[0]).toBeLessThan(100)
    expect(handKeys(r)).toHaveLength(150)

    // Вошёл после всех раздач — история с первой
    const late = await connect(r)
    await send(r, late, { type: 'join', name: 'Поздний' })
    const hands = await historyOf(r, late)
    expect(hands.map((h) => h.number)).toEqual(Array.from({ length: 150 }, (_, i) => i + 1))
    expect(hands[0].record).toBeUndefined()
    expect(hands[0].live?.seats.map((s) => [s.name, s.chips])).toEqual([
      ['Ведущий', 1000],
      ['Гость', 1000],
    ])
    expect(hands[0].live?.log.map((e) => e.type)).toEqual(['fold'])
    expect(hands[0].pots).toEqual([{ amount: 10, winners: [hands[0].live?.seats[1].id] }])

    await send(r, host, { type: 'finish' })
    expect(handKeys(r)).toEqual([])
  })

  it('история — только вошедшему', async () => {
    const { r } = await twoPlayers()
    const stranger = await connect(r)
    await send(r, stranger, { type: 'history' })
    expect(stranger.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Сначала войдите в комнату' })
  })
})

describe('аватарки (#298)', () => {
  const picture = 'data:image/webp;base64,' + 'A'.repeat(4000)
  const avatarsOf = (peer: FakePeer) => peer.sent.filter((m) => m.type === 'avatar' || m.type === 'avatars')

  it('с входом — в своей записи; вошедшему позже — все; в столе и в state их нет', async () => {
    const { r, host, guest, guestId } = await twoPlayers()
    await send(r, guest, { type: 'avatar', avatar: picture })
    expect(host.last()).toEqual({ v: PROTOCOL_VERSION, type: 'avatar', playerId: guestId, avatar: picture })
    const late = await connect(r)
    await send(r, late, { type: 'join', name: 'Поздний', avatar: 'cat' })
    const lateId = (late.sent.find((m) => m.type === 'welcome') as { playerId: string }).playerId
    expect(late.sent.find((m) => m.type === 'avatars')).toEqual({
      v: PROTOCOL_VERSION,
      type: 'avatars',
      avatars: { [guestId]: picture, [lateId]: 'cat' },
    })
    expect(avatarsOf(host).at(-1)).toEqual({ v: PROTOCOL_VERSION, type: 'avatar', playerId: lateId, avatar: 'cat' })
    // Стол — без картинок: ни в хранилище, ни в рассылке на каждый ход
    await send(r, host, { type: 'start' })
    const states = [...host.sent, ...guest.sent, ...late.sent].filter((m) => m.type === 'state')
    expect(states.length).toBeGreaterThan(0)
    expect(JSON.stringify(states)).not.toContain('base64')
    expect(JSON.stringify(states)).not.toContain('"cat"')
    expect(r.storage.data.get('room')).not.toContain('base64')
    expect(await r.storage.get('avatars')).toEqual({ [guestId]: picture, [lateId]: 'cat' })
  })

  it('длинная и чужого вида строка отбрасывается; null — снова по умолчанию', async () => {
    const { r, host, guest, guestId } = await twoPlayers()
    const head = 'data:image/webp;base64,'
    const bad = [
      head + 'A'.repeat(8000 - head.length + 1), // длиннее предела
      'data:image/png;base64,AAAA', // не WebP и не JPEG
      'data:image/svg+xml;base64,AAAA',
      'javascript:alert(1)',
      head + 'AA")',
      'dragon', // не из набора
      42,
      { id: 'cat' },
    ]
    // Вошедшему — пустой список аватарок комнаты; кривые — никому не уходят
    expect(avatarsOf(host)).toEqual([{ v: PROTOCOL_VERSION, type: 'avatars', avatars: {} }])
    for (const avatar of bad) await send(r, guest, { type: 'avatar', avatar })
    expect(avatarsOf(host)).toHaveLength(1)
    expect(await r.storage.get('avatars')).toBeUndefined()
    // Ровно предел — принимается
    const edge = head + 'A'.repeat(8000 - head.length)
    await send(r, guest, { type: 'avatar', avatar: edge })
    expect(await r.storage.get('avatars')).toEqual({ [guestId]: edge })
    // Та же ещё раз — никому не шлётся
    const sent = host.sent.length
    await send(r, guest, { type: 'avatar', avatar: edge })
    expect(host.sent.length).toBe(sent)
    await send(r, guest, { type: 'avatar', avatar: null })
    expect(host.last()).toEqual({ v: PROTOCOL_VERSION, type: 'avatar', playerId: guestId, avatar: null })
    expect(await r.storage.get('avatars')).toEqual({})
    // Кривая при входе — вход идёт, аватарки нет
    const other = await connect(r)
    await send(r, other, { type: 'join', name: 'Третий', avatar: bad[0] })
    expect(other.playerId()).not.toBeNull()
    expect(await r.storage.get('avatars')).toEqual({})
  })

  it('не вошедшему — «Сначала войдите»; возврат по токену без поля — прежняя; убран — стёрта; конец — всё стёрто', async () => {
    const { r, host, guest, guestId, guestToken } = await twoPlayers()
    const stranger = await connect(r)
    await send(r, stranger, { type: 'avatar', avatar: 'sun' })
    expect(stranger.last()).toEqual({ v: PROTOCOL_VERSION, type: 'error', error: 'Сначала войдите в комнату' })

    await send(r, guest, { type: 'avatar', avatar: 'moon' })
    const back = await connect(r)
    await send(r, back, { type: 'join', playerId: guestId, token: guestToken })
    expect(afterLobby(back)[0]).toMatchObject({ type: 'welcome', playerId: guestId })
    expect(back.sent.find((m) => m.type === 'avatars')).toMatchObject({ avatars: { [guestId]: 'moon' } })

    await send(r, host, { type: 'remove', playerId: guestId })
    expect(await r.storage.get('avatars')).toEqual({})

    await send(r, host, { type: 'avatar', avatar: 'heart' })
    await send(r, host, { type: 'finish' })
    expect(r.storage.data.size).toBe(0)
  })
})
