// Копия из FamilyCore@d9e5ec6 (core/sync.test.ts), правится здесь: тесты прохода под свой порт —
// подставной GitHub в памяти и «устройства» с базой в памяти по правилам src/store/db.ts (их — store/syncMerge.test.ts)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DirtyMark } from '../store/db'
import { GitHubError, blobSha, createClient, type Client, type FileToWrite } from './github'
import { buildFiles, expiredMark, parseFile, recordKey, type PrefRecord, type SyncData, type SyncRecord, type SyncStore } from './layout'
import { createSync, dirtyKey, planDownload, planUpload, runSync, type Memory, type Ports } from './sync'

const DAY = 24 * 60 * 60 * 1000
const T0 = Date.parse('2026-11-01T12:00:00.000Z')
const iso = (ms: number) => new Date(ms).toISOString()
const REPO = 'vasya-test/fishki-data#main'

// ─── Подставной GitHub ─────────────────────────────────────────────────────

function fakeRepo(initial: Record<string, string> = {}) {
  let files: Record<string, string> = { ...initial }
  let head: string | null = Object.keys(initial).length > 0 ? 'commit0' : null
  let counter = 0
  let staged: { files: readonly FileToWrite[]; deletes: readonly string[] } | null = null
  const calls: string[] = []
  let raceOnce: (() => void) | null = null

  const api: Client = {
    tokenExpiry: () => null,
    info: () => Promise.resolve({ fullName: 'vasya-test/fishki-data', private: true, canWrite: true, defaultBranch: 'main' }),
    head: () => {
      calls.push('head')
      return Promise.resolve(head)
    },
    tree: async () => {
      calls.push('tree')
      const entries = []
      for (const [path, content] of Object.entries(files)) entries.push({ path, sha: await blobSha(content), type: 'blob' as const })
      return entries
    },
    blob: async (sha) => {
      calls.push('blob')
      for (const content of Object.values(files)) if ((await blobSha(content)) === sha) return content
      throw new Error(`Нет блоба ${sha}`)
    },
    createFirst: (file) => {
      calls.push('createFirst')
      files[file.path] = file.content
      counter += 1
      head = `commit${counter}`
      return Promise.resolve(head)
    },
    commit: ({ files: toWrite, deletes }) => {
      calls.push('commit')
      staged = { files: toWrite, deletes: deletes ?? [] }
      counter += 1
      return Promise.resolve(`commit${counter}`)
    },
    moveBranch: (sha) => {
      calls.push('moveBranch')
      if (raceOnce) {
        raceOnce()
        raceOnce = null
        staged = null
        return Promise.reject(new GitHubError('is at abc but expected def', { conflict: true }))
      }
      if (staged) {
        for (const file of staged.files) files[file.path] = file.content
        for (const path of staged.deletes) delete files[path]
        staged = null
      }
      head = sha
      return Promise.resolve()
    },
  }

  return {
    api,
    calls,
    files: () => files,
    // Кто-то отправил раньше нас: правит файлы и двигает голову
    raceNextPush(change: Record<string, string>) {
      raceOnce = () => {
        files = { ...files, ...change }
        head = 'other'
      }
    },
  }
}

// ─── «Устройство»: база в памяти по правилам store/db.ts ───────────────────

type Stores = { games: Map<string, SyncRecord>; hands: Map<string, SyncRecord>; charts: Map<string, SyncRecord> }

function device(clock: { now: number }) {
  const stores: Stores = { games: new Map(), hands: new Map(), charts: new Map() }
  let settings: SyncRecord | null = null
  const prefs = new Map<string, PrefRecord>()
  const dirty = new Map<string, DirtyMark>()
  let memory: Memory | null = null

  const keyOf = (store: keyof Stores, r: SyncRecord) => recordKey(store, r) as string
  const markOf = (store: keyof Stores, key: string): DirtyMark => ({
    store,
    key: store === 'hands' ? (JSON.parse(key) as [string, number]) : key,
  })

  function mergeOne(store: keyof Stores, r: SyncRecord): boolean {
    const key = keyOf(store, r)
    const local = stores[store].get(key)
    if (local?.demo === true || r.demo === true) return false
    if (local && local.updatedAt >= r.updatedAt) return false
    if (r.deleted && expiredMark(r, clock.now)) {
      if (!local) return false
      stores[store].delete(key)
      dirty.delete(dirtyKey(markOf(store, key)))
      return true
    }
    stores[store].set(key, r)
    return true
  }

  const ports: Ports = {
    readAll: () =>
      Promise.resolve<SyncData>({
        games: [...stores.games.values()].filter((g) => g.demo !== true),
        hands: [...stores.hands.values()],
        charts: [...stores.charts.values()],
        settings,
        prefs: [...prefs.values()],
      }),
    merge: (store: SyncStore, records) => {
      let n = 0
      for (const r of records) {
        if (store === 'settings') {
          if (!settings || settings.updatedAt < r.updatedAt) {
            settings = r
            n += 1
          }
        } else if (store === 'prefs') {
          const p = r as unknown as PrefRecord
          const local = prefs.get(p.key)
          if (!local || local.updatedAt < p.updatedAt) {
            prefs.set(p.key, p)
            n += 1
          }
        } else if (mergeOne(store, r)) n += 1
      }
      return Promise.resolve(n)
    },
    forget: (refs) => {
      let n = 0
      for (const ref of refs) {
        if (dirty.has(dirtyKey(markOf(ref.store, ref.key)))) continue
        if (stores[ref.store].delete(ref.key)) n += 1
      }
      return Promise.resolve(n)
    },
    listDirty: () => Promise.resolve([...dirty.values()]),
    clearDirty: (marks) => {
      for (const m of marks) dirty.delete(dirtyKey(m))
      return Promise.resolve()
    },
    remembered: () => Promise.resolve(memory),
    remember: (m) => {
      memory = m
      return Promise.resolve()
    },
  }

  return {
    ports,
    stores,
    dirty,
    prefs,
    getSettings: () => settings,
    forgetMemory: () => {
      memory = null
    },
    // Правка здесь: запись с временем правки «сейчас» и отметкой «не отправлено»
    put(store: keyof Stores, r: Omit<SyncRecord, 'updatedAt'>) {
      const record = { ...r, updatedAt: iso(clock.now) } as SyncRecord
      const key = keyOf(store, record)
      stores[store].set(key, record)
      if (record.demo !== true) dirty.set(dirtyKey(markOf(store, key)), markOf(store, key))
    },
    putPref(key: string, value: string | null) {
      prefs.set(key, { key, value, updatedAt: iso(clock.now) })
      dirty.set(dirtyKey({ store: 'local', key }), { store: 'local', key })
    },
    putSettings(fields: Record<string, unknown>) {
      settings = { ...fields, updatedAt: iso(clock.now) }
      dirty.set(dirtyKey({ store: 'settings', key: 'settings' }), { store: 'settings', key: 'settings' })
    },
    // Удаление вечера: метки вместо раздач
    deleteEvening(evening: string) {
      for (const [key, h] of stores.hands) {
        if (h.evening !== evening || h.deleted) continue
        const mark = { evening, number: h.number, deleted: true as const, updatedAt: iso(clock.now) }
        stores.hands.set(key, mark)
        dirty.set(dirtyKey(markOf('hands', key)), markOf('hands', key))
      }
    },
    // Чистка меток при открытии базы (purgeTombstones): синхронизация подключалась — только отправленные
    purge() {
      for (const store of ['games', 'hands', 'charts'] as const) {
        for (const [key, r] of stores[store]) {
          if (r.deleted && expiredMark(r, clock.now) && !dirty.has(dirtyKey(markOf(store, key)))) stores[store].delete(key)
        }
      }
    },
    evenings: () => new Set([...stores.hands.values()].filter((h) => !h.deleted).map((h) => h.evening as string)),
  }
}

function hand(evening: string, number: number) {
  return { evening, number, code: null, startedAt: T0, hand: { number, log: [] } }
}

function game(id: string, date: string, over: Record<string, unknown> = {}) {
  return { id, name: date, date, rate: 0.5, players: [], entries: [], ...over }
}

const run = (repo: ReturnType<typeof fakeRepo>, d: ReturnType<typeof device>, clock: { now: number }) =>
  runSync(repo.api, d.ports, { repo: REPO, pause: () => Promise.resolve(), now: () => clock.now })

// Вечера и записи в файлах репозитория
function repoRecords(repo: ReturnType<typeof fakeRepo>): Map<string, SyncRecord[]> {
  const out = new Map<string, SyncRecord[]>()
  for (const [path, text] of Object.entries(repo.files())) {
    if (path === 'README.md') continue
    const { store, records } = parseFile(path, text)
    out.set(store, [...(out.get(store) ?? []), ...records])
  }
  return out
}

const repoEvenings = (repo: ReturnType<typeof fakeRepo>) =>
  new Set((repoRecords(repo).get('hands') ?? []).filter((h) => !h.deleted).map((h) => h.evening as string))

// ─── Планирование ──────────────────────────────────────────────────────────

describe('планирование прохода', () => {
  it('отправляет только разошедшиеся файлы', async () => {
    const files = [
      { path: 'charts.json', content: 'a' },
      { path: 'prefs.json', content: 'b' },
    ]
    const tree = { 'charts.json': await blobSha('a'), 'prefs.json': 'старый' }
    const plan = await planUpload(files, tree)
    expect(plan.files.map((f) => f.path)).toEqual(['prefs.json'])
    expect(Object.keys(plan.shas)).toEqual(['charts.json', 'prefs.json'])
  })

  it('скачивает только свои разошедшиеся файлы; первое подключение — все свои', () => {
    const tree = { 'README.md': 'r', 'charts.json': 'c1', 'games/2026.json': 'g2', 'hands/local-1.json': 'h1', 'чужое.txt': 'x' }
    expect(planDownload(tree, { 'charts.json': 'c1', 'games/2026.json': 'g1' })).toEqual(['games/2026.json', 'hands/local-1.json'])
    expect(planDownload(tree, null)).toEqual(['charts.json', 'games/2026.json', 'hands/local-1.json'])
  })
})

// ─── Проход ────────────────────────────────────────────────────────────────

describe('проход', () => {
  it('пустой репозиторий: README первым коммитом, данные — вторым', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    a.put('games', game('g1', '2026-10-30'))
    const result = await run(repo, a, clock)
    expect(repo.calls).toContain('createFirst')
    expect(Object.keys(repo.files()).sort()).toEqual(['README.md', 'charts.json', 'games/2026.json', 'prefs.json'])
    expect(result.pushed).toBe(3)
    expect(a.dirty.size).toBe(0)
  })

  it('тихий проход — два запроса и ни одного коммита', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    a.put('games', game('g1', '2026-10-30'))
    await run(repo, a, clock)
    repo.calls.length = 0
    const result = await run(repo, a, clock)
    expect(repo.calls).toEqual(['head', 'tree'])
    expect(result).toEqual({ pulled: 0, pushed: 0, commit: expect.any(String) })
  })

  it('README человека не переписывается', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo({ 'README.md': 'моё' })
    const a = device(clock)
    await run(repo, a, clock)
    expect(repo.files()['README.md']).toBe('моё')
  })

  it('первое подключение второго устройства: сначала влить, потом отправить — у обоих ничего не теряется', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    const b = device(clock)
    a.put('hands', hand('local-A', 1))
    a.put('hands', hand('local-A', 2))
    a.put('games', game('gA', '2026-10-30'))
    b.put('hands', hand('local-B', 1))
    b.put('games', game('gB', '2025-12-31'))
    b.put('charts', { id: 'c1', name: 'Мой чарт' })

    await run(repo, a, clock)
    clock.now += 1000
    const fromB = await run(repo, b, clock)
    clock.now += 1000
    await run(repo, a, clock)

    expect(fromB.pulled).toBe(3)
    for (const d of [a, b]) {
      expect(d.evenings()).toEqual(new Set(['local-A', 'local-B']))
      expect([...d.stores.games.keys()].sort()).toEqual(['gA', 'gB'])
      expect([...d.stores.charts.keys()]).toEqual(['c1'])
    }
    expect(repoEvenings(repo)).toEqual(new Set(['local-A', 'local-B']))
    expect(Object.keys(repo.files()).sort()).toEqual([
      'README.md',
      'charts.json',
      'games/2025.json',
      'games/2026.json',
      'hands/local-A.json',
      'hands/local-B.json',
      'prefs.json',
    ])
  })

  it('слияние по ключу: поздний updatedAt побеждает — раздачи по [evening, number], ключи браузера целиком', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    const b = device(clock)
    a.put('hands', { ...hand('local-1', 1), mine: ['As', 'Kd'] })
    a.putPref('fishki.poker.notes', '{"Петя":{"color":"red","text":"блефует"}}')
    a.putSettings({ defaultRate: 0.5 })
    await run(repo, a, clock)
    await run(repo, b, clock)

    clock.now += 60_000
    b.put('hands', { ...hand('local-1', 1), mine: ['Qs', 'Qd'] })
    b.putPref('fishki.poker.notes', '{"Петя":{"color":"blue","text":"тайтовый"}}')
    b.putSettings({ defaultRate: 1 })
    clock.now += 60_000
    a.putPref('fishki.theme', 'day')
    await run(repo, b, clock)
    await run(repo, a, clock)

    expect(a.stores.hands.get('["local-1",1]')?.mine).toEqual(['Qs', 'Qd'])
    expect(a.prefs.get('fishki.poker.notes')?.value).toContain('тайтовый')
    expect(a.getSettings()?.defaultRate).toBe(1)
    await run(repo, b, clock)
    expect(b.prefs.get('fishki.theme')?.value).toBe('day')
  })

  it('удаление меткой доезжает до другого устройства', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    const b = device(clock)
    a.put('hands', hand('local-1', 1))
    a.put('games', game('g1', '2026-10-30'))
    await run(repo, a, clock)
    await run(repo, b, clock)
    expect(b.evenings()).toEqual(new Set(['local-1']))

    clock.now += DAY
    a.deleteEvening('local-1')
    a.put('games', { id: 'g1', deleted: true })
    await run(repo, a, clock)
    // Метки едут в файлы: без содержимого
    const marks = repoRecords(repo).get('hands') ?? []
    expect(marks).toEqual([{ evening: 'local-1', number: 1, deleted: true, updatedAt: iso(clock.now) }])

    await run(repo, b, clock)
    expect(b.evenings().size).toBe(0)
    expect(b.stores.games.get('g1')?.deleted).toBe(true)
  })

  it('гонка: чужая отправка успела раньше — перечитываем, сливаемся, отправляем поверх', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    const other = device(clock)
    other.put('charts', { id: 'c-other', name: 'Чужой' })
    const otherFiles: Record<string, string> = {}
    for (const f of buildFiles(await other.ports.readAll(), clock.now)) otherFiles[f.path] = f.content
    await run(repo, a, clock)

    a.put('charts', { id: 'c-mine', name: 'Мой' })
    repo.raceNextPush(otherFiles)
    await run(repo, a, clock)
    const charts = (repoRecords(repo).get('charts') ?? []).map((c) => c.id)
    expect(charts.sort()).toEqual(['c-mine', 'c-other'])
    expect([...a.stores.charts.keys()].sort()).toEqual(['c-mine', 'c-other'])
  })

  it('файл новее формата — проход обрывается до записи', async () => {
    const clock = { now: T0 }
    const newer = JSON.stringify({ app: 'magic_fishki', kind: 'charts', format: 99, records: [] })
    const repo = fakeRepo({ 'README.md': 'r', 'charts.json': newer })
    const a = device(clock)
    a.put('games', game('g1', '2026-10-30'))
    await expect(run(repo, a, clock)).rejects.toThrow(/Обнови приложение/)
    expect(repo.calls).not.toContain('commit')
    expect(a.dirty.size).toBe(1)
  })

  it('правка во время прохода остаётся «не отправлено» и уедет следующим', async () => {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    a.put('games', game('g1', '2026-10-30'))
    const listDirty = a.ports.listDirty
    let first = true
    a.ports.listDirty = async () => {
      const marks = await listDirty()
      if (first) {
        first = false
        a.put('games', game('g2', '2026-10-31'))
      }
      return marks
    }
    await run(repo, a, clock)
    expect([...a.dirty.keys()]).toEqual(['games:g2'])
  })
})

// ─── Отправки подряд через кеш браузера (#431) ─────────────────────────────

// GitHub на уровне HTTP за кешем браузера: ответ на GET живёт минуту, как разрешает `max-age=60`;
// `no-store` идёт мимо кеша. Ветка двигается, только если родитель коммита — её нынешняя голова
function cachedGitHub(clock: { now: number }) {
  type Files = Record<string, string>
  const commits = new Map<string, { parent: string; files: Files }>([['commit0', { parent: '', files: { 'README.md': 'r' } }]])
  const trees = new Map<string, Files>()
  const blobs = new Map<string, string>()
  const cache = new Map<string, { text: string; until: number }>()
  let head = 'commit0'
  let refused = 0

  async function answer(path: string, method: string, body: string): Promise<{ status: number; data: unknown }> {
    if (method === 'GET' && path.startsWith('/git/ref/heads/')) return { status: 200, data: { object: { sha: head } } }
    if (method === 'GET' && path.startsWith('/git/trees/')) {
      const sha = path.slice('/git/trees/'.length).split('?')[0] ?? ''
      const tree = []
      for (const [file, content] of Object.entries(commits.get(sha)?.files ?? {})) {
        const blob = await blobSha(content)
        blobs.set(blob, content)
        tree.push({ path: file, sha: blob, type: 'blob' })
      }
      return { status: 200, data: { tree } }
    }
    if (method === 'GET' && path.startsWith('/git/blobs/')) {
      const bytes = new TextEncoder().encode(blobs.get(path.slice('/git/blobs/'.length)) ?? '')
      return { status: 200, data: { encoding: 'base64', content: btoa(String.fromCharCode(...bytes)) } }
    }
    if (method === 'POST' && path === '/git/trees') {
      const { base_tree, tree } = JSON.parse(body) as { base_tree: string; tree: { path: string; content?: string }[] }
      const files = { ...commits.get(base_tree)?.files }
      for (const entry of tree) {
        if (entry.content === undefined) delete files[entry.path]
        else files[entry.path] = entry.content
      }
      const sha = `tree${trees.size + 1}`
      trees.set(sha, files)
      return { status: 201, data: { sha } }
    }
    if (method === 'POST' && path === '/git/commits') {
      const { tree, parents } = JSON.parse(body) as { tree: string; parents: string[] }
      const sha = `commit${commits.size}`
      commits.set(sha, { parent: parents[0] ?? '', files: trees.get(tree) ?? {} })
      return { status: 201, data: { sha } }
    }
    if (method === 'PATCH' && path.startsWith('/git/refs/heads/')) {
      const { sha } = JSON.parse(body) as { sha: string }
      if (commits.get(sha)?.parent !== head) {
        refused += 1
        return { status: 422, data: { message: 'Update is not a fast forward' } }
      }
      head = sha
      return { status: 200, data: {} }
    }
    throw new Error(`Тест не готовил ответа на ${method} ${path}`)
  }

  const fetch = (async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET'
    const cacheable = method === 'GET' && init.cache !== 'no-store'
    const hit = cache.get(url)
    if (cacheable && hit && hit.until > clock.now) return new Response(hit.text)

    const path = url.replace('https://api.github.com/repos/vasya-test/fishki-data', '')
    const { status, data } = await answer(path, method, typeof init.body === 'string' ? init.body : '')
    const text = JSON.stringify(data)
    if (cacheable) cache.set(url, { text, until: clock.now + 60_000 })
    return new Response(text, { status })
  }) as unknown as typeof globalThis.fetch

  return {
    fetch,
    api: createClient({ repo: { owner: 'vasya-test', name: 'fishki-data', branch: 'main' }, token: 't', fetch }),
    files: () => commits.get(head)?.files ?? {},
    refused: () => refused,
  }
}

describe('отправки подряд', () => {
  it('три записи с паузой в несколько секунд уходят сразу, без ложной гонки', async () => {
    const clock = { now: T0 }
    const github = cachedGitHub(clock)
    const a = device(clock)
    for (const id of ['g1', 'g2', 'g3']) {
      a.put('games', game(id, '2026-10-30'))
      await runSync(github.api, a.ports, { repo: REPO, pause: () => Promise.resolve(), now: () => clock.now })
      expect(github.files()['games/2026.json']).toContain(`"${id}"`)
      expect(a.dirty.size).toBe(0)
      clock.now += 7000
    }
    expect(github.refused()).toBe(0)
  })
})

// ─── Когда запускается сама (#447) ─────────────────────────────────────────

// Типов node в проекте нет, а тесты идут в нём
declare const setImmediate: (run: () => void) => void

describe('запуск сам', () => {
  const SEC = 1000
  const MIN = 60 * SEC
  let stop: (() => void) | null = null

  beforeEach(() => {
    // setImmediate — настоящий: отпечатки считает crypto.subtle, и ждать их надо в настоящем времени
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: T0 })
  })
  afterEach(() => {
    stop?.()
    stop = null
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  // Приложение на экране, синхронизация настроена и запущена; первый проход прошёл
  async function open() {
    const win = new EventTarget()
    const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' })
    const nav = { onLine: true }
    vi.stubGlobal('window', win)
    vi.stubGlobal('document', doc)
    vi.stubGlobal('navigator', nav)

    const clock = {
      get now() {
        return Date.now()
      },
    }
    const github = cachedGitHub(clock)
    const d = device(clock)
    const net = { mode: 'up' as 'up' | 'down' | 'broken' }
    // Начала проходов, мс: первый запрос прохода — голова ветки
    const passes: number[] = []
    let gate: Promise<void> | null = null
    // Проход дошёл до задержанной отправки: сам он дальше не пойдёт
    let held = false
    let changed: (origin: 'local' | 'remote') => void = () => {}

    const sync = createSync({
      config: {
        read: () => ({ repo: 'vasya-test/fishki-data', token: 't', branch: 'main', tokenExpires: null }),
        save: () => {},
        forgetToken: () => {},
      },
      ports: d.ports,
      onChange: (listener) => {
        changed = listener
        return () => {}
      },
      lastAt: () => Promise.resolve(null),
      fetch: (async (url: string, init?: RequestInit) => {
        if (url.includes('/git/ref/heads/')) passes.push(Date.now())
        // Коммит — после того, как база прочитана: правка во время него в этот проход уже не попадёт
        if (gate && url.endsWith('/git/commits')) {
          held = true
          await gate
          held = false
        }
        if (net.mode === 'down') throw new TypeError('Failed to fetch')
        if (net.mode === 'broken') return new Response('{}', { status: 502 })
        return github.fetch(url, init)
      }) as unknown as typeof globalThis.fetch,
    })

    // Время идёт по секунде; начатый проход успевает закончиться (задержанный — остаётся идти)
    async function wait(ms: number) {
      for (let passed = 0; passed <= ms; passed += SEC) {
        await vi.advanceTimersByTimeAsync(passed === 0 ? 0 : SEC)
        // Ждём условие, а не число оборотов: отпечатки считает другой поток, и на быстрой машине
        // тысяча оборотов проходила раньше, чем он отвечал. Предел — только чтобы не зависнуть
        const deadline = performance.now() + 5000
        for (let i = 0; i <= 2 || (sync.getStatus().state === 'syncing' && !held); i += 1) {
          if (performance.now() > deadline) throw new Error('проход не закончился за 5 с')
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
      }
    }

    stop = sync.startAutoSync()
    await wait(0)
    expect(passes).toHaveLength(1)
    passes.length = 0

    return {
      sync,
      net,
      nav,
      passes,
      wait,
      games: () => github.files()['games/2026.json'] ?? '',
      edit(id: string, name = id) {
        d.put('games', game(id, '2026-10-30', { name }))
        changed('local')
      },
      online: () => win.dispatchEvent(new Event('online')),
      visible: () => doc.dispatchEvent(new Event('visibilitychange')),
      // Отправка зависает до вызова возвращённой функции
      hold() {
        let release = () => {}
        gate = new Promise((resolve) => {
          release = () => {
            gate = null
            resolve()
          }
        })
        return () => release()
      },
    }
  }

  it('неудача без сети — через 20 с сеть вернулась — правка ушла сразу', async () => {
    const app = await open()
    await app.wait(5 * MIN)
    app.net.mode = 'down'
    app.nav.onLine = false
    app.edit('g1')
    await app.wait(5 * SEC)
    expect(app.sync.getStatus()).toMatchObject({ state: 'idle', offline: true, pending: 1 })

    await app.wait(20 * SEC)
    app.net.mode = 'up'
    app.nav.onLine = true
    app.online()
    await app.wait(0)
    expect(app.games()).toContain('"g1"')
    expect(app.sync.getStatus()).toMatchObject({ state: 'idle', offline: false, pending: 0 })
  })

  it('сети нет — запросы не сыплются: ни сами, ни от возвратов вкладки чаще раза в минуту', async () => {
    const app = await open()
    await app.wait(5 * MIN)
    app.net.mode = 'down'
    app.nav.onLine = false
    app.edit('g1')
    await app.wait(5 * SEC)
    expect(app.passes).toHaveLength(1)
    await app.wait(30 * MIN)
    expect(app.passes).toHaveLength(1)

    app.passes.length = 0
    for (let i = 0; i < 30; i += 1) {
      app.visible()
      await app.wait(10 * SEC)
    }
    expect(app.passes.length).toBeGreaterThan(1)
    for (let i = 1; i < app.passes.length; i += 1) {
      expect((app.passes[i] as number) - (app.passes[i - 1] as number)).toBeGreaterThanOrEqual(MIN)
    }
  })

  it('событие о сети потерялось во сне: возврат в приложение раньше минуты — проход, когда она выйдет', async () => {
    const app = await open()
    await app.wait(5 * MIN)
    app.net.mode = 'down'
    app.nav.onLine = false
    app.edit('g1')
    await app.wait(25 * SEC)
    app.net.mode = 'up'
    app.nav.onLine = true
    app.visible()
    await app.wait(10 * SEC)
    expect(app.passes).toHaveLength(1)
    await app.wait(MIN)
    expect(app.games()).toContain('"g1"')
  })

  it('связь пропала, а телефон этого не заметил — повтор сам, без события о сети', async () => {
    const app = await open()
    app.net.mode = 'down'
    app.edit('g1')
    await app.wait(10 * SEC)
    expect(app.sync.getStatus().offline).toBe(true)
    app.net.mode = 'up'
    await app.wait(MIN)
    expect(app.games()).toContain('"g1"')
  })

  it('сеть вернулась, пока проход ещё идёт и падает, — после него ещё один', async () => {
    const app = await open()
    const release = app.hold()
    app.edit('g1')
    await app.wait(6 * SEC)
    expect(app.sync.getStatus().state).toBe('syncing')
    app.net.mode = 'down'
    app.online()
    release()
    await app.wait(0)
    expect(app.sync.getStatus().offline).toBe(true)
    app.net.mode = 'up'
    await app.wait(6 * SEC)
    expect(app.games()).toContain('"g1"')
  })

  it('правка во время долгой отправки уезжает следующим проходом', async () => {
    const app = await open()
    const release = app.hold()
    app.edit('g1', 'первая')
    await app.wait(6 * SEC)
    expect(app.sync.getStatus().state).toBe('syncing')
    // Та же игра и новая: отметка первой снимется идущим проходом, но правка в нём не уехала
    app.edit('g1', 'вторая')
    app.edit('g2')
    await app.wait(10 * SEC)
    release()
    await app.wait(0)
    expect(app.games()).toContain('первая')
    expect(app.games()).not.toContain('"g2"')

    await app.wait(6 * SEC)
    expect(app.games()).toContain('вторая')
    expect(app.games()).toContain('"g2"')
    expect(app.sync.getStatus()).toMatchObject({ state: 'idle', pending: 0 })
    // Дальше тихо: лишних проходов нет
    app.passes.length = 0
    await app.wait(10 * MIN)
    expect(app.passes).toHaveLength(0)
  })

  it('один ответ 502 — повтор сам', async () => {
    const app = await open()
    app.net.mode = 'broken'
    app.edit('g1')
    await app.wait(5 * SEC)
    expect(app.sync.getStatus().state).toBe('error')
    app.net.mode = 'up'
    await app.wait(MIN)
    expect(app.games()).toContain('"g1"')
    expect(app.sync.getStatus()).toMatchObject({ state: 'idle', error: '', pending: 0 })
  })

  it('ошибка сервера повторяется — запросы всё реже, до раза в полчаса', async () => {
    const app = await open()
    app.net.mode = 'broken'
    app.edit('g1')
    await app.wait(125 * MIN)
    const gaps = app.passes.slice(1).map((at, i) => Math.round((at - (app.passes[i] as number)) / MIN))
    expect(gaps).toEqual([1, 2, 4, 8, 16, 30, 30, 30])
  })

  it('после удачного прохода возвраты вкладки и сети — не чаще раза в минуту', async () => {
    const app = await open()
    await app.wait(30 * SEC)
    app.visible()
    app.online()
    await app.wait(20 * SEC)
    expect(app.passes).toHaveLength(0)
    await app.wait(20 * SEC)
    app.visible()
    await app.wait(0)
    expect(app.passes).toHaveLength(1)
  })
})

// ─── Нет в репо — значит удалено (#265, после #301) ────────────────────────

describe('устройство, не открывавшееся дольше жизни метки', () => {
  // A и B синхронизированы с вечером local-1. B засыпает; A удаляет вечер и отправляет метки
  async function setup() {
    const clock = { now: T0 }
    const repo = fakeRepo()
    const a = device(clock)
    const b = device(clock)
    a.put('hands', hand('local-1', 1))
    a.put('hands', hand('local-1', 2))
    a.put('hands', hand('local-2', 1))
    await run(repo, a, clock)
    await run(repo, b, clock)
    expect(b.evenings()).toEqual(new Set(['local-1', 'local-2']))

    a.deleteEvening('local-1')
    await run(repo, a, clock)
    // Через 31 день метки стёрты из базы A при открытии и тем же проходом — из файлов: файл вечера удалён
    clock.now += 31 * DAY
    a.purge()
    await run(repo, a, clock)
    expect(repo.files()['hands/local-1.json']).toBeUndefined()
    return { clock, repo, a, b }
  }

  it('B вечер не правил — после прохода его нет и в репо он не вернулся', async () => {
    const { clock, repo, b } = await setup()
    clock.now = T0 + 40 * DAY
    const result = await run(repo, b, clock)
    expect(b.evenings()).toEqual(new Set(['local-2']))
    expect(repoEvenings(repo)).toEqual(new Set(['local-2']))
    expect(result.pulled).toBe(2)
  })

  it('B правил этот вечер — вечер возвращается: поздняя правка побеждает', async () => {
    const { clock, repo, a, b } = await setup()
    clock.now = T0 + 40 * DAY
    b.put('hands', { ...hand('local-1', 1), mine: ['Ah', 'Ad'] })
    await run(repo, b, clock)
    expect(b.evenings()).toEqual(new Set(['local-1', 'local-2']))
    expect(repoEvenings(repo)).toEqual(new Set(['local-1', 'local-2']))
    await run(repo, a, clock)
    expect(a.evenings()).toEqual(new Set(['local-1', 'local-2']))
  })

  it('первое подключение C с вечером, которого нет в репо, — вечер уходит в репо', async () => {
    const { clock, repo } = await setup()
    const c = device(clock)
    c.put('hands', hand('local-C', 1))
    // Записи C, пришедшие не правкой (как из копии до подключения), — тоже не стираются: правило не действует
    c.dirty.clear()
    await run(repo, c, clock)
    expect(c.evenings()).toEqual(new Set(['local-C', 'local-2']))
    expect(repoEvenings(repo)).toEqual(new Set(['local-C', 'local-2']))
  })

  it('другой репозиторий — тоже первое подключение: ничего не стирается', async () => {
    const { clock, b } = await setup()
    const other = fakeRepo()
    const result = await runSync(other.api, b.ports, { repo: 'vasya-test/другой#main', now: () => clock.now })
    expect(result.pulled).toBe(0)
    expect(b.evenings()).toEqual(new Set(['local-1', 'local-2']))
  })
})
