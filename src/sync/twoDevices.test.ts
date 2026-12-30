// Настройки и постоянные игроки между двумя «устройствами» (#453): у каждого — своя база и настоящие
// src/store/db.ts и src/sync/ports.ts, между ними — проход runSync и подставной GitHub
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeBackup, planRestore } from '../calc/backup'
import { regularStats } from '../calc/stats'
import type { Game, Regular, Settings } from '../model'
import { mergeSettings, type SettingsRecord } from '../calc/regulars'
import type { DirtyMark, StoredRecord } from '../store/db'
import type { SyncRecord } from './layout'
import { fakeRepo } from './testing'
import { runSync, type Memory, type Ports } from './sync'

const REPO = 'vasya-test/fishki-data#main'
const T0 = Date.parse('2026-11-01T12:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000

const ANYA: Regular = { id: '01A', name: 'Аня' }
const BORYA: Regular = { id: '01B', name: 'Боря' }
const VERA: Regular = { id: '02V', name: 'Вера' }
const GENA: Regular = { id: '02G', name: 'Гена' }

const later = (ms = 60_000) => vi.setSystemTime(Date.now() + ms)
const names = (s: Settings) => s.players.map((p) => p.name)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: T0 })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function device(repo: ReturnType<typeof fakeRepo>) {
  const factory = new IDBFactory()
  vi.stubGlobal('indexedDB', factory)
  vi.resetModules()
  const db = await import('../store/db')
  const { realPorts } = await import('./ports')
  await db.getSettings() // база открыта: дальше модуль держит своё соединение

  // Запись настроек как лежит — мимо приложения: так её оставила версия до синхронизации
  async function raw(record: unknown) {
    const open = factory.open('magic_fishki')
    const own = await new Promise<IDBDatabase>((resolve) => (open.onsuccess = () => resolve(open.result)))
    const tx = own.transaction('settings', 'readwrite')
    tx.objectStore('settings').put(record, 'settings')
    await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()))
    own.close()
  }

  async function edit(change: (s: Settings) => Partial<Settings>) {
    later()
    const before = await db.getSettings()
    await db.saveSettings({ ...before, ...change(before) }, before)
  }

  return {
    db,
    raw,
    edit,
    add: (...regulars: Regular[]) => edit((s) => ({ players: [...s.players, ...regulars] })),
    remove: (id: string) => edit((s) => ({ players: s.players.filter((p) => p.id !== id) })),
    rename: (id: string, name: string) => edit((s) => ({ players: s.players.map((p) => (p.id === id ? { ...p, name } : p)) })),
    settings: () => db.getSettings(),
    names: async () => names(await db.getSettings()),
    sync() {
      later()
      return runSync(repo.api, realPorts, { repo: REPO, pause: () => Promise.resolve(), now: () => Date.now() })
    },
  }
}

// Устройство с версией до #453: запись настроек — одна, поздняя заменяет целиком; при сохранении остаются только
// прежние поля, а человек копируется как есть — со временем, если оно пришло
function oldDevice(repo: ReturnType<typeof fakeRepo>) {
  let settings: StoredRecord | null = null
  let memory: Memory | null = null
  let dirty: DirtyMark[] = []
  const ports: Ports = {
    readAll: () => Promise.resolve({ games: [], hands: [], charts: [], prefs: [], settings: settings as SyncRecord | null }),
    merge: (store, records) => {
      const record = records[0]
      if (store !== 'settings' || !record || (settings && (settings.updatedAt as string) >= record.updatedAt)) return Promise.resolve(0)
      settings = record
      return Promise.resolve(1)
    },
    forget: () => Promise.resolve(0),
    listDirty: () => Promise.resolve(dirty),
    clearDirty: () => {
      dirty = []
      return Promise.resolve()
    },
    remembered: () => Promise.resolve(memory),
    remember: (m) => {
      memory = m
      return Promise.resolve()
    },
  }
  return {
    names: () => ((settings?.players as Regular[] | undefined) ?? []).map((p) => p.name),
    save(change: (players: Regular[]) => Regular[]) {
      later()
      settings = {
        defaultRate: settings?.defaultRate ?? 0.5,
        players: change((settings?.players as Regular[] | undefined) ?? []),
        quickAmounts: settings?.quickAmounts ?? [500, 1000, 2000],
        defaultBuyin: settings?.defaultBuyin ?? 1000,
        compareWindow: settings?.compareWindow ?? 5,
        updatedAt: new Date().toISOString(),
      }
      dirty = [{ store: 'settings', key: 'settings' }]
    },
    sync() {
      later()
      return runSync(repo.api, ports, { repo: REPO, pause: () => Promise.resolve(), now: () => Date.now() })
    },
  }
}

// Закрытая игра двоих: первый выиграл 500 фишек (250 ₽), второй проиграл
function game(id: string, winner: Regular, loser: Regular): Game {
  const at = '2026-10-02T19:00:00.000Z'
  return {
    id,
    name: 'Пятница',
    date: '2026-10-02',
    rate: 0.5,
    players: [
      { id: `${id}-0`, name: winner.name, regularId: winner.id },
      { id: `${id}-1`, name: loser.name, regularId: loser.id },
    ],
    entries: [
      { id: `${id}-a`, playerId: `${id}-0`, kind: 'buyin', chips: 1000, at },
      { id: `${id}-b`, playerId: `${id}-1`, kind: 'buyin', chips: 1000, at },
      { id: `${id}-c`, playerId: `${id}-0`, kind: 'cashout', chips: 1500, at },
      { id: `${id}-d`, playerId: `${id}-1`, kind: 'cashout', chips: 500, at },
    ],
    closed: true,
    updatedAt: at,
  }
}

// Два обмена подряд доводят обе базы до одного
async function meet(a: { sync: () => Promise<unknown> }, b: { sync: () => Promise<unknown> }) {
  await a.sync()
  await b.sync()
  await a.sync()
}

describe('пять путей потери списка (#453)', () => {
  it('1: настройки сохранены до появления синхронизации, без времени правки, — список уходит и не заменяется', async () => {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.raw({ defaultRate: 1, players: [ANYA, BORYA], quickAmounts: [100], defaultBuyin: 700, compareWindow: 7 })
    await phone.sync()
    await laptop.sync()
    expect(await laptop.names()).toEqual(['Аня', 'Боря'])
    expect(await laptop.settings()).toMatchObject({ defaultRate: 1, quickAmounts: [100], defaultBuyin: 700, compareWindow: 7 })

    await laptop.add(VERA)
    await laptop.sync()
    await phone.sync()
    expect(await phone.names()).toEqual(['Аня', 'Боря', 'Вера'])
  })

  it('2: на новом устройстве игроков завели до первого обмена', async () => {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.add(ANYA, BORYA)
    await phone.sync()
    await laptop.add(VERA)
    await laptop.sync()
    await phone.sync()
    for (const d of [phone, laptop]) expect((await d.names()).sort()).toEqual(['Аня', 'Боря', 'Вера'])
  })

  it('3: на новом устройстве до первого обмена поменяли любую настройку', async () => {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.raw({ defaultRate: 1, players: [ANYA, BORYA], quickAmounts: [100], defaultBuyin: 700, compareWindow: 7 })
    await laptop.edit(() => ({ compareWindow: 9 }))
    await meet(laptop, phone)
    for (const d of [phone, laptop]) {
      expect(await d.settings()).toEqual({ defaultRate: 1, players: [ANYA, BORYA], quickAmounts: [100], defaultBuyin: 700, compareWindow: 9 })
    }
  })

  it('4: два связанных устройства без сети добавили по одному', async () => {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.add(ANYA)
    await meet(phone, laptop)
    await phone.add(VERA)
    await laptop.add(GENA)
    await meet(phone, laptop)
    for (const d of [phone, laptop]) expect((await d.names()).sort()).toEqual(['Аня', 'Вера', 'Гена'])
  })

  it('5: вторая вкладка со старым списком меняет закуп — пришедшие на месте', async () => {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.add(ANYA)
    await meet(phone, laptop)
    const onScreen = await phone.settings()
    await laptop.add(VERA)
    await meet(laptop, phone)
    later()
    await phone.db.saveSettings({ ...onScreen, defaultBuyin: 3000 }, onScreen)
    expect(await phone.names()).toEqual(['Аня', 'Вера'])
    await meet(phone, laptop)
    expect(await laptop.settings()).toMatchObject({ players: [ANYA, VERA], defaultBuyin: 3000 })
  })
})

describe('убрали, переименовали, переставили', () => {
  async function linked() {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.add(ANYA, BORYA, VERA)
    await meet(phone, laptop)
    expect(await laptop.names()).toEqual(['Аня', 'Боря', 'Вера'])
    return { repo, phone, laptop }
  }

  it('убранного нет и на другом; не открывавшееся два месяца его не возвращает', async () => {
    const { phone, laptop } = await linked()
    await phone.remove(BORYA.id)
    await phone.sync()
    later(60 * DAY)
    await phone.sync()
    await laptop.edit(() => ({ defaultBuyin: 2000 }))
    await meet(laptop, phone)
    for (const d of [phone, laptop]) expect(await d.names()).toEqual(['Аня', 'Вера'])
  })

  it('убрали на одном, позже переименовали на другом — остаётся', async () => {
    const { phone, laptop } = await linked()
    await phone.remove(BORYA.id)
    await laptop.rename(BORYA.id, 'Борис')
    await meet(phone, laptop)
    for (const d of [phone, laptop]) expect((await d.settings()).players).toContainEqual({ id: BORYA.id, name: 'Борис' })
  })

  it('новое имя на обоих, id и статистика — прежние; разные люди на разных устройствах — обе правки живы', async () => {
    const { phone, laptop } = await linked()
    await phone.db.saveGame(game('g1', ANYA, BORYA))
    await meet(phone, laptop)
    await phone.rename(ANYA.id, 'Анна')
    await laptop.rename(BORYA.id, 'Борис')
    await meet(phone, laptop)
    for (const d of [phone, laptop]) {
      const { players } = await d.settings()
      expect(players).toEqual([{ id: ANYA.id, name: 'Анна' }, { id: BORYA.id, name: 'Борис' }, VERA])
      expect(regularStats(players, await d.db.listGames()).rows[0]).toMatchObject({ regularId: ANYA.id, name: 'Анна', kopecks: 25000 })
    }
  })

  it('переименовали на двух — имя от поздней правки', async () => {
    const { phone, laptop } = await linked()
    await laptop.rename(ANYA.id, 'Анюта')
    await phone.rename(ANYA.id, 'Анна')
    await meet(laptop, phone)
    for (const d of [phone, laptop]) expect((await d.names())[0]).toBe('Анна')
  })

  it('порядок — откуда переставляли последним, новые — в конец; правка закупа порядок не меняет', async () => {
    const { phone, laptop } = await linked()
    await laptop.add(GENA)
    await phone.edit(() => ({ players: [VERA, ANYA, BORYA] }))
    await laptop.edit(() => ({ defaultBuyin: 2000 }))
    await meet(phone, laptop)
    for (const d of [phone, laptop]) expect(await d.names()).toEqual(['Вера', 'Аня', 'Боря', 'Гена'])
  })

  it('поле, которого здесь не трогали, чужое не перебивает; правили оба — позднее', async () => {
    const { phone, laptop } = await linked()
    await phone.edit(() => ({ defaultRate: 1, defaultBuyin: 700 }))
    await laptop.edit(() => ({ quickAmounts: [100], defaultBuyin: 900 }))
    await meet(phone, laptop)
    for (const d of [phone, laptop]) expect(await d.settings()).toMatchObject({ defaultRate: 1, quickAmounts: [100], defaultBuyin: 900 })
  })
})

describe('одно имя, разные id — один человек', () => {
  const MY_ANYA: Regular = { id: '03A', name: 'Аня' }

  async function both(phoneFirst: boolean) {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.add(ANYA, BORYA)
    await phone.db.saveGame(game('g1', ANYA, BORYA))
    await laptop.add(MY_ANYA, GENA)
    await laptop.db.saveGame(game('g2', MY_ANYA, GENA))
    if (phoneFirst) await meet(phone, laptop)
    else await meet(laptop, phone)
    return { repo, phone, laptop }
  }

  it('в списке один раз, остаётся ранний id; игры с обоими id — его: на обоих устройствах и в копии; сами игры не переписаны', async () => {
    const { phone, laptop } = await both(true)
    for (const d of [phone, laptop]) {
      const settings = await d.settings()
      expect(settings.players.filter((p) => p.name === 'Аня')).toEqual([ANYA])
      const games = await d.db.listGames()
      expect(regularStats(settings.players, games).rows[0]).toMatchObject({ regularId: ANYA.id, games: 2, kopecks: 50000 })
      expect((await d.db.getGame('g2'))?.players[0].regularId).toBe(ANYA.id)
      expect(makeBackup(games, settings, 'x').games.flatMap((g) => g.players.map((p) => p.regularId))).not.toContain(MY_ANYA.id)
      const stored = (await d.db.syncSnapshot()).games.find((g) => g.id === 'g2') as unknown as Game
      expect(stored.players[0].regularId).toBe(MY_ANYA.id)
    }
  })

  it('кто обменялся первым — не важно: список один и тот же', async () => {
    const first = await (await both(true)).phone.settings()
    vi.setSystemTime(T0)
    const second = await (await both(false)).phone.settings()
    expect(second).toEqual(first)
  })

  it('восстановление из копии: «тот же, что другой» второй раз не заводится, даже переименованный; убранный — возвращается', async () => {
    const { phone } = await both(true)
    await phone.rename(ANYA.id, 'Анна')
    await phone.remove(BORYA.id)
    const backup = makeBackup([], { ...(await phone.settings()), players: [MY_ANYA, BORYA] }, 'x')
    const current = await phone.settings()
    const plan = planRestore([], current.players, backup, [], [], await phone.db.movedRegularIds())
    later()
    await phone.db.saveSettings({ ...current, players: plan.players }, current)
    const { players } = await phone.settings()
    expect(players.map((p) => p.id).sort()).toEqual([ANYA.id, BORYA.id, GENA.id].sort())
    expect(players).toContainEqual({ id: ANYA.id, name: 'Анна' })
    expect(players).toContainEqual(BORYA)
  })
})

describe('«Найти в играх» (#454)', () => {
  it('нашли на одном — после обмена на другом тот же список и те же итоги; нажали на обоих — человек один', async () => {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.db.saveGame(game('g1', ANYA, BORYA))
    await phone.db.saveGame({ ...game('g2', VERA, ANYA), players: [{ id: 'g2-0', name: 'Вера' }, { id: 'g2-1', name: 'Аня', regularId: ANYA.id }] })
    await meet(phone, laptop)
    for (const d of [phone, laptop]) {
      later()
      expect(await d.db.addFoundPlayers(['Аня', 'Боря', 'Вера'])).toMatchObject({ added: 3, linked: 2 })
    }
    await meet(phone, laptop)
    await meet(phone, laptop)
    const lists = []
    for (const d of [phone, laptop]) {
      const { players } = await d.settings()
      lists.push(players)
      expect(players.map((p) => p.name).sort()).toEqual(['Аня', 'Боря', 'Вера'])
      const rows = regularStats(players, await d.db.listGames()).rows
      expect(rows.map((r) => [r.name, r.games, r.kopecks])).toEqual([['Вера', 1, 25000], ['Аня', 2, 0], ['Боря', 1, -25000]])
      expect(await d.db.findPlayers()).toEqual([])
    }
    expect(lists[1]).toEqual(lists[0])
  })

  // Игра, где Вера — гость; лежит на обоих устройствах
  async function withGuest() {
    const repo = fakeRepo()
    const phone = await device(repo)
    const laptop = await device(repo)
    await phone.db.saveGame({ ...game('g1', VERA, ANYA), players: [{ id: 'g1-0', name: 'Вера' }, { id: 'g1-1', name: 'Аня' }] })
    await meet(phone, laptop)
    const stored = async (d: typeof phone) => (await d.db.syncSnapshot()).games
    return { repo, phone, laptop, stored }
  }

  it.each(['телефон', 'ноутбук'])('правка на ноутбуке без сети, позже «Найти в играх» на телефоне (#460) — правка на обоих, связь ставится снова; первым — %s', async (first) => {
    const { phone, laptop, stored } = await withGuest()
    later()
    const old = (await laptop.db.getGame('g1'))!
    await laptop.db.saveGame({ ...old, name: 'Пятница у Бори' })
    later()
    expect(await phone.db.addFoundPlayers(['Вера'])).toMatchObject({ added: 1, linked: 1 })
    if (first === 'телефон') await meet(phone, laptop)
    else await meet(laptop, phone)
    await meet(phone, laptop)
    for (const d of [phone, laptop]) {
      const games = await d.db.listGames()
      expect(games.map((g) => [g.id, g.name, g.entries.length])).toEqual([['g1', 'Пятница у Бори', 4]])
      expect(await d.names()).toEqual(['Вера'])
    }
    // Связь проиграла правке — человек снова в списке найденных, второе нажатие её ставит, и она доезжает
    expect(await phone.db.findPlayers()).toMatchObject([{ name: 'Вера', status: 'listed', picked: true }, { name: 'Аня' }])
    later()
    expect(await phone.db.addFoundPlayers(['Вера'])).toMatchObject({ added: 0, linked: 1 })
    await meet(phone, laptop)
    const [{ id }] = (await phone.settings()).players
    for (const d of [phone, laptop]) {
      expect((await d.db.getGame('g1'))).toMatchObject({ name: 'Пятница у Бори', players: [{ regularId: id }, { name: 'Аня' }] })
    }
    expect(await stored(laptop)).toEqual(await stored(phone))
  })

  it('нажали на обоих до обмена (#460): время у копий равно, связь разная — после обмена игра одна и та же, дальше тихо', async () => {
    const { repo, phone, laptop, stored } = await withGuest()
    for (const d of [phone, laptop]) {
      later()
      await d.db.addFoundPlayers(['Вера'])
    }
    const [here] = await stored(phone)
    const [there] = await stored(laptop)
    expect(there.updatedAt).toBe(here.updatedAt)
    expect(there.players).not.toEqual(here.players)

    await meet(phone, laptop)
    expect(await stored(laptop)).toEqual(await stored(phone))
    await meet(phone, laptop)
    repo.calls.length = 0
    for (const d of [phone, laptop]) expect(await d.sync()).toMatchObject({ pulled: 0, pushed: 0 })
    expect(repo.calls).not.toContain('commit')
  })
})

describe('рядом — устройство со старой версией', () => {
  it('старая запись приходит на новое и обратно — третий и четвёртый проходы тихие, список нового цел', async () => {
    const repo = fakeRepo()
    const old = oldDevice(repo)
    const phone = await device(repo)
    old.save(() => [ANYA, BORYA])
    await phone.add(VERA)
    await old.sync()
    await phone.sync()
    await old.sync()
    expect(old.names().sort()).toEqual(['Аня', 'Боря', 'Вера'])
    repo.calls.length = 0
    expect(await phone.sync()).toMatchObject({ pulled: 0, pushed: 0 })
    expect(await old.sync()).toMatchObject({ pulled: 0, pushed: 0 })
    expect(repo.calls).not.toContain('commit')
  })

  it('здесь настроек ещё не сохраняли — старая запись ложится как есть, файл не переписывается', async () => {
    const repo = fakeRepo()
    const old = oldDevice(repo)
    const phone = await device(repo)
    old.save(() => [ANYA, BORYA])
    await old.sync()
    expect(await phone.sync()).toMatchObject({ pulled: 1, pushed: 0 })
    expect(await phone.names()).toEqual(['Аня', 'Боря'])
    expect(await old.sync()).toMatchObject({ pulled: 0, pushed: 0 })
  })

  it('старое сохранило настройки и потеряло новые поля — убранный не вернулся, дальше тихо', async () => {
    const repo = fakeRepo()
    const old = oldDevice(repo)
    const phone = await device(repo)
    await phone.add(ANYA, BORYA)
    await meet(phone, old)
    old.save((players) => [...players, GENA])
    await phone.remove(BORYA.id)
    await old.sync()
    await phone.sync()
    await old.sync()
    expect(old.names().sort()).toEqual(['Аня', 'Гена'])
    expect((await phone.names()).sort()).toEqual(['Аня', 'Гена'])
    // Переименовали на старом: время у человека прежнее, имя — новое
    old.save((players) => players.map((p) => (p.id === ANYA.id ? { ...p, name: 'Анна' } : p)))
    await phone.edit(() => ({ defaultBuyin: 2000 }))
    await old.sync()
    await phone.sync()
    await old.sync()
    expect(old.names().sort()).toEqual(['Анна', 'Гена'])
    expect(await phone.sync()).toMatchObject({ pulled: 0, pushed: 0 })
    expect(await old.sync()).toMatchObject({ pulled: 0, pushed: 0 })
  })
})

describe('событие remote', () => {
  it('своё же, вернувшееся обратно, и служебное времени — без события; пришёл человек — с событием', async () => {
    const phone = await device(fakeRepo())
    await phone.add(ANYA)
    const mine = (await phone.db.syncSnapshot()).settings as StoredRecord
    const seen: string[] = []
    phone.db.onChange((origin) => seen.push(origin))
    expect(await phone.db.mergeRemote('settings', [mine])).toBe(0)
    const { gone: _gone, times: _times, ...plain } = mine
    expect(await phone.db.mergeRemote('settings', [{ ...plain, updatedAt: new Date(Date.now() + DAY).toISOString() }])).toBe(0)
    expect(seen).toEqual([])
    const more = mergeSettings(mine as SettingsRecord, { players: [VERA], updatedAt: mine.updatedAt as string }, new Date().toISOString())
    expect(await phone.db.mergeRemote('settings', [more.record as StoredRecord])).toBe(1)
    expect(seen).toEqual(['remote'])
  })
})
