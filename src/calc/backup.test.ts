import { describe, expect, it } from 'vitest'
import { settingsWithDefaults, type Game, type Settings } from '../model'
import type { SavedHand } from './evenings'
import type { OwnGame } from '../poker/ownGame'
import {
  BACKUP_FORMAT,
  backupFileName,
  backupText,
  gamesSinceBackup,
  lastBackupText,
  makeBackup,
  mergeOwnGames,
  mergePokerPrefs,
  parseBackup,
  planRestore,
  POKER_PREFS_NONE,
  type Backup,
} from './backup'
import type { OwnChart } from './ownCharts'
import { canAddOwnGame, OWN_PRESETS, ownGameOf, ownKindOf, ownPresetOf } from './ownGameForm'
import { QUICK_ROOM_DEFAULT } from './quickRoom'

const NOW = '2026-10-14T19:00:00.000Z'

function game(id: string, over: Partial<Game> = {}): Game {
  return {
    id,
    name: 'Пятница',
    date: '2026-10-09',
    rate: 0.5,
    players: [
      { id: `${id}-a`, name: 'Аня', regularId: 'r-anya' },
      { id: `${id}-b`, name: 'Боря', regularId: 'r-borya' },
    ],
    entries: [
      { id: `${id}-1`, playerId: `${id}-a`, kind: 'buyin', chips: 1000, at: '2026-10-09T20:00:00.000Z' },
      { id: `${id}-2`, playerId: `${id}-b`, kind: 'buyin', chips: 1000, at: '2026-10-09T20:00:00.000Z' },
      { id: `${id}-3`, playerId: `${id}-a`, kind: 'cashout', chips: 1500, at: '2026-10-09T23:00:00.000Z' },
      { id: `${id}-4`, playerId: `${id}-b`, kind: 'cashout', chips: 500, at: '2026-10-09T23:00:00.000Z' },
    ],
    closed: true,
    updatedAt: '2026-10-10T08:00:00.000Z',
    ...over,
  }
}

const ANYA = { id: 'r-anya', name: 'Аня' }
const BORYA = { id: 'r-borya', name: 'Боря' }
const SETTINGS: Settings = {
  defaultRate: 0.25,
  players: [ANYA, BORYA],
  quickAmounts: [500],
  defaultBuyin: 2000,
  compareWindow: 3,
}

function backupOf(games: Game[], settings: Settings = SETTINGS): Backup {
  return makeBackup(games, settings, NOW)
}

function ids() {
  let n = 0
  return () => `new${++n}`
}

const parse = (text: string) => parseBackup(text, ids())

// Копия формата 1 (до Р-12): игроки в настройках — строки, у участников нет regularId
function oldText(games: Game[], players: string[]): string {
  const plain = games.map((g) => ({ ...g, players: g.players.map(({ id, name }) => ({ id, name })) }))
  return JSON.stringify({ ...backupOf([]), format: 1, games: plain, settings: { ...SETTINGS, players } })
}

describe('файл-копия: сохранение (Р-11)', () => {
  it('все игры, кроме демо, и настройки; пометка приложения и версии', () => {
    const real = game('g1')
    const backup = backupOf([real, game('demo1', { demo: true }), game('g2')])
    expect(backup.app).toBe('magic_fishki')
    expect(backup.format).toBe(BACKUP_FORMAT)
    expect(backup.savedAt).toBe(NOW)
    expect(backup.hands).toEqual([])
    expect(backup.notes).toEqual({})
    expect(backup.noteLabels).toEqual({})
    expect(backup.look).toEqual({ felt: null, cardBack: null, deck: null, face: null })
    expect(backup.games.map((g) => g.id)).toEqual(['g1', 'g2'])
    expect(backup.games[0]).toEqual(real)
    expect(backup.settings).toEqual(SETTINGS)
  })

  it('пустая база — копия с нулём игр', () => {
    const backup = backupOf([], settingsWithDefaults())
    expect(backup.games).toEqual([])
    const parsed = parse(backupText(backup))
    expect(parsed).toEqual({ ok: true, backup })
  })

  it('имя файла — по дню; для «Поделиться» — .txt', () => {
    expect(backupFileName('2026-10-14')).toBe('fishki-2026-10-14.json')
    expect(backupFileName('2026-10-14', 'txt')).toBe('fishki-2026-10-14.txt')
  })
})

describe('файл-копия: разбор', () => {
  it('текст копии читается обратно без потерь: id постоянных и связи участников', () => {
    const guest = { id: 'g2-c', name: 'Ира' }
    const g2 = game('g2', { closed: undefined, name: 'Суббота' })
    const backup = backupOf([game('g1'), { ...g2, players: [...g2.players, guest] }])
    expect(parse(backupText(backup))).toEqual({ ok: true, backup })
  })

  it('окно сравнения (Р-15): в копии есть и читается обратно; старая копия без него или с негодным — 5', () => {
    const backup = backupOf([])
    expect(JSON.parse(backupText(backup)).settings.compareWindow).toBe(3)
    const parsed = parse(backupText(backup))
    expect(parsed.ok && parsed.backup.settings.compareWindow).toBe(3)
    const { compareWindow: _w, ...old } = SETTINGS
    const withoutWindow = parse(JSON.stringify({ ...backup, settings: old }))
    expect(withoutWindow.ok && withoutWindow.backup.settings.compareWindow).toBe(5)
    const tooBig = parse(JSON.stringify({ ...backup, settings: { ...SETTINGS, compareWindow: 11 } }))
    expect(tooBig.ok && tooBig.backup.settings.compareWindow).toBe(5)
  })

  it('метка BOM в начале файла не мешает', () => {
    const backup = backupOf([game('g1')])
    expect(parse('﻿' + backupText(backup)).ok).toBe(true)
  })

  it('не JSON — ошибка', () => {
    const parsed = parse('Аня 1000, Боря 500')
    expect(parsed.ok).toBe(false)
    expect(!parsed.ok && parsed.error).toMatch(/не копия «Фишек»/)
  })

  it('JSON другого приложения — ошибка', () => {
    expect(parse('{"games": []}')).toEqual({ ok: false, error: 'Это не копия «Фишек»' })
    expect(parse('[1, 2]')).toEqual({ ok: false, error: 'Это не копия «Фишек»' })
    expect(parse('null')).toEqual({ ok: false, error: 'Это не копия «Фишек»' })
  })

  it('копия из более новой версии — ошибка', () => {
    const text = JSON.stringify({ ...backupOf([]), format: BACKUP_FORMAT + 1 })
    expect(parse(text)).toEqual({ ok: false, error: 'Копия из более новой версии «Фишек» — обновите приложение' })
  })

  it('битая игра — ошибка с номером игры', () => {
    const broken = { ...game('g2'), entries: [{ id: 'e', playerId: 'p', kind: 'buyin', chips: -5, at: NOW }] }
    const text = JSON.stringify({ ...backupOf([]), games: [game('g1'), broken] })
    expect(parse(text)).toEqual({ ok: false, error: 'Копия повреждена: игра № 2 не читается' })
    const badLink = { ...game('g3'), players: [{ id: 'p', name: 'Аня', regularId: '' }] }
    expect(parse(JSON.stringify({ ...backupOf([]), games: [badLink] })).ok).toBe(false)
  })

  it('раунды казино (Р-13): целые — восстанавливаются, раунд не в ноль — ошибка', () => {
    const amounts = [
      { playerId: 'p1', kopecks: 30000 },
      { playerId: 'p2', kopecks: -30000 },
    ]
    const withCasino = game('g1', { casino: [{ id: 'c1', amounts, at: NOW }] })
    const ok = parse(backupText(backupOf([withCasino])))
    expect(ok.ok && ok.backup.games[0].casino).toEqual(withCasino.casino)
    const notZero = game('g2', { casino: [{ id: 'c1', amounts: amounts.slice(0, 1), at: NOW }] })
    expect(parse(JSON.stringify({ ...backupOf([]), games: [notZero] })).ok).toBe(false)
    // Копия без поля — игра без казино
    const old = parse(backupText(backupOf([game('g3')])))
    expect(old.ok && old.backup.games[0].casino).toBeUndefined()
  })

  it('режим игры (Р-29): с режимом и без — читаются, чужое значение — ошибка; формат тот же', () => {
    const casinoOnly = game('g1', { entries: [], mode: 'casino' })
    const mixed = game('g2', { mode: 'mixed' })
    const parsed = parse(backupText(backupOf([casinoOnly, mixed, game('g3')])))
    expect(parsed.ok && parsed.backup.format).toBe(BACKUP_FORMAT)
    expect(parsed.ok && parsed.backup.games.map((g) => g.mode)).toEqual(['casino', 'mixed', undefined])
    const bad = { ...game('g4'), mode: 'bingo' }
    expect(parse(JSON.stringify({ ...backupOf([]), games: [bad] })).ok).toBe(false)
  })

  it('место в турнире (Р-168): в копии и обратно, и с переводом id постоянного; негодное — ошибка; формат тот же', () => {
    const cup = game('g1', { players: game('g1').players.map((p, i) => ({ ...p, place: 2 - i })) })
    const parsed = parse(backupText(backupOf([cup, game('g2')])))
    if (!parsed.ok) throw new Error(parsed.error)
    expect(parsed.backup.format).toBe(BACKUP_FORMAT)
    expect(planRestore([], [], parsed.backup).added).toEqual([cup, game('g2')])
    const relinked = planRestore([], [{ id: 'my-anya', name: 'Аня' }], parsed.backup).added[0]
    expect(relinked.players.map((p) => [p.regularId, p.place])).toEqual([['my-anya', 2], ['r-borya', 1]])
    for (const place of [0, -1, 1.5, '1', null]) {
      const bad = { ...cup, players: [{ ...cup.players[0], place }] }
      expect(parse(JSON.stringify({ ...backupOf([]), games: [bad] })), String(place)).toEqual({ ok: false, error: 'Копия повреждена: игра № 1 не читается' })
    }
  })

  it('нет списка игр или настроек — ошибка', () => {
    const { games: _games, ...noGames } = backupOf([])
    expect(parse(JSON.stringify(noGames)).ok).toBe(false)
    const { settings: _settings, ...noSettings } = backupOf([])
    expect(parse(JSON.stringify(noSettings)).ok).toBe(false)
  })

  it('игроки не того вида для версии — ошибка', () => {
    const strings = { ...backupOf([]), settings: { ...SETTINGS, players: ['Аня'] } }
    expect(parse(JSON.stringify(strings))).toEqual({ ok: false, error: 'Копия повреждена: нет настроек' })
    const objects = { ...backupOf([]), format: 1 }
    expect(parse(JSON.stringify(objects))).toEqual({ ok: false, error: 'Копия повреждена: нет настроек' })
  })

  it('обрезанный файл — ошибка', () => {
    const text = backupText(backupOf([game('g1')]))
    expect(parse(text.slice(0, text.length / 2)).ok).toBe(false)
  })
})

describe('файл-копия прежней версии (формат 1): игроки и связи — по имени (Р-12)', () => {
  it('постоянным — новые id в прежнем порядке; участникам с тем же именем — связь, прочим — нет', () => {
    const g = game('g1', { players: [...game('g1').players, { id: 'g1-c', name: 'Ира' }] })
    const parsed = parse(oldText([g], ['Боря', ' Аня ', '', 'Боря']))
    if (!parsed.ok) throw new Error(parsed.error)
    expect(parsed.backup.format).toBe(BACKUP_FORMAT)
    expect(parsed.backup.hands).toEqual([])
    expect(parsed.backup.notes).toEqual({})
    expect(parsed.backup.settings.players).toEqual([
      { id: 'new1', name: 'Боря' },
      { id: 'new2', name: 'Аня' },
    ])
    expect(parsed.backup.games[0]).toEqual({
      ...g,
      players: [
        { id: 'g1-a', name: 'Аня', regularId: 'new2' },
        { id: 'g1-b', name: 'Боря', regularId: 'new1' },
        { id: 'g1-c', name: 'Ира' },
      ],
    })
  })

  it('на устройстве с теми же постоянными — связи на здешние id, список не растёт', () => {
    const parsed = parse(oldText([game('g1')], ['Аня', 'Боря', 'Вера']))
    if (!parsed.ok) throw new Error(parsed.error)
    const plan = planRestore([], [BORYA, ANYA], parsed.backup)
    expect(plan.players).toEqual([BORYA, ANYA, { id: 'new3', name: 'Вера' }])
    expect(plan.added[0].players.map((p) => p.regularId)).toEqual(['r-anya', 'r-borya'])
  })
})

describe('файл-копия: восстановление ничего не перезаписывает', () => {
  it('на пустом устройстве — добавляются все игры и игроки с их id', () => {
    const backup = backupOf([game('g1'), game('g2')])
    const plan = planRestore([], [], backup)
    expect(plan.added).toEqual(backup.games)
    expect(plan.existing).toBe(0)
    expect(plan.players).toEqual([ANYA, BORYA])
  })

  it('игры с тем же id остаются как есть, новых добавляется только недостающее', () => {
    const backup = backupOf([game('g1', { name: 'Из копии' }), game('g2'), game('g3')])
    const plan = planRestore(['g1', 'g3', 'g9'], [], backup)
    expect(plan.added.map((g) => g.id)).toEqual(['g2'])
    expect(plan.existing).toBe(2)
  })

  it('игроки из копии — в конец, без повторов по имени; порядок своих не меняется', () => {
    const players = [ANYA, { id: 'r-vera', name: 'Вера' }, { id: 'r-gosha', name: ' Гоша ' }, { id: 'r-x', name: '' }]
    const backup = backupOf([], { ...SETTINGS, players })
    const mine = [{ id: 'my-borya', name: 'Боря' }, { id: 'my-anya', name: 'Аня' }]
    expect(planRestore([], mine, backup).players).toEqual([...mine, { id: 'r-vera', name: 'Вера' }, { id: 'r-gosha', name: 'Гоша' }])
  })

  it('тот же постоянный уже есть по id, хоть и переименован, — остаётся свой, связи не меняются', () => {
    const backup = backupOf([game('g1')])
    const mine = [{ id: 'r-anya', name: 'Анна' }, BORYA]
    const plan = planRestore([], mine, backup)
    expect(plan.players).toEqual(mine)
    expect(plan.added).toEqual(backup.games)
  })

  it('постоянный с тем же именем, но другим id — один человек: связи в добавленных играх — на здешний id', () => {
    const backup = backupOf([game('g1'), game('g2')])
    const mine = [{ id: 'my-anya', name: 'Аня' }]
    const plan = planRestore(['g2'], mine, backup)
    expect(plan.players).toEqual([...mine, BORYA])
    expect(plan.added.map((g) => g.id)).toEqual(['g1'])
    expect(plan.added[0].players.map((p) => p.regularId)).toEqual(['my-anya', 'r-borya'])
    expect(plan.added[0].entries).toEqual(game('g1').entries)
  })

  it('id из копии признан здесь «тем же, что другой» (#453) — второй раз не заводится; тот другой убран — возвращается он', () => {
    const backup = backupOf([], { ...SETTINGS, players: [ANYA] })
    const moved = new Map([['r-anya', 'first']])
    const renamed = [{ id: 'first', name: 'Анна' }]
    expect(planRestore([], renamed, backup, [], [], moved).players).toEqual(renamed)
    expect(planRestore([], [], backup, [], [], moved).players).toEqual([{ id: 'first', name: 'Аня' }])
  })

  it('копия с нулём игр ничего не меняет', () => {
    const backup = backupOf([], settingsWithDefaults())
    expect(planRestore(['g1'], [ANYA], backup)).toEqual({ added: [], existing: 0, players: [ANYA], hands: [], charts: [] })
  })
})

// Раздачи прошлых вечеров покера в копии (Р-54)
describe('файл-копия формата 3: раздачи', () => {
  function record(evening: string, number: number): SavedHand {
    return {
      evening,
      code: 'KQ7MZP',
      startedAt: 1000,
      number,
      hand: { number, pots: [{ amount: 100, winners: ['p0'] }], payouts: { p0: 100 } },
      mine: ['As', 'Kd'],
    }
  }

  it('раздачи — в копии и читаются обратно без потерь', () => {
    const backup = makeBackup([game('g1')], SETTINGS, NOW, [record('E1', 1), record('E1', 2)])
    expect(backup.hands).toHaveLength(2)
    expect(parse(backupText(backup))).toEqual({ ok: true, backup })
  })

  it('копия формата 2 (без раздач) читается как раньше — раздач нет, без ошибки', () => {
    const { hands: _h, ...old } = backupOf([game('g1')])
    const parsed = parse(JSON.stringify({ ...old, format: 2 }))
    expect(parsed).toEqual({ ok: true, backup: backupOf([game('g1')]) })
  })

  it('формат 3 без списка раздач или с битой раздачей — ошибка с номером', () => {
    const { hands: _h, ...noHands } = backupOf([])
    expect(parse(JSON.stringify(noHands))).toEqual({ ok: false, error: 'Копия повреждена: нет списка раздач' })
    const broken = { ...record('E1', 2), hand: { ...record('E1', 2).hand, number: 7 } }
    const text = JSON.stringify(makeBackup([], SETTINGS, NOW, [record('E1', 1), broken as SavedHand]))
    expect(parse(text)).toEqual({ ok: false, error: 'Копия повреждена: раздача № 2 не читается' })
  })

  it('восстановление: раздачи, которых нет по «вечер + номер», добавляются; записанные — не трогаются', () => {
    const backup = makeBackup([], SETTINGS, NOW, [record('E1', 1), record('E1', 2), record('E2', 1)])
    const plan = planRestore([], [], backup, [['E1', 1]])
    expect(plan.hands).toEqual([record('E1', 2), record('E2', 1)])
  })
})

// Заметки об игроках и подписи цветов в копии (Р-56)
describe('файл-копия формата 4: заметки', () => {
  const NOTES = { Аня: { color: 'green' as const, text: 'зовёт всё' }, Боря: { color: null, text: 'блефует на ривере' } }
  const LABELS = { red: 'агро' }

  it('заметки и подписи — в копии и читаются обратно без потерь', () => {
    const backup = makeBackup([game('g1')], SETTINGS, NOW, [], NOTES, LABELS)
    const text = backupText(backup)
    expect(JSON.parse(text).notes).toEqual(NOTES)
    expect(JSON.parse(text).noteLabels).toEqual(LABELS)
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('копия формата 3 (без заметок) читается как раньше — заметок нет, без ошибки', () => {
    const { notes: _n, noteLabels: _l, ...old } = backupOf([game('g1')])
    const parsed = parse(JSON.stringify({ ...old, format: 3 }))
    expect(parsed).toEqual({ ok: true, backup: backupOf([game('g1')]) })
  })

  it('формат 4 без заметок или с битой заметкой — ошибка; данные не меняются', () => {
    const { notes: _n, ...noNotes } = backupOf([])
    expect(parse(JSON.stringify(noNotes))).toEqual({ ok: false, error: 'Копия повреждена: заметки об игроках не читаются' })
    const badColor = { ...backupOf([]), notes: { Аня: { color: 'pink', text: '' } } }
    expect(parse(JSON.stringify(badColor)).ok).toBe(false)
    const { noteLabels: _l, ...noLabels } = backupOf([])
    expect(parse(JSON.stringify(noLabels))).toEqual({
      ok: false,
      error: 'Копия повреждена: подписи цветов заметок не читаются',
    })
  })
})

// Личный «Вид стола» в копии (Р-61)
describe('файл-копия формата 5: вид стола', () => {
  const LOOK = { felt: 'navy' as const, cardBack: 'chip' as const, deck: 'four' as const, face: 'classic' as const }

  it('выбор вида — в копии и читается обратно без потерь', () => {
    const backup = makeBackup([game('g1')], SETTINGS, NOW, [], {}, {}, LOOK)
    const text = backupText(backup)
    expect(JSON.parse(text).look).toEqual(LOOK)
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('копия формата 4 (без вида) читается как раньше — «Как у стола», колода не выбрана', () => {
    const { look: _l, ...old } = makeBackup([game('g1')], SETTINGS, NOW, [], {}, {}, LOOK)
    const parsed = parse(JSON.stringify({ ...old, format: 4 }))
    expect(parsed).toEqual({ ok: true, backup: backupOf([game('g1')]) })
    expect(parsed.ok && parsed.backup.look.deck).toBeNull()
  })

  it('формат 5: вида нет или значение не из готовых — «Как у стола», колода не выбрана, копия читается', () => {
    const { look: _l, ...noLook } = backupOf([])
    const parsed = parse(JSON.stringify(noLook))
    expect(parsed.ok && parsed.backup.look).toEqual({ felt: null, cardBack: null, deck: null, face: null })
    const odd = parse(JSON.stringify({ ...backupOf([]), look: { felt: 'pink', cardBack: 'dark', deck: 'six', face: 'gg' } }))
    expect(odd.ok && odd.backup.look).toEqual({ felt: null, cardBack: 'dark', deck: null, face: null })
  })

  it('лицо карт (#219): в копии и читается обратно; копия без лица — не выбрано; формат прежний', () => {
    const color = makeBackup([], SETTINGS, NOW, [], {}, {}, { ...LOOK, face: 'color' })
    const text = backupText(color)
    expect(JSON.parse(text).look.face).toBe('color')
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(parse(text)).toEqual({ ok: true, backup: color })
    const { face: _f, ...before } = LOOK
    const old = parse(JSON.stringify({ ...backupOf([]), look: before }))
    expect(old.ok && old.backup.look).toEqual({ felt: 'navy', cardBack: 'chip', deck: 'four', face: null })
  })

  it('колода не выбрана — в копии null и читается обратно так же; «две масти» — как записаны (#192)', () => {
    const none = makeBackup([], SETTINGS, NOW)
    expect(JSON.parse(backupText(none)).look.deck).toBeNull()
    expect(parse(backupText(none))).toEqual({ ok: true, backup: none })
    const two = makeBackup([], SETTINGS, NOW, [], {}, {}, { felt: null, cardBack: null, deck: 'two' })
    const parsed = parse(backupText(two))
    expect(parsed.ok && parsed.backup.look.deck).toBe('two')
    expect(parsed.ok && parsed.backup.format).toBe(BACKUP_FORMAT)
  })

  it('своя рубашка (#220): в копии «Своей» нет — «Как у стола»; остальной вид как был, формат прежний', () => {
    const own = makeBackup([], SETTINGS, NOW, [], {}, {}, { ...LOOK, cardBack: 'own' })
    const text = backupText(own)
    expect(JSON.parse(text).look).toEqual({ ...LOOK, cardBack: null })
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(text).not.toContain('"own"')
    expect(parse(text)).toEqual({ ok: true, backup: own })
    // «Своя» в чужой или правленой копии — тоже «Как у стола»
    const odd = parse(JSON.stringify({ ...backupOf([]), look: { ...LOOK, cardBack: 'own' } }))
    expect(odd.ok && odd.backup.look).toEqual({ ...LOOK, cardBack: null })
  })

  it('аватарка (#298): в копии — только выбор из набора; «Своя» — по умолчанию (поля нет); формат прежний', () => {
    const cat = makeBackup([], SETTINGS, NOW, [], {}, {}, { ...LOOK, avatar: 'cat' })
    const text = backupText(cat)
    expect(JSON.parse(text).look).toEqual({ ...LOOK, avatar: 'cat' })
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(parse(text)).toEqual({ ok: true, backup: cat })
    const own = makeBackup([], SETTINGS, NOW, [], {}, {}, { ...LOOK, avatar: 'own' })
    const ownText = backupText(own)
    expect(JSON.parse(ownText).look).toEqual(LOOK)
    expect(ownText).not.toContain('"own"')
    expect(ownText).not.toContain('base64')
    // «Своя» и чужое в правленой копии — по умолчанию
    for (const avatar of ['own', 'dragon', 'data:image/webp;base64,AAAA']) {
      const odd = parse(JSON.stringify({ ...backupOf([]), look: { ...LOOK, avatar } }))
      expect(odd.ok && odd.backup.look).toEqual(LOOK)
    }
  })
})

// Покер-рум телефона в копии (Р-62): своя «Быстрая комната», показ в ББ, быстрые ставки
describe('файл-копия формата 6: покер-рум', () => {
  const ROOM = { ...QUICK_ROOM_DEFAULT, sb: 25, bb: 50, startingStack: 5000, variant: { game: 'omaha' as const, limit: 'pot' as const } }
  const POKER = {
    quickRoom: ROOM,
    bigBlinds: true,
    quickBets: { pot: [50, 100], pre: [20, 35] },
    tableSize: 85,
    dockSize: 'large' as const,
    betStep: 'half' as const,
    theme: 'day' as const,
  }

  it('всё — в копии и читается обратно без потерь', () => {
    const backup = makeBackup([game('g1')], SETTINGS, NOW, [], {}, {}, undefined, POKER)
    const text = backupText(backup)
    expect(JSON.parse(text).poker).toEqual(POKER)
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('«Быстрая комната» со страддлом (#222) — в копии и обратно, формат копии прежний', () => {
    const straddle = { ...POKER, quickRoom: { ...ROOM, format: { format: 'cash' as const, ante: 0, straddle: true } } }
    const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, straddle)
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(parse(text)).toEqual({ ok: true, backup })
    expect(backup.poker.quickRoom?.format).toEqual({ format: 'cash', ante: 0, straddle: true })
  })

  it('«Быстрая комната» со страддлом по желанию (#377) — формат 18, в копии и обратно', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(18)
    const format = { format: 'cash' as const, ante: 0, straddle: 'optional' as const }
    const optional = { ...POKER, quickRoom: { ...ROOM, format } }
    const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, optional)
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).poker.quickRoom.format).toEqual(format)
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('«Быстрая комната» с рестраддлом (#378) — в копии и обратно, формат копии прежний (18)', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(18)
    const format = { format: 'cash' as const, ante: 0, straddle: 'optional' as const, restraddle: true as const }
    const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, { ...POKER, quickRoom: { ...ROOM, format } })
    const text = backupText(backup)
    expect(JSON.parse(text).poker.quickRoom.format).toEqual(format)
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('копия формата 17 с обязательным страддлом (#222) читается так же — страддл обязательный', () => {
    const forced = { ...POKER, quickRoom: { ...ROOM, format: { format: 'cash' as const, ante: 0, straddle: true } } }
    const parsed = parse(JSON.stringify({ ...makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, forced), format: 17 }))
    expect(parsed.ok && parsed.backup.poker.quickRoom?.format).toEqual({ format: 'cash', ante: 0, straddle: true })
  })

  it('«Быстрая комната» холдема с фикс-лимитом (#334) — формат 13 и новее, в копии и обратно', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(13)
    const fixed = { ...POKER, quickRoom: { ...ROOM, variant: { game: 'holdem' as const, limit: 'fixed' as const } } }
    const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, fixed)
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).poker.quickRoom.variant).toEqual({ game: 'holdem', limit: 'fixed' })
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('«Быстрая комната» с «Программой вечера» (#423) — в копии и обратно; без неё и с битой — программы нет, комната цела', () => {
    const program = { games: [{ game: 'holdem' as const }, { game: 'own-set-razz' as const }], change: 'hands' as const, every: 8, order: 'random' as const }
    const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, { ...POKER, quickRoom: { ...ROOM, program } })
    const text = backupText(backup)
    expect(JSON.parse(text).poker.quickRoom.program).toEqual(program)
    expect(parse(text)).toEqual({ ok: true, backup })
    const plain = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, POKER)
    // Формат копии прежний: старое приложение незнакомое поле комнаты не читает
    expect(backup.format).toBe(plain.format)
    expect(parse(backupText(plain))).toEqual({ ok: true, backup: plain })
    const raw = JSON.parse(text)
    raw.poker.quickRoom.program.change = 'day'
    const broken = parse(JSON.stringify(raw))
    expect(broken.ok && broken.backup.poker.quickRoom).toEqual(ROOM)
  })

  it('копия формата 5 (без покер-рума) читается — ничего не задано', () => {
    const { poker: _p, ...old } = makeBackup([game('g1')], SETTINGS, NOW, [], {}, {}, undefined, POKER)
    const parsed = parse(JSON.stringify({ ...old, format: 5 }))
    expect(parsed).toEqual({ ok: true, backup: backupOf([game('g1')]) })
    expect(parsed.ok && parsed.backup.poker).toEqual(POKER_PREFS_NONE)
  })

  it('негодное значение — не задано, копия читается', () => {
    const odd = {
      quickRoom: { ...ROOM, startingStack: 10 },
      bigBlinds: 'да',
      quickBets: { pot: [0], pre: [] },
      tableSize: 120,
      dockSize: 'huge',
      betStep: 3,
      theme: 'sunset',
    }
    const parsed = parse(JSON.stringify({ ...backupOf([]), poker: odd }))
    expect(parsed.ok && parsed.backup.poker).toEqual(POKER_PREFS_NONE)
  })

  it('восстановление: из копии — то, что здесь не задано; своё остаётся', () => {
    const local = { ...POKER_PREFS_NONE, bigBlinds: false, dockSize: 'small' as const }
    expect(mergePokerPrefs(local, POKER)).toEqual({
      quickRoom: ROOM,
      bigBlinds: false,
      quickBets: POKER.quickBets,
      tableSize: 85,
      dockSize: 'small',
      betStep: 'half',
      theme: 'day',
    })
    // Шаг колеса (Р-69): выбранный здесь «1 ББ» копия не перезаписывает
    expect(mergePokerPrefs({ ...POKER_PREFS_NONE, betStep: 'bb' }, POKER).betStep).toBe('bb')
    // Гамма (Р-70): выбранная здесь — даже «Ночь», как по умолчанию, — побеждает копию
    expect(mergePokerPrefs({ ...POKER_PREFS_NONE, theme: 'night' }, POKER).theme).toBe('night')
    expect(mergePokerPrefs({ ...POKER_PREFS_NONE, theme: 'club' }, POKER).theme).toBe('club')
    expect(mergePokerPrefs(POKER_PREFS_NONE, POKER_PREFS_NONE)).toEqual(POKER_PREFS_NONE)
  })

  // Р-63: размер стола и панели — в том же формате 6; копия 6 без них (до Р-63) читается — не заданы
  it('копия формата 6 без размера стола и панели — они не заданы, остальное на месте', () => {
    const { tableSize: _t, dockSize: _d, betStep: _s, theme: _g, ...before } = POKER
    const parsed = parse(JSON.stringify({ ...backupOf([]), poker: before }))
    expect(parsed.ok && parsed.backup.poker).toEqual({ ...before, tableSize: null, dockSize: null, betStep: null, theme: null })
  })

  // Р-69: шаг колеса и «−»/«+» — в том же формате 6; копия без него читается — не задан (1 ББ)
  it('копия формата 6 без шага колеса — он не задан, остальное на месте', () => {
    const { betStep: _s, theme: _g, ...before } = POKER
    const parsed = parse(JSON.stringify({ ...backupOf([]), poker: before }))
    expect(parsed.ok && parsed.backup.poker).toEqual({ ...before, betStep: null, theme: null })
  })

  // Р-70: гамма приложения — в том же формате 6; копия без неё (до Р-70) читается — не выбрана («Ночь»)
  it('копия формата 6 без гаммы — она не выбрана, остальное на месте', () => {
    const { theme: _g, ...before } = POKER
    const parsed = parse(JSON.stringify({ ...backupOf([]), poker: before }))
    expect(parsed.ok && parsed.backup.poker).toEqual({ ...before, theme: null })
    expect(parsed.ok && parsed.backup.format).toBe(BACKUP_FORMAT)
  })

  it('гамма — в копии и обратно, формат прежний', () => {
    for (const theme of ['night', 'club', 'day'] as const) {
      const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, { ...POKER_PREFS_NONE, theme })
      const text = backupText(backup)
      expect(JSON.parse(text).poker.theme).toBe(theme)
      expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
      expect(parse(text)).toEqual({ ok: true, backup })
    }
  })
})

// Свои чарты тренажёра в копии (Р-77)
describe('файл-копия формата 7: свои чарты', () => {
  const chart = (id: string, name = 'Мой BTN'): OwnChart => ({
    id,
    name,
    base: 'BTN|',
    actions: ['fold', 'raise 2.5bb'],
    cells: { AA: [0, 1], '72o': [1, 0], AKs: [0.25, 0.75] },
    updatedAt: NOW,
  })

  it('чарты — в копии и читаются обратно без потерь', () => {
    const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, undefined, [chart('c1'), chart('c2', 'С нуля')])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).charts).toHaveLength(2)
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('копия формата 6 и старше (без чартов) читается как раньше — чартов нет', () => {
    const { charts: _c, ...old } = makeBackup([game('g1')], SETTINGS, NOW)
    const parsed = parse(JSON.stringify({ ...old, format: 6 }))
    expect(parsed).toEqual({ ok: true, backup: backupOf([game('g1')]) })
    expect(parsed.ok && parsed.backup.charts).toEqual([])
  })

  it('битый чарт или нет списка — копия не читается, с номером чарта', () => {
    const bad = { ...chart('c2'), cells: { AA: [0.5, 0.25] } }
    expect(parse(JSON.stringify({ ...backupOf([]), charts: [chart('c1'), bad] }))).toEqual({
      ok: false,
      error: 'Копия повреждена: чарт № 2 не читается',
    })
    const { charts: _c, ...noCharts } = backupOf([])
    expect(parse(JSON.stringify(noCharts))).toEqual({ ok: false, error: 'Копия повреждена: нет списка чартов' })
  })

  it('восстановление добавляет чарты, которых нет по id; свои, даже изменённые в копии, не трогает', () => {
    const backup = makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, undefined, [chart('c1', 'Из копии'), chart('c2'), chart('c2')])
    const plan = planRestore([], [], backup, [], ['c1'])
    expect(plan.charts.map((c) => c.id)).toEqual(['c2'])
    expect(planRestore([], [], backupOf([])).charts).toEqual([])
  })
})

// Свои игры покера в копии (Р-85)
describe('файл-копия формата 8: свои игры', () => {
  const ownGame = (id: string, name = 'Омаха-6'): OwnGame => ({
    id: `own-${id}`,
    name,
    hole: 6,
    fromHand: 2,
    deck: 52,
    order: 'standard',
    board: [3, 1, 1],
    limit: 'pot',
  })
  const withGames = (games: OwnGame[]) => makeBackup([], SETTINGS, NOW, [], {}, {}, undefined, undefined, [], games)

  it('формат 12 (#333) и новее; свои игры, и с открытыми картами, и хай/лоу с квалификатором, и с картой стола с руками, и с фикс-лимитом, — в копии и читаются обратно без потерь', () => {
    const backup = withGames([
      ownGame('a'),
      ownGame('b', 'Шорт-5'),
      { ...ownGame('c', 'С открытой'), hole: 3, up: 1, fromHand: 'any' },
      { ...ownGame('d', 'Омаха хай/лоу'), hole: 4, hiLo: true },
      { ...ownGame('e', 'Куршевель'), hole: 5, hiLo: true, lowMax: 9, preBoard: 1, board: [2, 1, 1] },
      { ...ownGame('f', 'Без квалиф.'), hole: 4, hiLo: true, lowMax: null },
      { ...ownGame('g', 'Холдем фикс'), hole: 2, fromHand: 'any', limit: 'fixed' },
    ])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames).toHaveLength(7)
    expect(JSON.parse(text).ownGames[6].limit).toBe('fixed')
    expect(JSON.parse(text).ownGames[2].up).toBe(1)
    expect(JSON.parse(text).ownGames[3].hiLo).toBe(true)
    expect(JSON.parse(text).ownGames[4]).toMatchObject({ lowMax: 9, preBoard: 1 })
    expect(JSON.parse(text).ownGames[5].lowMax).toBeNull()
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('формат 14 (#335): своя игра с кругом стола без карт — в копии и обратно', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(14)
    const backup = withGames([{ ...ownGame('p', 'Холдем с паузой'), hole: 2, fromHand: 'any', board: [3, 0, 2] }])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames[0].board).toEqual([3, 0, 2])
    expect(parse(text)).toEqual({ ok: true, backup })
  })

  it('формат 15 (#336, Р-125): своя игра с бордами — в копии и обратно; копия 14 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(15)
    const backup = withGames([
      { ...ownGame('w', 'Двойной борд'), hole: 2, fromHand: 'any', boards: 2 },
      { ...ownGame('v', 'Пять бордов'), hole: 4, boards: 5 },
    ])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames.map((g: OwnGame) => g.boards)).toEqual([2, 5])
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 14 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 16 (#340, Р-127): своя игра с открытием после круга — в копии и обратно; копия 15 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(16)
    const backup = withGames([{ ...ownGame('r', 'Холдем с открытием'), hole: 2, fromHand: 'any', reveal: { after: 1, count: 1 } }])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames[0].reveal).toEqual({ after: 1, count: 1 })
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 15 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 17 (#341, Р-127): своя игра с «открыть по желанию» — в копии и обратно; копия 16 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(17)
    const game: OwnGame = { ...ownGame('f', 'Холдем с открытием'), hole: 2, fromHand: 'any', reveal: { after: 1, count: 1 }, flipAny: true }
    const backup = withGames([game])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames[0].flipAny).toBe(true)
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 16 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 19 (#388): своя игра со сбросом — в копии и обратно; копия 18 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(19)
    const backup = withGames([{ ...ownGame('d', 'Pineapple'), hole: 3, fromHand: 'any', discard: { after: 1, count: 1 } }])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames[0].discard).toEqual({ after: 1, count: 1 })
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 18 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 20 (#390, Р-139): своя игра с лоуболлом — в копии и обратно; копия 19 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(20)
    const backup = withGames([
      { ...ownGame('l', 'Холдем 2-7'), hole: 2, fromHand: 'any', lowball: '2-7' },
      { ...ownGame('m', 'Омаха A-5'), hole: 4, lowball: 'A-5' },
    ])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames.map((g: OwnGame) => g.lowball)).toEqual(['2-7', 'A-5'])
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 19 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 21 (#391, Р-128): четыре круга стола и игра без общих карт — в копии и обратно; копия 20 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(21)
    const backup = withGames([
      { ...ownGame('5', 'Пять торгов'), hole: 2, fromHand: 'any', board: [3, 1, 0, 1] },
      { ...ownGame('0', 'Без стола'), hole: 5, fromHand: 'any', board: [0, 0, 0, 0] },
    ])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames.map((g: OwnGame) => g.board)).toEqual([[3, 1, 0, 1], [0, 0, 0, 0]])
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 20 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 22 (#392, Р-143): своя игра с обменом — в копии и обратно; копия 21 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(22)
    const backup = withGames([{ ...ownGame('w', 'Дро'), hole: 5, fromHand: 'any', board: [0, 0, 0], draw: 3 }])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames[0].draw).toBe(3)
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 21 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 23 (#394, Р-146): своя игра бадуги — в копии и обратно; копия 22 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(23)
    const backup = withGames([{ ...ownGame('b', 'Бадуги'), hole: 4, fromHand: 'any', board: [0, 0, 0], draw: 3, lowball: 'badugi' }])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames[0].lowball).toBe('badugi')
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 22 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 24 (#395, Р-148): стад на семь и на пять карт — в копии и обратно; копия 23 читается так же', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(24)
    const backup = withGames([
      { ...ownGame('7', 'Стад семь'), hole: 7, up: 4, fromHand: 'any', board: [0, 0, 0, 0], stud: 7 },
      { ...ownGame('5', 'Стад пять'), hole: 5, up: 4, fromHand: 'any', board: [0, 0, 0], stud: 5 },
    ])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(JSON.parse(text).ownGames.map((g: OwnGame) => g.stud)).toEqual([7, 5])
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([ownGame('a')]), format: 23 }))
    expect(old.ok && old.backup.ownGames).toEqual([ownGame('a')])
  })

  it('формат 25 (#397, Р-151): стад с bring-in — в копии и обратно; копия 24 читается так же — «от кнопки»', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(25)
    const button: OwnGame = { ...ownGame('7', 'Стад семь'), hole: 7, up: 4, fromHand: 'any', board: [0, 0, 0, 0], limit: 'fixed', stud: 7 }
    const backup = withGames([{ ...button, bringIn: true }])
    const text = backupText(backup)
    expect(JSON.parse(text).format).toBe(BACKUP_FORMAT)
    expect(parse(text)).toEqual({ ok: true, backup })
    const old = parse(JSON.stringify({ ...withGames([button]), format: 24 }))
    expect(old.ok && old.backup.ownGames).toEqual([button])
  })

  it('готовые игры со сбросом (#389) — в копии и обратно, и узнаются как готовые', () => {
    const presets = OWN_PRESETS.filter((p) => p.form.discard)
    const backup = withGames(presets.map((p, i) => ownGameOf(p.form, `own-p${i}`)))
    const parsed = parse(backupText(backup))
    expect(parsed).toEqual({ ok: true, backup })
    expect(parsed.ok && parsed.backup.ownGames.map((g) => ownPresetOf(g)?.form.name)).toEqual(['Pineapple', 'Crazy Pineapple', 'Irish'])
  })

  it('готовые игры с лоуболлом (#398) — в копии и обратно, и узнаются как готовые', () => {
    const presets = OWN_PRESETS.filter((p) => p.form.lowball && !p.form.draw && !p.form.stud)
    const backup = withGames(presets.map((p, i) => ownGameOf(p.form, `own-p${i}`)))
    const parsed = parse(backupText(backup))
    expect(parsed).toEqual({ ok: true, backup })
    expect(parsed.ok && parsed.backup.ownGames.map((g) => ownPresetOf(g)?.form.name)).toEqual(['Холдем 2-7', 'Омаха лоу'])
  })

  it('готовая «Пять карт» и игра с пятью торгами (#399) — в копии и обратно, со своим видом', () => {
    const five = OWN_PRESETS.filter((p) => ownKindOf(p.form) === 'noBoard').map((p, i) => ownGameOf(p.form, `own-p${i}`))
    const backup = withGames([...five, { ...ownGame('a'), board: [3, 1, 1, 0] }])
    const parsed = parse(backupText(backup))
    expect(parsed).toEqual({ ok: true, backup })
    const games = parsed.ok ? parsed.backup.ownGames : []
    expect(games.map((g) => ownPresetOf(g)?.form.name)).toEqual(['Пять карт', undefined])
    expect(games.map(ownKindOf)).toEqual(['noBoard', 'board'])
  })

  it('готовые дро (#393), с бадуги и A-5 (#401), — в копии и обратно, со своим видом', () => {
    expect(BACKUP_FORMAT).toBeGreaterThanOrEqual(22)
    const backup = withGames(OWN_PRESETS.filter((p) => p.form.draw).map((p, i) => ownGameOf(p.form, `own-p${i}`)))
    const parsed = parse(backupText(backup))
    expect(parsed).toEqual({ ok: true, backup })
    const games = parsed.ok ? parsed.backup.ownGames : []
    expect(games.map((g) => ownPresetOf(g)?.form.name)).toEqual(['5-Card Draw', '2-7 Triple Draw', 'Badugi', 'A-5 Triple Draw'])
    expect(games.map(ownKindOf)).toEqual(['draw', 'draw', 'draw', 'draw'])
  })

  it('готовые стады (#396) — в копии и обратно, со своим видом', () => {
    const backup = withGames(OWN_PRESETS.filter((p) => p.form.stud).map((p, i) => ownGameOf(p.form, `own-p${i}`)))
    const parsed = parse(backupText(backup))
    expect(parsed).toEqual({ ok: true, backup })
    const games = parsed.ok ? parsed.backup.ownGames : []
    expect(games.map((g) => ownPresetOf(g)?.form.name)).toEqual(['7-Card Stud', '5-Card Stud', 'Razz', 'Stud хай/лоу'])
    expect(games.map(ownKindOf)).toEqual(['stud', 'stud', 'stud', 'stud'])
  })

  it('32 своих игры (#428) — в копии и обратно все; слияние 32 + 32 ничего не выбрасывает', () => {
    const many = (prefix: string, length = 32) => Array.from({ length }, (_, i) => ownGame(`${prefix}${i}`, `${prefix}-${i}`))
    const backup = withGames(many('a'))
    const parsed = parse(backupText(backup))
    expect(parsed).toEqual({ ok: true, backup })
    expect(parsed.ok && parsed.backup.ownGames).toHaveLength(32)
    // Неполные списки: 15 + 16 — ещё одну добавить можно, 16 + 16 — уже нет
    expect(canAddOwnGame(mergeOwnGames(many('b', 15), many('a', 16)))).toBe(true)
    expect(canAddOwnGame(mergeOwnGames(many('b', 16), many('a', 16)))).toBe(false)
    const merged = mergeOwnGames(many('b'), many('a'))
    expect(merged).toEqual([...many('b'), ...many('a')])
    expect(canAddOwnGame(merged)).toBe(false)
    // И новая копия с 64 играми — тоже целиком
    expect(parse(backupText(withGames(merged)))).toEqual({ ok: true, backup: withGames(merged) })
  })

  it('копии форматов 8–13 со своими играми читаются как раньше', () => {
    const backup = withGames([ownGame('a')])
    for (const format of [8, 9, 10, 11, 12, 13]) {
      const parsed = parse(JSON.stringify({ ...backup, format }))
      expect(parsed.ok && parsed.backup.ownGames).toEqual([ownGame('a')])
    }
  })

  it('копии прежних форматов (без своих игр) читаются как раньше — своих игр нет', () => {
    const { ownGames: _g, ...old } = makeBackup([game('g1')], SETTINGS, NOW)
    for (const format of [6, 7]) {
      const parsed = parse(JSON.stringify({ ...old, format }))
      expect(parsed).toEqual({ ok: true, backup: backupOf([game('g1')]) })
      expect(parsed.ok && parsed.backup.ownGames).toEqual([])
    }
  })

  it('битая своя игра — мимо, копия читается; нет списка — копия не читается', () => {
    const text = JSON.stringify({ ...withGames([]), ownGames: [ownGame('a'), { ...ownGame('b'), hole: 9 }, 'битое'] })
    const parsed = parse(text)
    expect(parsed.ok && parsed.backup.ownGames).toEqual([ownGame('a')])
    const { ownGames: _g, ...none } = withGames([])
    expect(parse(JSON.stringify(none))).toEqual({ ok: false, error: 'Копия повреждена: нет списка своих игр' })
  })

  it('восстановление добавляет игры, которых здесь нет по id; свои, даже изменённые в копии, не трогает', () => {
    const local = [ownGame('a', 'Моя')]
    expect(mergeOwnGames(local, [ownGame('a', 'Из копии'), ownGame('b')])).toEqual([ownGame('a', 'Моя'), ownGame('b')])
    expect(mergeOwnGames(local, [])).toEqual(local)
    expect(mergeOwnGames([], [ownGame('b')])).toEqual([ownGame('b')])
  })
})

describe('когда была последняя копия', () => {
  const LAST = { at: '2026-10-10T09:00:00.000Z', date: '2026-10-10' }

  it('копии не было', () => {
    expect(lastBackupText(null, [game('g1')], '2026-10-22')).toBe('Копию на этом устройстве ещё не делали')
  })

  it('только что: сегодня, игр после неё — 0', () => {
    expect(lastBackupText(LAST, [game('g1')], '2026-10-10')).toBe('Последняя копия — сегодня · игр после неё: 0')
  })

  it('считает игры, заведённые или изменённые после копии, без демо', () => {
    const games = [
      game('old'),
      game('new', { updatedAt: '2026-10-11T20:00:00.000Z' }),
      game('closed', { updatedAt: '2026-10-12T23:00:00.000Z' }),
      game('demo', { demo: true, updatedAt: '2026-10-12T23:00:00.000Z' }),
    ]
    expect(gamesSinceBackup(games, LAST)).toBe(2)
    expect(lastBackupText(LAST, games, '2026-10-22')).toBe('Последняя копия — 12 дней назад · игр после неё: 2')
  })

  it('дни — по календарю, со склонением', () => {
    const at = (today: string) => lastBackupText(LAST, [], today)
    expect(at('2026-10-11')).toBe('Последняя копия — вчера · игр после неё: 0')
    expect(at('2026-10-12')).toBe('Последняя копия — 2 дня назад · игр после неё: 0')
    expect(at('2026-10-15')).toBe('Последняя копия — 5 дней назад · игр после неё: 0')
    expect(at('2026-10-31')).toBe('Последняя копия — 21 день назад · игр после неё: 0')
    expect(at('2026-11-21')).toBe('Последняя копия — 42 дня назад · игр после неё: 0')
  })

  it('часы телефона ушли назад — «сегодня», а не минус дни', () => {
    expect(lastBackupText(LAST, [], '2026-10-09')).toBe('Последняя копия — сегодня · игр после неё: 0')
  })
})
