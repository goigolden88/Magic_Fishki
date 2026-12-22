import { describe, expect, it } from 'vitest'
import type { OwnGame } from '../poker/ownGame'
import { createTable, DEFAULT_SETTINGS } from '../poker/table'
import { bombSettingsError } from './bombPot'
import { OWN_PRESETS, ownGameOf } from './ownGameForm'
import { lookOf } from './pokerLook'
import { turnChoiceOf, turnSecondsOf } from './pokerTimer'
import {
  choiceLimit,
  DEFAULT_GAME,
  gameNote,
  gameSettings,
  limitChoices,
  MUCK_CHOICES,
  pickLimit,
  parseQuickRoom,
  QUICK_ROOM_DEFAULT,
  quickRoomChoice,
  quickRoomError,
  quickRoomHost,
  quickRoomLine,
  quickRoomSettings,
  ownLeftOutNote,
  ownSeatsNote,
  ROOM_DEFAULTS,
  roomGameChoice,
  roomMaxSeats,
  roomOwnGames,
  roomSettings,
  type QuickRoom,
} from './quickRoom'
import { formSettings, tournamentForm, tournamentFormOf } from './tournamentForm'

describe('quickRoomSettings', () => {
  it('начальные значения формы и стек — закуп по умолчанию', () => {
    expect(quickRoomSettings(1000)).toEqual({
      sb: 5,
      bb: 10,
      startingStack: 1000,
      cards: 'phones',
      game: 'holdem',
      turnSeconds: null,
      autoStart: 'off',
      felt: 'green',
      cardBack: 'classic',
      format: 'cash',
      ante: 0,
      publicHud: false,
    })
  })

  it('совпадает с тем, что форма шлёт с начальными значениями', () => {
    // Форма: поля — строками и кнопками, разбор — теми же функциями, что у неё
    const timer = turnChoiceOf(DEFAULT_SETTINGS.turnSeconds)
    const turn = turnSecondsOf(timer.choice, timer.text)
    const format = formSettings(tournamentForm(0))
    if (!turn.ok || !format.ok) throw new Error('начальные значения формы не разбираются')
    const form = roomSettings({
      sb: DEFAULT_SETTINGS.sb,
      bb: DEFAULT_SETTINGS.bb,
      startingStack: 2500,
      cards: 'phones',
      variant: DEFAULT_GAME,
      turnSeconds: turn.seconds,
      autoStart: DEFAULT_SETTINGS.autoStart ?? 'off',
      look: lookOf(DEFAULT_SETTINGS),
      format: format.settings,
      publicHud: false,
    })
    expect(quickRoomSettings(2500)).toEqual(form)
  })

  it('холдем без лимита — без поля лимита; у холдема лимит уходит только фикс-лимитом (#334)', () => {
    expect(quickRoomSettings(1000)).not.toHaveProperty('limit')
    expect(gameSettings({ game: 'omaha', limit: 'pot' })).toEqual({ game: 'omaha', limit: 'pot' })
    expect(gameSettings({ game: 'omaha', limit: 'fixed' })).toEqual({ game: 'omaha', limit: 'fixed' })
    expect(gameSettings({ game: 'holdem', limit: 'fixed' })).toEqual({ game: 'holdem', limit: 'fixed' })
    expect(gameSettings({ game: 'holdem', limit: 'pot' })).toEqual({ game: 'holdem' })
    expect(gameSettings({ game: 'holdem', limit: 'nolimit' })).toEqual({ game: 'holdem' })
    expect(gameSettings({ game: 'shortdeck', limit: 'fixed' })).toEqual({ game: 'shortdeck' })
  })

  it('«Микс» (#166) — только с картами на телефонах, с долей «против»; выключен — полей нет', () => {
    const base = { ...ROOM_DEFAULTS, startingStack: 1000 }
    expect(roomSettings({ ...base, mix: 'half' })).toMatchObject({ mix: true, mixAgainst: 'half' })
    expect(roomSettings({ ...base, mix: 'third' })).toMatchObject({ mix: true, mixAgainst: 'third' })
    expect(roomSettings({ ...base, cards: 'live', mix: 'half' })).not.toHaveProperty('mix')
    expect(roomSettings({ ...base, mix: null })).not.toHaveProperty('mix')
    expect(quickRoomSettings(1000)).not.toHaveProperty('mix')
  })

  it('не меняет значения по умолчанию', () => {
    quickRoomSettings(700)
    expect(ROOM_DEFAULTS).not.toHaveProperty('startingStack')
  })
})

describe('quickRoomLine', () => {
  it('подпись под кнопкой', () => {
    expect(quickRoomLine(quickRoomSettings(1000))).toBe('Холдем · кэш · карты на телефонах · блайнды 5/10 · стек 1 000')
  })

  it('холдем с фикс-лимитом (#334) — «Холдем фикс-лимит»; с пот-лимитом выбора — просто «Холдем»', () => {
    const room = (limit: 'fixed' | 'pot'): QuickRoom => ({ ...QUICK_ROOM_DEFAULT, variant: { game: 'holdem', limit } })
    expect(quickRoomLine(quickRoomSettings(1000, room('fixed')))).toMatch(/^Холдем фикс-лимит · кэш · карты на телефонах · блайнды 5\/10 · /)
    expect(quickRoomLine(quickRoomSettings(1000, room('pot')))).toBe(quickRoomLine(quickRoomSettings(1000)))
    expect(quickRoomLine({ game: 'omaha', limit: 'fixed' })).toMatch(/^Омаха фикс-лимит · /)
  })

  it('стек — из закупа по умолчанию', () => {
    expect(quickRoomLine(quickRoomSettings(12000))).toBe('Холдем · кэш · карты на телефонах · блайнды 5/10 · стек 12 000')
  })
})

// Выбор лимита в форме (#334): холдем — «Без лимита · Фикс-лимит», омаха — «Пот-лимит · Без лимита · Фикс-лимит»
describe('лимит в форме комнаты', () => {
  it('ряды лимита: у холдема два, у омахи три, у шорт-дека и своей игры — нет', () => {
    expect(limitChoices('holdem')).toEqual([['nolimit', 'Без лимита'], ['fixed', 'Фикс-лимит']])
    expect(limitChoices('omaha').map(([l]) => l)).toEqual(['pot', 'nolimit', 'fixed'])
    expect(limitChoices('shortdeck')).toEqual([])
    expect(limitChoices('own-x')).toEqual([])
  })

  it('холдем с пот-лимитом выбора (по умолчанию) — выбрано «Без лимита»', () => {
    expect(choiceLimit(DEFAULT_GAME)).toBe('nolimit')
    expect(choiceLimit({ game: 'holdem', limit: 'fixed' })).toBe('fixed')
    expect(choiceLimit({ game: 'omaha', limit: 'pot' })).toBe('pot')
    expect(choiceLimit({ game: 'shortdeck', limit: 'fixed' })).toBe('nolimit')
  })

  it('«Без лимита» у холдема возвращает лимит по умолчанию: омаха после холдема — снова пот-лимит', () => {
    const fixed = pickLimit(DEFAULT_GAME, 'fixed')
    expect(fixed).toEqual({ game: 'holdem', limit: 'fixed' })
    const back = pickLimit(fixed, 'nolimit')
    expect(back).toEqual({ game: 'holdem', limit: DEFAULT_GAME.limit })
    expect(choiceLimit({ ...back, game: 'omaha' })).toBe('pot')
    expect(pickLimit({ game: 'omaha', limit: 'pot' }, 'nolimit')).toEqual({ game: 'omaha', limit: 'nolimit' })
  })

  it('подпись под игрой называет лимит', () => {
    expect(gameNote({ game: 'holdem', limit: 'fixed' }, true)).toBe('Две карты на руках, фикс-лимит: ставка — BB на первых кругах, 2 BB на последних.')
    expect(gameNote(DEFAULT_GAME, true)).toBe('Две карты на руках, ставки без лимита.')
    expect(gameNote({ game: 'omaha', limit: 'fixed' }, false)).toBe(
      'Четыре карты на руках, рука — ровно две свои и три со стола (карты живые). Фикс-лимит: ставка — BB на первых кругах, 2 BB на последних.',
    )
    expect(gameNote({ game: 'omaha', limit: 'pot' }, true)).toMatch(/Рейз — не больше банка\.$/)
  })
})

describe('своя «Быстрая комната» (Р-62)', () => {
  const ROOM: QuickRoom = {
    ...QUICK_ROOM_DEFAULT,
    sb: 25,
    bb: 50,
    startingStack: 5000,
    variant: { game: 'omaha', limit: 'pot' },
    turnSeconds: 30,
    autoStart: 'fast',
    look: { felt: 'blue', cardBack: 'geo' },
    publicHud: true,
    mix: 'third',
    maxRuns: 2,
  }

  it('создаёт комнату так, как задано; стек null — закуп по умолчанию', () => {
    expect(quickRoomSettings(1000, ROOM)).toEqual({
      sb: 25,
      bb: 50,
      startingStack: 5000,
      cards: 'phones',
      game: 'omaha',
      limit: 'pot',
      turnSeconds: 30,
      autoStart: 'fast',
      felt: 'blue',
      cardBack: 'geo',
      format: 'cash',
      ante: 0,
      publicHud: true,
      mix: true,
      mixAgainst: 'third',
      maxRuns: 2,
    })
    expect(quickRoomSettings(1500, { ...ROOM, startingStack: null }).startingStack).toBe(1500)
    expect(quickRoomSettings(1000, null)).toEqual(quickRoomSettings(1000))
    expect(quickRoomChoice(null, 800)).toEqual({ ...QUICK_ROOM_DEFAULT, startingStack: 800 })
  })

  it('подпись под кнопкой показывает своё', () => {
    expect(quickRoomLine(quickRoomSettings(1000, ROOM))).toBe(
      'Омаха пот-лимит · кэш · карты на телефонах · блайнды 25/50 · стек 5 000 · ход 30 с'.replace(/ 000/, ' 000'),
    )
  })

  it('запас времени (#223): в настройки и подпись — только со временем на ход; из памяти без поля — выкл', () => {
    const banked: QuickRoom = { ...ROOM, turnSeconds: 20, timeBank: 30 }
    expect(quickRoomSettings(1000, banked)).toMatchObject({ turnSeconds: 20, timeBank: 30 })
    expect(quickRoomLine(quickRoomSettings(1000, banked))).toBe(
      'Омаха пот-лимит · кэш · карты на телефонах · блайнды 25/50 · стек 5 000 · ход 20 с · запас 30 с'.replace(/ 000/, ' 000'),
    )
    expect(quickRoomSettings(1000, ROOM)).not.toHaveProperty('timeBank')
    expect(quickRoomSettings(1000, { ...banked, turnSeconds: null })).not.toHaveProperty('timeBank')
    expect(parseQuickRoom(JSON.parse(JSON.stringify(banked)))).toEqual(banked)
    // Выбор, сохранённый до запаса (поля нет), — выкл; без времени на ход запаса нет
    const { timeBank: _b, ...old } = banked
    expect(parseQuickRoom(old)).toEqual({ ...banked, timeBank: null })
    expect(parseQuickRoom({ ...banked, turnSeconds: null })).toEqual({ ...banked, turnSeconds: null, timeBank: null })
    expect(parseQuickRoom({ ...banked, timeBank: 20 })).toBeNull()
  })

  it('ход раздачи по касанию банка (#258): выкл — в настройки и обратно из копии; вкл и без поля — поля нет', () => {
    const off: QuickRoom = { ...ROOM, liveHand: false }
    expect(quickRoomSettings(1000, off)).toMatchObject({ liveHand: false })
    expect(quickRoomSettings(1000, ROOM)).not.toHaveProperty('liveHand')
    expect(quickRoomSettings(1000, { ...ROOM, liveHand: true })).not.toHaveProperty('liveHand')
    expect(parseQuickRoom(JSON.parse(JSON.stringify(off)))).toEqual(off)
    expect(parseQuickRoom({ ...ROOM, liveHand: true })).toEqual(ROOM)
    expect(parseQuickRoom({ ...ROOM, liveHand: 'нет' })).toBeNull()
  })

  it('вскрытие (#279): «Мак сам» — в настройки и обратно из копии; при живых картах и без поля — поля нет', () => {
    const muck: QuickRoom = { ...ROOM, cards: 'phones', muck: 'auto' }
    expect(quickRoomSettings(1000, muck)).toMatchObject({ muck: 'auto' })
    expect(quickRoomSettings(1000, { ...muck, cards: 'live' })).not.toHaveProperty('muck')
    expect(quickRoomSettings(1000, { ...ROOM, cards: 'phones' })).not.toHaveProperty('muck')
    expect(parseQuickRoom(JSON.parse(JSON.stringify(muck)))).toEqual(muck)
    expect(parseQuickRoom({ ...ROOM, cards: 'phones' })).not.toHaveProperty('muck')
    expect(parseQuickRoom({ ...muck, muck: 'другой' })).toBeNull()
  })

  it('вскрытие (#286): «Мак по выбору» — в настройки и обратно из копии', () => {
    const manual: QuickRoom = { ...ROOM, cards: 'phones', muck: 'manual' }
    expect(quickRoomSettings(1000, manual)).toMatchObject({ muck: 'manual' })
    expect(quickRoomSettings(1000, { ...manual, cards: 'live' })).not.toHaveProperty('muck')
    expect(parseQuickRoom(JSON.parse(JSON.stringify(manual)))).toEqual(manual)
    expect(MUCK_CHOICES.map(([, label]) => label)).toEqual(['Все открывают', 'Мак сам', 'Мак по выбору'])
  })

  it('сохранить нельзя: блайнды не годятся, стек меньше большого блайнда', () => {
    expect(quickRoomError({ sb: 5, bb: 10, startingStack: 1000 })).toBeNull()
    expect(quickRoomError({ sb: 10, bb: 10, startingStack: 10 })).toBeNull()
    expect(quickRoomError({ sb: 20, bb: 10, startingStack: 1000 })).toMatch(/Блайнды/)
    expect(quickRoomError({ sb: 0, bb: 10, startingStack: 1000 })).toMatch(/Блайнды/)
    expect(quickRoomError({ sb: 5, bb: 10, startingStack: 9 })).toBe('Стек — не меньше большого блайнда')
  })

  it('фикс-лимит (#334): холдем и омаха — в память и обратно, в комнату — лимитом; старая холдема с пот-лимитом — без лимита', () => {
    for (const game of ['holdem', 'omaha'] as const) {
      const room: QuickRoom = { ...ROOM, variant: { game, limit: 'fixed' } }
      const back = parseQuickRoom(JSON.parse(JSON.stringify(room)))
      expect(back).toEqual(room)
      const settings = quickRoomSettings(1000, back)
      expect(settings).toMatchObject({ game, limit: 'fixed' })
      expect(createTable('h', 'H', settings, 0).ok).toBe(true)
    }
    // Сохранённая до фикс-лимита: холдем с пот-лимитом выбора — читается, в комнату уходит без поля лимита
    const old = parseQuickRoom(JSON.parse(JSON.stringify({ ...ROOM, variant: { game: 'holdem', limit: 'pot' } })))
    expect(old?.variant).toEqual({ game: 'holdem', limit: 'pot' })
    expect(quickRoomSettings(1000, old)).not.toHaveProperty('limit')
    expect(parseQuickRoom({ ...ROOM, variant: { game: 'holdem', limit: 'spread' } })).toBeNull()
  })

  it('из памяти и копии: читается обратно без потерь; негодное — null', () => {
    expect(parseQuickRoom(JSON.parse(JSON.stringify(ROOM)))).toEqual(ROOM)
    expect(parseQuickRoom(QUICK_ROOM_DEFAULT)).toEqual(QUICK_ROOM_DEFAULT)
    const tournament = { ...ROOM, format: formSettings({ ...tournamentForm(4), format: 'tournament' }) }
    if (!tournament.format.ok) throw new Error('турнир по умолчанию не разбирается')
    const t = { ...ROOM, format: tournament.format.settings }
    expect(parseQuickRoom(JSON.parse(JSON.stringify(t)))).toEqual(t)
    // Без «Микса» и прогона (поля нет) — выкл
    const { mix: _m, maxRuns: _r, ...old } = ROOM
    expect(parseQuickRoom(old)).toEqual({ ...ROOM, mix: null, maxRuns: 1 })
    for (const bad of [
      { ...ROOM, sb: 60 },
      { ...ROOM, startingStack: 40 },
      { ...ROOM, variant: { game: 'stud', limit: 'pot' } },
      { ...ROOM, turnSeconds: 5 },
      { ...ROOM, look: { felt: 'pink', cardBack: 'geo' } },
      { ...ROOM, format: { format: 'cash', ante: -1 } },
      { ...ROOM, format: { format: 'tournament', tournament: {} } },
      { ...ROOM, mix: 'all' },
      null,
      {},
    ]) {
      expect(parseQuickRoom(bad)).toBeNull()
    }
  })

  it('своя игра (#224): сохраняется; в комнату — её описание и места по картам; её нет на телефоне — холдем', () => {
    const omaha7: OwnGame = { id: 'own-o7', name: 'Омаха-7', hole: 7, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }
    const mine: OwnGame = { ...omaha7, id: 'own-h', name: 'Мой холдем', hole: 2, fromHand: 'any', limit: 'nolimit' }
    const room: QuickRoom = { ...ROOM, variant: { game: 'own-o7', limit: 'pot' }, mix: null }
    expect(parseQuickRoom(JSON.parse(JSON.stringify(room)))).toEqual(room)
    const s = quickRoomSettings(1000, room, [mine, omaha7])
    expect(s).toMatchObject({ cards: 'phones', game: 'own-o7', games: [omaha7], maxSeats: 6 })
    expect(s).not.toHaveProperty('limit')
    expect(createTable('h', 'H', s, 0).ok).toBe(true)
    expect(quickRoomLine(s)).toMatch(/^Омаха-7 пот-лимит · кэш · карты на телефонах · блайнды 25\/50 · стек 5.000 · ход 30 с$/)
    // Фикс-лимит своей игры (#333) — словами из limitText
    const fixed = quickRoomSettings(1000, room, [{ ...omaha7, limit: 'fixed' }])
    expect(quickRoomLine(fixed)).toMatch(/^Омаха-7 фикс-лимит · /)
    // С «Миксом» — все свои, выбранная первой; места — по самой «тесной»
    expect(quickRoomSettings(1000, { ...room, mix: 'half' }, [mine, omaha7])).toMatchObject({ games: [omaha7, mine], maxSeats: 6, mix: true })
    expect(quickRoomSettings(1000, { ...ROOM, mix: 'half' }, [mine])).toMatchObject({ game: 'omaha', games: [mine], maxSeats: 9 })
    // Своей игры на телефоне уже нет — холдем, без своих игр
    const gone = quickRoomSettings(1000, room, [mine])
    expect(gone).toMatchObject({ game: 'holdem' })
    expect(gone).not.toHaveProperty('games')
    expect(gone).not.toHaveProperty('maxSeats')
    expect(quickRoomLine(gone)).toMatch(/^Холдем · /)
    // Живые карты — своих игр нет
    expect(quickRoomSettings(1000, { ...room, cards: 'live' }, [omaha7])).toMatchObject({ game: 'holdem', cards: 'live' })
    expect(quickRoomSettings(1000, { ...room, cards: 'live' }, [omaha7])).not.toHaveProperty('games')
  })

  it('выбор в форме (#225): своя — с картами на телефонах и пока есть; места и строка — по самой «тесной»', () => {
    const omaha7: OwnGame = { id: 'own-o7', name: 'Омаха-7', hole: 7, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }
    const mine: OwnGame = { ...omaha7, id: 'own-h', name: 'Мой холдем', hole: 2, fromHand: 'any', limit: 'nolimit' }
    const own7 = { game: 'own-o7' as const, limit: 'pot' as const }
    expect(roomGameChoice('phones', own7, [omaha7])).toEqual(own7)
    expect(roomGameChoice('live', own7, [omaha7])).toEqual(DEFAULT_GAME)
    expect(roomGameChoice('phones', own7, [mine])).toEqual(DEFAULT_GAME)
    expect(roomGameChoice('live', { game: 'omaha', limit: 'nolimit' }, [])).toEqual({ game: 'omaha', limit: 'nolimit' })
    // Без «Микса» — выбранная, с «Миксом» — все свои, выбранная первой; живые — ни одной
    expect(roomOwnGames({ cards: 'phones', variant: own7, mix: null }, [mine, omaha7])).toEqual([omaha7])
    expect(roomOwnGames({ cards: 'phones', variant: own7, mix: 'half' }, [mine, omaha7])).toEqual([omaha7, mine])
    expect(roomOwnGames({ cards: 'phones', variant: DEFAULT_GAME, mix: null }, [mine, omaha7])).toEqual([])
    expect(roomOwnGames({ cards: 'live', variant: own7, mix: 'half' }, [mine, omaha7])).toEqual([])
    // Мест: 52 − 5 = 47 карт на руки, по 7 — шесть мест; у двух карт хватает на всех
    expect(roomMaxSeats([omaha7, mine])).toBe(6)
    expect(roomMaxSeats([])).toBe(DEFAULT_SETTINGS.maxSeats)
    expect(ownSeatsNote([mine, omaha7])).toBe('За столом не больше 6 — из-за „Омаха-7“')
    expect(ownSeatsNote([mine])).toBeNull()
    expect(ownSeatsNote([])).toBeNull()
    // Ровно девять мест — как обычно, строки нет
    expect(ownSeatsNote([{ ...mine, hole: 5 }])).toBeNull()
  })

  describe('своих игр больше восьми (#393, Р-145)', () => {
    const many = (n: number): OwnGame[] =>
      Array.from({ length: n }, (_, i) => ({ id: `own-${i + 1}`, name: `Игра ${i + 1}`, hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }))
    const pick = (n: number) => ({ game: `own-${n}` as const, limit: 'pot' as const })
    const names = (c: { variant: QuickRoom['variant']; mix: QuickRoom['mix'] }, own: OwnGame[]) => roomOwnGames({ cards: 'phones', ...c }, own).map((g) => g.name)

    it('без «Микса» — выбранная, хоть шестнадцатая; строки нет', () => {
      const c = { cards: 'phones' as const, variant: pick(16), mix: null }
      expect(names(c, many(16))).toEqual(['Игра 16'])
      expect(ownLeftOutNote(c, many(16))).toBeNull()
      const s = quickRoomSettings(1000, { ...ROOM, variant: pick(16), mix: null }, many(16))
      expect(s).toMatchObject({ game: 'own-16', games: [{ id: 'own-16' }] })
      expect(createTable('h', 'H', s, 0).ok).toBe(true)
    })

    it('с «Миксом» — восемь: выбранная и дальше по списку; строка — кто не вошёл', () => {
      const c = { cards: 'phones' as const, variant: pick(9), mix: 'half' as const }
      const first7 = many(7).map((g) => g.name)
      expect(names(c, many(9))).toEqual(['Игра 9', ...first7])
      expect(ownLeftOutNote(c, many(9))).toBe('За стол — 8 своих игр из 9. Не войдут: „Игра 8“')
      expect(names({ ...c, variant: pick(16) }, many(16))).toEqual(['Игра 16', ...first7])
      expect(ownLeftOutNote({ ...c, variant: pick(16) }, many(16))).toBe(
        `За стол — 8 своих игр из 16. Не войдут: ${[8, 9, 10, 11, 12, 13, 14, 15].map((n) => `„Игра ${n}“`).join(', ')}`,
      )
      // Выбрана встроенная — первые восемь; такую комнату стол принимает
      expect(ownLeftOutNote({ ...c, variant: DEFAULT_GAME }, many(11))).toBe('За стол — 8 своих игр из 11. Не войдут: „Игра 9“, „Игра 10“, „Игра 11“')
      expect(createTable('h', 'H', quickRoomSettings(1000, { ...ROOM, variant: pick(16), mix: 'half' }, many(16)), 0).ok).toBe(true)
    })

    it('входят все, «Микс» выключен или карты живые — строки нет', () => {
      expect(ownLeftOutNote({ cards: 'phones', variant: pick(8), mix: 'half' }, many(8))).toBeNull()
      expect(ownLeftOutNote({ cards: 'phones', variant: DEFAULT_GAME, mix: null }, many(16))).toBeNull()
      expect(ownLeftOutNote({ cards: 'live', variant: DEFAULT_GAME, mix: 'half' }, many(16))).toBeNull()
    })

    it('места и бомб-пот — только по играм за столом: не вошедшая не урезает', () => {
      // Девятая — семь карт на руках: мест 6, а на три борда бомб-пота карт не хватит
      const own = many(9).map((g, i): OwnGame => (i === 8 ? { ...g, hole: 7 } : g))
      const room: QuickRoom = { ...ROOM, variant: DEFAULT_GAME, mix: 'half', bombPot: { bb: 2, every: 0, boards: 3 } }
      const out = quickRoomSettings(1000, room, own)
      expect(out.maxSeats).toBe(DEFAULT_SETTINGS.maxSeats)
      expect(ownSeatsNote(roomOwnGames(room, own))).toBeNull()
      expect(bombSettingsError(out)).toBeNull()
      const inside = quickRoomSettings(1000, { ...room, variant: pick(9) }, own)
      expect(inside.maxSeats).toBe(6)
      expect(ownSeatsNote(roomOwnGames({ ...room, variant: pick(9) }, own))).toBe('За столом не больше 6 — из-за „Игра 9“')
      expect(bombSettingsError(inside)).not.toBeNull()
    })

    it('девятую игру стол по-прежнему отклоняет', () => {
      const s = quickRoomSettings(1000, { ...ROOM, variant: pick(1), mix: 'half' }, many(8))
      expect(createTable('h', 'H', { ...s, games: many(9) }, 0)).toEqual({ ok: false, error: 'Своих игр за столом — не больше 8' })
    })
  })

  it('дро в комнате (#393): мест не больше шести, строка — из-за какой игры; где мест больше — стол не соберётся', () => {
    const draw = ownGameOf(OWN_PRESETS.find((p) => p.form.name === '5-Card Draw')!.form, 'own-d')
    const holdem: OwnGame = { id: 'own-h', name: 'Мой холдем', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }
    expect(ownSeatsNote([holdem, draw])).toBe('За столом не больше 6 — из-за „5-Card Draw“')
    const one = quickRoomSettings(1000, { ...ROOM, variant: { game: 'own-d', limit: 'pot' }, mix: null }, [holdem, draw])
    expect(one).toMatchObject({ game: 'own-d', games: [draw], maxSeats: 6 })
    expect(createTable('h', 'H', one, 0).ok).toBe(true)
    const mixed = quickRoomSettings(1000, { ...ROOM, variant: DEFAULT_GAME, mix: 'half' }, [holdem, draw])
    expect(mixed.maxSeats).toBe(6)
    expect(createTable('h', 'H', mixed, 0).ok).toBe(true)
    expect(createTable('h', 'H', { ...mixed, maxSeats: 9 }, 0)).toEqual({ ok: false, error: '„5-Card Draw“: за столом не больше 6' })
  })

  it('стад в комнате (#396): мест не больше семи — выбран он или «Микс»; строка — из-за какой игры', () => {
    const stud = ownGameOf(OWN_PRESETS.find((p) => p.form.name === '7-Card Stud')!.form, 'own-s')
    const holdem: OwnGame = { id: 'own-h', name: 'Мой холдем', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }
    const one: QuickRoom = { ...ROOM, variant: { game: 'own-s', limit: 'pot' }, mix: null }
    const mix: QuickRoom = { ...ROOM, variant: DEFAULT_GAME, mix: 'half' }
    for (const room of [one, mix]) {
      expect(ownSeatsNote(roomOwnGames(room, [holdem, stud]))).toBe('За столом не больше 7 — из-за „7-Card Stud“')
      const settings = quickRoomSettings(1000, room, [holdem, stud])
      expect(settings.maxSeats).toBe(7)
      expect(createTable('h', 'H', settings, 0).ok).toBe(true)
      expect(createTable('h', 'H', { ...settings, maxSeats: 9 }, 0)).toEqual({ ok: false, error: '„7-Card Stud“: за столом не больше 7' })
    }
  })

  it('страддл (#222): галочка — в комнату и в память; без поля и «нет» — без страддла; не «да»/«нет» — негодно', () => {
    const room: QuickRoom = { ...ROOM, format: { format: 'cash', ante: 0, straddle: true } }
    expect(parseQuickRoom(JSON.parse(JSON.stringify(room)))).toEqual(room)
    expect(quickRoomSettings(1000, room)).toMatchObject({ format: 'cash', straddle: true })
    expect(createTable('h', 'H', quickRoomSettings(1000, room), 0)).toMatchObject({ ok: true, state: { settings: { straddle: true } } })
    expect(parseQuickRoom({ ...ROOM, format: { format: 'cash', ante: 0, straddle: false } })?.format).toEqual({ format: 'cash', ante: 0 })
    expect(quickRoomSettings(1000, ROOM)).not.toHaveProperty('straddle')
    expect(parseQuickRoom({ ...ROOM, format: { format: 'cash', ante: 0, straddle: 'да' } })).toBeNull()
  })

  it('страддл по желанию (#377): в комнату и в память; обязательный (true) читается как прежде', () => {
    const room: QuickRoom = { ...ROOM, format: { format: 'cash', ante: 0, straddle: 'optional' } }
    expect(parseQuickRoom(JSON.parse(JSON.stringify(room)))).toEqual(room)
    expect(quickRoomSettings(1000, room)).toMatchObject({ format: 'cash', straddle: 'optional' })
    expect(createTable('h', 'H', quickRoomSettings(1000, room), 0)).toMatchObject({ ok: true, state: { settings: { straddle: 'optional' } } })
    expect(parseQuickRoom({ ...ROOM, format: { format: 'cash', ante: 0, straddle: true } })?.format).toEqual({ format: 'cash', ante: 0, straddle: true })
    expect(parseQuickRoom({ ...ROOM, format: { format: 'cash', ante: 0, straddle: 'forced' } })).toBeNull()
  })

  it('рестраддл (#378): в комнату и в память; без страддла — не действует; не true — негодно', () => {
    const room: QuickRoom = { ...ROOM, format: { format: 'cash', ante: 0, straddle: 'optional', restraddle: true } }
    expect(parseQuickRoom(JSON.parse(JSON.stringify(room)))).toEqual(room)
    expect(quickRoomSettings(1000, room)).toMatchObject({ straddle: 'optional', restraddle: true })
    expect(createTable('h', 'H', quickRoomSettings(1000, room), 0)).toMatchObject({ ok: true, state: { settings: { restraddle: true } } })
    // Выбор до рестраддла — поля нет; без страддла поле не действует
    expect(parseQuickRoom({ ...ROOM, format: { format: 'cash', ante: 0, straddle: true } })?.format).not.toHaveProperty('restraddle')
    expect(parseQuickRoom({ ...ROOM, format: { format: 'cash', ante: 0, restraddle: true } })?.format).toEqual({ format: 'cash', ante: 0 })
    expect(parseQuickRoom({ ...ROOM, format: { format: 'cash', ante: 0, straddle: true, restraddle: 'да' } })).toBeNull()
    // Форма из выбора — галочка стоит, formSettings возвращает то же
    expect(tournamentFormOf(room.format, 4).restraddle).toBe(true)
    expect(formSettings(tournamentFormOf(room.format, 4))).toEqual({ ok: true, settings: room.format })
  })

  it('бомб-пот (#339): сохранили — прочли с ним, в комнату уходит; старая запись без поля — без бомб-пота; негодное — null', () => {
    const room: QuickRoom = { ...ROOM, mix: null, bombPot: { bb: 3, every: 10, boards: 2 } }
    expect(parseQuickRoom(JSON.parse(JSON.stringify(room)))).toEqual(room)
    expect(quickRoomSettings(1000, room)).toMatchObject({ bombPot: { bb: 3, every: 10, boards: 2 } })
    expect(createTable('h', 'H', quickRoomSettings(1000, room), 0).ok).toBe(true)
    // Сохранённая до бомб-пота — поля нет
    const { bombPot: _b, ...old } = room
    expect(parseQuickRoom(JSON.parse(JSON.stringify(old)))).not.toHaveProperty('bombPot')
    expect(quickRoomSettings(1000, parseQuickRoom(old))).not.toHaveProperty('bombPot')
    // Живые карты или турнир — в комнату не уходит
    expect(quickRoomSettings(1000, { ...room, cards: 'live' })).not.toHaveProperty('bombPot')
    for (const bombPot of [{ bb: 0, every: 0, boards: 2 }, { bb: 2, every: -1, boards: 2 }, { bb: 2, every: 0, boards: 6 }, { bb: 2, every: 0 }, { bb: 2, every: 0, boards: 2, x: 1 }, 'да']) {
      expect(parseQuickRoom({ ...room, bombPot })).toBeNull()
    }
  })

  it('форма из разобранного выбора: formSettings возвращает то же', () => {
    const cash = { format: 'cash' as const, ante: 5 }
    expect(formSettings(tournamentFormOf(cash, 4))).toEqual({ ok: true, settings: cash })
    const straddle = { format: 'cash' as const, ante: 0, straddle: true }
    expect(tournamentFormOf(straddle, 4).straddle).toBe('forced')
    expect(formSettings(tournamentFormOf(straddle, 4))).toEqual({ ok: true, settings: straddle })
    const optional = { format: 'cash' as const, ante: 0, straddle: 'optional' as const }
    expect(tournamentFormOf(optional, 4).straddle).toBe('optional')
    expect(formSettings(tournamentFormOf(optional, 4))).toEqual({ ok: true, settings: optional })
    // Турнир — без страддла, даже если выбор остался от кэша
    expect(formSettings({ ...tournamentForm(4), format: 'tournament', straddle: 'forced' })).toMatchObject({ ok: true, settings: { format: 'tournament' } })
    expect(formSettings({ ...tournamentForm(4), format: 'tournament', straddle: 'forced' })).not.toHaveProperty('settings.straddle')
    const own = formSettings({ ...tournamentForm(4), format: 'tournament', prizesOwn: true, prizes: ['70', '30'], rebuy: true, rebuyLevels: '3' })
    if (!own.ok) throw new Error(own.error)
    expect(formSettings(tournamentFormOf(own.settings, 4))).toEqual(own)
  })
})

describe('quickRoomHost', () => {
  const players = [
    { id: 'a', name: 'Аня' },
    { id: 'b', name: 'Боря' },
  ]

  it('постоянный из прошлого раза', () => {
    expect(quickRoomHost(players, 'b')).toEqual({ id: 'b', name: 'Боря' })
  })

  it('прошлого выбора нет, был гостем или постоянных нет — null', () => {
    expect(quickRoomHost(players, '')).toBeNull()
    expect(quickRoomHost(players, 'z')).toBeNull()
    expect(quickRoomHost([], 'a')).toBeNull()
  })
})
