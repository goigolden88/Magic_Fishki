// «Найти в играх» (#454) на базе: список и прошлые игры — одной записью
import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { demoGames } from '../calc/demo'
import { regularStats } from '../calc/stats'
import type { Game, Player } from '../model'
import { ulid } from '../ulid'
import { addFoundPlayers, clearDirty, findPlayers, getSettings, listDirty, listGames, onChange, restoreGames, syncSnapshot } from './db'

const AT = '2026-10-02T19:00:00.000Z'

// Закрытая игра двоих, курс 0,5: первый выиграл 500 фишек (250 ₽), второй проиграл
function game(id: string, winner: Omit<Player, 'id'>, loser: Omit<Player, 'id'>): Game {
  return {
    id,
    name: 'Пятница',
    date: '2026-10-02',
    rate: 0.5,
    players: [
      { id: `${id}-0`, ...winner },
      { id: `${id}-1`, ...loser },
    ],
    entries: [
      { id: `${id}-a`, playerId: `${id}-0`, kind: 'buyin', chips: 1000, at: AT },
      { id: `${id}-b`, playerId: `${id}-1`, kind: 'buyin', chips: 1000, at: AT },
      { id: `${id}-c`, playerId: `${id}-0`, kind: 'cashout', chips: 1500, at: AT },
      { id: `${id}-d`, playerId: `${id}-1`, kind: 'cashout', chips: 500, at: AT },
    ],
    closed: true,
    updatedAt: AT,
  }
}

const stats = async () => {
  const { players } = await getSettings()
  return regularStats(players, await listGames()).rows.map((r) => [r.name, r.games, r.kopecks])
}

it('список пропал: до — в статистике ноль игр, после — верные итоги; переписаны только игры с гостем', async () => {
  const anya = { name: 'Аня', regularId: '01A' }
  const borya = { name: 'Боря', regularId: '01B' }
  const linked = game('g1', anya, borya)
  const withGuest = game('g2', anya, { name: 'Вера' })
  const guests = game('g3', { name: 'Вера' }, { name: 'Дима' })
  const demo = demoGames('2026-10-24', AT, () => ulid())
  await restoreGames([linked, withGuest, guests, ...demo])
  await clearDirty(await listDirty())
  expect(await stats()).toEqual([])

  const found = await findPlayers()
  expect(found.map((f) => [f.name, f.picked])).toEqual([['Вера', true], ['Аня', true], ['Дима', false], ['Боря', true]])

  const seen: string[] = []
  const off = onChange((origin) => seen.push(origin))
  const done = await addFoundPlayers(found.filter((f) => f.picked).map((f) => f.name))
  expect(done).toMatchObject({ added: 3, linked: 3 })
  expect(done.settings.players.map((p) => p.name)).toEqual(['Вера', 'Аня', 'Боря'])
  expect(seen).toEqual(['local'])
  expect(await stats()).toEqual([
    ['Аня', 2, 50000],
    ['Вера', 2, 0],
    ['Боря', 1, -25000],
  ])

  const veraId = done.settings.players[0].id
  const stored = (await syncSnapshot()).games as unknown as Game[]
  expect(stored.find((g) => g.id === 'g1')).toEqual(linked)
  const rewritten = stored.find((g) => g.id === 'g2')!
  expect(rewritten.updatedAt > AT).toBe(true)
  expect(rewritten).toEqual({
    ...withGuest,
    updatedAt: rewritten.updatedAt,
    players: [withGuest.players[0], { ...withGuest.players[1], regularId: veraId }],
  })
  expect(stored.find((g) => g.id === 'g3')!.players[1]).toEqual(guests.players[1])
  expect((await listDirty()).map((m) => m.key).sort()).toEqual(['g2', 'g3', 'settings'])
  const games = await listGames()
  for (const d of demo) expect(games).toContainEqual(d)

  // Второе нажатие с теми же именами — ни записи, ни события
  await clearDirty(await listDirty())
  expect(await addFoundPlayers(['Вера', 'Аня', 'Боря'])).toEqual({ added: 0, linked: 0, settings: done.settings })
  expect(await listDirty()).toEqual([])
  expect(seen).toEqual(['local'])
  off()
  expect((await findPlayers()).map((f) => f.name)).toEqual(['Дима'])
})
