import { describe, expect, it } from 'vitest'
import type { Regular, Settings } from '../model'
import { random } from './allInOdds'
import { editSettings, mergeSettings, movedRegulars, NO_TIME, settingsView, withMovedRegulars, type SettingsRecord } from './regulars'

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
