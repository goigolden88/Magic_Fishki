// Редактор своей игры (#225, Р-85): «Настройки» → «Свои игры». Поля — кнопками, кроме названия; описание
// проверяет ownGameError (#224) — та же проверка, что у сервера комнат. Здесь — разбор формы, подписи и список
import { pluralForm } from './format'
import { cardsText, PICK_MS } from '../poker/cardPick'
import { BADUGI_HOLE, type Lowball } from '../poker/cards'
import type { Limit } from '../poker/game'
import {
  boardsOfOwn,
  boardTotal,
  DRAW_HOLE,
  OWN_BOARD_MAX,
  OWN_BOARD_MIN,
  OWN_BOARDS_MAX,
  OWN_DRAWS_MAX,
  OWN_KEPT_MIN,
  OWN_HOLE_MAX,
  OWN_HOLE_MIN,
  OWN_PRE_BOARD_MAX,
  OWN_ROUND_MAX,
  OWN_ROUND_MIN,
  OWN_ROUNDS_MAX,
  ownGameError,
  preBoardOf,
  seatsFor,
  STUD_DEALS,
  STUD_UP,
  upOf,
  type OwnDraws,
  type OwnGame,
  type OwnGameId,
  type OwnOrder,
  type OwnStud,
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
const STUD_7: OwnGameForm = { ...OWN_GAME_NEW, name: '7-Card Stud', ...studFields(7), limit: 'fixed' }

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
  // Со сбросом (#389, Р-138): после раздачи рук и круга торгов лишние карты уходят закрытыми
  {
    form: { ...OWN_GAME_NEW, name: 'Pineapple', hole: 3, discard: { after: 1, count: 1 } },
    about: 'Холдем с тремя картами: одну сбрасывают до флопа, дальше — обычный холдем',
  },
  {
    form: { ...OWN_GAME_NEW, name: 'Crazy Pineapple', hole: 3, discard: { after: 2, count: 1 } },
    about: 'Холдем с тремя картами: лишнюю сбрасывают, когда уже видели флоп',
  },
  {
    form: { ...OWN_GAME_NEW, name: 'Irish', hole: 4, discard: { after: 2, count: 2 } },
    about: 'Четыре карты, как в омахе, но две сбрасывают после торгов на флопе — дальше холдем',
  },
  // Лоуболл (#398, Р-140): весь банк — младшей руке
  {
    form: { ...OWN_GAME_NEW, name: 'Холдем 2-7', lowball: '2-7' },
    about: 'Холдем наоборот: банк берёт самая слабая рука. Стриты и флеши портят, туз — старший',
  },
  {
    form: { ...OMAHA_5, name: 'Омаха лоу', hole: 4, lowball: 'A-5' },
    about: 'Омаха, где банк берёт младшая рука: лучшая — 5-4-3-2-A, стриты и флеши не мешают',
  },
  // Без общих карт (#399, Р-142): один круг стола без карт — два круга торгов
  {
    form: { ...OWN_GAME_NEW, name: 'Пять карт', hole: 5, up: 2, board: [0] },
    about: 'Общих карт нет: пять карт каждому, две из них видят все. Два круга ставок — и вскрытие',
  },
  // Дро (#393, Р-145): обмен карт между кругами торгов
  {
    form: { ...OWN_GAME_NEW, name: '5-Card Draw', hole: DRAW_HOLE, board: [0], draw: 1 },
    about: 'Классика: пять карт, один обмен, два круга ставок. Сколько поменял сосед — видно, какие — нет',
  },
  {
    form: { ...OWN_GAME_NEW, name: '2-7 Triple Draw', hole: DRAW_HOLE, board: [0, 0, 0], draw: 3, limit: 'fixed', lowball: '2-7' },
    about: 'Три обмена и четыре круга ставок, банк берёт младшая рука: лучшая — 7-5-4-3-2 разных мастей',
  },
  // Бадуги и A-5 (#401, Р-147) — на том же обмене
  {
    form: { ...OWN_GAME_NEW, name: 'Badugi', hole: BADUGI_HOLE, board: [0, 0, 0], draw: 3, limit: 'fixed', lowball: 'badugi' },
    about: 'Соберите четыре карты разных рангов и разных мастей, чем младше — тем лучше. Туз — самая младшая',
  },
  {
    form: { ...OWN_GAME_NEW, name: 'A-5 Triple Draw', hole: DRAW_HOLE, board: [0, 0, 0], draw: 3, limit: 'fixed', lowball: 'A-5' },
    about: 'Три обмена, банк берёт младшая рука: лучшая — 5-4-3-2-A, стриты и флеши не мешают',
  },
  // Стад (#396, Р-150): свои карты приходят по одной между торгами
  {
    form: STUD_7,
    about: 'Семь карт по одной, четыре из них видят все. Рука — лучшие пять своих, пять кругов ставок',
  },
  {
    form: { ...OWN_GAME_NEW, name: '5-Card Stud', ...studFields(5) },
    about: 'Одна карта закрыта, четыре видят все: играют против того, что соперник прячет',
  },
  {
    form: { ...STUD_7, name: 'Razz', lowball: 'A-5' },
    about: 'Семикарточный стад наоборот: банк берёт младшая рука, лучшая — 5-4-3-2-A',
  },
  {
    form: { ...STUD_7, name: 'Stud хай/лоу', hiLo: true },
    about: 'Семикарточный стад, банк пополам: старшей руке и лоу — пяти разным картам не старше восьмёрки',
  },
]

// «Какая игра» (#399, Р-142; дро — #393, Р-145; стад — #396, Р-150): с общими картами, без них, с обменом или стад. В
// описании поля нет — вид виден по стаду, обмену и картам стола (ownKindOf); в редакторе он выбран явно: «0» во всех
// кругах стола — ошибка о картах стола, а не другой вид
export type OwnKind = 'board' | 'noBoard' | 'draw' | 'stud'

export const OWN_KIND_LABELS: [OwnKind, string][] = [
  ['board', 'С общими картами'],
  ['noBoard', 'Без общих карт'],
  ['draw', 'Дро (обмен карт)'],
  ['stud', 'Стад'],
]

// Подпись под «Какая игра». У дро — без числа карт: их пять, а у бадуги (#401) четыре; число — строкой ниже
export const OWN_KIND_HINTS: Record<OwnKind, string> = {
  board: 'На столе — карты, общие для всех, как в холдеме.',
  noBoard: 'На столе карт нет: рука — лучшие пять из своих.',
  draw: 'На столе карт нет: у каждого только свои, между торгами ненужные меняют на новые.',
  stud: 'На столе карт нет: свои приходят по одной между торгами, четыре из них видят все.',
}

export function ownKindOf(form: Pick<OwnGameForm, 'board' | 'preBoard' | 'draw' | 'stud'>): OwnKind {
  if (form.stud !== undefined) return 'stud'
  if (form.draw !== undefined) return 'draw'
  return boardTotal(form) === 0 ? 'noBoard' : 'board'
}

// Ряд «Готовые игры» — двумя группами с подписями (#393): дро и стад — среди игр без общих карт
export const OWN_PRESET_GROUPS: [string, OwnPreset[]][] = [
  ['С общими картами', OWN_PRESETS.filter((p) => ownKindOf(p.form) === 'board')],
  ['Без общих карт', OWN_PRESETS.filter((p) => ownKindOf(p.form) !== 'board')],
]

// Без общих карт рука — из своих: на руках, и после сброса, — не меньше пяти (та же граница у ownGameError)
const NO_BOARD_HOLE_MIN = 5

// Сменили вид. Без общих карт: кругов торгов столько же, карт на руках — не меньше пяти, поля скрытых групп сняты.
// Снова с общими: стол — как у новой игры. Остальное (название, колода, лимит, кто берёт банк…) — как было; сброс или
// открытие больше не помещается — остаётся, под группой строка ошибки.
// Дро (#393): остаются название, лимит и кто берёт банк, остальное — как требует обмен (drawError), сначала один обмен;
// из дро — обмена нет, карт пять, кругов торгов без общих карт столько же. Бадуги (#401) бывает только у дро: из него —
// банк берёт старшая рука.
// Стад (#396, Р-150): остаются название, лимит, кто берёт банк и хай/лоу с порогом, остальное — готовая раскладка,
// сначала на семь карт; из стада — раскладки нет: карт на руках столько же, все закрытые, кругов торгов без общих карт
// столько же. «Кто начинает» (#403) — только у стада: сменили вид — снова от кнопки
export function withKind(form: OwnGameForm, from: OwnKind, to: OwnKind): OwnGameForm {
  if (from === to) return form
  if (form.lowball === 'badugi') return withKind(withLowball(form, null), from, to)
  if (form.stud !== undefined) {
    const { stud: _s, bringIn: _b, ...rest } = form
    return withKind({ ...rest, up: 0 }, 'noBoard', to)
  }
  if (to === 'stud') {
    const { name, limit, lowball, hiLo, lowMax } = form
    return {
      ...OWN_GAME_NEW,
      name,
      limit,
      ...(lowball ? { lowball } : {}),
      ...(hiLo ? { hiLo, ...(lowMax !== undefined ? { lowMax } : {}) } : {}),
      ...studFields(7),
    }
  }
  if (to === 'draw') {
    const { name, limit, lowball } = form
    return { ...OWN_GAME_NEW, name, limit, ...(lowball ? { lowball } : {}), hole: DRAW_HOLE, board: [0], draw: 1 }
  }
  const { draw: _d, ...kept } = form
  if (to === 'board') return { ...kept, board: [...OWN_GAME_NEW.board] }
  const { preBoard: _p, boards: _b, ...rest } = kept
  return { ...rest, hole: Math.max(form.hole, NO_BOARD_HOLE_MIN), fromHand: 'any', board: form.board.map(() => 0) }
}

// «Обменов» у дро (#393): кнопки «1 · 2 · 3»; в описании — и число, и столько же кругов стола без карт
export function drawChoices(): OwnDraws[] {
  return Array.from({ length: OWN_DRAWS_MAX }, (_, i) => (i + 1) as OwnDraws)
}

export function withDraws(form: OwnGameForm, draw: OwnDraws): OwnGameForm {
  return { ...form, draw, board: Array.from({ length: draw }, () => 0) }
}

// Подпись под «Обменов»
export const OWN_DRAWS_HINT = 'Торгов — на один больше, чем обменов'

// «3 обмена» — в строке игры и в правилах за столом
export function drawsText(draws: number): string {
  return `${draws} ${pluralForm(draws, 'обмен', 'обмена', 'обменов')}`
}

// Поля стада (#395), которые задаёт раскладка: карт на руках, открытых и кругов торгов (studError требует ровно их)
function studFields(stud: OwnStud): Pick<OwnGameForm, 'hole' | 'up' | 'board' | 'stud'> {
  return { hole: stud, up: STUD_UP, board: STUD_DEALS[stud].slice(1).map(() => 0), stud }
}

// «Карт на руках» у стада (#396): раскладок две, руками не настраиваются
export const OWN_STUD_LABELS: [OwnStud, string][] = [
  [7, 'Семь карт'],
  [5, 'Пять карт'],
]

// Раскладка словами — подпись под кнопками и строка правил за столом
export const OWN_STUD_HINTS: Record<OwnStud, string> = {
  7: '2 закрытые и 1 открытая, затем три открытые и последняя закрытая',
  5: '1 закрытая и 1 открытая, затем три открытые',
}

export function withStud(form: OwnGameForm, stud: OwnStud): OwnGameForm {
  return { ...form, ...studFields(stud) }
}

// «Кто начинает» у стада (#403, Р-152): от кнопки (поля нет) или bring-in, как в казино. Чья карта начинает, говорит
// подпись под кнопками (startHint): в лоуболле — старшая, поэтому в самой кнопке карты нет (#428, Р-157)
export const OWN_START_LABELS: [boolean, string][] = [
  [false, 'От кнопки, с блайндами'],
  [true, 'Bring-in, как в казино'],
]

// Подписи под «Кто начинает»; «от кнопки» — и строкой правил за столом
export const OWN_BUTTON_HINT = 'Блайнды и ход — от кнопки, как в холдеме'

export function startHint(form: Pick<OwnGameForm, 'bringIn' | 'lowball'>): string {
  return form.bringIn ? bringInHint(form.lowball) : `${OWN_BUTTON_HINT}.`
}

// В лоуболле начинает старшая открытая карта: слабая рука там — с ней
export function bringInHint(lowball?: Lowball): string {
  return `Блайндов нет: все ставят анте, ${bringInCard(lowball)} открытая карта обязана начать. Дальше первым говорит тот, у кого лучше открытые карты.`
}

export function bringInCard(lowball?: Lowball): string {
  return lowball ? 'старшая' : 'младшая'
}

// Bring-in — только с фикс-лимитом (та же граница у ownGameError); пояснения — с обеих сторон, само ничего не сбрасывается
export const BRING_IN_NOT_WITH_LIMIT = '«Bring-in, как в казино» — только с фикс-лимитом: выберите его в «Лимите»'
export const LIMIT_NOT_WITH_BRING_IN = 'Другой лимит не выбрать: в «Кто начинает» — bring-in, а он — только с фикс-лимитом'

export function bringInOff(form: Pick<OwnGameForm, 'limit'>): string | null {
  return form.limit === 'fixed' ? null : BRING_IN_NOT_WITH_LIMIT
}

export function withBringIn(form: OwnGameForm, on: boolean): OwnGameForm {
  if (on && (form.stud === undefined || bringInOff(form) !== null)) return form
  const { bringIn: _b, ...rest } = form
  return on ? { ...rest, bringIn: true } : rest
}

export function withLimit(form: OwnGameForm, limit: Limit): OwnGameForm {
  return form.bringIn && limit !== 'fixed' ? form : { ...form, limit }
}

// Кнопки «Карт на руках»; у дро выбора нет — строкой (у бадуги — четыре, их ставит withLowball); у стада — раскладки
export function holeChoices(kind: OwnKind): number[] {
  if (kind === 'draw') return [DRAW_HOLE]
  if (kind === 'stud') return OWN_STUD_LABELS.map(([stud]) => stud)
  const min = kind === 'noBoard' ? NO_BOARD_HOLE_MIN : OWN_HOLE_MIN
  return Array.from({ length: OWN_HOLE_MAX - min + 1 }, (_, i) => min + i)
}

// «Кругов торгов» у игры без общих карт: первый — после раздачи рук, остальные — круги стола без карт
export function betRoundsOf(form: Pick<OwnGameForm, 'board'>): number {
  return form.board.length + 1
}

export function betRoundsChoices(): number[] {
  return Array.from({ length: OWN_ROUNDS_MAX }, (_, i) => i + 2)
}

export function withBetRounds(form: OwnGameForm, rounds: number): OwnGameForm {
  return { ...form, board: Array.from({ length: rounds - 1 }, () => 0) }
}

// Подпись под «Кругов торгов»
export const OWN_BET_ROUNDS_HINT = 'Первый круг — сразу после раздачи карт, после последнего — вскрытие.'

// «2 круга торгов» — в строке игры и в правилах за столом
export function betRoundsText(rounds: number): string {
  return `${rounds} ${pluralForm(rounds, 'круг', 'круга', 'кругов')} торгов`
}

// Готовая игра, с которой описание совпадает по всем полям, кроме id и названия; нет такой — null.
// Переименовали — описание остаётся, поменяли поле — пропадает. Поля без значения и их «нет» (открытых 0,
// хай/лоу нет, квалификатор 8, карты с руками 0) — одно и то же, как в ownGameOf
export function ownPresetOf(game: OwnGameForm): OwnPreset | null {
  const key = rulesKey(game)
  return OWN_PRESETS.find((p) => rulesKey(p.form) === key) ?? null
}

function rulesKey(form: OwnGameForm): string {
  const { id: _id, name: _name, ...rules } = ownGameOf(form, DRAFT_ID)
  // Порядок полей не важен — и внутри вложенных (сброс, открытие)
  return JSON.stringify(rules, (_key, v: unknown) =>
    typeof v === 'object' && v !== null && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  )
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
// Старшая рука (#398) — без поля lowball: так её прочтут телефоны до #390
export function ownGameOf(form: OwnGameForm, id: OwnGameId): OwnGame {
  const { up, hiLo, lowMax, preBoard, boards, lowball, ...rest } = form
  return {
    id,
    ...rest,
    ...(up ? { up } : {}),
    ...(hiLo ? { hiLo: true } : {}),
    ...(hiLo && lowMax !== undefined ? { lowMax } : {}),
    ...(preBoard ? { preBoard } : {}),
    ...(boards !== undefined && boards > 1 ? { boards } : {}),
    ...(lowball ? { lowball } : {}),
    name: form.name.trim(),
    board: [...form.board],
  }
}

// Под каким полем строка ошибки: остальные поля — кнопками, неверными они не бывают
export type OwnField = 'name' | 'hole' | 'fromHand' | 'board' | 'boards' | 'reveal' | 'discard'

// Почему «Сохранить» неактивна: строка ownGameError и поле, под которым её показать; всё верно — null.
// С одним бордом ошибки нет — дело в бордах (#337: карт на всех не хватает); без обязательного открытия нет —
// дело в нём (#341: кругов или закрытых карт стало меньше). Без сброса строка другая или её нет — она о сбросе (#389:
// он больше не помещается); нет — дальше разбираем форму без него: свою ошибку он не подмешает.
// Без общих карт (#399), у дро (#393) и стада (#396) групп стола нет: прочее — к картам на руках (в редакторе не бывает: withKind и
// кнопки не дают)
export function ownFormError(draft: OwnGameForm, kind: OwnKind = ownKindOf(draft)): { field: OwnField; text: string } | null {
  const text = draftError(draft, kind)
  if (text === null) return null
  if (draftError({ ...OWN_GAME_NEW, name: draft.name }, 'board') !== null) return { field: 'name', text }
  const form = withDiscardAfter(draft, null)
  if (draftError(form, kind) !== text) return { field: 'discard', text }
  if (form.reveal && draftError(withRevealAfter(form, null), kind) === null) return { field: 'reveal', text }
  if (kind !== 'board') return { field: 'hole', text }
  if (boardsOfOwn(form) > 1 && draftError(withBoards(form, 1), kind) === null) {
    return { field: 'boards', text }
  }
  // С «любыми» из руки ошибки нет — дело в «ровно N»; иначе — в картах стола
  const boardOk = draftError({ ...form, fromHand: 'any' }, kind) === null
  return { field: boardOk ? 'fromHand' : 'board', text }
}

// Ошибка формы — строка ownGameError, и одно сверх неё: вид «С общими картами» (#399), а во всех кругах стола — «0».
// Правило стола прочло бы это игрой без общих карт; в редакторе её выбирают наверху, здесь — строка о картах стола
function draftError(form: OwnGameForm, kind: OwnKind): string | null {
  if (kind !== 'board' || boardTotal(form) > 0) return ownGameError(ownGameOf(form, DRAFT_ID))
  return (
    ownGameError(ownGameOf({ ...OWN_GAME_NEW, name: form.name }, DRAFT_ID)) ??
    `„${form.name.trim()}“: карт стола — от ${OWN_BOARD_MIN} до ${OWN_BOARD_MAX}, а не 0`
  )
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
// В 36 картах лоу не собрать (#227) — колода 36 снимает «Хай/лоу» (и квалификатор, #331). Младшую руку (#398) она не
// снимает — пока банк берёт младшая, колода 36 недоступна
export function withDeck(form: OwnGameForm, deck: OwnGameForm['deck']): OwnGameForm {
  if (deck === 36 && form.lowball) return form
  const next: OwnGameForm = { ...form, deck, order: deck === 36 ? 'shortdeck' : 'standard' }
  if (deck === 36) {
    delete next.hiLo
    delete next.lowMax
  }
  return next
}

// Старшинство «Как в шорт-деке» — не вместе с младшей рукой (#398)
export function withOrder(form: OwnGameForm, order: OwnOrder): OwnGameForm {
  return order === 'shortdeck' && form.lowball ? form : { ...form, order }
}

// «Кто берёт банк» (#398, Р-140): старшая рука (null — без поля), младшая по шкале лоуболла (Р-139) или бадуги (Р-146)
export type OwnWinChoice = Lowball | null

export const OWN_WIN_LABELS: [OwnWinChoice, string][] = [
  [null, 'Старшая рука'],
  ['2-7', 'Младшая, 2-7'],
  ['A-5', 'Младшая, A-5'],
  ['badugi', 'Бадуги'],
]

// Кнопки «Кто берёт банк» по виду игры: «Бадуги» (#401, Р-147) — только у дро
export function winChoices(kind: OwnKind): [OwnWinChoice, string][] {
  return OWN_WIN_LABELS.filter(([win]) => win !== 'badugi' || kind === 'draw')
}

// Что лоуболл и бадуги значат — в редакторе и в правилах за столом одними словами
export function lowballHint(low: Lowball): string {
  if (low === 'badugi') return 'Бадуги: четыре карты разных рангов и мастей, чем младше — тем лучше, туз младший'
  return low === '2-7'
    ? 'Лоуболл 2-7: банк берёт самая слабая рука, лучшая — 7-5-4-3-2 разных мастей. Стриты и флеши портят руку, туз — старший'
    : 'Лоуболл A-5: банк берёт младшая рука, лучшая — 5-4-3-2-A. Стриты и флеши не мешают, туз — младший'
}

// Почему младшую руку сейчас не выбрать — те же запреты, что у ownGameError; можно — null. Само ничего не выключается
export function lowballOff(form: Pick<OwnGameForm, 'deck' | 'order' | 'hiLo'>): string | null {
  const why = [
    ...(form.hiLo ? ['включено «Хай/лоу»'] : []),
    ...(form.deck === 36 ? ['колода — 36 карт'] : []),
    ...(form.order === 'shortdeck' ? ['старшинство — как в шорт-деке'] : []),
  ]
  return why.length > 0 ? `Младшую руку не выбрать: ${why.join(', ')}` : null
}

// Подпись под «Кто берёт банк»
export function winHint(form: Pick<OwnGameForm, 'lowball' | 'hiLo'>): string {
  if (form.lowball) return lowballHint(form.lowball)
  return form.hiLo ? 'Банк пополам: старшей руке и лоу' : 'Банк берёт старшая рука, как в холдеме: лучшая — роял-флеш'
}

// Бадуги (#401) — только у дро, на руках тогда четыре карты; выбрали у дро другое — снова пять
export function withLowball(form: OwnGameForm, choice: OwnWinChoice): OwnGameForm {
  if (choice !== null && lowballOff(form) !== null) return form
  if (choice === 'badugi') return form.draw === undefined ? form : { ...form, hole: BADUGI_HOLE, lowball: choice }
  const { lowball: was, ...rest } = form
  const next = was === 'badugi' ? { ...rest, hole: DRAW_HOLE } : rest
  return choice === null ? next : { ...next, lowball: choice }
}

// Обратная сторона запрета: пока банк берёт младшая рука — под «Колодой», «Старшинством» и «Хай/лоу»
export const DECK_NOT_WITH_LOWBALL = 'Колоду 36 не выбрать: банк берёт младшая рука'
export const ORDER_NOT_WITH_LOWBALL = '«Как в шорт-деке» не выбрать: банк берёт младшая рука'
export const HI_LO_NOT_WITH_LOWBALL = '«Хай/лоу» не включить: младшая рука берёт весь банк.'

// «Хай/лоу» (#227): галочка — только с колодой 52 и не вместе с младшей рукой (#398)
export function canHiLo(form: Pick<OwnGameForm, 'deck' | 'lowball'>): boolean {
  return form.deck === 52 && !form.lowball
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
export function hiLoHint(form: Pick<OwnGameForm, 'deck' | 'lowMax' | 'lowball'>): string {
  if (form.lowball) return HI_LO_NOT_WITH_LOWBALL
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

// «+ круг» — пока кругов стола меньше OWN_ROUNDS_MAX (#335: и при полном столе — тогда круг без карт). Четвёртый (#399)
// — пятые торги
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

// Кнопка круга: «1» и под ней «префлоп» — круг торгов, после которого открывают; без общих карт (#399) — «первый круг»
export function revealAfterSub(after: number, noBoard = false): string {
  return (noBoard ? ROUND_NAMES : STAGE_NAMES)[after - 1] ?? ''
}

// Обязательно: null — «Нет» (без поля); круг — с прежним числом карт (нет — 1). Со сбросом (#389) — не включается
export function withRevealAfter(form: OwnGameForm, after: number | null): OwnGameForm {
  if (after !== null && form.discard) return form
  const { reveal, ...rest } = form
  return after === null ? rest : { ...rest, reveal: { after, count: reveal?.count ?? 1 } }
}

export function withRevealCount(form: OwnGameForm, count: number): OwnGameForm {
  return form.reveal ? { ...form, reveal: { ...form.reveal, count } } : form
}

// По желанию: галочка снята — без поля. Со сбросом (#389) — не включается
export function withFlipAny(form: OwnGameForm, on: boolean): OwnGameForm {
  if (on && form.discard) return form
  const { flipAny: _f, ...rest } = form
  return on ? { ...rest, flipAny: true } : rest
}

// Круг торгов в родительном — «после префлопа», «после флопа»: по номеру круга (1 — префлоп); у игры без общих карт
// (#391, noBoard) — «после первого круга». Слова — те же, что за столом (STAGE_LABELS, ROUND_LABELS в pokerView)
const STAGE_NAMES = ['префлоп', 'флоп', 'тёрн', 'ривер', 'пятый круг']
const ROUND_NAMES = ['первый круг', 'второй круг', 'третий круг', 'четвёртый круг', 'пятый круг']
const STAGE_AFTER = ['префлопа', 'флопа', 'тёрна', 'ривера', 'пятого круга']
const ROUND_AFTER = ['первого круга', 'второго круга', 'третьего круга', 'четвёртого круга', 'пятого круга']

export function afterRoundText(after: number, noBoard = false): string {
  return `после ${(noBoard ? ROUND_AFTER : STAGE_AFTER)[after - 1] ?? `круга ${after}`}`
}

// Подпись обязательного открытия — в редакторе и в правилах за столом: «После флопа каждый открывает 1 карту —
// выбирает сам за 10 секунд, не выбрал — первая по порядку»
export function revealHint(reveal: NonNullable<OwnGameForm['reveal']>, noBoard = false): string {
  const first = reveal.count === 1 ? 'первая' : 'первые'
  return `${capital(afterRoundText(reveal.after, noBoard))} каждый открывает ${cardsText(reveal.count)} — выбирает сам за ${PICK_MS / 1000} секунд, не выбрал — ${first} по порядку`
}

// Подпись «по желанию» — в редакторе и в правилах за столом
export const OWN_FLIP_ANY_HINT = 'В свой ход до действия можно открыть любые свои закрытые — всем и навсегда'

// В строке игры: «открыть 1 после флопа», «открыть по желанию»
export function revealText(reveal: NonNullable<OwnGameForm['reveal']>, noBoard = false): string {
  return `открыть ${reveal.count} ${afterRoundText(reveal.after, noBoard)}`
}

export const FLIP_ANY_TEXT = 'открыть по желанию'

// «Сбросить карты» (#389, Р-138): «Нет» или после круга торгов 1…кругов − 1, затем — сколько карт. Вместе с
// «Открыть свои карты» нельзя (ownGameError): включено одно — другое недоступно с пояснением
export const NOT_WITH_DISCARD = 'Вместе со сбросом нельзя'
export const NOT_WITH_REVEAL = 'Вместе с «Открыть свои карты» нельзя'

// Сколько карт можно сбросить при этих полях: только закрытые, и оставшихся хватает на игру — те же границы, что у
// ownGameError (сверяет тест). Круги и карты стола — свои ошибки, здесь не в счёт
function discardCounts(form: Pick<OwnGameForm, 'hole' | 'up' | 'fromHand'>, kind: OwnKind): number[] {
  const most = Math.min(form.hole - upOf(form), form.hole - discardKept(form, kind))
  return Array.from({ length: Math.max(0, most) }, (_, i) => i + 1)
}

// Сколько карт должно остаться на руках после сброса; без общих карт (#399) — вся рука, пять
function discardKept(form: Pick<OwnGameForm, 'fromHand'>, kind: OwnKind): number {
  if (kind !== 'board') return NO_BOARD_HOLE_MIN
  return form.fromHand === 'any' ? OWN_KEPT_MIN : Math.max(OWN_KEPT_MIN, form.fromHand)
}

// Кнопки круга и числа карт. Выбранное, но больше не допустимое — тоже на кнопках: само не меняется, под группой —
// строка ошибки
export function discardAfterChoices(form: Pick<OwnGameForm, 'board' | 'discard'>): number[] {
  return withChosen(revealAfterChoices(form), form.discard?.after)
}

export function discardCountChoices(form: OwnGameForm, kind: OwnKind = ownKindOf(form)): number[] {
  return withChosen(discardCounts(form, kind), form.discard?.count)
}

function withChosen(choices: number[], chosen: number | undefined): number[] {
  return chosen === undefined || choices.includes(chosen) ? choices : [...choices, chosen].sort((a, b) => a - b)
}

// Почему включить сброс нельзя — пояснение под группой; можно — null. «Нет» нажимается всегда
export function discardOff(form: OwnGameForm, kind: OwnKind = ownKindOf(form)): string | null {
  if (form.reveal || form.flipAny) return NOT_WITH_REVEAL
  if (discardCounts(form, kind).length > 0) return null
  return `После сброса на руках должно остаться не меньше ${discardKept(form, kind)} карт, а сейчас их ${form.hole}`
}

// null — «Нет» (без поля); круг — с прежним числом карт (нет — 1)
export function withDiscardAfter(form: OwnGameForm, after: number | null): OwnGameForm {
  if (after !== null && (form.reveal || form.flipAny)) return form
  const { discard, ...rest } = form
  return after === null ? rest : { ...rest, discard: { after, count: discard?.count ?? 1 } }
}

export function withDiscardCount(form: OwnGameForm, count: number): OwnGameForm {
  return form.discard ? { ...form, discard: { ...form.discard, count } } : form
}

const STAGE_ON = ['префлопе', 'флопе', 'тёрне', 'ривере']
const ROUND_ON = ['первом круге', 'втором круге', 'третьем круге', 'четвёртом круге']

// Подпись кнопки круга: «После флопа»; без общих карт (#399) — «После первого круга»
export function discardAfterLabel(after: number, noBoard = false): string {
  return capital(afterRoundText(after, noBoard))
}

// Подпись сброса — в редакторе и в правилах за столом: «После торгов на флопе каждый сбрасывает 1 карту закрытой —
// у каждого 10 секунд. Не выбрал — уходит последняя из сданных»
export function discardHint(discard: NonNullable<OwnGameForm['discard']>, noBoard = false): string {
  const [closed, last] = discard.count === 1 ? ['закрытой', 'уходит последняя'] : ['закрытыми', 'уходят последние']
  return `После торгов на ${(noBoard ? ROUND_ON : STAGE_ON)[discard.after - 1] ?? `круге ${discard.after}`} каждый сбрасывает ${cardsText(discard.count)} ${closed} — у каждого ${PICK_MS / 1000} секунд. Не выбрал — ${last} из сданных`
}

// В строке игры: «сброс 1 после флопа»
export function discardText(discard: NonNullable<OwnGameForm['discard']>, noBoard = false): string {
  return `сброс ${discard.count} ${afterRoundText(discard.after, noBoard)}`
}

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

// Лоуболл в строке игры (#398): «лоуболл 2-7», «лоуболл A-5», «бадуги» (#401)
export function lowballText(low: Lowball): string {
  return low === 'badugi' ? 'бадуги' : `лоуболл ${low}`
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
// одного (#337) — «стол 3-1-1 · 2 борда»; открыть свои (#341) — в конце: «… · открыть 1 после флопа · открыть по желанию»;
// сброс (#389) — там же: «… · сброс 1 после флопа»; лоуболл (#398) — на месте хай/лоу: «… · без лимита · лоуболл 2-7 · …»;
// без общих карт (#399) — «5 карт (2 открытые) · без общих карт · 2 круга торгов · без лимита · до 10 игроков»;
// дро (#393) — «5 карт · дро, 3 обмена · фикс-лимит · лоуболл 2-7 · до 6 игроков»; бадуги (#401) — «4 карты · дро,
// 3 обмена · фикс-лимит · бадуги · до 8 игроков»; стад (#396) — «стад, 7 карт · фикс-лимит · хай/лоу · до 7 игроков»:
// открытые и круги торгов — у раскладки, в строке их нет; с bring-in (#403) — «стад, 7 карт · bring-in · фикс-лимит · …»
export function ownGameLine(form: OwnGameForm): string {
  const up = upOf(form)
  const open = up > 0 ? ` (${openText(up)})` : ''
  const kind = ownKindOf(form)
  const noBoard = kind !== 'board'
  const rounds =
    kind === 'stud' ? (form.bringIn ? ['bring-in'] : []) : form.draw !== undefined ? [`дро, ${drawsText(form.draw)}`] : ['без общих карт', betRoundsText(betRoundsOf(form))]
  const hand = kind === 'stud' ? `стад, ${holeText(form.hole)}` : `${holeText(form.hole)}${open}${noBoard ? '' : `, ${fromHandText(form.fromHand)}`}`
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
    ...(noBoard ? rounds : [`стол ${form.board.join('-')}`]),
    ...(preBoardOf(form) > 0 ? [preBoardText(preBoardOf(form))] : []),
    ...(boardsOfOwn(form) > 1 ? [boardsText(boardsOfOwn(form))] : []),
    ...(deck ? [deck] : []),
    limitText(form.limit),
    ...(form.hiLo ? [hiLoText(lowChoiceOf(form))] : []),
    ...(form.lowball ? [lowballText(form.lowball)] : []),
    `до ${seatsFor(ownGameOf(form, DRAFT_ID))} игроков`,
    ...(form.reveal ? [revealText(form.reveal, noBoard)] : []),
    ...(form.flipAny ? [FLIP_ANY_TEXT] : []),
    ...(form.discard ? [discardText(form.discard, noBoard)] : []),
  ].join(' · ')
}

// Своих игр на телефоне — до стольких (#393, Р-145; #428, Р-157): все готовые и место для своих; за одним столом — до
// OWN_GAMES_MAX (его проверяет и сервер). Предел — только у «Добавить игру»: восстановление из копии и чтение памяти игр
// не выбрасывают
export const OWN_GAMES_SAVED_MAX = 32

export function canAddOwnGame(games: OwnGame[]): boolean {
  return games.length < OWN_GAMES_SAVED_MAX
}

// Сохранить: та же игра (id) — на своём месте, новая — в конец
export function putOwnGame(games: OwnGame[], game: OwnGame): OwnGame[] {
  return games.some((g) => g.id === game.id) ? games.map((g) => (g.id === game.id ? game : g)) : [...games, game]
}

export function removeOwnGame(games: OwnGame[], id: OwnGameId): OwnGame[] {
  return games.filter((g) => g.id !== id)
}
