// «Часы турнира»: форма «Игроки и деньги» (#426, Р-157) — до «Начать» и у идущих часов. Поля — строками, как их
// набрали; сам блок и его проверка — clockGame.ts
import { newGamePlayers, type Regular } from '../model'
import { DEFAULT_TOURNAMENT, defaultPrizes } from '../poker/tournament'
import { PLAYERS_MAX, PLAYERS_MIN } from './clockBlinds'
import { moneyError, type ClockGame, type ClockMoney } from './clockGame'
import { wholeField } from './format'
import { prizesOf } from './tournamentForm'

export type ClockGameForm = {
  on: boolean // выключили — набранное остаётся
  picked: Regular[] // отмеченные постоянные; имя — копией: постоянного могли удалить, пока черновик лежал
  guests: string[]
  buyIn: string // ₽
  rebuy: boolean
  rebuyLevels: string // до конца этого уровня
  addon: boolean
  addonPrice: string // ₽
  addonChips: string
  prizesOwn: boolean // свои проценты; нет — по числу игроков
  prizes: string[]
}

// Сначала отмечены все постоянные, как в новой игре
export function newGameForm(regulars: Regular[]): ClockGameForm {
  return {
    on: true,
    picked: regulars.map(({ id, name }) => ({ id, name })),
    guests: [],
    buyIn: String(DEFAULT_TOURNAMENT.buyIn),
    rebuy: false,
    rebuyLevels: '4',
    addon: false,
    addonPrice: '',
    addonChips: '',
    prizesOwn: false,
    prizes: defaultPrizes(regulars.length).map(String),
  }
}

// Включили «Аддон» — пустые поля берут бай-ин и стартовый стек; набранное остаётся
export function withClockAddon(form: ClockGameForm, on: boolean, stack: string): ClockGameForm {
  if (!on) return { ...form, addon: false }
  return { ...form, addon: true, addonPrice: form.addonPrice.trim() || form.buyIn, addonChips: form.addonChips.trim() || stack }
}

// Гость с именем отмеченного — не второй игрок (newGamePlayers)
export const gameFormCount = (form: ClockGameForm) => newGamePlayers(form.picked, form.guests, form.picked, () => '').length

// Играют на деньги: есть бай-ин или аддон — тогда нужны и призы
export const forMoney = (form: ClockGameForm) => wholeField(form.buyIn) !== 0 || form.addon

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

function moneyOf(form: ClockGameForm, stack: number): { ok: true; money: ClockMoney } | { ok: false; error: string } {
  const count = gameFormCount(form)
  if (count < PLAYERS_MIN || count > PLAYERS_MAX) {
    return { ok: false, error: `Кто играет — от ${PLAYERS_MIN} до ${PLAYERS_MAX} человек, сейчас ${count}` }
  }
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
