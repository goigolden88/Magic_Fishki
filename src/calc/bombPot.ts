// Бомб-пот на экранах (#339, Р-126): поля в форме комнаты и в «⚙ Стол» ведущего, плашка за столом, строка
// в карточке «Правила игры», первая строка хода раздачи и шапка в «Истории». Правила раздачи — src/poker (#338)
import type { CardsMode } from '../poker/game'
import type { HandLogEntry } from '../poker/hand'
import {
  BOMB_BB_MAX,
  BOMB_BB_MIN,
  BOMB_BOARDS_MAX,
  bombPotError,
  DEFAULT_BOMB_POT,
  DEFAULT_SETTINGS,
  type BombPot,
  type Settings,
  type TableFormat,
} from '../poker/table'
import { formatNumber, pluralForm } from './format'
import { boardsText } from './ownGameForm'

// Поля формы: галочка и три поля — числа строками, как их набрал ведущий; борды — кнопками 1…5
export type BombPotForm = { on: boolean; bb: string; every: string; boards: number }

// Борды кнопками: 1…BOMB_BOARDS_MAX
export const BOMB_BOARDS_CHOICES: number[] = Array.from({ length: BOMB_BOARDS_MAX }, (_, k) => k + 1)

// Форма из настройки стола; нет — выключено, поля — что предлагает стол (2 ББ, только по кнопке, 2 борда)
export function bombPotForm(b: BombPot | null | undefined): BombPotForm {
  const x = b ?? DEFAULT_BOMB_POT
  return { on: Boolean(b), bb: String(x.bb), every: String(x.every), boards: x.boards }
}

// Поля бомб-пота есть: только кэш и только карты на телефонах; иначе скрыты и в настройки не идут
export function bombPotShown(cards: CardsMode, format: TableFormat): boolean {
  return cards === 'phones' && format === 'cash'
}

// Разбор полей: выключен — null; ошибка — строкой, как у стола
export function bombPotOf(form: BombPotForm): { ok: true; bombPot: BombPot | null } | { ok: false; error: string } {
  if (!form.on) return { ok: true, bombPot: null }
  const bb = wholeOf(form.bb)
  if (bb === null || bb < BOMB_BB_MIN || bb > BOMB_BB_MAX) return { ok: false, error: `Бомб-пот: взнос — от ${BOMB_BB_MIN} до ${BOMB_BB_MAX} ББ` }
  const every = form.every.trim() === '' ? 0 : wholeOf(form.every)
  if (every === null) return { ok: false, error: 'Бомб-пот: каждые N раздач — целое число, 0 — только по кнопке ведущего' }
  if (!BOMB_BOARDS_CHOICES.includes(form.boards)) return { ok: false, error: `Бомб-пот: бордов — от 1 до ${BOMB_BOARDS_MAX}` }
  return { ok: true, bombPot: { bb, every, boards: form.boards } }
}

// Бомб-пот выбора комнаты: полей нет (турнир или живые карты) — бомб-пота нет, что бы в них ни осталось; иначе разбор
export function roomBombPot(
  form: BombPotForm,
  cards: CardsMode,
  format: TableFormat,
): { ok: true; bombPot: BombPot | null } | { ok: false; error: string } {
  return bombPotShown(cards, format) ? bombPotOf(form) : { ok: true, bombPot: null }
}

// Ошибка стола для настроек с бомб-потом — та же строка, что скажет стол (карт не хватит на все места);
// бомб-пота нет — null. Не заданное — как у нового стола (DEFAULT_SETTINGS)
export function bombSettingsError(s: Partial<Settings>): string | null {
  if (!s.bombPot) return null
  return bombPotError({ ...DEFAULT_SETTINGS, ...s }, s.format ?? 'cash')
}

// «каждые 10 раздач», «каждые 3 раздачи», «каждую раздачу»
export function everyText(n: number): string {
  if (n === 1) return 'каждую раздачу'
  return pluralForm(n, `каждую ${n} раздачу`, `каждые ${n} раздачи`, `каждые ${n} раздач`)
}

// «Все по 2 ББ»
function bbText(bb: number): string {
  return `${formatNumber(bb)} ББ`
}

// Подпись под полями формы: что такое бомб-пот и когда он приходит
export function bombPotNote(b: BombPot): string {
  const what = `Все ставят ${bbText(b.bb)}, блайндов и торгов до флопа нет, сразу флоп${b.boards > 1 ? '; банк делится между бордами' : ''}.`
  const when = b.every > 0 ? `Сам — ${everyText(b.every)}, и по кнопке ведущего.` : 'Только по кнопке ведущего «Бомб-пот в следующей раздаче».'
  return `${what} ${when}`
}

// Строка карточки «Правила игры»: «Бомб-пот: каждые 10 раздач и по кнопке ведущего — все ставят 2 ББ, без торгов
// до флопа, 2 борда»
export function bombPotRule(b: BombPot): string {
  const when = b.every > 0 ? `${everyText(b.every)} и по кнопке ведущего` : 'по кнопке ведущего'
  return `Бомб-пот: ${when} — все ставят ${bbText(b.bb)}, без торгов до флопа, ${boardsText(b.boards)}`
}

// Плашка над столом в раздаче бомб-пота: «Бомб-пот · все по 2 ББ · 2 борда». bomb — взнос раздачи фишками, bb — её
// большой блайнд, boards — сданных бордов (карт не хватило — меньше заданного); 0 — игра без общих карт (#391), без бордов
export function bombBadge(bomb: number, bb: number, boards: number): string {
  const each = bb > 0 && bomb % bb === 0 ? bbText(bomb / bb) : formatNumber(bomb)
  return `Бомб-пот · все по ${each}${boards > 0 ? ` · ${boardsText(boards)}` : ''}`
}

// Строки взноса в ходе раздачи и «Истории» — вместо круга «Префлоп»: «Бомб-пот: все по 20», поставившие меньше
// (олл-ин взносом) — «Имя: 12, олл-ин». amount — сумма словами (фишки или ББ, как у ходов)
export function bombMoves(
  log: HandLogEntry[],
  bomb: number,
  nameOf: (id: string) => string,
  amount: (chips: number) => string,
): string[] {
  const short = log.filter((e) => e.street === 'preflop' && e.type === 'ante' && e.allIn)
  return [`Бомб-пот: все по ${amount(bomb)}`, ...short.map((e) => `${nameOf(e.playerId)}: ${amount(e.bet)}, олл-ин`)]
}

// Подпись круга взноса в ходе раздачи и «Истории»; у игры без общих карт (#391) флопа нет — «Взнос»
const BOMB_STREET = 'До флопа'
const BOMB_ROUND = 'Взнос'

export function bombStreet(noBoard: boolean): string {
  return noBoard ? BOMB_ROUND : BOMB_STREET
}

// «1 000» → 1000; пусто или не целое — null
function wholeOf(text: string): number | null {
  const clean = text.replace(/[\s ]/g, '')
  if (!/^\d+$/.test(clean)) return null
  const n = Number(clean)
  return Number.isSafeInteger(n) ? n : null
}
