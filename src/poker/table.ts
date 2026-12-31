// Стол кэш-игры или турнира (#78, tournament.ts): места, ведущий, раздачи, докупы, правки стека,
// уход, журнал фишек.
// handle — чистая функция: сообщение игрока → новое состояние или отказ с причиной
// (тогда состояние не меняется). Состояние — обычный JSON: сервер сохраняет его между
// сообщениями и поднимает снова. Время — параметром now (мс), не из часов.
// Карты на телефонах (Р-23): колоду тасует сервер и подаёт в handle; после торгов банки
// раздаются сами по силе руки; каждому телефону — свой вид стола (viewFor)
import { bringInSize, isBringIn } from './bringIn'
import { bestHand, bestLow, lowWinners, winners as bestHands, type Card } from './cards'
// Время докрутки улицы на экране (#384) — только константа анимации; правила стола анимацию не знают
import { STREET_TOTAL_MS } from '../calc/dealAnimation'
import {
  boardRunout,
  boardsOf,
  cardsNeeded,
  deckFor,
  dealRound,
  discardCards,
  discardStep,
  exchangeCards,
  GAMES,
  isDeckOf,
  noBoardGame,
  ownDiscards,
  publicCards,
  runOutTimes,
  runsPossible,
  type CardsMode,
  type Discard,
  type GameDef,
  type GameId,
  type HandCards,
  type Limit,
  type Reveal,
} from './game'
import { closedOf, defaultPick, DRAW_MS, DRAW_NOT_TURN, DRAW_OTHER, PICK_MS, PICK_WAIT, pickError, type CardPick } from './cardPick'
import { act, awardPots, awardRuns, bringInDue, dealOrder, dealStreet, discardWaits, pickAhead, picking, pickWaits, startHand, utgOf, type Hand, type HandLogEntry, type StraddleStart } from './hand'
import { addHand, type Hud } from './hud'
import { isOwnGameId, ownGameDef, ownGamesError, type OwnGame, type TableGameId } from './ownGame'
import { isMixShare, MIX_VOTE_MS, mixPasses, type MixResult, type MixShare, type MixVote } from './mix'
import {
  alignProgram,
  holdGame,
  lineSeats,
  lineSettings,
  newProgram,
  pauseProgram,
  programError,
  programHandEnded,
  programHandStarted,
  skipGame,
  type Program,
  type ProgramState,
} from './program'
import { PROTOCOL_VERSION, VERSION_ERROR, type BetAction, type ClientBody } from './protocol'
import { isMaxRuns, RUN_VOTE_MS, runCount, runVoteDone, type MaxRuns, type RunVote } from './runs'
import { drawSeats, isSeatDeck, SHUFFLE_BETWEEN, SHUFFLE_NO_DECK, SHUFFLE_TOURNAMENT, type SeatDraw } from './seatDraw'
import {
  addBusts,
  addonTaken,
  beginBreak,
  BREAK_MORE_MS,
  breakUntil,
  buildLevels,
  clockAt,
  dealShares,
  defaultPrizes,
  lateRegLevels,
  lateRegOpen,
  nextBreakAt,
  pauseClock,
  rebuyClosesAt,
  rebuyOpen,
  resumeClock,
  tournamentError,
  type AddonSettings,
  type Bust,
  type Level,
  type TournamentSettings,
  type TournamentState,
} from './tournament'

export type Settings = {
  sb: number
  bb: number
  startingStack: number // закуп при посадке
  maxSeats: number
  rebuyMaxBB: number | null // докуп за раз — не больше стольких больших блайндов; 0 — без докупов, null — без предела
  cards: CardsMode // у столов до этапа 2 поля нет — живые карты
  // Время на ход, секунд (TURN_MIN_S…TURN_MAX_S); null — без таймера. У столов до #75 полей нет — выкл
  turnSeconds?: number | null
  // Запас времени (#223), секунд на игрока: одно из TIME_BANK_PRESETS; только вместе с turnSeconds.
  // null — нет; у столов до него поля нет — нет
  timeBank?: number | null
  autoStart?: AutoStart // следующая раздача сама — пауза после раздачи банков
  // Вид стола (#77) — выбор ведущего из готовых; у столов до него полей нет — зелёное и классика
  felt?: Felt
  cardBack?: CardBack
  // Турнир (#78): режим стола; у столов до него полей нет — кэш без анте.
  // В турнире sb и bb — стартовые блайнды, startingStack — стартовый стек, ante не действует
  format?: TableFormat
  ante?: number // анте кэша с каждого, фишек; 0 — нет
  // Страддл кэша (#222, Р-91): UTG каждую раздачу вслепую ставит 2 ББ; задаётся только при создании стола.
  // В турнире не действует; у столов до него поля нет — без страддла. Р-135 (#377): true — обязательный (как было),
  // 'optional' — по желанию: ставит UTG, отметивший «Страддл в мою раздачу UTG» (straddleNext); false — нет
  straddle?: StraddleMode
  // Рестраддл (#378, Р-135): за страддлом UTG следующие по кругу до кнопки, отметившие straddleNext, удваивают его
  // вслепую (startHand). Только кэш вместе со страддлом (true или 'optional'), только при создании; нет поля (и у
  // столов до него) — нет
  restraddle?: true
  tournament?: TournamentSettings // структура турнира; есть, когда format — 'tournament'
  // HUD вечера (#79): true — видят все, иначе каждый только свой. У столов до него поля нет — только свой
  publicHud?: boolean
  // «Ход раздачи по касанию банка» (#258): false — касание банка панель не открывает; журнал ходов в раздаче
  // остаётся (подсказка для удобства, не тайна). У столов до него поля нет — вкл
  liveHand?: boolean
  // Игра (#80): холдем, омаха или шорт-дек (#81) — при любых картах; у столов до него поля нет — холдем.
  // Своя игра (#224) — id одной из games, только карты на телефонах.
  // limit — у омахи: пот-лимит (нет поля — он), без лимита или фикс-лимит; у холдема действует только фикс-лимит
  // (#334), остальное — без лимита; шорт-дек — всегда без лимита; у своей игры лимит — из её описания (limitFor)
  game?: TableGameId
  limit?: Limit
  // Свои игры стола (#224, Р-85): описания, до OWN_GAMES_MAX, id без повторов; только карты на телефонах.
  // У столов до него поля нет — своих игр нет
  games?: OwnGame[]
  // «Микс» (#166, Р-57): игру между раздачами предлагает батон, смена — голосованием; только карты
  // на телефонах. mixAgainst — доля «против», при которой смена ещё проходит (нет поля — половина).
  // У столов до него полей нет — выкл
  mix?: boolean
  mixAgainst?: MixShare
  // «Программа вечера» (#421, Р-153): игры стола сменяются сами; задаётся только при создании, только карты на
  // телефонах, не вместе с «Миксом». Программа сама ставит game и limit. Нет поля (и у столов до неё) — программы нет
  program?: Program
  // «Прогнать несколько раз» (#167, Р-58): до скольких раз; 1 — нет. Только карты на телефонах; кэш и турнир.
  // У столов до него поля нет — нет
  maxRuns?: MaxRuns
  // Вскрытие (#279): нет поля — все открывают; 'auto' — «Мак сам»: проигравший, которого не обязывают показывать,
  // сбрасывает карты без показа (showdownOpen); 'manual' (#286) — «Мак по выбору»: он же решает сам кнопками
  // за паузу MuckVote, не решил — карты открываются. Только карты на телефонах; меняется между раздачами
  muck?: MuckMode
  // «Стол закрыт» (#313): новые по ссылке не садятся (sit — отказ CLOSED_ERROR), свои возвращаются по токену.
  // Ведущий меняет в любой момент (closeTable); у столов до него поля нет — открыт
  closed?: boolean
  // Бомб-пот (#338, Р-126): только кэш и карты на телефонах; ведущий меняет между раздачами (tableSettings, null —
  // выключить). Нет поля (и у столов до него) — бомб-пота нет
  bombPot?: BombPot
}

// Бомб-пот (#338, Р-126): bb — взнос с каждого в BB стола (BOMB_BB_MIN…BOMB_BB_MAX); every — само каждые N раздач
// (номер раздачи делится на N), 0 — только по слову ведущего (bombNext); boards — бордов раздачи (1…BOMB_BOARDS_MAX),
// вместо числа бордов игры
export type BombPot = { bb: number; every: number; boards: number }

export const BOMB_BB_MIN = 1
export const BOMB_BB_MAX = 20
export const BOMB_BOARDS_MAX = 5
// Что предлагает форма, когда бомб-пот включают
export const DEFAULT_BOMB_POT: BombPot = { bb: 2, every: 0, boards: 2 }

// Отказ посадки на закрытый стол (#313)
export const CLOSED_ERROR = 'Стол закрыт ведущим'

// Режимы вскрытия: «Мак сам» (#279), «Мак по выбору» (#286)
export const MUCK_MODES = ['auto', 'manual'] as const
export type MuckMode = (typeof MUCK_MODES)[number]

// «Мак по выбору» (#286): сколько идёт пауза выбора, мс
export const MUCK_VOTE_MS = 7000

// Пауза выбора «Показать или сбросить» после раздачи банков (#286). hand — номер раздачи; players — кто решает
// (кого «Мак сам» сбросил бы), по местам; answers — ответ каждого: true — «Показать», false — «Сбросить»
export type MuckVote = {
  hand: number
  deadline: number
  players: string[]
  answers: Record<string, boolean>
}

export type TableFormat = 'cash' | 'tournament'

// Страддл кэша (Р-91, Р-135): true — обязательный, 'optional' — по желанию, false (или нет поля) — нет
export type StraddleMode = boolean | 'optional'

// Страддл стола «по желанию» (#377): только кэш; турнир его не знает
export function straddleOptional(settings: Settings): boolean {
  return settings.format !== 'tournament' && settings.straddle === 'optional'
}

// Можно отмечать «Страддл в мою раздачу UTG» (#377, #378): стол «по желанию» или обязательный с рестраддлом (тогда
// отметка — на звенья 2 и дальше); только кэш
export function straddleMarkable(settings: Settings): boolean {
  return straddleOptional(settings) || (settings.format !== 'tournament' && settings.straddle === true && settings.restraddle === true)
}

export type AutoStart = 'off' | 'fast' | 'medium' | 'slow'

export const FELTS = ['green', 'blue', 'burgundy', 'graphite'] as const
export type Felt = (typeof FELTS)[number]

export const CARD_BACKS = ['classic', 'blue', 'green', 'geo'] as const
export type CardBack = (typeof CARD_BACKS)[number]

// Пауза перед раздачей «сама», мс
export const AUTO_START_MS: Record<Exclude<AutoStart, 'off'>, number> = { fast: 3000, medium: 6000, slow: 10_000 }
// Пауза после вскрытия (#384, Р-136) — не короче, мс; к ней — время докрутки общих карт (showdownPause)
export const SHOWDOWN_MIN_MS = 6000

export const TURN_MIN_S = 10
export const TURN_MAX_S = 300

// Запас времени (#223, как у PokerStars): начальный на выбор, каждые TIME_BANK_EVERY раздач стола
// всем за столом +TIME_BANK_ADD_S, но не больше TIME_BANK_MAX_S
export const TIME_BANK_PRESETS = [15, 30, 60]
export const TIME_BANK_ADD_S = 5
export const TIME_BANK_EVERY = 10
export const TIME_BANK_MAX_S = 60

// Два истечения хода подряд — игрок пропускает раздачи
export const TIMEOUTS_TO_SIT_OUT = 2

export const DEFAULT_SETTINGS: Settings = {
  sb: 5,
  bb: 10,
  startingStack: 1000,
  maxSeats: 9,
  rebuyMaxBB: null,
  cards: 'live',
  turnSeconds: null,
  autoStart: 'off',
  felt: 'green',
  cardBack: 'classic',
}

// Описание игры для новой раздачи: карты на телефонах — игра стола (нет поля — холдем); живые — null.
// У столов до этапа 2 поля cards нет — живые. По нему сервер знает, какую колоду тасовать
export function gameFor(settings: Settings): GameDef | null {
  if (settings.cards !== 'phones') return null
  const own = ownGameOf(settings)
  return own ? ownGameDef(own) : GAMES[builtInOf(settings)]
}

// Предел ставки новой раздачи (#80): омаха — по настройке, по умолчанию пот-лимит; холдем — фикс-лимит (#334, Р-123),
// если он в настройке, иначе без лимита: 'pot' у холдема не действует — стол омахи пот-лимит, сменённый «Миксом»
// на холдем, держит его; шорт-дек — без лимита; своя игра (#224) — из описания. Живые карты — тоже: лимит считает программа
export function limitFor(settings: Settings): Limit {
  const own = ownGameOf(settings)
  if (own) return own.limit
  const game = builtInOf(settings)
  if (game === 'omaha') return settings.limit ?? 'pot'
  return game === 'holdem' && settings.limit === 'fixed' ? 'fixed' : 'nolimit'
}

// Своя игра стола (#224): описание из games по id игры; встроенная или нет такой — null
export function ownGameOf(settings: Settings): OwnGame | null {
  const id = settings.game
  return isOwnGameId(id) ? (settings.games?.find((g) => g.id === id) ?? null) : null
}

// За столом идёт игра без блайндов — стад с bring-in (#397, Р-151): большого блайнда нет, поэтому вернувшемуся ждать и
// ставить нечего, а отметки «Отойду перед своим BB», «Поставить BB» и страддла ждут игры с блайндами («Микс»)
function noBlinds(settings: Settings): boolean {
  return isBringIn(ownGameOf(settings))
}

// Встроенная игра стола; своя — холдем (до неё не доходит: settingsError не пускает чужой id)
function builtInOf(settings: Settings): GameId {
  const id = settings.game ?? 'holdem'
  return Object.hasOwn(GAMES, id) ? (id as GameId) : 'holdem'
}

// Ведущий вне сети дольше этого — остальные могут взять ведение
export const HOST_TAKEOVER_MS = 60_000

export type TablePlayer = {
  id: string
  name: string
  regularId: string | null // постоянный игрок из списка ведущего (Р-12); null — гость
  seat: number // номер места, 0…maxSeats−1
  chips: number // стек между раздачами
  buyIn: number // закуплено всего: закуп и докупы
  // Кэш — пропускает раздачи: не сдают, блайнды не платит. Турнир (#323) — «отошёл»: сдают, блайнды и анте платит,
  // в его ход сразу чек или сброс (autoAway)
  sittingOut: boolean
  online: boolean
  offlineSince: number | null
  // Кэш (#323), у столов до него полей нет — нет. sitOutBB — «Отойду перед своим BB»: играет, а перед раздачей, где BB
  // выпал бы ему, встаёт сам (start). outAt — встал: номер последней сданной тогда раздачи (handCount); сдана новая —
  // возврат с выбором (returnOwesBB). waitBB — «Ждать свой BB»: пропускает, пока BB не выпадет ему (тогда start
  // возвращает его сам). postBB — «Поставить BB и играть»: в следующей своей раздаче ставит BB вслепую сверх блайндов
  sitOutBB?: true
  outAt?: number
  waitBB?: true
  postBB?: true
  // Страддл «по желанию» (#377, Р-135): «Страддл в мою раздачу UTG» — в ближайшей обычной раздаче, где он UTG,
  // ставит 2 ББ вслепую (start); после неё отметка снята. У столов до него поля нет — нет
  straddleNext?: true
}

export type ChipLogEntry =
  | { kind: 'buyin'; playerId: string; amount: number; at: number }
  | { kind: 'rebuy'; playerId: string; by: string; from: number; to: number; at: number }
  | { kind: 'rebuyDeclined'; playerId: string; by: string; amount: number; at: number }
  | { kind: 'set'; playerId: string; by: string; from: number; to: number; at: number }
  // Аддон турнира (#358, Р-129): стек from → to (+ фишки аддона), цена — рубли в призовой фонд
  | { kind: 'addon'; playerId: string; by: string; from: number; to: number; price: number; at: number }
  // Ушёл со стола с остатком; имя и постоянный — чтобы назвать ушедшего в итоге вечера (у записей до #60 их нет)
  | { kind: 'leave'; playerId: string; by: string; chips: number; at: number; name?: string; regularId?: string | null }

export type HandResult = {
  number: number
  pots: { amount: number; winners: string[] }[]
  payouts: Record<string, number>
  record?: HandRecord // карты на телефонах — полная запись раздачи
  // «Докрутить борд» (#297, Р-112): раздача кончилась пасом до ривера — карты стола, что вышли бы следующими
  // (boardRunout). Только на экран: в запись, историю (finishedHand) и копию не идёт; новая раздача — поля нет.
  // Стол полный, вскрытие, живые карты — поля нет
  runout?: Card[]
}

// Карты, видные только самому игроку (#278): id игрока → его карты по порядку сдачи
export type HiddenCards = Record<string, Card[]>

// Запись до #278: один игрок — взявший банк без вскрытия
export type OldHidden = { playerId: string; cards: Card[] }

// Запись раздачи с картами — под журнал раздач (этап 3). Карты сбросивших — только в hidden
export type HandRecord = {
  game: GameDef
  sb: number
  bb: number
  ante?: number // анте раздачи (#78); нет — без анте
  limit?: Limit // лимит раздачи (#421): у стола к концу вечера он уже может быть другим. У записей до #421 поля нет
  seats: { id: string; name: string; chips: number }[] // по местам; стек в начале раздачи
  button: number // индекс в seats
  board: Card[]
  log: HandLogEntry[] // ходы по кругам торгов
  shown: Record<string, (Card | null)[]> // видны всем: дошедшие до вскрытия, открытые и показанные; null — не показана
  hands: Record<string, string> // у дошедших до вскрытия — что у него: «Две пары, короли и семёрки»
  // У дошедших до вскрытия — лучшая пятёрка: сначала карты комбинации, затем кикеры (#96); у записей до неё поля нет
  best?: Record<string, Card[]>
  // Карты, видные только самому игроку, пока не покажет (#278): взявший банк без вскрытия и сбросившие; показал все —
  // его здесь нет. У записей до #278 — один взявший без вскрытия (OldHidden) или null. Читать — через hiddenOf
  hidden: HiddenCards | OldHidden | null
  // Бомб-пот (#338, Р-126): взнос с каждого, фишек (в log — записями 'ante'); блайндов в раздаче не было — по местам
  // их не восстанавливать. Обычная раздача (и записи до него) — поля нет
  bomb?: number
  // «Прогнать несколько раз» (#167, Р-58): каждый борд — карты, что у дошедших на нём, их пятёрки и победители
  // каждого банка (по порядку банков). Первый — тот же, что board, hands и best. Прогон один — поля нет
  runs?: RunRecord[]
  // Борды игры (#336, Р-125): сколько бордов сдавала раздача (2–5) — тогда runs — её борды, а не прогоны. Один борд
  // или прогон — поля нет
  boards?: number
  // Хай/лоу (#227), первый борд: у дошедших с лоу — «Лоу 8-6-4-3-A» (lows) и его пять карт (lowBest); у каждого
  // банка — взявшие старшую половину (hi) и младшую (lo; пусто — лоу не было, весь банк хаю). У других игр
  // и у записей до #227 полей нет
  lows?: Record<string, string>
  lowBest?: Record<string, Card[]>
  split?: PotSplit[]
  // Сбросили без показа на вскрытии (#279, «Мак сам»), по местам: их карты — в hidden, а рука, пятёрка и лоу
  // (hands, best, lows, lowBest, у бордов — тоже) другим телефонам не приходят (recordFor). Мака не было
  // (и у записей до #279) — поля нет
  mucked?: string[]
  // Открытия своих закрытых (#340, Р-127): кто какие карты открыл и после какого круга торгов, по порядку (как
  // cards.reveals раздачи); открытые видны всем — и в shown. Открытий не было (и у записей до #340) — поля нет
  reveals?: Reveal[]
  // Сбросы (#388): кто, после какого круга торгов и сколько карт сбросил, по порядку (как cards.discards раздачи). Сами
  // карты телефону — только свои (recordFor), и после вскрытия, и после «Показать»; в shown и hidden их нет. Сброса не
  // было (и у записей до #388) — поля нет. Обмены дро (#392) — здесь же: и «не менял» (count 0), у своих ещё пришедшие
  // карты (drawn)
  discards?: Discard[]
}

export type PotSplit = { hi: string[]; lo: string[] }

// Закрытые карты записи по игрокам — и у записей до #278 (один игрок); записи нет — пусто
export function hiddenOf(record: HandRecord | undefined | null): HiddenCards {
  const h = record?.hidden
  if (!h || typeof h !== 'object') return {}
  if (isOldHidden(h)) return { [h.playerId]: h.cards }
  return h as HiddenCards
}

function isOldHidden(h: object): h is OldHidden {
  const old = h as Partial<OldHidden>
  return typeof old.playerId === 'string' && Array.isArray(old.cards)
}

// winners — у каждого банка лучшая старшая рука на этом борде; хай/лоу (#227) — ещё лоу борда, как у HandRecord
export type RunRecord = {
  board: Card[]
  hands: Record<string, string>
  best: Record<string, Card[]>
  winners: string[][]
  lows?: Record<string, string>
  lowBest?: Record<string, Card[]>
  split?: PotSplit[]
}

export type TableState = {
  hostId: string
  settings: Settings
  players: TablePlayer[]
  buttonSeat: number | null // место кнопки в прошлой раздаче
  handCount: number
  hand: Hand | null // null — между раздачами
  lastHand: HandResult | null
  rebuyRequests: { playerId: string; amount: number }[] // ждут ответа ведущего
  approvedRebuys: { playerId: string; amount: number; by: string }[] // «да» во время раздачи — в стек после неё
  chipLog: ChipLogEntry[]
  // Время (#75); у столов до него полей нет — таймера, перерыва и раздачи «сама» нет
  turn?: TurnClock | null // срок текущего хода; null — таймер не идёт
  paused?: boolean // «Перерыв»: новая раздача не начинается, таймер стоит
  nextHandAt?: number | null // когда начнётся раздача «сама»; null — не начнётся
  // До какого мига показан итог последней раздачи (Р-136): раньше раздача «сама» не начнётся, и взведённая заново
  restUntil?: number
  timeouts?: Record<string, number> // истечений хода подряд у игрока
  // Запас времени (#223): сколько осталось у игрока, мс, — без идущего хода; у столов до него поля нет — запаса нет
  timeBank?: Record<string, number>
  // Турнир (#78): часы уровней, места, призы; null — турнир не начат или стол — кэш. У столов до #78 поля нет
  tournament?: TournamentState | null
  // HUD вечера (#79): счётчики по игрокам за этот стол, прибавляются в конце раздачи (hud.ts).
  // У столов до #79 поля нет — с нуля
  hud?: Hud
  // «Микс» (#166): идущее голосование за игру и итог последнего; у столов до него полей нет — нет
  mixVote?: MixVote | null
  mixResult?: MixResult | null
  // «Программа вечера» (#421): где она стоит — какая игра, что дальше, счёт и отметки ведущего; программы нет — поля нет
  program?: ProgramState
  // «Прогнать несколько раз» (#167): идущий выбор в раздаче; у столов до него поля нет — нет
  runVote?: RunVote | null
  // «Мак по выбору» (#286): идущая пауза выбора после раздачи; у столов до него поля нет — нет
  muckVote?: MuckVote | null
  // Шаг «игрок выбирает свои карты» (#340, Р-127): идущая пауза выбора между кругами торгов; у столов до него поля
  // нет — нет. Телефону — только свой ответ (viewFor)
  cardPick?: CardPick | null
  // «Перемешать места» (#316): итог розыгрыша кнопки — до начала следующей раздачи; у столов до него поля нет — нет
  seatDraw?: SeatDraw | null
  // Бомб-пот (#338): ведущий сказал «в следующей раздаче» (bombNext) — снимается, когда раздача началась. Нет — поля нет
  bombNext?: true
  // Сделка в турнире (#359, Р-129): идущее голосование и итог отказа — до начала следующей раздачи; состоялась —
  // tournament.deal. У столов до неё полей нет — нет
  dealVote?: DealVote | null
  dealResult?: DealResult | null
}

// Голосование за сделку (#359): by — предложивший; players и amounts — участники (с фишками, по стеку сверху) и их
// доли, ₽; deadline — срок; answers — ответы участников (предложивший с фишками — сразу «да»)
export type DealVote = { by: string; players: string[]; amounts: number[]; deadline: number; answers: Record<string, boolean> }

// Сделки нет: refusedBy — кто сказал «Нет»; null — не ответили в срок
export type DealResult = { refusedBy: string | null }

export const DEAL_VOTE_MS = 60_000 // срок ответов на сделку

// Отказ начать раздачу и предложить игру «Микса», пока идёт голосование за сделку
export const DEAL_WAIT = 'Идёт сделка — дождитесь ответов'

// Срок хода: ход — номер раздачи и число ходов в ней (log), чтобы будильник не принял старый срок за новый.
// bank (#223) — время на ход вышло и идёт запас: чей и с какого мгновения (deadline — его конец); нет поля — идёт время на ход
export type TurnClock = { hand: number; move: number; deadline: number; bank?: { playerId: string; from: number } }

export type Result = { ok: true; state: TableState } | { ok: false; error: string }

export function createTable(
  hostId: string,
  hostName: string,
  settings: Partial<Settings>,
  now: number,
  hostRegularId: string | null = null,
): Result {
  const s = { ...DEFAULT_SETTINGS, ...settings }
  // «Стол закрыт» (#313) — не настройка создания: новый стол открыт, закрывает ведущий за столом
  delete s.closed
  const error = settingsError(s)
  if (error) return { ok: false, error }
  const state: TableState = {
    hostId,
    settings: s,
    players: [],
    buttonSeat: null,
    handCount: 0,
    hand: null,
    lastHand: null,
    rebuyRequests: [],
    approvedRebuys: [],
    chipLog: [],
    turn: null,
    paused: false,
    nextHandAt: null,
    timeouts: {},
    tournament: null,
    hud: {},
    ...(s.program ? { program: newProgram(s.program, now) } : {}),
  }
  const sitError = sit(state, hostId, hostName, now, hostRegularId)
  if (sitError) return { ok: false, error: sitError }
  alignProgram(state)
  return { ok: true, state }
}

// deck — перемешанная колода (тасует сервер): для новой раздачи с картами на телефонах, а на ответ обмена (#392) — заново
// перемешанная полная колода игры этой раздачи
export function handle(state: TableState, from: string, message: unknown, now: number, deck?: Card[]): Result {
  if (!isRecord(message) || message.v !== PROTOCOL_VERSION) return { ok: false, error: VERSION_ERROR }
  const next = structuredClone(state)
  const error = apply(next, from, message as ClientBody, now, deck) ?? advance(next, now)
  if (error) return { ok: false, error }
  closeVote(next, now)
  closeDeal(next, now)
  closeMuck(next, now)
  endWait(next, now)
  rearm(next, now)
  clock(next, now)
  return { ok: true, state: next }
}

// Ход раздачи после любой перемены: за отошедших в турнире (autoAway), пауза выбора карт (#340, runPick), раздача
// банков (settle). Ошибка — строка
function advance(state: TableState, now: number): string | null {
  return autoAway(state) ?? runPick(state, now) ?? settle(state, now)
}

// Ближайший срок стола — истечение хода, раздача «сама», закрытие ребая, пока его ждут (#94), или
// конец голосования «Микса» (#166), выбора «сколько раз прогнать» (#167), паузы «Мак по выбору» (#286) или паузы
// выбора карт (#340), начало и конец перерыва по расписанию (#357), срок ответов на сделку (#359); нет — null.
// По нему сервер ставит будильник
export function nextDeadline(state: TableState): number | null {
  const t = state.settings.tournament
  const rebuyCloses = t && state.tournament && alone(state) ? rebuyClosesAt(t, state.tournament) : null
  const votes = [
    state.mixVote?.deadline,
    state.runVote?.deadline,
    state.muckVote?.deadline,
    state.cardPick?.deadline,
    state.dealVote?.deadline,
  ]
  const times = [state.turn?.deadline, state.nextHandAt, rebuyCloses, breakDeadline(state), ...votes].filter(
    (x): x is number => typeof x === 'number',
  )
  return times.length > 0 ? Math.min(...times) : null
}

// Будильник сервера: ребай закрылся, пока его ждали, — турнир окончен; истёк ход — за игрока
// чек, если можно, иначе пас («время вышло»); кончилось голосование «Микса» — итог, раздача «сама»
// взводится заново (раздача тем же будильником не начинается: колоду сервер тасует по игре стола до вызова);
// кончился выбор «сколько раз прогнать» (#167) — прогон и раздача банков; кончилась пауза «Мак по выбору» (#286) —
// карты не ответивших открываются, раздача «сама» взводится с полной паузы;
// пора — новая раздача (deck — колода от сервера, как на start). Сверяет срок с состоянием: сработал
// раньше срока или повторно — null, стол не меняется
export function onTime(state: TableState, now: number, deck?: Card[]): TableState | null {
  const closed = closeRebuyWait(state, now)
  if (closed) return closed
  // Перерыв по расписанию (#357) — раньше раздачи «сама»: в его срок новая раздача уже не начинается
  const onBreak = breakTick(state, now)
  if (onBreak) return onBreak
  const runs = state.runVote
  if (runs && now >= runs.deadline) {
    const next = structuredClone(state)
    if (settle(next, now)) return null
    closeMuck(next, now)
    endWait(next, now)
    rearm(next, now)
    clock(next, now)
    return next
  }
  const muck = state.muckVote
  if (muck && now >= muck.deadline) {
    const next = structuredClone(state)
    closeMuck(next, now)
    endWait(next, now)
    rearm(next, now)
    clock(next, now)
    return next
  }
  const vote = state.mixVote
  if (vote && now >= vote.deadline) {
    const next = structuredClone(state)
    closeVote(next, now)
    rearm(next, now)
    clock(next, now)
    return next
  }
  // Сделка (#359): срок вышел, а ответили «да» не все — сделки нет («не ответили»), раздача «сама» взводится заново
  const deal = state.dealVote
  if (deal && now >= deal.deadline) {
    const next = structuredClone(state)
    closeDeal(next, now)
    rearm(next, now)
    clock(next, now)
    return next
  }
  // Пауза выбора карт (#340) — и в «Перерыв»: не ответившим — по умолчанию, раздача идёт дальше; обмен (#392) — чей
  // черёд, «не меняет», срок следующего — полный. Колоды это не требует: свою раздача держит сама
  const pick = state.cardPick
  if (pick && now >= pick.deadline) {
    const next = structuredClone(state)
    if (advance(next, now)) return null
    // Сброс при ва-банке (#388) — раздача этим же будильником может кончиться: как после хода
    closeMuck(next, now)
    endWait(next, now)
    rearm(next, now)
    clock(next, now)
    return next
  }
  const hand = state.hand
  const turn = state.turn
  if (hand && turn && now >= turn.deadline && sameTurn(turn, hand) && !state.paused) {
    const next = structuredClone(state)
    // Запас (#223): время на ход вышло, а у игрока в сети есть запас — срок продлевается на весь запас,
    // в журнале ходов пометки нет. Вне сети запас не тратится; ушёл из сети уже на запасе — срок прежний
    const id = hand.seats[hand.toAct].id
    const bank = bankOf(state, id)
    if (!turn.bank && bank > 0 && state.players.find((p) => p.id === id)?.online) {
      next.turn = { ...turn, deadline: turn.deadline + bank, bank: { playerId: id, from: turn.deadline } }
      return next
    }
    if (expire(next, now)) return null
    alignProgram(next)
    clock(next, now)
    return next
  }
  if (!hand && typeof state.nextHandAt === 'number' && now >= state.nextHandAt) {
    const next = structuredClone(state)
    next.nextHandAt = null
    // Не начать (меньше двоих с фишками, перерыв) — раздача «сама» стоит до ведущего. Турнир (#323): первые по кругу
    // отошедшие ходят сразу (autoAway); бомб-пот с открытием после первого круга (#340) — сразу пауза выбора
    if (!next.paused && start(next, deck, now) === null) advance(next, now)
    clock(next, now)
    return next
  }
  return null
}

// Истёк ход: тот же ход, что у ведущего «Пропустить», с пометкой в журнале раздачи.
// Истечений подряд TIMEOUTS_TO_SIT_OUT — игрок пропускает раздачи (кэш) или отошёл (турнир, #323: дальше за него
// ход сразу — autoAway). Ошибка — строка
function expire(state: TableState, now: number): string | null {
  const hand = state.hand as Hand
  const id = hand.seats[hand.toAct].id
  const error = skip(state)
  if (error) return error
  const entry = hand.log[hand.log.length - 1]
  if (entry) entry.timeout = true
  const timeouts = (state.timeouts ??= {})
  timeouts[id] = (timeouts[id] ?? 0) + 1
  const p = state.players.find((x) => x.id === id)
  if (p && timeouts[id] >= TIMEOUTS_TO_SIT_OUT) {
    goOut(state, p)
    delete timeouts[id]
  }
  return advance(state, now)
}

// Игрок встал: в кэше (#323) — с номером последней сданной раздачи (вернётся после новой — с выбором) и без отметок;
// уже стоял — номер прежний
function goOut(state: TableState, p: TablePlayer): void {
  const was = p.sittingOut
  p.sittingOut = true
  if (state.settings.format === 'tournament') return
  delete p.sitOutBB
  delete p.postBB
  delete p.waitBB
  delete p.straddleNext
  if (!was || typeof p.outAt !== 'number') p.outAt = state.handCount
}

// Вернулся в раздачи (кэш, #323): без отметок ожидания
function comeBack(p: TablePlayer): void {
  p.sittingOut = false
  delete p.outAt
  delete p.waitBB
}

// Турнир (#323): ход дошёл до отошедшего — за него сразу чек, если можно, иначе сброс, без таймера и без пометки
// истечения; подряд несколько отошедших — цепочкой, до первого не отошедшего или конца торгов. Кэш — ничего
function autoAway(state: TableState): string | null {
  if (state.settings.format !== 'tournament') return null
  for (let hand = state.hand; hand && hand.toAct !== -1; hand = state.hand) {
    const id = hand.seats[hand.toAct].id
    if (state.players.find((p) => p.id === id)?.sittingOut !== true) return null
    const error = skip(state)
    if (error) return error
  }
  return null
}

// Кого сдают в следующей раздаче, не считая «ждущих свой BB» (#323): кэш — с фишками и не пропускают;
// турнир — все с фишками, и отошедшие. Игра без блайндов (#397) — и «ждущие свой BB»: его там не бывает
export function dealtNext(state: TableState): TablePlayer[] {
  const tournament = state.settings.format === 'tournament'
  const waiters = noBlinds(state.settings)
  return state.players.filter((p) => p.chips > 0 && (tournament || !p.sittingOut || (waiters && p.waitBB === true)))
}

// Кэш (#323): вернуться в раздачи — с выбором «Поставить BB и играть» или «Ждать свой BB»: игрок пропускает,
// с тех пор как встал, сдана хотя бы одна раздача, а играют без него хотя бы двое. Иначе (и в турнире, и пока идёт игра
// без блайндов, #397) — сразу
export function returnOwesBB(state: TableState, playerId: string): boolean {
  if (state.settings.format === 'tournament' || noBlinds(state.settings)) return false
  const p = state.players.find((x) => x.id === playerId)
  if (!p?.sittingOut || typeof p.outAt !== 'number' || state.handCount <= p.outAt) return false
  return dealtNext(state).filter((x) => x.id !== playerId).length >= 2
}

// Срок хода после любой перемены стола: новый ход — новый срок от now; тот же — срок прежний.
// Перерыв или таймер выключен — срока нет; идёт раздача — раздачи «сама» нет.
// Ход на запасе кончился — потраченное из запаса вычтено (spendBank), новый ход — снова полное время на ход
function clock(state: TableState, now: number): void {
  spendBank(state, now)
  const hand = state.hand
  if (hand) state.nextHandAt = null
  const seconds = state.settings.turnSeconds ?? null
  if (!hand || hand.toAct === -1 || seconds === null || state.paused) {
    state.turn = null
    return
  }
  if (state.turn && sameTurn(state.turn, hand)) return
  state.turn = { hand: hand.number, move: hand.log.length, deadline: now + seconds * 1000 }
}

function sameTurn(turn: TurnClock, hand: Hand): boolean {
  return turn.hand === hand.number && turn.move === hand.log.length && hand.toAct !== -1
}

// Запас игрока сейчас, мс, без идущего хода; за столом запаса нет (и у столов до #223) — 0
export function bankOf(state: TableState, playerId: string): number {
  return state.settings.timeBank ? (state.timeBank?.[playerId] ?? 0) : 0
}

// Ход шёл на запасе и кончился — сходил сам, за него, раздача окончена, «Перерыв»: из запаса — потраченное
// с конца времени на ход до now, один раз (срок снят). Тот же ход и не перерыв — ничего
function spendBank(state: TableState, now: number): void {
  const turn = state.turn
  const bank = turn?.bank
  if (!turn || !bank) return
  if (state.hand && sameTurn(turn, state.hand) && !state.paused) return
  const banks = state.timeBank
  if (banks && typeof banks[bank.playerId] === 'number') {
    banks[bank.playerId] = Math.max(0, banks[bank.playerId] - Math.max(0, now - bank.from))
  }
  state.turn = null
}

// Запас — всем за столом заново, по настройке; выкл — нет ни у кого
function resetBanks(state: TableState): void {
  const s = state.settings.timeBank ?? null
  state.timeBank = s ? Object.fromEntries(state.players.map((p) => [p.id, s * 1000])) : {}
}

// Каждые TIME_BANK_EVERY раздач стола — всем за столом +TIME_BANK_ADD_S, не больше TIME_BANK_MAX_S
function refillBanks(state: TableState, handNumber: number): void {
  if (!state.settings.timeBank || handNumber % TIME_BANK_EVERY !== 0) return
  const banks = (state.timeBank ??= {})
  for (const p of state.players) banks[p.id] = Math.min(TIME_BANK_MAX_S * 1000, (banks[p.id] ?? 0) + TIME_BANK_ADD_S * 1000)
}

// Раздача «сама» — через паузу из настроек; выкл, перерыв, идёт раздача, раздач ещё не было,
// турнир окончен или ждёт ребая, играть некому (кэш — с фишками и не пропускают меньше двоих; турнир, #323 —
// с фишками меньше двоих или все отошли), идёт голосование «Микса» (#166), за сделку (#359) или пауза «Мак по выбору»
// (#286: ждёт её конца) — нет
// ended — только что кончившаяся раздача (finishHand): пауза — по showdownPause; иначе — из настроек, но не раньше
// restUntil: проигравший ва-банк докупился сразу — отсчёт взводится заново, а итог ещё на экране (Р-136)
function armNext(state: TableState, now: number, ended?: Hand): void {
  const mode = state.settings.autoStart ?? 'off'
  const pause = mode === 'off' ? 0 : ended ? showdownPause(ended, mode) : AUTO_START_MS[mode]
  state.nextHandAt = mode !== 'off' && autoReady(state) ? Math.max(now + pause, state.restUntil ?? 0) : null
}

// Пауза перед раздачей «сама» после раздачи hand (#384, Р-136), мс. Кончилась вскрытием (карты на телефонах, в раздаче
// к концу больше одного) — не короче SHOWDOWN_MIN_MS и плюс докрутка: улицы с общими картами, открытые после
// последнего хода, по STREET_TOTAL_MS; бордов несколько (прогон несколько раз, #167; борды игры, #336) — плюс по улице
// на каждый следующий, как в dealPlan. Все сбросили, живые карты — пауза из настроек
export function showdownPause(hand: Hand, mode: Exclude<AutoStart, 'off'>): number {
  const pause = AUTO_START_MS[mode]
  const cards = hand.cards
  if (!cards || hand.seats.filter((s) => !s.folded).length < 2) return pause
  const rounds = cards.game.rounds
  // Последний ход — не анте и не взнос бомб-пота; ходов не было — бомб-пот начался с флопа (#338), иначе — до флопа
  const last = hand.log.filter((e) => e.type !== 'ante').at(-1)
  const moved = last ? rounds.findIndex((r) => r.street === last.street) : hand.bomb ? 1 : 0
  // Сброс при ва-банке (#388) — улицы до него открылись ещё перед паузой выбора: докрутка — только после него
  const dropped = cards.discards?.at(-1)?.street
  const at = Math.max(moved, dropped ? rounds.findIndex((r) => r.street === dropped) : 0)
  const streets = rounds.slice(Math.max(0, at) + 1).filter((r) => r.deal.some((d) => d.kind === 'board' && d.count > 0)).length
  const boards = Math.max(boardsOf(cards), cards.boards?.length ?? 1)
  const runout = streets > 0 ? (streets + boards - 1) * STREET_TOTAL_MS : 0
  return Math.max(pause, SHOWDOWN_MIN_MS) + runout
}

function autoReady(state: TableState): boolean {
  const ended = typeof state.tournament?.endedAt === 'number'
  const playing = dealtNext(state)
  // Отошедшие среди сдаваемых бывают только в турнире; в кэше пропуск — это «ждущий свой BB» в игре без блайндов (#397)
  const someone = playing.some((p) => !p.sittingOut || p.waitBB)
  const voting = Boolean(state.mixVote) || Boolean(state.muckVote) || Boolean(state.dealVote)
  return !state.hand && !state.paused && !voting && state.handCount > 0 && !ended && !alone(state) && playing.length >= 2 && someone
}

// После любой перемены между раздачами (#106): снова двое с фишками — докуп, возврат в раздачи,
// новый игрок, стек с нуля — раздача «сама» взводится; стало некому — снимается.
// Уже взведённая не сдвигается; идущую раздачу не трогает. Сначала — игра следующей раздачи (#421): от неё зависит,
// кого сдадут
function rearm(state: TableState, now: number): void {
  alignProgram(state)
  if (state.hand) return
  if (!autoReady(state)) state.nextHandAt = null
  else if (state.nextHandAt == null) armNext(state, now)
}

// Что видит телефон игрока playerId: без колоды и без чужих закрытых карт — ни в раздаче,
// ни в записи прошлой (закрытые карты взявшего без вскрытия и сбросивших — каждому только свои, #278).
// HUD «только свой» (#79) — без чужих счётчиков. null — не вошедший
export function viewFor(table: TableState, playerId: string | null): TableState {
  const hud = table.hud ?? {}
  const hideHud = !table.settings.publicHud && Object.keys(hud).some((id) => id !== playerId)
  // В записи прошлой есть чужое: закрытые карты или сброшенные (#388) — они закрыты и там, где на вскрытии показали все
  const closed = Object.keys(hiddenOf(table.lastHand?.record)).length > 0 || table.lastHand?.record?.discards !== undefined
  if (!table.hand?.cards && !closed && !hideHud) return table
  const view = structuredClone(table)
  const mine = playerId !== null ? view.hud?.[playerId] : undefined
  if (hideHud) view.hud = mine && playerId !== null ? { [playerId]: mine } : {}
  const cards = view.hand?.cards
  if (cards) {
    cards.deck = []
    for (const id of Object.keys(cards.hole)) if (id !== playerId) cards.hole[id] = publicCards(cards, id)
    if (cards.discards) cards.discards = ownDiscards(cards.discards, playerId)
  }
  // Пауза выбора карт (#340): чужой выбор до её конца не виден — только свой ответ. У обмена (#392) чей черёд — в turn,
  // а сколько сменили ответившие — в списке сбросов раздачи
  const pick = view.cardPick
  if (pick) {
    const mine = playerId !== null && Object.hasOwn(pick.answers, playerId) ? pick.answers[playerId] : undefined
    pick.answers = mine && playerId !== null ? { [playerId]: mine } : {}
  }
  const last = view.lastHand
  if (last?.record && closed) last.record = recordFor(last.record, playerId)
  return view
}

// Из закрытых карт записи — только свои; не вошедшему — ничьих
export function ownHidden(record: HandRecord, playerId: string | null): HiddenCards {
  const mine = playerId !== null ? hiddenOf(record)[playerId] : undefined
  return mine ? { [playerId as string]: mine } : {}
}

// Запись раздачи для телефона игрока playerId: закрытые карты — только свои (ownHidden); у чьих карт ещё закрыты
// (сбросил без показа на вскрытии, #279) — ни руки, ни пятёрки, ни лоу, и у бордов тоже. Показал все — видно всё,
// кроме сброшенных шагом сброса (#388): их карты — только свои, всегда
export function recordFor(record: HandRecord, playerId: string | null): HandRecord {
  const others = new Set(Object.keys(hiddenOf(record)).filter((id) => id !== playerId))
  const out: HandRecord = {
    ...record,
    hidden: ownHidden(record, playerId),
    ...(record.discards ? { discards: ownDiscards(record.discards, playerId) } : {}),
  }
  if (others.size === 0) return out
  const drop = <T>(m: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(m).filter(([id]) => !others.has(id)))
  const lowsOf = <T extends { lows?: Record<string, string>; lowBest?: Record<string, Card[]> }>(r: T) => ({
    ...(r.lows ? { lows: drop(r.lows) } : {}),
    ...(r.lowBest ? { lowBest: drop(r.lowBest) } : {}),
  })
  return {
    ...out,
    hands: drop(record.hands),
    ...(record.best ? { best: drop(record.best) } : {}),
    ...lowsOf(record),
    ...(record.runs ? { runs: record.runs.map((r) => ({ ...r, hands: drop(r.hands), best: drop(r.best), ...lowsOf(r) })) } : {}),
  }
}

// Начало вечера, мс, — первая запись журнала фишек: закуп ведущего при создании (createTable). По нему и коду комнаты
// назван вечер на телефоне (roomEvening), его же сервер шлёт в отметке «без записи» (#465)
export function tableStartedAt(table: TableState): number {
  return table.chipLog[0]?.at ?? 0
}

// Соединение игрока открылось или закрылось (зовёт сервер)
export function setOnline(state: TableState, playerId: string, online: boolean, now: number): TableState {
  const next = structuredClone(state)
  const p = next.players.find((x) => x.id === playerId)
  if (!p || p.online === online) return next
  p.online = online
  p.offlineSince = online ? null : now
  return next
}

function apply(state: TableState, from: string, msg: ClientBody, now: number, deck: Card[] | undefined): string | null {
  if (msg.type === 'sit') return sit(state, from, msg.name, now, msg.regularId)
  const me = state.players.find((p) => p.id === from)
  if (!me) return 'Вас нет за столом'
  const isHost = from === state.hostId
  const hostOnly = 'Это может только ведущий'
  switch (msg.type) {
    case 'start':
      if (!isHost) return hostOnly
      if (state.mixVote) return 'Идёт голосование за игру — дождитесь итога или нажмите «Без смены»'
      if (state.dealVote) return DEAL_WAIT
      if (state.muckVote) return MUCK_WAIT
      return state.paused ? 'Перерыв — сначала «Продолжить»' : start(state, deck, now)
    case 'tournamentRebuy':
      return tournamentRebuy(state, me, now)
    case 'tournamentAddon':
      return tournamentAddon(state, me, now)
    case 'endTournament':
      return isHost ? endTournament(state, now) : hostOnly
    case 'act':
      if (!state.hand) return 'Раздачи сейчас нет'
      if (!isAction(msg.action)) return 'Неизвестный ход — обновите приложение'
      return act(state.hand, from, msg.action) ?? resetTimeouts(state, from)
    case 'skip':
      return isHost ? skip(state) : hostOnly
    case 'award':
      return isHost ? award(state, msg.winners, now) : hostOnly
    case 'rebuy':
      return requestRebuy(state, me, msg.amount)
    case 'rebuyAnswer':
      return isHost ? answerRebuy(state, from, msg.playerId, msg.approve, now) : hostOnly
    case 'setStack':
      return isHost ? setStack(state, from, msg.playerId, msg.chips, now) : hostOnly
    case 'sitOut': {
      const id = msg.playerId ?? from
      if (id !== from && !isHost) return hostOnly
      // Ведущий из управления столом (playerId; и на одном телефоне, и у стола с ботами) — возврат без долга
      return sitOut(state, id, msg, isHost && msg.playerId !== undefined)
    }
    case 'sitOutBB':
      return markBB(state, me, msg.on)
    case 'straddleNext': {
      const id = msg.playerId ?? from
      if (id !== from && !isHost) return hostOnly
      return markStraddle(state, id, msg.on)
    }
    case 'moveSeat': {
      const id = msg.playerId ?? from
      if (id !== from && !isHost) return hostOnly
      return moveSeat(state, id, msg.seat)
    }
    case 'shuffleSeats':
      return isHost ? shuffleSeats(state, deck, now) : hostOnly
    case 'pause':
      return isHost ? pause(state, msg.paused === true, now) : hostOnly
    case 'breakMore':
      return isHost ? breakMore(state) : hostOnly
    case 'tableSettings':
      return isHost ? changeSettings(state, msg, now) : hostOnly
    case 'look':
      return isHost ? changeLook(state, msg) : hostOnly
    case 'closeTable':
      return isHost ? closeTable(state, msg.closed) : hostOnly
    case 'bombNext':
      return isHost ? markBomb(state, msg.on) : hostOnly
    case 'remove':
      return isHost ? remove(state, from, msg.playerId, now) : hostOnly
    case 'passHost': {
      if (!isHost) return hostOnly
      if (msg.to === from) return 'Вы уже ведущий'
      if (!state.players.some((p) => p.id === msg.to)) return 'Такого игрока нет за столом'
      state.hostId = msg.to
      return null
    }
    case 'takeHost':
      return takeHost(state, from, now)
    case 'show':
      return show(state, from, msg.cards)
    case 'mixPropose':
      return proposeGame(state, me, msg.game, now)
    case 'mixVote':
      return voteGame(state, me, msg.yes)
    case 'mixCancel':
      return isHost ? cancelVote(state) : hostOnly
    case 'programSkip':
      return isHost ? skipGame(state, msg.step, msg.on) : hostOnly
    case 'programHold':
      return isHost ? holdGame(state, msg.step, msg.on, now) : hostOnly
    case 'dealPropose':
      return proposeDeal(state, me, now)
    case 'dealVote':
      return voteDeal(state, me, msg.yes)
    case 'dealCancel':
      return cancelDeal(state, from)
    case 'runChoice':
      return chooseRuns(state, from, msg.times)
    case 'muck':
      return answerMuck(state, from, msg.show)
    case 'pickCards':
      return pickCards(state, from, msg, now, deck)
    default:
      return 'Неизвестное сообщение — обновите приложение'
  }
}

// Почему возврат кэша не прошёл без выбора (#323)
export const BACK_CHOICE = 'Выберите: поставить BB и играть или ждать свой BB'

// «Пропускать раздачи» (турнир — «Отойти») и возврат. Встал — со следующей раздачи (идущую, где сдан, доигрывает;
// в турнире его ход — сразу за него, autoAway). Возврат в кэше (#323): returnOwesBB — по выбору back: 'post' — сразу,
// в следующей раздаче ставит BB вслепую (postBB); 'wait' — пропускает дальше до своего BB (waitBB); без выбора — отказ.
// Не должен, турнир или ведущий за него (free) — сразу, без долга. Вернулся — истечения считаются заново
function sitOut(state: TableState, id: string, msg: Extract<ClientBody, { type: 'sitOut' }>, free: boolean): string | null {
  const p = state.players.find((x) => x.id === id)
  if (!p) return 'Такого игрока нет за столом'
  if (msg.sittingOut === true) {
    goOut(state, p)
    return null
  }
  if (!p.sittingOut) return resetTimeouts(state, id)
  if (free || !returnOwesBB(state, id)) comeBack(p)
  else if (msg.back === 'post') {
    comeBack(p)
    p.postBB = true
  } else if (msg.back === 'wait') p.waitBB = true
  else return BACK_CHOICE
  return resetTimeouts(state, id)
}

// «Отойду перед своим BB» (#323, только кэш): on — отметка, нет — снята. Стоит, пока игрок не встанет (start)
function markBB(state: TableState, me: TablePlayer, on: unknown): string | null {
  if (state.settings.format === 'tournament') return 'В турнире — «Отойти»: блайнды идут, карты сбрасываются сами'
  if (typeof on !== 'boolean') return 'Неизвестное сообщение — обновите приложение'
  if (on && me.sittingOut) return 'Вы уже пропускаете раздачи'
  if (on) me.sitOutBB = true
  else delete me.sitOutBB
  return null
}

// «Страддл в мою раздачу UTG» (#377, Р-135; кэш, стол «по желанию»): игрок — за себя, ведущий — за любого.
// Ставится и снимается когда угодно, в раздаче — со следующей; снимает её start (раздача, где он UTG) и goOut
function markStraddle(state: TableState, id: string, on: unknown): string | null {
  if (state.settings.format === 'tournament') return 'В турнире страддла нет'
  if (!straddleMarkable(state.settings)) return 'Страддл за этим столом — не по желанию'
  if (typeof on !== 'boolean') return 'Неизвестное сообщение — обновите приложение'
  const p = state.players.find((x) => x.id === id)
  if (!p) return 'Такого игрока нет за столом'
  if (on) p.straddleNext = true
  else delete p.straddleNext
  return null
}

// Бомб-пот «в следующей раздаче» (#338): ведущий между раздачами и во время раздачи (тогда — на следующую); on —
// отметка, нет — снята. Бомб-пот за столом выключен — отказ
function markBomb(state: TableState, on: unknown): string | null {
  if (typeof on !== 'boolean') return 'Неизвестное сообщение — обновите приложение'
  if (on && !state.settings.bombPot) return BOMB_OFF
  if (on) state.bombNext = true
  else delete state.bombNext
  return null
}

// Отказ «бомб-пот в следующей раздаче», когда настройки нет
export const BOMB_OFF = 'Бомб-пот за этим столом выключен'

// Бомб-пот новой раздачи (#338, Р-126): настройка стола, кэш и ведущий отметил «в следующей раздаче» или номер новой
// раздачи делится на every; иначе null — обычная раздача. Совпали — один бомб-пот
export function bombDue(state: TableState): BombPot | null {
  const b = state.settings.bombPot
  if (!b || state.settings.format === 'tournament') return null
  const number = state.handCount + 1
  return state.bombNext === true || (b.every > 0 && number % b.every === 0) ? b : null
}

// regularId — постоянный игрок; за столом он один: второй раз под ним не сесть
function sit(state: TableState, id: string, name: unknown, now: number, regularId: unknown): string | null {
  if (state.players.some((p) => p.id === id)) return 'Вы уже за столом'
  // Закрытый стол (#313) — и в кэше, и в турнире: закрывает и позднюю регистрацию
  if (state.settings.closed === true) return CLOSED_ERROR
  const lateError = lateEntryError(state, id, now)
  if (lateError) return lateError
  const trimmed = typeof name === 'string' ? name.trim() : ''
  if (!trimmed) return 'Нужно имя'
  const regular = typeof regularId === 'string' && regularId ? regularId : null
  if (regular && state.players.some((p) => p.regularId === regular)) return 'Этот игрок уже за столом'
  const taken = new Set(state.players.map((p) => p.seat))
  let seat = 0
  while (seat < state.settings.maxSeats && taken.has(seat)) seat++
  if (seat >= state.settings.maxSeats) return 'Стол заполнен'
  const chips = state.settings.startingStack
  state.players.push({
    id,
    name: trimmed,
    regularId: regular,
    seat,
    chips,
    buyIn: chips,
    sittingOut: false,
    online: true,
    offlineSince: null,
  })
  state.chipLog.push({ kind: 'buyin', playerId: id, amount: chips, at: now })
  // Поздняя регистрация (#312): в участники — в конец, бай-ин — в фонд (prizePool по entrants).
  // В идущую раздачу не попадает: её места заданы при начале — играет со следующей
  state.tournament?.entrants.push(id)
  // Запас (#223) — новый садится с начальным
  const bank = state.settings.timeBank ?? null
  if (bank) (state.timeBank ??= {})[id] = bank * 1000
  return null
}

// Вход в идущий турнир (#312): только пока открыта поздняя регистрация; до начала турнира и в кэше — null.
// Кто уже был участником (ушёл или убран), второй раз не входит — его бай-ин уже в фонде
function lateEntryError(state: TableState, id: string, now: number): string | null {
  const clock = state.tournament
  if (!clock) return null
  const t = state.settings.tournament
  if (clock.endedAt !== null) return 'Турнир окончен'
  const levels = t ? lateRegLevels(t) : 0
  if (!t || levels === 0) return 'Турнир уже идёт — новых не сажаем'
  if (!lateRegOpen(t, clock, now)) return `Регистрация закрыта — была до конца уровня ${levels}`
  if (clock.entrants.includes(id)) return 'Вы уже играли в этом турнире'
  return null
}

// Пересадка (#98): между раздачами (и в «Перерыв»), только на свободное место стола; фишек не стоит.
// Кнопка следующей раздачи — от прошлой по номерам мест (start): без «мёртвой кнопки», пересевший
// может пропустить или повторить блайнд. Двое на одно место — сел первый, второму — «занято»
function moveSeat(state: TableState, playerId: string, seat: unknown): string | null {
  if (state.hand) return 'Пересесть можно между раздачами'
  const p = state.players.find((x) => x.id === playerId)
  if (!p) return 'Такого игрока нет за столом'
  const max = state.settings.maxSeats
  if (typeof seat !== 'number' || !Number.isInteger(seat) || seat < 0 || seat >= max) return `Места за столом — с 1 по ${max}`
  if (p.seat === seat) return 'Уже на этом месте'
  if (state.players.some((x) => x.seat === seat)) return 'Место уже занято — выберите другое'
  p.seat = seat
  return null
}

// «Перемешать места» (#316): ведущий между раздачами (в «Перерыв» тоже; в турнире — до старта). Колода — 52 карты,
// перемешанные сервером (на одном телефоне — телефоном): по ней новая рассадка по тем же занятым местам и карта
// розыгрыша каждому, кто играет в следующей раздаче; у старшей — кнопка этой раздачи (start). Стеки, журнал
// фишек и докупы не трогает. Раздача «сама» после розыгрыша — с полной паузы
function shuffleSeats(state: TableState, deck: Card[] | undefined, now: number): string | null {
  if (state.settings.format === 'tournament' && state.tournament) return SHUFFLE_TOURNAMENT
  if (state.hand) return SHUFFLE_BETWEEN
  if (state.muckVote) return MUCK_WAIT
  const playing = buttonDrawers(state).map((p) => p.id)
  if (playing.length < 2) return 'Нужно хотя бы двое с фишками'
  if (!isSeatDeck(deck)) return SHUFFLE_NO_DECK
  const drawn = drawSeats(state.players, playing, deck)
  for (const p of state.players) p.seat = drawn.seats[p.id]
  state.seatDraw = { at: now, cards: drawn.cards, button: drawn.button as string }
  state.nextHandAt = null
  return null
}

// Кому карта розыгрыша кнопки (#316): с фишками и не пропускают раздачи. Игра без блайндов (#421) — все, кого сдадут: и
// «ждущие свой BB», они там в раздаче сразу
export function buttonDrawers(state: TableState): TablePlayer[] {
  return noBlinds(state.settings) ? dealtNext(state) : state.players.filter((p) => p.chips > 0 && !p.sittingOut)
}

// now — время начала: в турнире по нему уровень блайндов и анте; первая раздача запускает часы
function start(state: TableState, deck: Card[] | undefined, now: number): string | null {
  if (state.hand) return 'Раздача ещё идёт'
  if (typeof state.tournament?.endedAt === 'number') return 'Турнир окончен'
  if (state.dealVote) return DEAL_WAIT
  // Бомб-пот (#338): «Отойду перед своим BB» и «Жду свой BB» в нём не срабатывают — ждут обычной раздачи
  const bomb = bombDue(state)
  const { playing, leaving, joining } = whoPlays(state, bomb !== null)
  if (playing.length < 2) return 'Нужно хотя бы двое с фишками'
  // Карты на телефонах: описание игры — у раздачи (холдем или омаха), колода — от сервера. Бомб-пот — свои борды:
  // карт на столько не хватает — сколько хватает
  let deal: { game: GameDef; deck: Card[]; boards?: number } | undefined
  const game = gameFor(state.settings)
  if (game) {
    if (!isDeckOf(game, deck)) return 'Нет колоды — раздача не начата'
    const boards = bomb ? boardsFit(game, playing.length, deck.length, bomb.boards) : undefined
    if (cardsNeeded(game, playing.length, boards) > deck.length) return 'Карт в колоде на всех не хватит'
    deal = { game, deck, ...(boards !== undefined ? { boards } : {}) }
  }
  const t = state.settings.tournament
  if (state.settings.format === 'tournament' && t && !state.tournament) {
    const error = beginTournament(state, t, now)
    if (error) return error
  }
  const n = playing.length
  let button = buttonOf(state, playing)
  if (!bomb) state.buttonSeat = playing[button].seat
  else {
    // Бомб-пот (#338, человек 15.12): кнопка не двигается — раздача на кнопке прошлой (у прошлой не играющего места —
    // на играющем перед ним), следующая обычная — с той же кнопки, что без бомб-пота. Раздач ещё не было или
    // разыграна кнопка (#316) — кнопка этой раздачи та, что вышла бы, и она же — у следующей обычной
    const before = (button - 1 + n) % n
    const drawn = state.seatDraw ? playing.some((p) => p.id === state.seatDraw?.button) : false
    if (state.buttonSeat === null || drawn) state.buttonSeat = playing[before].seat
    else button = before
  }
  if (state.seatDraw) state.seatDraw = null
  // Итог отказа от сделки (#359) — до начала следующей раздачи
  if (state.dealResult) state.dealResult = null
  // Кэш (#323): отметившие «Отойду перед своим BB», кому он выпал, — встали, не сыграв эту; дождавшиеся своего BB — в игре
  for (const p of leaving) goOut(state, p)
  for (const p of joining) comeBack(p)
  // «Поставить BB и играть» — ставит в этой раздаче; кому BB и так выпал — без лишнего. Бомб-пот — долг остаётся
  // на следующую обычную; игра без блайндов (#397) — на следующую с блайндами
  const blinds = !bomb && !noBlinds(state.settings)
  const posts = blinds ? playing.filter((p) => p.postBB).map((p) => p.id) : []
  if (blinds) for (const p of playing) delete p.postBB
  state.handCount++
  programHandStarted(state, n, now)
  if (state.bombNext) delete state.bombNext
  // Докрутка прошлой (#297) — только до начала следующей: колода та же по составу, её карт в ходе раздачи телефону не слать
  if (state.lastHand) delete state.lastHand.runout
  const { sb, bb, ante } = blindsNow(state, now)
  // Страддл (#377, Р-135): обязательный — у каждого UTG; по желанию — если UTG отметил. В обычной раздаче отметка UTG
  // снята, поставил он или нет (шанс этой прошёл); вдвоём UTG нет, бомб-пот — отметки ждут следующей обычной, игра без
  // блайндов (#397) — следующей с блайндами
  // Рестраддл (#378): звенья 2 и дальше — по отметкам; поставивший звено — без отметки, до кого цепочка не дошла
  // (или оборвалась на нём из-за фишек) — с отметкой. Обязательный с рестраддлом: UTG ставит сам, его отметка — на
  // звенья, она остаётся
  const utg = n >= 3 && blinds ? playing[utgOf(n, button)] : undefined
  const cash = state.settings.format !== 'tournament'
  const mode = cash ? (state.settings.straddle ?? false) : false
  const straddle: StraddleStart =
    mode === false ? false : { forced: mode === true, restraddle: state.settings.restraddle === true, marked: playing.filter((p) => p.straddleNext).map((p) => p.id) }
  if (utg && mode !== true) delete utg.straddleNext
  const limit = limitFor(state.settings)
  state.hand = startHand(state.handCount, playing, button, sb, bb, deal, ante, limit, straddle, posts, bomb ? bomb.bb * bb : 0)
  for (const e of state.hand.log.filter((x) => x.type === 'straddle').slice(1)) {
    const p = playing.find((x) => x.id === e.playerId)
    if (p) delete p.straddleNext
  }
  return null
}

// Бордов бомб-пота при n в раздаче (#338): заданное, а не хватает карт колоды — сколько хватает (не меньше одного).
// Игра без общих карт (#391) — один: пустых бордов «хватает» всегда, и банк делился бы между одинаковыми пустыми
function boardsFit(game: GameDef, n: number, deckSize: number, boards: number): number {
  if (noBoardGame(game)) return 1
  let b = boards
  while (b > 1 && cardsNeeded(game, n, b) > deckSize) b--
  return b
}

// Сколько бордов бомб-пота влезает в колоду игры при seats за столом; 0 — и одного нет. Игра без общих карт (#391)
// настройку не ограничивает: у неё самой борд один (boardsFit), а число бордов — для других игр «Микса»
function boardsMax(game: GameDef, seats: number): number {
  const size = deckFor(game).length
  let b = 0
  while (b < BOMB_BOARDS_MAX && cardsNeeded(game, seats, b + 1) <= size) b++
  return b
}

// Кнопка новой раздачи — индекс в playing (по местам): у вытянувшего старшую карту розыгрыша (#316), если он играет;
// иначе — следующее играющее место по кругу после прошлой
function buttonOf(state: TableState, playing: TablePlayer[]): number {
  const prev = state.buttonSeat
  const after = prev === null ? -1 : playing.findIndex((p) => p.seat > prev)
  const drawn = state.seatDraw ? playing.findIndex((p) => p.id === state.seatDraw?.button) : -1
  return drawn !== -1 ? drawn : after === -1 ? 0 : after
}

// Чьё место — BB новой раздачи при таком составе (как в startHand: хедз-ап — не кнопка, иначе второй после неё)
function bigBlindOf(state: TableState, playing: TablePlayer[]): TablePlayer {
  const n = playing.length
  return playing[(buttonOf(state, playing) + (n === 2 ? 1 : 2)) % n]
}

// Кто играет новую раздачу, по местам (dealtNext). Кэш (#323): BB выпал отметившему «Отойду перед своим BB» —
// он встаёт (leaving), BB — следующему играющему по кругу, и так, пока BB не у неотмеченного; «ждущий свой BB», кому
// с ним за столом BB выпал бы, — в раздаче (joining), такой один. Меньше двоих — playing короче двух: раздачи нет.
// Бомб-пот (bomb, #338): BB нет — играют все сдаваемые, отметки ждут обычной раздачи. Игра без блайндов (#397) — так же, и
// «ждущие свой BB» — сразу в раздаче, без долга: иначе за столом без «Микса» они ждали бы вечно
function whoPlays(state: TableState, bomb = false): { playing: TablePlayer[]; leaving: TablePlayer[]; joining: TablePlayer[] } {
  const bySeat = (list: TablePlayer[]) => [...list].sort((a, b) => a.seat - b.seat)
  let playing = bySeat(dealtNext(state))
  const leaving: TablePlayer[] = []
  const joining: TablePlayer[] = []
  if (state.settings.format === 'tournament') return { playing, leaving, joining }
  if (noBlinds(state.settings)) return { playing, leaving, joining: playing.filter((p) => p.sittingOut) }
  if (bomb) return { playing, leaving, joining }
  const waiters = bySeat(state.players.filter((p) => p.chips > 0 && p.sittingOut && p.waitBB))
  while (playing.length >= 2) {
    const bb = bigBlindOf(state, playing)
    if (bb.sitOutBB) {
      leaving.push(bb)
      playing = playing.filter((p) => p !== bb)
      continue
    }
    if (joining.length > 0) break
    const waiter = waiters.find((w) => {
      const withHim = bySeat([...playing, w])
      return bigBlindOf(state, withHim) === w
    })
    if (!waiter) break
    joining.push(waiter)
    playing = bySeat([...playing, waiter])
  }
  return { playing, leaving, joining }
}

// «Начать турнир»: часы идут с этой минуты; играют все за столом, призы — заданные или по числу игроков
function beginTournament(state: TableState, t: TournamentSettings, now: number): string | null {
  const entrants = [...state.players].sort((a, b) => a.seat - b.seat).map((p) => p.id)
  const prizes = t.prizes ?? defaultPrizes(entrants.length)
  if (prizes.length > entrants.length) {
    return `Призовых мест — ${prizes.length}, а игроков — ${entrants.length}: поправьте призы`
  }
  state.tournament = { startedAt: now, pausedAt: null, pausedMs: 0, entrants, prizes, out: [], endedAt: null }
  return null
}

// Блайнды и анте новой раздачи: в турнире — уровня по часам, в кэше — из настроек стола
export function blindsNow(state: TableState, now: number): Level {
  const t = state.settings.tournament
  if (state.settings.format === 'tournament' && t && state.tournament) {
    return buildLevels(t, state.settings.sb, state.settings.bb)[clockAt(t, state.tournament, now).index]
  }
  return { sb: state.settings.sb, bb: state.settings.bb, ante: state.settings.ante ?? 0 }
}

// «Ребай» турнира: сам игрок (на одном телефоне — ведущий за него), только выбывший и пока ребай
// открыт; стек — стартовый, бай-ин — в журнал фишек. Докупы кэша в турнире выключены
function tournamentRebuy(state: TableState, me: TablePlayer, now: number): string | null {
  const t = state.settings.tournament
  const clock = state.tournament
  if (state.settings.format !== 'tournament' || !t) return 'Ребай — только в турнире'
  if (!clock) return 'Турнир ещё не начат'
  if (clock.endedAt !== null) return 'Турнир окончен'
  const index = clock.out.findIndex((b) => b.playerId === me.id)
  if (index === -1) return 'Ребай — когда кончились фишки'
  if (!rebuyOpen(t, clock, now)) return t.rebuyLevels === 0 ? 'В этом турнире без ребая' : `Ребай был до конца уровня ${t.rebuyLevels}`
  clock.out.splice(index, 1)
  const chips = state.settings.startingStack
  state.chipLog.push({ kind: 'rebuy', playerId: me.id, by: me.id, from: me.chips, to: chips, at: now })
  me.chips = chips
  me.buyIn += chips
  return null
}

// Аддон турнира (#358, Р-129): почему игроку сейчас нельзя — словами; можно — null. Окно — любой «Перерыв»
// (ручной и по расписанию — оба ставят paused), между раздачами, раз на игрока с фишками
export function addonRefusal(state: TableState, playerId: string): string | null {
  const t = state.settings.tournament
  const clock = state.tournament
  if (state.settings.format !== 'tournament' || !t) return 'Аддон — только в турнире'
  if (!clock) return 'Турнир ещё не начат'
  if (clock.endedAt !== null) return 'Турнир окончен'
  if (!t.addon) return 'В этом турнире без аддона'
  if (!state.paused) return 'Аддон — в перерыв'
  if (state.hand) return 'Аддон — после раздачи'
  if (clock.out.some((b) => b.playerId === playerId)) return 'Аддон — когда у вас есть фишки'
  if (addonTaken(state, playerId)) return 'Аддон уже взят'
  return null
}

// «Аддон»: сам игрок (на одном телефоне — ведущий за него); стек += фишки аддона, цена — в журнал фишек
function tournamentAddon(state: TableState, me: TablePlayer, now: number): string | null {
  const refusal = addonRefusal(state, me.id)
  if (refusal) return refusal
  const { price, chips } = (state.settings.tournament as TournamentSettings).addon as AddonSettings
  state.chipLog.push({ kind: 'addon', playerId: me.id, by: me.id, from: me.chips, to: me.chips + chips, price, at: now })
  me.chips += chips
  me.buyIn += chips
  return null
}

// Турнир: у кого после раздачи ноль — выбыл; остался один с фишками — турнир окончен,
// а при открытом ребае — ждёт ребая выбывших (#94)
function settleTournament(state: TableState, busts: Bust[], now: number): void {
  const clock = state.tournament
  if (!clock || clock.endedAt !== null) return
  addBusts(clock, busts)
  if (alone(state) && !waitingRebuy(state, now)) clock.endedAt = now
}

// Турнир идёт, а с фишками не больше одного: дальше — только ребай выбывших или конец
function alone(state: TableState): boolean {
  const clock = state.tournament
  if (!clock || clock.endedAt !== null) return false
  const out = new Set(clock.out.map((b) => b.playerId))
  return state.players.filter((p) => !out.has(p.id)).length <= 1
}

// «Ждём ребай» (#94): остался один с фишками, а ребай открыт — турнир не окончен, раздачи нет
export function waitingRebuy(state: TableState, now: number): boolean {
  const t = state.settings.tournament
  return alone(state) && t !== undefined && rebuyOpen(t, state.tournament as TournamentState, now)
}

// Ребай закрылся по часам, пока его ждали, — турнир окончен в минуту закрытия; не пора — null.
// Зовут будильник сервера (onTime) и часы стола на одном телефоне
export function closeRebuyWait(state: TableState, now: number): TableState | null {
  if (!alone(state) || waitingRebuy(state, now)) return null
  const next = structuredClone(state)
  endWait(next, now)
  return next
}

function endWait(state: TableState, now: number): void {
  const t = state.settings.tournament
  const clock = state.tournament
  if (!t || !clock || !alone(state) || waitingRebuy(state, now)) return
  clock.endedAt = Math.min(now, rebuyClosesAt(t, clock) ?? now)
  state.nextHandAt = null
}

// «Закончить турнир» (#94): ведущий, пока ждём ребай, — турнир окончен сейчас, места — по выбыванию
function endTournament(state: TableState, now: number): string | null {
  const clock = state.tournament
  if (state.settings.format !== 'tournament' || !clock) return 'Турнир ещё не начат'
  if (clock.endedAt !== null) return 'Турнир окончен'
  if (!alone(state)) return 'Закончить турнир — когда с фишками остался один'
  clock.endedAt = now
  state.nextHandAt = null
  return null
}

// Сделка (#359, Р-129): почему игроку сейчас нельзя её предложить; можно — null. Между раздачами (и в «Перерыв»),
// с фишками двое и больше, поздняя регистрация закрыта, ребай закрыт или каждый с фишками уже делал ребай
export function dealProposeError(state: TableState, playerId: string, now: number): string | null {
  const t = state.settings.tournament
  const clock = state.tournament
  if (state.settings.format !== 'tournament' || !t) return 'Сделка — только в турнире'
  if (!clock) return 'Турнир ещё не начат'
  if (clock.endedAt !== null) return 'Турнир окончен'
  if (state.hand) return 'Сделка — между раздачами'
  const shares = dealShares(state)
  if (!shares) return 'Сделка — когда с фишками двое и больше'
  if (lateRegOpen(t, clock, now)) return 'Сделка — когда закрыта поздняя регистрация'
  // Ребай открыт — сделка, только если каждый с фишками уже докупался ребаем (человек 17.12); выбывшие её не держат
  if (rebuyOpen(t, clock, now) && !shares.players.every((id) => rebuyDone(state, id))) {
    return 'Сделка — когда закрыт ребай или каждый из оставшихся уже делал ребай'
  }
  if (!shares.players.includes(playerId) && playerId !== state.hostId) return 'Сделку предлагает игрок с фишками или ведущий'
  if (state.dealVote) return 'Сделка уже обсуждается'
  if (state.mixVote) return 'Идёт голосование за игру'
  return null
}

// Игрок уже делал ребай — запись rebuy в журнале фишек
function rebuyDone(state: TableState, playerId: string): boolean {
  return state.chipLog.some((e) => e.kind === 'rebuy' && e.playerId === playerId)
}

// Предложить сделку: доли — по столу сейчас (dealShares); предложивший с фишками — сразу «да», ведущий без фишек —
// только предлагает. Прошлый отказ снимается
function proposeDeal(state: TableState, me: TablePlayer, now: number): string | null {
  const error = dealProposeError(state, me.id, now)
  if (error) return error
  const { players, amounts } = dealShares(state) as NonNullable<ReturnType<typeof dealShares>>
  const answers: Record<string, boolean> = players.includes(me.id) ? { [me.id]: true } : {}
  state.dealVote = { by: me.id, players, amounts, deadline: now + DEAL_VOTE_MS, answers }
  state.dealResult = null
  return null
}

// «Да» (yes) или «Нет» участника сделки; до итога ответ можно сменить
function voteDeal(state: TableState, me: TablePlayer, yes: unknown): string | null {
  const vote = state.dealVote
  if (!vote) return 'Сделки сейчас нет'
  if (!vote.players.includes(me.id)) return 'Вы в этой сделке не участвуете'
  if (typeof yes !== 'boolean') return 'Неизвестное сообщение — обновите приложение'
  vote.answers[me.id] = yes
  return null
}

// Отменить сделку — предложивший или ведущий; итога нет
function cancelDeal(state: TableState, from: string): string | null {
  const vote = state.dealVote
  if (!vote) return 'Сделки сейчас нет'
  if (from !== vote.by && from !== state.hostId) return 'Отменить сделку может предложивший или ведущий'
  state.dealVote = null
  return null
}

// Итог голосования за сделку после любой перемены и по сроку. Изменилось то, что делят (ушёл участник — remove,
// выбывший вернулся ребаем, аддон сдвинул фонд или стеки), — голосование снято без итога. Чьё-то «Нет» — сделки нет
// сразу; все «да» — сделка: tournament.deal, турнир окончен сейчас, раздачи «сама» нет; срок вышел — сделки нет,
// «не ответили»
function closeDeal(state: TableState, now: number): void {
  const vote = state.dealVote
  if (!vote) return
  const clock = state.tournament
  if (!clock || clock.endedAt !== null || !sameShares(vote, dealShares(state))) {
    state.dealVote = null
    return
  }
  const refused = vote.players.find((id) => vote.answers[id] === false)
  if (refused !== undefined) {
    state.dealVote = null
    state.dealResult = { refusedBy: refused }
    return
  }
  if (vote.players.every((id) => vote.answers[id] === true)) {
    clock.deal = { at: now, players: [...vote.players], amounts: [...vote.amounts] }
    clock.endedAt = now
    // Шёл перерыв по расписанию — его конец уже не нужен будильнику
    if (typeof clock.breakUntil === 'number') clock.breakUntil = null
    state.nextHandAt = null
    state.dealVote = null
    return
  }
  if (now >= vote.deadline) {
    state.dealVote = null
    state.dealResult = { refusedBy: null }
  }
}

function sameShares(vote: DealVote, shares: ReturnType<typeof dealShares>): boolean {
  if (!shares || shares.players.length !== vote.players.length) return false
  return shares.players.every((id, i) => id === vote.players[i] && shares.amounts[i] === vote.amounts[i])
}

function skip(state: TableState): string | null {
  const hand = state.hand
  if (hand && (picking(hand) || pickWaits(hand))) return PICK_WAIT
  if (!hand || hand.toAct === -1) return 'Нет хода, который можно пропустить'
  const seat = hand.seats[hand.toAct]
  // Обязанный поставить bring-in (#397) ни пасовать, ни чекнуть не может — bring-in ставится за него
  if (bringInDue(hand) !== null) return act(hand, seat.id, { type: 'bringin' })
  return act(hand, seat.id, { type: seat.bet < hand.currentBet ? 'fold' : 'check' })
}

function award(state: TableState, winners: unknown, now: number): string | null {
  const hand = state.hand
  if (!hand) return 'Раздачи сейчас нет'
  if (hand.cards) return 'Банки раздаются сами — по картам'
  if (!Array.isArray(winners) || !winners.every((w) => Array.isArray(w) && w.every((id) => typeof id === 'string'))) {
    return 'Неизвестное сообщение — обновите приложение'
  }
  const payouts = awardPots(hand, winners as string[][])
  if (typeof payouts === 'string') return payouts
  finishHand(state, hand, winners as string[][], payouts, now)
  return null
}

// «Сколько раз прогнать» (#167): дошедший до вскрытия выбирает, пока идёт выбор; до срока выбор можно сменить
function chooseRuns(state: TableState, from: string, times: unknown): string | null {
  const vote = state.runVote
  if (!vote) return 'Выбора «сколько раз прогнать» сейчас нет'
  if (!vote.players.includes(from)) return 'Выбирают те, кто в олл-ине'
  if (typeof times !== 'number' || !Number.isInteger(times) || times < 1 || times > vote.max) {
    return `Прогнать — от 1 до ${vote.max} раз`
  }
  vote.answers[from] = times
  return null
}

// Сколько раз прогнать (#167, Р-58): стол разрешает, у стола не хватает карт (торги закрылись до ривера)
// и колоды хватит хотя бы на два борда — идёт выбор дошедших до вскрытия (RunVote); пока он не окончен — null.
// Иначе — 1; бордов у раздачи несколько (#336) — тоже 1, без выбора (runsPossible)
function runsFor(state: TableState, hand: Hand, cards: NonNullable<Hand['cards']>, live: string[], now: number): number | null {
  const max = Math.min(state.settings.maxRuns ?? 1, runsPossible(cards))
  if (max < 2) {
    state.runVote = null
    return 1
  }
  let vote = state.runVote
  if (!vote || vote.hand !== hand.number) {
    vote = { hand: hand.number, max, deadline: now + RUN_VOTE_MS, players: live, answers: {} }
    state.runVote = vote
  }
  if (!runVoteDone(vote, now)) return null
  state.runVote = null
  return runCount(vote)
}

// Карты на телефонах, торги закрыты: досдать стол, открыть карты дошедших и раздать каждый
// банк лучшей руке среди его претендентов; остался один — он берёт всё без вскрытия.
// Олл-ин до ривера, а стол разрешает прогнать несколько раз (#167), — сначала выбор дошедших (runsFor),
// затем столько бордов: каждый банк делится по бордам (awardRuns). Бордов у раздачи несколько (#336, Р-125) — каждый
// борд как прогон, без выбора; в записи — пометка boards.
// Сброс (#388) или обмен (#392) впереди — ни вскрытия, ни «сколько раз прогнать»: ждём паузу выбора (runPick)
function settle(state: TableState, now: number): string | null {
  const hand = state.hand
  const cards = hand?.cards
  if (!hand || !cards || hand.stage !== 'showdown' || pickWaits(hand)) return null
  const { variant } = cards.game
  const hiLo = cards.game.hiLo === true
  const live = hand.seats.filter((s) => !s.folded).map((s) => s.id)
  const hole = (id: string) => cards.hole[id] as Card[] // на сервере все карты на месте
  const shown: Record<string, (Card | null)[]> = {}
  // Сбросившие (#278): карты видны только им — показать можно после раздачи
  const hidden: HiddenCards = {}
  for (const s of hand.seats) {
    const own = cards.hole[s.id]
    if (s.folded && own && own.length > 0 && own.every((c) => c !== null)) hidden[s.id] = [...(own as Card[])]
  }
  let runs: RunRecord[]
  let mucked: string[] = []
  // «Докрутить борд» (#297): все спасовали до ривера — карты стола, что вышли бы; телефону — только в итоге раздачи
  let runout: Card[] = []
  if (live.length > 1) {
    const times = runsFor(state, hand, cards, live, now)
    if (times === null) return null
    runs = runOutTimes(cards, dealOrder(hand), times).map((board) => {
      const hands: Record<string, string> = {}
      const best: Record<string, Card[]> = {}
      for (const id of live) {
        const result = bestHand(variant, hole(id), board)
        hands[id] = result.name
        best[id] = result.cards
      }
      const contenders = (ids: string[]) => ids.map((id) => ({ id, cards: hole(id) }))
      const winners = hand.pots.map((pot) => bestHands(variant, board, contenders(pot.eligible)))
      if (!hiLo) return { board, hands, best, winners }
      // Хай/лоу (#227): лоу каждого дошедшего и взявшие лоу каждого банка — среди его претендентов
      const lows: Record<string, string> = {}
      const lowBest: Record<string, Card[]> = {}
      for (const id of live) {
        const low = bestLow(variant, hole(id), board)
        if (!low) continue
        lows[id] = low.name
        lowBest[id] = low.cards
      }
      const split = hand.pots.map((pot, k) => ({ hi: winners[k], lo: lowWinners(variant, board, contenders(pot.eligible)) }))
      return { board, hands, best, winners, lows, lowBest, split }
    })
    // «Мак сам» (#279): открываются по порядку вскрытия те, кого обязывают; остальные — сброс без показа.
    // «Мак по выбору» (#286): те же остальные — пока закрыты, решают за паузу (muckVote ниже)
    const open = state.settings.muck !== undefined ? showdownOpen(hand, variant, runs, hole) : live
    for (const id of live) {
      if (open.includes(id)) shown[id] = hole(id)
      else hidden[id] = hole(id)
    }
    mucked = live.filter((id) => !open.includes(id))
  } else {
    // Бордов несколько (#336) — в записи все, как были сданы
    const dealt = boardsOf(cards) > 1 && cards.boards ? cards.boards : [cards.board]
    runs = dealt.map((board) => ({ board: [...board], hands: {}, best: {}, winners: hand.pots.map((pot) => [...pot.eligible]) }))
    hidden[live[0]] = hole(live[0])
    runout = boardRunout(cards, dealOrder(hand))
  }
  const [first] = runs
  // Банк в итоге раздачи — взявшие хоть часть (хай/лоу — и лоу); бордов несколько — хоть на одном, по местам
  const took = (r: RunRecord, k: number) => [...r.winners[k], ...(r.split?.[k].lo ?? [])]
  const winners = hand.pots.map((pot, k) => pot.eligible.filter((id) => runs.some((r) => took(r, k).includes(id))))
  // Открытые по описанию карты остальных — их и так видели все
  for (const s of hand.seats) {
    const open = publicCards(cards, s.id)
    if (!shown[s.id] && open.some((c) => c !== null)) shown[s.id] = open
  }
  const lows = runs.every((r) => r.split) ? runs.map((r) => (r.split as PotSplit[]).map((s) => s.lo)) : undefined
  const payouts = awardRuns(hand, runs.map((r) => r.winners), lows)
  if (typeof payouts === 'string') return payouts
  const names = new Map(state.players.map((p) => [p.id, p.name]))
  const record: HandRecord = {
    game: cards.game,
    sb: hand.sb,
    bb: hand.bb,
    ...(hand.ante ? { ante: hand.ante } : {}),
    ...(hand.bomb ? { bomb: hand.bomb } : {}),
    limit: hand.limit ?? 'nolimit',
    // В начале раздачи: стек сейчас минус выигрыш плюс вложенное
    seats: hand.seats.map((s) => ({ id: s.id, name: names.get(s.id) ?? 'Ушёл', chips: s.chips - (payouts[s.id] ?? 0) + s.committed })),
    button: hand.button,
    board: [...first.board],
    log: hand.log,
    shown,
    hands: first.hands,
    best: first.best,
    hidden,
    ...(runs.length > 1 ? { runs } : {}),
    ...(boardsOf(cards) > 1 ? { boards: boardsOf(cards) } : {}),
    ...(first.split ? { lows: first.lows ?? {}, lowBest: first.lowBest ?? {}, split: first.split } : {}),
    ...(mucked.length > 0 ? { mucked } : {}),
    ...(cards.reveals ? { reveals: cards.reveals } : {}),
    ...(cards.discards ? { discards: cards.discards } : {}),
  }
  // «Мак по выбору» (#286): банк уже отдан, решающие — в hidden и mucked; пауза — до finishHand, чтобы раздача «сама»
  // не взвелась раньше её конца (autoReady)
  if (state.settings.muck === 'manual' && mucked.length > 0) {
    state.muckVote = { hand: hand.number, deadline: now + MUCK_VOTE_MS, players: mucked, answers: {} }
  }
  finishHand(state, hand, winners, payouts, now, record)
  if (runout.length > 0 && state.lastHand) state.lastHand.runout = runout
  return null
}

// Шаг «игрок выбирает свои карты» (#340, Р-127). Торги круга закрылись, а следующий круг описания начинается шагом
// выбора (picking) — пауза: выбирают все, кто в раздаче, по кругу от первого после баттона, срок PICK_MS. Конец —
// ответили все, кого ждут, или вышел срок: не ответившим — по умолчанию (defaultPick: открыть — первые закрытые,
// сбросить — последние), сдаётся следующий круг с выбором (dealStreet), первый ход нового круга — с полным сроком
// (clock). Не ждут отошедших в турнире, а при открытии — и тех, кто вне сети (pickWaiting). «Перерыв» срок не останавливает; запас времени (#223) не тратится:
// хода нет.
// Ва-банк, а сброс впереди (#388, discardWaits): сначала досдаются круги до шага сброса — карты стола лежат и видны, —
// затем та же пауза; после неё — только сброс, без карт стола его круга: их «сколько раз прогнать» считает
// оставшимися (settle).
// Обмен (#392) — по очереди, своим ходом (runDraw)
function runPick(state: TableState, now: number): string | null {
  const hand = state.hand
  if (hand && (picking(hand) || pickWaits(hand)) && pickAhead(hand)?.kind === 'draw') return runDraw(state, hand, now)
  const allIn = hand?.cards && discardWaits(hand) ? hand.cards : null
  if (!hand || (!allIn && !picking(hand))) {
    if (state.cardPick) state.cardPick = null
    return null
  }
  let pick = state.cardPick
  if (!pick || pick.hand !== hand.number) {
    if (allIn) while (!discardStep(allIn)) dealRound(allIn, dealOrder(hand))
    const step = pickAhead(hand) as NonNullable<ReturnType<typeof pickAhead>>
    const kind = step.kind === 'discard' ? 'discard' : 'reveal'
    pick = { hand: hand.number, kind, count: step.count, deadline: now + PICK_MS, players: dealOrder(hand), answers: {} }
    state.cardPick = pick
  }
  if (pickWaiting(state, pick).length > 0 && now < pick.deadline) return null
  state.cardPick = null
  if (allIn) {
    discardCards(allIn, dealOrder(hand), pick.answers)
    return null
  }
  dealStreet(hand, pick.answers)
  // Новый круг: первым по кругу может оказаться отошедший в турнире; торги снова закрылись — следующая пауза
  return autoAway(state) ?? runPick(state, now)
}

// Обмен (дро, #392, Р-143): меняют по очереди от первого после баттона — все, кто не спасовал, и ва-банк; срок —
// каждому свой, полный (drawMs). Ответ применяет сам pickCards; здесь — черёд: ответил — следующий, вышел срок или
// отошёл в турнире — «не меняет»; вне сети ждём. После последнего — следующий круг: торги (dealStreet), а при ва-банке —
// сразу следующий обмен, после последнего — вскрытие (settle)
function runDraw(state: TableState, hand: Hand, now: number): string | null {
  const cards = hand.cards as HandCards
  let pick = state.cardPick
  if (!pick || pick.hand !== hand.number) {
    const players = dealOrder(hand)
    // Перед обменом k сдано ровно k кругов: руки и k − 1 кругов торгов после них
    const count = pickAhead(hand)?.count ?? 0
    pick = { hand: hand.number, kind: 'draw', count, deadline: now + drawMs(state), players, answers: {}, draw: cards.dealt, turn: players[0] }
    state.cardPick = pick
  }
  while (pickWaiting(state, pick).length === 0 || now >= pick.deadline) {
    const id = pick.turn as string
    if (!Object.hasOwn(pick.answers, id)) {
      pick.answers[id] = defaultPick(cards, id, pick.count, 'draw')
      exchangeCards(cards, id, pick.answers[id])
    }
    const next = pick.players[pick.players.indexOf(id) + 1]
    if (next === undefined) {
      state.cardPick = null
      if (hand.stage === 'showdown') dealRound(cards, dealOrder(hand))
      else dealStreet(hand)
      return autoAway(state) ?? runPick(state, now)
    }
    pick.turn = next
    pick.deadline = now + drawMs(state)
  }
  return null
}

// Срок обмена каждому, мс: время стола на ход, без таймера — DRAW_MS
function drawMs(state: TableState): number {
  const seconds = state.settings.turnSeconds ?? null
  return seconds === null ? DRAW_MS : seconds * 1000
}

// Кого ждёт пауза выбора: ещё не ответившие, кроме вне сети и отошедших в турнире (за них — по умолчанию). Сброс (#389)
// и обмен (#392) ждут и того, кто вне сети: что оставить — вся игра, вернулся до срока — выбирает сам. У обмена —
// только тот, чей черёд
export function pickWaiting(state: TableState, pick: CardPick): string[] {
  const tournament = state.settings.format === 'tournament'
  const asked = pick.kind === 'draw' ? pick.players.filter((id) => id === pick.turn) : pick.players
  return asked.filter((id) => {
    const p = state.players.find((x) => x.id === id)
    return p !== undefined && (p.online || pick.kind !== 'reveal') && !(tournament && p.sittingOut) && !Object.hasOwn(pick.answers, id)
  })
}

// Ответ на паузе выбора (#340): номера своих закрытых карт, ровно сколько нужно; один раз, до срока.
// Обмен (#392) — от 0 карт, только в свой черёд и на идущий обмен (draw ответа); применяется сразу: сброшенные ушли,
// новые — на их местах. Хоть одна карта — нужна полная колода игры раздачи (deck — от сервера)
function pickCards(state: TableState, from: string, msg: Extract<ClientBody, { type: 'pickCards' }>, now: number, deck: Card[] | undefined): string | null {
  const pick = state.cardPick
  const hand = state.hand
  if (!pick || !hand?.cards || pick.hand !== hand.number) return 'Выбора карт сейчас нет'
  if (!pick.players.includes(from)) return 'Карты выбирают те, кто в раздаче'
  const draw = pick.kind === 'draw'
  const answered = Object.hasOwn(pick.answers, from)
  if (draw && msg.draw !== pick.draw) return DRAW_OTHER
  if (draw && !answered && pick.turn !== from) return DRAW_NOT_TURN
  if (now >= pick.deadline) return 'Время выбора вышло'
  if (answered) return 'Вы уже ответили'
  const cards: unknown = msg.cards
  const error = pickError(hand.cards, from, pick.count, cards, pick.kind)
  if (error) return error
  const picked = [...(cards as number[])]
  if (draw) {
    if (picked.length > 0 && !isDeckOf(hand.cards.game, deck)) return 'Нет колоды — карты не сменить'
    exchangeCards(hand.cards, from, picked, deck)
  }
  pick.answers[from] = picked
  return null
}

// Почему ведущий не начинает раздачу во время паузы «Мак по выбору» (#286)
export const MUCK_WAIT = 'Игроки решают, показать ли карты, — подождите несколько секунд'

// «Мак по выбору» (#286): решающий отвечает один раз, пока идёт пауза. «Показать» — его карты сразу из hidden
// в shown (как «Показать» все, #278); «Сбросить» — остаются закрытыми
function answerMuck(state: TableState, from: string, show: unknown): string | null {
  const vote = state.muckVote
  if (!vote) return 'Выбора «показать или сбросить» сейчас нет'
  if (!vote.players.includes(from)) return 'Показать или сбросить решает тот, кто проиграл на вскрытии'
  if (Object.hasOwn(vote.answers, from)) return 'Вы уже ответили'
  if (typeof show !== 'boolean') return 'Неизвестное сообщение — обновите приложение'
  vote.answers[from] = show
  if (show) revealMucked(state, vote.hand, from)
  return null
}

// Пауза «Мак по выбору» окончена — ответили все, кто ещё за столом и в сети, или вышел срок: у кого нет ответа
// «Сбросить», карты открываются (по умолчанию — вскрытие). Запас времени (#223) не тратится: хода нет
function closeMuck(state: TableState, now: number): void {
  const vote = state.muckVote
  if (!vote) return
  const online = new Set(state.players.filter((p) => p.online).map((p) => p.id))
  const waiting = vote.players.some((id) => online.has(id) && !Object.hasOwn(vote.answers, id))
  if (waiting && now < vote.deadline) return
  for (const id of vote.players) if (vote.answers[id] !== false) revealMucked(state, vote.hand, id)
  state.muckVote = null
}

// Карты сбросившего без показа — всем: из hidden в shown, из mucked — вон (мака не осталось — поля нет)
function revealMucked(state: TableState, number: number, id: string): void {
  const record = state.lastHand?.number === number ? state.lastHand.record : undefined
  const cards = record ? hiddenOf(record)[id] : undefined
  if (!record || !cards) return
  record.shown[id] = [...cards]
  const rest: HiddenCards = { ...hiddenOf(record) }
  delete rest[id]
  record.hidden = rest
  const mucked = (record.mucked ?? []).filter((x) => x !== id)
  if (mucked.length > 0) record.mucked = mucked
  else delete record.mucked
}

// Порядок вскрытия (#279): первым — последний, кто ставил или повышал на последнем круге торговли; не ставил
// никто — первый из оставшихся слева от кнопки; дальше — по часовой. Только оставшиеся в раздаче
export function showdownOrder(hand: Hand): string[] {
  const n = hand.seats.length
  const aggressor = lastAggressor(hand)
  const at = hand.seats.findIndex((s) => s.id === aggressor && !s.folded)
  const start = at !== -1 ? at : (hand.button + 1) % n
  return Array.from({ length: n }, (_, k) => hand.seats[(start + k) % n]).filter((s) => !s.folded).map((s) => s.id)
}

// Последний, кто поднял ставку круга на последнем круге торгов (ставка, повышение, олл-ин выше ставки);
// не было — null. Анте и взнос бомб-пота (#338) — не ход; страддл — ставка вслепую, как блайнд. Bring-in (#397) — тоже
// вынужденная: ставка круга после него — полный bring-in, хоть он и вышел коротким, а дополнение до полной — ставка
function lastAggressor(hand: Hand): string | null {
  const moves = hand.log.filter((e) => e.type !== 'ante')
  const street = moves.at(-1)?.street
  let max = street === 'preflop' && !isBringIn(hand.cards?.game) ? hand.bb : 0
  let who: string | null = null
  for (const e of moves) {
    if (e.street !== street) continue
    if ((e.type === 'raise' || e.type === 'allin') && e.bet > max) who = e.playerId
    max = Math.max(max, e.type === 'bringin' ? bringInSize(hand.sb, hand.bb) : e.bet)
  }
  return who
}

// Кто открывает карты на вскрытии при «Мак сам» (#279), по порядку вскрытия. Торговаться было некому (ставить мог
// не больше одного — олл-ин) — все. Иначе по каждому банку (и побочному), на каждом борде, старшая рука и лоу
// отдельно: рука открывается, если она первая среди претендентов банка или не хуже лучшей уже открытой из них.
// Взявший хоть часть банка открыт всегда. Сила рук и делёж — те же, что у банков (bestHands, lowWinners)
export function showdownOpen(hand: Hand, variant: GameDef['variant'], runs: RunRecord[], hole: (id: string) => Card[]): string[] {
  const order = showdownOrder(hand)
  if (hand.seats.filter((s) => !s.folded && !s.allIn).length <= 1) return order
  const took = (id: string) => runs.some((r) => r.winners.some((w, k) => w.includes(id) || r.split?.[k].lo.includes(id)))
  const contenders = (ids: string[]) => ids.map((id) => ({ id, cards: hole(id) }))
  const open: string[] = []
  for (const id of order) {
    const claims = hand.pots.some((pot) => {
      if (!pot.eligible.includes(id)) return false
      const before = open.filter((x) => pot.eligible.includes(x))
      if (before.length === 0) return true
      const vs = contenders([id, ...before])
      return runs.some(
        (r) => bestHands(variant, r.board, vs).includes(id) || (r.split !== undefined && lowWinners(variant, r.board, vs).includes(id)),
      )
    })
    if (claims || took(id)) open.push(id)
  }
  return open
}

// Раздача окончена: стеки — игрокам, итог — в «прошлую раздачу», одобренные в ней докупы — в стек
function finishHand(
  state: TableState,
  hand: Hand,
  winners: string[][],
  payouts: Record<string, number>,
  now: number,
  record?: HandRecord,
): void {
  for (const seat of hand.seats) {
    const p = state.players.find((x) => x.id === seat.id)
    if (p) p.chips = seat.chips
  }
  state.lastHand = {
    number: hand.number,
    pots: hand.pots.map((pot, k) => ({ amount: pot.amount, winners: winners[k] })),
    payouts,
    ...(record ? { record } : {}),
  }
  state.hand = null
  // HUD вечера (#79) — по ходам раздачи; ушедших за время раздачи — не считать
  const seated = new Set(state.players.map((p) => p.id))
  // Итог раздачи для HUD (#241): выплата минус вложенное (вернувшаяся непокрытая ставка уже вычтена)
  const won = hand.seats.filter((s) => winners.some((w) => w.includes(s.id))).map((s) => s.id)
  const net = Object.fromEntries(hand.seats.map((s) => [s.id, (payouts[s.id] ?? 0) - s.committed]))
  const hud = addHand(state.hud ?? {}, hand, { won, net })
  for (const id of Object.keys(hud)) if (!seated.has(id)) delete hud[id]
  state.hud = hud
  // Докупы, одобренные во время раздачи, — в стек сейчас, между раздачами
  for (const r of state.approvedRebuys) addRebuy(state, r.playerId, r.amount, r.by, now)
  state.approvedRebuys = []
  // Турнир: без фишек после раздачи — выбыл; стек до неё — сейчас минус выигрыш плюс вложенное
  const busts = hand.seats
    .filter((s) => s.chips === 0 && seated.has(s.id))
    .map((s) => ({ playerId: s.id, hand: hand.number, chips: s.chips - (payouts[s.id] ?? 0) + s.committed }))
  settleTournament(state, busts, now)
  refillBanks(state, hand.number)
  // «Программа вечера» (#421): игра следующей раздачи — до взвода раздачи «сама»: колоду к ней сервер тасует по настройкам
  programHandEnded(state, now)
  alignProgram(state)
  state.restUntil = now + showdownPause(hand, 'fast') // самая короткая пауза: меньше показа итога не бывает
  armNext(state, now, hand)
}

// «Перерыв»: новая раздача не начинается, идущая доигрывается без таймера. «Продолжить» —
// ход получает срок заново, между раздачами — раздача «сама» снова через паузу.
// В турнире «Перерыв» ещё и стоит часы уровней, «Продолжить» пускает их с того же места.
// Шёл запас (#223) — потраченное вычтено сразу (spendBank в clock, пока срок хода ещё есть); «Продолжить» —
// полное время на ход, запас — остаток
// «Продолжить» в перерыв по расписанию (#357) кончает его раньше срока
function pause(state: TableState, paused: boolean, now: number): string | null {
  if (state.paused === paused) return paused ? 'Перерыв уже идёт' : 'Перерыва нет'
  state.paused = paused
  pauseProgram(state, paused, now)
  const clock = state.tournament
  if (clock && clock.endedAt === null) {
    if (paused) pauseClock(clock, now)
    else resumeClock(clock, now)
  }
  if (!paused && clock && typeof clock.breakUntil === 'number') clock.breakUntil = null
  armNext(state, now)
  return null
}

// Срок перерыва по расписанию (#357): идёт — его конец, иначе — начало следующего (часы идут); нет — null
function breakDeadline(state: TableState): number | null {
  const t = state.settings.tournament
  const clock = state.tournament
  if (state.settings.format !== 'tournament' || !t || !clock) return null
  return breakUntil(clock) ?? (state.paused ? null : nextBreakAt(t, clock))
}

// Перерыв по расписанию (#357) по сроку — как ручной «Перерыв»: начался — часы стоят, новая раздача не начинается,
// идущая доигрывается; кончился — как «Продолжить»: часы идут, раздача «сама» взводится. Ручной «Перерыв» уже идёт —
// часы стоят, срока нет. Не пора — null. Зовут будильник сервера (onTime) и часы стола на одном телефоне
export function breakTick(state: TableState, now: number): TableState | null {
  const at = breakDeadline(state)
  if (at === null || now < at) return null
  const next = structuredClone(state)
  const t = next.settings.tournament as TournamentSettings
  const c = next.tournament as TournamentState
  if (breakUntil(c) !== null) {
    pause(next, false, now)
    c.breakUntil = null
  } else {
    beginBreak(t, c, now)
    pause(next, true, now)
  }
  clock(next, now)
  return next
}

// «+5 минут» (#357): ведущий продлевает идущий перерыв по расписанию
function breakMore(state: TableState): string | null {
  const clock = state.tournament
  const until = clock ? breakUntil(clock) : null
  if (!clock || until === null) return 'Перерыва по расписанию сейчас нет'
  clock.breakUntil = until + BREAK_MORE_MS
  return null
}

// Время на ход, запас времени (#223), раздача «сама», кому виден HUD (#79), ход раздачи по касанию банка (#258)
// и вскрытие (#279, #286), бомб-пот (#338) — ведущий, между раздачами (и во время паузы «Мак по выбору» — она идёт по старому режиму);
// действуют со следующей раздачи. Запас сменился — у всех новый начальный, выключен — запаса нет
function changeSettings(state: TableState, msg: Extract<ClientBody, { type: 'tableSettings' }>, now: number): string | null {
  if (state.hand) return 'Настройки стола меняются между раздачами'
  const s: Settings = { ...state.settings }
  if ('turnSeconds' in msg) s.turnSeconds = msg.turnSeconds
  if ('timeBank' in msg) s.timeBank = msg.timeBank
  if ('autoStart' in msg) s.autoStart = msg.autoStart
  if ('publicHud' in msg) s.publicHud = msg.publicHud
  if ('liveHand' in msg) s.liveHand = msg.liveHand
  // Вскрытие (#279): null — все открывают (поля нет)
  if ('muck' in msg) {
    if (msg.muck === null) delete s.muck
    else s.muck = msg.muck
  }
  const tournament = s.format === 'tournament'
  // Анте кэша (#78) — со следующей раздачи; в турнире анте — по уровням
  if ('ante' in msg) {
    if (tournament) return 'В турнире анте — по уровням'
    s.ante = msg.ante
  }
  // Бомб-пот (#338) — со следующей раздачи; null — выключить (и снять «в следующей раздаче»)
  if ('bombPot' in msg) {
    if (msg.bombPot === null || msg.bombPot === undefined) delete s.bombPot
    else s.bombPot = msg.bombPot
  }
  // Призы турнира — до «Начать турнир»: тогда известно, сколько игроков
  if ('prizes' in msg) {
    if (!tournament || !s.tournament) return 'Призы — только в турнире'
    if (state.tournament) return 'Призы меняются до начала турнира'
    s.tournament = { ...s.tournament, prizes: msg.prizes ?? null }
  }
  const error = settingsError(s)
  if (error) return error
  const was = state.settings.autoStart ?? 'off'
  const bankWas = state.settings.timeBank ?? null
  state.settings = s
  if (!s.bombPot && state.bombNext) delete state.bombNext
  if ((s.autoStart ?? 'off') !== was) armNext(state, now)
  if ((s.timeBank ?? null) !== bankWas) resetBanks(state)
  return null
}

// Вид стола (#77) — сукно и рубашка: не правило игры, меняется и во время раздачи
function changeLook(state: TableState, msg: Extract<ClientBody, { type: 'look' }>): string | null {
  const s: Settings = { ...state.settings }
  if ('felt' in msg) s.felt = msg.felt
  if ('cardBack' in msg) s.cardBack = msg.cardBack
  const error = settingsError(s)
  if (error) return error
  state.settings = s
  return null
}

// «Стол закрыт» (#313): не правило раздачи — ведущий меняет в любой момент; открыт — поля нет, как у старых столов
function closeTable(state: TableState, closed: unknown): string | null {
  if (typeof closed !== 'boolean') return 'Неизвестное сообщение — обновите приложение'
  const s: Settings = { ...state.settings }
  if (closed) s.closed = true
  else delete s.closed
  state.settings = s
  return null
}

// «Микс» (#166): предлагает батон прошлой раздачи — тот, у кого фишка дилера между раздачами, если он
// за столом; «Микс» выключен, идёт раздача или раздач ещё не было — никто (null)
export function mixProposer(state: TableState): string | null {
  if (!state.settings.mix || state.hand || state.handCount === 0 || state.buttonSeat === null) return null
  return state.players.find((p) => p.seat === state.buttonSeat)?.id ?? null
}

// Почему игроку сейчас нельзя предложить игру; можно — null. Одно предложение между раздачами
export function mixProposeError(state: TableState, playerId: string): string | null {
  if (!state.settings.mix) return '«Микс» за этим столом выключен'
  if (state.hand) return 'Игру предлагают между раздачами'
  if (state.handCount === 0) return 'Игру предлагают после раздачи'
  if (typeof state.tournament?.endedAt === 'number') return 'Турнир окончен'
  if (state.mixVote) return 'Голосование уже идёт'
  if (state.dealVote) return DEAL_WAIT
  if (state.mixResult?.after === state.handCount) return 'Игру уже выбирали — следующий батон предложит после раздачи'
  if (mixProposer(state) !== playerId) return 'Игру предлагает батон прошлой раздачи'
  return null
}

// Батон предлагает игру: голосуют те, кто играет следующую раздачу (с фишками и не пропускают), кроме него
function proposeGame(state: TableState, me: TablePlayer, game: unknown, now: number): string | null {
  const error = mixProposeError(state, me.id)
  if (error) return error
  // Своя игра (#224) — только из своих игр стола
  if (isOwnGameId(game)) {
    if (!state.settings.games?.some((g) => g.id === game)) return 'Такой своей игры за этим столом нет'
  } else if (typeof game !== 'string' || !Object.hasOwn(GAMES, game)) return 'Игра — холдем, омаха или шорт-дек'
  const from = state.settings.game ?? 'holdem'
  if (game === from) return 'Эта игра уже идёт — выберите другую'
  const voters = state.players.filter((p) => p.id !== me.id && p.chips > 0 && !p.sittingOut).map((p) => p.id)
  state.mixVote = { after: state.handCount, by: me.id, from, game: game as TableGameId, deadline: now + MIX_VOTE_MS, voters, answers: {} }
  return null
}

// «За» (yes) или «Против»; до итога ответ можно сменить
function voteGame(state: TableState, me: TablePlayer, yes: unknown): string | null {
  const vote = state.mixVote
  if (!vote) return 'Голосования сейчас нет'
  if (!vote.voters.includes(me.id)) return 'Вы в этом голосовании не участвуете'
  if (typeof yes !== 'boolean') return 'Неизвестное сообщение — обновите приложение'
  vote.answers[me.id] = yes
  return null
}

// «Без смены» ведущего: голосование прервано, игра прежняя
function cancelVote(state: TableState): string | null {
  const vote = state.mixVote
  if (!vote) return 'Голосования сейчас нет'
  state.mixResult = { ...voteCount(state, vote), after: vote.after, from: vote.from, game: vote.game, changed: false, cancelled: true }
  state.mixVote = null
  return null
}

// Итог голосования, когда ответили все голосующие за столом или вышел срок: не ответил — «За»,
// предложивший — «За»; смена — если «против» не больше доли стола (mixPasses). Новая игра — в настройки
// стола: с неё берут колоду, сдачу, силу руки и лимит следующие раздачи (gameFor, limitFor)
function closeVote(state: TableState, now: number): void {
  const vote = state.mixVote
  if (!vote) return
  const seated = new Set(state.players.map((p) => p.id))
  const waiting = vote.voters.some((id) => seated.has(id) && !Object.hasOwn(vote.answers, id))
  if (waiting && now < vote.deadline) return
  const count = voteCount(state, vote)
  const changed = mixPasses(count.against, count.total, state.settings.mixAgainst)
  if (changed) state.settings = { ...state.settings, game: vote.game }
  state.mixResult = { ...count, after: vote.after, from: vote.from, game: vote.game, changed }
  state.mixVote = null
}

// «Против» и всего голосовавших — голосующие, кто ещё за столом, и предложивший
function voteCount(state: TableState, vote: MixVote): { against: number; total: number } {
  const voters = vote.voters.filter((id) => state.players.some((p) => p.id === id))
  return { against: voters.filter((id) => vote.answers[id] === false).length, total: voters.length + 1 }
}

// Игрок походил сам или вернулся в раздачи — истечения подряд с нуля
function resetTimeouts(state: TableState, playerId: string): null {
  if (state.timeouts) delete state.timeouts[playerId]
  return null
}

// «Показать»: после конца раздачи и до новой взявший банк без вскрытия или сбросивший (#278) открывает всем
// свои карты — все или часть (по номерам). Во время раздачи — нет: это подсказка оставшимся; кроме своей игры
// с «открыть по желанию» (#341, flipAny) — там в свой ход открыть свои закрытые (flipNow)
function show(state: TableState, from: string, which: unknown): string | null {
  if (state.hand) return state.hand.cards?.game.flipAny ? flipNow(state.hand, from, which) : 'Показать карты можно, когда раздача кончится, — до новой'
  // «Мак по выбору» (#286): пока решает — ответ кнопками паузы
  const vote = state.muckVote
  if (vote?.players.includes(from) && !Object.hasOwn(vote.answers, from)) return 'Сначала ответьте: показать или сбросить'
  const record = state.lastHand?.record
  const hidden = hiddenOf(record)
  const cards = hidden[from]
  if (!record || !cards) return 'Показать карты может взявший банк без вскрытия или сбросивший — до новой раздачи'
  const n = cards.length
  if (
    !Array.isArray(which) ||
    which.length === 0 ||
    !which.every((i) => Number.isInteger(i) && i >= 0 && i < n) ||
    new Set(which).size !== which.length
  ) {
    return 'Выберите, какие карты показать'
  }
  const before = record.shown[from] ?? []
  const shown = cards.map((c, i) => (which.includes(i) || before[i] ? c : null))
  record.shown[from] = shown
  // Запись до #278 — по игрокам; показал все — его карт среди закрытых нет
  const rest: HiddenCards = { ...hidden }
  if (shown.every((c) => c !== null)) delete rest[from]
  record.hidden = rest
  return null
}

// Отказ открыть карту не в свой ход (#341)
export const FLIP_NOT_TURN = 'Открыть карту можно только в свой ход'

// Открыть по желанию (#341, Р-127): в свой ход, до действия — любые свои закрытые (хотя бы одну, без повторов),
// всем и навсегда (cards.open). Ход остаётся за игроком: открытие — в список открытий раздачи (cards.reveals, с at —
// длиной журнала), а не в журнал ходов hand.log, поэтому срок хода и запас не трогаются (sameTurn). В паузу выбора
// карт — отказ: хода нет
function flipNow(hand: Hand, from: string, which: unknown): string | null {
  const cards = hand.cards as HandCards
  if (picking(hand)) return PICK_WAIT
  const seat = hand.seats[hand.toAct]
  if (hand.stage === 'showdown' || !seat || seat.id !== from || seat.folded) return FLIP_NOT_TURN
  const closed = closedOf(cards, from)
  if (
    !Array.isArray(which) ||
    which.length === 0 ||
    !which.every((i) => Number.isInteger(i)) ||
    new Set(which).size !== which.length
  ) {
    return 'Выберите, какие карты открыть'
  }
  if (!which.every((i) => closed.includes(i))) return 'Открыть можно только свои закрытые карты'
  const opened = [...(which as number[])]
  cards.open[from].push(...opened)
  ;(cards.reveals ??= []).push({ street: hand.stage, playerId: from, cards: opened, at: hand.log.length })
  return null
}

function requestRebuy(state: TableState, me: TablePlayer, amount: unknown): string | null {
  if (state.settings.format === 'tournament') return 'В турнире докупов нет — ребай, когда кончились фишки'
  if (!isPositiveInt(amount)) return 'Докуп — целое число фишек больше нуля'
  const { rebuyMaxBB, bb } = state.settings
  if (rebuyMaxBB === 0) return 'Докупы за этим столом выключены'
  if (rebuyMaxBB !== null && amount > rebuyMaxBB * bb) return `Докуп — не больше ${rebuyMaxBB * bb}`
  if (state.rebuyRequests.some((r) => r.playerId === me.id)) return 'Запрос уже отправлен — ждёт ведущего'
  state.rebuyRequests.push({ playerId: me.id, amount })
  return null
}

function answerRebuy(state: TableState, by: string, playerId: string, approve: unknown, now: number): string | null {
  const index = state.rebuyRequests.findIndex((r) => r.playerId === playerId)
  if (index === -1) return 'Такого запроса нет'
  const [req] = state.rebuyRequests.splice(index, 1)
  if (approve !== true) {
    state.chipLog.push({ kind: 'rebuyDeclined', playerId, by, amount: req.amount, at: now })
    return null
  }
  const p = state.players.find((x) => x.id === playerId)
  if (!p) return null
  p.buyIn += req.amount
  if (state.hand) state.approvedRebuys.push({ playerId, amount: req.amount, by })
  else addRebuy(state, playerId, req.amount, by, now)
  return null
}

function addRebuy(state: TableState, playerId: string, amount: number, by: string, now: number): void {
  const p = state.players.find((x) => x.id === playerId)
  if (!p) return
  state.chipLog.push({ kind: 'rebuy', playerId, by, from: p.chips, to: p.chips + amount, at: now })
  p.chips += amount
}

function setStack(state: TableState, by: string, playerId: string, chips: unknown, now: number): string | null {
  if (state.settings.format === 'tournament') return 'В турнире стек не правится'
  if (state.hand) return 'Стек правится между раздачами'
  const p = state.players.find((x) => x.id === playerId)
  if (!p) return 'Такого игрока нет за столом'
  if (typeof chips !== 'number' || !Number.isInteger(chips) || chips < 0) return 'Стек — целое число фишек, не меньше нуля'
  state.chipLog.push({ kind: 'set', playerId, by, from: p.chips, to: chips, at: now })
  p.chips = chips
  return null
}

// Игрок уходит со стола с остатком фишек: запись об уходе — в журнал, чтобы итог вечера сошёлся
function remove(state: TableState, by: string, playerId: string, now: number): string | null {
  if (playerId === state.hostId) return 'Ведущего не убрать — сначала передайте ведение'
  if (typeof state.tournament?.endedAt === 'number') return 'Турнир окончен — места уже распределены'
  const p = state.players.find((x) => x.id === playerId)
  if (!p) return 'Такого игрока нет за столом'
  const seat = state.hand?.seats.find((s) => s.id === playerId)
  if (seat && !seat.folded) return 'Игрок в раздаче — уберите после неё'
  // Сбросил в этой раздаче — остаток то, что не поставил; докуп, одобренный в раздаче, — тоже его
  let chips = seat ? seat.chips : p.chips
  for (const r of state.approvedRebuys.filter((x) => x.playerId === playerId)) {
    state.chipLog.push({ kind: 'rebuy', playerId, by: r.by, from: chips, to: chips + r.amount, at: now })
    chips += r.amount
  }
  state.chipLog.push({ kind: 'leave', playerId, by, chips, at: now, name: p.name, regularId: p.regularId })
  state.players = state.players.filter((x) => x.id !== playerId)
  state.rebuyRequests = state.rebuyRequests.filter((r) => r.playerId !== playerId)
  state.approvedRebuys = state.approvedRebuys.filter((r) => r.playerId !== playerId)
  if (state.hud) delete state.hud[playerId]
  if (state.timeBank) delete state.timeBank[playerId]
  // Турнир: ушёл — выбыл сразу, место — по моменту ухода, его фишки из игры уходят. Ушёл участник сделки (#359) —
  // доли другие: голосование снимает closeDeal
  const clock = state.tournament
  if (clock && !clock.out.some((b) => b.playerId === playerId)) {
    settleTournament(state, [{ playerId, hand: state.handCount, chips }], now)
  }
  return null
}

function takeHost(state: TableState, from: string, now: number): string | null {
  if (from === state.hostId) return 'Вы уже ведущий'
  const host = state.players.find((p) => p.id === state.hostId)
  if (host?.online) return 'Ведущий в сети — ведение не взять'
  if (host && now - (host.offlineSince ?? now) <= HOST_TAKEOVER_MS) return 'Ведущий вне сети меньше минуты — подождите'
  state.hostId = from
  return null
}

function settingsError(s: Settings): string | null {
  if (!isPositiveInt(s.sb) || !isPositiveInt(s.bb) || s.sb > s.bb) return 'Блайнды — целые числа, малый не больше большого'
  if (!isPositiveInt(s.startingStack)) return 'Закуп — целое число фишек больше нуля'
  if (!Number.isInteger(s.maxSeats) || s.maxSeats < 2 || s.maxSeats > 10) return 'Мест за столом — от 2 до 10'
  if (s.rebuyMaxBB !== null && (!Number.isInteger(s.rebuyMaxBB) || s.rebuyMaxBB < 0)) return 'Предел докупа — целое число, не меньше нуля'
  if (s.cards !== 'live' && s.cards !== 'phones') return 'Карты — живые или на телефонах'
  const t = s.turnSeconds ?? null
  if (t !== null && (!Number.isInteger(t) || t < TURN_MIN_S || t > TURN_MAX_S)) {
    return `Время на ход — от ${TURN_MIN_S} до ${TURN_MAX_S} секунд или без таймера`
  }
  const bank = s.timeBank ?? null
  if (bank !== null && !(TIME_BANK_PRESETS as readonly unknown[]).includes(bank)) {
    return `Запас времени — ${TIME_BANK_PRESETS.join(', ')} секунд или выкл`
  }
  if (bank !== null && t === null) return 'Запас времени — только вместе со временем на ход'
  const a = s.autoStart ?? 'off'
  if (a !== 'off' && !Object.keys(AUTO_START_MS).includes(a)) return 'Следующая раздача сама — выкл, быстро, средне или медленно'
  if (s.felt !== undefined && !(FELTS as readonly unknown[]).includes(s.felt)) return 'Сукно — зелёное, синее, бордовое или графит'
  if (s.cardBack !== undefined && !(CARD_BACKS as readonly unknown[]).includes(s.cardBack)) {
    return 'Рубашка карт — классика, синяя, зелёная или гео'
  }
  if (s.ante !== undefined && (!Number.isInteger(s.ante) || s.ante < 0)) return 'Анте — целое число фишек, не меньше нуля'
  if (s.straddle !== undefined && typeof s.straddle !== 'boolean' && s.straddle !== 'optional') {
    return 'Страддл — нет, обязательный или по желанию'
  }
  if (s.restraddle !== undefined && s.restraddle !== true) return 'Рестраддл — включён или нет'
  if (s.restraddle && s.straddle !== true && s.straddle !== 'optional') return 'Рестраддл — только вместе со страддлом'
  if (s.publicHud !== undefined && typeof s.publicHud !== 'boolean') return 'HUD видят — все или каждый только свою'
  if (s.liveHand !== undefined && typeof s.liveHand !== 'boolean') return 'Ход раздачи по касанию банка — включён или выключен'
  if (s.closed !== undefined && typeof s.closed !== 'boolean') return 'Стол — открыт или закрыт'
  if (s.muck !== undefined && !(MUCK_MODES as readonly unknown[]).includes(s.muck)) return 'Вскрытие — все открывают, мак сам или мак по выбору'
  if (s.muck !== undefined && s.cards !== 'phones') return 'Мак на вскрытии — только с картами на телефонах'
  // Свои игры (#224): верные описания, каждой хватает карт на все места; только карты на телефонах. С программой (#421)
  // места проверяет она: неподходящую по числу игроков игру она пропускает
  if (s.games !== undefined) {
    const error = ownGamesError(s.games, s.program === undefined ? s.maxSeats : null)
    if (error) return error
    if (s.games.length > 0 && s.cards !== 'phones') return 'Свои игры — только с картами на телефонах'
  }
  if (isOwnGameId(s.game)) {
    if (s.cards !== 'phones') return 'Своя игра — только с картами на телефонах'
    if (!s.games?.some((g) => g.id === s.game)) return 'Такой своей игры за этим столом нет'
  } else if (s.game !== undefined && !Object.hasOwn(GAMES, s.game)) return 'Игра — холдем, омаха или шорт-дек'
  if (s.limit !== undefined && s.limit !== 'nolimit' && s.limit !== 'pot' && s.limit !== 'fixed') {
    return 'Лимит — пот-лимит, без лимита или фикс-лимит'
  }
  if (s.mix !== undefined && typeof s.mix !== 'boolean') return '«Микс» — включён или выключен'
  if (s.mix && s.cards !== 'phones') return '«Микс» — только с картами на телефонах'
  if (s.mixAgainst !== undefined && !isMixShare(s.mixAgainst)) return 'Сменить игру, если против не больше трети, половины или двух третей'
  if (s.program !== undefined) {
    const error = programError(s, limitFor)
    if (error) return error
  }
  if (s.maxRuns !== undefined && !isMaxRuns(s.maxRuns)) return 'Прогнать несколько раз — нет, до двух или до трёх'
  if ((s.maxRuns ?? 1) > 1 && s.cards !== 'phones') return '«Прогнать несколько раз» — только с картами на телефонах'
  const format = s.format ?? 'cash'
  if (format !== 'cash' && format !== 'tournament') return 'Игра — кэш или турнир'
  if (s.bombPot !== undefined) {
    const error = bombPotError(s, format)
    if (error) return error
  }
  if (format === 'tournament') return tournamentError(s.tournament)
  return null
}

const BOMB_FIELDS = ['bb', 'every', 'boards']

// Бомб-пот (#338, Р-126): только кэш и карты на телефонах; взнос, «каждые N» и борды — в пределах; бордов хватает
// карт на все места в каждой игре, что может идти за столом: текущей, а с «Миксом» — во всех встроенных и своих. С
// программой (#421) — в каждой игре набора, но мест не больше, чем та вмещает: больше она и не сдаёт.
// Экспорт — строка стола под полями формы комнаты и «⚙ Стол» (#339)
export function bombPotError(s: Settings, format: TableFormat): string | null {
  const b: unknown = s.bombPot
  if (!isRecord(b) || Object.keys(b).some((k) => !BOMB_FIELDS.includes(k))) return 'Бомб-пот — взнос, как часто и сколько бордов'
  if (format === 'tournament') return 'Бомб-пот — только в кэше'
  if (s.cards !== 'phones') return 'Бомб-пот — только с картами на телефонах'
  if (!isInt(b.bb) || b.bb < BOMB_BB_MIN || b.bb > BOMB_BB_MAX) return `Бомб-пот: взнос — от ${BOMB_BB_MIN} до ${BOMB_BB_MAX} BB`
  if (!isInt(b.every) || b.every < 0) return 'Бомб-пот: каждые N раздач — целое число, 0 — только по слову ведущего'
  if (!isInt(b.boards) || b.boards < 1 || b.boards > BOMB_BOARDS_MAX) return `Бомб-пот: бордов — от 1 до ${BOMB_BOARDS_MAX}`
  const current = gameFor(s)
  const all = (games: GameDef[]) => games.map((game) => ({ game, seats: s.maxSeats }))
  const games = s.program
    ? s.program.games.map((line) => ({
        game: gameFor(lineSettings(s, line)) as GameDef,
        seats: Math.min(s.maxSeats, lineSeats(line, s.games)),
      }))
    : all(s.mix ? [...Object.values(GAMES), ...(s.games ?? []).map(ownGameDef)] : current ? [current] : [])
  for (const { game, seats } of games) {
    const max = boardsMax(game, seats)
    if (b.boards > max) {
      return `Бомб-пот: не больше ${max} ${max === 1 ? 'борда' : 'бордов'} — карт не хватит на ${seats} игроков в ${gameIn(game)}`
    }
  }
  return null
}

// Игра в предложном падеже — для строки отказа: «в омахе», «в „Двойном“»
const GAMES_IN: Record<GameId, string> = { holdem: 'холдеме', omaha: 'омахе', shortdeck: 'шорт-деке' }

function gameIn(game: GameDef): string {
  return Object.hasOwn(GAMES_IN, game.id) ? GAMES_IN[game.id as GameId] : `„${game.name ?? game.id}“`
}

function isInt(x: unknown): x is number {
  return typeof x === 'number' && Number.isInteger(x)
}

function isAction(a: unknown): a is BetAction {
  if (!isRecord(a)) return false
  if (a.type === 'raise') return typeof a.to === 'number'
  return a.type === 'fold' || a.type === 'check' || a.type === 'call' || a.type === 'allin' || a.type === 'bringin'
}

function isPositiveInt(x: unknown): x is number {
  return typeof x === 'number' && Number.isInteger(x) && x > 0
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
