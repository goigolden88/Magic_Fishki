import { describe, expect, it } from 'vitest'
import type { Game, Regular, Settings } from '../model'
import { random } from './allInOdds'
import {
  addFound,
  editSettings,
  findInGames,
  mergeSettings,
  movedRegulars,
  NO_TIME,
  settingsView,
  withMovedRegulars,
  type SettingsRecord,
} from './regulars'

const at = (minute: number) => new Date(Date.UTC(2026, 10, 1, 12, minute)).toISOString()
const NOW = at(1000)

const ANYA: Regular = { id: '01A', name: 'Аня' }
const BORYA: Regular = { id: '01B', name: 'Боря' }
const VERA: Regular = { id: '02V', name: 'Вера' }

function edit(record: SettingsRecord | undefined, minute: number, change: (s: Settings) => Partial<Settings>): SettingsRecord {
  const before = settingsView(record)
  return editSettings(record, { ...before, ...change(before) }, before, at(minute))
}
const withPlayers = (minute: number, ...players: Regular[]) => edit(undefined, minute, () => ({ players }))
const merged = (a: SettingsRecord | undefined, b: SettingsRecord) => mergeSettings(a, b, NOW).record
const players = (r: SettingsRecord) => settingsView(r).players

describe('слияние записей настроек (#453)', () => {
  it('итог не зависит от того, чья запись здешняя', () => {
    const a = edit(withPlayers(1, ANYA, BORYA), 5, (s) => ({ players: [s.players[1], s.players[0]], defaultRate: 1 }))
    const b = edit(withPlayers(2, { id: '09A', name: 'Аня' }, VERA), 6, () => ({ defaultBuyin: 700 }))
    expect(settingsView(merged(a, b))).toEqual(settingsView(merged(b, a)))
    expect(players(merged(a, b))).toEqual([BORYA, ANYA, VERA])
    // Записи без времени правки — обе самые ранние, и тогда итог один
    const [x, y]: SettingsRecord[] = [{ players: [ANYA], defaultRate: 1 }, { players: [VERA], defaultRate: 2 }]
    const [xRemote, yRemote] = [x, y].map((r) => ({ ...r, updatedAt: NO_TIME }))
    expect(settingsView(merged(x, yRemote))).toEqual(settingsView(merged(y, xRemote)))
  })

  it('итог равен пришедшей — она как есть, со своим временем; отличается — позже обеих', () => {
    const old: SettingsRecord = { defaultRate: 1, players: [ANYA], quickAmounts: [100], defaultBuyin: 700, compareWindow: 7, updatedAt: at(3) }
    expect(mergeSettings(undefined, old, NOW)).toEqual({ record: old, write: true, visible: true })
    expect(mergeSettings(old, old, NOW)).toEqual({ record: old, write: false, visible: false })
    const more = mergeSettings(withPlayers(1, VERA), old, NOW)
    expect(more.record.updatedAt).toBe(NOW)
    // Пришедшая — из будущего (часы там спешат): итог всё равно позже неё, иначе старая версия его не возьмёт
    const ahead = { ...old, updatedAt: at(5000) }
    expect(mergeSettings(withPlayers(1, VERA), ahead, NOW).record.updatedAt! > ahead.updatedAt).toBe(true)
  })

  it('здешняя позже и всё пришедшее в ней уже есть — не переписывается', () => {
    const a = withPlayers(1, ANYA)
    const b = edit(a, 2, (s) => ({ players: [...s.players, VERA] }))
    expect(mergeSettings(b, a, NOW)).toEqual({ record: b, write: false, visible: false })
  })

  it('убранный — метка: позднее переименование возвращает, раннее — нет; человека нет и метки нет — он не убран', () => {
    const base = withPlayers(1, ANYA, BORYA)
    const removed = edit(base, 5, () => ({ players: [ANYA] }))
    expect(removed.gone).toEqual([{ id: BORYA.id, updatedAt: at(5) }])
    const rename = (minute: number) => edit(base, minute, () => ({ players: [ANYA, { ...BORYA, name: 'Борис' }] }))
    expect(players(merged(removed, rename(4)))).toEqual([ANYA])
    const back = merged(removed, rename(6))
    expect(players(back)).toEqual([ANYA, { ...BORYA, name: 'Борис' }])
    expect(back.gone).toEqual([])
    expect(players(merged(base, { players: [ANYA], updatedAt: at(9) }))).toEqual([ANYA, BORYA])
  })

  it('старая версия переименовала: время человека прежнее, имя другое — её правка не теряется', () => {
    const base = withPlayers(1, ANYA)
    const here = edit(base, 9, () => ({ defaultBuyin: 700 }))
    const { gone: _gone, times: _times, ...old } = base
    const there = { ...old, players: [{ ...ANYA, name: 'Анна', updatedAt: at(1) }], updatedAt: at(5) }
    expect(players(merged(here, there))).toEqual([{ ...ANYA, name: 'Анна' }])
    expect(players(merged(there, here))).toEqual([{ ...ANYA, name: 'Анна' }])
  })
})

describe('одно имя, разные id', () => {
  it('остаётся ранний id, на месте того, кто был в победившем порядке; связь — по цепочке', () => {
    const third: Regular = { id: '01', name: 'Аня' }
    const a = withPlayers(1, BORYA, { id: '05', name: 'Аня' }, VERA)
    const ab = merged(a, withPlayers(2, { id: '03', name: ' Аня ' }))
    expect(movedRegulars(ab)).toEqual(new Map([['05', '03']]))
    const abc = merged(edit(ab, 1500, () => ({ defaultRate: 1 })), withPlayers(3, third))
    expect([...movedRegulars(abc)].sort()).toEqual([['03', '01'], ['05', '01']])
    expect(players(abc).filter((p) => p.name.trim() === 'Аня')).toEqual([third])
  })

  it('метка второго id отправлена, а его убрали сами на другом устройстве — чьи это игры, не забыто', () => {
    const twin: Regular = { id: '09A', name: 'Аня' }
    const there = withPlayers(2, twin)
    const here = merged(withPlayers(1, ANYA), there)
    const removed = edit(there, 7, () => ({ players: [] }))
    expect(movedRegulars(merged(here, removed))).toEqual(new Map([[twin.id, ANYA.id]]))
  })

  it('круг в цепочке не вешает приложение; игра без таких id — та же самая', () => {
    const gone = [{ id: 'x', updatedAt: at(1), movedTo: 'y' }, { id: 'y', updatedAt: at(1), movedTo: 'x' }]
    expect(movedRegulars({ gone })).toEqual(new Map())
    const game = { id: 'g', name: '', date: '2026-10-02', rate: 1, players: [{ id: 'p', name: 'Аня', regularId: 'a' }, { id: 'q', name: 'Гость' }], entries: [], updatedAt: NOW }
    expect(withMovedRegulars(game, new Map([['b', 'c']]))).toBe(game)
    expect(withMovedRegulars(game, new Map([['a', 'c']])).players).toEqual([{ id: 'p', name: 'Аня', regularId: 'c' }, { id: 'q', name: 'Гость' }])
  })
})

describe('правка на экране поверх записи', () => {
  it('пишется только разница с тем, что было на экране: пришедший не убран, чужой закуп цел', () => {
    const screen = settingsView(withPlayers(1, ANYA, BORYA))
    const stored = edit(withPlayers(1, ANYA, BORYA), 3, (s) => ({ players: [...s.players, VERA], defaultBuyin: 700 }))
    const saved = editSettings(stored, { ...screen, players: [ANYA], defaultRate: 1 }, screen, at(5))
    expect(settingsView(saved)).toMatchObject({ players: [ANYA, VERA], defaultBuyin: 700, defaultRate: 1 })
  })

  it('на экране — id, который тем временем признан «тем же, что другой»: переименование и удаление — его', () => {
    const twin: Regular = { id: '09A', name: 'Аня' }
    const screen = settingsView(withPlayers(2, twin))
    const stored = merged(withPlayers(2, twin), withPlayers(1, ANYA))
    expect(players(editSettings(stored, { ...screen, players: [{ ...twin, name: 'Анна' }] }, screen, at(2000)))).toEqual([{ ...ANYA, name: 'Анна' }])
    expect(players(editSettings(stored, { ...screen, players: [] }, screen, at(2000)))).toEqual([])
  })

  it('часы отстали — правка всё равно позже того, что поправлено', () => {
    const stored = withPlayers(10, ANYA)
    const saved = edit(stored, 5, () => ({ players: [{ ...ANYA, name: 'Анна' }] }))
    expect(players(merged(stored, saved))).toEqual([{ ...ANYA, name: 'Анна' }])
  })

  it('первая запись на новом устройстве: нетронутые поля уступают даже записи без времени правки', () => {
    const fresh = edit(undefined, 9, () => ({ compareWindow: 9 }))
    const old = { defaultRate: 1, players: [ANYA], quickAmounts: [100], defaultBuyin: 700, compareWindow: 7, updatedAt: NO_TIME }
    expect(settingsView(merged(fresh, old))).toEqual({ defaultRate: 1, players: [ANYA], quickAmounts: [100], defaultBuyin: 700, compareWindow: 9 })
  })
})

// Игра дня `day`; участник — имя гостя или [имя, id постоянного]
type Who = string | [string, string]
function played(day: number, who: Who[], over: Partial<Game> = {}): Game {
  const id = `g${String(day).padStart(2, '0')}`
  const players = who.map((w, i) => (typeof w === 'string' ? { id: `${id}-${i}`, name: w } : { id: `${id}-${i}`, name: w[0], regularId: w[1] }))
  return { id, name: 'Вечер', date: `2026-10-${String(day).padStart(2, '0')}`, rate: 1, players, entries: [], closed: true, updatedAt: at(0), ...over }
}

describe('«Найти в играх»: кого предлагает (#454)', () => {
  const rows = (record: SettingsRecord | undefined, games: Game[]) =>
    findInGames(record, games).map((f) => [f.name, f.games, f.status, f.picked])

  it('гости: с двух закрытых игр — отмечены сразу; с одной и без закрытых — нет; связанный с тем, кто в списке, — мимо', () => {
    const games = [played(1, ['Ира', 'Олег', ['Аня', ANYA.id]]), played(2, ['Ира']), played(3, ['Юля'], { closed: false })]
    expect(rows(withPlayers(1, ANYA), games)).toEqual([
      ['Ира', 2, 'guest', true],
      ['Олег', 1, 'guest', false],
      ['Юля', 0, 'guest', false],
    ])
    expect(findInGames(withPlayers(1, ANYA), [played(1, [['Аня', ANYA.id]])])).toEqual([])
  })

  it('связь ведёт на того, кого в списке нет: пропал сам — отмечен, убран человеком — нет, и с пометкой', () => {
    const removed = edit(withPlayers(1, ANYA, BORYA), 5, () => ({ players: [ANYA] }))
    const games = [played(1, [['Боря', BORYA.id], ['Вера', VERA.id]]), played(2, [['Боря', BORYA.id]]), played(3, ['Боря'])]
    expect(rows(removed, games)).toEqual([
      ['Боря', 3, 'removed', false],
      ['Вера', 1, 'lost', true],
    ])
    expect(rows(undefined, games).map((r) => r[2])).toEqual(['lost', 'lost'])
  })

  it('имя в списке, а часть игр с ним не связана — гостем или под прежним id: в строке только эти игры, отмечен', () => {
    const games = [played(1, [['Аня', ANYA.id]]), played(2, ['Аня']), played(3, [['Аня', 'old']]), played(4, ['Аня'], { closed: false })]
    expect(rows(withPlayers(1, ANYA), games)).toEqual([['Аня', 2, 'listed', true]])
  })

  it('порядок: чаще — выше, поровну — кто играл позже; без закрытых игр — в конце; дважды в игре — одна', () => {
    const games = [played(1, ['А', 'Б', 'В']), played(2, ['Б', 'Б']), played(3, ['Г']), played(4, ['В']), played(5, ['Д'], { closed: false })]
    expect(rows(undefined, games).map((r) => [r[0], r[1]])).toEqual([['В', 2], ['Б', 2], ['Г', 1], ['А', 1], ['Д', 0]])
  })

  it('демо-игры — мимо; имя — точно, кроме пробелов по краям; пустое имя — мимо', () => {
    const games = [played(1, ['Саша', 'саша', ' Саша ', '  ']), played(2, ['Александр']), played(3, ['Аня'], { demo: true })]
    expect(rows(undefined, games).map((r) => r[0]).sort()).toEqual(['Александр', 'Саша', 'саша'])
  })

  it('один потерянный id под разными именами — одна строка, имя — из последней по дате игры', () => {
    const games = [played(9, [['Анна', 'a']]), played(2, [['Аня', 'a']])]
    expect(findInGames(undefined, games)).toEqual([{ name: 'Анна', ids: ['a'], games: 2, status: 'lost', picked: true }])
  })

  it('одно имя с несколькими потерянными id и гость — одна строка; ранний id — первым; id, признанный другим, — он', () => {
    const games = [played(1, [['Аня', '05']]), played(2, [['Аня', '03']]), played(3, ['Аня']), played(4, [['Аня', '07']])]
    const record: SettingsRecord = { gone: [{ id: '07', updatedAt: at(1), movedTo: '03' }], updatedAt: at(1) }
    expect(findInGames(record, games)).toEqual([{ name: 'Аня', ids: ['03', '05'], games: 4, status: 'lost', picked: true }])
  })
})

describe('«Найти в играх»: отмеченные — в список (#454)', () => {
  const ids = () => {
    let n = 0
    return () => `new${++n}`
  }

  it('новые — в конец в порядке строк; потерянный возвращается со своим id, его игры не переписываются; прочие id — на него', () => {
    const games = [played(1, [['Боря', '05'], 'Ира']), played(2, [['Боря', '03'], 'Ира']), played(3, [['Боря', '05'], ['Аня', ANYA.id]])]
    const done = addFound(withPlayers(1, ANYA), games, ['Ира', 'Боря'], at(9), ids())
    expect(players(done.record!)).toEqual([ANYA, { id: '03', name: 'Боря' }, { id: 'new1', name: 'Ира' }])
    expect(movedRegulars(done.record!)).toEqual(new Map([['05', '03']]))
    expect(done).toMatchObject({ added: 2, linked: 3 })
    expect(done.games.map((g) => g.id)).toEqual(['g01', 'g02'])
    expect(done.games[0]).toEqual({
      ...games[0],
      updatedAt: new Date(Date.parse(at(0)) + 1).toISOString(),
      players: [games[0].players[0], { ...games[0].players[1], regularId: 'new1' }],
    })
  })

  it('место в турнире (Р-168) переживает и новую связь, и перевод на «того же человека»', () => {
    const game = played(1, ['Ира', ['Аня', '05']])
    game.players = game.players.map((p, i) => ({ ...p, place: 2 - i }))
    const linked = addFound(withPlayers(1, ANYA), [game], ['Ира'], at(9), ids()).games[0]
    expect(linked.players).toEqual([
      { id: 'g01-0', name: 'Ира', regularId: 'new1', place: 2 },
      { id: 'g01-1', name: 'Аня', regularId: '05', place: 1 },
    ])
    expect(withMovedRegulars(linked, new Map([['05', ANYA.id]])).players[1]).toEqual({ id: 'g01-1', name: 'Аня', regularId: ANYA.id, place: 1 })
  })

  it('время связанной игры (#460) — прежнее и миллисекунда, строкой — позже прежнего; иначе — время нажатия', () => {
    const linkedAt = (updatedAt: unknown) =>
      addFound(undefined, [played(1, ['Ира'], { updatedAt: updatedAt as string })], ['Ира'], at(9), ids()).games[0].updatedAt
    expect(linkedAt('2026-10-02T19:00:00.000Z')).toBe('2026-10-02T19:00:00.001Z')
    expect(linkedAt('2026-10-02T19:59:59.999Z')).toBe('2026-10-02T20:00:00.000Z')
    // «…00.001Z» как строка меньше «…00Z»
    for (const before of ['2026-10-02T19:00:00Z', '2026-10-02T19:00:00+03:00', 'вчера', '', undefined, '+275760-09-13T00:00:00.000Z']) {
      expect(linkedAt(before), String(before)).toBe(at(9))
    }
  })

  it('имя уже в списке: потерянный id указывает на человека из списка, имя в списке — прежнее', () => {
    const done = addFound(withPlayers(1, ANYA), [played(1, [['Аня', '00']]), played(2, ['Аня'])], ['Аня'], at(9), ids())
    expect(players(done.record!)).toEqual([ANYA])
    expect(movedRegulars(done.record!)).toEqual(new Map([['00', ANYA.id]]))
    expect(done).toMatchObject({ added: 0, linked: 2 })
    // Только гостем — список прежний, переписана одна игра
    const guest = addFound(withPlayers(1, ANYA), [played(2, ['Аня'])], ['Аня'], at(9), ids())
    expect(guest).toMatchObject({ record: null, added: 0, linked: 1 })
  })

  it('другое устройство тем временем признало его «тем же, что потерянный id», — после слияния человек один и на месте', () => {
    const later: Regular = { id: '09A', name: 'Аня' }
    const listed = withPlayers(2, later)
    const here = addFound(listed, [played(1, [['Аня', ANYA.id]])], ['Аня'], at(9), ids()).record!
    const there = merged(listed, withPlayers(1, ANYA))
    expect(movedRegulars(there)).toEqual(new Map([[later.id, ANYA.id]]))
    for (const r of [merged(here, there), merged(there, here)]) {
      expect(players(r)).toEqual([later])
      expect(movedRegulars(r)).toEqual(new Map([[ANYA.id, later.id]]))
    }
  })

  it('убранный, но отмеченный, возвращается: метки нет, и обмен его не убирает', () => {
    const removed = edit(withPlayers(1, ANYA, BORYA), 5, () => ({ players: [ANYA] }))
    const back = addFound(removed, [played(1, [['Боря', BORYA.id]])], ['Боря'], at(6), ids()).record!
    expect(back.gone).toEqual([])
    expect(players(merged(back, removed))).toEqual([ANYA, BORYA])
  })

  it('не отмеченных и демо не трогает; второй раз — уже нечего', () => {
    const games = [played(1, ['Ира', 'Олег']), played(2, ['Ира'], { demo: true })]
    const done = addFound(undefined, games, ['Ира'], at(9), ids())
    expect(done.games.map((g) => g.id)).toEqual(['g01'])
    expect(done.games[0].players[1]).toEqual({ id: 'g01-1', name: 'Олег' })
    const now = [done.games[0], games[1]]
    expect(findInGames(done.record!, now).map((f) => f.name)).toEqual(['Олег'])
    expect(addFound(done.record!, now, ['Ира'], at(10), ids())).toEqual({ record: null, games: [], added: 0, linked: 0 })
  })
})

// Случайные правки на трёх устройствах и обмены вперемешку: после обмена всех со всеми — один и тот же список,
// дальше тихо, и живы ровно те, кого никто не убирал
describe('три устройства, случайные правки', () => {
  // clash — имена из трёх и удаления: кто остался, решают правила выше; проверяется, что все сошлись и одно имя — один раз
  it.each([false, true])('сходятся к одному и тихо стоят (совпадения имён и удаления: %s)', (clash) => {
    for (let seed = 1; seed <= 200; seed++) {
      const rnd = random(seed)
      const pick = (n: number) => Math.floor(rnd() * n)
      const local: (SettingsRecord | undefined)[] = [undefined, undefined, undefined]
      let file: SettingsRecord | undefined
      let minute = 0
      let next = 0
      const sync = (i: number) => {
        const m = file ? mergeSettings(local[i], file, at(++minute)) : null
        if (m) local[i] = m.record
        const pushed = JSON.stringify(local[i]) !== JSON.stringify(file)
        file = local[i]
        return pushed || (m?.write ?? false)
      }
      const added: string[] = []
      for (let step = 0; step < 30; step++) {
        const i = pick(3)
        const kind = pick(5)
        minute += 1
        if (kind === 0) sync(i)
        else {
          local[i] = edit(local[i], minute, (s) => {
            const list = [...s.players]
            if (kind === 1 || list.length === 0) {
              const id = `id${String(100 + next++)}`
              added.push(id)
              return { players: [...list, { id, name: clash ? `Имя ${pick(3)}` : `Игрок ${next}` }] }
            }
            const j = pick(list.length)
            if (clash && kind === 2 && pick(2) === 0) list.splice(j, 1)
            else if (kind === 2) list[j] = { ...list[j], name: `Имя ${clash ? pick(3) : step}` }
            else if (kind === 3) list.unshift(...list.splice(j, 1))
            else return { defaultBuyin: 100 + step }
            return { players: list }
          })
        }
      }
      for (const i of [0, 1, 2, 0, 1, 2]) sync(i)
      expect([0, 1, 2].map(sync), `зерно ${seed}`).toEqual([false, false, false])
      expect(local[1], `зерно ${seed}`).toEqual(local[0])
      expect(local[2], `зерно ${seed}`).toEqual(local[0])
      const list = players(local[0]!)
      if (clash) expect(new Set(list.map((p) => p.name)).size, `зерно ${seed}`).toBe(list.length)
      else expect(list.map((p) => p.id).sort(), `зерно ${seed}`).toEqual(added.sort())
    }
  })
})
