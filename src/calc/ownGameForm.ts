// Редактор своей игры (#225, Р-85): «Настройки» → «Свои игры». Поля — кнопками, кроме названия; описание
// проверяет ownGameError (#224) — та же проверка, что у сервера комнат. Здесь — разбор формы, подписи и список
import { pluralForm } from './format'
import { cardsText, PICK_MS } from '../poker/cardPick'
import type { Limit } from '../poker/game'
import {
  boardsOfOwn,
  boardTotal,
  OWN_BOARD_MAX,
  OWN_BOARDS_MAX,
  OWN_GAMES_MAX,
  OWN_PRE_BOARD_MAX,
  OWN_ROUND_MAX,
  OWN_ROUND_MIN,
  OWN_ROUNDS_MAX,
  ownGameError,
  preBoardOf,
  seatsFor,
  upOf,
  type OwnGame,
  type OwnGameId,
  type OwnOrder,
} from '../poker/ownGame'

// Форма — описание без id: id даёт экран при первом «Сохранить»
export type OwnGameForm = Omit<OwnGame, 'id'>

// Новая игра: пустое название, две карты, все закрытые, любые из руки, 52 карты, стол «3, 1, 1» (флоп, тёрн, ривер),
// без лимита
export const OWN_GAME_NEW: OwnGameForm = {
  name: '',
  hole: 2,
  up: 0,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [3, 1, 1],
  limit: 'nolimit',
}

// Готовые игры (#332, Р-122): ряд «Готовые игры» в редакторе новой игры — касание заполняет все поля и название.
// about — описание в одну-две строки: под рядом, в «Справке» и первой строкой карточки «Правила игры» за столом
// (ownPresetOf). Без «;» — в справке описания идут списком через «;»
export type OwnPreset = { form: OwnGameForm; about: string }

const OMAHA_5: OwnGameForm = { ...OWN_GAME_NEW, name: 'Омаха-5', hole: 5, fromHand: 2, limit: 'pot' }

export const OWN_PRESETS: OwnPreset[] = [
  {
    form: OMAHA_5,
    about: 'Омаха на пять карт: рука — ровно две свои и три со стола, больше вариантов — больше экшена',
  },
  {
    form: { ...OMAHA_5, name: 'Омаха-6', hole: 6 },
    about: 'Омаха на шесть карт: рука — ровно две свои и три со стола, сильные руки здесь — обычное дело',
  },
  {
    form: { ...OMAHA_5, name: 'Омаха хай/лоу', hole: 4, hiLo: true },
    about: 'Омаха на четыре карты, банк пополам: старшей руке и лоу — пяти разным картам не старше восьмёрки',
  },
  {
    form: { ...OMAHA_5, name: 'Big O', hiLo: true },
    about: 'Омаха хай/лоу на пять карт: банк пополам старшей руке и лоу не старше восьмёрки, делёж — чаще',
  },
  {
    form: { ...OWN_GAME_NEW, name: 'Шорт-дек', deck: 36, order: 'shortdeck' },
    about: 'Холдем колодой без двоек–пятёрок: флеш старше фулл-хауса, тройка старше стрита',
  },
  {
    form: { ...OMAHA_5, name: 'Куршевель', preBoard: 1, board: [2, 1, 1] },
    about: 'Омаха на пять карт, но одна карта флопа открыта сразу с руками — первые торги уже с ней',
  },
]

// Готовая игра, с которой описание совпадает по всем полям, кроме id и названия; нет такой — null.
// Переименовали — описание остаётся, поменяли поле — пропадает. Поля без значения и их «нет» (открытых 0,
// хай/лоу нет, квалификатор 8, карты с руками 0) — одно и то же, как в ownGameOf
export function ownPresetOf(game: OwnGameForm): OwnPreset | null {
  const key = rulesKey(game)
  return OWN_PRESETS.find((p) => rulesKey(p.form) === key) ?? null
}

function rulesKey(form: OwnGameForm): string {
  const { id: _id, name: _name, ...rules } = ownGameOf(form, DRAFT_ID)
  return JSON.stringify(rules, Object.keys(rules).sort())
}

// Выбрали готовую — все поля и название из неё, прежние правки не в счёт (игра ещё не сохранена)
export function withPreset(preset: OwnPreset): OwnGameForm {
  return { ...preset.form, board: [...preset.form.board] }
}

// Кнопки полей «Колода», «Старшинство», «Лимит» — подписи и для справки
export const OWN_DECK_LABELS: [OwnGameForm['deck'], string][] = [
  [52, '52 карты'],
  [36, '36 карт'],
]

export const OWN_ORDER_LABELS: [OwnOrder, string][] = [
  ['standard', 'Обычное'],
  ['shortdeck', 'Как в шорт-деке'],
]

export const OWN_LIMIT_LABELS: [Limit, string][] = [
  ['nolimit', 'Без лимита'],
  ['pot', 'Пот-лимит'],
  ['fixed', 'Фикс-лимит'],
]

// Подпись под «Лимит» в редакторе при фикс-лимите (#333) — пример на блайндах 5/10
export const OWN_FIXED_HINT = 'Блайнды 5/10: ставки по 10 на первых кругах, по 20 на последних; за круг — ставка и три повышения.'

// id для проверки формы, пока игра не сохранена
const DRAFT_ID: OwnGameId = 'own-draft'

export function ownGameFormOf(game: OwnGame): OwnGameForm {
  const { id: _id, ...form } = game
  return { ...form, board: [...form.board] }
}

// Описание из формы: название — без пробелов по краям; открытых 0 — без поля up (как у игр до #226: такое
// описание прочтут и старые телефоны)
// Хай/лоу (#227) «нет» — тоже без поля: такое описание прочтут телефоны до #227
// Квалификатор лоу «8» и «нет карты стола с руками» (#331) — тоже без полей: так их прочтут телефоны до #331;
// квалификатор — только вместе с хай/лоу
// Один борд (#337) — тоже без поля: так его прочтут телефоны до #336
export function ownGameOf(form: OwnGameForm, id: OwnGameId): OwnGame {
  const { up, hiLo, lowMax, preBoard, boards, ...rest } = form
  return {
    id,
    ...rest,
    ...(up ? { up } : {}),
    ...(hiLo ? { hiLo: true } : {}),
    ...(hiLo && lowMax !== undefined ? { lowMax } : {}),
    ...(preBoard ? { preBoard } : {}),
    ...(boards !== undefined && boards > 1 ? { boards } : {}),
    name: form.name.trim(),
    board: [...form.board],
  }
}

// Под каким полем строка ошибки: остальные поля — кнопками, неверными они не бывают
export type OwnField = 'name' | 'fromHand' | 'board' | 'boards' | 'reveal'

// Почему «Сохранить» неактивна: строка ownGameError и поле, под которым её показать; всё верно — null.
// С одним бордом ошибки нет — дело в бордах (#337: карт на всех не хватает); без обязательного открытия нет —
// дело в нём (#341: кругов или закрытых карт стало меньше)
export function ownFormError(form: OwnGameForm): { field: OwnField; text: string } | null {
  const text = ownGameError(ownGameOf(form, DRAFT_ID))
  if (text === null) return null
  if (ownGameError(ownGameOf({ ...OWN_GAME_NEW, name: form.name }, DRAFT_ID)) !== null) return { field: 'name', text }
  if (form.reveal && ownGameError(ownGameOf(withRevealAfter(form, null), DRAFT_ID)) === null) return { field: 'reveal', text }
  if (boardsOfOwn(form) > 1 && ownGameError(ownGameOf(withBoards(form, 1), DRAFT_ID)) === null) {
    return { field: 'boards', text }
  }
  // С «любыми» из руки ошибки нет — дело в «ровно N»; иначе — в картах стола
  const boardOk = ownGameError(ownGameOf({ ...form, fromHand: 'any' }, DRAFT_ID)) === null
  return { field: boardOk ? 'fromHand' : 'board', text }
}

// Всего карт стола — с картой, сданной с руками (#331)
export function boardCount(form: Pick<OwnGameForm, 'board' | 'preBoard'>): number {
  return boardTotal(form)
}

// «Ровно N»: кнопки от 1 до меньшего из карт на руках и 5
export function fromHandChoices(form: Pick<OwnGameForm, 'hole'>): number[] {
  return Array.from({ length: Math.min(form.hole, 5) }, (_, i) => i + 1)
}

// «Ровно N» при этом столе: рука — пять карт, со стола ровно 5 − N
export function fromHandAllowed(form: Pick<OwnGameForm, 'board' | 'preBoard'>, n: number): boolean {
  return boardCount(form) >= 5 - n
}

// «Из них открытых» (#226): кнопки от 0 до карт на руках − 1 — хотя бы одна закрытая
export function upChoices(form: Pick<OwnGameForm, 'hole'>): number[] {
  return Array.from({ length: form.hole }, (_, i) => i)
}

// Меньше карт на руках — «ровно N» не больше их числа (и не больше 5), открытых — меньше их числа
export function withHole(form: OwnGameForm, hole: number): OwnGameForm {
  const most = Math.min(hole, 5)
  const fromHand = form.fromHand !== 'any' && form.fromHand > most ? most : form.fromHand
  return upOf(form) >= hole ? { ...form, hole, up: hole - 1, fromHand } : { ...form, hole, fromHand }
}

// Колода 36 — старшинство сначала как в шорт-деке, 52 — обычное; дальше его можно сменить.
// В 36 картах лоу не собрать (#227) — колода 36 снимает «Хай/лоу» (и квалификатор, #331)
export function withDeck(form: OwnGameForm, deck: OwnGameForm['deck']): OwnGameForm {
  const next: OwnGameForm = { ...form, deck, order: deck === 36 ? 'shortdeck' : 'standard' }
  if (deck === 36) {
    delete next.hiLo
    delete next.lowMax
  }
  return next
}

// «Хай/лоу» (#227): галочка — только с колодой 52
export function canHiLo(form: Pick<OwnGameForm, 'deck'>): boolean {
  return form.deck === 52
}

// Галочка снята — квалификатор (#331) тоже: снова включённый хай/лоу начинается с «8»
export function withHiLo(form: OwnGameForm, on: boolean): OwnGameForm {
  if (on && !canHiLo(form)) return form
  const { hiLo: _h, lowMax: _l, ...rest } = form
  return on ? { ...rest, hiLo: true, ...(form.lowMax !== undefined ? { lowMax: form.lowMax } : {}) } : rest
}

// Квалификатор лоу (#331): кнопки «Без · 7 · 8 · 9»; 8 — без поля
export type OwnLowChoice = 7 | 8 | 9 | null

export const OWN_LOW_LABELS: [OwnLowChoice, string][] = [
  [null, 'Без'],
  [7, '7'],
  [8, '8'],
  [9, '9'],
]

export function lowChoiceOf(form: Pick<OwnGameForm, 'lowMax'>): OwnLowChoice {
  return form.lowMax === undefined ? 8 : form.lowMax
}

// Подпись под «Хай/лоу» в редакторе: что берёт лоу при выбранном квалификаторе
export function hiLoHint(form: Pick<OwnGameForm, 'deck' | 'lowMax'>): string {
  if (!canHiLo(form)) return 'Только с колодой 52: в 36 картах лоу не собрать.'
  const low = lowChoiceOf(form)
  const what = low === null ? 'любым пяти картам разных рангов, без порога' : `пяти разным картам не старше ${LOW_GENITIVE[low]}`
  return `Банк пополам: старшей руке и лучшему лоу — ${what}. Лоу нет — весь банк старшей.`
}

const LOW_GENITIVE: Record<7 | 8 | 9, string> = { 7: 'семёрки', 8: 'восьмёрки', 9: 'девятки' }

export function withLowMax(form: OwnGameForm, choice: OwnLowChoice): OwnGameForm {
  if (!form.hiLo) return form
  const { lowMax: _l, ...rest } = form
  return choice === 8 ? rest : { ...rest, lowMax: choice }
}

// «Карта стола с руками» (#331): кнопки «Нет · 1»; нет — без поля. Карт стола стало больше OWN_BOARD_MAX
// (стол 3-1-1 и 1) — строка ошибки под кругами стола (ownFormError), как при лишней карте в круге
export function preBoardChoices(): number[] {
  return Array.from({ length: OWN_PRE_BOARD_MAX + 1 }, (_, i) => i)
}

export function preBoardLabel(count: number): string {
  return count === 0 ? 'Нет' : String(count)
}

export function withPreBoard(form: OwnGameForm, count: number): OwnGameForm {
  const { preBoard: _p, ...rest } = form
  return count > 0 ? { ...rest, preBoard: Math.min(count, OWN_PRE_BOARD_MAX) } : rest
}

// Карт в круге стола — кнопки «0 · 1 · 2 · 3»; 0 (#335, Р-124) — круг торгов без новых карт, под кнопкой «без карт»
export function roundCardChoices(): number[] {
  return Array.from({ length: OWN_ROUND_MAX - OWN_ROUND_MIN + 1 }, (_, i) => OWN_ROUND_MIN + i)
}

export const OWN_NO_CARDS_LABEL = 'без карт'
// Подпись под полем «Карты стола по кругам»
export const OWN_ROUNDS_HINT = '0 — круг торгов без новых карт'

// «+ круг» — пока кругов меньше OWN_ROUNDS_MAX (#335: и при полном столе — тогда круг без карт)
export function canAddRound(form: OwnGameForm): boolean {
  return form.board.length < OWN_ROUNDS_MAX
}

export function canRemoveRound(form: OwnGameForm): boolean {
  return form.board.length > 1
}

// Новый круг — в одну карту; карт стола уже OWN_BOARD_MAX — без карт (#335)
export function withRound(form: OwnGameForm): OwnGameForm {
  if (!canAddRound(form)) return form
  return { ...form, board: [...form.board, boardCount(form) < OWN_BOARD_MAX ? 1 : 0] }
}

export function withoutRound(form: OwnGameForm): OwnGameForm {
  return canRemoveRound(form) ? { ...form, board: form.board.slice(0, -1) } : form
}

export function withRoundCards(form: OwnGameForm, round: number, cards: number): OwnGameForm {
  return { ...form, board: form.board.map((n, i) => (i === round ? cards : n)) }
}

// «Бордов» (#337, Р-125): кнопки «1 · 2 · 3 · 4 · 5»; 1 — без поля
export function boardsChoices(): number[] {
  return Array.from({ length: OWN_BOARDS_MAX }, (_, i) => i + 1)
}

// Подпись под «Бордов»
export const OWN_BOARDS_HINT = 'Каждый банк делится поровну между бордами, у каждого свой победитель'

export function withBoards(form: OwnGameForm, boards: number): OwnGameForm {
  const { boards: _b, ...rest } = form
  return boards > 1 ? { ...rest, boards: Math.min(boards, OWN_BOARDS_MAX) } : rest
}

// Кнопка числа бордов: при нём за стол садятся хотя бы двое (карты стола — на каждый борд)
export function boardsAllowed(form: OwnGameForm, boards: number): boolean {
  return seatsFor(ownGameOf(withBoards(form, boards), DRAFT_ID)) >= 2
}

// «2 борда» — в строке игры и в правилах за столом
export function boardsText(boards: number): string {
  return `${boards} ${pluralForm(boards, 'борд', 'борда', 'бордов')}`
}

// «Открыть свои карты» (#341, Р-127): обязательно — «Нет» или после круга торгов 1…кругов − 1 (кругов торгов —
// круги стола и префлоп), по 1…закрытых карт; по желанию — галочка. Поля независимы, можно вместе
export function revealAfterChoices(form: Pick<OwnGameForm, 'board'>): number[] {
  return Array.from({ length: form.board.length }, (_, i) => i + 1)
}

export function revealCountChoices(form: Pick<OwnGameForm, 'hole' | 'up'>): number[] {
  return Array.from({ length: form.hole - upOf(form) }, (_, i) => i + 1)
}

// Кнопка круга: «1» и под ней «префлоп» — круг торгов, после которого открывают
export function revealAfterSub(after: number): string {
  return STAGE_NAMES[after - 1] ?? ''
}

// Обязательно: null — «Нет» (без поля); круг — с прежним числом карт (нет — 1)
export function withRevealAfter(form: OwnGameForm, after: number | null): OwnGameForm {
  const { reveal, ...rest } = form
  return after === null ? rest : { ...rest, reveal: { after, count: reveal?.count ?? 1 } }
}

export function withRevealCount(form: OwnGameForm, count: number): OwnGameForm {
  return form.reveal ? { ...form, reveal: { ...form.reveal, count } } : form
}

// По желанию: галочка снята — без поля
export function withFlipAny(form: OwnGameForm, on: boolean): OwnGameForm {
  const { flipAny: _f, ...rest } = form
  return on ? { ...rest, flipAny: true } : rest
}

// Круг торгов в родительном — «после префлопа», «после флопа»: по номеру круга (1 — префлоп)
const STAGE_NAMES = ['префлоп', 'флоп', 'тёрн', 'ривер']
const STAGE_AFTER = ['префлопа', 'флопа', 'тёрна', 'ривера']

export function afterRoundText(after: number): string {
  return `после ${STAGE_AFTER[after - 1] ?? `круга ${after}`}`
}

// Подпись обязательного открытия — в редакторе и в правилах за столом: «После флопа каждый открывает 1 карту —
// выбирает сам за 10 секунд, не выбрал — первая по порядку»
export function revealHint(reveal: NonNullable<OwnGameForm['reveal']>): string {
  const first = reveal.count === 1 ? 'первая' : 'первые'
  return `${capital(afterRoundText(reveal.after))} каждый открывает ${cardsText(reveal.count)} — выбирает сам за ${PICK_MS / 1000} секунд, не выбрал — ${first} по порядку`
}

// Подпись «по желанию» — в редакторе и в правилах за столом
export const OWN_FLIP_ANY_HINT = 'В свой ход до действия можно открыть любые свои закрытые — всем и навсегда'

// В строке игры: «открыть 1 после флопа», «открыть по желанию»
export function revealText(reveal: NonNullable<OwnGameForm['reveal']>): string {
  return `открыть ${reveal.count} ${afterRoundText(reveal.after)}`
}

export const FLIP_ANY_TEXT = 'открыть по желанию'

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// «За столом — до 6 игроков» (seatsFor): игроки × карты на руках + карты стола × борды — не больше колоды
export function ownSeatsLine(form: OwnGameForm): string {
  return `За столом — до ${seatsFor(ownGameOf(form, DRAFT_ID))} игроков`
}

// Кусочки слов своей игры — общие для строки игры (ownGameLine) и правил за столом (gameRules, #277):
// «5 карт», «1 открытая», «любые из руки» / «ровно 2 из руки», «пот-лимит» / «без лимита»
export function holeText(hole: number): string {
  return `${hole} ${pluralForm(hole, 'карта', 'карты', 'карт')}`
}

export function openText(up: number): string {
  return `${up} ${pluralForm(up, 'открытая', 'открытые', 'открытых')}`
}

export function fromHandText(fromHand: OwnGameForm['fromHand']): string {
  return fromHand === 'any' ? 'любые из руки' : `ровно ${fromHand} из руки`
}

// «1 карта стола с руками» (#331)
export function preBoardText(count: number): string {
  return `${count} ${pluralForm(count, 'карта', 'карты', 'карт')} стола с руками`
}

// Хай/лоу в строке игры (#331): «хай/лоу» (8), «хай/лоу 7», «хай/лоу 9», «хай/лоу без квалиф.»
export function hiLoText(low: OwnLowChoice): string {
  return low === 8 ? 'хай/лоу' : low === null ? 'хай/лоу без квалиф.' : `хай/лоу ${low}`
}

// Лимит словами — везде, где он пишется у игры: строка игры, блайнды за столом, «История», «Быстрая комната»
export function limitText(limit: Limit): string {
  return LIMIT_WORDS[limit]
}

const LIMIT_WORDS: Record<Limit, string> = { nolimit: 'без лимита', pot: 'пот-лимит', fixed: 'фикс-лимит' }

// Строка игры в списке и в форме комнаты: «5 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · до 9 игроков»;
// с открытыми — «3 карты (1 открытая), любые из руки · …»; колода 36 и старшинство — только если они не обычные;
// хай/лоу (#227) — «… · пот-лимит · хай/лоу · до 9 игроков»; квалификатор не «8» (#331) — «хай/лоу 9»,
// «хай/лоу без квалиф.»; карта стола с руками (#331) — «стол 2-1-1 · 1 карта стола с руками»; бордов больше
// одного (#337) — «стол 3-1-1 · 2 борда»; открыть свои (#341) — в конце: «… · открыть 1 после флопа · открыть по желанию»
export function ownGameLine(form: OwnGameForm): string {
  const up = upOf(form)
  const open = up > 0 ? ` (${openText(up)})` : ''
  const hand = `${holeText(form.hole)}${open}, ${fromHandText(form.fromHand)}`
  const deck =
    form.deck === 36
      ? form.order === 'shortdeck'
        ? 'колода 36'
        : 'колода 36, обычное старшинство'
      : form.order === 'shortdeck'
        ? 'старшинство как в шорт-деке'
        : null
  return [
    hand,
    `стол ${form.board.join('-')}`,
    ...(preBoardOf(form) > 0 ? [preBoardText(preBoardOf(form))] : []),
    ...(boardsOfOwn(form) > 1 ? [boardsText(boardsOfOwn(form))] : []),
    ...(deck ? [deck] : []),
    limitText(form.limit),
    ...(form.hiLo ? [hiLoText(lowChoiceOf(form))] : []),
    `до ${seatsFor(ownGameOf(form, DRAFT_ID))} игроков`,
    ...(form.reveal ? [revealText(form.reveal)] : []),
    ...(form.flipAny ? [FLIP_ANY_TEXT] : []),
  ].join(' · ')
}

// Своих игр — не больше OWN_GAMES_MAX
export function canAddOwnGame(games: OwnGame[]): boolean {
  return games.length < OWN_GAMES_MAX
}

// Сохранить: та же игра (id) — на своём месте, новая — в конец
export function putOwnGame(games: OwnGame[], game: OwnGame): OwnGame[] {
  return games.some((g) => g.id === game.id) ? games.map((g) => (g.id === game.id ? game : g)) : [...games, game]
}

export function removeOwnGame(games: OwnGame[], id: OwnGameId): OwnGame[] {
  return games.filter((g) => g.id !== id)
}
