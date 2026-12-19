import { describe, expect, it } from 'vitest'
import { PROTOCOL_VERSION } from '../poker/protocol'
import { handle, type TableState } from '../poker/table'
import { allin, award, fold, newTable, play, start } from '../poker/testing'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import { formatNumber } from './format'
import { startLocalTable, tournamentAddonFor, tournamentRebuyFor } from './localTable'
import { clockText, tableView } from './pokerView'
import { formSettings, levelText, prizeRuleText, prizesSum, STRADDLE_LABELS, tournamentForm, tournamentFormOf, withAddon } from './tournamentForm'

const MIN = 60_000

describe('форма «Кэш» / «Турнир»', () => {
  it('сначала — кэш без анте', () => {
    expect(formSettings(tournamentForm(4))).toEqual({ ok: true, settings: { format: 'cash', ante: 0 } })
    expect(formSettings({ ...tournamentForm(4), ante: '2,5' })).toEqual({ ok: false, error: 'Анте — целое число фишек, не меньше нуля' })
  })

  it('страддл (#377): сначала «Нет»; «Обязательный» — true, «По желанию» — optional; туда и обратно; в турнире нет', () => {
    expect(tournamentForm(4).straddle).toBe('off')
    expect(STRADDLE_LABELS.map(([, label]) => label)).toEqual(['Нет', 'Обязательный', 'По желанию'])
    const forced = formSettings({ ...tournamentForm(4), straddle: 'forced' })
    expect(forced).toEqual({ ok: true, settings: { format: 'cash', ante: 0, straddle: true } })
    const optional = formSettings({ ...tournamentForm(4), straddle: 'optional' })
    expect(optional).toEqual({ ok: true, settings: { format: 'cash', ante: 0, straddle: 'optional' } })
    for (const r of [forced, optional]) {
      if (!r.ok) throw new Error(r.error)
      expect(formSettings(tournamentFormOf(r.settings, 4))).toEqual(r)
    }
    // Старое «да» стола и «нет» — обязательный и нет
    expect(tournamentFormOf({ format: 'cash', ante: 0, straddle: true }, 4).straddle).toBe('forced')
    expect(tournamentFormOf({ format: 'cash', ante: 0, straddle: false }, 4).straddle).toBe('off')
    expect(tournamentFormOf({ format: 'cash', ante: 0 }, 4).straddle).toBe('off')
    expect(formSettings({ ...tournamentForm(4), format: 'tournament', straddle: 'optional' })).not.toHaveProperty('settings.straddle')
  })

  it('рестраддл (#378): галочка сначала снята; со страддлом — restraddle: true, туда и обратно; при «Нет» и в турнире — нет', () => {
    expect(tournamentForm(4).restraddle).toBe(false)
    for (const straddle of ['forced', 'optional'] as const) {
      const r = formSettings({ ...tournamentForm(4), straddle, restraddle: true })
      expect(r).toMatchObject({ ok: true, settings: { format: 'cash', restraddle: true } })
      if (!r.ok) throw new Error(r.error)
      expect(tournamentFormOf(r.settings, 4).restraddle).toBe(true)
      expect(formSettings(tournamentFormOf(r.settings, 4))).toEqual(r)
    }
    expect(formSettings({ ...tournamentForm(4), straddle: 'off', restraddle: true })).toEqual({ ok: true, settings: { format: 'cash', ante: 0 } })
    expect(formSettings({ ...tournamentForm(4), straddle: 'optional' })).not.toHaveProperty('settings.restraddle')
    expect(formSettings({ ...tournamentForm(4), format: 'tournament', straddle: 'optional', restraddle: true })).not.toHaveProperty('settings.restraddle')
    expect(tournamentFormOf({ format: 'cash', ante: 0, straddle: 'optional' }, 4).restraddle).toBe(false)
  })

  it('турнир: поля — в настройки; призы по умолчанию — по числу игроков', () => {
    const form = { ...tournamentForm(6), format: 'tournament' as const, buyIn: '1 500', rebuy: true, rebuyLevels: '3' }
    expect(form.prizes).toEqual(['65', '35'])
    expect(formSettings(form)).toEqual({
      ok: true,
      settings: { format: 'tournament', tournament: { ...DEFAULT_TOURNAMENT, buyIn: 1500, rebuyLevels: 3 } },
    })
  })

  it('поздняя регистрация (#312): по умолчанию выключена; включена — до конца уровня от 1', () => {
    const form = { ...tournamentForm(4), format: 'tournament' as const }
    expect(form).toMatchObject({ lateReg: false, lateRegLevels: '1' })
    expect(formSettings(form)).toMatchObject({ ok: true, settings: { tournament: { lateRegLevels: 0 } } })
    const on = formSettings({ ...form, lateReg: true, lateRegLevels: '2' })
    expect(on).toMatchObject({ ok: true, settings: { tournament: { lateRegLevels: 2 } } })
    expect(on.ok && tournamentFormOf(on.settings, 4)).toMatchObject({ lateReg: true, lateRegLevels: '2' })
    expect(formSettings({ ...form, lateReg: true, lateRegLevels: '0' })).toEqual({ ok: false, error: 'Поздняя регистрация — до конца уровня от 1' })
    // Своя быстрая комната до #312 — без поля: выключена
    const { lateRegLevels: _, ...old } = DEFAULT_TOURNAMENT
    expect(tournamentFormOf({ format: 'tournament', tournament: old }, 4)).toMatchObject({ lateReg: false })
  })

  it('перерыв по расписанию (#357): сначала выключен, 60 и 5; включён — в настройки и обратно; пустое поле — ошибка', () => {
    const form = { ...tournamentForm(4), format: 'tournament' as const }
    expect(form).toMatchObject({ breaks: false, breakEvery: '60', breakMinutes: '5' })
    const off = formSettings(form)
    expect(off.ok && 'breaks' in off.settings.tournament!).toBe(false)
    const on = formSettings({ ...form, breaks: true, breakEvery: '90', breakMinutes: '10' })
    expect(on).toMatchObject({ ok: true, settings: { tournament: { breaks: { every: 90, minutes: 10 } } } })
    expect(on.ok && tournamentFormOf(on.settings, 4)).toMatchObject({ breaks: true, breakEvery: '90', breakMinutes: '10' })
    const error = { ok: false, error: 'Перерыв — каждые 10–240 минут игры, длиной 1–60 минут' }
    expect(formSettings({ ...form, breaks: true, breakEvery: '' })).toEqual(error)
    expect(formSettings({ ...form, breaks: true, breakMinutes: '' })).toEqual(error)
    expect(formSettings({ ...form, breaks: true, breakMinutes: '2,5' })).toEqual(error)
    // Выключен — поля не проверяются
    expect(formSettings({ ...form, breakEvery: '' }).ok).toBe(true)
    // Своя быстрая комната до #357 — без поля: выключен
    expect(tournamentFormOf({ format: 'tournament', tournament: DEFAULT_TOURNAMENT }, 4)).toMatchObject({ breaks: false, breakEvery: '60' })
  })

  it('аддон (#358): сначала выключен; галочка берёт бай-ин и стек; в настройки и обратно; пустое поле — ошибка', () => {
    const form = { ...tournamentForm(4), format: 'tournament' as const, buyIn: '700' }
    expect(form).toMatchObject({ addon: false })
    const off = formSettings(form)
    expect(off.ok && 'addon' in off.settings.tournament!).toBe(false)
    // Галочка: пустые поля — бай-ин формы и стартовый стек стола; набранное раньше остаётся
    const on = withAddon(form, true, '2 000')
    expect(on).toMatchObject({ addon: true, addonPrice: '700', addonChips: '2 000' })
    expect(withAddon({ ...form, addonPrice: '300', addonChips: '1500' }, true, '2000')).toMatchObject({ addonPrice: '300', addonChips: '1500' })
    expect(withAddon(on, false, '2000')).toMatchObject({ addon: false, addonPrice: '700', addonChips: '2 000' })
    const settings = formSettings(on)
    expect(settings).toMatchObject({ ok: true, settings: { tournament: { addon: { price: 700, chips: 2000 } } } })
    expect(settings.ok && tournamentFormOf(settings.settings, 4)).toMatchObject({ addon: true, addonPrice: '700', addonChips: '2000' })
    const error = { ok: false, error: 'Аддон — цена в рублях и фишки — целые больше нуля' }
    expect(formSettings({ ...on, addonPrice: '' })).toEqual(error)
    expect(formSettings({ ...on, addonChips: '' })).toEqual(error)
    expect(formSettings({ ...on, addonChips: '0' })).toEqual(error)
    expect(formSettings({ ...on, addonPrice: '2,5' })).toEqual(error)
    // Выключен — поля не проверяются; своя быстрая комната до #358 — без поля: выключен
    expect(formSettings({ ...form, addonPrice: '' }).ok).toBe(true)
    expect(tournamentFormOf({ format: 'tournament', tournament: DEFAULT_TOURNAMENT }, 4)).toMatchObject({ addon: false })
  })

  it('подписи: уровень и правило призов', () => {
    expect(levelText({ sb: 10, bb: 20, ante: 0 })).toBe('10/20')
    expect(levelText({ sb: 500, bb: 1000, ante: 100 })).toBe(`500/${formatNumber(1000)}, анте 100`)
    expect(prizeRuleText()).toBe('до 4 игроков — всё первому, 5–7 — 65/35, от 8 — 50/30/20')
  })

  it('свои призы — сумма 100; ошибки — словами стола', () => {
    const form = { ...tournamentForm(8), format: 'tournament' as const, prizesOwn: true, prizes: ['60', '30'] }
    expect(prizesSum(form.prizes)).toBe(90)
    expect(formSettings(form)).toEqual({ ok: false, error: 'Проценты призов в сумме — 100, сейчас 90' })
    expect(formSettings({ ...form, prizes: ['60', '40'] })).toMatchObject({ ok: true, settings: { tournament: { prizes: [60, 40] } } })
    expect(formSettings({ ...form, prizesOwn: false, minutes: '0' })).toEqual({ ok: false, error: 'Уровень — от 1 до 120 минут' })
    expect(formSettings({ ...form, prizesOwn: false, buyIn: '' })).toEqual({ ok: false, error: 'Бай-ин — целое число рублей больше нуля' })
  })
})

describe('турнир на экране', () => {
  const cup = { format: 'tournament' as const, sb: 10, bb: 20, tournament: { ...DEFAULT_TOURNAMENT, levelMinutes: 10, buyIn: 500, rebuyLevels: 1 } }

  it('до начала — первый уровень целиком, фонд и призы по числу игроков', () => {
    const v = tableView(newTable(['h', 'a', 'b'], cup), 'h', 0).tournament!
    expect(v).toMatchObject({ started: false, level: 1, blinds: { sb: 10, bb: 20 }, next: { sb: 15, bb: 30 }, nextLeft: 10 * MIN })
    expect(v.pool).toBe(1500)
    expect(v.prizes).toEqual([{ place: 1, pct: 100, amount: 1500 }])
    expect(tableView(newTable(['h', 'g']), 'h', 0).tournament).toBeNull()
  })

  it('идёт: уровень и отсчёт по времени сервера; выбывший — с местом и «Ребай»', () => {
    let s: TableState = newTable(['h', 'a', 'b'], cup)
    s.players[1].chips = 100
    s = play(s, [start('h'), allin('h'), allin('a'), fold('b'), award('h', [['h']])], false)
    const v = tableView(s, 'a', 13 * MIN + 30_000)
    expect(v.tournament).toMatchObject({ level: 2, nextLeft: 6 * MIN + 30_000, rebuyOpen: false, canRebuy: false })
    expect(clockText(v.tournament!.nextLeft!)).toBe('06:30')
    expect(v.seats.find((x) => x.id === 'a')?.place).toBe(3)
    expect(v.seats.find((x) => x.id === 'h')?.place).toBeNull()
    expect(tableView(s, 'a', 5 * MIN).tournament?.canRebuy).toBe(true)
    expect(tableView(s, 'b', 5 * MIN).tournament?.canRebuy).toBe(false)
  })

  it('на одном телефоне: турнир и ребай за игрока', () => {
    let n = 0
    const r = startLocalTable(
      [
        { name: 'Аня', regularId: null },
        { name: 'Боря', regularId: null },
        { name: 'Вера', regularId: null },
      ],
      { sb: 10, bb: 20, startingStack: 100, felt: 'green', format: 'tournament', tournament: cup.tournament },
      0,
      () => `id${n++}`,
    )
    if (!r.ok) throw new Error(r.error)
    const [h, a, b] = r.local.table.players.map((p) => p.id)
    let s = r.local.table
    s = play(s, [start(h), allin(h), allin(a), fold(b)], false)
    s = play(s, [award(h, [[h]])], false)
    expect(s.tournament?.out.map((x) => x.playerId)).toEqual([a])
    const rebuy = tournamentRebuyFor(s, a, MIN)
    expect(rebuy.ok && rebuy.state.players.find((p) => p.id === a)?.chips).toBe(100)
    expect(handle(s, a, { v: PROTOCOL_VERSION, type: 'tournamentRebuy' }, 10 * MIN).ok).toBe(false)
  })

  it('на одном телефоне: аддон за игрока в перерыв (#358)', () => {
    let n = 0
    const tournament = { ...cup.tournament, addon: { price: 300, chips: 200 } }
    const r = startLocalTable(
      [
        { name: 'Аня', regularId: null },
        { name: 'Боря', regularId: null },
      ],
      { sb: 10, bb: 20, startingStack: 100, felt: 'green', format: 'tournament', tournament },
      0,
      () => `id${n++}`,
    )
    if (!r.ok) throw new Error(r.error)
    const [h, a] = r.local.table.players.map((p) => p.id)
    let s = play(r.local.table, [start(h), fold(h)], false)
    s = play(s, [award(h, [[a]]), { from: h, msg: { type: 'pause', paused: true } }], false)
    const done = tournamentAddonFor(s, a, MIN)
    expect(done.ok && done.state.players.find((p) => p.id === a)?.chips).toBe(310)
    expect(done.ok && tournamentAddonFor(done.state, a, MIN)).toEqual({ ok: false, error: 'Аддон уже взят' })
  })
})
