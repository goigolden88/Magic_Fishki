// Бомб-пот на экранах (#339, Р-126): поля формы комнаты и «⚙ Стол», их скрытие, строка стола о картах, тексты
import { describe, expect, it } from 'vitest'
import { createTable, DEFAULT_BOMB_POT } from '../poker/table'
import {
  bombBadge,
  bombPotForm,
  bombPotNote,
  bombPotOf,
  bombPotRule,
  bombPotShown,
  bombSettingsError,
  everyText,
  roomBombPot,
} from './bombPot'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import { quickRoomChoice, roomSettings } from './quickRoom'

const ON = { ...bombPotForm(null), on: true }

describe('поля бомб-пота в форме (#339)', () => {
  it('сначала выключен; включили — 2 ББ, только по кнопке, 2 борда', () => {
    expect(bombPotForm(null)).toEqual({ on: false, bb: '2', every: '0', boards: 2 })
    expect(bombPotOf(bombPotForm(null))).toEqual({ ok: true, bombPot: null })
    expect(bombPotOf(ON)).toEqual({ ok: true, bombPot: DEFAULT_BOMB_POT })
    // Из настройки стола — те же поля
    expect(bombPotForm({ bb: 5, every: 10, boards: 3 })).toEqual({ on: true, bb: '5', every: '10', boards: 3 })
  })

  it('пределы: взнос 1…20 ББ, «каждые N» — целое (пусто — 0), бордов 1…5', () => {
    expect(bombPotOf({ ...ON, bb: '20', every: '', boards: 5 })).toEqual({ ok: true, bombPot: { bb: 20, every: 0, boards: 5 } })
    expect(bombPotOf({ ...ON, bb: '1', every: '3' })).toEqual({ ok: true, bombPot: { bb: 1, every: 3, boards: 2 } })
    for (const bb of ['0', '21', '', '1,5', 'два']) {
      expect(bombPotOf({ ...ON, bb })).toEqual({ ok: false, error: 'Бомб-пот: взнос — от 1 до 20 ББ' })
    }
    expect(bombPotOf({ ...ON, every: '-1' })).toMatchObject({ ok: false, error: expect.stringMatching(/^Бомб-пот: каждые N раздач/) })
    expect(bombPotOf({ ...ON, boards: 6 })).toEqual({ ok: false, error: 'Бомб-пот: бордов — от 1 до 5' })
  })

  it('только кэш и карты на телефонах: турнир или живые — полей нет, в настройки не идёт, даже если отмечен', () => {
    expect(bombPotShown('phones', 'cash')).toBe(true)
    expect(bombPotShown('live', 'cash')).toBe(false)
    expect(bombPotShown('phones', 'tournament')).toBe(false)
    expect(roomBombPot(ON, 'phones', 'cash')).toEqual({ ok: true, bombPot: DEFAULT_BOMB_POT })
    // Скрытые поля с негодным взносом — не ошибка: их нет
    expect(roomBombPot({ ...ON, bb: '99' }, 'live', 'cash')).toEqual({ ok: true, bombPot: null })
    expect(roomBombPot({ ...ON, bb: '99' }, 'phones', 'tournament')).toEqual({ ok: true, bombPot: null })
    expect(roomBombPot({ ...ON, bb: '99' }, 'phones', 'cash')).toMatchObject({ ok: false })
  })

  it('в комнату — только у кэша с картами на телефонах; стол принимает', () => {
    const choice = { ...quickRoomChoice(null, 1000), bombPot: DEFAULT_BOMB_POT }
    const s = roomSettings(choice)
    expect(s.bombPot).toEqual(DEFAULT_BOMB_POT)
    expect(createTable('h', 'H', s, 0)).toMatchObject({ ok: true, state: { settings: { bombPot: DEFAULT_BOMB_POT } } })
    expect(roomSettings({ ...choice, cards: 'live' })).not.toHaveProperty('bombPot')
    expect(roomSettings({ ...choice, format: { format: 'tournament', tournament: DEFAULT_TOURNAMENT } })).not.toHaveProperty('bombPot')
    expect(roomSettings(quickRoomChoice(null, 1000))).not.toHaveProperty('bombPot')
  })

  it('карт не хватит — строка стола под полями (та же, что скажет стол); хватает — нет', () => {
    const choice = { ...quickRoomChoice(null, 1000), variant: { game: 'omaha' as const, limit: 'pot' as const } }
    const four = roomSettings({ ...choice, bombPot: { bb: 2, every: 0, boards: 4 } })
    const error = 'Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе'
    expect(bombSettingsError(four)).toBe(error)
    expect(createTable('h', 'H', four, 0)).toEqual({ ok: false, error })
    expect(bombSettingsError(roomSettings({ ...choice, bombPot: { bb: 2, every: 0, boards: 3 } }))).toBeNull()
    // Холдем на 9 мест — хватает и на пять бордов; без бомб-пота строки нет
    expect(bombSettingsError(roomSettings({ ...quickRoomChoice(null, 1000), bombPot: { bb: 2, every: 0, boards: 5 } }))).toBeNull()
    expect(bombSettingsError(roomSettings(choice))).toBeNull()
  })
})

describe('бомб-пот словами (#339)', () => {
  it('подпись под полями: что это и когда приходит', () => {
    expect(bombPotNote(DEFAULT_BOMB_POT)).toBe(
      'Все ставят 2 ББ, блайндов и торгов до флопа нет, сразу флоп; банк делится между бордами. Только по кнопке ведущего «Бомб-пот в следующей раздаче».',
    )
    expect(bombPotNote({ bb: 3, every: 10, boards: 1 })).toBe(
      'Все ставят 3 ББ, блайндов и торгов до флопа нет, сразу флоп. Сам — каждые 10 раздач, и по кнопке ведущего.',
    )
  })

  it('строка правил и плашка за столом', () => {
    expect(bombPotRule({ bb: 2, every: 10, boards: 2 })).toBe(
      'Бомб-пот: каждые 10 раздач и по кнопке ведущего — все ставят 2 ББ, без торгов до флопа, 2 борда',
    )
    expect(bombPotRule({ bb: 5, every: 0, boards: 1 })).toBe('Бомб-пот: по кнопке ведущего — все ставят 5 ББ, без торгов до флопа, 1 борд')
    expect(bombBadge(20, 10, 2)).toBe('Бомб-пот · все по 2 ББ · 2 борда')
    expect(bombBadge(50, 10, 5)).toBe('Бомб-пот · все по 5 ББ · 5 бордов')
  })

  it('«каждые N раздач» — по-русски', () => {
    expect([1, 2, 3, 5, 10, 21, 22].map(everyText)).toEqual([
      'каждую раздачу',
      'каждые 2 раздачи',
      'каждые 3 раздачи',
      'каждые 5 раздач',
      'каждые 10 раздач',
      'каждую 21 раздачу',
      'каждые 22 раздачи',
    ])
  })
})
