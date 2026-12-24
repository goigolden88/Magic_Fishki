// «Часы турнира»: форма «Игроки и деньги» (#426, Р-159) — до «Начать» и у идущих часов, там же «Исправить условия»
// (#439, Р-160). Поля — строками, как их
// набрали; сам блок и его проверка — clockGame.ts
import { newGamePlayers, type Regular } from '../model'
import { DEFAULT_TOURNAMENT, defaultPrizes } from '../poker/tournament'
import { PLAYERS_MAX, PLAYERS_MIN } from './clockBlinds'
import { moneyError, takenError, withMoney, type ClockGame, type ClockMoney } from './clockGame'
import { wholeField } from './format'
import { prizesOf } from './tournamentForm'

export type ClockGameForm = ClockMoneyForm & {
  on: boolean // выключили — набранное остаётся
  picked: Regular[] // отмеченные постоянные; имя — копией: постоянного могли удалить, пока черновик лежал
  guests: string[]
}

// Условия без людей: они же — «Исправить условия» у идущих часов (#439)
export type ClockMoneyForm = {
  buyIn: string // ₽
  rebuy: boolean
  rebuyLevels: string // до конца этого уровня
  addon: boolean
  addonPrice: string // ₽
  addonChips: string
  prizesOwn: boolean // свои проценты; нет — по числу игроков
  prizes: string[]
}

const REBUY_LEVELS_DEFAULT = '4'

// Сначала отмечены все постоянные, как в новой игре
export function newGameForm(regulars: Regular[]): ClockGameForm {
  return {
    on: true,
    picked: regulars.map(({ id, name }) => ({ id, name })),
    guests: [],
    buyIn: String(DEFAULT_TOURNAMENT.buyIn),
    rebuy: false,
    rebuyLevels: REBUY_LEVELS_DEFAULT,
    addon: false,
    addonPrice: '',
    addonChips: '',
    prizesOwn: false,
    prizes: defaultPrizes(regulars.length).map(String),
  }
}

// Включили «Аддон» — пустые поля берут бай-ин и стартовый стек; набранное остаётся
export function withClockAddon<F extends ClockMoneyForm>(form: F, on: boolean, stack: string): F {
  if (!on) return { ...form, addon: false }
  return { ...form, addon: true, addonPrice: form.addonPrice.trim() || form.buyIn, addonChips: form.addonChips.trim() || stack }
}

// Гость с именем отмеченного — не второй игрок (newGamePlayers)
export const gameFormCount = (form: ClockGameForm) => newGamePlayers(form.picked, form.guests, form.picked, () => '').length

// Играют на деньги: есть бай-ин или аддон — тогда нужны и призы
export const forMoney = (form: ClockMoneyForm) => wholeField(form.buyIn) !== 0 || form.addon

// Почему блок не годится; null — всё верно
export function gameFormError(form: ClockGameForm): string | null {
  const r = moneyOf(form, 1)
  return r.ok ? null : r.error
}

// Блок часов из формы. regulars — постоянные сейчас: имя отмеченного — нынешнее, гость с именем постоянного — он и есть
export function gameOf(
  form: ClockGameForm,
  stack: number,
  regulars: Regular[],
  makeId: () => string,
): { ok: true; game: ClockGame } | { ok: false; error: string } {
  const r = moneyOf(form, stack)
  if (!r.ok) return r
  const picked = form.picked.map((p) => regulars.find((x) => x.id === p.id) ?? p)
  const players = newGamePlayers(picked, form.guests, regulars, makeId)
  // Постоянного переименовали в гостя из списка — это один человек
  if (players.length < PLAYERS_MIN) return { ok: false, error: `Кто играет — от ${PLAYERS_MIN} человек` }
  return { ok: true, game: { id: makeId(), ...r.money, players, events: [] } }
}

// «Исправить условия» у идущих часов (#439): форма — из того, на что играют
export function moneyForm(game: ClockGame): ClockMoneyForm {
  const { buyIn, rebuyLevels, addon, prizes } = game
  return {
    buyIn: String(buyIn),
    rebuy: rebuyLevels > 0,
    rebuyLevels: rebuyLevels > 0 ? String(rebuyLevels) : REBUY_LEVELS_DEFAULT,
    addon: addon !== null,
    addonPrice: addon ? String(addon.price) : '',
    addonChips: addon ? String(addon.chips) : '',
    prizesOwn: prizes !== null,
    prizes: (prizes ?? defaultPrizes(game.players.length)).map(String),
  }
}

// Тот же блок на исправленных условиях: проверки — те же, что до «Начать», и взятое не выключить
export function fixMoney(game: ClockGame, form: ClockMoneyForm, stack: number): { ok: true; game: ClockGame } | { ok: false; error: string } {
  const r = termsOf(form, stack, game.players.length)
  if (!r.ok) return r
  const error = takenError(game, r.money)
  return error === null ? { ok: true, game: withMoney(game, r.money) } : { ok: false, error }
}

type MoneyResult = { ok: true; money: ClockMoney } | { ok: false; error: string }

function moneyOf(form: ClockGameForm, stack: number): MoneyResult {
  const count = gameFormCount(form)
  if (count < PLAYERS_MIN || count > PLAYERS_MAX) {
    return { ok: false, error: `Кто играет — от ${PLAYERS_MIN} до ${PLAYERS_MAX} человек, сейчас ${count}` }
  }
  return termsOf(form, stack, count)
}

// count — сколько играют: призовых мест не больше
function termsOf(form: ClockMoneyForm, stack: number, count: number): MoneyResult {
  const money: ClockMoney = {
    buyIn: wholeField(form.buyIn),
    stack,
    rebuyLevels: form.rebuy ? wholeField(form.rebuyLevels) || NaN : 0,
    addon: form.addon ? { price: wholeField(form.addonPrice), chips: wholeField(form.addonChips) } : null,
    prizes: null,
  }
  const error = moneyError(money)
  if (error !== null) return { ok: false, error }
  if (!form.prizesOwn || !forMoney(form)) return { ok: true, money }
  const own = prizesOf(form.prizes)
  if (!own.ok) return own
  if (own.prizes.length > count) return { ok: false, error: `Призовых мест ${own.prizes.length}, а играют ${count} — уберите лишние места` }
  return { ok: true, money: { ...money, prizes: own.prizes } }
}

// Форма из памяти устройства; битая — null
export function parseGameForm(x: unknown): ClockGameForm | null {
  if (typeof x !== 'object' || x === null) return null
  const { on, picked, guests, buyIn, rebuy, rebuyLevels, addon, addonPrice, addonChips, prizesOwn, prizes } = x as Record<string, unknown>
  if (![on, rebuy, addon, prizesOwn].every((v) => typeof v === 'boolean')) return null
  if (![buyIn, rebuyLevels, addonPrice, addonChips].every((v) => typeof v === 'string')) return null
  if (!isTexts(guests) || !isTexts(prizes) || !Array.isArray(picked) || !picked.every(isRegular)) return null
  return { on, picked, guests, buyIn, rebuy, rebuyLevels, addon, addonPrice, addonChips, prizesOwn, prizes } as ClockGameForm
}

function isTexts(x: unknown): x is string[] {
  return Array.isArray(x) && x.every((t) => typeof t === 'string')
}

function isRegular(x: unknown): x is Regular {
  return typeof x === 'object' && x !== null && typeof (x as Regular).id === 'string' && typeof (x as Regular).name === 'string'
}
