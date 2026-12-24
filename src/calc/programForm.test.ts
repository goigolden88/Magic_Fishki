// «Программа вечера» в форме и в «Быстрой комнате» (#423, Р-158): готовые наборы за столом, правка набора, места, свои
// игры — поправленные и удалённые, память и копия
import { describe, expect, it } from 'vitest'
import { deckFor } from '../poker/game'
import { OWN_NAME_MAX, ownGameError, type OwnGame } from '../poker/ownGame'
import type { Program, ProgramLine } from '../poker/program'
import { createTable, DEFAULT_BOMB_POT, DEFAULT_SETTINGS, gameFor, type Settings } from '../poker/table'
import { newTable, play } from '../poker/testing'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import { formatNumber } from './format'
import { OWN_PRESETS, ownGameLine, ownGameOf } from './ownGameForm'
import {
  liveLines,
  moveLine,
  parseProgram,
  PROGRAM_FEW,
  PROGRAM_SETS,
  programFormOf,
  programFullNote,
  programGoneNote,
  programHasBoards,
  programHasNoBoard,
  programLineText,
  programName,
  programOf,
  programOptions,
  programRows,
  programRowText,
  programSeatsNotes,
  programSettings,
  removeLine,
  SET_GAMES,
  type ProgramForm,
} from './programForm'
import { GAME_CHOICES, parseQuickRoom, QUICK_ROOM_DEFAULT, quickRoomSettings, quickRoomText, runsText, type QuickRoom } from './quickRoom'

const HORSE = PROGRAM_SETS[0].games
const EIGHT = PROGRAM_SETS[1].games
const H: ProgramLine = { game: 'holdem' }
const O: ProgramLine = { game: 'omaha', limit: 'pot' }
const mine = (n: number, extra: Partial<OwnGame> = {}): OwnGame => ({
  id: `own-${n}`, name: `Игра ${n}`, hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', ...extra,
})
const many = (n: number) => Array.from({ length: n }, (_, i) => mine(i + 1))
const orbit = (games: ProgramLine[]): Program => ({ games, change: 'orbit', order: 'list' })
const form = (change: Partial<ProgramForm> = {}): ProgramForm => ({ ...programFormOf(null), on: true, ...change })
const room = (program: Program, extra: Partial<QuickRoom> = {}): QuickRoom => ({ ...QUICK_ROOM_DEFAULT, program, ...extra })
const names = (games: ProgramLine[], own: OwnGame[] = []) => programRows(games, own).map((r) => r.name)
const made = (s: Partial<Settings>) => {
  const r = createTable('p0', 'P0', s, 0)
  return r.ok ? null : r.error
}

describe('готовые наборы', () => {
  it('HORSE — первый; «8 игр»: игры по порядку, с лимитом и местами', () => {
    expect(PROGRAM_SETS.map((s) => s.name)).toEqual(['HORSE', '8 игр'])
    const list = (games: ProgramLine[]) => programRows(games, []).map((r) => `${r.name} · ${programRowText(r)}`)
    const five = [
      'Холдем · фикс-лимит · до 10 игроков',
      'Омаха хай/лоу (фикс) · фикс-лимит · до 10 игроков',
      'Razz · фикс-лимит · до 7 игроков',
      '7-Card Stud · фикс-лимит · до 7 игроков',
      'Stud хай/лоу · фикс-лимит · до 7 игроков',
    ]
    expect(list(HORSE)).toEqual(five)
    expect(list(EIGHT)).toEqual([
      '2-7 Triple Draw · фикс-лимит · до 6 игроков',
      ...five,
      'Холдем · без лимита · до 10 игроков',
      'Омаха · пот-лимит · до 10 игроков',
    ])
  })

  it('игры наборов: верные описания, стады — с bring-in; готовые игры редактора прежние и без этих', () => {
    for (const g of SET_GAMES) {
      expect(ownGameError(g)).toBeNull()
      expect(g.id).toMatch(/^own-set-/)
      expect([...g.name].length).toBeLessThanOrEqual(OWN_NAME_MAX)
      expect(g.limit).toBe('fixed')
      expect(g.bringIn).toBe(g.stud === undefined ? undefined : true)
    }
    expect(new Set(SET_GAMES.map((g) => g.id)).size).toBe(SET_GAMES.length)
    expect(SET_GAMES.map(ownGameLine)[0]).toBe('4 карты, ровно 2 из руки · стол 3-1-1 · фикс-лимит · хай/лоу · до 10 игроков')
    expect(OWN_PRESETS).toHaveLength(20)
    for (const p of OWN_PRESETS) expect(p.form).not.toHaveProperty('bringIn')
    expect(OWN_PRESETS.find((p) => p.form.name === 'Омаха хай/лоу')?.form.limit).toBe('pot')
  })

  it.each(PROGRAM_SETS)('$name: стол на 9 мест — и с бомб-потом, прогонами, страддлом и турниром', ({ games }) => {
    const s = programSettings(orbit(games), [])!
    expect(s.maxSeats).toBe(9)
    const base = quickRoomSettings(1000, room(orbit(games)))
    expect(base).toMatchObject(s)
    expect(made(base)).toBeNull()
    expect(made({ ...base, bombPot: DEFAULT_BOMB_POT, maxRuns: 3, straddle: true, restraddle: true })).toBeNull()
    expect(made({ ...base, format: 'tournament', tournament: DEFAULT_TOURNAMENT })).toBeNull()
  })

  it.each(PROGRAM_SETS)('$name: первая раздача каждой игры играется, по порядку набора', ({ games }) => {
    const program: Program = { games, change: 'hands', every: 1, order: 'list' }
    let s = newTable(['p0', 'p1', 'p2', 'p3', 'p4'], quickRoomSettings(1000, room(program)))
    const seen: string[] = []
    for (let i = 0; i < games.length; i++) {
      s = play(s, [{ from: 'p0', msg: { type: 'start' }, deck: deckFor(gameFor(s.settings)!) }], false)
      seen.push(`${s.hand!.cards!.game.name ?? s.hand!.cards!.game.id} ${s.hand!.limit ?? 'nolimit'}`)
      while (s.hand) s = play(s, [{ from: 'p0', msg: { type: 'skip' } }], false)
      expect(s.players.reduce((sum, p) => sum + p.chips, 0)).toBe(5000)
    }
    const id = (name: string) => GAME_CHOICES.find(([, label]) => label === name)?.[0] ?? name
    expect(seen).toEqual(programRows(games, []).map((r) => `${id(r.name)} ${r.limit}`))
  })
})

describe('набор в форме', () => {
  it('сначала — HORSE, по кругу, по списку; 8 раздач и 20 минут — в полях; выключена', () => {
    expect(programFormOf(null)).toEqual({ on: false, games: HORSE, change: 'orbit', hands: '8', minutes: '20', order: 'list' })
    expect(programOf(programFormOf(null), [])).toEqual({ ok: true, program: null })
    expect(programOf(form(), [])).toEqual({ ok: true, program: orbit(HORSE) })
    expect(programOf(form({ change: 'hands' }), [])).toMatchObject({ program: { change: 'hands', every: 8 } })
    expect(programOf(form({ change: 'minutes' }), [])).toMatchObject({ program: { change: 'minutes', every: 20 } })
    const p: Program = { games: [O, H], change: 'minutes', every: 45, order: 'random' }
    expect(programOf(programFormOf(p), [])).toEqual({ ok: true, program: p })
  })

  it('поменяли порядок или состав — «Свой», вернули — снова HORSE', () => {
    expect(programName(HORSE)).toBe('HORSE')
    expect(programName(EIGHT)).toBe('8 игр')
    const down = moveLine(HORSE, 0, 1)
    expect(names(down).slice(0, 2)).toEqual(['Омаха хай/лоу (фикс)', 'Холдем'])
    expect(programName(down)).toBe('Свой')
    expect(programName(moveLine(down, 1, -1))).toBe('HORSE')
    expect(moveLine(HORSE, 0, -1)).toBe(HORSE)
    expect(moveLine(HORSE, 4, 1)).toBe(HORSE)
    expect(programName(removeLine(HORSE, 2))).toBe('Свой')
    expect(names(removeLine(HORSE, 2))).not.toContain('Razz')
  })

  it('«Добавить игру»: встроенные с лимитом, игры наборов, свои; что уже в наборе — нельзя', () => {
    const options = programOptions(HORSE, [mine(1)])
    expect(options.map(([title]) => title)).toEqual(['Встроенные', 'Из готовых наборов', 'Свои игры'])
    expect(options[0][1].map((o) => [o.row.name, o.row.limit, o.off])).toEqual([
      ['Холдем', 'nolimit', false],
      ['Холдем', 'fixed', true],
      ['Омаха', 'pot', false],
      ['Омаха', 'nolimit', false],
      ['Омаха', 'fixed', false],
      ['Шорт-дек', 'nolimit', false],
    ])
    // Названия встроенных — как в «Покере»
    expect(new Set(options[0][1].map((o) => o.row.name))).toEqual(new Set(GAME_CHOICES.map(([, label]) => label)))
    expect(options[1][1].filter((o) => !o.off).map((o) => o.row.name)).toEqual(['2-7 Triple Draw'])
    expect(options[2][1]).toMatchObject([{ off: false, row: { name: 'Игра 1', mine: true } }])
    expect(programRowText(options[2][1][0].row)).toBe('без лимита · до 10 игроков · своя игра')
    expect(programOptions(HORSE, []).map(([title]) => title)).toEqual(['Встроенные', 'Из готовых наборов'])
  })

  it('пределы: меньше двух — не создать, десять — не добавить, описаний — до восьми', () => {
    expect(programOf(form({ games: [H] }), [])).toEqual({ ok: false, error: PROGRAM_FEW })
    expect(PROGRAM_FEW).toBe('В программе — от 2 до 10 игр: добавьте ещё')
    expect(programFullNote(HORSE)).toBeNull()
    const lines = many(8).map((g): ProgramLine => ({ game: g.id }))
    expect(programFullNote(lines)).toMatch(/^Своих игр и игр готовых наборов вместе — до 8/)
    const [builtIn, ready] = programOptions(lines, many(9)).map(([, list]) => list)
    expect(builtIn.every((o) => !o.off)).toBe(true)
    expect(ready.every((o) => o.off)).toBe(true)
    expect(programOf(form({ games: [...lines, H, O] }), many(9)).ok).toBe(true)
    expect(made(quickRoomSettings(1000, room(orbit([...lines, H, O])), many(9)))).toBeNull()
    expect(programFullNote([...lines, H, O])).toBe('Больше не добавить: в программе — до 10 игр')
    expect(programOptions([...lines, H, O], many(9)).flatMap(([, list]) => list).every((o) => o.off)).toBe(true)
  })

  it('срок не годится — строка стола', () => {
    for (const hands of ['', '0', '51', 'два']) expect(programOf(form({ change: 'hands', hands }), [])).toEqual({ ok: false, error: 'Программа вечера: менять каждые 1–50 раздач' })
    for (const minutes of ['4', '121']) expect(programOf(form({ change: 'minutes', minutes }), [])).toEqual({ ok: false, error: 'Программа вечера: менять каждые 5–120 минут' })
    expect(programOf(form({ hands: 'два' }), []).ok).toBe(true)
  })
})

describe('места', () => {
  const notes = (games: ProgramLine[], own: OwnGame[] = []) => programSeatsNotes(programRows(games, own))

  it('тесные игры — подписью, у каждого числа мест своя; просторных хватает — мест девять', () => {
    expect(notes(HORSE)).toEqual(['Razz, 7-Card Stud, Stud хай/лоу — до 7 игроков: сядет больше — пропустятся'])
    expect(notes(EIGHT)).toEqual([
      '2-7 Triple Draw — до 6 игроков: сядет больше — пропустится',
      'Razz, 7-Card Stud, Stud хай/лоу — до 7 игроков: сядет больше — пропустятся',
    ])
    expect(notes([H, O])).toEqual([])
    expect(notes([])).toEqual([])
  })

  it('тесные все — мест, сколько у самой вместительной', () => {
    const games: ProgramLine[] = [{ game: 'own-set-razz' }, { game: 'own-set-27td' }]
    expect(programSettings(orbit(games), [])!.maxSeats).toBe(7)
    expect(notes(games)).toEqual([
      '2-7 Triple Draw — до 6 игроков: сядет больше — пропустится',
      'За столом не больше 7 мест: больше не вмещает ни одна игра набора',
    ])
    expect(made(quickRoomSettings(1000, room(orbit(games))))).toBeNull()
  })

  it('без своих игр — поля games нет; игра с бордами — прогона в ней нет', () => {
    expect(programSettings(orbit([H, O]), [])).toEqual({ game: 'holdem', maxSeats: DEFAULT_SETTINGS.maxSeats, program: orbit([H, O]) })
    expect(programHasBoards(programRows(HORSE, []))).toBe(false)
    expect(programHasBoards(programRows([H, { game: 'own-1' }], [mine(1, { boards: 2 })]))).toBe(true)
    // Без общих карт (#441): в HORSE — стады; холдем с омахой — нет
    expect(programHasNoBoard(programRows(HORSE, []))).toBe(true)
    expect(programHasNoBoard(programRows([H, O, { game: 'own-1' }], [mine(1, { boards: 2 })]))).toBe(false)
  })

  it('«прогон до двух раз» над столом (#441): в стаде и дро нет, сменилась игра на холдем — вернулась', () => {
    const games: ProgramLine[] = [{ game: 'own-set-stud' }, H, { game: 'own-set-27td' }, O]
    let s = newTable(['p0', 'p1', 'p2'], quickRoomSettings(1000, room({ games, change: 'hands', every: 1, order: 'list' }, { maxRuns: 2 })))
    const seen: (string | null)[] = []
    for (let i = 0; i < games.length; i++) {
      s = play(s, [{ from: 'p0', msg: { type: 'start' }, deck: deckFor(gameFor(s.settings)!) }], false)
      seen.push(runsText(s.settings))
      while (s.hand) s = play(s, [{ from: 'p0', msg: { type: 'skip' } }], false)
    }
    expect(seen).toEqual([null, 'прогон до двух раз', null, 'прогон до двух раз'])
  })
})

describe('«Быстрая комната»', () => {
  const lines: ProgramLine[] = [H, { game: 'own-1' }, { game: 'own-2' }]

  it('строка под кнопкой', () => {
    expect(quickRoomText(1000, room(orbit(HORSE)), [])).toBe(`HORSE, по кругу · кэш · карты на телефонах · блайнды 5/10 · стек ${formatNumber(1000)}`)
    expect(programLineText({ games: [H, O, ...HORSE.slice(1, 3)], change: 'minutes', every: 20, order: 'list' })).toBe('Свой набор: 4 игры, каждые 20 мин')
    expect(programLineText({ games: EIGHT, change: 'hands', every: 8, order: 'list' })).toBe('8 игр, каждые 8 раздач')
  })

  it('свою игру поправили — в комнату идёт новое описание', () => {
    const own = [mine(1, { name: 'Новая', hole: 7 }), mine(2)]
    const s = quickRoomSettings(1000, room(orbit(lines)), own)
    expect(s.games).toEqual(own)
    expect(s.program!.games).toEqual(lines)
    expect(made(s)).toBeNull()
  })

  it('свою удалили — выпала, форма говорит; две игры остались — программа с ними', () => {
    const own = [mine(2)]
    const s = quickRoomSettings(1000, room(orbit(lines)), own)
    expect(s.program!.games).toEqual([H, { game: 'own-2' }])
    expect(made(s)).toBeNull()
    expect(quickRoomText(1000, room(orbit(lines)), own)).toMatch(/^Свой набор: 2 игры, по кругу · /)
    expect(programGoneNote(lines, own)).toBe('Из набора выпала 1 игра — её больше нет в «Своих играх» этого телефона')
    expect(programGoneNote(lines, [])).toBe('Из набора выпали 2 игры — их больше нет в «Своих играх» этого телефона')
    expect(programGoneNote(lines, many(2))).toBeNull()
    expect(liveLines(lines, own)).toEqual([H, { game: 'own-2' }])
  })

  it('осталось меньше двух — обычная игра без отказа, и строка говорит об этом заранее', () => {
    const saved = room(orbit(lines), { variant: { game: 'omaha', limit: 'pot' } })
    const s = quickRoomSettings(1000, saved, [])
    expect(s).toEqual(quickRoomSettings(1000, { ...QUICK_ROOM_DEFAULT, variant: { game: 'omaha', limit: 'pot' } }))
    expect(made(s)).toBeNull()
    expect(quickRoomText(1000, saved, [])).toBe(
      `Омаха пот-лимит · кэш · карты на телефонах · блайнды 5/10 · стек ${formatNumber(1000)}. Программы вечера не будет: игр в наборе осталось 1, а нужно хотя бы две`,
    )
  })

  it('без программы, с живыми картами или с «Миксом» — ничего нового', () => {
    expect(QUICK_ROOM_DEFAULT).not.toHaveProperty('program')
    expect(quickRoomSettings(1000, QUICK_ROOM_DEFAULT)).not.toHaveProperty('program')
    const live = room(orbit(HORSE), { cards: 'live' })
    expect(quickRoomSettings(1000, live)).toEqual(quickRoomSettings(1000, { ...QUICK_ROOM_DEFAULT, cards: 'live' }))
    expect(quickRoomText(1000, live, [])).toMatch(/^Холдем · кэш · живые карты/)
    expect(quickRoomSettings(1000, room(orbit(HORSE), { mix: 'half' }))).not.toHaveProperty('program')
  })
})

describe('память и копия', () => {
  const json = (x: unknown) => JSON.parse(JSON.stringify(x))

  it('туда и обратно — без потерь; своей игры может уже не быть', () => {
    for (const p of [
      orbit(HORSE),
      orbit([H, { game: 'own-gone' }]),
      { games: EIGHT, change: 'hands', every: 8, order: 'random' },
      { games: [H, O], change: 'minutes', every: 120, order: 'list' },
    ] satisfies Program[]) {
      expect(parseProgram(json(p))).toEqual(p)
      expect(parseQuickRoom(json(room(p)))).toEqual(room(p))
    }
  })

  it('нет или битая — программы нет, остальные поля комнаты целы', () => {
    const base: QuickRoom = { ...QUICK_ROOM_DEFAULT, sb: 25, bb: 50, startingStack: 5000 }
    expect(parseQuickRoom(json(base))).toEqual(base)
    for (const program of [
      null,
      'HORSE',
      {},
      orbit([H]),
      orbit([H, H]),
      orbit([H, { game: 'poker' as never }]),
      orbit([H, { game: 'omaha', limit: 'big' as never }]),
      orbit([H, null as never]),
      orbit(Array.from({ length: 11 }, (_, i): ProgramLine => ({ game: `own-${i}` }))),
      orbit(Array.from({ length: 9 }, (_, i): ProgramLine => ({ game: `own-${i}` }))),
      { games: [H, O], change: 'hands', every: 51, order: 'list' },
      { games: [H, O], change: 'hands', order: 'list' },
      { games: [H, O], change: 'day', order: 'list' },
      { games: [H, O], change: 'orbit', order: 'назад' },
      { ...orbit(HORSE), junk: 1 },
    ]) {
      expect(parseQuickRoom(json({ ...base, program }))).toEqual(base)
    }
    // Вместе с «Миксом» программы не бывает
    expect(parseQuickRoom(json(room(orbit(HORSE), { mix: 'half' })))).toEqual({ ...QUICK_ROOM_DEFAULT, mix: 'half' })
  })

  it('id игр наборов постоянные: сохранённый набор читается и завтра', () => {
    expect(SET_GAMES.map((g) => g.id)).toEqual(['own-set-omaha8', 'own-set-razz', 'own-set-stud', 'own-set-stud8', 'own-set-27td'])
    // Такая же своя игра — отдельное описание
    const own = ownGameOf(OWN_PRESETS.find((p) => p.form.name === 'Razz')!.form, 'own-x')
    expect(programSettings(orbit([{ game: 'own-set-razz' }, { game: 'own-x' }]), [own])!.games).toHaveLength(2)
  })
})
