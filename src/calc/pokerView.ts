// Экран стола: что показать каждому по состоянию стола. Правил не держит — только читает
// стол (src/poker/) и решает, какие кнопки показать и с какими суммами; отказ всё равно
// скажет сервер. Время — параметром now, как у стола
import {
  BADUGI_HOLE,
  BADUGI_NAMES,
  bestHand,
  bestLow,
  combinations,
  compareHands,
  compareLows,
  type Card,
  type HandResult as Strength,
  type LowResult,
} from '../poker/cards'
import { closedOf } from '../poker/cardPick'
import { splitFives, splitLines, splitText, withLow } from './hiLoView'
import { isBringIn } from '../poker/bringIn'
import { boardsOf, discardAhead, hasDiscard, noBoardGame, publicCards, studOf, type GameDef, type GameRound } from '../poker/game'
import { formatDate } from '../dates'
import { ALL_STREETS, bringInDue, discardWaits, FIXED_CAP, fixedCapped, fixedTarget, HOLDEM_STREETS, pickWaits, potLimit, type Hand, type HandLogEntry, type Stage, type Street } from '../poker/hand'
import { HUD_FEW_HANDS, type HudCounts } from '../poker/hud'
import { buildPots } from '../poker/pots'
import { handFor, hiddenOwner, hiddenWinner, type HistoryHand } from '../poker/history'
import {
  addonRefusal,
  bankOf,
  blindsNow,
  bombDue,
  dealProposeError,
  buttonDrawers,
  dealtNext,
  hiddenOf,
  HOST_TAKEOVER_MS,
  ownGameOf,
  returnOwesBB,
  straddleMarkable,
  straddleOptional,
  waitingRebuy,
  type AutoStart,
  type Settings,
  type HandRecord, type HandResult, type TableState } from '../poker/table'
import { allInOdds } from './allInOdds'
import { bombBadge, bombMoves, bombStreet } from './bombPot'
import { bringInHead, bringInLine, bringInPlayer, bringInStakes, completionOf } from './bringInView'
import { coolerOf, type Cooler } from './cooler'
import { preflopSpecial, riverSpecial, type SpecialHand } from './specialHand'
import { handBlinds as tableBlinds, type SavedHand } from './evenings'
import { handMoney, handNet, handPositions, positionLabels, type HandMoney } from './handResult'
import { isOwnGameId } from '../poker/ownGame'
import { limitText } from './ownGameForm'
import { drawMark, drawRoundLabel, drawsOf, drawStageLabel } from './drawView'
import { BOARD_AT, boardAtOf, handText, heroCards, noNewCards, streetOpen } from './handText'
import { boardTag, gameBoards, runBoards, runView, type RunBoardView } from './pokerRuns'
import { pickView } from './pokerPick'
import { MUCK_DECIDING_NOTE, muckDeciding } from './pokerMuck'
import { handReveals, recordReveals, streetMoves, type RevealSource } from './pokerFlip'
import { handDealt, recordDealt, showedOwn, type StreetDealt } from './studStreets'
import {
  addonTaken,
  breakLeft,
  BREAK_MORE_MS,
  breakUntil,
  buildLevels,
  clockAt,
  dealShares,
  defaultPrizes,
  lateRegLevels,
  lateRegOpen,
  payouts,
  prizeAmounts,
  prizePool,
  rebuyLeft,
  rebuyOpen,
  standings,
  type AddonSettings,
  type BreakSettings,
  type Level,
} from '../poker/tournament'
import { formatNumber, formatTenths, stackText } from './format'
import type { BetSpot } from './pokerLayout'
import { PRE_RERAISE, QUICK_BETS_DEFAULT, quickRaises, type QuickBets } from './quickBets'

const NBSP = ' '

// Отметка «Страддл в мою раздачу UTG» стола (#377, #378): см. TableView.straddleMark
export type StraddleMark = 'utg' | 'chain' | 'restraddle'

export function straddleMarkOf(settings: Settings): StraddleMark | null {
  if (!straddleMarkable(settings)) return null
  if (!straddleOptional(settings)) return 'restraddle'
  return settings.restraddle ? 'chain' : 'utg'
}

// Страддл в строке над столом (#222, #378): «страддл 20», цепочка до четырёх звеньев — полностью, «страддл 20 → 40 →
// 80 → 160»; пять и больше — первое и последнее, «страддл 20 → … → 640», чтобы строка на телефоне не росла
export function straddleLine(links: number[]): string {
  const text = links.map((x) => formatNumber(x))
  const shown = text.length > 4 ? [text[0], '…', text[text.length - 1]] : text
  return `страддл ${shown.join(' → ')}`
}

export type SeatView = {
  // Карты у места (карты на телефонах): в раздаче — рубашки (null), открытые всем — лицом,
  // свои — тоже рубашкой: их видно, пока держишь палец (myCards); между раздачами — открытые
  // на вскрытии и показанные. Нет карт — null
  cards: (Card | null)[] | null
  handName: string | null // между раздачами — что было у дошедшего до вскрытия
  best: Card[] | null // между раздачами у победителя банка на вскрытии — лучшая пятёрка (#96); иначе null
  id: string
  seat: number // номер места за столом, 0…maxSeats−1
  name: string
  chips: number // стек сейчас: в раздаче — без поставленного
  bet: number // ставка на этой улице
  isMe: boolean
  isHost: boolean
  button: boolean
  position: string | null // подпись позиции в раздаче: «BTN», «SB», «BB», «UTG» … «CO»; не сдан — null
  toAct: boolean
  inHand: boolean // сдан в этой раздаче
  folded: boolean
  allIn: boolean
  online: boolean
  sittingOut: boolean // кэш — пропускает раздачи; турнир (#323) — отошёл: сдают, ходы за него сами
  // Кэш (#323): отметил «Отойду перед своим BB» (sitOutBB), пропускает до своего BB (waitBB), в следующей раздаче ставит
  // BB вслепую (postBB); у турнира — false
  sitOutBB: boolean
  waitBB: boolean
  postBB: boolean
  // Отметил «Страддл в мою раздачу UTG» (#377, стол «по желанию»); нет — false
  straddleNext: boolean
  outMark: string | null // пометка у места: «пропуск», «ждёт BB» (кэш), «отошёл» (турнир); играет — null
  turnLeft: number | null // чей ход и таймер идёт — сколько секунд осталось
  turnBank: boolean // чей ход, и идёт его запас (#223): turnLeft — секунды запаса; чужой запас, пока не тратится, не виден
  place: number | null // турнир: место выбывшего, а когда окончен — у всех; иначе null
  hud: HudView | null // HUD вечера (#79): раздач ещё не было или HUD чужой при «только свою» — null
  tag?: string // подпись под именем: стиль бота за столом против ботов (#139); у остальных столов поля нет
  // «Перемешать места» (#316): между раздачами после розыгрыша — карта розыгрыша у места; нет — null
  draw: Card | null
  // Дро (#400): ответ на обмене — «сменил 2», «не менял», до конца следующего круга торгов (drawMark); нет — null.
  // Чей черёд менять — toAct и turnLeft, как у хода
  swapped: string | null
  // Стад с bring-in (#403): обязан начать раздачу — метка «bring-in» на месте подписи позиции до конца первого круга
  bringIn: boolean
}

// HUD вечера (#79): проценты — целые; null — не было случая (ATS, CB). AF — «1,5», «∞» (коллов нет,
// а рейзы были) или «—» (ни того, ни другого)
export type HudView = {
  hands: number
  few: boolean // меньше HUD_FEW_HANDS раздач — «мало раздач»
  vpip: number
  pfr: number
  af: string
  ats: number | null
  cb: number | null
  // #241: null — случаев не было (и у HUD от старого сервера, без этих счётчиков) — «—»
  threeBet: number | null
  foldTo3Bet: number | null
  wtsd: number | null
  wsd: number | null
  bb100: string | null // «+12,5», «−3,0»; раздач с итогом не было — null
  read?: string // стол с ботами (#240): как сильные боты читают этого игрока — «первое чтение»; у остальных столов поля нет
}

// Турнир (#78): уровень, отсчёт до следующего, фонд и призы, ребай
export type TournamentView = {
  started: boolean // «Начать турнир» нажат
  ended: boolean // остался один с фишками и ребай закрыт, или ведущий закончил турнир
  level: number // номер уровня, с 1
  blinds: Level // блайнды и анте уровня
  next: Level | null // следующего уровня; последний — null
  nextLeft: number | null // мс до следующего уровня (не начат — весь уровень); последний — null
  stopped: boolean // часы стоят: «Перерыв»
  // Перерыв по расписанию (#357): каждые every минут игры на minutes минут — или null, без него
  breaks: BreakSettings | null
  breakLeft: number | null // мс до следующего перерыва по расписанию, пока часы идут; иначе null
  breakUntil: number | null // идёт перерыв по расписанию — когда кончится (время сервера); иначе null
  breakEndLeft: number | null // идёт перерыв по расписанию — мс до его конца (отсчёт в карточке); иначе null
  buyIn: number // ₽
  pool: number // призовой фонд, ₽: все бай-ины и аддоны
  addon: AddonSettings | null // аддон (#358): цена, ₽, и фишки — или null, без него
  canAddon: boolean // мне — «Аддон» сейчас: перерыв, раздачи нет, у меня фишки, ещё не брал
  addonTaken: boolean // я уже брал аддон
  prizes: { place: number; pct: number; amount: number }[] // до начала — по нынешнему числу игроков
  prizesOwn: boolean // ведущий задал свои проценты
  rebuyLevels: number // ребай до конца этого уровня; 0 — без ребая
  rebuyOpen: boolean
  lateRegLevels: number // поздняя регистрация (#312) до конца этого уровня; 0 — без неё
  lateRegOpen: boolean // новый игрок ещё может сесть в идущий турнир
  canRebuy: boolean // мне — «Ребай»: я выбыл, а ребай открыт
  waiting: boolean // «Ждём ребай» (#94): с фишками один, ребай открыт — раздачи нет
  waitLeft: number | null // ждём ребай — мс до его закрытия по часам; не закроется сам — null
  canEnd: boolean // мне, ведущему: «Закончить турнир» — пока ждём ребай
  results: { place: number; id: string; name: string; out: boolean; prize: number }[] // места по порядку
  deal: DealView // сделка поровну (#359)
}

// Доля участника сделки, ₽
export type DealShare = { id: string; name: string; amount: number }

// Сделка поровну на экране (#359, Р-129)
export type DealView = {
  canPropose: boolean // мне — «Предложить сделку» сейчас
  // Если поделить сейчас: k с фишками и доля каждого, по стеку сверху; турнир не идёт, с фишками меньше двоих,
  // идёт голосование или сделка уже была — null
  preview: { k: number; shares: DealShare[] } | null
  // Идёт голосование: кто предложил (mine — я), доли, секунд осталось, мой ответ (null — нет), могу ли отвечать
  // (я участник), могу ли отменить (предложивший или ведущий), кого ждём
  vote: {
    by: string
    mine: boolean
    shares: DealShare[]
    left: number
    answer: boolean | null
    canAnswer: boolean
    canCancel: boolean
    waiting: string[]
  } | null
  // Итог: сделка состоялась — доли; сделки нет — кто отказался (null — не ответили в срок). Нечего сказать — null
  result: { done: true; shares: DealShare[] } | { done: false; refusedBy: string | null } | null
}

export type PotView = { label: string; amount: number; eligible: { id: string; name: string }[] }

export type RaiseView = {
  label: 'Ставка' | 'Рейз'
  min: number // до какой ставки улицы — не меньше
  max: number // и не больше: олл-ин, а в пот-лимите — не больше банка
  allIn: boolean // max — это олл-ин
  potLimit: number | null // пот-лимит (#80): «Не больше банка: N» — до этой ставки; без лимита — null
  quick: { label: string; to: number }[]
  spot: BetSpot // для ползунка (Р-69): ставка круга, банк после колла, ББ, до флопа — быстрые суммы
}

// Кнопки хода. Не мой ход — те же кнопки, но неактивны (myTurn)
export type ActionsView = {
  myTurn: boolean
  check: boolean // можно чек; иначе — колл
  call: number // сколько доставить на колл (0 — колла нет)
  raise: RaiseView | null // нельзя (не хватает на минимум или торги не открыты) — null
  allIn: number | null // олл-ин до этой ставки; null — нельзя
  // Фикс-лимит (#333): строка под кнопками — сколько повышений ещё можно; рейз тогда — ровно одна сумма
  // (raise.min = raise.max), без ползунка и быстрых сумм. Не фикс-лимит — поля нет
  fixed?: string
  // Ход плательщика bring-in (#403): «Пас», «Чек» и «Колл» не показывать — он обязан начать. amount — «Bring-in 5»
  // (allIn — фишек не больше: «Bring-in 3 — олл-ин», других кнопок нет); null — bring-in и есть полная ставка, осталась
  // одна «Ставка 1». Полная ставка — raise, фишек между ними — allIn. Не его ход и другая игра — поля нет
  bringIn?: { amount: number | null; allIn: boolean }
}

export type TableView = {
  seats: SeatView[]
  me: SeatView | null
  maxSeats: number // «Мест за столом»: точки у стола — на все места
  freeSeats: number[] // между раздачами — свободные места по номерам, на них можно пересесть (#98); в раздаче — пусто
  isHost: boolean
  hostName: string
  stage: Stage | null // null — между раздачами
  stageLabel: string
  handNumber: number
  pot: number // всё в банке, со ставками этой улицы
  pots: PotView[] // основной и побочные; во время торгов — только когда кто-то олл-ин
  toActName: string | null
  actions: ActionsView | null // null — я не в раздаче
  canStart: boolean // ведущему: можно начать раздачу
  // Кэш (#323): я пропускаю, и вернуться — с выбором «Поставить BB и играть» или «Ждать свой BB» (returnOwesBB)
  backOwesBB: boolean
  canTakeHost: boolean // ведущий вне сети дольше минуты — можно взять ведение
  rebuyRequests: { playerId: string; name: string; amount: number }[]
  myRebuy: number | null // мой запрос на докуп ждёт ведущего
  phoneCards: boolean // карты на телефонах: банки раздаются сами
  board: Card[] // общие карты; между раздачами — прошлой раздачи
  // Между раздачами после вскрытия — карты стола из пятёрок победителей: их подсветить, остальные приглушить; иначе null
  boardWin: Card[] | null
  // Между раздачами, когда прошлую прогнали несколько раз (#167), — все борды друг под другом, у каждого свой
  // победитель (board — первый из них); иначе null
  runs: RunBoardView[] | null
  // Во время раздачи игры с несколькими бордами (#337, Р-125) — карты каждого борда по порядку (board — первый);
  // один борд и между раздачами — null (после раздачи борды — в runs)
  boards: Card[][] | null
  // Между раздачами, когда прошлая кончилась пасом до ривера (#297, Р-112), — карты стола, что вышли бы: «Докрутить»
  // показывает их после board с пометкой «докрутка», каждый у себя; иначе (и в раздаче, и после вскрытия) — null
  runout: Card[] | null
  myCards: Card[] | null // мои закрытые и открытые карты в раздаче — для «Подглядеть»
  // Моя лучшая комбинация сейчас (#105) — с флопа (без общих карт, #391, — сразу), пока я в раздаче и не спасовал: «Пара, дамы».
  // Видна только вместе с открытыми картами — это решает экран. Префлоп, пас, живые карты — null
  // Борды игры (#337) — по каждому борду коротко (shortHand): «Б1: пара A · Б2: флеш»; полные названия пяти бордов
  // под картами места не помещаются. Сброс впереди (#388) — лучшая из тех, что останутся после него
  myHand: string | null
  // После раздачи — взял банк без вскрытия (won) или сбросил (#278): что можно показать
  canShow: { cards: Card[]; shown: boolean[]; won: boolean } | null
  paused: boolean // «Перерыв»
  turnLeft: number | null // секунд на ход у того, чей ход; таймера нет — null
  turnBank: boolean // у того, чей ход, идёт запас (#223): turnLeft — секунды запаса
  // Мой запас (#223), секунд, без идущего хода; за столом запаса нет или я не за столом — null
  myBank: number | null
  nextHandLeft: number | null // секунд до раздачи «сама»; не начнётся сама — null
  ante: number // анте с каждого: в раздаче — её, между раздачами — следующей; 0 — нет
  // Страддл (#222): суммы звеньев цепочки по порядку (рестраддл, #378) — в раздаче её, по записям журнала (у UTG не
  // хватило — пусто); между раздачами — [2 ББ] следующей, если он у стола обязательный (остальные звенья заранее не
  // известны); по желанию (#377) и нет — пусто
  straddle: number[]
  // Можно отмечать «Страддл в мою раздачу UTG» (#377, Р-135): кэш и стол «по желанию» или обязательный с рестраддлом
  // (#378). По нему экраны показывают кнопку у игрока и у ведущего в управлении столом
  canStraddle: boolean
  // Какая отметка (#378): 'utg' — по желанию без рестраддла; 'chain' — по желанию с рестраддлом (и на страддл UTG, и на
  // звенья); 'restraddle' — обязательный с рестраддлом (только на звенья 2 и дальше); отмечать нельзя — null
  straddleMark: StraddleMark | null
  bb: number // большой блайнд: в раздаче — её, между раздачами — следующей; для показа сумм в ББ (Р-62)
  tournament: TournamentView | null // кэш — null
  cooler: Cooler | null // между раздачами — кулер прошлой (#262, coolerOf): у мест победителя и проигравшего; иначе null
  // Особая рука (#295, specialHand): на префлопе — мои AA, KK, AK в холдеме (own); между раздачами — стрит-флеш
  // прошлой на ривере (riverSpecial); иначе null. Стол на одном телефоне — только открытые на вскрытии
  special: SpecialHand | null
  // «Перемешать места» (#316): розыгрыш кнопки до начала раздачи — когда (at, по нему анимация) и у кого старшая;
  // не было или раздача началась — null
  draw: { at: number; button: string } | null
  canShuffle: boolean // мне, ведущему: можно «Перемешать места» — между раздачами, турнир не начат, играют двое и больше
  // Бомб-пот (#339, Р-126): в его раздаче — плашка над столом «Бомб-пот · все по 2 ББ · 2 борда»; иначе null
  bomb: string | null
  // Следующая раздача — бомб-пот (#339): ведущий отметил или пришёл черёд «каждые N»; строка у всех за столом
  bombNext: boolean
  // Мне, ведущему: кнопка «Бомб-пот в следующей раздаче» — бомб-пот у стола включён; true — отмечено ведущим.
  // Не ведущий или бомб-пота у стола нет — null
  bombMark: boolean | null
  // Стад (#395): идёт его раздача или прошлая была его — всего карт у каждого (cards) и сколько из них сдают до первых
  // торгов (first); места и карты у стола — своей раскладки. Другая игра — null
  stud: { cards: number; first: number } | null
  // Идёт стад с bring-in (#403) — блайндов нет: строка вместо них, «Анте 2 · bring-in 5 · ставки 10/20» (в раздаче — её,
  // между раздачами — следующей). «Отойду перед своим BB», «Ждать свой BB» и страддла за такой игрой нет. Другая — null
  bringIn: string | null
}

export const STAGE_LABELS: Record<Stage, string> = {
  preflop: 'Префлоп',
  flop: 'Флоп',
  turn: 'Тёрн',
  river: 'Ривер',
  fifth: 'Пятый круг',
  showdown: 'Торги закрыты',
}

// Круги игры без общих карт (#391): флопа и тёрна нет — по номеру, и без приписки «без карт»
const ROUND_LABELS = ['Первый круг', 'Второй круг', 'Третий круг', 'Четвёртый круг', 'Пятый круг']

// Подпись круга — одна на центр стола, «Ход раздачи», историю и прошлую раздачу; дро (#400) — «До обмена», «После обмена»;
// стад (#395) — по числу карт на руках, как принято: «3-я улица»
export function streetLabel(street: Street,game: { rounds?: GameRound[] } | null | undefined): string {
  const draws = drawsOf(game)
  if (draws > 0) return drawRoundLabel(ALL_STREETS.indexOf(street), draws)
  const stud = studOf(game)
  if (stud) return `${stud.counts[ALL_STREETS.indexOf(street)]}-я улица`
  return noBoardGame(game) ? ROUND_LABELS[ALL_STREETS.indexOf(street)] : STAGE_LABELS[street]
}

// Подписи круга своей игры без новых карт стола (#335, Р-124): за столом — «Тёрн — торги без карт», в ходе раздачи
// и истории — «Тёрн — без новых карт»
export const NO_CARDS_STAGE = 'торги без карт'
export const NO_CARDS_STREET = 'без новых карт'

// Пауза сброса при ва-банке (#388): торги закрыты, но раздача ждёт не вскрытия, а выбора
export const DISCARD_STAGE = 'Сброс'

// Круг раздачи за столом; круг своей игры без новых карт стола (Р-124) — с NO_CARDS_STAGE; без общих карт (#391) —
// по номеру
function stageLabelOf(hand: Hand): string {
  if (discardWaits(hand)) return DISCARD_STAGE
  const draw = drawStageLabel(hand)
  if (draw) return draw
  const rounds = hand.cards?.game.rounds
  const label = STAGE_LABELS[hand.stage]
  if (!rounds || hand.stage === 'showdown') return label
  if (noBoardGame(hand.cards?.game)) return streetLabel(hand.stage, hand.cards?.game)
  const streets = rounds.map((r) => r.street)
  const i = streets.indexOf(hand.stage)
  return i >= 0 && noNewCards(streets, boardAtOf(rounds), i) ? `${label} — ${NO_CARDS_STAGE}` : label
}

// now — время сервера (телефон поправляет свои часы по присланному с столом, useRoom);
// bets — свои быстрые ставки этого телефона (Р-62)
export function tableView(table: TableState, meId: string, now: number, bets: QuickBets = QUICK_BETS_DEFAULT): TableView {
  const hand = table.hand
  const turn = table.turn
  const turnLeft = hand && turn && hand.toAct !== -1 ? secondsLeft(turn.deadline, now) : null
  // Запас (#223): время на ход вышло — срок хода продлён до конца запаса, отсчёт тот же
  const turnBank = turnLeft !== null && turn?.bank !== undefined
  const names = new Map(table.players.map((p) => [p.id, p.name]))
  const nameOf = (id: string) => names.get(id) ?? 'Ушёл'
  const host = table.players.find((p) => p.id === table.hostId)
  // Стад с bring-in (#397) — ход не от кнопки: позиций у мест нет
  const positions = hand && !isBringIn(hand.cards?.game) ? positionLabels(hand.seats.length) : null
  const cards = hand?.cards
  const record = hand ? undefined : table.lastHand?.record // прошлая раздача — пока новой нет
  const fives = hand ? new Map<string, Card[]>() : winningFives(table)
  const tournament = tournamentView(table, meId, now)
  // Место у места за столом: у выбывших, а когда турнир окончен — у всех
  const places = new Map((tournament?.results ?? []).filter((r) => r.out || tournament?.ended).map((r) => [r.id, r.place]))
  const draw = hand ? null : (table.seatDraw ?? null)
  // Обмен (#400): место того, чей черёд, — как при ходе, с его отсчётом
  const pick = table.cardPick
  const swap = hand && pick?.kind === 'draw' && pick.hand === hand.number ? pick : null
  // Кого сдадут (#323): в турнире — и отошедших; «Перемешать места» — кому карта розыгрыша (buttonDrawers)
  const dealt = dealtNext(table).length
  const playing = buttonDrawers(table).length
  // Стад с bring-in (#403): блайндов нет — свои слова вместо них
  const noBlinds = isBringIn(ownGameOf(table.settings))
  const blinds = hand ?? tournament?.blinds ?? table.settings
  const payer = hand ? bringInPlayer(hand) : null

  const seats: SeatView[] = [...table.players]
    .sort((a, b) => a.seat - b.seat)
    .map((p) => {
      const index = hand ? hand.seats.findIndex((s) => s.id === p.id) : -1
      const s = hand && index !== -1 ? hand.seats[index] : null
      return {
        cards: cards ? (s && !s.folded ? publicCards(cards, p.id) : null) : seatShown(record, p.id),
        // Прогнали несколько раз (#167) — у каждого борда своя рука: подписи — у бордов, не у мест
        // Хай/лоу (#227) — старшая рука и лоу: «Тройка, короли · лоу 7-4-3-2-A»
        // Сбросил без показа (#279) — у места ни карт, ни руки, и у себя тоже: свои — в «Показать»
        handName: record?.runs || muckNote(record, p.id) ? null : withLow(record?.hands[p.id] ?? null, record?.lows?.[p.id]),
        best: fives.get(p.id) ?? null,
        id: p.id,
        seat: p.seat,
        name: p.name,
        chips: s ? s.chips : p.chips,
        bet: s ? s.bet : 0,
        isMe: p.id === meId,
        isHost: p.id === table.hostId,
        // Между раздачами после розыгрыша (#316) — у вытянувшего старшую: с неё начнётся следующая
        button: hand ? index === hand.button : draw ? draw.button === p.id : table.buttonSeat === p.seat,
        position: hand && positions && index !== -1 ? positions[(index - hand.button + positions.length) % positions.length] : null,
        toAct: hand !== null && index !== -1 && (index === hand.toAct || swap?.turn === p.id),
        inHand: s !== null,
        folded: s?.folded ?? false,
        allIn: s?.allIn ?? false,
        online: p.online,
        sittingOut: p.sittingOut,
        sitOutBB: p.sitOutBB === true,
        waitBB: p.waitBB === true,
        postBB: p.postBB === true,
        straddleNext: p.straddleNext === true,
        outMark: !p.sittingOut ? null : table.settings.format === 'tournament' ? 'отошёл' : p.waitBB && !noBlinds ? 'ждёт BB' : 'пропуск',
        turnLeft: swap?.turn === p.id ? secondsLeft(swap.deadline, now) : hand !== null && index !== -1 && index === hand.toAct ? turnLeft : null,
        turnBank: hand !== null && index !== -1 && index === hand.toAct && turnBank,
        place: places.get(p.id) ?? null,
        hud: table.settings.publicHud || p.id === meId ? hudView(table, p.id) : null,
        draw: draw?.cards[p.id] ?? null,
        swapped: s && hand ? drawMark(hand, p.id) : null,
        bringIn: payer === p.id,
      }
    })
  const me = seats.find((s) => s.isMe) ?? null
  const isHost = meId === table.hostId
  const myHole = cards?.hole[meId]
  const myCards = myHole && myHole.length > 0 && myHole.every((c) => c !== null) ? (myHole as Card[]) : null
  const mySeat = hand?.seats.find((s) => s.id === meId)
  // Правило руки — варианта раздачи (омаха — ровно две из руки, шорт-дек — свой порядок). Своя игра (#224):
  // «ровно N из руки» — со стола нужно 5 − N, а первый круг стола может быть меньше трёх карт
  const fromHand = cards?.game.variant.fromHand
  const boardNeed = Math.max(3, typeof fromHand === 'number' ? 5 - fromHand : 0)
  // Хай/лоу (#227) — и мой лоу: «Флеш, старший туз · лоу 7-5-3-2-A»
  // Сброс впереди (#388) — лучшая из тех, что останутся после него (keptCards, bestKept)
  const kept = cards && myCards ? keptCards(table, meId, myCards) : []
  const handOn = (board: Card[]) => {
    if (!cards || !myCards) return null
    const { hand: best, low } = bestKept(cards.game, kept, board)
    return withLow(best.name, low?.name)
  }
  // Бордов несколько (#337) — по каждому, коротко: «Б1: пара A · Б2: флеш»; хай/лоу — «Б1: пара A, лоу 7»
  const liveBoards = cards && boardsOf(cards) > 1 && cards.boards ? cards.boards : null
  const onBoard = (board: Card[]) => {
    if (!cards || !myCards) return ''
    const { hand: best, low } = bestKept(cards.game, kept, board)
    return `${shortHand(best, cards.game.variant.lowball !== undefined)}${low ? `, ${shortLow(low)}` : ''}`
  }
  // Без общих карт (#391) — сразу, как своих карт пять (сброс впереди — пять останется и после него); бадуги (#394) —
  // четыре: рука там короче. Стад (#395) — так же: пока на руках меньше пяти, подписи нет
  const ownNeed = cards?.game.variant.lowball === 'badugi' ? BADUGI_HOLE : 5
  const handReady = cards ? (noBoardGame(cards.game) ? kept.every((own) => own.length >= ownNeed) : cards.board.length >= boardNeed) : false
  const myHand =
    cards && myCards && mySeat && !mySeat.folded && handReady
      ? liveBoards
        ? liveBoards.map((b, k) => `${boardTag(k)}: ${onBoard(b)}`).join(' · ')
        : handOn(cards.board)
      : null
  // «Мак по выбору» (#286): пока решаю — не «Показать» после раздачи, а кнопки паузы (muckView)
  const hidden = muckDeciding(table).includes(meId) ? null : (hiddenOf(record)[meId] ?? null)
  const maxSeats = table.settings.maxSeats
  const taken = new Set(table.players.map((p) => p.seat))
  const stud = studOf(cards?.game ?? record?.game)

  return {
    seats,
    me,
    maxSeats,
    freeSeats: hand ? [] : Array.from({ length: maxSeats }, (_, k) => k).filter((k) => !taken.has(k)),
    isHost,
    hostName: host?.name ?? '',
    stage: hand?.stage ?? null,
    stageLabel: hand ? stageLabelOf(hand) : table.paused ? 'Перерыв' : 'Между раздачами',
    handNumber: hand?.number ?? table.handCount,
    pot: hand ? hand.seats.reduce((sum, s) => sum + s.committed, 0) : 0,
    pots: hand ? potsView(table, nameOf) : [],
    toActName: hand && hand.toAct !== -1 ? nameOf(hand.seats[hand.toAct].id) : null,
    actions: actionsView(table, meId, bets),
    canStart: isHost && !hand && !table.muckVote && !tournament?.ended && dealt >= 2,
    backOwesBB: returnOwesBB(table, meId),
    canTakeHost:
      !isHost && host !== undefined && !host.online && now - (host.offlineSince ?? now) > HOST_TAKEOVER_MS,
    rebuyRequests: table.rebuyRequests.map((r) => ({ ...r, name: nameOf(r.playerId) })),
    myRebuy: table.rebuyRequests.find((r) => r.playerId === meId)?.amount ?? null,
    phoneCards: table.settings.cards === 'phones',
    board: cards?.board ?? record?.board ?? [],
    boardWin: record && fives.size > 0 ? record.board.filter((c) => [...fives.values()].some((five) => five.includes(c))) : null,
    runs: runBoards(record, potLabels(table.lastHand?.pots.length ?? 0)),
    boards: liveBoards,
    runout: runoutOf(table),
    myCards,
    myHand,
    canShow:
      hidden && record
        ? {
            cards: hidden,
            shown: hidden.map((_, i) => Boolean(record.shown[meId]?.[i])),
            won: table.lastHand?.pots.some((p) => p.winners.includes(meId)) === true,
          }
        : null,
    paused: table.paused === true,
    turnLeft,
    turnBank,
    myBank: table.settings.timeBank && table.players.some((p) => p.id === meId) ? Math.ceil(bankOf(table, meId) / 1000) : null,
    nextHandLeft: !hand && typeof table.nextHandAt === 'number' ? secondsLeft(table.nextHandAt, now) : null,
    ante: hand ? (hand.ante ?? 0) : noBlinds ? bringInStakes(blinds).ante : (tournament?.blinds.ante ?? table.settings.ante ?? 0),
    straddle: hand
      ? hand.log.filter((e) => e.type === 'straddle').map((e) => e.bet)
      : table.settings.straddle === true && table.settings.format !== 'tournament' && !noBlinds
        ? [2 * table.settings.bb]
        : [],
    canStraddle: straddleMarkable(table.settings) && !noBlinds,
    straddleMark: straddleMarkOf(table.settings),
    bb: hand ? hand.bb : (tournament?.blinds.bb ?? table.settings.bb),
    tournament,
    // Борды игры (#337) — кулер и особая рука считают один борд: у таких раздач их нет (coolerOf, riverSpecial)
    cooler: !hand && table.lastHand ? coolerOf(table.lastHand) : null,
    special: hand ? preflopOf(cards?.game, hand.stage === 'preflop' && mySeat && !mySeat.folded ? myCards : null, meId) : riverSpecial(table.lastHand, meId),
    draw: draw ? { at: draw.at, button: draw.button } : null,
    canShuffle: isHost && !hand && !table.muckVote && !table.tournament && playing >= 2,
    bomb: hand?.bomb ? bombBadge(hand.bomb, hand.bb, !cards ? 1 : noBoardGame(cards.game) ? 0 : boardsOf(cards)) : null,
    bombNext: bombDue(table) !== null,
    bombMark: isHost && table.settings.bombPot && table.settings.format !== 'tournament' ? table.bombNext === true : null,
    stud: stud ? { cards: stud.counts[stud.counts.length - 1], first: stud.counts[0] } : null,
    bringIn: noBlinds ? bringInLine(bringInStakes(blinds)) : null,
  }
}

// Карты у места между раздачами — открытые в прошлой. Стад (#395): открытые карты спасовавшего ушли со стола ещё в
// раздаче и обратно не возвращаются — в записи они есть, у места — только если он сам показал закрытые
function seatShown(record: HandRecord | undefined, id: string): (Card | null)[] | null {
  const shown = record?.shown[id] ?? null
  if (!record || !shown || !studOf(record.game) || !record.log.some((e) => e.playerId === id && e.type === 'fold')) return shown
  return showedOwn(record, id) ? shown : null
}

// Какие руки у меня останутся (#388): сброса впереди нет — одна, мои карты; сброс впереди — все варианты без лишних
// закрытых, а когда я уже ответил на паузе — ровно выбранная
function keptCards(table: TableState, meId: string, mine: Card[]): Card[][] {
  const cards = table.hand?.cards
  const step = cards ? discardAhead(cards) : null
  if (!cards || !step) return [mine]
  const pick = table.cardPick
  const answer = pick?.kind === 'discard' && pick.hand === table.hand?.number ? pick.answers[meId] : undefined
  const gone = answer ? [answer] : combinations(closedOf(cards, meId), step.count)
  return gone.map((g) => mine.filter((_, i) => !g.includes(i)))
}

// Лучшая рука на борде из оставшихся вариантов; лоу хай/лоу — тех же карт: обещать хай и лоу из разных нельзя.
// Старшие равны — вариант с лоу получше
function bestKept(game: GameDef, kept: Card[][], board: Card[]): { hand: Strength; low: LowResult | null } {
  const all = kept.map((own) => ({ hand: bestHand(game.variant, own, board), low: game.hiLo ? bestLow(game.variant, own, board) : null }))
  return all.reduce((best, x) => {
    const d = compareHands(x.hand, best.hand)
    const lower = x.low !== null && (best.low === null || compareLows(x.low, best.low) > 0)
    return d > 0 || (d === 0 && lower) ? x : best
  })
}

// Рука коротко (#337) — у своих карт по каждому борду игры, где места на полные названия нет: «пара 8», «две пары», «тройка Q»,
// «стрит», «флеш», «фулл-хаус», «каре 9», «стрит-флеш», «роял-флеш», «старшая A»; лоуболл (#390) без пары — «лоу 8-6».
// Ранг — по карте (первая — главной группы), а не по value: у лоуболла там числа сравнения
const RANK_SHORT: Record<number, string> = { 14: 'A', 13: 'K', 12: 'Q', 11: 'J', 1: 'A' }
const rankShort = (r: number) => RANK_SHORT[r] ?? String(r)
const cardShort = (card: Card) => (card[0] === 'T' ? '10' : card[0])

export function shortHand(hand: Strength, lowball = false): string {
  const top = cardShort(hand.cards[0])
  switch (hand.category) {
    case 'straightFlush':
      return top === 'A' ? 'роял-флеш' : 'стрит-флеш'
    case 'quads':
      return `каре ${top}`
    case 'fullHouse':
      return 'фулл-хаус'
    case 'flush':
      return 'флеш'
    case 'straight':
      return 'стрит'
    case 'trips':
      return `тройка ${top}`
    case 'twoPair':
      return 'две пары'
    case 'pair':
      return `пара ${top}`
    case 'high':
      return lowball ? `лоу ${top}-${cardShort(hand.cards[1])}` : `старшая ${top}`
    case null: // бадуги (#394): комбинации нет, имя и так короткое — «три карты 7-4-2»
      return hand.name.charAt(0).toLowerCase() + hand.name.slice(1)
  }
}

// Имя руки у места — целиком, с переносом: у лоуболла (#390) и бадуги (#394) без последних карт рука непонятна;
// остальные — в строку
export function wholeHandName(name: string): boolean {
  return ['Лоу', ...BADUGI_NAMES].some((start) => name.startsWith(`${start} `))
}

// Лоу коротко (#337): старшая карта лоу — «лоу 7» (туз — «лоу A» не бывает: туз в лоу младший)
export function shortLow(low: LowResult): string {
  return `лоу ${rankShort(low.value[0])}`
}

// Докрутка прошлой раздачи (#297): только между раздачами, у записи с одним бордом
function runoutOf(table: TableState): Card[] | null {
  const last = table.lastHand
  if (table.hand || !last?.record || last.record.runs || !last.runout || last.runout.length === 0) return null
  return last.runout
}

// Мои AA, KK, AK на префлопе (#295) — особая рука только для меня; иначе null
function preflopOf(game: GameDef | undefined, mine: Card[] | null, meId: string): SpecialHand | null {
  const label = preflopSpecial(game, mine)
  return label ? { kind: 'preflop', playerId: meId, label, own: true } : null
}

// Турнир на экране: до «Начать турнир» — первый уровень целиком, призы по нынешнему числу игроков.
// now — время сервера: отсчёт до уровня не зависит от часов телефона
export function tournamentView(table: TableState, meId: string, now: number): TournamentView | null {
  const t = table.settings.tournament
  if (table.settings.format !== 'tournament' || !t) return null
  const clock = table.tournament ?? null
  const levels = buildLevels(t, table.settings.sb, table.settings.bb)
  const at = clock ? clockAt(t, clock, clock.endedAt ?? now) : { index: 0, msLeft: t.levelMinutes * 60_000 }
  const pcts = clock ? clock.prizes : (t.prizes ?? defaultPrizes(table.players.length))
  const pool = prizePool(table, t)
  const amounts = prizeAmounts(pool, pcts)
  const names = new Map<string, string>()
  for (const e of table.chipLog) if (e.kind === 'leave') names.set(e.playerId, e.name ?? 'Ушёл')
  for (const p of table.players) names.set(p.id, p.name)
  const open = clock !== null && rebuyOpen(t, clock, now)
  const ended = typeof clock?.endedAt === 'number'
  const waiting = waitingRebuy(table, now)
  const brk = clock ? breakUntil(clock) : null
  const won = payouts(table)
  return {
    started: clock !== null,
    ended,
    level: at.index + 1,
    blinds: clock ? blindsNow(table, clock.endedAt ?? now) : levels[0],
    next: at.msLeft === null ? null : levels[at.index + 1],
    nextLeft: ended ? null : at.msLeft,
    stopped: typeof clock?.pausedAt === 'number' && !ended,
    breaks: t.breaks ?? null,
    breakLeft: clock ? breakLeft(t, clock, now) : null,
    breakUntil: brk,
    breakEndLeft: brk === null ? null : Math.max(0, brk - now),
    buyIn: t.buyIn,
    pool,
    addon: t.addon ?? null,
    canAddon: table.players.some((p) => p.id === meId) && addonRefusal(table, meId) === null,
    addonTaken: addonTaken(table, meId),
    prizes: pcts.map((pct, i) => ({ place: i + 1, pct, amount: amounts[i] })),
    prizesOwn: t.prizes !== null,
    rebuyLevels: t.rebuyLevels,
    rebuyOpen: open,
    lateRegLevels: lateRegLevels(t),
    lateRegOpen: clock !== null && lateRegOpen(t, clock, now),
    canRebuy: open && (clock?.out.some((b) => b.playerId === meId) ?? false) && table.players.some((p) => p.id === meId),
    waiting,
    waitLeft: waiting && clock ? rebuyLeft(t, clock, now) : null,
    canEnd: waiting && meId === table.hostId,
    results: clock
      ? standings(table).map((s, i) => ({
          place: s.place,
          id: s.playerId,
          name: names.get(s.playerId) ?? 'Ушёл',
          out: s.out,
          prize: ended ? (won[i] ?? 0) : 0,
        }))
      : [],
    deal: dealView(table, meId, now, (id) => names.get(id) ?? 'Ушёл'),
  }
}

// Сделка на экране (#359): можно ли мне предложить, предпросмотр долей, идущее голосование и итог
function dealView(table: TableState, meId: string, now: number, nameOf: (id: string) => string): DealView {
  const shares = (players: string[], amounts: number[]): DealShare[] =>
    players.map((id, i) => ({ id, name: nameOf(id), amount: amounts[i] }))
  const clock = table.tournament
  const vote = table.dealVote ?? null
  const done = clock?.deal
  const seated = table.players.some((p) => p.id === meId)
  const split = !vote && !done && typeof clock?.endedAt !== 'number' ? dealShares(table) : null
  return {
    canPropose: seated && dealProposeError(table, meId, now) === null,
    preview: split ? { k: split.players.length, shares: shares(split.players, split.amounts) } : null,
    vote: vote
      ? {
          by: nameOf(vote.by),
          mine: vote.by === meId,
          shares: shares(vote.players, vote.amounts),
          left: Math.max(0, Math.ceil((vote.deadline - now) / 1000)),
          answer: Object.hasOwn(vote.answers, meId) ? vote.answers[meId] : null,
          canAnswer: vote.players.includes(meId),
          canCancel: meId === vote.by || meId === table.hostId,
          waiting: vote.players.filter((id) => !Object.hasOwn(vote.answers, id)).map(nameOf),
        }
      : null,
    result: done
      ? { done: true, shares: shares(done.players, done.amounts) }
      : table.dealResult
        ? { done: false, refusedBy: table.dealResult.refusedBy === null ? null : nameOf(table.dealResult.refusedBy) }
        : null,
  }
}

// HUD игрока за вечер — числа для экрана; раздач не было — null. Кому его видно, решает вызывающий:
// tableView — по настройке стола, стол на одном телефоне — всем
export function hudView(table: TableState, playerId: string): HudView | null {
  const c = table.hud?.[playerId]
  return c ? countsView(c) : null
}

// Счётчики → показ: у HUD вечера и у «Покер за всё время» карточки игрока (#164). Раздач нет — null
export function countsView(c: HudCounts): HudView | null {
  if (c.hands === 0) return null
  const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : null)
  return {
    hands: c.hands,
    few: c.hands < HUD_FEW_HANDS,
    vpip: pct(c.vpip, c.hands) ?? 0,
    pfr: pct(c.pfr, c.hands) ?? 0,
    af: c.calls > 0 ? formatTenths(c.raises / c.calls) : c.raises > 0 ? '∞' : '—',
    ats: pct(c.steals, c.stealChances),
    cb: pct(c.cbs, c.cbChances),
    threeBet: pct(c.threeBets ?? 0, c.threeBetChances ?? 0),
    foldTo3Bet: pct(c.foldsTo3Bet ?? 0, c.foldTo3BetChances ?? 0),
    wtsd: pct(c.showdowns ?? 0, c.flops ?? 0),
    wsd: pct(c.showdownWins ?? 0, c.showdowns ?? 0),
    // Итог — в сотых ББ: на 100 раздач — итог / раздачи
    bb100: c.netHands ? formatTenths((c.net ?? 0) / c.netHands, true) : null,
  }
}

// Кнопка ведущего «+5 минут» (#357) — продлить перерыв по расписанию
export const BREAK_MORE_LABEL = `+${BREAK_MORE_MS / 60_000} минут`

// Полоса перерыва под столом. Перерыв по расписанию (#357) — до какого времени и что после: раздача «сама»
// включена — начнётся сама, нет — по кнопке ведущего
export function pauseNote(v: TableView, autoStart: AutoStart): string {
  const playing = v.stage !== null ? 'раздача доигрывается без таймера, ' : ''
  const until = v.tournament?.breakUntil ?? null
  if (until === null) return `Перерыв: ${playing}новая не начнётся, пока ведущий не нажмёт «Продолжить»`
  const after = autoStart !== 'off' ? 'новая раздача начнётся сама' : 'новую раздачу начнёт ведущий'
  return `Перерыв до ${dayTimeText(until)}: ${playing}${after}`
}

// Время суток «21:15» по часам телефона — конец перерыва по расписанию (#357)
export function dayTimeText(at: number): string {
  const d = new Date(at)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Отсчёт «мм:сс» с округлением секунд вверх; час и больше — минуты всё равно числом: «75:00»
export function clockText(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// Метка моего хода (раздача и номер хода в ней); не мой ход — null. По ней — ход заранее (usePreAction) и знак (signalMark)
export function myTurnMark(table: TableState, meId: string): string | null {
  const hand = table.hand
  if (!hand || hand.stage === 'showdown' || hand.toAct === -1 || hand.seats[hand.toAct].id !== meId) return null
  return `${hand.number}-${hand.log.length}`
}

// Метка знака «стол ждёт вас» (#442, Р-162): мой ход или мой выбор со сроком — обмен, сброс, открытие карт, прогон, сделка;
// ответил или ждут не меня — null. Экран подаёт звук и вибрацию, когда метка сменилась на новую, — один раз на каждое
// ожидание. От времени, чужих ответов и связи метка не зависит. Отошедшего в турнире пауза карт не ждёт (pickWaiting)
export function signalMark(table: TableState, meId: string): string | null {
  const turn = myTurnMark(table, meId)
  if (turn !== null) return turn
  const pick = pickView(table, meId, 0)
  const away = table.settings.format === 'tournament' && table.players.some((p) => p.id === meId && p.sittingOut)
  if (pick?.canChoose && !away) return `pick-${pick.key}`
  const runs = runView(table, meId, 0)
  if (runs?.canChoose && runs.answer === null) return `runs-${table.runVote?.hand}`
  const deal = table.dealVote
  if (deal && deal.players.includes(meId) && !Object.hasOwn(deal.answers, meId)) return `deal-${deal.deadline}`
  return null
}

// Целых секунд до срока, с округлением вверх: «1» до последнего мгновения; прошёл — 0
export function secondsLeft(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

// Подписи позиций по числу сданных, от кнопки по ходу: «BTN», «SB», «BB», затем «UTG», а поздние —
// с конца: «CO» перед кнопкой, перед ним «HJ», «LJ», «MP». Блайнды — как при сдаче (hand.ts):
// хедз-ап — кнопка ставит малый
export { positionLabels }

// После торгов — банки раздачи как есть. Во время торгов побочные видны, только когда
// кто-то олл-ин; верхний слой одного игрока — ставка, которую ещё не уравняли, не банк
function potsView(table: TableState, nameOf: (id: string) => string): PotView[] {
  const hand = table.hand
  if (!hand) return []
  let pots = hand.pots
  if (hand.stage !== 'showdown') {
    if (!hand.seats.some((s) => s.allIn && !s.folded)) return []
    pots = buildPots(hand.seats)
    if (pots.length > 1 && pots[pots.length - 1].eligible.length === 1) pots = pots.slice(0, -1)
    if (pots.length < 2) return []
  }
  return pots.map((pot, k) => ({
    label: potLabel(k, pots.length),
    amount: pot.amount,
    eligible: pot.eligible.map((id) => ({ id, name: nameOf(id) })),
  }))
}

function potLabel(k: number, count: number): string {
  return count === 1 ? 'Банк' : k === 0 ? 'Основной банк' : count === 2 ? 'Побочный банк' : `Побочный банк ${k}`
}

function potLabels(count: number): string[] {
  return Array.from({ length: count }, (_, k) => potLabel(k, count))
}

// Кнопки хода игрока meId; стол на одном телефоне берёт их за того, чей ход (localTable.ts).
// bets — свои быстрые ставки этого телефона (Р-62); нет — начальные
export function actionsView(table: TableState, meId: string, bets: QuickBets = QUICK_BETS_DEFAULT): ActionsView | null {
  const hand = table.hand
  if (!hand || hand.stage === 'showdown') return null
  const index = hand.seats.findIndex((s) => s.id === meId)
  if (index === -1) return null
  const seat = hand.seats[index]
  if (seat.folded || seat.allIn) return null
  const due = index === hand.toAct ? bringInDue(hand) : null
  if (due !== null) return payerActions(hand, seat.chips, due)
  const toCall = Math.max(0, hand.currentBet - seat.bet)
  const stack = seat.bet + seat.chips // олл-ин — до этой ставки
  // Неполный олл-ин не открывает торги тому, кто уже ходил (hand.ts, raise)
  const reopened = !(seat.acted && seat.actedAt >= hand.fullBet)
  if (hand.limit === 'fixed') return fixedActions(hand, index, toCall, stack, reopened)
  const min = hand.currentBet + hand.minRaise
  const canRaise = reopened && stack >= min
  // Пот-лимит (#80): выше «пота» не поставить — и олл-ином тоже
  const cap = potLimit(hand, seat)
  const max = cap !== null ? Math.min(stack, cap) : stack
  const pot = hand.seats.reduce((sum, s) => sum + s.committed, 0)
  const preflop = hand.stage === 'preflop'
  // Ползунок (Р-69): до флопа прилипает к суммам быстрых кнопок — своим «N ББ» или «×2,5», «×3» после чужого рейза
  const pre = !preflop
    ? []
    : hand.currentBet > hand.bb
      ? PRE_RERAISE.map((m) => Math.round((hand.currentBet * m) / 10))
      : bets.pre.map((m) => Math.round((hand.bb * m) / 10))
  return {
    myTurn: index === hand.toAct,
    check: toCall === 0,
    call: Math.min(toCall, seat.chips),
    raise: canRaise
      ? {
          label: hand.currentBet === 0 ? 'Ставка' : 'Рейз',
          min,
          max,
          allIn: max === stack,
          potLimit: cap,
          // Быстрые суммы (Р-62): «Мин» и свои кнопки; олл-ин на экране — своей кнопкой
          quick: quickRaises(
            {
              preflop,
              currentBet: hand.currentBet,
              toCall,
              pot,
              min,
              max,
              potTop: cap !== null && cap < stack,
              bb: hand.bb,
            },
            bets,
          ),
          spot: { preflop, currentBet: hand.currentBet, pot: pot + toCall, bb: hand.bb, pre },
        }
      : null,
    allIn: stack <= hand.currentBet || (reopened && (cap === null || stack <= cap)) ? stack : null,
  }
}

// Фикс-лимит (#333): «Ставка N» / «Рейз до N» — ровно до последней полной ставки плюс размер круга; фишек меньше —
// «Олл-ин N»; потолок — повысить нечем, остаются пас и чек / колл (и олл-ин, если его хватает лишь на колл)
function fixedActions(hand: Hand, index: number, toCall: number, stack: number, reopened: boolean): ActionsView {
  const seat = hand.seats[index]
  const target = fixedTarget(hand)
  const open = reopened && !fixedCapped(hand) && stack > hand.currentBet
  const pot = hand.seats.reduce((sum, s) => sum + s.committed, 0)
  const preflop = hand.stage === 'preflop'
  // Стад с bring-in (#403): до дополнения полной ставки в круге ещё нет — и поверх bring-in это «Ставка 10», а не рейз
  const completes = isBringIn(hand.cards?.game) && preflop && hand.raises === 0
  return {
    myTurn: index === hand.toAct,
    check: toCall === 0,
    call: Math.min(toCall, seat.chips),
    raise:
      open && stack >= target
        ? {
            label: hand.currentBet === 0 || completes ? 'Ставка' : 'Рейз',
            min: target,
            max: target,
            allIn: stack === target,
            potLimit: null,
            quick: [],
            spot: { preflop, currentBet: hand.currentBet, pot: pot + toCall, bb: hand.bb, pre: [] },
          }
        : null,
    allIn: stack <= hand.currentBet || (open && stack < target) ? stack : null,
    fixed: fixedNote(hand),
  }
}

// Полоса плательщика bring-in (#403): due — сколько он обязан поставить (bringInDue), chips — его фишки. «Bring-in 5» и
// «Ставка 10»; фишек между ними — «Bring-in 5» и «Олл-ин 7»; не больше bring-in — одна «Bring-in 3 — олл-ин»; bring-in и
// полная ставка совпали — одна «Ставка 1»
function payerActions(hand: Hand, chips: number, due: number): ActionsView {
  const allIn = chips === due
  const pot = hand.seats.reduce((sum, s) => sum + s.committed, 0)
  return {
    myTurn: true,
    check: false,
    call: 0,
    raise:
      !allIn && chips >= hand.bb
        ? {
            label: 'Ставка',
            min: hand.bb,
            max: hand.bb,
            allIn: chips === hand.bb,
            potLimit: null,
            quick: [],
            spot: { preflop: true, currentBet: 0, pot, bb: hand.bb, pre: [] },
          }
        : null,
    allIn: !allIn && chips < hand.bb ? chips : null,
    fixed: fixedNote(hand),
    bringIn: { amount: !allIn && due >= hand.bb ? null : due, allIn },
  }
}

// Строка панели при фикс-лимите: сколько повышений ещё можно на этом круге
export function fixedNote(hand: Hand): string {
  if (hand.seats.filter((s) => !s.folded).length === 2) return 'Вдвоём — без потолка'
  if (fixedCapped(hand)) return 'Потолок: повышать больше нельзя'
  const raises = hand.raises ?? 0
  if (raises === 0) return 'Фикс-лимит: ставка и три повышения за круг'
  const left = FIXED_CAP - raises
  return `Фикс-лимит: ещё ${left} ${left === 1 ? 'повышение' : 'повышения'}`
}

// Победители по умолчанию: у банка один претендент — он и отмечен
export function defaultWinners(table: TableState): string[][] {
  return (table.hand?.pots ?? []).map((pot) => (pot.eligible.length === 1 ? [...pot.eligible] : []))
}

// «Раздать банки» — когда у каждого банка отмечен хоть один победитель
export function winnersReady(table: TableState, winners: string[][]): boolean {
  const pots = table.hand?.pots ?? []
  return pots.length > 0 && pots.length === winners.length && winners.every((w) => w.length > 0)
}

// Отметка победителя: нажал — отмечен, нажал ещё — снят
export function toggleWinner(winners: string[][], pot: number, id: string): string[][] {
  return winners.map((w, k) => (k !== pot ? w : w.includes(id) ? w.filter((x) => x !== id) : [...w, id]))
}

// Итог прошлой раздачи: кто сколько забрал из банков
export function lastHandWins(table: TableState): { name: string; amount: number }[] {
  const last = table.lastHand
  if (!last) return []
  const names = new Map(table.players.map((p) => [p.id, p.name]))
  return Object.entries(last.payouts)
    .filter(([, amount]) => amount > 0)
    .map(([id, amount]) => ({ name: names.get(id) ?? 'Ушёл', amount }))
}

// Итог прошлой раздачи строкой над столом (#384, Р-136): «Прошлая 12 · Аня +1 200 · Две пары, тузы и короли».
// Взявший — первый в главном банке, сумма — всё, что он забрал; комбинация — его на вскрытии (прогнали несколько
// раз или взял без вскрытия — без неё); взяли несколько — «· ещё N». Раздач не было или никто не взял — null
export function lastHandLine(table: TableState): string | null {
  const last = table.lastHand
  if (!last) return null
  const takers = Object.keys(last.payouts).filter((id) => (last.payouts[id] ?? 0) > 0)
  const main = last.pots[0]?.winners.find((id) => takers.includes(id)) ?? takers[0]
  if (main === undefined) return null
  const record = last.record
  const name = table.players.find((p) => p.id === main)?.name ?? record?.seats.find((s) => s.id === main)?.name ?? 'Ушёл'
  const hand = record && !record.runs ? withLow(record.hands[main] ?? null, record.lows?.[main]) : null
  const more = takers.length - 1
  return [`Прошлая ${last.number}`, `${name} +${formatNumber(last.payouts[main])}`, ...(hand ? [hand] : []), ...(more > 0 ? [`ещё ${more}`] : [])].join(' · ')
}

// Карта на экране: ранг и масть значком; черви и бубны — красные
export function cardFace(card: Card): { rank: string; suit: string; red: boolean } {
  const suits: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  return { rank: card[0] === 'T' ? '10' : card[0], suit: suits[card[1]] ?? '?', red: card[1] === 'h' || card[1] === 'd' }
}

// Победители банков прошлой раздачи, дошедшие до вскрытия, — их лучшие пятёрки (#96).
// Банк без вскрытия, запись до #96 или раздачи с картами не было — пусто
export function winningFives(table: TableState): Map<string, Card[]> {
  return table.lastHand ? fivesOf(table.lastHand) : new Map<string, Card[]>()
}

// Прогнали несколько раз (#167) — пятёрки у каждого борда свои (runBoards): у мест их нет
function fivesOf(last: HandResult): Map<string, Card[]> {
  const best = last.record?.best
  const out = new Map<string, Card[]>()
  if (!best || last.record?.runs) return out
  // Хай/лоу (#227): взявший только лоу — его пятёрка лоу
  if (last.record?.split) return splitFives(last.record)
  for (const pot of last.pots) for (const id of pot.winners) if (best[id]) out.set(id, best[id])
  return out
}

export type LastHandView = {
  number: number
  board: Card[]
  // Сданные, по местам; best — у победителя банка на вскрытии лучшая пятёрка, иначе null;
  // note — сбросил без показа на вскрытии (#279, muckNote), иначе null
  players: { name: string; cards: (Card | null)[] | null; hand: string | null; best: Card[] | null; won: number; note: string | null }[]
  // Ходы по кругам торгов; стад (#402) — ещё кому какие карты пришли перед ними (dealt; у других игр поля нет)
  rounds: { label: string; moves: string[]; dealt?: StreetDealt[] }[]
  // Ва-банк до ривера и вскрытие (#116): «Шансы на ва-банке (флоп): Аня 72 %, Боря 28 %»; иначе null
  odds: string | null
  // Прогнали несколько раз (#167): все борды с победителями (board — первый); прогон один — поля нет
  runs?: RunBoardView[]
  // Хай/лоу (#227), прогон один: делёж каждого банка строкой (splitLines); не хай/лоу и несколько бордов — поля нет
  split?: string[]
}

// Прошлая раздача с картами на телефонах — вся запись: места, карты, ходы, кто что взял.
// И во время новой раздачи (#384: строка «Прошлая …» над столом раскрывается в неё); карт не было — null.
// me — чей телефон: его карты по улицам стада (#402) — все, не назван — только видные всем
export function lastHandRecord(table: TableState, me: string | null = null): LastHandView | null {
  const last = table.lastHand
  const record = last?.record
  if (!last || !record) return null
  const fives = fivesOf(last)
  const labels = potLabels(last.pots.length)
  const runs = runBoards(record, labels)
  const split = runs ? null : splitOf(record, labels)
  const hidden = hiddenOf(record)
  const deciding = muckDeciding(table) // «Мак по выбору» (#286): идёт пауза
  return {
    number: last.number,
    board: record.board,
    players: record.seats.map((s) => {
      const note = deciding.includes(s.id) ? MUCK_DECIDING_NOTE : muckNote(record, s.id)
      return {
        name: s.name,
        // Сбросил без показа я (#279) — мои карты, с пометкой «не показаны»
        cards: (note ? hidden[s.id] : undefined) ?? record.shown[s.id] ?? null,
        hand: runs ? null : withLow(record.hands[s.id] ?? null, record.lows?.[s.id]),
        best: fives.get(s.id) ?? null,
        won: last.payouts[s.id] ?? 0,
        note,
      }
    }),
    rounds: roundsOf(record.log, record.seats, record.bomb, recordReveals(record), record.game, recordDealt(record, me), recordCompletion(record)),
    odds: oddsLine(record),
    ...(runs ? { runs } : {}),
    ...(split ? { split } : {}),
  }
}

// Сбросил без показа на вскрытии (#279) — в записи в виде телефона (viewFor, handFor): другим —
// «сбросил без показа», себе — «не показаны» (показал часть — «показаны не все»); показал все или мака не было — null
export function muckNote(record: HandRecord | undefined, id: string): string | null {
  if (!record?.mucked?.includes(id)) return null
  const shown = record.shown[id] ?? []
  const some = showedOwn(record, id) // карты стада, пришедшие открытыми (#402), — не показ
  if (some && shown.every((c) => c !== null)) return null
  if (hiddenOf(record)[id]) return some ? 'показаны не все' : 'не показаны'
  return some ? null : 'сбросил без показа'
}

// Хай/лоу (#227): делёж банков записи строками — по именам мест
function splitOf(record: HandRecord, labels: string[]): string[] | null {
  const names = new Map(record.seats.map((s) => [s.id, s.name]))
  return splitLines(record, (id) => names.get(id) ?? 'Ушёл', labels)
}

// Шансы каждого дошедшего до вскрытия в момент ва-банка — строкой; улица — та, где закрылись торги.
// Хай/лоу (#227) — шансов нет: они считают только старшую руку (лоуболл, #390, отсекает сам allInOdds). Игра со сбросом (#388) — тоже: что сбросят и что уже
// сброшено, честно не посчитать
function oddsLine(record: HandRecord): string | null {
  if (record.game?.hiLo || hasDiscard(record.game)) return null
  const odds = allInOdds(record)
  if (!odds) return null
  const players = odds.players.map((p) => `${p.name} ${p.percent}${NBSP}%`).join(', ')
  return `Шансы на ва-банке (${STAGE_LABELS[odds.street].toLowerCase()}): ${players}`
}

// Бомб-пот (#339, bomb — взнос): вместо круга «Префлоп» — взнос «До флопа», как в «Истории».
// Открытия своих карт (#341, reveals) — строками среди ходов круга (streetMoves). game — описание игры
// раздачи, по нему подписи кругов (streetLabel); у живых карт его нет. dealt — карты стада по улицам (#402): улица с
// ними есть и без ходов (ва-банк раньше); не стад — null. full — дополнение стада с bring-in (recordCompletion)
function roundsOf(
  log: HandLogEntry[],
  seats: { id: string; name: string }[],
  bomb: number | undefined,
  reveals: RevealSource | null,
  game: GameDef | undefined,
  dealt: StreetDealt[][] | null,
  full: HandLogEntry | null,
): LastHandView['rounds'] {
  const names = new Map(seats.map((s) => [s.id, s.name]))
  const nameOf = (id: string) => names.get(id) ?? 'Ушёл'
  const rounds: LastHandView['rounds'] = []
  const bombed = typeof bomb === 'number' && bomb > 0
  for (const [i, street] of ALL_STREETS.entries()) {
    const came = dealtOn(dealt, i)
    if (bombed && street === 'preflop') {
      const after = streetMoves([], street, reveals, nameOf, () => '')
      rounds.push({ label: bombStreet(noBoardGame(game)), ...came, moves: [...bombMoves(log, bomb, nameOf, (chips) => stackText(chips, null)), ...after] })
      continue
    }
    const moves = streetMoves(log, street, reveals, nameOf, (e) => `${nameOf(e.playerId)}: ${moveText(e, log, null, full)}`)
    if (moves.length > 0 || came.dealt) rounds.push({ label: streetLabel(street, game), ...came, moves })
  }
  return rounds
}

// Карты стада, пришедшие на круге i, — полем улицы; не стад или до круга не дошло — без поля
function dealtOn(dealt: StreetDealt[][] | null, i: number): { dealt?: StreetDealt[] } {
  const came = dealt?.[i] ?? []
  return came.length > 0 ? { dealt: came } : {}
}

// Я в раздаче (#239): мои карты — и после паса (телефон их не видел — null), позиция, итог фишками
// (handNet; блайнды неизвестны — null) и большой блайнд раздачи — показать итог в ББ (Р-62; неизвестен — null). Позиции
// нет у стада с bring-in (#397) — null
export type MyHandView = { cards: Card[] | null; position: string | null; net: number | null; bb: number | null }

// Строка списка «История раздач» (#113, #239): номер, я в раздаче (меня не было или телефон общий — null),
// стол (общие карты), кто сколько взял; прогнали несколько раз (#167) — в more остальные борды, по порядку
// (у раздач с одним бордом поля нет)
export type HistoryItem = {
  number: number
  board: Card[]
  wins: { name: string; amount: number }[]
  more?: Card[][]
  mine: MyHandView | null
  cooler?: true // кулер (#262, coolerOf) — пометка «кулер» у номера; не кулер — поля нет
  bomb?: true // бомб-пот (#339) — пометка «бомб-пот» у номера; обычная раздача — поля нет
}

// Улица раздачи из истории: её карты (общие к ней, с прошлых улиц), банк на начало (блайнды неизвестны — null), ходы
// Борды игры (#337) — общих карт нет (board пуст), у улицы карты каждого борда к ней (boards, по порядку бордов);
// у прогонов и одного борда поля нет
// Стад (#402) — кому какие карты пришли на этой улице (dealt, по местам); у других игр поля нет
export type HistoryStreet = { label: string; board: Card[]; boards?: Card[][]; dealt?: StreetDealt[]; pot: number | null; moves: string[] }

// Раздача из истории целиком (#239, как в покер-румах) — как прошлая, и ещё: шапка (игра, лимит, блайнды),
// время — начало стола (своего времени у раздачи нет), стеки в начале и позиции (по местам, как players),
// моё место и я в раздаче, улицы с картами и банком, банки с именами взявших, текст файла выгрузки.
// Живые карты — без карт: места, ходы, банки
export type HistoryHandView = LastHandView & {
  head: string
  time: string
  chips: number[]
  positions: (string | null)[] // null — стад с bring-in (#397): позиций нет
  meIndex: number | null
  mine: MyHandView | null
  drawn?: true // игра с обменом (#400): mine.cards — последние карты, а не сданные; у других игр поля нет
  streets: HistoryStreet[]
  // split — хай/лоу (#227), прогон один: «Хай — Аня (…), лоу — Боря (…)»; иначе поля нет
  pots: { label: string; amount: number; winners: string[]; split?: string }[]
  text: string
}

const GAME_LABELS: Record<string, string> = { holdem: 'Холдем', omaha: 'Омаха', shortdeck: 'Шорт-дек' }

// Чей телефон: игрок стола (стол на одном телефоне — никто); у записей до Р-54 стола нет —
// чьи закрытые карты в записи (чужим они не приходят), как в выгрузке
function heroOf(s: SavedHand): string | null {
  return s.table ? s.table.me : hiddenOwner(s.hand)
}

// Свои карты — как в выгрузке (heroCards)
function myHandOf(s: SavedHand): MyHandView | null {
  const hero = heroOf(s)
  const h = s.hand
  const index = hero ? (h.record?.seats ?? h.live?.seats ?? []).findIndex((x) => x.id === hero) : -1
  if (!hero || index === -1) return null
  const blinds = tableBlinds(s)
  return { cards: heroCards(s, hero), position: handPositions(h)[index], net: handNet(h, hero, blinds), bb: h.record?.bb ?? blinds?.bb ?? null }
}

// Список истории: новые сверху
export function historyList(hands: SavedHand[]): HistoryItem[] {
  return [...hands]
    .sort((a, b) => b.number - a.number)
    .map((s) => {
      const h = s.hand
      const names = namesOf(h)
      const wins = Object.entries(h.payouts)
        .filter(([, amount]) => amount > 0)
        .map(([id, amount]) => ({ name: names.get(id) ?? 'Ушёл', amount }))
      const runs = h.record?.runs
      return {
        number: h.number,
        board: h.record?.board ?? [],
        wins,
        ...(runs && runs.length > 1 ? { more: runs.slice(1).map((r) => r.board) } : {}),
        mine: myHandOf(s),
        ...(coolerOf(h) ? { cooler: true as const } : {}),
        ...(h.record?.bomb ? { bomb: true as const } : {}),
      }
    })
}

// Раздача по тапу. Запись — в виде моего телефона (handFor): взял банк без вскрытия я и не показал — мои карты
// видны только мне. Стол на одном телефоне (#242) — телефон общий, игрока у него нет: карты взявшего без
// вскрытия видны, как до #239 и как в тексте выгрузки (handText)
export function historyHandView(s: SavedHand): HistoryHandView {
  const hero = heroOf(s)
  const eyes = hero ?? hiddenWinner(s.hand) // чьи закрытые карты видны
  const h = handFor(s.hand, eyes)
  const names = namesOf(h)
  const record = h.record
  // Хай/лоу (#227), прогон один — у банка ещё делёж: кто взял хай, кто лоу
  const split = record?.split && !(record.runs && record.runs.length > 1) ? record.split : null
  const nameOf = (id: string) => names.get(id) ?? 'Ушёл'
  const pots = h.pots.map((p, k) => ({
    label: potLabel(k, h.pots.length),
    amount: p.amount,
    winners: p.winners.map(nameOf),
    ...(split?.[k] && record ? { split: splitText(split[k], record.hands, record.lows ?? {}, nameOf) } : {}),
  }))
  const seats = record?.seats ?? h.live?.seats ?? []
  const hidden = hiddenOf(record)
  // Стад (#402): открытые карты того, кто ничего не показал, — у улиц, во «Вскрытии» и «Показали» их нет
  const shownOf = (id: string) => (studOf(record?.game) && !showedOwn(record, id) ? null : (record?.shown[id] ?? null))
  const dealt = recordDealt(record, eyes)
  const fives = fivesOf(h)
  const runs = runBoards(record, potLabels(h.pots.length))
  const log = record?.log ?? h.live?.log ?? []
  const meIndex = hero ? seats.findIndex((x) => x.id === hero) : -1
  return {
    number: h.number,
    board: record?.board ?? [],
    players: seats.map((x) => ({
      name: x.name,
      cards: hidden[x.id] ?? shownOf(x.id),
      hand: runs ? null : withLow(record?.hands[x.id] ?? null, record?.lows?.[x.id]),
      best: fives.get(x.id) ?? null,
      won: h.payouts[x.id] ?? 0,
      note: muckNote(record, x.id),
    })),
    rounds: roundsOf(log, seats, record?.bomb ?? h.live?.bomb, recordReveals(record), record?.game, dealt, recordCompletion(record)),
    odds: record ? oddsLine(record) : null,
    ...(runs ? { runs } : {}),
    head: headOf(s),
    time: timeOf(s.startedAt),
    chips: seats.map((x) => x.chips),
    positions: handPositions(h),
    meIndex: meIndex === -1 ? null : meIndex,
    mine: myHandOf(s),
    ...(drawsOf(record?.game) > 0 ? { drawn: true as const } : {}),
    streets: streetsOf(h, tableBlinds(s), null, dealt),
    pots,
    text: handText(s),
  }
}

// Шапка: «Холдем, без лимита · блайнды 5/10, анте 1»; был страддл (#222) — «…, страддл 20», с рестраддлом (#378) —
// «…, страддл 20 → 40 → 80» (из журнала);
// в турнире — «Турнир · …»; блайнды неизвестны (живые карты в турнире) — без них; бомб-пот (#339) — вместо блайндов;
// стад с bring-in (#403) — «…, фикс-лимит · анте 2, bring-in 5»
function headOf(s: SavedHand): string {
  const record = s.hand.record
  const t = s.table
  const id = record?.game.id ?? t?.game ?? 'holdem'
  // Своя игра (#224) — её названием; лимит — из записи раздачи (#422): у стола к концу вечера он уже может быть другим.
  // В старой записи его нет — стола, если игра та же, иначе без лимита (как в выгрузке)
  const own = isOwnGameId(id) ? record?.game.name : undefined
  // Стад с bring-in (#403) бывает только с фикс-лимитом
  const bringIn = isBringIn(record?.game)
  const oldLimit = own !== undefined && t?.game !== id ? 'nolimit' : (t?.limit ?? (id === 'omaha' ? 'pot' : 'nolimit'))
  const limit = bringIn ? 'fixed' : (record?.limit ?? oldLimit)
  // Хай/лоу (#227) — «…, хай/лоу»
  const hiLo = record?.game.hiLo ? ', хай/лоу' : ''
  const game = `${own ?? GAME_LABELS[id] ?? GAME_LABELS.holdem}, ${limitText(limit)}${hiLo}`
  const blinds = record ? { sb: record.sb, bb: record.bb, ante: record.ante ?? 0 } : t && !t.tournament ? t : null
  const log = record?.log ?? s.hand.live?.log ?? []
  // Рестраддл (#378) — вся цепочка: «, страддл 20 → 40 → 80» (в истории строка переносится)
  const chain = Array.isArray(log) ? log.filter((e) => e.type === 'straddle').map((e) => formatNumber(e.bet)) : []
  // Бомб-пот (#339) — блайндов не было: «… · бомб-пот, взнос 20»
  const bomb = record?.bomb ?? s.hand.live?.bomb
  if (blinds && bringIn && !bomb) return `${t?.tournament ? 'Турнир · ' : ''}${game} · ${bringInHead(bringInStakes(blinds))}`
  const blindsText = blinds
    ? ` · блайнды ${formatNumber(blinds.sb)}/${formatNumber(blinds.bb)}${blinds.ante > 0 ? `, анте ${formatNumber(blinds.ante)}` : ''}${chain.length > 0 ? `, страддл ${chain.join(' → ')}` : ''}`
    : ''
  if (typeof bomb === 'number' && bomb > 0) return `${game} · бомб-пот, взнос ${formatNumber(bomb)}`
  return `${t?.tournament ? 'Турнир · ' : ''}${game}${blindsText}`
}

// Начало стола по часам телефона: «15 ноября 2026, 21:15»
function timeOf(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${formatDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Улицы по порядку: префлоп — всегда, дальше — с ходами или открытые (ва-банк, карты без ходов).
// Прогнали несколько раз (#167) — у улиц только общая часть бордов, остальное — в runs; борды игры (#337) — у улиц
// карты каждого борда. dealt — карты стада по улицам (recordDealt), не стад — null. open: false (#427) — свои сброс и
// обмен без карт (ownCardsIn)
function streetsOf(h: HistoryHand, blinds: { sb: number; bb: number } | null, bb: number | null, dealt: StreetDealt[][] | null, open = true): HistoryStreet[] {
  const record = h.record
  const runs = record?.runs && record.runs.length > 1 ? record.runs.map((r) => r.board) : null
  const showdown = Object.keys(record?.hands ?? {}).length > 0
  const money = handMoney(h, blinds)
  return streetsFrom(h, record?.board ?? [], runs, gameBoards(record), record?.game.rounds, money, bb, showdown ? 'showdown' : null, ownCardsIn(recordReveals(record), open), dealt, recordCompletion(record))
}

// Мои карты рубашкой (#427, open: false) — свои сброс и обмен в строках числом, без карт
function ownCardsIn(source: RevealSource | null, open: boolean): RevealSource | null {
  return source && !open ? { ...source, ownHidden: true } : source
}

// Дополнение раздачи с bring-in (#403) — «ставка 10», а не «рейз до 10»; другая игра или дополнения не было — null
function recordCompletion(record: HandRecord | undefined): HandLogEntry | null {
  return record && isBringIn(record.game) ? completionOf(record.log, record.bb) : null
}

// Улицы раздачи по её ходам, общим картам (boards — все борды, когда прогнали несколько раз или у игры несколько
// бордов — тогда perBoard) и описанию игры; bb — суммы ходов в ББ (Р-62), null — в фишках; reached — до какого круга
// раздача дошла наверняка: идёт — её круг, вскрытие — 'showdown' (все), неизвестно — null.
// perBoard (#337) — борды игры: у них общих карт нет, у улицы — карты каждого борда к ней.
// reveals (#341) — открытия своих карт раздачи: строками среди ходов круга (streetMoves); нет — null
// dealt (#402) — карты стада по улицам: улица, на которой кому-то сдали, есть и без ходов (ва-банк раньше); не стад — null
// full (#403) — дополнение стада с bring-in (completionOf); нет — null
function streetsFrom(
  h: HistoryHand,
  first: Card[],
  boards: Card[][] | null,
  perBoard: boolean,
  gameRounds: GameRound[] | undefined,
  money: HandMoney | null,
  bb: number | null,
  reached: Stage | null,
  reveals: RevealSource | null,
  dealt: StreetDealt[][] | null,
  full: HandLogEntry | null,
): HistoryStreet[] {
  const seats = h.record?.seats ?? h.live?.seats ?? []
  const log = h.record?.log ?? h.live?.log ?? []
  const names = new Map(seats.map((x) => [x.id, x.name]))
  // Борды игры сдаются поровну — к улице открыто столько же карт, сколько у первого борда
  const multi = perBoard && boards ? boards : null
  const board = multi ? multi[0] : boards ? boards[0].slice(0, commonLength(boards)) : first
  // Улицы и карт стола к каждой — по описанию игры раздачи (своя игра, #224); у живых карт — как в холдеме
  const rounds = Array.isArray(gameRounds) && gameRounds.length > 0 ? gameRounds : null
  const boardAt = rounds ? boardAtOf(rounds) : BOARD_AT
  const streets: Street[] = rounds ? rounds.map((r) => r.street) : HOLDEM_STREETS
  // Игра без общих карт (#391): круги — по номерам, взнос бомб-пота — «Взнос»
  const noBoard = rounds !== null && noBoardGame({ rounds })
  // Круг без новых карт (Р-124) без ходов — только если раздача до него дошла (streetOpen): карты стола открывались
  // дальше (у прогонов — на первом борде), вскрытие или стол сейчас на нём (reached)
  const opened = boards ? boards[0].length : board.length
  const at0 = reached === 'showdown' ? streets.length : reached ? streets.indexOf(reached) : -1
  // Бомб-пот (#339): круга «Префлоп» нет — вместо него взнос «До флопа»: «Бомб-пот: все по 20», олл-ины взносом
  const bomb = h.record?.bomb ?? h.live?.bomb
  const out: HistoryStreet[] = []
  streets.forEach((street, i) => {
    const bombed = street === 'preflop' && typeof bomb === 'number' && bomb > 0
    const nameOf = (id: string) => names.get(id) ?? 'Ушёл'
    // Бомб-пот: ходов первого круга нет — после взноса только открытия после него (#341)
    const moves = bombed
      ? [...bombMoves(log, bomb, nameOf, (chips) => stackText(chips, bb)), ...streetMoves([], street, reveals, nameOf, () => '')]
      : streetMoves(log, street, reveals, nameOf, (e) => `${nameOf(e.playerId)}: ${moveText(e, log, bb, full)}`)
    const at = boardAt[street]
    const came = dealtOn(dealt, i)
    if (street !== 'preflop' && moves.length === 0 && !came.dealt && (board.length < at || !streetOpen(streets, boardAt, i, opened, at0))) return
    const label = bombed
      ? bombStreet(noBoard)
      : !noBoard && noNewCards(streets, boardAt, i)
        ? `${STAGE_LABELS[street]} — ${NO_CARDS_STREET}`
        : streetLabel(street, rounds ? { rounds } : null)
    const pot = money?.potAt[street] ?? null
    if (multi) out.push({ label, board: [], boards: multi.map((b) => b.slice(0, at)), pot, moves })
    else out.push({ label, board: board.slice(0, at), ...came, pot, moves })
  })
  return out
}

// Ход раздачи по касанию банка (#258): улицы текущей раздачи — те же, что в «Истории раздач» (#239), вживую:
// название, общие карты, банк на начало, ходы. Только общее: стол — в виде телефона (viewFor), а в панель
// идут лишь журнал ходов и открытые карты стола. Раздачи нет — прошлая с записью (карты на телефонах), ended;
// у живых карт журнал прошлой в столе не хранится — null. Настройка стола выкл (liveHand: false) — null.
// inBB — суммы ходов в ББ раздачи (Р-62); bb — её большой блайнд, для банка улиц в ББ.
// Прогнали несколько раз (#167) — у улиц общая часть, все борды — в boards; прогон один — null.
// Борды игры (#337) — у улиц карты каждого борда (HistoryStreet.boards), все борды — тоже в boards.
// Стад (#402) — у улиц ещё кому какие карты пришли (HistoryStreet.dealt); me — чей телефон: его карты — все, чужие
// закрытые — null и в полном столе; не назван — только открытые. Мои закрытые помечены (StreetDealt.closed)
// open (#427) — «Мои карты всегда открыты»: false — свои сброс и обмен без карт («вы 1», «вы 1 карту»)
export type LiveHandView = { number: number; ended: boolean; bb: number; streets: HistoryStreet[]; boards: Card[][] | null }

export function liveHandView(table: TableState, inBB = false, me: string | null = null, open = true): LiveHandView | null {
  if (table.settings.liveHand === false) return null
  const hand = table.hand
  if (hand) {
    const names = new Map(table.players.map((p) => [p.id, p.name]))
    const seats = hand.seats.map((s) => ({ id: s.id, name: names.get(s.id) ?? 'Ушёл', chips: s.chips + s.committed }))
    // Банков раздачи до конца торгов нет — handMoney считает банк улиц по журналу и блайндам
    const pots = hand.pots.map((p) => ({ amount: p.amount, winners: [] }))
    const live = {
      seats,
      button: hand.button,
      log: hand.log,
      ...(hand.bomb ? { bomb: hand.bomb } : {}),
      ...(isBringIn(hand.cards?.game) ? { bringIn: true as const } : {}),
    }
    const h: HistoryHand = { number: hand.number, pots, payouts: {}, live }
    const cards = hand.cards
    const boards = cards?.boards && cards.boards.length > 1 ? cards.boards : null
    const perBoard = cards !== undefined && boardsOf(cards) > 1
    const money = handMoney(h, { sb: hand.sb, bb: hand.bb })
    // Ва-банк ждёт сброса (#388) или обмена (#400): торги закрыты, но сданы круги только до него — дальше раздача ещё не
    // дошла (#391: у кругов без карт стола это видно лишь по счёту сданных)
    const reached = cards && pickWaits(hand) ? cards.game.rounds[Math.max(0, cards.dealt - 1)].street : hand.stage
    const streets = streetsFrom(h, cards?.board ?? [], boards, perBoard, cards?.game.rounds, money, inBB ? hand.bb : null, reached, ownCardsIn(handReveals(cards), open), handDealt(cards, seats, me), isBringIn(cards?.game) ? completionOf(hand.log, hand.bb) : null)
    return { number: hand.number, ended: false, bb: hand.bb, streets, boards }
  }
  const last = table.lastHand
  const record = last?.record
  if (!last || !record) return null
  const runs = record.runs && record.runs.length > 1 ? record.runs.map((r) => r.board) : null
  return { number: last.number, ended: true, bb: record.bb, streets: streetsOf(last, null, inBB ? record.bb : null, recordDealt(record, me), open), boards: runs }
}

// Сколько первых карт у всех бордов общие
function commonLength(boards: Card[][]): number {
  let n = 0
  while (boards.every((b) => n < b.length && b[n] === boards[0][n])) n++
  return n
}

function namesOf(h: HistoryHand): Map<string, string> {
  return new Map((h.record?.seats ?? h.live?.seats ?? []).map((s) => [s.id, s.name]))
}

// Ход словами; сумма — до какой ставки на этой улице (bb — в ББ, null — в фишках); за игрока по таймеру — «время вышло».
// log — журнал раздачи: звено страддла после первого (#378) — «рестраддл 40»; full — дополнение стада с bring-in (#403) —
// «ставка 10»
function moveText(e: HandLogEntry, log: HandLogEntry[], bb: number | null, full: HandLogEntry | null): string {
  const text = betText(e, bb, e.type === 'straddle' && log.find((x) => x.type === 'straddle') !== e, e === full)
  return e.timeout ? `${text}, время вышло` : text
}

function betText(e: HandLogEntry, bb: number | null, re: boolean, completes: boolean): string {
  const to = stackText(e.bet, bb)
  switch (e.type) {
    case 'ante':
      return e.allIn ? `анте ${to}, олл-ин` : `анте ${to}`
    case 'straddle': {
      const word = re ? 'рестраддл' : 'страддл'
      return e.allIn ? `${word} ${to}, олл-ин` : `${word} ${to}`
    }
    case 'bringin':
      return e.allIn ? `bring-in ${to}, олл-ин` : `bring-in ${to}`
    case 'post':
      return e.allIn ?`BB вслепую ${to}, олл-ин` : `BB вслепую ${to}`
    case 'fold':
      return 'пас'
    case 'check':
      return 'чек'
    case 'call':
      return e.allIn ? `колл до ${to}, олл-ин` : `колл до ${to}`
    case 'raise': {
      const word = completes ? 'ставка' : 'рейз до'
      return e.allIn ? `${word} ${to}, олл-ин` : `${word} ${to}`
    }
    case 'allin':
      return `олл-ин до ${to}`
  }
}

// Конец игры: стек, закуп и разница у каждого, кто остался за столом
export function finalStacks(table: TableState): { name: string; chips: number; buyIn: number; diff: number }[] {
  return [...table.players]
    .sort((a, b) => a.seat - b.seat)
    .map((p) => ({ name: p.name, chips: p.chips, buyIn: p.buyIn, diff: p.chips - p.buyIn }))
}
