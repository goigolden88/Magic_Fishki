import { describe, expect, it } from 'vitest'
import { HI_LO_DECK_ERROR, ownGamesError, type OwnGame } from '../../src/poker/ownGame'
import { PROTOCOL_VERSION, VERSION_ERROR } from '../../src/poker/protocol'
import { gameFor } from '../../src/poker/table'
import { createRoom, NO_PASSWORD, STATUS_TEXT, WRONG_PASSWORD, type CreateDeps } from './http'
import { FULL } from './registry'
import { initRoom, type RoomRecord } from './room'
import { fakeRoom } from './testing'

function deps(password: string | undefined, over: Partial<CreateDeps> = {}) {
  const calls = { reserved: 0, inits: [] as unknown[][], released: [] as string[] }
  const d: CreateDeps = {
    password,
    reserve: async () => {
      calls.reserved++
      return { ok: true, code: 'KQ7MZP' }
    },
    init: async (...args) => {
      calls.inits.push(args)
      return { ok: true, playerId: 'host1', token: 'secret-token' }
    },
    release: async (code) => {
      calls.released.push(code)
    },
    ...over,
  }
  return { d, calls }
}

const body = (password: string, extra: Record<string, unknown> = {}) => ({ v: PROTOCOL_VERSION, password, name: 'Ведущий', ...extra })

describe('создание комнаты', () => {
  it('строка «работает» называет версию протокола', () => {
    expect(STATUS_TEXT).toBe(`Сервер покера «Фишек» работает, протокол ${PROTOCOL_VERSION}`)
  })

  it('верный пароль — код комнаты и токен ведущего', async () => {
    const { d, calls } = deps('пароль компании')
    // Вид стола (#77), турнир и анте (#78), игра и лимит (#80), «Микс» (#166), «Прогнать несколько раз» (#167),
    // запас времени (#223) — тоже настройки стола
    const look = {
      ...{ felt: 'blue', cardBack: 'geo', format: 'tournament', ante: 0, tournament: { buyIn: 500 }, game: 'omaha', limit: 'pot' },
      ...{ mix: true, mixAgainst: 'third', maxRuns: 2, timeBank: 30, games: [] },
    }
    const settings = { bb: 20, sb: 10, cards: 'phones', turnSeconds: 30, autoStart: 'fast', ...look, junk: 1 }
    const r = await createRoom(body('пароль компании', { settings }), d)
    expect(r).toEqual({ status: 200, body: { v: PROTOCOL_VERSION, code: 'KQ7MZP', playerId: 'host1', token: 'secret-token' } })
    expect(calls.inits).toEqual([
      ['KQ7MZP', 'Ведущий', { bb: 20, sb: 10, cards: 'phones', turnSeconds: 30, autoStart: 'fast', ...look }, [], null],
    ])
  })

  it('список постоянных: только верные строки без повторов; ведущий — из списка или гость', async () => {
    const { d, calls } = deps('p')
    const roster = [
      { id: 'r1', name: ' Анна ' },
      { id: 'r1', name: 'Анна ещё раз' },
      { id: 'r2', name: '' },
      { id: 3, name: 'Число' },
      'Борис',
      { id: 'r4', name: 'Борис' },
    ]
    await createRoom(body('p', { roster, regularId: 'r4' }), d)
    await createRoom(body('p', { roster, regularId: 'r2' }), d)
    await createRoom(body('p', { roster: 'не список' }), d)
    const anna = { id: 'r1', name: 'Анна' }
    const boris = { id: 'r4', name: 'Борис' }
    expect(calls.inits.map((args) => args.slice(3))).toEqual([
      [[anna, boris], 'r4'],
      [[anna, boris], null],
      [[], null],
    ])
  })

  it('неверный пароль — «неверный пароль», комната не создаётся', async () => {
    const { d, calls } = deps('пароль компании')
    for (const password of ['пароль', 'пароль компании!', '', 42]) {
      expect(await createRoom(body('', { password }), d)).toEqual({
        status: 403,
        body: { v: PROTOCOL_VERSION, error: WRONG_PASSWORD },
      })
    }
    expect(calls.reserved).toBe(0)
  })

  it('пароль на сервере не задан — комната не создаётся ни с каким паролем', async () => {
    for (const secret of [undefined, '']) {
      const { d, calls } = deps(secret)
      expect(await createRoom(body(''), d)).toEqual({ status: 503, body: { v: PROTOCOL_VERSION, error: NO_PASSWORD } })
      expect(calls.reserved).toBe(0)
    }
    expect(NO_PASSWORD).toBe('На сервере не задан пароль')
  })

  it('старая версия приложения — «обновите»', async () => {
    const { d, calls } = deps('p')
    expect(await createRoom({ ...body('p'), v: PROTOCOL_VERSION - 1 }, d)).toEqual({
      status: 400,
      body: { v: PROTOCOL_VERSION, error: VERSION_ERROR },
    })
    expect(await createRoom(null, d)).toMatchObject({ status: 400 })
    expect(calls.reserved).toBe(0)
  })

  it('комнат уже 10 — отказ реестра', async () => {
    const { d } = deps('p', { reserve: async () => ({ ok: false, error: FULL }) })
    expect(await createRoom(body('p'), d)).toEqual({ status: 409, body: { v: PROTOCOL_VERSION, error: FULL } })
  })

  it('свои игры (#224): описание доходит до стола; неверное — отказ 400 строкой проверки, комнаты нет', async () => {
    const omaha7: OwnGame = { id: 'own-o7', name: 'Омаха-7', hole: 7, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }
    const withRoom = () => {
      const room = fakeRoom()
      const { d, calls } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
      return { room, d, calls }
    }
    const good = withRoom()
    const settings = { cards: 'phones', games: [omaha7], game: omaha7.id, maxSeats: 6 }
    expect(await createRoom(body('p', { settings }), good.d)).toMatchObject({ status: 200, body: { code: 'KQ7MZP' } })
    const table = (await good.room.storage.get<RoomRecord>('room'))?.table
    expect(table?.settings).toMatchObject(settings)

    const many = Array.from({ length: 9 }, (_, i) => ({ ...omaha7, id: `own-g${i}`, hole: 2 }))
    for (const [games, maxSeats, error] of [
      [[{ ...omaha7, hole: 8 }], 6, '„Омаха-7“: карт на руках — от 2 до 7'],
      [[omaha7], 10, '„Омаха-7“: за столом не больше 6 — карт на всех не хватит'],
      [many, 6, 'Своих игр за столом — не больше 8'],
      [[{ ...omaha7, name: 'О'.repeat(200) }], 6, 'Название своей игры — не длиннее 24 знаков'],
      // Открытых (#226) — от 0 до карт на руках − 1, целым
      [[{ ...omaha7, up: 7 }], 6, '„Омаха-7“: открытых карт — от 0 до 6, хотя бы одна закрытая'],
      [[{ ...omaha7, up: -1 }], 6, '„Омаха-7“: открытых карт — от 0 до 6, хотя бы одна закрытая'],
      [[{ ...omaha7, up: 0.5 }], 6, '„Омаха-7“: открытых карт — от 0 до 6, хотя бы одна закрытая'],
      // Хай/лоу (#227) — только с колодой 52
      [[{ ...omaha7, deck: 36, order: 'shortdeck', hiLo: true }], 4, HI_LO_DECK_ERROR],
      [[{ ...omaha7, hiLo: 'да' }], 6, '„Омаха-7“: хай/лоу — да или нет'],
    ] as [unknown[], number, string][]) {
      expect(ownGamesError(games, maxSeats)).toBe(error)
      const bad = withRoom()
      expect(await createRoom(body('p', { settings: { cards: 'phones', games, maxSeats } }), bad.d)).toEqual({
        status: 400,
        body: { v: PROTOCOL_VERSION, error },
      })
      expect(await bad.room.storage.get<RoomRecord>('room')).toBeUndefined()
      expect(bad.calls.released).toEqual(['KQ7MZP'])
    }
  })

  it('открытые карты своей игры (#226): описание с открытыми доходит до стола, раздача сдаёт их открытыми', async () => {
    const room = fakeRoom()
    const { d } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
    const open3: OwnGame = { id: 'own-o3', name: 'Три с открытой', hole: 3, up: 1, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }
    const settings = { cards: 'phones', games: [open3], game: open3.id }
    expect(await createRoom(body('p', { settings }), d)).toMatchObject({ status: 200, body: { code: 'KQ7MZP' } })
    const table = (await room.storage.get<RoomRecord>('room'))?.table
    expect(table?.settings.games).toEqual([open3])
    expect(gameFor(table!.settings)?.rounds[0].deal).toEqual([{ kind: 'hole', down: 2, up: 1 }])
  })

  it('хай/лоу своей игры (#227): описание доходит до стола, раздача — хай/лоу', async () => {
    const room = fakeRoom()
    const { d } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
    const o8: OwnGame = { id: 'own-o8', name: 'Омаха хай/лоу', hole: 4, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot', hiLo: true }
    const settings = { cards: 'phones', games: [o8], game: o8.id }
    expect(await createRoom(body('p', { settings }), d)).toMatchObject({ status: 200, body: { code: 'KQ7MZP' } })
    const table = (await room.storage.get<RoomRecord>('room'))?.table
    expect(table?.settings.games).toEqual([o8])
    expect(gameFor(table!.settings)?.hiLo).toBe(true)
  })

  it('мак на вскрытии (#279, #286): «Мак сам» и «Мак по выбору» доходят до стола; другое — отказ 400', async () => {
    for (const muck of ['auto', 'manual']) {
      const room = fakeRoom()
      const { d } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
      expect(await createRoom(body('p', { settings: { cards: 'phones', muck } }), d)).toMatchObject({ status: 200 })
      expect((await room.storage.get<RoomRecord>('room'))?.table.settings.muck).toBe(muck)
    }
    const bad = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(fakeRoom().env, code, name, settings, 0, roster, regularId) })
    expect(await createRoom(body('p', { settings: { cards: 'phones', muck: 'other' } }), bad.d)).toEqual({
      status: 400,
      body: { v: PROTOCOL_VERSION, error: 'Вскрытие — все открывают, мак сам или мак по выбору' },
    })
  })

  it('страддл (#222): галочка доходит до стола; не «да» и не «нет» — отказ 400, комнаты нет', async () => {
    const room = fakeRoom()
    const { d } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
    expect(await createRoom(body('p', { settings: { straddle: true, ante: 2 } }), d)).toMatchObject({ status: 200, body: { code: 'KQ7MZP' } })
    expect((await room.storage.get<RoomRecord>('room'))?.table.settings).toMatchObject({ straddle: true, ante: 2 })

    const badRoom = fakeRoom()
    const bad = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(badRoom.env, code, name, settings, 0, roster, regularId) })
    expect(await createRoom(body('p', { settings: { straddle: 'да' } }), bad.d)).toEqual({
      status: 400,
      body: { v: PROTOCOL_VERSION, error: 'Страддл — нет, обязательный или по желанию' },
    })
    expect(await badRoom.storage.get<RoomRecord>('room')).toBeUndefined()
    expect(bad.calls.released).toEqual(['KQ7MZP'])
  })

  it('рестраддл (#378): галочка доходит до стола; без страддла — отказ 400, комнаты нет', async () => {
    const room = fakeRoom()
    const { d } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
    expect(await createRoom(body('p', { settings: { straddle: 'optional', restraddle: true } }), d)).toMatchObject({ status: 200, body: { code: 'KQ7MZP' } })
    expect((await room.storage.get<RoomRecord>('room'))?.table.settings).toMatchObject({ straddle: 'optional', restraddle: true })

    const badRoom = fakeRoom()
    const bad = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(badRoom.env, code, name, settings, 0, roster, regularId) })
    expect(await createRoom(body('p', { settings: { restraddle: true } }), bad.d)).toEqual({
      status: 400,
      body: { v: PROTOCOL_VERSION, error: 'Рестраддл — только вместе со страддлом' },
    })
    expect(await badRoom.storage.get<RoomRecord>('room')).toBeUndefined()
    expect(bad.calls.released).toEqual(['KQ7MZP'])
  })

  it('бомб-пот (#338): настройка доходит до стола; турнир или живые карты — отказ 400, комнаты нет', async () => {
    const room = fakeRoom()
    const { d } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
    const bombPot = { bb: 2, every: 5, boards: 2 }
    expect(await createRoom(body('p', { settings: { cards: 'phones', bombPot } }), d)).toMatchObject({ status: 200, body: { code: 'KQ7MZP' } })
    expect((await room.storage.get<RoomRecord>('room'))?.table.settings.bombPot).toEqual(bombPot)

    for (const [settings, error] of [
      [{ cards: 'live', bombPot }, 'Бомб-пот — только с картами на телефонах'],
      [{ cards: 'phones', format: 'tournament', bombPot }, 'Бомб-пот — только в кэше'],
      [{ cards: 'phones', game: 'omaha', bombPot: { ...bombPot, boards: 4 } }, 'Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе'],
    ] as const) {
      const badRoom = fakeRoom()
      const bad = deps('p', { init: (code, name, s, roster, regularId) => initRoom(badRoom.env, code, name, s, 0, roster, regularId) })
      expect(await createRoom(body('p', { settings }), bad.d)).toEqual({ status: 400, body: { v: PROTOCOL_VERSION, error } })
      expect(await badRoom.storage.get<RoomRecord>('room')).toBeUndefined()
      expect(bad.calls.released).toEqual(['KQ7MZP'])
    }
  })

  it('«Программа вечера» (#421): доходит до стола, стол — на первой игре; неверная — отказ 400, комнаты нет', async () => {
    const room = fakeRoom()
    const { d } = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(room.env, code, name, settings, 0, roster, regularId) })
    const program = { games: [{ game: 'omaha', limit: 'fixed' }, { game: 'shortdeck' }], change: 'minutes', every: 20, order: 'list' }
    expect(await createRoom(body('p', { settings: { cards: 'phones', program } }), d)).toMatchObject({ status: 200, body: { code: 'KQ7MZP' } })
    const table = (await room.storage.get<RoomRecord>('room'))?.table
    expect(table?.settings).toMatchObject({ program, game: 'omaha', limit: 'fixed' })
    expect(table?.program).toMatchObject({ at: 0, next: 1, played: 0 })

    const badRoom = fakeRoom()
    const bad = deps('p', { init: (code, name, settings, roster, regularId) => initRoom(badRoom.env, code, name, settings, 0, roster, regularId) })
    expect(await createRoom(body('p', { settings: { cards: 'phones', mix: true, program } }), bad.d)).toEqual({
      status: 400,
      body: { v: PROTOCOL_VERSION, error: 'Программа вечера и «Микс» — что-то одно' },
    })
    expect(await badRoom.storage.get<RoomRecord>('room')).toBeUndefined()
    expect(bad.calls.released).toEqual(['KQ7MZP'])
  })

  it('стол не создался (нет имени) — место в реестре освобождается', async () => {
    const { d, calls } = deps('p', { init: async () => ({ ok: false, error: 'Нужно имя' }) })
    expect(await createRoom(body('p', { name: ' ' }), d)).toEqual({ status: 400, body: { v: PROTOCOL_VERSION, error: 'Нужно имя' } })
    expect(calls.released).toEqual(['KQ7MZP'])
  })
})
