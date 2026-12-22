// Правила игры за столом (#277): карточка по касанию строки над столом — чем игра стола отличается от холдема,
// простыми словами. Игра — текущая (settings.game; у «Микса» — та, на которую сменили). Холдем — null: карточки нет;
// холдем с фикс-лимитом (#334) или с бомб-потом (#339) — карточка «Холдем» со своей строкой.
// Слова своей игры — те же кусочки, что в её строке (ownGameLine): одно описание игры, а не два
import {
  betRoundsOf,
  betRoundsText,
  boardsText,
  discardHint,
  drawsText,
  fromHandText,
  holeText,
  limitText,
  lowballHint,
  lowChoiceOf,
  openText,
  bringInCard,
  OWN_BUTTON_HINT,
  OWN_FLIP_ANY_HINT,
  OWN_STUD_HINTS,
  ownKindOf,
  ownPresetOf,
  ownSeatsLine,
  revealHint,
  type OwnLowChoice,
} from './ownGameForm'
import { bombPotRule } from './bombPot'
import { bringInStakes, type BringInStakes } from './bringInView'
import { formatNumber, pluralForm } from './format'
import { DRAW_MS } from '../poker/cardPick'
import type { Lowball } from '../poker/cards'
import { boardsOfOwn, preBoardOf, STUD_DEALS, upOf, type OwnGame, type OwnStud } from '../poker/ownGame'
import { limitFor, ownGameOf, type Settings } from '../poker/table'

export type GameRules = { title: string; lines: string[] }

// Строки, общие для шорт-дека и своих игр, — как в справке («Холдем, омаха, шорт-дек»)
export const RULE_DECK_36 = 'Колода 36 карт — без двоек–пятёрок'
export const RULE_LOW_STRAIGHT_36 = 'Туз с шестёркой, семёркой, восьмёркой и девяткой — младший стрит'
export const RULE_SHORT_ORDER = 'Флеш старше фулл-хауса, тройка старше стрита'
export const RULE_POT = `${capital(limitText('pot'))}: повысить можно не больше банка`
// Фикс-лимит (#333, Р-123): N — большой блайнд стола; в турнире блайнды растут — словами «BB» и «2 BB»
export const RULE_FIXED = (bb: number | null): string => {
  const [small, big] = bb === null ? ['BB', '2 BB'] : [formatNumber(bb), formatNumber(2 * bb)]
  return `${capital(limitText('fixed'))}: ставка и рейз — ровно ${small} на первых кругах и ${big} на последних; за круг — ставка и три повышения, вдвоём — без потолка`
}
const LOW_NAMES: Record<7 | 8 | 9, string> = { 7: 'семёрка', 8: 'восьмёрка', 9: 'девятка' }
export const RULE_HI_LO = hiLoRule(8)
// Карта стола с руками (#331, «Куршевель»)
export const RULE_PRE_BOARD = '1 карта стола сдаётся с руками и открыта до первых торгов'

// Борды (#337, Р-125): «2 борда: каждый банк делится поровну, у каждого борда свой победитель»
export function boardsRule(boards: number): string {
  return `${boardsText(boards)}: каждый банк делится поровну, у каждого борда свой победитель`
}

// Хай/лоу с квалификатором (#331): «лоу „девятка или ниже“»; «без» — «лоу без порога — любые пять разных рангов»
export function hiLoRule(low: OwnLowChoice): string {
  const what = low === null ? 'лоу без порога — любые пять разных рангов' : `лоу «${LOW_NAMES[low]} или ниже»`
  return `Хай/лоу: банк пополам — старшей руке и ${what}; лоу нет — весь банк старшей`
}

// Без общих карт (#399, Р-142)
export const RULE_NO_BOARD = 'Общих карт нет'
export const RULE_OWN_FIVE = 'Рука — лучшие пять из своих карт'

// Обмен (дро, #393, Р-143, Р-145): сколько раз, порядок, время каждому и что с колодой. turnSeconds — время стола на ход,
// null — без него: тогда DRAW_MS
// hole — карт на руках: пять, у бадуги (#401) — четыре
export const drawOrderRule = (hole: number): string =>
  `Меняют по очереди, первым — слева от кнопки: от 0 до ${hole} своих карт на новые. Сколько сменили — видят все, какие — никто`
export const RULE_DRAW_ALLIN = 'Все в олл-ине — обмены всё равно идут до последнего, потом вскрытие'
export const RULE_DRAW_DECK = 'Колода кончилась — замешиваются сброшенные раньше'

export function drawCountRule(draws: number): string {
  const when = draws === 1 ? 'между ними' : 'после каждого круга, кроме последнего'
  return `${betRoundsText(draws + 1)}, ${drawsText(draws)} — ${when}`
}

export function drawTimeRule(turnSeconds: number | null): string {
  const s = turnSeconds ?? DRAW_MS / 1000
  return `На обмен у каждого — ${s} ${pluralForm(s, 'секунда', 'секунды', 'секунд')}. Не ответил — карты остаются`
}

// Стад (#396, Р-150): раскладка — теми же словами, что в редакторе; блайнды и ход, в отличие от казино, — как в холдеме
export const RULE_STUD_BLINDS = OWN_BUTTON_HINT

// Стад с bring-in (#403, Р-152): кто платит, сколько, что ему нельзя, кто говорит дальше. stakes — деньги этого стола; в
// турнире блайнды растут — null, словами. Те же строки — в справке, на блайндах 5/10
export function bringInRules(lowball: Lowball | undefined, stakes: BringInStakes | null): string[] {
  const card = capital(bringInCard(lowball))
  const suits = lowball ? 'старшая масть: ♠, за ней ♥, ♦, ♣' : 'младшая масть: ♣, за ней ♦, ♥, ♠'
  const ante = stakes ? `анте ${formatNumber(stakes.ante)}` : 'анте уровня (его нет — пятую часть BB)'
  const same = stakes !== null && stakes.bringIn === stakes.bet // большой блайнд 1: bring-in и есть полная ставка
  const [small, full] = stakes
    ? [formatNumber(stakes.bringIn), formatNumber(stakes.bet)]
    : ['в малый блайнд', 'в большой']
  return [
    `Блайндов нет: каждый ставит ${ante}`,
    `${card} открытая карта обязана начать: ${same ? `ставка ${full}` : `bring-in ${small} или сразу полная ставка ${full}`}. Пасовать и чекать ей нельзя. Карты равны — платит ${suits}`,
    ...(same ? [] : ['Остальные уравнивают bring-in, ставят полную ставку или пасуют']),
    `На следующих улицах первым говорит тот, у кого лучше открытые карты${lowball ? ' — младше и без пары' : ': пара — раньше туза'}`,
  ]
}

export function studDealRule(stud: OwnStud): string {
  return `${holeText(stud)} каждому: ${OWN_STUD_HINTS[stud]}. Открытые видят все`
}

export function studRoundsRule(stud: OwnStud): string {
  return `${betRoundsText(STUD_DEALS[stud].length)}: после первых карт и после каждой следующей`
}

function studRules(game: OwnGame, stud: OwnStud, stakes: BringInStakes | null): string[] {
  const order = game.bringIn ? bringInRules(game.lowball, stakes) : [RULE_STUD_BLINDS]
  return [studDealRule(stud), RULE_NO_BOARD, studRoundsRule(stud), RULE_OWN_FIVE, ...order]
}

function drawRules(draws: number, hole: number, turnSeconds: number | null): string[] {
  return [drawCountRule(draws), drawOrderRule(hole), drawTimeRule(turnSeconds), RULE_DRAW_ALLIN, RULE_DRAW_DECK]
}

// Бадуги (#401, Р-147) — после lowballHint: что, если четырёх разных нет, на примере, и чья рука сильнее. Те же строки —
// в справке; пример сверяет с оценкой руки тест
export const RULE_BADUGI_EXTRA = 'Повторился ранг или масть — лишняя карта не в счёт: A♠ 2♠ 3♥ 4♦ — три карты 4-3-A, двойка лишняя'
export const RULE_BADUGI_COMPARE = 'Больше карт в счёт — рука сильнее: любые четыре бьют любые три. Поровну — сравнивают от старшей карты вниз, чья младше — та и лучше'

// Стол холдема: флоп, тёрн, ривер. Кругов стола больше — пятые торги
const HOLDEM_BOARD = [3, 1, 1]
const HOLDEM_ROUNDS = HOLDEM_BOARD.length

// Бомб-пот (#339, Р-126) — последней строкой у любой игры стола; у холдема без лимита карточка есть, когда он включён
export function gameRules(settings: Settings): GameRules | null {
  const rules = gameOnly(settings)
  const bomb = settings.bombPot && settings.format !== 'tournament' ? [bombPotRule(settings.bombPot)] : []
  if (bomb.length === 0) return rules
  return rules ? { ...rules, lines: [...rules.lines, ...bomb] } : { title: 'Холдем', lines: bomb }
}

function gameOnly(settings: Settings): GameRules | null {
  // bb — для строки фикс-лимита; в турнире блайнды растут — null, словами «BB» и «2 BB»
  const bb = settings.format === 'tournament' ? null : settings.bb
  const own = ownGameOf(settings)
  if (own) {
    // Готовая игра (#332) — её описание первой строкой, пока все поля как у неё (название — любое)
    const preset = ownPresetOf(own)
    const rules = ownRules(own, bb, settings.turnSeconds ?? null, bb === null ? null : bringInStakes(settings))
    if (!preset) return { title: own.name, lines: rules }
    // Описание «Badugi» (#401) — та же фраза, что lowballHint: дважды подряд её не пишем
    return { title: own.name, lines: [preset.about, ...rules.filter((line) => line !== lowballHint('badugi'))] }
  }
  if (settings.game === 'omaha') {
    return { title: 'Омаха', lines: [`${holeText(4)} на руках`, fromHandLine(2, false), ...limitLines(settings, bb)] }
  }
  if (settings.game === 'shortdeck') return { title: 'Шорт-дек', lines: [RULE_DECK_36, RULE_SHORT_ORDER, RULE_LOW_STRAIGHT_36] }
  // Холдем с фикс-лимитом (#334) — карточка с одной строкой лимита
  const limit = limitLines(settings, bb)
  return limit.length > 0 ? { title: 'Холдем', lines: limit } : null
}

// Строка лимита встроенной игры (#334): пот-лимит или фикс-лимит; без лимита — как в холдеме, строки нет
function limitLines(settings: Settings, bb: number | null): string[] {
  const limit = limitFor(settings)
  return limit === 'pot' ? [RULE_POT] : limit === 'fixed' ? [RULE_FIXED(bb)] : []
}

// Своя игра: только то, что не как в холдеме; число мест — всегда (оно от карт игры). bb — для строки фикс-лимита
// (в турнире — null), turnSeconds — для времени обмена, stakes — для bring-in (в турнире — null)
function ownRules(game: OwnGame, bb: number | null, turnSeconds: number | null, stakes: BringInStakes | null): string[] {
  const up = upOf(game)
  const lines: string[] = []
  // У стада (#396) карты на руках — раскладкой, ниже
  if (game.stud === undefined && (game.hole !== 2 || up > 0)) {
    lines.push(`${holeText(game.hole)} на руках${up > 0 ? `, ${openText(up)} — ${up === 1 ? 'её' : 'их'} видят все` : ''}`)
  }
  // «Любые» из двух карт — как в холдеме; из большего числа — сказать
  const noBoard = ownKindOf(game) !== 'board'
  // Бадуги (#401) — рука не из пяти карт: как её считать — до обмена, на телефоне это видно без прокрутки
  if (game.lowball === 'badugi') lines.push(lowballHint('badugi'), RULE_BADUGI_EXTRA, RULE_BADUGI_COMPARE)
  if (game.stud !== undefined) lines.push(...studRules(game, game.stud, stakes))
  else if (game.draw !== undefined) lines.push(RULE_NO_BOARD, ...drawRules(game.draw, game.hole, turnSeconds))
  else if (noBoard) lines.push(RULE_NO_BOARD, betRoundsText(betRoundsOf(game)), RULE_OWN_FIVE)
  else if (game.fromHand !== 'any') lines.push(fromHandLine(game.fromHand, game.fromHand === 2))
  else if (game.hole !== 2) lines.push(`Рука — ${fromHandText('any')} и стола`)
  // Карта стола с руками — не больше одной (OWN_PRE_BOARD_MAX)
  if (preBoardOf(game) > 0) lines.push(RULE_PRE_BOARD)
  if (!noBoard && game.board.join('-') !== HOLDEM_BOARD.join('-')) lines.push(boardLine(game.board))
  if (boardsOfOwn(game) > 1) lines.push(boardsRule(boardsOfOwn(game)))
  if (game.deck === 36) lines.push(RULE_DECK_36, RULE_LOW_STRAIGHT_36)
  if (game.order === 'shortdeck') lines.push(RULE_SHORT_ORDER)
  if (game.limit === 'pot') lines.push(RULE_POT)
  if (game.limit === 'fixed') lines.push(RULE_FIXED(bb))
  if (game.hiLo) lines.push(hiLoRule(lowChoiceOf(game)))
  // Лоуболл (#398, Р-140): кто берёт банк — теми же словами, что подпись в редакторе
  if (game.lowball && game.lowball !== 'badugi') lines.push(lowballHint(game.lowball))
  // Открыть свои карты (#341, Р-127) — теми же словами, что подписи в редакторе
  if (game.reveal) lines.push(revealHint(game.reveal, noBoard))
  if (game.flipAny) lines.push(OWN_FLIP_ANY_HINT)
  // Сброс (#389, Р-138) — так же
  if (game.discard) lines.push(discardHint(game.discard, noBoard))
  lines.push(ownSeatsLine(game))
  return lines
}

// «Рука — ровно 2 из руки и 3 со стола, как в омахе»
function fromHandLine(n: number, likeOmaha: boolean): string {
  return `Рука — ${fromHandText(n)} и ${5 - n} со стола${likeOmaha ? ', как в омахе' : ''}`
}

// «Стол: после раздачи — 2 карты, затем 2 и 1»; один круг — «…, других кругов нет».
// Круг без карт (#335, Р-124) — словами: «3 карты, затем торги без новых карт, затем 2»; первым — «ещё торги без карт».
// Пятые торги (#399) — теми же словами, что круг за столом: «…, затем 1 и 1, пятый круг — торги без новых карт»
function boardLine(board: number[]): string {
  if (board.length > HOLDEM_ROUNDS) {
    const fifth = board[HOLDEM_ROUNDS]
    return `${boardLine(board.slice(0, HOLDEM_ROUNDS))}, пятый круг — ${fifth === 0 ? 'торги без новых карт' : holeText(fifth)}`
  }
  if (board.includes(0)) {
    let counted = false
    const parts = board.map((n, i) => {
      if (n === 0) return i === 0 ? 'ещё торги без карт' : 'торги без новых карт'
      const text = counted ? String(n) : holeText(n)
      counted = true
      return text
    })
    return `Стол: после раздачи — ${parts.join(', затем ')}`
  }
  const [first, ...rest] = board
  const after = rest.length > 0 ? `затем ${rest.join(' и ')}` : 'других кругов нет'
  return `Стол: после раздачи — ${holeText(first)}, ${after}`
}

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
