import { PUSH_FOLD_BB } from '../calc/bot'
import { BOT_PAUSE_MS, BOTS_DEFAULT, BOTS_MAX, BOTS_MIN } from '../calc/botTable'
import { DEFAULT_CLOCK_BREAKS, HOURS_MAX, HOURS_MIN, LEVEL_MAX, LEVEL_STEP, PLAYERS_MAX, PLAYERS_MIN } from '../calc/clockBlinds'
import { MINUTE_BUTTONS } from '../calc/clockForm'
import { STEP_MAX_MINUTES, STEP_MIN_MINUTES } from '../calc/eveningClock'
import { DEFAULT_STAKE, DEFAULT_TABLES, roundShares, tableParts } from '../calc/casinoDeal'
import { gameSummary } from '../calc/gameList'
import { balance, playerTotals } from '../calc/totals'
import { transfers } from '../calc/transfers'
import { formatDate } from '../dates'
import { AUTO_OPEN_CHOICES, BOARD_FLIP_MS, DEFAULT_AUTO_OPEN } from '../calc/casinoReveal'
import { MAX_CASINO_SEATS } from '../calc/casinoLayout'
import { FORGOTTEN_MS } from '../calc/duration'
import { DEAL_TOTAL_MS, STREET_TOTAL_MS } from '../calc/dealAnimation'
import { COOLER_MIN_BB } from '../calc/cooler'
import { balanceText, formatBB, formatChips, formatNumber, formatRate, formatRub, formatTenths } from '../calc/format'
import {
  POT_PCT_MAX,
  POT_PCT_MIN,
  potBetLabel,
  PRE_TENTHS_MAX,
  PRE_TENTHS_MIN,
  preBetLabel,
  PRE_RERAISE,
  QUICK_BETS_DEFAULT,
  QUICK_BETS_MAX,
  reraiseLabel,
} from '../calc/quickBets'
import { OWN_BACK_FILE_MAX_MB } from '../calc/ownBack'
import { boardsRule, RULE_BADUGI_COMPARE, RULE_BADUGI_EXTRA, RULE_STUD_BLINDS } from '../calc/gameRules'
import { boardTag } from '../calc/pokerRuns'
import { bombBadge, bombPotRule, bombSettingsError, everyText } from '../calc/bombPot'
import {
  PROGRAM_HANDS_DEFAULT,
  PROGRAM_MINUTES_DEFAULT,
  PROGRAM_SETS,
  programGoneNote,
  programLineText,
  programRows,
  programSeatsNotes,
  type ProgramRow,
} from '../calc/programForm'
import { PROGRAM_GAMES_MAX, PROGRAM_GAMES_MIN, PROGRAM_HANDS_MAX, PROGRAM_MINUTES_MAX, PROGRAM_MINUTES_MIN } from '../poker/program'
import {
  betRoundsChoices,
  limitText,
  boardsChoices,
  boardsText,
  discardAfterChoices,
  discardAfterLabel,
  discardHint,
  drawChoices,
  holeChoices,
  lowballHint,
  OWN_DRAWS_HINT,
  OWN_GAMES_SAVED_MAX,
  ownGameOf,
  winChoices,
  OWN_BOARDS_HINT,
  ownSeatsLine,
  OWN_DECK_LABELS,
  OWN_GAME_NEW,
  OWN_LOW_LABELS,
  OWN_NO_CARDS_LABEL,
  OWN_PRESETS,
  OWN_ROUNDS_HINT,
  OWN_START_LABELS,
  OWN_STUD_HINTS,
  OWN_STUD_LABELS,
  ownGameLine,
  ownKindOf,
  OWN_FLIP_ANY_HINT,
  preBoardChoices,
  preBoardLabel,
  revealHint,
  roundCardChoices,
  withBringIn,
} from '../calc/ownGameForm'
import { bringInLine, bringInStakes } from '../calc/bringInView'
import { DEFAULT_GAME, ownLeftOutNote } from '../calc/quickRoom'
import { drawRoundLabel } from '../calc/drawView'
import { flipConfirm, streetMoves } from '../calc/pokerFlip'
import { BADUGI_HOLE, bestHand, HOLDEM, type Card } from '../poker/cards'
import type { Reveal } from '../poker/game'
import { cardsText, DRAW_MS, PICK_MS } from '../poker/cardPick'
import { BREAK_MORE_LABEL, NO_CARDS_STAGE, NO_CARDS_STREET, STAGE_LABELS, streetLabel } from '../calc/pokerView'
import {
  BADUGI_SEATS_MAX,
  DRAW_HOLE,
  DRAW_SEATS_MAX,
  OWN_BOARD_MAX,
  OWN_BOARDS_MAX,
  OWN_BOARD_MIN,
  OWN_DRAWS_MAX,
  OWN_GAMES_MAX,
  OWN_HOLE_MAX,
  OWN_HOLE_MIN,
  OWN_NAME_MAX,
  OWN_ROUND_MAX,
  OWN_ROUNDS_MAX,
  ownGameDef,
  SEATS_MAX,
  STUD_SEATS_MAX,
} from '../poker/ownGame'
import { OWN_SERVER_OLD, SERVER_UPDATING, UPDATE_APP } from '../calc/pokerLink'
import { BET_STEP_DEFAULT, BET_STEP_LABELS, betShareText, POT_SNAPS, type BetSpot } from '../calc/pokerLayout'
import { TABLE_SIZE_MAX, TABLE_SIZE_MIN } from '../calc/tableFit'
import { SAMPLES } from '../calc/allInOdds'
import { RANGE_EXAMPLE } from '../calc/rangeText'
import { AI_CHART_NAME, SUM_SLACK } from '../calc/ownCharts'
import { CHART_GROUP_TITLES, CHART_GROUPS, situationLabel, situationShort, type ChartPosition } from '../calc/charts'
import { CHARTS_GAME, CHARTS_ROUNDING, TRAINER_SIDES_MAX, TRAINER_SIDES_MIN, TRAINER_WEIGHTS, weightLabel } from '../calc/trainerView'
import {
  DEFAULT_BUYIN,
  DEFAULT_QUICK_AMOUNTS,
  DEFAULT_RATE,
  DEFAULT_WINDOW,
  MAX_WINDOW,
  MIN_WINDOW,
  type Entry,
  type Game,
} from '../model'
import { TOURNAMENT_RATE } from '../calc/pokerGame'
import {
  deal,
  draw,
  handLine,
  LOAN_LABEL,
  newVideoPoker,
  PAY_TABLE,
  ROYAL_MAX_PAY,
  stepLabel,
  toggleHeld,
  VIDEO_BET_MAX,
  VIDEO_BETS,
  VIDEO_HAND,
  VIDEO_START,
} from '../calc/videoPoker'
import { TIMER_TIP, TURN_PRESETS } from '../calc/pokerTimer'
import { BREAK_FORM_DEFAULT, prizeRuleText } from '../calc/tournamentForm'
import {
  AUTO_START_MS,
  SHOWDOWN_MIN_MS,
  DEAL_VOTE_MS,
  BOMB_BB_MAX,
  BOMB_BB_MIN,
  BOMB_BOARDS_MAX,
  DEFAULT_BOMB_POT,
  DEFAULT_SETTINGS,
  HOST_TAKEOVER_MS,
  MUCK_VOTE_MS,
  TIME_BANK_ADD_S,
  TIME_BANK_EVERY,
  TIME_BANK_MAX_S,
  TIME_BANK_PRESETS,
  TIMEOUTS_TO_SIT_OUT,
  TURN_MAX_S,
  TURN_MIN_S,
} from '../poker/table'
import { ERASED_DAYS } from '../poker/protocol'
import { HUD_FEW_HANDS } from '../poker/hud'
import { HUD_FIRM_HANDS } from '../calc/botHud'
import { MIX_VOTE_MS } from '../poker/mix'
import { HOLDEM_GAME } from '../poker/game'
import { FIXED_CAP, fixedBet } from '../poker/hand'
import { RUN_VOTE_MS } from '../poker/runs'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import { TOMBSTONE_DAYS } from '../store/db'
import { timeSpan } from '../sync/dates'
import { MIN_GAP_MS, QUIET_MS, RETRY_MS } from '../sync/sync'
import { WARN_DAYS } from '../sync/token'

// Числа справки — только отсюда, из тех же констант, что у экранов; в самом тексте цифр нет (тест)
export type HelpValues = {
  clockHours: string // «Часы турнира» (#425): сколько часов играем — от и до
  clockPlayers: string // игроков — от и до
  clockLevels: string // своя длина уровня — от и до, минут
  clockStep: string // минуты строки расписания — от и до
  clockBreakEvery: string // перерыв сначала — после стольких уровней
  clockBreakMinutes: string // и на столько минут
  clockMinuteButtons: string // кнопки, меняющие длину идущего уровня
  videoStart: string // «Видеопокер» (#458): фишек сначала
  videoBets: string // ставка — от и до
  videoBetMax: string // наибольшая — она же сначала
  videoPays: string // выплаты на фишку по комбинациям
  videoRoyal: string // роял-флеш при наибольшей ставке
  videoLoan: string // кнопка, когда фишки кончились
  videoKeys: string // клавиши карт
  videoChange: string // пример: кнопка обмена
  videoWin: string // и строка итога
  videoAfter: string // и счёт после него
  rate: string // курс по умолчанию
  buyin: string // закуп по умолчанию
  amounts: string // быстрые суммы по умолчанию
  window: string // окно сравнения по умолчанию
  minWindow: string // окно сравнения — от
  maxWindow: string // окно сравнения — до
  blinds: string // блайнды новой комнаты покера онлайн
  takeover: string // минут без ведущего до «Взять ведение»
  turnPresets: string // готовые времена на ход, секунд
  turnMin: string // своё время на ход — от
  turnMax: string // и до
  sitOutAfter: string // истечений хода подряд до «пропускает раздачи»
  timeBankPresets: string // запас времени (#223): готовые, секунд
  timeBankEvery: string // раздач стола до пополнения запаса
  timeBankAdd: string // пополнение, секунд
  timeBankMax: string // запас — не больше, секунд
  tipTurn: string // совет для вечера: время на ход, секунд
  tipBank: string // и запас
  autoStartPauses: string // паузы раздачи «сама»: быстро, средне, медленно, секунд
  showdownSeconds: string // после вскрытия пауза не короче, секунд (#384)
  casinoStake: string // ставка раунда казино с картами, пока нет прошлой
  casinoTables: string // столов раунда казино с картами по умолчанию
  casinoSeats: string // участников за казино-столом — до
  tournamentBuyIn: string // бай-ин турнира по умолчанию
  levelMinutes: string // минут на уровень турнира по умолчанию
  prizeRule: string // призы турнира по умолчанию, по числу игроков
  tournamentRate: string // курс, по которому турнир ложится в «Фишки»
  hudFewHands: string // HUD: меньше стольких раздач — «мало раздач»; с них сильные боты начинают читать по игре
  hudFirmHands: string // сильные боты: с стольких раздач читают только по игре (#240)
  botsMin: string // ботов за столом — от
  botsMax: string // и до
  botsDefault: string // ботов в форме сначала
  botPause: string // пауза перед ходом бота, секунд
  pushFold: string // стек сильного бота, больших блайндов, — с него и меньше «олл-ин или пас»
  forgottenHours: string // часов с последней записи — игру забыли закрыть, часы вечера стоят
  dealSeconds: string // анимация раздачи по местам — не дольше, секунд
  streetSeconds: string // анимация улицы — не дольше, секунд
  coolerBB: string // кулер (#262): проигравший вложил — от стольких больших блайндов
  autoOpenChoices: string // «Открывать столы сами» казино: промежутки, секунд
  autoOpenDefault: string // и сначала
  flipSeconds: string // переворот стола казино — не дольше, секунд
  mixVoteSeconds: string // голосование «Микса», секунд
  // «Программа вечера» (#423)
  programFirst: string // набор, выбранный сначала
  programSets: string // готовые наборы: названия с играми
  programLines: string // строки под «Быстрой комнатой»: готовый набор и свой
  programMin: string // игр в наборе — от
  programMax: string // и до
  programGone: string // своей игры больше нет: «Из набора выпала 1 игра — …»
  programHands: string // «Каждые N раздач» — сначала
  programHandsMax: string // и до
  programMinutes: string // «Каждые N минут» — сначала
  programMinutesMin: string // от
  programMinutesMax: string // и до
  programSeats: string // подпись о тесных играх набора
  runVoteSeconds: string // выбор «Сколько раз прогнать», секунд
  muckVoteSeconds: string // пауза «Мак по выбору» (#286), секунд
  quickBetsPot: string // быстрые ставки после флопа сначала — доли банка (Р-62)
  quickBetsPre: string // и до флопа — в больших блайндах
  quickBetsReraise: string // до флопа после чужого рейза — от ставки круга и «Банк» (Р-66)
  quickBetsMax: string // своих кнопок каждого вида — до
  potPctMin: string // доля банка своей кнопки — от, %
  potPctMax: string // и до
  preMin: string // множитель ББ своей кнопки — от
  preMax: string // и до
  bbExample: string // пример суммы в больших блайндах
  tableSizeMin: string // «Размер стола» на широком окне — от, % (Р-63)
  tableSizeMax: string // и до — он же сначала
  potSnaps: string // ползунок после флопа прилипает к этим процентам банка (Р-69)
  reraiseSnaps: string // и до флопа после чужого рейза — к этим множителям ставки круга
  betSteps: string // шаг колеса и «−»/«+»: выборы, первый — сначала
  betShareBB: string // пример подписи под суммой — в больших блайндах
  betShareChips: string // и в фишках
  trainerSidesMin: string // сторон тренажёра — сначала и меньше нельзя (#213)
  trainerSidesMax: string // и не больше
  trainerWeights: string // веса касания сетки, первый — сначала
  trainerSamples: string // досдач в выборке
  trainerExample: string // пример диапазона текстом
  chartsGame: string // игра чартов: мест и стек (#214)
  chartsRounding: string // как округлены доли набора
  chartGroups: string // сворачиваемые группы ситуаций «Чартов» по порядку (#375)
  chartButtons: string // примеры компактных кнопок ситуаций: соперник и размер
  chartAllin: string // подписи кнопок «Против олл-ина»: на что олл-ин
  chartTitle: string // пример полной фразы над чартом
  aiChartName: string // имя чарта из ответа ИИ без имени (#253)
  aiShareSum: string // доли руки в ответе ИИ с такой суммой нормируются к единице
  ownBackFileMb: string // своя рубашка (#220): файл картинки — не больше, МБ
  // Свои игры (#225)
  ownNameMax: string // знаков в названии
  ownHoleMin: string // карт на руках — от
  ownHoleMax: string // и до
  ownDecks: string // кнопки «Колоды»
  ownShortDeck: string // колода, при которой старшинство сначала — как в шорт-деке
  ownRoundMax: string // карт в круге стола — до
  ownRoundsMax: string // кругов — до
  ownNoBoardHoleMin: string // без общих карт (#399): карт на руках — от
  ownBetRounds: string // и кнопки «Кругов торгов»
  ownNoBoardLineExample: string // и строка готовой игры в списке
  ownNoBoardPreset: string // и её название
  ownFifthStage: string // пятый круг без карт за столом: «Пятый круг — торги без карт»
  ownBoardMin: string // карт стола всего — от
  ownBoardMax: string // и до
  ownBoardStart: string // круги новой игры
  ownSeatsMax: string // мест за столом своей игры — не больше
  roomSeats: string // мест в комнате обычно
  ownGamesMax: string // своих игр на телефоне — не больше
  ownTableGamesMax: string // и за одним столом (#393)
  ownLeftOutExample: string // строка под «Миксом»: «За стол — 8 своих игр из 10. Не войдут: …»
  ownDrawChoices: string // дро (#393): кнопки «Обменов»
  ownDrawsHint: string // и подпись под ними
  ownDrawHole: string // карт на руках в дро
  ownDrawSeats: string // мест за столом дро — не больше
  ownDrawSeconds: string // время на обмен, когда у стола нет времени на ход
  ownDrawPresets: string // готовые дро
  ownDrawLineExample: string // строка 2-7 Triple Draw в списке
  ownBadugiHole: string // бадуги (#401): карт на руках
  ownBadugiSeats: string // мест за столом — не больше
  ownBadugiHint: string // подпись под «Кто берёт банк»
  ownBadugiExtra: string // разобранный пример: «Повторился ранг или масть — …»
  ownBadugiCompare: string // чья рука сильнее
  ownBadugiHands: string // подпись своей руки до и после обмена: «Три карты 7-4-2», «Бадуги 8-7-4-2»
  ownBadugiPreset: string // готовая игра
  ownBadugiLineExample: string // и её строка в списке
  ownDrawStage: string // в центре стола: «Обмен 1 из 3»
  ownDrawButton: string // кнопка обмена: «Сменить 2 карты»
  ownDrawMark: string // пометка у места: «сменил 2»
  ownDrawRound: string // подпись круга торгов: «После 1-го обмена»
  ownDrawMoves: string // строка обмена в ходе раздачи: «Обмен: Аня 2, Боря не менял, вы 1 (7♣ → K♠)»
  ownStudChoices: string // стад (#396): кнопки «Карт на руках»
  ownStudSevenHint: string // и раскладка семи карт
  ownStudFiveHint: string // и пяти
  ownStudSeats: string // мест за столом — не больше
  ownStudBlinds: string // «блайнды и ход — от кнопки, как в холдеме»
  ownStudPresets: string // готовые стады
  ownStudLineExample: string // строка «Stud хай/лоу» в списке
  ownStudStreet: string // подпись первого круга семикарточного: «3-я улица»
  ownStartChoices: string // «Кто начинает» (#403): кнопки
  ownBringInLineExample: string // строка игры с bring-in в списке
  ownBringInBlinds: string // пример bring-in: блайнды стола
  ownBringInAnte: string // анте с каждого при них
  ownBringInButtons: string // кнопки того, кто обязан начать
  ownBringInShort: string // и единственная, когда фишек мало
  ownBringInLine: string // строка над столом вместо блайндов
  ownLineExample: string // строка игры в списке
  ownOpenLineExample: string // строка игры с открытыми картами (#226)
  ownHiLoLineExample: string // строка игры хай/лоу (#227)
  ownPreBoardLineExample: string // строка игры с картой стола с руками и квалификатором 9 (#331)
  ownPreBoardChoices: string // кнопки «Карта стола с руками» (#331)
  ownNoCardsButton: string // круг без карт (#335): кнопка «0» в круге стола
  ownNoCardsLabel: string // и её подпись «без карт»
  ownRoundsHint: string // подпись под полем «Карты стола по кругам»
  ownNoCardsExample: string // круги примера «холдем с паузой»
  ownNoCardsLineExample: string // строка игры с кругом без карт
  ownNoCardsStage: string // круг без карт за столом: «Тёрн — торги без карт»
  ownNoCardsStreet: string // в ходе раздачи и истории: «Тёрн — без новых карт»
  ownLowChoices: string // кнопки квалификатора лоу (#331)
  ownWinChoices: string // кнопки «Кто берёт банк» (#398)
  ownLowball27Hint: string // подпись лоуболла 2-7 под ними
  ownLowballA5Hint: string // и A-5
  ownLowballLineExample: string // строка «Холдема 2-7» в списке
  ownLowballPresets: string // готовые игры с лоуболлом
  ownBoardsChoices: string // кнопки «Бордов» (#337)
  ownBoardsHint: string // подпись под «Бордов»
  ownBoardsLineExample: string // строка игры с двумя бордами
  ownBoardsSeatsExample: string // мест у омахи-5 с тремя бордами: «За столом — до 7 игроков»
  ownBoardsRule: string // строка правил за столом: «2 борда: …»
  ownBoardsTags: string // подписи бордов за столом: «Б1»…«Б5»
  ownBoardsHandExample: string // рука по бордам у своих карт: «Б1: пара A», «Б2: флеш»
  ownRevealLineExample: string // открыть свои карты (#341): строка «Холдема с открытием»
  ownRevealHint: string // подпись обязательного открытия у «Холдема с открытием»
  ownFlipAnyHint: string // подпись «По желанию — в свой ход»
  ownRevealSeconds: string // сколько секунд на выбор карт
  ownPickLine: string // полоса выбора у выбирающего: «Откройте 1 карту»
  ownFlipLine: string // строка открытия по желанию в ходе раздачи: «Аня открыл K♠»
  ownRevealLine: string // строка обязательного открытия: «После префлопа открыли: Аня K♠, Боря 7♦»
  ownFlipConfirm: string // подтверждение открытия: «Открыть K♠ всем? Обратно не закрыть»
  ownDiscardChoices: string // «Сбросить карты» (#389): кнопки кругов новой игры
  ownDiscardHint: string // подпись сброса у Crazy Pineapple
  ownDiscardLineExample: string // и её строка в списке
  ownDiscardPickLine: string // полоса сброса у выбирающего: «Сбросьте 1 карту»
  ownDiscardLine: string // строка сброса в ходе раздачи: «После флопа сбросили: Аня 1 карту, вы — 7♦»
  ownPresets: string // готовые игры (#332): названия с описаниями списком
  ownPresetName: string // готовая игра примера «Свои игры» (#370): первая в ряду — «Омаха-5»
  ownFixedExample: string // фикс-лимит (#333): пример ставок по кругам холдема на блайндах стола по умолчанию
  ownFixedStakes: string // ставки фикс-лимита в шапке выгрузки — малая/большая
  ownServerDoc: string // инструкция «Свой сервер покера» в репо (#245): на экране справки — ссылкой
  bombBbMin: string // бомб-пот (#339): взнос — от … до … ББ
  bombBbMax: string
  bombBoardsMin: string // бордов — от …
  bombBoardsMax: string // бордов — до …
  bombOnlyButton: string // «каждые N» = 0 — только по кнопке ведущего
  bombCardsExample: string // строка стола под полями: «Бомб-пот: не больше 3 бордов — карт не хватит …»
  bombDefault: string // что предлагает форма: «2 ББ, только по кнопке ведущего, 2 борда»
  bombBadge: string // плашка над столом: «Бомб-пот · все по 2 ББ · 2 борда»
  bombRule: string // строка в правилах за столом
  breakEvery: string // перерыв по расписанию (#357): «Каждые, мин игры» сначала
  breakMinutes: string // «Длина, мин» сначала
  breakMore: string // кнопка ведущего «+5 минут»
  dealVoteSeconds: string // сделка турнира (#360): срок ответов, секунд
  syncQuiet: string // синхронизация (#265): через сколько тишины после правки уходит отправка
  syncGap: string // при возврате на вкладку — не чаще
  syncRetry: string // проиграл гонку — повтор через
  tokenWarnDays: string // предупреждение о сроке токена — за столько дней
  tombstoneDays: string // метка удаления живёт дней
  erasedDays: string // сервер помнит игру, законченную без записи, дней (#465)
  // Выдуманный вечер «Пятница у Бори» (Р-131) — пример разделов учёта, посчитан расчётом игры (FRIDAY ниже)
  fridayEntries: string // записи каждого: «Аня — закуп …, докуп …, выход …; …»
  fridaySummary: string // строка под названием в «Играх»
  fridayAnnaOut: string // выход Ани — своим числом
  fridayAnna: string // итог Ани: фишки и рубли
  fridayTotals: string // итоги всех
  fridayBalance: string // строка «Игра сходится: …»
  fridayShort: string // та же строка, пока у Димы не записан выход
  fridayTransfers: string // переводы
  casinoBankExample: string // раунд казино пятницы: банк и часть стола
  casinoRoundExample: string // итог того раунда по участникам
  windowNext: string // карточка игрока: сравнение — с этой закрытой игры (окно + 1)
  windowTwice: string // лучший и худший промежуток — с этой (два окна)
}

// Инструкция для людей, как поднять свой сервер комнат (docs/Свой сервер покера.md)
export const OWN_SERVER_DOC = 'https://github.com/goigolden88/Magic_Fishki/blob/main/docs/Свой%20сервер%20покера.md'

// Круг без карт (#335): «холдем с паузой» — флоп, торги без новых карт, две карты
const NO_CARDS_EXAMPLE = [3, 0, 2]

// Без общих карт (#399) — готовая игра из ряда
const NO_BOARD_PRESET = OWN_PRESETS.find((p) => ownKindOf(p.form) === 'noBoard') ?? OWN_PRESETS[0]

// Дро (#393) — готовые игры с обменом; строка обмена — теми же словами, что в «Ходе раздачи»: соседи и я
const DRAW_PRESETS = OWN_PRESETS.filter((p) => ownKindOf(p.form) === 'draw')
const drawPreset = (low: '2-7' | 'badugi') => DRAW_PRESETS.find((p) => p.form.lowball === low) ?? DRAW_PRESETS[0]
// Стад (#396) — готовые игры
const STUD_PRESETS = OWN_PRESETS.filter((p) => ownKindOf(p.form) === 'stud')
// Пример bring-in (#403) — блайнды стола
const BRING_IN_EXAMPLE = { sb: 5, bb: 10 }
// Название руки бадуги (#401) — той же оценкой, что за столом
const badugiHand = (cards: Card[]): string => `«${bestHand({ ...HOLDEM, lowball: 'badugi' }, cards, []).name}»`
const drawExample = (): string =>
  streetMoves(
    [],
    'flop',
    {
      reveals: [],
      cardOf: () => null,
      draw: true,
      discards: [
        { street: 'preflop', playerId: 'a', count: 2 },
        { street: 'preflop', playerId: 'b', count: 0 },
        { street: 'preflop', playerId: 'me', count: 1, cards: ['7c'], drawn: ['Ks'] },
      ],
    },
    (id) => (id === 'a' ? 'Аня' : 'Боря'),
    () => '',
  )[0] ?? ''

// Своих игр на две больше, чем берёт стол (#393): кто не войдёт — та же строка, что под «Миксом»
const leftOutExample =
  ownLeftOutNote(
    { cards: 'phones', variant: DEFAULT_GAME, mix: 'half' },
    OWN_PRESETS.slice(0, OWN_GAMES_MAX + 2).map((p, i) => ownGameOf(p.form, `own-${i}`)),
  ) ?? ''

// Пример подписи под суммой (Р-69): 1 200 при банке после колла 1 818 — 66 % банка; ББ — 100
const SHARE_EXAMPLE: BetSpot = { preflop: false, currentBet: 0, pot: 1818, bb: 100, pre: [] }

// Сброс (#389) — как в Crazy Pineapple; строка — теми же словами, что в «Ходе раздачи»: сосед и я
const DISCARD_EXAMPLE = { after: 2, count: 1 }
const discardExample = (): string =>
  streetMoves(
    [],
    'flop',
    {
      reveals: [],
      cardOf: () => null,
      discards: [
        { street: 'flop', playerId: 'a', count: DISCARD_EXAMPLE.count },
        { street: 'flop', playerId: 'me', count: DISCARD_EXAMPLE.count, cards: ['7d'] },
      ],
    },
    () => 'Аня',
    () => '',
  )[0] ?? ''

// «20, 30 или 60»
// Строка открытий (#341) теми же словами, что в «Ходе раздачи»: Аня — K♠, Боря — 7♦
const revealExample = (reveals: Reveal[]): string => {
  const cards: Record<string, Card> = { a: 'Ks', b: '7d' }
  const names: Record<string, string> = { a: 'Аня', b: 'Боря' }
  return streetMoves([], 'preflop', { reveals, cardOf: (id) => cards[id] ?? null }, (id) => names[id] ?? '', () => '')[0] ?? ''
}
const orList = (xs: string[], word: string) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}` : (xs[0] ?? ''))

// Описание готовой игры после тире: «Омаха на пять карт…» → «омаха на пять карт…»
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

// Игра набора «Программы вечера» (#423) в списке: встроенная — с лимитом, остальные — названием
const setGameText = (r: ProgramRow) => (r.game ? r.name : `${lowerFirst(r.name)} ${limitText(r.limit)}`)

// Пример фикс-лимита (#333) на холдеме: ставки по кругам по правилу fixedBet; до флопа BB — первая ставка, повышения —
// на малую ставку до потолка (ставка и три повышения)
function fixedExample(sb: number, bb: number): string {
  const rounds = HOLDEM_GAME.rounds.length
  const [small, big] = [fixedBet(bb, 0, rounds), fixedBet(bb, rounds - 1, rounds)]
  const raises = Array.from({ length: FIXED_CAP - 1 }, (_, k) => formatNumber(bb + small * (k + 1)))
  return `блайнды ${formatNumber(sb)}/${formatNumber(bb)}, стол ${OWN_GAME_NEW.board.join('-')}: до флопа и на флопе ставки по ${formatNumber(small)}, на тёрне и ривере — по ${formatNumber(big)}. До флопа большой блайнд — уже ставка, поэтому первый рейз — до ${raises[0]}, следующие — до ${raises.slice(1).join(' и ')}`
}

// Выдуманный вечер справки (Р-131): «Пятница у Бори». У всех — закуп по умолчанию, докуп — тот же закуп (так его
// предлагает «Другое…» и так считает «Из Телеграма»), выходы — быстрыми суммами, у Ани — своим числом. Считается тем же
// расчётом, что экран игры; сходится — проверяет тест
const [SMALL, MIDDLE, LARGE] = DEFAULT_QUICK_AMOUNTS
const FRIDAY_ROWS: readonly (readonly [name: string, rebuys: number, cashout: number])[] = [
  ['Аня', 1, DEFAULT_BUYIN + LARGE],
  ['Боря', 1, SMALL],
  ['Вера', 0, LARGE],
  ['Гена', 0, SMALL],
  ['Дима', 0, MIDDLE],
]
const FRIDAY_AT = '2026-12-04T19:00:00.000Z'

const fridayEntries = (rows: typeof FRIDAY_ROWS): Entry[] =>
  rows.flatMap(([name, rebuys, cashout]) => [
    { id: `${name}-buyin`, playerId: name, kind: 'buyin' as const, chips: DEFAULT_BUYIN, at: FRIDAY_AT },
    ...Array.from({ length: rebuys }, (_, i) => ({ id: `${name}-rebuy-${i}`, playerId: name, kind: 'rebuy' as const, chips: DEFAULT_BUYIN, at: FRIDAY_AT })),
    { id: `${name}-cashout`, playerId: name, kind: 'cashout' as const, chips: cashout, at: FRIDAY_AT },
  ])

export const FRIDAY: Game = {
  id: 'friday',
  name: 'Пятница у Бори',
  date: FRIDAY_AT.slice(0, 10),
  rate: DEFAULT_RATE,
  players: FRIDAY_ROWS.map(([name]) => ({ id: name, name })),
  entries: fridayEntries(FRIDAY_ROWS),
  updatedAt: FRIDAY_AT,
}

// Раунд казино пятницы: все пятеро, ставка и столы по умолчанию; победители по столам, на последнем — ничья
export const FRIDAY_CASINO_WINNERS = [['Аня'], ['Вера'], ['Аня'], ['Дима'], ['Вера', 'Гена']]

const fridayTotals = () => playerTotals(FRIDAY.players, FRIDAY.entries, FRIDAY.rate)
const signedRub = (kopecks: number) => (kopecks === 0 ? 'при своих' : formatRub(kopecks, true))

function fridayValues() {
  const totals = fridayTotals()
  const anna = totals[0]
  const noDimaOut = FRIDAY.entries.filter((e) => !(e.playerId === 'Дима' && e.kind === 'cashout'))
  const ids = FRIDAY.players.map((p) => p.id)
  const bank = DEFAULT_STAKE * ids.length
  return {
    fridayEntries: FRIDAY_ROWS.map(
      ([name, rebuys, out]) =>
        `${name} — закуп ${formatNumber(DEFAULT_BUYIN)}${rebuys > 0 ? `, докуп ${formatNumber(DEFAULT_BUYIN)}` : ''}, выход ${formatNumber(out)}`,
    ).join('; '),
    // Без даты: название вечера — не дата, а цифр в справке нет
    fridaySummary: `«${gameSummary({ ...FRIDAY, name: formatDate(FRIDAY.date) })}»`,
    fridayAnnaOut: formatNumber(FRIDAY_ROWS[0][2]),
    fridayAnna: `${formatChips(anna.chips, true)} фишек, ${formatRub(anna.kopecks, true)}`,
    fridayTotals: totals
      .map((t) => `${t.playerId} ${t.chips === 0 ? 'при своих' : `${formatChips(t.chips, true)} (${formatRub(t.kopecks, true)})`}`)
      .join(', '),
    fridayBalance: `«${balanceText(balance(totals))}»`,
    fridayShort: `«${balanceText(balance(playerTotals(FRIDAY.players, noDimaOut, FRIDAY.rate)))}»`,
    fridayTransfers: transfers(totals, FRIDAY.rate)
      .map((t) => `${t.from} → ${t.to} ${formatRub(t.kopecks)}`)
      .join(', '),
    casinoBankExample: `банк — ${formatRub(bank)}, на стол — ${formatRub(tableParts(bank, FRIDAY_CASINO_WINNERS.length)[0])}`,
    casinoRoundExample: roundShares(DEFAULT_STAKE, ids, FRIDAY_CASINO_WINNERS)
      .map((s) => `${s.id} ${signedRub(s.net)}`)
      .join(', '),
  }
}

// «Видеопокер» (#458): числа — из правил, пример — сыгранная ими раздача: четыре червы, пятая — обменом
function videoValues(): Pick<
  HelpValues,
  'videoStart' | 'videoBets' | 'videoBetMax' | 'videoPays' | 'videoRoyal' | 'videoLoan' | 'videoKeys' | 'videoChange' | 'videoWin' | 'videoAfter'
> {
  const dealt = [0, 1, 2, 3].reduce(toggleHeld, deal(newVideoPoker(), ['Ah', '9h', '6h', '2h', 'Ks', 'Jh']))
  const done = draw(dealt)
  return {
    videoStart: formatNumber(VIDEO_START),
    videoBets: `от ${VIDEO_BETS[0]} до ${VIDEO_BET_MAX}`,
    videoBetMax: formatNumber(VIDEO_BET_MAX),
    videoPays: PAY_TABLE.map((l) => `${lowerFirst(l.name)} — ${formatNumber(l.pay)}`).join(', '),
    videoRoyal: formatNumber(ROYAL_MAX_PAY),
    videoLoan: `«${LOAN_LABEL}»`,
    videoKeys: `1–${VIDEO_HAND}`,
    videoChange: `«${stepLabel(dealt)}»`,
    videoWin: `«${handLine(done)}»`,
    videoAfter: formatNumber(done.chips),
  }
}

export const HELP_VALUES: HelpValues = {
  ...fridayValues(),
  windowNext: formatNumber(DEFAULT_WINDOW + 1),
  windowTwice: formatNumber(DEFAULT_WINDOW * 2),
  blinds: `${formatNumber(DEFAULT_SETTINGS.sb)}/${formatNumber(DEFAULT_SETTINGS.bb)}`,
  takeover: formatNumber(HOST_TAKEOVER_MS / 60_000),
  turnPresets: orList(TURN_PRESETS.map(formatNumber), 'или'),
  turnMin: formatNumber(TURN_MIN_S),
  turnMax: formatNumber(TURN_MAX_S),
  sitOutAfter: formatNumber(TIMEOUTS_TO_SIT_OUT),
  timeBankPresets: orList(TIME_BANK_PRESETS.map(formatNumber), 'или'),
  timeBankEvery: formatNumber(TIME_BANK_EVERY),
  timeBankAdd: formatNumber(TIME_BANK_ADD_S),
  timeBankMax: formatNumber(TIME_BANK_MAX_S),
  tipTurn: formatNumber(TIMER_TIP.turnSeconds),
  tipBank: formatNumber(TIMER_TIP.timeBank),
  autoStartPauses: orList(
    [AUTO_START_MS.fast, AUTO_START_MS.medium, AUTO_START_MS.slow].map((ms) => formatNumber(ms / 1000)),
    'и',
  ),
  showdownSeconds: formatNumber(SHOWDOWN_MIN_MS / 1000),
  rate: formatRate(DEFAULT_RATE),
  buyin: formatNumber(DEFAULT_BUYIN),
  amounts: DEFAULT_QUICK_AMOUNTS.map(formatNumber).join(', '),
  window: formatNumber(DEFAULT_WINDOW),
  minWindow: formatNumber(MIN_WINDOW),
  maxWindow: formatNumber(MAX_WINDOW),
  casinoStake: formatRub(DEFAULT_STAKE),
  casinoTables: formatNumber(DEFAULT_TABLES),
  casinoSeats: formatNumber(MAX_CASINO_SEATS),
  tournamentBuyIn: formatRub(DEFAULT_TOURNAMENT.buyIn * 100),
  levelMinutes: formatNumber(DEFAULT_TOURNAMENT.levelMinutes),
  prizeRule: prizeRuleText(),
  tournamentRate: formatRate(TOURNAMENT_RATE),
  hudFewHands: formatNumber(HUD_FEW_HANDS),
  hudFirmHands: formatNumber(HUD_FIRM_HANDS),
  botsMin: formatNumber(BOTS_MIN),
  botsMax: formatNumber(BOTS_MAX),
  botsDefault: formatNumber(BOTS_DEFAULT),
  botPause: formatNumber(BOT_PAUSE_MS / 1000),
  pushFold: formatNumber(PUSH_FOLD_BB),
  forgottenHours: formatNumber(FORGOTTEN_MS / 3_600_000),
  dealSeconds: formatTenths(DEAL_TOTAL_MS / 1000),
  streetSeconds: formatNumber(STREET_TOTAL_MS / 1000),
  coolerBB: formatNumber(COOLER_MIN_BB),
  autoOpenChoices: orList(
    AUTO_OPEN_CHOICES.filter((s) => s > 0).map(formatNumber),
    'или',
  ),
  autoOpenDefault: formatNumber(DEFAULT_AUTO_OPEN),
  flipSeconds: formatTenths(BOARD_FLIP_MS / 1000),
  mixVoteSeconds: formatNumber(MIX_VOTE_MS / 1000),
  programFirst: `«${PROGRAM_SETS[0].name}»`,
  programSets: PROGRAM_SETS.map((s) => `«${s.name}» — ${programRows(s.games, []).map(setGameText).join(', ')}`).join('; '),
  programLines: [
    programLineText({ games: PROGRAM_SETS[0].games, change: 'orbit', order: 'list' }),
    programLineText({ games: PROGRAM_SETS[0].games.slice(1), change: 'minutes', every: PROGRAM_MINUTES_DEFAULT, order: 'list' }),
  ]
    .map((line) => `«${line}»`)
    .join(' или '),
  programMin: formatNumber(PROGRAM_GAMES_MIN),
  programMax: formatNumber(PROGRAM_GAMES_MAX),
  // Кавычки внутри — „“: строка справки и так в «…»
  programGone: `«${(programGoneNote([{ game: 'own-gone' }], []) ?? '').replace(/«([^»]*)»/g, '„$1“')}»`,
  programHands: formatNumber(PROGRAM_HANDS_DEFAULT),
  programHandsMax: formatNumber(PROGRAM_HANDS_MAX),
  programMinutes: formatNumber(PROGRAM_MINUTES_DEFAULT),
  programMinutesMin: formatNumber(PROGRAM_MINUTES_MIN),
  programMinutesMax: formatNumber(PROGRAM_MINUTES_MAX),
  programSeats: `«${programSeatsNotes(programRows(PROGRAM_SETS[0].games, []))[0]}»`,
  runVoteSeconds: formatNumber(RUN_VOTE_MS / 1000),
  muckVoteSeconds: formatNumber(MUCK_VOTE_MS / 1000),
  quickBetsPot: orList(QUICK_BETS_DEFAULT.pot.map((p) => `«${potBetLabel(p)}»`), 'и'),
  quickBetsPre: orList(QUICK_BETS_DEFAULT.pre.map((m) => `«${preBetLabel(m)}»`), 'и'),
  quickBetsReraise: orList([...PRE_RERAISE.map((m) => `«${reraiseLabel(m)}»`), `«${potBetLabel(100)}»`], 'и'),
  quickBetsMax: formatNumber(QUICK_BETS_MAX),
  potPctMin: formatNumber(POT_PCT_MIN),
  potPctMax: formatNumber(POT_PCT_MAX),
  preMin: formatNumber(PRE_TENTHS_MIN / 10),
  preMax: formatNumber(PRE_TENTHS_MAX / 10),
  bbExample: formatBB(425, 10),
  tableSizeMin: formatNumber(TABLE_SIZE_MIN),
  tableSizeMax: formatNumber(TABLE_SIZE_MAX),
  potSnaps: orList(POT_SNAPS.map(formatNumber), 'и'),
  reraiseSnaps: orList(PRE_RERAISE.map((m) => `«${reraiseLabel(m)}»`), 'и'),
  betSteps: orList(
    BET_STEP_LABELS.map(([id, label]) => `«${label}»${id === BET_STEP_DEFAULT ? ' (сначала)' : ''}`),
    'или',
  ),
  betShareBB: `«${betShareText(SHARE_EXAMPLE, 1200, SHARE_EXAMPLE.bb)}»`,
  betShareChips: `«${betShareText(SHARE_EXAMPLE, 1200, null)}»`,
  trainerSidesMin: formatNumber(TRAINER_SIDES_MIN),
  trainerSidesMax: formatNumber(TRAINER_SIDES_MAX),
  trainerWeights: orList(
    TRAINER_WEIGHTS.map((w, i) => `«${weightLabel(w)}»${i === 0 ? ' (сначала)' : ''}`),
    'или',
  ),
  trainerSamples: formatNumber(SAMPLES),
  trainerExample: `«${RANGE_EXAMPLE}»`,
  chartsGame: CHARTS_GAME,
  chartsRounding: CHARTS_ROUNDING,
  chartGroups: orList(
    CHART_GROUPS.filter((g) => g !== 'none').map((g) => `«${CHART_GROUP_TITLES[g]}»`),
    'и',
  ),
  chartButtons: [
    ['BTN', 'CO raise 2.5bb'],
    ['BTN', 'BTN raise 2.5bb, BB raise 14bb'],
  ]
    .map(([actor, line]) => situationShort(actor as ChartPosition, line))
    .map((s) => `«${s?.pos} ${s?.note}»`)
    .join(', '),
  chartAllin: orList(
    [
      ['HJ', 'UTG raise 2bb, HJ raise 6bb, UTG allin'],
      ['SB', 'SB raise 3bb, BB raise 9bb, SB raise 24bb, BB allin'],
    ].map(([actor, line]) => `«${situationShort(actor as ChartPosition, line)?.note}»`),
    'или',
  ),
  chartTitle: `«BTN: ${situationLabel('BTN', 'BTN raise 2.5bb, BB raise 14bb')}»`,
  aiChartName: `«${AI_CHART_NAME}»`,
  aiShareSum: `от ${formatRate(1 - SUM_SLACK)} до ${formatRate(1 + SUM_SLACK)}`,
  ownBackFileMb: formatNumber(OWN_BACK_FILE_MAX_MB),
  ownNameMax: formatNumber(OWN_NAME_MAX),
  ownHoleMin: formatNumber(OWN_HOLE_MIN),
  ownHoleMax: formatNumber(OWN_HOLE_MAX),
  ownDecks: orList(
    OWN_DECK_LABELS.map(([, label]) => `«${label}»`),
    'или',
  ),
  ownShortDeck: `«${OWN_DECK_LABELS.find(([deck]) => deck === 36)?.[1] ?? ''}»`,
  ownRoundMax: formatNumber(OWN_ROUND_MAX),
  ownRoundsMax: formatNumber(OWN_ROUNDS_MAX),
  ownNoBoardHoleMin: formatNumber(holeChoices('noBoard')[0]),
  ownBetRounds: orList(
    betRoundsChoices().map((n) => `«${formatNumber(n)}»`),
    'или',
  ),
  ownNoBoardLineExample: `«${ownGameLine(NO_BOARD_PRESET.form)}»`,
  ownNoBoardPreset: `«${NO_BOARD_PRESET.form.name}»`,
  ownFifthStage: `«${STAGE_LABELS.fifth} — ${NO_CARDS_STAGE}»`,
  ownBoardMin: formatNumber(OWN_BOARD_MIN),
  ownBoardMax: formatNumber(OWN_BOARD_MAX),
  ownBoardStart: OWN_GAME_NEW.board.map(formatNumber).join(', '),
  ownSeatsMax: formatNumber(SEATS_MAX),
  roomSeats: formatNumber(DEFAULT_SETTINGS.maxSeats),
  ownGamesMax: formatNumber(OWN_GAMES_SAVED_MAX),
  ownTableGamesMax: formatNumber(OWN_GAMES_MAX),
  ownLeftOutExample: `«${leftOutExample}»`,
  ownDrawChoices: orList(
    drawChoices().map((n) => `«${n}»`),
    'или',
  ),
  ownDrawsHint: `«${OWN_DRAWS_HINT}»`,
  ownDrawHole: formatNumber(DRAW_HOLE),
  ownDrawSeats: formatNumber(DRAW_SEATS_MAX),
  ownDrawSeconds: formatNumber(DRAW_MS / 1000),
  ownDrawPresets: orList(
    DRAW_PRESETS.map((p) => `«${p.form.name}»`),
    'и',
  ),
  ownDrawLineExample: `«${ownGameLine(drawPreset('2-7').form)}»`,
  ownBadugiHole: formatNumber(BADUGI_HOLE),
  ownBadugiSeats: formatNumber(BADUGI_SEATS_MAX),
  ownBadugiHint: `«${lowballHint('badugi')}»`,
  ownBadugiExtra: RULE_BADUGI_EXTRA,
  ownBadugiCompare: RULE_BADUGI_COMPARE,
  ownBadugiHands: `${badugiHand(['7c', '4d', '2s', 'Ks'])}, а после удачного обмена — ${badugiHand(['7c', '4d', '2s', '8h'])}`,
  ownBadugiPreset: `«${drawPreset('badugi').form.name}»`,
  ownBadugiLineExample: `«${ownGameLine(drawPreset('badugi').form)}»`,
  ownDrawStage: `«Обмен 1 из ${OWN_DRAWS_MAX}»`,
  ownDrawButton: `«Сменить ${cardsText(2)}»`,
  ownDrawMark: '«сменил 2»',
  ownDrawRound: `«${drawRoundLabel(1, OWN_DRAWS_MAX)}»`,
  ownDrawMoves: `«${drawExample()}»`,
  ownStudChoices: orList(
    OWN_STUD_LABELS.map(([, label]) => `«${label}»`),
    'или',
  ),
  ownStudSevenHint: OWN_STUD_HINTS[7],
  ownStudFiveHint: OWN_STUD_HINTS[5],
  ownStudSeats: formatNumber(STUD_SEATS_MAX),
  ownStudBlinds: lowerFirst(RULE_STUD_BLINDS),
  ownStudPresets: orList(
    STUD_PRESETS.map((p) => `«${p.form.name}»`),
    'и',
  ),
  ownStudLineExample: `«${ownGameLine((STUD_PRESETS.find((p) => p.form.hiLo) ?? STUD_PRESETS[0]).form)}»`,
  ownStudStreet: `«${streetLabel('preflop', ownGameDef(ownGameOf(STUD_PRESETS[0].form, 'own-stud')))}»`,
  ownStartChoices: orList(
    OWN_START_LABELS.map(([, label]) => `«${label}»`),
    'или',
  ),
  ownBringInLineExample: `«${ownGameLine(withBringIn(STUD_PRESETS[0].form, true))}»`,
  ownBringInBlinds: `${BRING_IN_EXAMPLE.sb}/${BRING_IN_EXAMPLE.bb}`,
  ownBringInAnte: formatNumber(bringInStakes(BRING_IN_EXAMPLE).ante),
  ownBringInButtons: `«Bring-in ${bringInStakes(BRING_IN_EXAMPLE).bringIn}» и «Ставка ${bringInStakes(BRING_IN_EXAMPLE).bet}»`,
  ownBringInShort: `«Bring-in ${bringInStakes(BRING_IN_EXAMPLE).bringIn - 2} — олл-ин»`,
  ownBringInLine: `«${bringInLine(bringInStakes(BRING_IN_EXAMPLE))}»`,
  ownLineExample: `«${ownGameLine({...OWN_GAME_NEW, name: 'Омаха-5', hole: 5, fromHand: 2, limit: 'pot' })}»`,
  ownOpenLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Три с открытой', hole: 3, up: 1 })}»`,
  ownHiLoLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Омаха хай/лоу', hole: 4, fromHand: 2, limit: 'pot', hiLo: true })}»`,
  ownPreBoardLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Куршевель', hole: 5, fromHand: 2, limit: 'pot', hiLo: true, lowMax: 9, preBoard: 1, board: [2, 1, 1] })}»`,
  ownPreBoardChoices: orList(
    preBoardChoices().map((n) => `«${preBoardLabel(n)}»`),
    'или',
  ),
  ownLowChoices: orList(
    OWN_LOW_LABELS.map(([, label]) => `«${label}»`),
    'или',
  ),
  ownWinChoices: orList(
    winChoices('board').map(([, label]) => `«${label}»`),
    'или',
  ),
  ownLowball27Hint: `«${lowballHint('2-7')}»`,
  ownLowballA5Hint: `«${lowballHint('A-5')}»`,
  ownLowballLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Холдем 2-7', lowball: '2-7' })}»`,
  ownLowballPresets: orList(
    OWN_PRESETS.filter((p) => p.form.lowball && p.form.lowball !== 'badugi').map((p) => `«${p.form.name}»`),
    'и',
  ),
  ownBoardsChoices: orList(
    boardsChoices().map((n) => `«${formatNumber(n)}»`),
    'или',
  ),
  ownBoardsHint: `«${OWN_BOARDS_HINT}»`,
  ownBoardsLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Двойной холдем', boards: 2 })}»`,
  ownBoardsSeatsExample: `«${ownSeatsLine({ ...OWN_GAME_NEW, name: 'Омаха-5', hole: 5, fromHand: 2, limit: 'pot', boards: 3 })}»`,
  ownBoardsRule: `«${boardsRule(2)}»`,
  ownBoardsTags: `«${boardTag(0)}»…«${boardTag(OWN_BOARDS_MAX - 1)}»`,
  ownBoardsHandExample: `«${boardTag(0)}: пара A», «${boardTag(1)}: флеш»`,
  ownRevealLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Холдем с открытием', reveal: { after: 1, count: 1 }, flipAny: true })}»`,
  ownRevealHint: `«${revealHint({ after: 1, count: 1 })}»`,
  ownFlipAnyHint: `«${OWN_FLIP_ANY_HINT}»`,
  ownRevealSeconds: formatNumber(PICK_MS / 1000),
  ownPickLine: `«Откройте ${cardsText(1)}»`,
  ownFlipLine: `«${revealExample([{ street: 'preflop', playerId: 'a', cards: [0], at: 0 }])}»`,
  ownRevealLine: `«${revealExample(['a', 'b'].map((playerId) => ({ street: 'preflop', playerId, cards: [0] })))}»`,
  ownFlipConfirm: `«${flipConfirm('Ks')}»`,
  ownNoCardsButton: `«${formatNumber(roundCardChoices()[0])}»`,
  ownNoCardsLabel: `«${OWN_NO_CARDS_LABEL}»`,
  ownRoundsHint: `«${OWN_ROUNDS_HINT}»`,
  ownNoCardsExample: NO_CARDS_EXAMPLE.map(formatNumber).join(', '),
  ownNoCardsLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Холдем с паузой', board: NO_CARDS_EXAMPLE })}»`,
  ownNoCardsStage: `«${STAGE_LABELS.turn} — ${NO_CARDS_STAGE}»`,
  ownNoCardsStreet: `«${STAGE_LABELS.turn} — ${NO_CARDS_STREET}»`,
  ownDiscardChoices: orList(
    discardAfterChoices(OWN_GAME_NEW).map((n) => `«${discardAfterLabel(n)}»`),
    'или',
  ),
  ownDiscardHint: `«${discardHint(DISCARD_EXAMPLE)}»`,
  ownDiscardLineExample: `«${ownGameLine({ ...OWN_GAME_NEW, name: 'Crazy Pineapple', hole: 3, discard: DISCARD_EXAMPLE })}»`,
  ownDiscardPickLine: `«Сбросьте ${cardsText(DISCARD_EXAMPLE.count)}»`,
  ownDiscardLine: `«${discardExample()}»`,
  ownPresets: OWN_PRESETS.map((p) => `«${p.form.name}» — ${lowerFirst(p.about)}`).join('; '),
  ownPresetName: `«${OWN_PRESETS[0].form.name}»`,
  ownFixedExample: fixedExample(DEFAULT_SETTINGS.sb, DEFAULT_SETTINGS.bb),
  ownFixedStakes: `${DEFAULT_SETTINGS.bb}/${fixedBet(DEFAULT_SETTINGS.bb, HOLDEM_GAME.rounds.length - 1, HOLDEM_GAME.rounds.length)}`,
  ownServerDoc: OWN_SERVER_DOC,
  bombBbMin: formatNumber(BOMB_BB_MIN),
  bombBbMax: formatNumber(BOMB_BB_MAX),
  bombBoardsMin: formatNumber(1),
  bombBoardsMax: formatNumber(BOMB_BOARDS_MAX),
  bombOnlyButton: formatNumber(0),
  bombCardsExample: `«${bombSettingsError({ cards: 'phones', game: 'omaha', bombPot: { ...DEFAULT_BOMB_POT, boards: BOMB_BOARDS_MAX } }) ?? ''}»`,
  bombDefault: `${formatNumber(DEFAULT_BOMB_POT.bb)} ББ, ${DEFAULT_BOMB_POT.every === 0 ? 'только по кнопке ведущего' : everyText(DEFAULT_BOMB_POT.every)}, ${boardsText(DEFAULT_BOMB_POT.boards)}`,
  bombBadge: `«${bombBadge(DEFAULT_BOMB_POT.bb * DEFAULT_SETTINGS.bb, DEFAULT_SETTINGS.bb, DEFAULT_BOMB_POT.boards)}»`,
  bombRule: `«${bombPotRule({ ...DEFAULT_BOMB_POT, every: 10 })}»`,
  breakEvery: formatNumber(BREAK_FORM_DEFAULT.every),
  breakMinutes: formatNumber(BREAK_FORM_DEFAULT.minutes),
  breakMore: `«${BREAK_MORE_LABEL}»`,
  dealVoteSeconds: formatNumber(DEAL_VOTE_MS / 1000),
  syncQuiet: timeSpan(QUIET_MS),
  syncGap: timeSpan(MIN_GAP_MS),
  syncRetry: timeSpan(RETRY_MS),
  tokenWarnDays: formatNumber(WARN_DAYS),
  tombstoneDays: formatNumber(TOMBSTONE_DAYS),
  erasedDays: formatNumber(ERASED_DAYS),
  clockHours: `от ${HOURS_MIN} до ${HOURS_MAX}`,
  clockPlayers: `от ${PLAYERS_MIN} до ${PLAYERS_MAX}`,
  clockLevels: `от ${LEVEL_STEP} до ${LEVEL_MAX}`,
  clockStep: `от ${STEP_MIN_MINUTES} до ${STEP_MAX_MINUTES}`,
  clockBreakEvery: formatNumber(DEFAULT_CLOCK_BREAKS.every),
  clockBreakMinutes: formatNumber(DEFAULT_CLOCK_BREAKS.minutes),
  clockMinuteButtons: MINUTE_BUTTONS.map((b) => `«${b}»`).join(' и '),
  ...videoValues(),
}

// Раздел справки (Р-131, как `HelpSection` ТоргСина): заголовок; «что это» в одну-две строки; шаги по порядку (3–5);
// пример из выдуманного вечера «Пятница у Бори»; подробности — свёрнутыми строками, у каждой — абзацы.
// id — адрес раздела: #/help/<id>
export type HelpMore = { title: string; text: string[] }
// Все разделы — одного устройства (#370: прежний вид абзацами убран)
export type HelpSection = { id: string; title: string; about: string; steps: string[]; example: string; more: HelpMore[] }

// Весь текст раздела абзацами — для проверок: что это, шаги, пример, заголовки и абзацы подробностей
export function sectionParagraphs(s: HelpSection): string[] {
  return [s.about, ...s.steps, s.example, ...s.more.flatMap((m) => [m.title, ...m.text])]
}

// Группа разделов (#245): на экране справки — чип вверху, под ним — её разделы строками
export type HelpGroup = { title: string; sections: HelpSection[] }

// Открытый раздел по адресу #/help/<id>: без id и с неизвестным — первый раздел первой группы
export function helpSectionById(groups: HelpGroup[], id: string | null): { group: HelpGroup; section: HelpSection } {
  for (const group of groups) {
    const section = group.sections.find((s) => s.id === id)
    if (section) return { group, section }
  }
  return { group: groups[0], section: groups[0].sections[0] }
}

export const helpHref = (id: string) => `#/help/${id}`

// Состав и порядок групп — по экранам приложения: учёт вечера, «Играть» и столы, игры стола, тренажёр, приложение
const GROUPS: readonly (readonly [string, readonly string[]])[] = [
  ['Учёт вечера', ['Игры', 'Из Телеграма', 'Игра', 'Казино', 'Игроки', 'Карточка игрока', 'Как считаются переводы']],
  ['Покер: начать игру', ['Играть', 'Комната покера', 'Ведущий', 'Кэш и турнир', 'Стол на этом телефоне', 'Против ботов', 'Видеопокер', 'Часы турнира']],
  [
    'Покер: за столом',
    [
      'Стол покера',
      'Время на ход, раздача сама, звук и анимация',
      'Вид стола',
      'HUD',
      'Заметки об игроках',
      'История раздач и выгрузка',
      'Конец игры и связь',
    ],
  ],
  ['Покер: игры', ['Холдем, омаха, шорт-дек', 'Свои игры', 'Микс', 'Программа вечера', 'Прогнать несколько раз']],
  ['Тренажёр', ['Калькулятор', 'Чарты']],
  ['Приложение', ['Настройки', 'Синхронизация', 'Компьютер и широкое окно', 'Данные', 'Если что-то не так']],
]

// Разделы справки — группами (#245)
export function helpGroups(v: HelpValues): HelpGroup[] {
  const byTitle = new Map(allHelpSections(v).map((s) => [s.title, s]))
  return GROUPS.map(([title, titles]) => ({
    title,
    sections: titles.flatMap((t) => byTitle.get(t) ?? []),
  }))
}

// Все разделы подряд, в порядке групп — для проверок текста
export function helpSections(v: HelpValues): HelpSection[] {
  return helpGroups(v).flatMap((g) => g.sections)
}

// Все разделы, как написаны; в какой группе какой — GROUPS (тест: каждый ровно в одной)
export function allHelpSections(v: HelpValues): HelpSection[] {
  return [
    {
      id: 'games',
      title: 'Игры',
      about: 'Главный экран — все игры, новые сверху, по годам. Отсюда записывают вечер и открывают покер, казино и тренажёр.',
      steps: [
        'Нажмите «Записать игру» → «Вручную». Вечер из чата — «Из Телеграма» (раздел «Из Телеграма»); «Отмена» возвращает назад.',
        'Проверьте название (сегодняшняя дата, можно поменять), режим и «Курс, ₽ за фишку».',
        'Отметьте участников: постоянные отмечены сразу, лишних снимите; гостей добавьте полем «Гость — имя» и «Добавить».',
        '«Создать» — и на вопрос «Записать всем закуп по … фишек?» ответьте «Да»: закуп по умолчанию запишется всем, гостям тоже.',
      ],
      example: `Боря собирает пятницу: «Записать игру» → «Вручную», название — «Пятница у Бори», режим «Покер», курс ${v.rate}. Аня, Боря, Вера и Гена — постоянные, отмечены сразу; Диму Боря добавляет гостем. «Создать» → «Да» — всем пятерым записан закуп по ${v.buyin} фишек. После вечера под названием в списке — ${v.fridaySummary}.`,
      more: [
        { title: 'Список игр', text: [
        'Главный экран — все игры, новые сверху, по годам. Нажатие на год сворачивает или раскрывает его; выбор запоминается на этом устройстве.',
        'Под названием игры — дата (если название не дата), сколько игроков, сколько фишек закуплено и сходится ли игра: «сходится», «не сходится», «записей нет», а у закрытой — «закрыта». У игры с казино — пометка «казино», у вечера только казино — «только казино» и сколько раундов.',
        ] },
        { title: 'Кнопки и шапка', text: [
        'Под шапкой — две кнопки. «Играть» — покер (комната со ставками с телефонов, стол на этом телефоне или игра против ботов), казино и тренажёр. «Записать игру» — учёт вечера: «Вручную» или «Из Телеграма»; «Отмена» возвращает назад. Пока идёт стол на этом телефоне или с ботами, под «Играть» — строка «Идёт стол — продолжить в «Играть»».',
        'В шапке — «Игроки», «Настройки» и эта справка.',
        ] },
        { title: 'Новая игра вручную', text: [
        '«Записать игру» → «Вручную» — название (сегодняшняя дата, можно поменять), режим, «Курс, ₽ за фишку» и участники: постоянные игроки отмечены сразу, лишних можно снять. Кнопка над списком «Выбрать всех» отмечает всех, а когда отмечены все, она называется «Снять все» и снимает все галочки. Гостей добавляют тут же: под постоянными — поле «Гость — имя» и «Добавить», добавленные — списком, ✕ убирает. Гость с именем постоянного игрока станет им; имя, которое уже есть, не добавится — «Такой участник уже есть». Постоянных нет — игру можно начать с одними гостями. Если участники выбраны, приложение спросит, записать ли всем закуп по умолчанию — гостям тоже.',
        'Режим: «Покер» (сразу выбран), «Покер и казино» или «Только казино». У «Только казино» нет курса и вопроса о закупе — игра открывается сразу, курс берётся из настроек.',
        '«Записать игру» → «Из Телеграма» — игра из скопированных сообщений чата (раздел «Из Телеграма»).',
        ] },
      ],
    },
    {
      id: 'game',
      title: 'Игра',
      about: 'Экран одного вечера: у каждого участника — закуп, докуп и выход в одно касание, внизу — итог и переводы.',
      steps: [
        'У участника нажмите «Закуп», «Докуп» или «Выход», затем быструю сумму — запись готова, время ставится само.',
        'Своё число — «Другое…»; у «Выхода» поле для числа открыто сразу. После «Закуп» и «Докуп» в «Другое…» уже стоит последний закуп этой игры — поправьте или оставьте.',
        'Ошибочную запись уберите ✕ рядом с ней — после вопроса «Удалить запись …?».',
        'В конце проверьте «Итог» и «Переводы»: «Поделиться итогом» — отправить в чат, «Закрыть игру» — запретить правку.',
      ],
      example: `Пятница у Бори: закуп всем записан при создании. Аня проиграла — «Докуп»: в «Другое…» уже ${v.buyin}, Боря оставляет и записывает. В конце у Ани — «Выход», ${v.fridayAnnaOut}. Рядом с её именем — ${v.fridayAnna}; выход записан у всех — в «Итоге» ${v.fridayBalance}.`,
      more: [
        { title: 'Записи, гости и курс', text: [
        'Рядом с именем — итог в фишках и рублях, ниже — записи со временем. Ошибочную запись убирает ✕ рядом с ней — после вопроса «Удалить запись …?».',
        'Гостя добавляют полем «Имя участника» внизу списка. «Изменить» рядом с курсом меняет курс этой игры.',
        ] },
        { title: 'Покер и казино в одной игре', text: [
        'В игре «Покер» казино нет — кнопка «Добавить казино» под списком участников делает игру «покер и казино». В игре «Покер и казино» блок «Казино» стоит сверху, под курсом, а участники с покером — ниже. В игре «Только казино» сверху — блок «Казино», ниже — участники с итогом казино, без «Закуп», «Докуп», «Выход» и без строки о фишках; «Добавить покер» внизу делает игру «покер и казино» с курсом из настроек — его можно сменить. Обратно режим не меняется; в закрытой игре этих кнопок нет. Блок «Казино» в игре и казино-стол — в разделе «Казино».',
        ] },
        { title: 'Часы вечера', text: [
        `Под датой — часы вечера: «Идёт … ч … мин» — от самой ранней записи (закупа, докупа, выхода или раунда казино) до этой минуты, прибавляются сами. У закрытой игры — «Играли … ч … мин»: от самой ранней записи до самой поздней; «Открыть снова» пускает часы снова. Игру забыли закрыть и с последней записи прошло больше ${v.forgottenHours} ч — тоже «Играли». Записей нет или в закрытой игре все они в одну минуту — строки нет.`,
        ] },
        { title: 'Итог, переводы и закрытие', text: [
        'Внизу — «Итог» и «Переводы»; у закрытой игры они первыми, сразу под курсом: открыли прошлую игру — сразу видно, кто кому сколько. В игре с казино в «Итоге» ещё строка «Казино сходится: все раунды в ноль …» или «Казино не сходится — проверьте раунды». У игры, записанной из турнира, в «Итоге» рядом с именем — какое место занял, и строки идут по местам (с казино — по деньгам, место у имени остаётся). Руками место не ставится: у добавленного потом участника и у турниров, записанных раньше, его нет. «Поделиться итогом» отправляет итог в мессенджер или копирует его; под заголовком в нём — «Играли …», то же время, что на экране. «Закрыть игру» запрещает правку — «Открыть снова» возвращает её. «Удалить игру» спрашивает второй раз и удаляет насовсем.',
        ] },
      ],
    },
    {
      id: 'casino',
      title: 'Казино',
      about: 'Раунды казино в рублях: вписать строкой или раздать картами на этом телефоне — итог раунда пишется в игру.',
      steps: [
        'В игре «Покер и казино» или «Только казино» блок «Казино» — сверху; в игре «Покер» — «Добавить казино» под участниками. Без игры — «Играть» → «В казино».',
        '«Добавить раунд» — строки «имена через запятую и число в рублях»; раунд добавляется, только если сумма в ноль.',
        'Или «Раздать раунд»: участники, ставка, «Холдем» или «Омаха» и число столов — «Раздать».',
        'Столы открываются по одному — «Открыть стол N» или сами через промежуток; часть банка стола берёт лучшая рука на нём.',
        'Открыты все — «Итог раунда»: «Раунд» — этот раунд, «Весь вечер» — все раунды казино игры; «Записать раунд», затем «Ещё раунд» или «В игру».',
      ],
      example: `Пятница у Бори, перерыв в покере: «Раздать раунд» — пятеро, ставка ${v.casinoStake}, «Холдем», ${v.casinoTables} столов: ${v.casinoBankExample}. Аня берёт два стола, Вера и Дима — по одному, на последнем — «Ничья, поровну» Веры и Гены. «Итог раунда»: ${v.casinoRoundExample}. «Записать раунд» — и раунд в казино игры.`,
      more: [
        { title: 'Раунд строкой', text: [
        'Блок «Казино» в игре «Покер и казино» и «Только казино»: сверху — «Раздать раунд» и «Добавить раунд», под ними — раунды. «Добавить раунд» — строки «имена через запятую и число в рублях»; каждый названный получает это число, без знака — плюс. Пока пишете, под полем — кто сколько получит (новое имя — с пометкой «новый, только казино»), «Не разобрано: …» и «Раунд не сходится на … ₽». Раунд добавляется, только если сумма в ноль. Имя, которого нет в игре, после вопроса становится участником только казино. Одно имя у двоих — под полем видно, как их назвать: имя и номер в скобках, по порядку карточек участников; просто имя раунд не примет — неясно, чьи это деньги. Номера — только для этого поля, имена в игре прежние. Раунд убирает ✕ у него — затем «Точно удалить раунд?» или «Отмена».',
        ] },
        { title: 'Настройки казино-стола', text: [
        `«Раздать раунд» открывает казино-стол этой игры — тот же, что «Играть» → «В казино»: карты раздаёт программа, на одном телефоне и в открытую. Сверху — свёрнутая строка настроек, например «Холдем · ${v.casinoTables} столов · ${v.casinoStake} · участников …»; касание раскрывает их: участники из игры («Выбрать всех» — как в новой игре; за столом — до ${v.casinoSeats}) и под ними «Гость — имя» с «Добавить» — гость сразу становится участником игры и отмечается в раунд, а если отмечено уже ${v.casinoSeats} — только участником игры (во время незаписанного раунда поля нет; «Ещё раунд» раздаёт прежним участникам, гостя берёт «Раздать»), ставка с каждого в рублях (сначала — ${v.casinoStake}, потом — ставка прошлого записанного раунда на этом устройстве), «Холдем» (по две карты, рука — любые пять из своих и стола) или «Омаха» (по четыре, рука — ровно две свои и три со стола), число столов (сначала — ${v.casinoTables}), «Открывать столы сами» — «Нет» или ${v.autoOpenChoices} с (сначала — ${v.autoOpenDefault} с; выбран промежуток — в свёрнутой строке «сами через … с»), «Шансы» — «Да» (сначала) или «Нет»; оба выбора запоминаются на этом устройстве. Сукно, рубашка и колода казино-стола — свой «Вид стола» в «Настройках» («Как у стола» — зелёное сукно и классическая рубашка или вид, выбранный здесь раньше). Все карты — из одной колоды: больше столов, чем хватает карт, не поставить — подпись скажет почему и сколько можно; участников меньше двух или больше ${v.casinoSeats} — «Раздать» неактивна, над ней написано почему; всё в порядке — над ней «Банк: … · на стол — …». «Раздать» сворачивает настройки.`,
        ] },
        { title: 'Места и карты', text: [
        `До раздачи на сукне — места участников и рубашки. На сукне участники сидят над столами, по кругу: на телефоне все, кто помещается в ширину экрана (холдем — до шести), — одним рядом сверху, а если не помещаются — рядами над и под столами; у каждого имя и его карты лицом. На телефоне имя у места видно целиком: место шире карт, если в ряду есть свободная ширина (места ряда делят её поровну), а если ряд полный — имя пишется мельче; многоточие — только когда и мелким шрифтом не помещается, тогда полное имя — в подсказке. После «Раздать» и «Ещё раунд» карты прилетают к местам из центра по одной, по кругу с верхнего левого, не дольше ${v.dealSeconds} с (выключается в «Настройках», «За столом» — «Анимация карт»); столы лежат в центре рубашкой, на телефоне — по два в ряд, у каждого — его часть банка.`,
        ] },
        { title: 'Как открываются столы', text: [
        `Столы открываются по одному. Выбран промежуток — сами: первый — через него после раздачи (и её анимации), каждый следующий — через него после того, как открылся прошлый; внизу — «Стол N через … с», «Открыть сейчас» (сразу; если стол ещё переворачивается — сразу целиком, отсчёт до следующего — заново) и «Пауза» («Продолжить» — отсчёт заново). Свернули приложение или ушли на другую вкладку — отсчёт стоит, вернулись — идёт с того же места, пропущенные столы разом не открываются; пока спрашивается «Бросить раунд?» или открыто окно «Закончить» — тоже стоит. После последнего стола отсчёт кончается, раунд сам не пишется. «Нет» — внизу «Открыть стол N». С «Анимацией карт» карты открывающегося стола переворачиваются по одной слева направо, весь стол — не дольше ${v.flipSeconds} с; без неё — открывается сразу.`,
        ] },
        { title: 'Победитель стола и особые руки', text: [
        `Открылся стол — на нём подсвечены карты лучших рук победителей, а под картами — строка победителя: имя, рука и пять карт его лучшей руки мелкими картами (сначала карты комбинации, затем старшие из остальных); длинное имя сокращается многоточием, а на узком телефоне сокращается название руки: имя до восьми букв видно целиком. На ноутбуке и мониторе (широкое окно) столы лежат рядами по два-три, неполный последний ряд — по центру; строка победителя — тоже под картами своего стола, но имя и рука не сокращаются, а переносятся на вторую строку, и карты руки крупнее. При ничьей — «Ничья, поровну» и такая строка у каждого победителя. Строки стоят у всех открытых столов, пока не нажали «Ещё раунд»; у мест победителей последнего открытого стола ещё и рамка с подписью руки. Пока стол переворачивается по карте, строки нет — она появляется с последней картой.`,
        `Особые руки отмечаются надписью, как за столом покера; карты здесь открыты всем, поэтому надпись видят все. В холдеме сразу после раздачи у места с тузами, королями или туз-королём на полторы секунды вспыхивает «Карманные тузы», «Карманные короли», «Туз-король одной масти» или «Туз-король» — у каждого, кому пришло. Открылся стол, где лучшая рука — стрит-флеш или роял-флеш, — на этом столе крупно, секунды три, название руки и кто её собрал; в омахе — по её правилам, ровно две свои карты и три со стола. «Кулер!» в казино нет: он о банке между двумя игроками. Выключена «Анимация карт» или в телефоне включено «Уменьшить движение» — надписей нет; у раунда, к которому вернулись (карты уже лежат), у мест их тоже нет.`,
        ] },
        { title: 'Шансы', text: [
        `С «Шансы: Да» под каждым ещё не открытым столом — шансы участников на нём, например «Эрик … % · Артём … % · Оля … % · ещё …»: по убыванию, нулевых нет, не больше трёх имён, на узком телефоне — сколько входит, часто одно; длинные имена сокращаются многоточием. Коснитесь строки шансов (знак «▾») — под картами этого стола откроется список столбиком: все участники с шансом, полные имена и проценты, по убыванию; ещё касание — свернуть. Раскрыть можно любые столы; список обновляется с каждой открытой картой, открылся стол целиком — вместо списка снова подпись победителя, «Ещё раунд» — всё свёрнуто. Шанс —какую долю части банка стола участник взял бы, если бы стол открылся сейчас: выигрыш — вся часть, ничья — поровну. Все карты у мест видны, колода одна, поэтому открытые карты любого стола в досдачу не идут; закрытые — неизвестны. После каждой карты, ставшей лицом, шансы пересчитываются — и этого стола, и ещё закрытых. Открылся стол целиком — вместо шансов прежняя подпись, кто берёт. У каждого места вместо подписи руки — ожидаемый итог раунда в рублях, например «≈ +… ₽» или «≈ −… ₽»: сумма по столам — шанс, умноженный на часть стола, — минус ставка; когда открыты все столы, «≈» пропадает и итог совпадает с «Итогом раунда» до копейки. Где досдач много, программа считает по выборке — точность около процента, при повторе той же раздачи ответ тот же. Шансы только показываются: в игру пишется, как раньше, только итог открытых столов. «Шансы: Нет» — стол без строк шансов и итогов у мест.`,
        ] },
        { title: 'Стол на телефоне', text: [
        `На телефоне карты мельче, чтобы стол помещался в экран: в холдеме при двух–шести участниках и до шести столов всё видно без прокрутки. Участников или столов больше (и в омахе, когда участники не помещаются одним рядом) — стол становится выше и листается; кнопки остаются внизу.`,
        ] },
        { title: 'Банк, итог и запись', text: [
        `Банк — ставка, умноженная на число участников, делится поровну на столы; часть стола берёт лучшая рука на нём, ничья — поровну; лишние копейки — по одной первым столам и первым по списку. Когда открыты все столы — «Итог раунда»: «Раунд в ноль: роздано … из …», кто сколько выиграл и итог за вычетом ставки; касание заголовка сворачивает его. Под заголовком — «Раунд» (сначала) и «Весь вечер»: «Весь вечер» — раунды казино этой игры, как они записаны в неё (и вписанные строкой на экране игры), — «Раундов: …», «Казино сходится: все раунды в ноль» или «Казино не сходится — проверьте раунды» и у каждого, кто играл в раундах, итог казино за вечер, тот же, что на экране игры. До «Записать раунд» этого раунда в сумме нет — строка «Этот раунд ещё не записан», после — он в сумме; раундов ещё нет — «Раундов в этой игре ещё нет». Выбор держится и после «Ещё раунд», пока вы на столе. «Записать раунд» добавляет раунд в казино игры так же, как введённый строкой, и стол остаётся: «Ещё раунд» раздаёт заново с теми же участниками, ставкой, вариантом и столами, «В игру» — экран игры. Все при своих — раунд не пишется, сразу «Ещё раунд» и «В игру».`,
        ] },
        { title: 'Раунд не потеряется', text: [
        `Незаписанный раунд хранится на этом телефоне, у каждой игры свой: ушли системной «Назад», переключились в мессенджер и приложение перезапустилось, обновили страницу — вернитесь на казино-стол этой игры, и там тот же раунд: те же карты, ставка, участники и открытые столы, без новой раздачи и без анимации; столы, которые открываются сами, стоят на паузе — «Продолжить» или «Открыть сейчас». «← Игра» и «Бросить раунд» спросят «Бросить раунд?» — да, и раунд стирается; стирается он и после «Записать раунд», а также когда игру закрыли или удалили. В приватном режиме браузера раунд не хранится — уход со стола до записи его теряет. В закрытой игре кнопки нет; сеть не нужна.`,
        ] },
        { title: '«Закончить» на казино-столе', text: [
        'В игре «Только казино» в шапке казино-стола — «Закончить»: выбор, не уходя на экран игры. «Записать» закрывает игру и открывает её итог. «Не сохранять» — для пробы: игра удаляется, в «Играх» её нет, открывается «Играть». Если в игре есть записанные раунды, сначала второй шаг — сколько раундов и участников сотрётся; «Стереть» — удалить, «Назад» — вернуться к выбору. Вернуть стёртое нельзя, и того, кто кому должен, не останется: играли на деньги — сначала запишите. Раунд на столе ещё не записан — он пропадёт в обоих случаях, окно об этом скажет. «Отмена» — стол как был, отсчёт идёт с того же места. «Как в прошлый раз» работает и после «Не сохранять»: новая игра из тех же людей, с теми же столами и ставкой. В игре с покером этой кнопки нет: вместе с казино удалился бы и покер вечера.',
        ] },
        { title: '«Играть» → «В казино»', text: [
        `«Играть» → «В казино» (в карточке «Казино») — раунды казино с картами на этом телефоне, в открытую и без сети; итог каждого раунда пишется в игру учёта. Сначала — куда писать: открытые игры строкой (название и дата) или «Новая игра — только казино». Новая — галочки постоянных (сразу все, «Выбрать всех» / «Снять все») и гости полем «Гость — имя», как в новой игре, «Начать» создаёт игру «только казино» с сегодняшней датой. Дальше — тот же казино-стол, что «Раздать раунд» в блоке «Казино» игры: участники вокруг стола с картами лицом, до ${v.casinoSeats} человек, столы в центре (на телефоне — по два в ряд), раунды подряд — «Записать раунд», затем «Ещё раунд». Выбрана игра «покер» — с первым записанным раундом она становится «покер и казино».`,
        `Каждая раздача на казино-столе запоминается на этом телефоне как «прошлый раз»: игра, вариант, столы, ставка и участники. Тогда в карточке «Казино» над кнопками — строка, например «Холдем · ${v.casinoTables} столов · ${v.casinoStake} · участников …», а рядом с «В казино» — «Как в прошлый раз»: игра ещё открыта — сразу её казино-стол; закрыта или удалена — новая игра «только казино» с сегодняшней датой из тех же людей (постоянные — по нынешнему имени, остальные — гостями) и её стол. На столе уже отмечены те же участники (кого в игре нет — пропущен), вариант, столы и ставка — сразу «Раздать»; так же, если войти в ту же игру через «В казино». Незаписанный раунд этой игры главнее: на столе — он. На другом телефоне, где не раздавали, кнопки нет; в копию и на другие устройства «прошлый раз» не уходит.`,
        ] },
      ],
    },
    {
      id: 'players',
      title: 'Игроки',
      about: 'Статистика постоянных игроков по закрытым играм — за год или за всё время. Касание игрока открывает его карточку.',
      steps: [
        'В шапке «Игр» нажмите «Игроки».',
        'Над списком выберите период: год (новые слева) или «Всё время».',
        'У каждого — итог в рублях за период: покер, казино и итого, сколько игр и сколько в плюсе, лучший и худший вечер, докупы.',
        'Нажмите игрока — его карточка; «Поделиться статистикой» отправляет текстом статистику выбранного периода.',
      ],
      example: `Пятница у Бори закрыта. На экране «Игроки» у Ани за этот год на одну игру больше, в плюсе — тоже, итог вечера (${v.fridayAnna}) — в её итоге, докупов — на один больше. Дима — гость: его в списке нет.`,
      more: [
        { title: 'Что считается', text: [
        'Статистика постоянных игроков по всем закрытым играм; открытые не считаются, гости и демо-игры — тоже (пока демо-игры есть, под списком — «Демо-игры в статистику не входят»). Постоянный без закрытых игр — «игр нет».',
        'Кто-то играл, а в списке его нет или игр у него меньше, чем было, — «Настройки» → «Игроки» → «Найти в играх»: приложение найдёт, кто был в прошлых играх, отметьте своих и нажмите «Добавить отмеченных». Их итоги появятся здесь сразу.',
        ] },
        { title: 'Период', text: [
        'Над списком — выбор периода: годы, в которых есть закрытые игры (новые слева), и «Всё время». Сначала выбран текущий год, если в нём есть закрытые игры, иначе — «Всё время»; год один — выбора нет. Год игры — по её дате. Выбор помнится, пока приложение открыто.',
        'У каждого — итог в рублях за выбранный период: покер, казино и итого, сколько игр и сколько в плюсе, лучший и худший вечер, докупов всего и в среднем за игру. Строка над списком называет период: «за» и год или «за всё время».',
        'Карточка игрока — всегда за всё время, какой бы период ни был выбран.',
        ] },
      ],
    },
    {
      id: 'player',
      title: 'Карточка игрока',
      about: 'Один постоянный игрок за всё время: итог, последние игры против предыдущих, лучший и худший промежуток, покер за столом и заметка.',
      steps: [
        '«Игроки» → касание игрока.',
        'Сверху — то же, что в списке; ниже — последние игры рядом с предыдущими: ▲ лучше, ▼ хуже.',
        'Ещё ниже — лучший и худший промежуток и «Покер за всё время».',
        'Внизу — «Заметка»: «Поправить заметку» или «Написать заметку».',
      ],
      example: `«Окно сравнения» — ${v.window} игр. Аня закрыла пятницу у Бори: у неё последние ${v.window} игр рядом с ${v.window} предыдущими; сравнение появляется с ${v.windowNext}-й закрытой игры, лучший и худший промежуток — с ${v.windowTwice}-й, до тех пор карточка пишет, сколько игр нужно. ▲ у итога — последние лучше предыдущих.`,
      more: [
        { title: 'Последние против предыдущих', text: [
        'Сверху — то же, что в списке игроков. Ниже — последние игры рядом с предыдущими: итог, в плюсе, средний итог за игру и докупов в среднем. Сколько игр в каждом столбце, задаёт «Окно сравнения» в настройках.',
        'У последних игр — разница: ▲ лучше, ▼ хуже, «без изменений»; для докупов лучше, когда их меньше. Сравнение появляется, когда закрытых игр больше, чем окно; до тех пор — «Для сравнения нужно больше … игр». Предыдущих игр меньше окна — сравнение по средним: итог и «в плюсе» приведены к числу игр окна.',
        ] },
        { title: 'Лучший и худший промежуток', text: [
        'Ещё ниже — лучший и худший промежуток: столько игр подряд, сколько в окне, с самым большим и самым маленьким итого, и их даты. Промежутки появляются, когда закрытых игр не меньше двух окон; до тех пор карточка пишет, сколько игр нужно. При равных итогах показан более поздний промежуток.',
        ] },
        { title: '«Покер за всё время»', text: [
        `«Покер за всё время» (раздел «HUD») — статистика игрока за покерным столом по всем вечерам, сохранённым на этом телефоне: VPIP, PFR, AF, ATS, CB, три-бет, фолд на три-бет, WTSD, W$SD, bb на сто раздач и сколько раздач, — те же числа и так же, как у HUD за столом. Турнир на живых картах в bb на сто раздач не идёт: большой блайнд каждой раздачи там не записан. Игрок узнаётся по имени постоянного; гость с тем же именем не засчитывается. Удалили вечер в «Прошлых вечерах» — его раздачи уходят из счёта. Меньше ${v.hudFewHands} раздач — блок приглушён: цифрам рано верить. Не играл в покер — блока нет.`,
        `Ниже в том же блоке — только по раздачам с картами на телефонах (у живых карт записи раздачи нет). «Лучшие раздачи» и «Худшие раздачи» — до трёх раздач с самым большим плюсом и минусом в больших блайндах: итог, дата и стол вечера, номер раздачи; касание открывает раздачу в истории её вечера, «← Все раздачи» — весь вечер, кнопка с именем игрока — назад в карточку.`,
        ] },
        { title: '«Заметка»', text: [
        '«Заметка» внизу карточки — та же заметка, что у места за столом покера (раздел «Заметки об игроках»): видна и правится здесь же — «Поправить заметку» или «Написать заметку». Заметка привязана к имени игрока: переименовали постоянного — прежняя заметка остаётся у старого имени.',
        ] },
      ],
    },
    {
      id: 'telegram',
      title: 'Из Телеграма',
      about: 'Вечер из сообщений чата — #rebuy, #cashout, раундов казино и #debt — без набора руками.',
      steps: [
        'В чате выделите сообщения #rebuy, #cashout, раунды казино и #debt и нажмите «Копировать».',
        '«Записать игру» → «Из Телеграма»: вставьте текст в поле и нажмите «Разобрать».',
        'Откроется «Сверка»: проверьте название, курс и игроков; незнакомые имена свяжите с постоянными или участниками.',
        '«Создать игру» — она станет доступна, когда исправлено всё, о чём она предупреждает.',
      ],
      example: `В чате пятницы у Бори Аня и Боря написали #rebuy, а в конце каждый — #cashout со своими фишками (Аня — ${v.fridayAnnaOut}). Боря копирует сообщения и «Разобрать» — «Сверка»: под заголовком — «докуп — ${v.buyin} фишек», пятеро с закупом ${v.buyin}, у Ани и Бори «Докупов» — по одному; Дима помечен «Гость — не из постоянных игроков». «Проверка» — фишки сходятся; «Создать игру».`,
      more: [
        { title: '«Сверка»', text: [
        'Откроется «Сверка»: под заголовком — дата и размер докупа из чата («докуп — … фишек»), ниже — название, курс и игроки — закуп, выход и «Докупов». Имя можно поправить; «Это тот же, что…» связывает игрока с постоянным или объединяет с другим игроком этой игры; ✕ убирает игрока; «Добавить игрока» — кого нет в тексте. Под игроком, который не из постоянных, — «Гость — не из постоянных игроков», под участником без закупа и выхода — «Только казино — без закупа и выхода».',
        ] },
        { title: 'Раунды казино', text: [
        'Раунды казино: в «Казино: кто есть кто» имя из чата, которое подходит одному участнику, связано само. Остальные помечены — «Подходит к …: … — выберите» или «Нет такого игрока — выберите или добавьте нового»: выберите участника или «Новый участник, только казино». Раунд, который не сходится, поправьте («Править») или уберите ✕.',
        ] },
        { title: '«Проверка» и «Создать игру»', text: [
        'Внизу — «Проверка» и строки, которые не удалось разобрать. «Проверка» пишет, сходятся ли фишки, — это только подсказка, игру можно создать и с расхождением, а поправить потом в игре. «Создать игру» станет доступна, когда исправлено остальное, о чём она предупреждает: одинаковые или неразобранные имена, игрок без имени, раунды с ошибкой, а курс — число больше нуля. «Назад к тексту» возвращает к вставленному тексту.',
        ] },
      ],
    },
    {
      id: 'play',
      title: 'Играть',
      about: 'Экран «Играть» с главной — всё, что играется на телефонах: покер в комнате, на этом телефоне и против ботов, казино, видеопокер, тренажёр и часы для турнира настоящими фишками.',
      steps: [
        'На главной нажмите «Играть».',
        'Стол не закончен — «Продолжить» в полосе «Последняя игра» сразу вернёт за него.',
        'Новый — выберите карточку режима: «Комната по ссылке», «Стол на этом телефоне», «Против ботов», «Казино», «Видеопокер», «Тренажёр» или «Часы турнира».',
        'Ниже — «Мои столы» (комнаты, где у вас есть место), «Войти по ссылке» и «Прошлые вечера».',
      ],
      example: 'Пятница у Бори: каждый хочет карты на своём телефоне — Боря на «Играть» жмёт «Быстрая комната» в карточке «Комната по ссылке» (раздел «Комната покера»). Аня посреди вечера закрыла приложение — на «Играть» у неё полоса «Последняя игра»: «Комната» с её кодом, сколько раздач сыграно и «сегодня»; «Продолжить» — и она снова за столом.',
      more: [
        { title: 'Полоса «Последняя игра»', text: [
        'Экран «Играть» с главной — всё, что играется на телефонах. Под заголовком — полоса «Последняя игра»: стол, который вы открывали последним и ещё не закончили, — против ботов, на этом телефоне или комната, где у вас есть место. В ней — что за стол («Против ботов» или «Стол на телефоне» с игрой и блайндами, «Комната» с её кодом), сколько мест, сколько раздач сыграно и когда («сегодня», «вчера», «N дней назад»), и «Продолжить» — сразу за этот стол. Закончили или удалили стол, вышли из комнаты — полосы нет. Полоса появляется после первого открытия стола.',
        ] },
        { title: 'Режимы карточками', text: [
        'Ниже — режимы карточками: «Комната по ссылке» — у каждого карты на своём телефоне: «Быстрая комната» (комната покера одним касанием, под заголовком мелко — с чем она создаётся) и «Настроить…» (форма «Новая комната»); «Стол на этом телефоне» — один телефон ведёт игру для всей компании, «Открыть стол»; «Против ботов» — без сети, «Сесть за стол»; «Казино» — раунды на одном телефоне, итог — в игру учёта, «В казино»; «Видеопокер» — один против таблицы выплат, «Играть»; «Тренажёр» — сколько банка берёт рука или диапазон, «Открыть тренажёр»; «Часы турнира» — живые карты и фишки, телефон ведёт время, «Поставить часы». У каждого — свой раздел справки. Идёт стол на этом телефоне или с ботами — в его карточке «Продолжить» и «Удалить стол» или «Закончить»: так можно вернуться и ко второму незаконченному столу, а комнаты — в «Мои столы». Идущие часы турнира — тоже в своей карточке, в полосе «Последняя игра» их нет; счёт видеопокера — в его карточке. На телефоне карточки — друг под другом, на планшете — по две, на широком окне — по три в ряд. Ниже — «Мои столы» (комнаты, где у вас есть место), «Войти по ссылке» — ссылка или код комнаты — и «Прошлые вечера» (раздел «История раздач и выгрузка»).',
        ] },
        { title: 'Покер и сеть', text: [
        'Покер — на экране «Играть» с главной. Ставки, банки и очередь хода — на телефонах, а итог вечера ложится игрой в историю ведущего. Карты — настоящие на столе или на телефонах: это выбирается при создании комнаты. Комнате нужна сеть; учёт вечера, остальные экраны и «Стол на этом телефоне» работают и без неё.',
        ] },
      ],
    },
    {
      id: 'local',
      title: 'Стол на этом телефоне',
      about: 'Один телефон ведёт стол для всех, кто сидит рядом: без комнаты, пароля и сети, карты — живые. Ходите за того, чей ход.',
      steps: [
        '«Играть» → «Открыть стол» в карточке «Стол на этом телефоне».',
        'Отметьте постоянных, добавьте гостей по имени, задайте блайнды и стартовый стек — «Начать»; за столом от двух до десяти человек.',
        'Между раздачами — «Начать раздачу»; над кнопками хода — «Ход: имя»: ходите за этого игрока, и ход перейдёт к следующему.',
        'Нажатие на игрока — «Докупить», «Поправить стек», «Пропускает раздачи», пересадка или «Убрать со стола».',
        'Конец вечера — «Закончить игру»: итог ляжет в историю; «Удалить стол» стирает стол без записи.',
      ],
      example: `Пятница у Бори без сети: Боря — «Открыть стол», постоянные Аня, Боря, Вера и Гена отмечены, Диму он добавляет гостем, блайнды ${v.blinds}, стек ${v.buyin} — «Начать». Телефон лежит в центре стола; над кнопками — ход Ани, она жмёт «Колл», и ход переходит к Боре. Вера проиграла стек — касание её имени, «Докупить». В конце — «Закончить игру», и вечер в истории, как у комнаты.`,
      more: [
        { title: 'Стол и ход', text: [
        '«Стол на этом телефоне» — когда все сидят за одним столом: стол ведёт один телефон, без комнаты, пароля и сети, карты — живые. На «Играть» — «Открыть стол» в его карточке. Отметьте постоянных («Выбрать всех» — как в новой игре), добавьте гостей по имени, задайте блайнды и стартовый стек и нажмите «Начать» — за столом от двух до десяти человек. Стол тот же, что у комнаты, и кнопки хода так же внизу экрана; над ними — «Ход: имя»: ходите за этого игрока, и ход перейдёт к следующему.',
        ] },
        { title: 'Кнопки ведущего', text: [
        'Между раздачами внизу — «Начать раздачу», а до первой раздачи рядом с ней — «Перемешать места» (раздел «Ведущий»; колоду для розыгрыша тасует этот телефон); потом она — в «Настройках стола» ниже стола. Остальное у ведущего — ниже стола. Нажатием на игрока — «Докупить» (сразу, без запроса; в раздаче — в стек после неё), «Поправить стек», «Пропускает раздачи» (вернуть — «Вернуть в раздачи», сразу, без BB; в турнире — «Отошёл — карты сбрасываются сами»: его сдают, блайнды и анте с него, ход за него — сразу чек или сброс, а если в стаде он обязан начать — bring-in; вернуть — «Вернулся — играет сам»), «Убрать со стола», а между раздачами — пересадить на свободное место (номера свободных мест — кнопками; на столе они видны пунктиром); «Посадить игрока» — постоянного или гостя.',
        ] },
        { title: 'Хранение и конец', text: [
        'Стол хранится на телефоне после каждого хода: закрыли приложение — «Играть» → «Продолжить» в полосе «Последняя игра» или в карточке «Стол на этом телефоне». Пока он идёт, второй не начать: «Закончить игру» запишет итог в историю так же, как у комнаты, и сотрёт стол; «Удалить стол» сотрёт его без записи. В приватном режиме браузера стол работает, но после закрытия пропадёт — экран предупредит. Таймера хода и раздачи «сама» здесь нет — ведущий ходит сам; «Перерыв» — только в турнире.',
        ] },
        { title: 'Что ещё в форме', text: [
        'В форме ещё «Игра» — кэш или турнир (раздел «Кэш и турнир»), «Покер» — холдем, омаха или шорт-дек (раздел «Холдем, омаха, шорт-дек») и «Ход раздачи по касанию банка» (раздел «Стол покера»). Выбор сукна в форме — для этого стола; свой вид на этом телефоне — в «Настройках», «Вид стола», он главнее (раздел «Вид стола»).',
        ] },
      ],
    },
    {
      id: 'bots',
      title: 'Против ботов',
      about: 'Поиграть одному на этом телефоне против ботов — потренироваться или проверить игру; без сервера и сети.',
      steps: [
        '«Играть» → «Сесть за стол» в карточке «Против ботов».',
        'Выберите «Покер», «Ботов», «Уровень», блайнды и стек, «Следующая раздача сама» и галочки — «Начать».',
        'Первую раздачу начните кнопкой «Начать раздачу»; ваш ход — кнопками внизу, боты ходят сами.',
        'Кончились фишки — «Докупиться» или «Закончить»; настройки, не выходя из-за стола, — «⚙ Стол».',
        'Конец — «Закончить игру»: «Закончить» — стол стирается, раздачи остаются в «Прошлых вечерах»; «Не сохранять» — стираются и они.',
      ],
      example: `После пятницы у Бори Аня тренируется одна: «Против ботов», «Холдем», ботов — ${v.botsDefault}, «Уровень» — «Сильный», блайнды ${v.blinds}, стек ${v.buyin}. Боты ходят каждый через ${v.botPause} с; Аня спасовала — «Доиграть сразу», и на столе сразу итог раздачи. С ${v.hudFewHands} раздач сильные боты начинают читать её по HUD — в её HUD подробно строка «Боты читают: …».`,
      more: [
        { title: 'Форма', text: [
        `«Против ботов» — поиграть одному на этом телефоне: потренироваться или проверить игру; без сервера и сети. На «Играть» — «Сесть за стол» в его карточке. В форме — «Покер»: «Холдем» (сначала) или «Омаха» — четыре карты на руках, рука — ровно две свои и три со стола, рейз — не больше банка (пот-лимит); «Ботов» (от ${v.botsMin} до ${v.botsMax}, сначала ${v.botsDefault}), «Уровень» — «Новичок», «Любитель» (сначала), «Сильный» или «Вперемешку», блайнды и стартовый стек — как у стола на этом телефоне, «Следующая раздача сама» — те же «Выкл», «Быстро», «Средне» и «Медленно», что у комнаты (сначала «Быстро»), и галочки «Карты ботов открыты» (сначала выключено), «Стиль ботов виден» (сначала включено), «HUD у всех мест» (сначала включено), «После паса — сразу доигрывать» (сначала выключено). Игра — кэш: холдем без лимита или омаха пот-лимит; какая — в строке «Стол с ботами» под столом, например «Омаха, пот-лимит, кэш».`,
        ] },
        { title: 'Карты ботов', text: [
        `«Начать» — стол тот же, что у комнаты: карты раздаёт программа, ваши лежат лицом на вашем месте внизу, у ботов — рубашки; с «Карты ботов открыты» — лицом, только на вашем экране, чтобы учиться на их решениях.`,
        ] },
        { title: 'Стиль ботов и HUD у мест', text: [
        `У каждого бота свой стиль — он подписан под именем бота у его места, например «ЛАГ». Сняли «Стиль ботов виден» — подписей стиля на столе нет до конца игры, стиль приходится угадывать по игре; боты друг о друге всё равно знают, а на столе меняется только ваш экран; галочки «Карты ботов открыты» и «Стиль ботов виден» друг от друга не зависят и при следующей игре — снова как сначала. С «HUD у всех мест» строка HUD вечера — как у вашего места — видна и у каждого бота: учиться читать соперника; касание строки открывает его HUD подробно, у бота меньше ${v.hudFewHands} раздач строка приглушена — «мало раздач». Числа те же, по которым присматриваются сильные боты. Сняли — HUD только у вашего места; на ходы ботов галочка не влияет.`,
        ] },
        { title: 'Стили ботов', text: [
        `Стили ботов. «Новичок» — маньяк, колл-станция или нит вперемешку: маньяк входит почти в каждую раздачу повышением, много ставит и блефует, бывает олл-ин без руки; колл-станция входит часто, почти не повышает и уравнивает до конца с любой парой и дро; нит играет только лучшие руки, без сильной руки на ставку сдаётся и почти не блефует. «Любитель» — ABC: нормальные руки по позиции, ставит с силой, пасует без неё, повышение соперника читает как силу. «Сильный» — ТАГ или ЛАГ: диапазоны рук по позиции, открытие повышением, ре-рейз сильными руками и частью блефов, ставки по столу (мелкие — на сухом, крупные — когда диапазон поляризован), блефы в меру — дро и руками без шансов на вскрытии, иногда чек-рейз и медленная игра с сильной рукой; после двух-трёх улиц без успеха блефовать перестаёт. ЛАГ — шире и агрессивнее ТАГа. «Вперемешку» — все шесть стилей за одним столом, без повтора, пока стилей хватает.`,
        ] },
        { title: 'Как читает сильный', text: [
        `Сильный читает ваши ходы в раздаче: от позиции и хода до флопа и дальше по каждой ставке — крупная ставка у него значит «сильная рука или блеф», мелкая — широкий диапазон, чек — без самых сильных; против крупной ставки на ривере уравнивает руками, что бьют блефы, примерно так часто, чтобы блеф не окупался сам. И за вечер сильный присматривается к каждому — к вам и к ботам — по той же статистике HUD, что видна у мест: первые ${v.hudFewHands} раздач считает вас средним игроком (как «Любитель»), а бота — таким, как подписан; с ${v.hudFewHands} раздач начинает смещать игру — наполовину по тому, как соперник играет, и чем дальше, тем больше; к ${v.hudFirmHands} раздачам закрепляет и дальше читает только по игре. Как боты читают игрока сейчас — строка «Боты читают: …» в его HUD подробно (касание строки HUD): «как подписан» или «как среднего игрока», «первое чтение» или «твёрдое». Подстраивается так: против того, кто всё уравнивает, почти не блефует и ставит на вэлью тоньше; у того, кто играет мало рук, чаще ворует блайнды и чаще сдаётся на его повышения; против того, кто много давит, шире ловит блефы. Ваших карт он при этом не видит. После флопа сильные ставят и повышают часто; ЛАГ блефует заметно чаще ТАГа. Со стеком ${v.pushFold} больших блайндов и меньше сильный играет «олл-ин или пас»; вдвоём за столом — шире. Боты чужих карт не видят — ни ваших, ни друг друга: решают по своим картам, столу, банку, ставкам, позиции и ходам соперников в этой раздаче, и у каждого стиля немного случая — в одинаковых раскладах бот ходит не всегда одинаково.`,
        ] },
        { title: 'Боты в омахе', text: [
        `В омахе боты играют омаху, а не холдем с лишними картами: до флопа ценят связанные одномастные руки (двойная одномастная — выше) и пары с поддержкой, «висящая» карта руку портит; после флопа считают руку ровно из двух своих и трёх со стола — четыре червы в руке при одной на столе флешем не считают, знают натсы, дро и «обёртки» и что второй флеш в омахе часто проигрывает. Стили те же шесть, диапазоны — свои, шире холдемных; сильный так же читает ваши ходы, а короткий стек в омахе идёт «в олл-ин» повышениями в банк и только с верхними руками.`,
        ] },
        { title: 'Столы, начатые раньше', text: [
        `Стол, начатый до стилей, открывается как был: боты получают стили по его уровню; стол, начатый до омахи, — холдем; стол, начатый до галочки «Стиль ботов виден», — с подписями стиля; стол, начатый до галочки «HUD у всех мест», — с HUD только у вашего места; стол, начатый до выбора «Следующая раздача сама», — каждая раздача кнопкой, как раньше.`,
        ] },
        { title: 'Раздачи', text: [
        `Раздачи. Первую раздачу начинаете вы — «Начать раздачу» внизу. Дальше со «Следующая раздача сама» каждая новая начинается сама через ту же паузу, что у комнаты, после раздачи банков; до неё в центре стола — «Новая раздача через N с», а «Начать раздачу» можно нажать и раньше. «Перерыв» — внизу между раздачами и в карточке «Стол с ботами» во время раздачи: идущая доигрывается, новая сама не начинается; «Продолжить» — снова отсчёт с полной паузы. Кончились ваши фишки — раздачи сами не идут, боты без вас не играют; докупились — снова сами. Закрыли или свернули приложение посреди паузы — вернулись, и отсчёт идёт заново с полной паузы, раздача не начинается мгновенно. «Выкл» — каждую раздачу начинаете вы кнопкой, «Перерыва» нет. Боты ходят сами, каждый через ${v.botPause} с, ваш ход — кнопками внизу, как в комнате. Пока ходят боты, а вы в раздаче, под полосой «Ждём хода» — те же две кнопки хода заранее, что в комнате: «Чек/пас» и «Колл любой» (раздел «Стол покера»). Отметили одну — дошла ваша очередь, и ход делается сам, сразу; после него и на новой улице отметка снимается сама.`,
        ] },
        { title: '«Доиграть сразу»', text: [
        `Сбросили, а раздача идёт дальше между ботами, — внизу вместо «Ждём хода» кнопка «Доиграть сразу»: боты доигрывают раздачу мгновенно, теми же ходами, без пауз, и на столе сразу её итог — банк, победитель, вскрытие, как в конце обычной раздачи; дальше — отсчёт до следующей или «Начать раздачу». Олл-ин без вас и вскрытие — тоже сразу. С галочкой «После паса — сразу доигрывать» кнопки нет: после вашего паса раздача доигрывается сама; в строке «Стол с ботами» — «После паса раздача доигрывается сразу.» Пока вы в раздаче, боты ходят по ${v.botPause} с, как всегда. Раздача, доигранная сразу, — в «Истории раздач» и «Прошлых вечерах» целиком, со всеми ходами, HUD считает её так же; «Перерыв» на это не влияет — раздача доигрывается, новая сама не начинается. Стол, начатый до этой галочки, — с кнопкой.`,
        ] },
        { title: 'Правила и история', text: [
        `Вскрытие, подпись комбинации, банки, побочные банки, кнопка и блайнды — по тем же правилам, что онлайн (в омахе — по правилам омахи); «Прошлая раздача» и «История раздач» — как у стола на этом телефоне, карт бота, взявшего банк без вскрытия, в них нет; рядом — «Отчёт сессии»: ваши лучшие и худшие раздачи вечера, премиум-руки и график итога (раздел «История раздач и выгрузка»), касание раздачи — она целиком, «Закрыть» — назад к столу.`,
        ] },
        { title: 'Докуп', text: [
        `Докуп. Кончились фишки у бота — он докупается сам на стартовый стек; у вас — «Докупиться» на стартовый стек или «Закончить». Ждать, пока фишки кончатся, не обязательно: когда раздачи нет — между раздачами, на отсчёте до следующей или в «Перерыве» — и у кого-то за столом меньше стартового стека, внизу кнопка «Докупить всех до N» (N — стартовый стек, в ББ или фишками, как суммы за столом); кончились ваши фишки — она же в карточке «Фишки кончились». Нажали — каждый, у кого меньше N, и вы тоже докупаетесь ровно до N, у кого N и больше — стек как был; докуп обычный — сразу в стеках на столе, отсчёт до следующей раздачи идёт как шёл. У всех N и больше или идёт раздача — кнопки нет.`,
        ] },
        { title: 'Хранение и конец', text: [
        `Стол хранится на телефоне после каждого хода: закрыли приложение — «Играть» → «Продолжить». Каждая сыгранная раздача сама записывается в «Прошлые вечера» — своим вечером «Против ботов», с вашими картами. «Закончить игру» в карточке «Стол с ботами» (или «Закончить» в карточке на «Играть» и в «Фишки кончились») открывает окно: в нём — сколько раздач сыграно. «Закончить» стирает стол, раздачи остаются в «Прошлых вечерах»; «Не сохранять» — для пробы: стираются и стол, и раздачи этой игры, вернуть их нельзя; «Отмена» — играть дальше. Пока окно открыто, стол живёт: боты ходят, следующая раздача начинается сама. Раздач ещё не было — только вопрос «Закончить игру с ботами?». В историю игр и в учёт игра с ботами не попадает никогда. Со «Столом на этом телефоне» не мешают друг другу — могут идти оба. В приватном режиме браузера играть можно, но после закрытия стол пропадёт — экран предупредит.`,
        ] },
        { title: '«⚙ Стол»', text: [
        '«⚙ Стол» — в карточке «Стол с ботами» под столом, и во время раздачи: настройки, не выходя из-за стола. Открывается карточкой поверх стола; «Готово» (или Esc на компьютере) закрывает её. Игра на это время не останавливается: боты ходят, отсчёт до следующей раздачи идёт. В карточке две части. «Мой вид стола» — те же сукно, рубашка, колода и лицо карт, что «Вид стола» в «Настройках» (на широком окне — и размер стола и панели ставок), и «HUD у мест: коротко / подробно»: касание — и стол сразу в новом виде; это выбор этого телефона, за всеми столами: вид — тот же, что в «Настройках», а «HUD у мест» выбирается только за столом — здесь и в «⚙ Мой вид стола». «Этот стол» — «Карты ботов открыты», «Стиль ботов виден», «HUD у всех мест», «После паса — сразу доигрывать»: касание — и стол меняется сразу, выбор хранится в этом столе до «Закончить». Стол, начатый до галочки «HUD у всех мест», — с HUD только у вашего места, пока не включите её здесь. Ниже — «Следующая раздача сама» («Выкл», «Быстро», «Средне», «Медленно») и «Ход раздачи по касанию банка» (раздел «Стол покера»): их меняют между раздачами, во время раздачи кнопки неактивны, и под ними так и сказано — меняется между раздачами. Сменили паузу во время отсчёта до следующей раздачи — отсчёт начинается заново с новой паузой; «Выкл» — отсчёт снят, следующую раздачу начинаете вы.',
        ] },
        { title: '«Отойти и смотреть»', text: [
        '«Отойти и смотреть» — в «⚙ Стол», под «Ход раздачи по касанию банка»: посмотреть, как боты играют без вас. Вы пропускаете раздачи, как отошедший игрок в комнате, — у вашего места «пропуск», боты играют дальше. Нажали во время раздачи, где вы в игре, — её доигрываете, пропускаете со следующей. Пока смотрите, в строке «Стол с ботами» — «Вы смотрите: раздачи идут без вас.», внизу во время раздачи — «Вы смотрите» и чей ход; раздачи идут с обычными паузами ботов: «Доиграть сразу» нет, и «После паса — сразу доигрывать» их не доигрывает мгновенно. Новые раздачи начинаются сами по «Следующая раздача сама», при «Выкл» — кнопкой «Начать раздачу»; «Перерыв» — как всегда. Карты ботов видны лицом с галочкой «Карты ботов открыты». Ваши фишки лежат на месте и не тратятся; боты играют, даже когда ваши фишки кончились, а боты без фишек докупаются сами, как всегда. Раздачи без вас — в «Истории раздач» и «Прошлых вечерах» того же вечера, без ваших карт; HUD ботов растёт, ваш — нет. «Вернуться за стол» — там же, в «⚙ Стол»: вы в раздаче со следующей. Фишки кончились — сначала «Докупиться» (кнопка — в «⚙ Стол» и в карточке «Стол с ботами»), потом «Вернуться за стол». За столом один бот — «Отойти и смотреть» неактивна: смотреть можно, когда за столом хотя бы два бота с фишками. Наблюдение хранится в столе: закрыли приложение — «Играть» → «Продолжить», и вы по-прежнему смотрите.',
        ] },
      ],
    },
    {
      id: 'video',
      title: 'Видеопокер',
      about: 'Покер с обменом карт для одного: пять карт, один обмен, выигрыш — по таблице выплат. Без соперников и сети. Фишки игровые: ни к учёту, ни к казино, ни к статистике они отношения не имеют.',
      steps: [
        `«Играть» → карточка «Видеопокер» → «Играть». Сначала на счету ${v.videoStart} фишек.`,
        `«Ставка» — ${v.videoBets} фишек, сначала ${v.videoBetMax}. «Раздать» — ставка списана, перед вами пять карт.`,
        'Коснитесь карт, которые хотите сохранить: под ними появится «Оставить», ещё касание — снять. Готовая комбинация названа над картами: «Уже есть: …».',
        '«Сменить N карт» — остальные сменятся один раз. Менять нечего — отметьте все пять, и кнопка станет «Ничего не менять».',
        'Над картами — итог: комбинация и выигрыш или «Нет выплаты»; выигравшая строка таблицы выделена. «Раздать» — следующая раздача.',
      ],
      example: `Пятница у Бори кончилась, Гена ждёт такси и открывает «Видеопокер». Ставка ${v.videoBetMax}, пришли четыре червы и пика: он отмечает червы, жмёт ${v.videoChange} — пятая черва. ${v.videoWin}, на счету было ${v.videoStart}, стало ${v.videoAfter}.`,
      more: [
        { title: 'Таблица выплат', text: [
        `Правила — «Валеты или старше». За каждую фишку ставки платят: ${v.videoPays}. Пара младше валетов не платит.`,
        `Выплата — вся сумма целиком: ставка уже списана при раздаче, поэтому пара валетов просто возвращает её. При ставке ${v.videoBetMax} роял-флеш платит больше — ${v.videoRoyal} за фишку. Столбец вашей ставки в таблице выделен.`,
        'После выигрыша выделена ставка, которой вы сыграли: на пересечении с выигравшей строкой — то, что пришло на счёт. Кнопки «Ставка» в это время — уже про следующую раздачу. Коснулись любой ставки — столбец переходит на неё, а строка больше не выделена; итог над картами остаётся.',
        ] },
        { title: 'Карты', text: [
        'Колода — обычная, пятьдесят две карты, перед каждой раздачей перемешана заново. Вместо сменённых приходят следующие карты той же колоды: ушедшая карта вернуться не может. Рубашка, колода и лицо карт — из «Вида стола» в «Настройках».',
        ] },
        { title: 'Счёт и ставка', text: [
        `Ставку меняют между раздачами. Фишек осталось меньше выбранной ставки — ставка сама уменьшится до остатка, а когда фишек снова хватит, вернётся выбранная. Кончились совсем — кнопка внизу станет ${v.videoLoan}, а рядом со счётом появится «брали ещё: N».`,
        'Под счётом — сколько раздач сыграно и лучшая комбинация. «Начать заново» спросит и сбросит всё: счёт, раздачи и лучшую комбинацию.',
        ] },
        { title: 'Раздача не потеряется', text: [
        'Закрыли приложение или ушли с экрана посреди раздачи — вернётесь к тем же картам с теми же отметками; ставка второй раз не спишется, и сменить плохие карты перезагрузкой не выйдет. Счёт хранится только на этом устройстве: в копию данных и синхронизацию он не идёт.',
        ] },
        { title: 'Кнопка и клавиши', text: [
        `Сразу после раздачи и обмена большая кнопка мгновение не отвечает — чтобы случайное второе касание не сменило карты. На компьютере клавиши ${v.videoKeys} отмечают карты, Enter раздаёт и меняет.`,
        ] },
      ],
    },
    {
      id: 'clock',
      title: 'Часы турнира',
      about: 'Турнир настоящими картами и фишками: телефон лежит посреди стола и показывает уровень, блайнды и сколько осталось, а о смене подаёт звук. Захотите — посчитает ещё и вылеты, ребаи и призы и запишет вечер в «Игры». Ставок и карт на нём нет, сеть не нужна.',
      steps: [
        '«Играть» → «Поставить часы» в карточке «Часы турнира». Впишите, сколько часов играете, игроков, стартовый стек и самую мелкую фишку — ниже сразу готовое расписание; любую его строку можно поправить касанием.',
        'Играете на деньги — включите там же «Игроки и деньги»: кто играет, бай-ин, ребаи и призы. Не обязательно.',
        `«Начать» — и положите телефон на стол. «Пауза» и «Продолжить» — внизу экрана, за «⚙» — ${v.clockMinuteButtons}, «Предыдущий» и «Следующий», «Расписание», звук и «Закончить».`,
        'С игроками внизу ещё «Игроки»: там отмечают вылеты и ребаи. Остался один — «Записать вечер»: игра с деньгами и переводами ляжет в «Игры».',
        'Чтобы экран точно не погас, на вечер отключите автоблокировку в настройках телефона, а на iPhone — ещё и беззвучный режим.',
      ],
      example: 'Пятница у Бори, турнир настоящими фишками: Боря ставит часы на вечер, вписывает пятерых и стек, расписание считается само, и под ним — когда примерно конец. Телефон лежит в центре стола; прозвучал сигнал — новый уровень, и блайнды видно всем. Пришла пицца — Аня жмёт «Пауза», поели — «Продолжить».',
      more: [
        { title: 'Поля и расписание', text: [
        `«Сколько часов играем» — ${v.clockHours}, можно с половиной; «Игроков» — ${v.clockPlayers}, сначала — сколько у вас постоянных. «Длина уровня» — «Сама» (подбирается под часы игры) или «Своя» — ${v.clockLevels} минут. «Перерывы» — сначала каждые ${v.clockBreakEvery} уровня по ${v.clockBreakMinutes} минут; галочку можно снять. Ниже — «Расписание» и «Конец примерно в …»; строки под «Запас — если затянулось» в этот конец не входят, но часы пойдут и по ним.`,
        `Коснитесь строки — поправить блайнды, анте и минуты (уровень и перерыв — ${v.clockStep} минут), «Убрать», «+ Уровень ниже» или «+ Перерыв ниже». Правили расписание, а потом сменили поле сверху — спросит «Пересчитать? Правки пропадут»: «Пересчитать» — расписание заново, «Оставить правки» — поле вернётся. Вышли, не нажав «Начать», — введённое останется.`,
        ] },
        { title: 'Игроки и деньги: настройка', text: [
        `Галочка «Игроки и деньги» — под полями, до «Начать»; забыли — «⚙» → «Игроки и деньги» у идущих часов, там же впишите стартовый стек. Без неё часы ведут только время. Отметьте постоянных и впишите гостей — ${v.clockPlayers}; «Игроков» в расчёте блайндов берётся отсюда. Бай-ин — в рублях целым числом, ноль — играем без денег.`,
        '«Ребай» — вылетевший покупает стартовый стек за бай-ин, до конца уровня, который вы впишете. «Аддон» — разовая докупка: цена и сколько фишек. Обоих можно не ставить. «Призы по местам» — «По числу игроков» или «Свои» проценты: в сумме — сто, мест — не больше, чем игроков.',
        ] },
        { title: 'Ошиблись до «Начать»', text: [
        '«⚙» → «Исправить условия» у идущих часов: бай-ин, стартовый стек, ребай, аддон и проценты призов. «Сохранить условия» — и фонд, средний стек и призы посчитаны заново, а время, уровень, вылеты, ребаи и аддоны остаются. Что-то вписано неверно — строка над кнопкой скажет что, и сохранить нельзя. Ребай или аддон уже брали — выключить его нельзя: там же написано, кто брал; сначала снимите его в «Игроках».',
        'Отметили того, кто не пришёл, — «Игроки» → «Убрать лишнего» внизу списка. Там только те, за кем ещё ничего не записано, и убрать можно, пока играть остаются хотя бы двое; иначе кнопки нет.',
        ] },
        { title: '«Игроки»: вылеты, ребаи, аддон', text: [
        '«Игроки» внизу часов — список поверх них, время видно сверху. Вылетел — «Вылетел» у имени: рядом появится место, «Ребай» и «Вернуть». Двое вылетели в одной раздаче — первым отметьте того, у кого было меньше фишек: он ниже. Отметили по ошибке — «Вернуть»: места остальных пересчитаются, денег не прибавится.',
        '«Ребай» — ещё один бай-ин и стартовый стек, сколько угодно раз. Срок ребаев прошёл — кнопка остаётся, но спросит «Всё равно?»: за живым столом решаете вы. «Аддон» — тому, кто играет, один раз. Лишний ребай или аддон снимается касанием кнопки с его временем и крестиком под именем. Кто-то опоздал — «Добавить опоздавшего» внизу списка: ещё один бай-ин; снять — так же.',
        'На экране часов — сколько ещё играют, средний стек (все выданные фишки на оставшихся), фонд и до какого времени ребаи. Уровни и перерывы от игроков не меняются.',
        ] },
        { title: 'Конец: места, призы и запись', text: [
        'Остался один — внизу «Победитель» и «Записать вечер»; сама игра не запишется, и часы не сотрутся. Хотите закончить раньше — «⚙» → «Закончить»: кто ещё играл, займут верхние места, порядок поставьте стрелками.',
        'Дальше — таблица: место, кто сколько внёс, приз и итог. Призы посчитаны по процентам, не делится — остаток первому; договорились иначе — впишите свои или нажмите «Поделить поровну» между оставшимися, «Призы по процентам» вернёт как было. Призы не сходятся с фондом — строка скажет, сколько не хватает или лишнее, и записать нельзя. Ошиблись с вылетом или ребаем — «Поправить вылеты и ребаи»; после такой правки призы снова по процентам: пока призы вписаны руками, об этом предупреждает строка рядом с ними, а после — «Призы снова по процентам».',
        '«Записать вечер» — новая игра в «Играх»: «Турнир» и день, когда часы начали, по рублю за фишку; закупы, докупы, выходы, переводы и статистика — как у турнира за столом. Места из таблицы сохраняются вместе с игрой — их видно в её «Итоге»; в самой игре место не поправить, поэтому проверьте их до записи. Часы после этого стираются. Не записалось — часы на месте, нажмите ещё раз: вторая игра не заведётся. Играли без денег — записывать нечего: только таблица мест и «Удалить часы».',
        ] },
        { title: 'Экран часов', text: [
        'Крупно — время до смены, малый и большой блайнд и анте, если есть; мельче — номер уровня, что дальше, когда перерыв и сколько идёт игра. Телефон можно положить и вдоль, и поперёк, а на компьютере часы — во всё окно. Перерыв — другим цветом, с блайндами после него. Последняя минута уровня — другим цветом, рамкой и словами «Последняя минута». На паузе — «Пауза», время приглушено и стоит. Последний уровень сам не кончается: показано, сколько он идёт.',
        ] },
        { title: 'Кнопки за «⚙»', text: [
        `${v.clockMinuteButtons} меняют длину идущего уровня или перерыва, «Предыдущий» и «Следующий» — к началу соседнего. «Расписание» — всё, что было и будет: прошедшее серым и заперто, остальное правится, как до начала. «Звук: вкл» / «Звук: выкл» — только для часов, «ваш ход» за столами он не трогает. «Закончить» — с вопросом: часы останавливаются, на экране — сколько играли и до какого уровня дошли, а с игроками — ещё места и призы.`,
        ] },
        { title: 'Звук', text: [
        'Начало уровня, начало перерыва и последняя минута звучат по-разному; где телефон умеет — ещё и вибрация. Открыли часы заново — браузер молчит, пока вы не коснётесь экрана: так и написано — «Коснитесь экрана — включится звук». На iPhone сигнал глушит беззвучный режим — выключите его и прибавьте громкость.',
        ] },
        { title: 'Чтобы экран не гас', text: [
        'Пока часы открыты, и на паузе тоже, приложение просит телефон не гасить экран; закончили или ушли с часов — гаснет как обычно. Телефон так не умеет или отказал — под часами подпись «Экран может погаснуть: отключите автоблокировку в настройках телефона». На части iPhone это не срабатывает и без подписи — отключите автоблокировку на вечер сами. Погасший телефон звука не даёт, но часы не сбиваются: включили — на экране верный уровень и один сигнал.',
        ] },
        { title: 'Хранение и конец', text: [
        'Часы на телефоне одни и хранятся на нём: закрыли приложение или перезагрузили телефон — «Играть» → «Продолжить» в карточке «Часы турнира», время не собьётся. В копию данных и синхронизацию часы не идут. «Удалить часы» — там же и на экране итога; новые можно поставить после этого. В приватном режиме браузера часы идут, но после закрытия пропадут — экран предупредит.',
        ] },
        { title: 'Чем отличается от турнира за столом', text: [
        'В турнире на телефонах (раздел «Кэш и турнир») ставки, вылеты и призы ведёт приложение. Часы — для настоящих фишек: вылеты и ребаи отмечаете вы, а приложение не запрещает, только считает и напоминает.',
        ] },
      ],
    },
    {
      id: 'calculator',
      title: 'Калькулятор',
      about: 'Сколько банка в среднем берёт рука или диапазон, если доиграть раздачу до вскрытия. Только холдем без лимита, на этом телефоне и без сети.',
      steps: [
        '«Играть» → «Открыть тренажёр» в его карточке; вкладка «Калькулятор» открыта сначала.',
        `У каждой стороны выберите «Рука» — две карты из колоды — или «Диапазон» — клетки сетки или запись текстом; сторон сначала ${v.trainerSidesMin}, «Добавить сторону» — до ${v.trainerSidesMax}.`,
        'По желанию — общие карты: «Выбрать борд» — флоп, тёрн или ривер.',
        'Итог — у каждой стороны: доля банка крупно, под ней — победы и ничьи; любая правка — пересчёт.',
      ],
      example: `После пятницы у Бори Аня разбирает раздачу с Борей: у неё «Рука» — туз и король червей, у Бори — «Диапазон», в поле «Диапазон текстом» — ${v.trainerExample}. Она кладёт флоп из трёх карт кнопкой «Выбрать борд» — и видит, сколько банка берёт каждая сторона, если доиграть до вскрытия. Ту же раздачу можно открыть из «Истории раздач» кнопкой «В калькулятор» — стороны и борд уже на месте.`,
      more: [
        { title: 'Вкладки и где открыть', text: [
        `«Тренажёр» — две вкладки вверху: «Калькулятор» (сначала) — калькулятор эквити: сколько банка в среднем берёт каждая сторона, если доиграть раздачу до вскрытия; «Чарты» — как играть руку до флопа (раздел «Чарты»). Только холдем без лимита, на этом телефоне и без сети. На «Играть» — «Открыть тренажёр» в его карточке; назад — «← Играть». Переключение вкладок ничего не стирает, пока экран открыт. За игровыми столами (комната, стол на этом телефоне, против ботов) тренажёра и подсказок нет.`,
        ] },
        { title: 'Стороны и рука', text: [
        `Сначала сторон ${v.trainerSidesMin}; «Добавить сторону» — до ${v.trainerSidesMax}. Пока сторон больше ${v.trainerSidesMin}, у каждой — «Убрать». У стороны — «Рука» или «Диапазон». «Рука» — две карты: коснитесь мест под карты («Выбрать карты»), откроется колода — ряд на масть, от туза до двойки; касание кладёт карту, касание выбранной — снимает, выбрали обе — колода закрывается сама («Готово» — закрыть раньше, «Поменять» — открыть снова). Карта, которая уже у другой стороны в руке или на борде, приглушена и не выбирается.`,
        ] },
        { title: 'Диапазон', text: [
        `«Диапазон» — сетка тринадцать на тринадцать, как в покер-румах: по диагонали — пары, выше неё — одномастные (AKs), ниже — разномастные (AKo). Над сеткой — вес касания: ${v.trainerWeights}. Касание ставит клетке выбранный вес, проведение пальцем — всем клеткам по пути (пока палец на сетке, страница не листается); вес ноль стирает. Клетка закрашена снизу на долю веса. Под сеткой — размер диапазона, например «… % рук · … сочетаний» (у пары шесть сочетаний, у одномастной — четыре, у разномастной — двенадцать; вес считается долей), и поле «Диапазон текстом» — запись, как в PokerStove и Equilab: ${v.trainerExample}. Куски — через запятую: класс (AK — обе масти), «+» — эта пара и старше или кикер до ранга под старшей картой, отрезок одной старшей карты или пар в любом порядке (KTs-KJs, TT-QQ), вес после двоеточия — от нуля до единицы. Правка сетки переписывает текст, ввод текста меняет сетку; кусок не разобран — ошибка строкой под полем, сетка остаётся прежней. «Очистить» — пустой диапазон. Переключение «Рука» / «Диапазон» не стирает ни руку, ни диапазон.`,
        ] },
        { title: 'Борд', text: [
        `«Борд» — общие карты той же колодой: нет, флоп (три), тёрн (четыре) или ривер (пять); коснитесь «Выбрать борд», выбрали пять — колода закрывается сама; «Очистить борд» снимает все.`,
        ] },
        { title: 'Итог и точность', text: [
        `Итог — у каждой стороны: доля банка крупно, под ней — «победа … · ничья …» (в скольких досдачах сторона выиграла одна и в скольких поделила банк). Строка над сторонами — как посчитано: «≈, … досдач» — по выборке из ${v.trainerSamples} досдач (точность около процента, те же входы — тот же ответ) или «точно, … досдач» — перебором всех. Считается в фоне: пока идёт счёт — «Считаем…», прежний итог приглушён, а сетка и карты касаются как обычно; любая правка — пересчёт. Не посчитать — вместо итога «—», а причина — строкой над сторонами: не выбраны карты руки, пустой диапазон, на борде одна-две карты, у диапазона не осталось рук без карт борда и рук других сторон, нет ни одной раскладки без общих карт.`,
        'Ввод не хранится: пока экран открыт, стороны и борд на месте; ушли с экрана — при возврате всё с чистого листа.',
        ] },
        { title: 'Из прошлой раздачи', text: [
        '«В калькулятор» у прошлой раздачи холдема (раздел «История раздач и выгрузка») открывает калькулятор уже со сторонами и бордом этой раздачи. Первой — ваша рука, если телефон её видел (и после паса); дальше — соперники, дошедшие до конца раздачи или показавшие карты: показанные — «Рука» с их картами, остальные — «Диапазон» с пустой сеткой, его задаёте сами, а до тех пор вместо итога — «Сторона …: пустой диапазон». Все, кроме одного, сбросили — сторонами и сбросившие на последней улице. Сторон больше шести — первые шесть: ваша, показанные, пустые. Борд — раздачи; прогнали несколько раз — только общие карты. Карты взявшего банк без вскрытия, если это не вы, сюда не попадают. Дошла раздача до флопа — над бордом кнопки улиц «Префлоп», «Флоп», «Тёрн», «Ривер», до которых она дошла (прогнали несколько раз — до общих карт): открывается с «Префлоп», касание кладёт на борд карты этой улицы и пересчитывает шансы — видно, как они менялись от улицы к улице; стороны на всех улицах те же. Поменяли борд сами («Поменять», «Очистить борд») — кнопки улиц пропадают: борд теперь ваш; правка сторон их не убирает. Дальше — обычная правка; «← Играть» ведёт на «Играть».',
        ] },
      ],
    },
    {
      id: 'charts',
      title: 'Чарты',
      about: 'Как играть руку до флопа: префлоп на шесть мест по открытому набору. Встроенный чарт можно поправить и сохранить своим, свой — завести с нуля, загрузить текстом, файлом или ответом своего ИИ.',
      steps: [
        '«Играть» → «Открыть тренажёр» → вкладка «Чарты».',
        `Выберите «Моя позиция», затем в «Что было до меня» раскройте группу касанием заголовка и коснитесь кнопки соперника, например ${v.chartButtons}, — сетка покажет у каждой руки доли паса, колла, рейза и олл-ина.`,
        'Коснитесь клетки — доли руки строкой; легенда — цвета действий, их размеры и доли.',
        '«Изменить» — правка встроенного чарта; «Сохранить как свой» кладёт его в «Мои чарты».',
        'Свой с нуля — «Мои чарты» → «Новый чарт»; с картинки или таблицы — «Промпт для ИИ» и «Вставить ответ ИИ».',
      ],
      example: `После пятницы у Бори Гена учит префлоп: «Моя позиция» — BB, в «Что было до меня» он раскрывает «Против открытия» и касается кнопки с BTN — над сеткой полной фразой написано, что было до него. Касание клетки с одномастными королём и дамой — её доли колла и рейза строкой. Ему хочется играть её чаще — «Изменить», «+» у колла, «Сохранить как свой»: чарт ложится в «Мои чарты», встроенный не меняется. Шпаргалку с картинки друга он переносит через «Промпт для ИИ» — ответ своего ИИ вставляет в «Вставить ответ ИИ» и жмёт «Загрузить».`,
      more: [
        { title: 'Набор и сетка', text: [
        `«Чарты» — префлоп на шесть мест (${v.chartsGame}) по открытому набору Leakproof. «Моя позиция» — UTG…BB; «Что было до меня» — только ситуации набора, группами по глубине торгов: сверху кнопка «Никто не входил» (у BB её нет), под ней — ${v.chartGroups}; пустых групп нет. Заголовок группы с числом ситуаций сворачивает и раскрывает её, выбранный чарт при этом не меняется. В первый раз раскрыта только группа выбранной ситуации; какие группы раскрыты, телефон помнит, при выборе позиции группа её первой ситуации раскрывается сама. Кнопка ситуации — позиция соперника (кто ходил последним) и его размер в ББ: ${v.chartButtons}; в «Против олл-ина» — на что олл-ин: ${v.chartAllin}. Полная фраза — заголовком над чартом: ${v.chartTitle}. Лимпа малого блайнда, холодного колла три-бета, сквиза и раздач втроём нет. Клетка сетки — полосы долей: пас, колл, рейз, олл-ин (темнее рейза); доходит рука не всегда — полосы ниже; руки нет — клетка пустая. Касание — доли руки строкой. Легенда — цвет, действие с размером, доля и сочетания с учётом того, как часто рука доходит. Набор приближённый, без рейка, ${v.chartsRounding}. Без сети — после первого открытия.`,
        ] },
        { title: 'Правка и свой чарт', text: [
        'Над чартами — «Встроенные» и «Мои чарты». «Изменить» под встроенным чартом открывает правку: касание клетки — доли её действий, у каждого «−» и «+» шагом в четверть, в сумме всегда вся рука (добавленное берётся у паса, убранное отдаётся пасу); «Убрать … из ситуации» — руки в ситуации нет, «Добавить … — пас …» — вернуть её, вся рука — пас, доли — заново. «Сохранить как свой» — с именем, чарт ложится в «Мои чарты»; встроенный при этом не меняется. «Сбросить к встроенному» — вернуть доли встроенного, «Отмена» — выйти без сохранения. У своего чарта рука или есть целиком, или её нет: «доходит» встроенного в нём не хранится.',
        ] },
        { title: 'Загрузить текстом', text: [
        `«Загрузить текстом» в правке: под заголовком — подсказка, какая запись принимается, с тем же примером. Выберите действие (колл, рейз, олл-ин) и вставьте диапазон, как в калькуляторе, например ${v.trainerExample}, — «Применить»: доля руки из диапазона ложится на это действие, остаток клетки — пас; другие действия руки остаются, а если не помещаются — урезаются. Одна вставка — одно действие: колл и рейз — двумя вставками. Кусок не разобран — ошибка строкой, чарт не меняется.`,
        ] },
        { title: 'Мои чарты и файлы', text: [
        '«Мои чарты» — список своих: «Открыть» (сетка, легенда, «Изменить», «Выгрузить» — файл chart-имя.json), «Переименовать», «Удалить» (с вопросом, не вернуть). «Новый чарт» — имя и действия: пас всегда, «Колл» (сначала отмечен), «Олл-ин» и рейзы — размеры в ББ через пробел, дробные — с запятой; «Завести» — сначала все руки пасуют, дальше — правка или «Загрузить текстом». «Загрузить файл» — файл .json чарта «Фишек» (тот, что даёт «Выгрузить») или сохранённый ответ ИИ — подсказка об этом под кнопкой; чужой или повреждённый — ошибка строкой, чарты не меняются. Свои чарты хранятся на этом телефоне и входят в копию данных.',
        ] },
        { title: 'Чарт от своего ИИ', text: [
        `Чарт картинкой или таблицей — через свой ИИ: «Промпт для ИИ» во вкладке «Мои чарты» копирует текст задания — что собрать, формат файла чарта, запись действий, все классы рук и короткий пример; заметка «Скопировано» (или «Не удалось скопировать») — на несколько секунд. Отдайте задание своему ИИ вместе с картинкой или таблицей, его ответ вставьте в поле «Вставить ответ ИИ» — «Загрузить». Приложение само ИИ не вызывает. Ответ прощается: текст вокруг и обёртка кода — берётся первый объект в фигурных скобках; можно сам чарт без обёртки файла; нет имени — ${v.aiChartName}, своё место и время приложение ставит само; доли руки в сумме ${v.aiShareSum} — выравниваются до целой руки, дальше — ошибка. Ошибки — те же, что у файла, чарты не меняются. Файл с диска разбирается так же.`,
        ] },
      ],
    },
    {
      id: 'room',
      title: 'Комната покера',
      about: 'Покер онлайн: ведущий создаёт комнату, игроки входят по ссылке, у каждого ставки и карты — на своём телефоне. Комнате нужна сеть.',
      steps: [
        'Ведущий: «Играть» → «Быстрая комната» — комната одним касанием; нужно иначе — «Настроить…» и форма «Новая комната».',
        'Первый раз введите пароль компании и выберите себя, затем «Создать комнату».',
        '«Поделиться» — ссылка на стол в чат.',
        'Игрок открывает ссылку и выбирает себя из списка; кого нет в списке — «Гость» и своё имя.',
        'За столом докуп — «Мои фишки» → «Попросить докуп»; ведущий отвечает «Да» или «Нет».',
      ],
      example: `Пятница у Бори: Боря — ведущий, жмёт «Быстрая комната»: холдем, кэш, карты на телефонах, блайнды ${v.blinds}, у каждого стек ${v.buyin}. «Поделиться» — ссылка в чат; Аня, Вера и Гена выбирают себя из списка, Дима — «Гость» и своё имя. Аня проиграла стек — «Мои фишки» → «Попросить докуп» на ${v.buyin}; Боря отвечает «Да», и фишки ложатся в её стек после идущей раздачи.`,
      more: [
        { title: '«Быстрая комната»', text: [
        `Ведущий: «Играть» → «Быстрая комната» — комната для обычного вечера одним касанием, сразу за стол: холдем, кэш, карты на телефонах, блайнды ${v.blinds}, стек — закуп по умолчанию, играют все постоянные, ведущий — вы, кем были в прошлый раз; таймер и «Следующая раздача сама» выключены — всё как в форме сначала. Свою — с другой игрой, блайндами, стеком, таймером, видом стола — задайте в «Настройках», «Покер онлайн и стол», «Быстрая комната»: дальше кнопка создаёт комнату так, а форма «Новая комната» по-прежнему начинает с начальных значений — это выбор для одного стола. Под кнопкой — с чем она создаётся. Первый раз она откроет форму: введите пароль и выберите себя — дальше одним касанием. Нужно иначе — «Настроить…» открывает форму «Новая комната».`,
        ] },
        { title: 'Форма «Новая комната»', text: [
        `Пароль компании знает только ведущий — телефон запомнит его после первой комнаты. В форме отметьте, кто играет («Выбрать всех» и «Снять все» — как в новой игре), выберите себя, задайте блайнды (сначала — ${v.blinds}) и стартовый стек (сначала — закуп по умолчанию), выберите «Игра» — «Кэш» (сначала) или «Турнир» (раздел «Кэш и турнир»), «Карты» — «На телефонах» (сначала) или «Живые», «Покер» — «Холдем» (сначала), «Омаха» с лимитом, «Шорт-дек» или своя игра (раздел «Свои игры»), при картах на телефонах — «Программа вечера: игры сменяются сами» (раздел «Программа вечера») или «Микс» (сначала оба выключены), «Прогнать несколько раз» (сначала «Нет») и «Вскрытие» — «Все открывают» (сначала), «Мак сам» или «Мак по выбору» (раздел «Стол покера»), «Время на ход», «Запас времени» и «Следующая раздача сама» (сначала все — «Выкл»; раздел «Время на ход, раздача сама, звук и анимация»), «Вид стола» (раздел «Вид стола»), «Статистику игроков (HUD) видят» (раздел «HUD») и «Ход раздачи по касанию банка» (раздел «Стол покера») — и нажмите «Создать комнату». «Поделиться» отправляет ссылку на стол в чат.`,
        ] },
        { title: 'Вход по ссылке', text: [
        'Игрок открывает ссылку и выбирает себя из списка; кого нет в списке — «Гость» и своё имя. Телефон запоминает место: после обрыва связи или закрытого приложения та же ссылка возвращает за стол без выбора. Ведущий закрыл стол — новым по ссылке не сесть: вверху «Стол закрыт ведущим» (раздел «Ведущий»). Свои столы видны и на экране «Играть». Комната на своём сервере ведущего — в ссылке его адрес: телефон идёт туда сам, свои «Настройки» не меняются, а под названием стола — мелкая строка «Сервер: …». Адрес в ссылке испорчен — откроется «Ссылка не открывается»: попросите ведущего прислать ссылку заново.',
        ] },
        { title: '«Мои фишки» и докуп', text: [
        '«Мои фишки» под столом — у каждого игрока: сколько закуплено и «Попросить докуп» — быстрые суммы или своё число полем «Другая сумма», «Попросить»; запрос ждёт ведущего («Запрос на докуп … ждёт ведущего»), а одобренный ложится в стек сразу или после идущей раздачи. Предел на раз — строкой «Не больше … за раз», докупов нет — «Докупы за этим столом выключены».',
        ] },
        { title: 'Отойти и вернуться', text: [
        'В «Мои фишки» — и «Отойду перед своим BB» — как в покер-румах: пока кнопка нажата, вы играете, а перед раздачей, где BB выпал бы вам, встаёте сами; BB тогда у следующего за вами; нажать ещё раз — снять. «Пропускать раздачи» — встать сразу: идущую раздачу доигрываете, в новые вас не сдают, место и фишки ждут. Пока вас не было, раздачи не сдавали (или без вас играть некому) — «Вернуться в раздачи», снова в игре со следующей раздачи. Раздачи шли — две кнопки: «Поставить BB и играть» — в следующей раздаче вы сразу в игре и ставите BB вслепую сверх блайндов стола (выпал вам BB — ничего сверх), в свой ход без повышения можно чек; «Ждать свой BB» — вернётесь сами в раздаче, где BB ваш. Пропущенный малый блайнд не берётся. Ведущий возвращает игрока из управления столом сразу, без BB. В турнире в карточке — бай-ин, «Ребай» и «Отойти» (раздел «Кэш и турнир»).',
        ] },
        { title: 'Конец вечера и ведущий', text: [
        'Закончить вечер, связь, ссылки из Телеграма и разные версии — в разделе «Конец игры и связь»; кнопки ведущего — в разделе «Ведущий».',
        ] },
      ],
    },
    {
      id: 'table',
      title: 'Стол покера',
      about: 'Стол во весь экран, как в покер-румах: вы внизу, остальные — вокруг; ход — панелью внизу экрана, всё остальное — ниже стола.',
      steps: [
        'Посмотрите свои карты — держите на них палец (или «Мои карты всегда открыты» под столом).',
        'Ваш ход — в панели внизу «Пас» и «Чек» или «Колл»; сумму ставки задайте быстрыми кнопками, ползунком или своим числом.',
        'Не ваш ход — можно отметить ход заранее: «Чек/пас» или «Колл любой».',
        'Касание банка в центре стола — «Ход раздачи»: кто что сделал по улицам.',
        'Между раздачами под столом — «Прошлая раздача»; свободное место пунктиром — касание, и вы пересели.',
      ],
      example: `Пятница у Бори, комната, блайнды ${v.blinds}. Аня повышает до флопа; у Бори в панели вместо сумм в больших блайндах — ${v.quickBetsReraise}, он жмёт «Колл». На флопе Вера держит палец на картах — под ними «Пара, дамы» — и уравнивает ставку Ани. На ривере Аня и Вера вскрываются: банк уходит лучшей руке, её пять карт на столе подсвечены. Гена касается банка — «Ход раздачи» со всеми улицами.`,
      more: [
        { title: 'Места и пересадка', text: [
        `Стол — вытянутый, с круглыми боками и кантом по цвету оформления, и занимает весь экран, как в покер-румах; места — плашками: вы внизу по центру (на компьютере — левее центра, о нём — в разделе «Компьютер и широкое окно»), остальные — вокруг по порядку мест. Между раздачами (и в «Перерыв») видны и свободные места — пунктиром, «Место N» с подписью «пересесть»: коснитесь — и вы пересядете туда, у всех за столом сразу; вы по-прежнему внизу, остальные встанут по кругу от вас. Во время раздачи пересесть нельзя. Двое выбрали одно место — сядет первый, второму телефон скажет «Место уже занято». Пересадка фишек не стоит; кнопка D в следующей раздаче идёт к следующему по номеру месту, поэтому пересевший может пропустить или повторить блайнд — как за живым столом. В турнире — так же.`,
        ] },
        { title: 'Позиции и суммы в ББ', text: [
        `У каждого — имя, стек и подпись позиции в раздаче: BTN (кнопка D), SB, BB, UTG … CO, вдвоём — BTN/SB и BB; ставка этой улицы лежит у места со стороны стола, в центре — улица и банк (и побочные, когда кто-то олл-ин). Стеки, ставки и банк — фишками; с «Стеки и ставки в больших блайндах» в «Настройках», «За столом» — в больших блайндах раздачи, например «${v.bbExample}», и так же суммы на кнопках хода; число в поле ставки, история раздач и выгрузка — всё равно фишками. Переключить прямо за столом, как в покер-румах: коснитесь своего имени или стека — все суммы на столе и в панели хода сразу перейдут в большие блайнды или обратно в фишки, на секунду появится «Суммы в ББ» или «Суммы в фишках»; ход и выбранная сумма ставки не теряются. Это та же галочка, что в «Настройках». У «Стола на этом телефоне» своего места нет — там переключает «Суммы: в фишках / в ББ» в панели «Ход раздачи».`,
        ] },
        { title: '«Ход раздачи»', text: [
        `Касание банка в центре стола открывает «Ход раздачи» — как в истории раздач, только вживую: улицы по порядку — название, общие карты, банк на начало улицы и ходы — кто что сделал: пас, чек, колл или рейз и до какой ставки; новая ставка появляется сразу, последний ход — внизу. В панели — только то, что и так видно всем: ходы и открытые карты стола, чужих закрытых карт нет. Свои закрытые — как у вашего места: в стаде лежат рубашкой у своей улицы, держите на них палец — откроются, отпустили — закроются; свои обмен и сброс — числом, без карт. Включено «Мои карты всегда открыты» — всё это сразу с картами; за столом с ботами — тоже. Раздача кончилась, пока панель открыта, — она остаётся целиком с пометкой «раздача закончена», пока не закроете; новая раздача — при следующем касании банка. Закрыть — «✕», Esc или касание вне панели; в шапке панели — «Суммы: в фишках / в ББ», та же галочка, что в «Настройках». «Ход раздачи по касанию банка» — настройка стола, сначала включена: у комнаты — у ведущего при создании и в «Настройках стола» между раздачами, за столом с ботами — в «⚙ Стол» между раздачами, у «Стола на этом телефоне» — при начале стола. Выключена — касание банка работает как раньше (у «Стола на этом телефоне» — переключает суммы). Это подсказка для удобства, не тайна: ходы записываются и при выключенной — на них история раздач, HUD и боты.`,
        ] },
        { title: 'Чей ход и что ниже стола', text: [
        `Чей ход — подсвечен, у его места — секунды; сбросивший — приглушён; «олл-ин», «вне сети», «пропуск» — пометкой у места. Всё остальное — прошлая раздача, турнир, «Мои фишки», кнопки ведущего — ниже стола: листайте вниз.`,
        ] },
        { title: 'Телефон боком', text: [
        'Поверните телефон — стол станет слева, а панель хода — справа от него: в свой ход видны и карты, и кнопки. Не влезла в высоту панель — листайте её саму, «Пас», «Колл» и кнопка ставки всегда на виду. Много бордов или мест — листается стол, ваше место экран покажет сам. Когда мест шесть и больше, HUD и стиль ботов боком не видны: поверните телефон обратно. Поворот посреди хода сумму ставки не сбивает.',
        ] },
        { title: 'Панель хода и быстрые суммы', text: [
        `Внизу экрана — панель. Когда ваш ход — в ней «Пас» и «Чек» или «Колл». Если можно поставить или повысить, над ними — быстрые суммы: «Мин», после флопа — доли банка после вашего колла (сначала ${v.quickBetsPot}), до флопа — в больших блайндах (сначала ${v.quickBetsPre}), а если до флопа кто-то уже повысил — вместо них ${v.quickBetsReraise} (рейз во столько раз больше ставки круга и перерейз в размер банка после вашего колла), и «Олл-ин»; свои кнопки — в «Настройках», «За столом», «Быстрые ставки». Сумма меньше минимума или не меньше олл-ина — такой кнопки нет.`,
        ] },
        { title: 'Ползунок и своё число', text: [
        `Под быстрыми суммами — ползунок от минимальной ставки до олл-ина. Тяните пальцем: после флопа шкала — в долях банка после вашего колла (как у быстрых кнопок): от минимума до банка — по проценту, от банка до олл-ина — крупнее, целыми большими блайндами, и чем ближе к олл-ину, тем быстрее; у ${v.potSnaps} % банка ползунок прилипает — небольшая полоска, где сумма ровно эта, а между ними ставится любая. До флопа шкала — в больших блайндах, по десятой, и прилипает к быстрым суммам (сначала ${v.quickBetsPre}, после чужого рейза — ${v.reraiseSnaps}), выше них — целыми большими блайндами. Колесо мыши над ползунком и кнопки «−» и «+» по его бокам меняют сумму на шаг — ${v.betSteps}, выбирается в «Настройках», «За столом»; у минимума и олл-ина упираются. Под суммой — сколько это от банка после вашего колла: ${v.betShareBB} (в фишках — ${v.betShareChips}), и для суммы, введённой своим числом. Под ползунком — поле своего числа с кнопкой «Ставка …» или «Рейз до …»: она ставит выбранную сумму, а на весь стек называется «Олл-ин …». Быстрые суммы и своё число двигают ползунок; повысить можно только на весь стек — вместо ползунка кнопка «Олл-ин …». В пот-лимите вместо «Банк» — «Пот» (до флопа — всегда), ползунок кончается на нём, под ползунком — «Не больше банка: N»; стек больше банка — «Олл-ина» нет.`,
        ] },
        { title: 'Ход заранее', text: [
        `Не ваш ход — панель сжата в полосу «Ждём хода», в ней — чей ход и сколько секунд. Если вы в раздаче, под полосой — две кнопки хода заранее, как в покер-румах: «Чек/пас» и «Колл любой». Отметьте одну — и когда дойдёт ваш ход, программа сделает его сама, сразу: «Чек/пас» — чек, если можно, иначе пас; «Колл любой» — уравняет любую ставку (не хватает фишек — олл-ин на остаток), а если уравнивать нечего — чек. Отмечена может быть только одна; тап по отмеченной снимает её. После сработавшего хода и на новой улице отметка снимается сама. Нет связи — ход заранее ждёт её и уходит один раз. За столом с ботами — так же (раздел «Против ботов»). У «Стола на этом телефоне» хода заранее нет: телефон передают из рук в руки, отметку увидел бы следующий. Между раздачами у ведущего в панели — «Начать раздачу» и «Перерыв».`,
        ] },
        { title: 'Свои карты', text: [
        `Карты на телефонах: программа тасует и раздаёт, у каждого на телефоне — свои карты (в холдеме и шорт-деке — две, в омахе — четыре), у мест остальных — рубашки. Свои лежат на вашем месте внизу стола, крупнее чужих, и тоже рубашкой: держите на них палец — они видны; отпустили — снова рубашкой, сосед не прочтёт. Держать палец лень — включите под столом «Мои карты всегда открыты»: свои карты лежат лицом без пальца, только на этом телефоне, но и сосед может их увидеть. С флопа, пока свои карты видны (палец или «всегда открыты») и вы не спасовали, под ними подписано, какая у вас сейчас лучшая комбинация из руки и стола — например, «Пара, дамы»; на тёрне и ривере подпись пересчитывается сама, в омахе и шорт-деке — по их правилам. Карты рубашкой — подписи нет, на префлопе — тоже.`,
        ] },
        { title: 'Общие карты и вскрытие', text: [
        `Общие карты открываются в центре стола по улицам: флоп — три, тёрн и ривер — по одной. Торги закрыты, а в раздаче двое и больше — недостающие карты досдаются сами, карты дошедших открываются, у каждого подписано, что у него, а банк и побочные банки уходят лучшей руке; ничья — поровну. У победителя каждого банка под подписью — пять карт его лучшей руки (сначала карты комбинации, затем старшие из остальных), а на столе эти карты подсвечены, остальные приглушены.`,
        ] },
        { title: 'Кулер', text: [
        `Кулер, как в покер-румах: на вскрытии сошлись две сильные руки — в холдеме у обоих не слабее флеша, в омахе не слабее фулл-хауса, — а проигравший вложил в раздачу от ${v.coolerBB} больших блайндов. В холдеме кулер и тогда, когда у проигравшего стрит или сет (тройка с карманной парой) и обе его карты — в его пяти лучших: сет против стрита, стрит против старшего стрита, сет против старшего сета; тройка с одной картой руки или стрит на одной карте — не кулер. Тогда у мест победителя и проигравшего секунды четыре — подсветка и надпись «Кулер!», и крупно «Кулер!» в центре стола. В шорт-деке и своих играх кулера нет; прогнали несколько раз — по первому борду. Выключена «Анимация карт» или в телефоне включено «Уменьшить движение» — надписи нет.`,
        ] },
        { title: 'Банк без вскрытия и показ карт', text: [
        `Все сбросили, кроме одного, — он забирает банк без вскрытия, пяти карт тогда нет; под столом у него — карточка «Банк ваш без вскрытия». Сбросившие — тоже, как в покер-румах: когда раздача кончилась и до новой, у сбросившего под столом карточка «Вы сбросили». В карточке — свои карты (держите палец или отметьте «Всегда открыты») и кнопки показать их всем: «Показать все» (пока закрыто больше одной) и по одной — «Показать первую», «Показать вторую» и дальше. Показать можно до новой раздачи; сбросившему во время раздачи — нельзя, это подсказка оставшимся. Показанное видят все — у места, в итоге прошлой раздачи и в истории; новая раздача — карточка пропадает. Пока не показали, карты сбросившего на чужие телефоны не приходят.`,
        ] },
        { title: '«Докрутить»', text: [
        '«Докрутить», как в покер-румах: все сбросили до ривера — в «Прошлой раздаче» под столом кнопка «Докрутить». Коснитесь — в центре стола после общих карт откроются недостающие (те, что лежали в колоде следующими: флоп не вышел — все пять, тёрн не вышел — две, ривер — одна), в пунктирной рамке, с подписью «докрутка». Это только посмотреть: банк, итог и HUD не меняются, в историю раздач, выгрузку, копию данных и синхронизацию докрутка не пишется. Каждый жмёт у себя — у остальных за столом ничего не меняется; новая раздача — докрутка пропадает. Пока раздача идёт, этих карт на телефоне нет: программа присылает их только после её конца. После вскрытия и прогона несколько раз кнопки нет — карты стола и так открыты; при живых картах — тоже нет.',
        ] },
        { title: '«Прошлая раздача» и шансы на ва-банке', text: [
        `Между раздачами — «Прошлая раздача»: общие карты, открытые карты, у победителя — те же пять карт, кто сколько взял и «Ходы» по улицам. Итог не пропадает и с новой раздачей: над столом — строка «Прошлая …»: номер раздачи, кто взял банк, «+» сколько взял и с какой комбинацией, в конце — «▸» (взяли несколько — первым взявший главный банк и «ещё N»; без вскрытия — без комбинации). Коснитесь — под строкой раскроется та же «Прошлая раздача», ещё касание — свернётся; так у стола с ботами, на этом телефоне и в комнате. Строка видна всю следующую раздачу и между раздачами, с новой раздачей — свёрнута; пока раздач не было — её нет. Если торги закрылись до ривера (ва-банк) и дошло до вскрытия, там же строка «Шансы на ва-банке», как в покер-румах: улица, где закрылись торги, — например, «(флоп)», — и у каждого дошедшего его шанс в процентах, в сумме — сто. Шанс — какую долю основного банка игрок взял бы при досдаче: выигрыш — весь, ничья — поровну; побочные банки отдельно не считаются, карты сбросивших — неизвестны и остаются в колоде. До флопа программа считает по большой выборке досдач — точность около процента, у всех за столом ответ один. Чужие закрытые карты на ваш телефон не приходят вовсе; вышли и вернулись — ваши карты на месте.`,
        ] },
        { title: '«Вскрытие» и «Мак сам»', text: [
        '«Вскрытие» — настройка стола при картах на телефонах: «Все открывают» (сначала) — на вскрытии открываются карты всех дошедших; «Мак сам» — как по правилам покера, проигравший, которого не обязывают показывать, сбрасывает карты без показа.',
        'Как идёт «Мак сам»: первым открывает последний, кто ставил или повышал на последнем круге торгов; не ставил никто — первый слева от кнопки D; дальше — по часовой. Рука открывается, если она первая или не хуже лучшей уже открытой — для каждого банка отдельно, и для побочного, в хай/лоу — старшая рука и лоу отдельно, при прогоне несколько раз — на любом борде; иначе программа сама сбрасывает её без показа, без вопроса и без ожидания. Взявший хоть часть банка открыт всегда. Олл-ин, когда торговаться больше некому, — открываются все.',
        'У сбросившего в итоге прошлой раздачи и в истории — «сбросил без показа»: ни карт, ни комбинации на чужих телефонах; у себя — свои карты с пометкой «не показаны» (показали часть — «показаны не все»), и до новой раздачи их можно открыть кнопкой «Показать все» или по одной, как после паса. Кто сколько взял, это не меняет; HUD считает сбросившего дошедшим до вскрытия, но не выигравшим на нём. Задаёт ведущий при создании комнаты и меняет в «Настройках стола» между раздачами; за столом на этом телефоне и против ботов — все открывают.',
        ] },
        { title: '«Мак по выбору»', text: [
        `«Мак по выбору» — порядок и кто вправе не показывать те же, что у «Мак сам», но решает сам игрок, как в покер-румах и в живой игре. Банк отдаётся сразу, затем — пауза ${v.muckVoteSeconds} секунд, одна на раздачу: у каждого, кто вправе не показывать, внизу экрана — «Показать карты?» с его картами и кнопками «Показать» и «Сбросить», у остальных — строка, кто решает. Решают все такие игроки одновременно; ответить можно один раз. «Показать» — карты сразу видны всем; «Сбросить» — остаются только у вас, как при «Мак сам», и до новой раздачи их ещё можно открыть кнопкой «Показать все». Не ответили до конца паузы или телефон не на связи — карты открываются. Ответили все — пауза кончается сразу; новая раздача — после неё: «Следующая раздача сама» отсчитывает паузу от её конца, ведущий начать раньше не может. Время на ход и запас на выбор не тратятся.`,
        ] },
        { title: '«⚙ Мой вид стола»', text: [
        '«⚙ Мой вид стола» — под столом, под кнопкой «История раздач», в комнате и у «Стола на этом телефоне»: карточка поверх стола со своим видом — те же сукно, рубашка, колода и лицо карт, что «Вид стола» в «Настройках» (на широком окне — и размер стола и панели ставок), и «HUD у мест: коротко / подробно». Касание — и стол сразу в новом виде, только на этом телефоне, за всеми столами; игра идёт, «Готово» (или Esc на компьютере) закрывает карточку. Вид для всех за столом и «Настройки стола» ведущего здесь не меняются — они у ведущего, как были. За столом с ботами вместо неё — «⚙ Стол» (раздел «Против ботов»).',
        ] },
      ],
    },
    {
      id: 'history',
      title: 'История раздач и выгрузка',
      about: 'Все раздачи вечера под столом, их копия на телефоне в «Прошлых вечерах» и файл для покерных трекеров и разбора.',
      steps: [
        'Под столом — «История раздач»: раздачи этого вечера, новые сверху; «Отбор» — найти нужные.',
        'Коснитесь раздачи — она целиком; «Текстом» и «Скопировать» — отправить её в чат или ИИ.',
        'После вечера — «Играть» → «Прошлые вечера»: «Итог вечера», «Отчёт сессии» и раздачи.',
        '«Выгрузить» — файл с раздачами вечера, «Выгрузить все» — со всеми вечерами.',
      ],
      example: 'После пятницы у Бори Аня открывает «Прошлые вечера» — строка вечера с её итогом в фишках. Внутри — «Итог вечера»: каждый, кто сидел за столом, его итог и строка «Сходится:»; ниже — «Отчёт сессии» с её лучшими и худшими раздачами. В «Отбор» Аня ставит «Итог» — в минус и видит проигранные раздачи; одну — «Текстом» и «Скопировать», и Боре в чат на разбор.',
      more: [
        { title: '«История раздач»', text: [
        '«История раздач» под столом — все раздачи этого вечера, новые сверху, как в покер-румах: номер (у кулера — пометка «кулер», раздел «Стол покера»), ваши карты, ваша позиция (BTN, SB, BB, UTG… — как у мест за столом), ваш итог за раздачу со знаком плюс или минус (в фишках, а если суммы за столом в больших блайндах — в ББ) и общие карты; кто сколько взял — мельче под строкой. Ваши карты видны и в раздачах, где вы спасовали, — если телефон был за столом во время раздачи; перезагрузка посреди раздачи их не теряет. Не играли в раздаче — строка без карт и итога; у «Стола на этом телефоне» «ваших» карт нет, а карты взявшего банк без вскрытия видны в раздаче — телефон общий.',
        ] },
        { title: '«Отбор»', text: [
        `«Отбор» над списком — найти нужные раздачи, как в покер-румах; он свёрнут, и список — как обычно. Раскройте: «Сортировка» — новые, старые, по выигрышу, по проигрышу или по банку; отбор — «Итог» (в плюс или в минус), «Моя рука» — диапазоном, как в чартах (например, ${v.trainerExample}; у омахи и своих игр с другим числом карт этого поля нет), «Позиция», до какой улицы дошла раздача (префлоп, флоп, тёрн, ривер, а если до него доходили — и «Пятый круг» своей игры) и было ли «Вскрытие». Все раздачи — одной игры без общих карт: улицы названы её словами — «До обмена» и «После обмена» в дро, ${v.ownStudStreet} в стаде; игры разные — словами холдема, а раздачу дро или стада отбирает круг с тем же номером: «Флоп» — это второй круг торгов. Отборы сочетаются. Над списком — сколько раздач найдено из всех и «Сбросить»; ничего не подошло — «Нет раздач под отбор». Раздачу, где вас не было или итог неизвестен, отбор по итогу, руке и позиции не берёт; при живых картах нет улиц и вскрытия. Свернули «Отбор» — список снова весь, а выбор помнится, пока открыта история; на телефон и в копию он не пишется. Работает и в «Прошлых вечерах», и в раздачах из карточки игрока.`,
        ] },
        { title: 'Раздача целиком', text: [
        'Коснитесь раздачи — она целиком: игра, блайнды и время начала стола; места с позициями и стеками в начале; «Вам сдано» — ваши карты; улицы по порядку — карты стола, банк в начале улицы и ходы; вскрытие — открытые и показанные карты, комбинации, у победителя — пять карт; «Шансы на ва-банке», если был ва-банк до ривера; банки и кто их взял; ваш итог за раздачу. «Текстом» — та же раздача текстом, как в файле «Выгрузить» («Скрыть текст» — свернуть), и «Скопировать» — например, чтобы отправить её в чат или ИИ на разбор. В «Прошлых вечерах» и в раздаче из карточки игрока у холдема с картами на телефонах над «Текстом» есть ещё «В калькулятор» — раздача открывается в калькуляторе тренажёра с вашими картами, бордом и показанными картами соперников (раздел «Калькулятор»); под столом этой кнопки нет — уход со стола рвёт связь, а с таймером ход истечёт за вас; у омахи, шорт-дека и живых карт — тоже нет. «← Все раздачи» — назад к списку, «Закрыть» — убрать историю.',
        'Взял банк без вскрытия или сбросил и не показал — свои карты в истории видите только вы; показали одну или обе — их видят все, в блоке «Вскрытие» (если до вскрытия не дошло — «Показали»). Чужих карт сбросивших, которые не показали, нет и здесь. При живых картах — без карт: стеки, ходы и банки.',
        ] },
        { title: 'Где хранится история', text: [
        'Историю хранит сервер комнаты, поэтому она полная у всех — и у вошедшего позже, и после перезагрузки или сна телефона; нет связи — история придёт, когда связь вернётся, игра при этом идёт. Историю можно открыть и во время раздачи — кнопки хода внизу остаются на месте. «Закончить игру» или сутки без ходов — история стирается вместе с комнатой, а копия раздач на телефонах остаётся; ведущий выбрал «Не сохранять» — стираются и копии (раздел «Конец игры и связь»). У «Стола на этом телефоне» история хранится на телефоне вместе со столом и стирается с ним.',
        ] },
        { title: '«Прошлые вечера»', text: [
        '«Прошлые вечера» внизу экрана «Играть» — копия раздач на вашем телефоне: она остаётся и после того, как комната закрылась, — кроме игры, которую ведущий закончил без записи («Не сохранять»): её раздачи стираются у всех. Пока вы за онлайн-столом, каждая законченная раздача сама записывается на телефон — ровно то, что вы видели в «Истории раздач» (чужие карты, которые не показали, сюда не попадают). Вошли позже или перезагрузили телефон — после входа копия дополняется недостающими раздачами, одна раздача дважды не записывается. Копию держит каждый телефон за столом, не только ведущий. У «Стола на этом телефоне» раздачи попадают сюда по «Закончить игру»; «Удалить стол» — не попадают. Игра против ботов пишется сюда по ходу, каждой раздачей, — вечер «Против ботов».',
        ] },
        { title: '«Итог вечера»', text: [
        'Строка на вечер — дата, стол («Стол» и код комнаты, «Стол на телефоне» или «Против ботов»), сколько раздач и ваш итог за вечер в фишках со знаком плюс или минус; вас за столом не было или телефон был общим — без итога. Коснитесь — наверху «Итог вечера»: каждый, кто сидел за столом (вы, боты, игроки комнаты, и ушедшие с середины), — сколько раздач сыграл и итог в фишках и в больших блайндах; выигравшие сверху, ваша строка — жирно, с пометкой «(вы)» (за столом с ботами вы и так «Вы»). Под таблицей — сходится ли: «Сходится:», а за ним выигранное с плюсом и столько же проигранного с минусом — сумма итогов ноль. Итог — сумма итогов за раздачу, тех же, что в строках раздач. При живых картах в турнире блайнды не записаны — такие раздачи в итог не входят, под таблицей сказано сколько. Ниже — список раздач, коснитесь раздачи — она целиком, «← Вечера» — назад.',
        ] },
        { title: 'Удаление и копия данных', text: [
        '«Удалить» у вечера (с вопросом) стирает его раздачи с телефона; удалить разом все вечера против ботов или все прошлые вечера — в «Настройках», «Копия данных». В приватном режиме браузера копия не пишется — за столом об этом одно предупреждение, игра идёт. Раздачи входят в файл-копию в «Настройках» и восстанавливаются из неё вместе с играми — или синхронизация переносит их на другие устройства сама (раздел «Синхронизация»).',
        ] },
        { title: '«Отчёт сессии»', text: [
        'Под «Итогом вечера» — «Отчёт сессии», как в покер-румах, — только ваш: вас за столом не было или телефон был общим («Стол на телефоне») — отчёта нет. «Лучшие раздачи» и «Худшие раздачи» — до трёх раздач вечера, где вы больше всего выиграли и проиграли, в больших блайндах той раздачи и в фишках; при равном итоге выше — более поздняя. Коснитесь — раздача откроется целиком. «Премиум» — только в холдеме с картами на телефонах: сколько раз до флопа вам пришли AA, KK, QQ, JJ или AK (одномастные и разномастные) из раздач, где ваши карты записаны, и сколько больших блайндов дали эти раздачи; в омахе, шорт-деке, своих играх и при живых картах этой строки нет. Ниже — график: как шёл ваш итог по ходу вечера, в больших блайндах, раздача за раздачей; пунктир — ноль, выше него — в плюсе. Под графиком — итог вечера в bb на сто раздач (больших блайндов на сто раздач, тем же счётом, что HUD), сколько раздач и итог в ББ. В турнире у каждой раздачи свой большой блайнд — он и берётся. Раздач меньше десяти — вместо графика «мало раздач для графика». При живых картах в турнире блайнды не записаны — такие раздачи в отчёт не входят. За столом с ботами тот же отчёт по идущему вечеру — кнопкой «Отчёт сессии» рядом с «История раздач».',
        ] },
        { title: '«Выгрузить»', text: [
        '«Выгрузить» у открытого вечера отдаёт браузеру текстовый файл с его раздачами по порядку — в формате истории покер-румов, его читают покерные трекеры (например, PokerTracker), а ещё его можно отдать ИИ на разбор. У каждой раздачи — шапка (номер, игра, блайнды, дата начала вечера), места и стеки, ваши карты, ходы по улицам, общие карты и итог. Ваши карты видны и в раздачах, где вы спасовали, если телефон был за столом во время раздачи; чужие — только вскрытые и показанные. При живых картах карт в файле нет — только места, ходы и банки. «Выгрузить все» под списком вечеров — один файл со всеми вечерами по порядку; вечеров нет — нет и кнопки. Гости и постоянные в файле — под своими именами.',
        ] },
      ],
    },
    {
      id: 'holdem',
      title: 'Холдем, омаха, шорт-дек',
      about: 'Какой покер за столом: холдем, омаха или шорт-дек — и при живых картах, и на телефонах. У холдема и омахи свой выбор лимита ставок.',
      steps: [
        'В форме комнаты или стола на этом телефоне выберите «Покер»: «Холдем» (сначала), «Омаха» или «Шорт-дек».',
        'У холдема и омахи выберите «Лимит»: у холдема — «Без лимита» (сначала) или «Фикс-лимит», у омахи — «Пот-лимит» (сначала), «Без лимита» или «Фикс-лимит».',
        'Под выбранной игрой — строка с её лимитом; за столом игра и лимит — в строке над столом, у холдема без лимита — без подписи.',
        'В конце строки над столом — «ⓘ»: касание строки открывает правила игры — чем она отличается от холдема.',
      ],
      example: 'Пятница у Бори: Боря создаёт комнату — «Покер»: «Омаха», «Лимит»: «Пот-лимит»; над столом у всех — «Омаха, пот-лимит». У Ани четыре карты, на столе четыре червы, а у неё в руке одна черва — флеша нет: рука — ровно две свои и три со стола. Вера хочет поставить весь стек — программа даст повысить не больше банка.',
      more: [
        { title: 'Выбор игры и лимита', text: [
        '«Покер» при создании комнаты и стола на этом телефоне — «Холдем» (сначала), «Омаха» или «Шорт-дек», и при живых картах, и на телефонах. Холдем — две карты; у него есть «Лимит»: «Без лимита» (сначала) или «Фикс-лимит». Омаха — четыре карты на руках, рука — ровно две свои и три со стола (одной своей карты к четырём общим мало), стол — как в холдеме; при картах на телефонах банк уходит по этому правилу сам. У омахи есть «Лимит»: «Пот-лимит» (сначала), «Без лимита» или «Фикс-лимит». Под выбранной игрой — строка с её лимитом.',
        ] },
        { title: 'Пот-лимит', text: [
        'Пот-лимит — повысить можно не больше, чем на «пот»: уравнять и сверху весь банк вместе со ставками на столе и своим коллом; больше программа не даст. Минимальный рейз и олл-ин меньше минимума — как в без-лимите.',
        ] },
        { title: 'Фикс-лимит', text: [
        'Фикс-лимит — ставка и повышение ровно фиксированной суммой: до флопа и на флопе — большой блайнд, на тёрне и ривере — два больших блайнда; за круг — ставка и три повышения, вдвоём — без потолка (подробно — в разделе «Свои игры»); в турнире ставки растут вместе с блайндами уровня. Лимит считает программа и при живых картах — у стола на этом телефоне тоже. Над столом — «Омаха, пот-лимит», «Омаха, без лимита», «Омаха, фикс-лимит» или «Холдем, фикс-лимит» (у холдема без лимита — без подписи); в истории раздач — «фикс-лимит», в выгрузке для трекеров — «Limit», под карточкой «Быстрая комната» — «Холдем фикс-лимит». Фикс-лимит у холдема и омахи — новая версия приложения: старая за стол не пустит, а копию с «Быстрой комнатой» в фикс-лимите не откроет — скажет обновить приложение.',
        ] },
        { title: 'Шорт-дек', text: [
        'Шорт-дек — колода из тридцати шести карт, без двоек–пятёрок; две карты на руках, ставки без лимита, стол — как в холдеме. Флеш в нём старше фулл-хауса, а туз с шестёркой, семёркой, восьмёркой и девяткой — младший стрит; тройка старше стрита, как в правилах Triton и крупных покер-румов. При картах на телефонах колоду тасует и банк отдаёт по этим правилам программа; при живых — только подпись игры. Над столом — «Шорт-дек».',
        ] },
        { title: 'Правила за столом', text: [
        'У омахи, шорт-дека и холдема с фикс-лимитом в конце строки над столом — «ⓘ»: касание строки открывает их правила — чем игра отличается от холдема (подробно — в разделе «Свои игры»).',
        ] },
      ],
    },
    {
      id: 'own-games',
      title: 'Свои игры',
      about: 'Свои варианты покера: с общими картами, без них или стад, сколько карт на руках и сколько открытых, круги торгов, борды, лимит, кто берёт банк — старшая рука, младшая или пополам, открытие, сброс и обмен карт. Заводит ведущий в «Настройках»; играются в комнате с картами на телефонах.',
      steps: [
        '«Настройки» → «Покер онлайн и стол» → карточка «Свои игры» → «Добавить игру».',
        'Коснитесь игры в «Готовых играх» — поля заполнятся сами — или заполните их: название, «Какая игра» — с общими картами, без них, с обменом или стад, карты на руках, колода, карты стола по кругам или «Кругов торгов», «Лимит».',
        'По желанию — открытые карты, «Карта стола с руками», круг без карт, «Бордов», «Кто берёт банк», «Хай/лоу», «Открыть свои карты» или «Сбросить карты»; под полями — «За столом — до N игроков».',
        '«Сохранить» — игра в списке; касание её строки — правка, там же «Удалить».',
        'В форме «Новая комната» при картах «На телефонах» выберите её в поле «Покер» — или отметьте «Батон предлагает игру перед раздачей» (раздел «Микс»).',
      ],
      example: `Пятница у Бори: Боря открывает «Добавить игру» и в ряду «Готовые игры» касается ${v.ownPresetName} — поля заполнены, под рядом описание. Название он меняет на «Пятничная» и жмёт «Сохранить»; в списке у неё строка ${v.ownLineExample}. Вечером он создаёт комнату с картами «На телефонах» и в поле «Покер» выбирает «Пятничная»: над столом у всех её название, а касание строки над столом открывает «Правила:» — первая строка там описание готовой, ведь поля Боря не менял.`,
      more: [
        { title: 'Готовые игры', text: [
        `«Готовые игры» — кнопки над полем «Название», двумя группами: «С общими картами» и «Без общих карт»; только у новой игры («Добавить игру»), у правки сохранённой их нет. Касание заполняет все поля и название — даже если что-то уже поменяли, без вопроса, — под кнопками короткое описание игры; дальше поля можно поменять, «Сохранить» — как обычно. Готовые: ${v.ownPresets}. Сохраняется она обычной своей игрой; пока все её поля как у готовой (название — любое), за столом в карточке «Правила:» первая строка — описание готовой; поменяли поле — этой строки нет.`,
        ] },
        { title: 'Какая игра: без общих карт', text: [
        `«Какая игра» — сразу под названием: «С общими картами» (сначала) — карты стола общие для всех, как в холдеме, — «Без общих карт», «Дро (обмен карт)» или «Стад» — о них ниже. Без общих карт на столе пусто, рука — лучшие пять из своих: карт на руках — от ${v.ownNoBoardHoleMin} до ${v.ownHoleMax}, а вместо карт стола — «Кругов торгов»: ${v.ownBetRounds}; первый — сразу после раздачи карт, после последнего — вскрытие. Групп, которых у такой игры нет, на экране нет: «Играть из руки», «Карта стола с руками», «Карты стола по кругам» и «Бордов»; что в них было выбрано — снимается, а карт на руках было меньше пяти — становится пять. Вернули «С общими картами» — стол снова ${v.ownBoardStart}, а название, колода, старшинство, лимит, «Хай/лоу» и «Кто берёт банк» — какими были. Сохранённая игра открывается со своим видом.`,
        `Готовая такая игра — ${v.ownNoBoardPreset}. За столом круги названы по порядку — «Первый круг», «Второй круг» и дальше, без префлопа и флопа; так же — в «Ход раздачи» и «История раздач», а в редакторе — в «Открыть свои карты» и «Сбросить карты». Со сбросом на руках должно остаться не меньше пяти карт. «Прогнать несколько раз» в такой игре не действует и шансов на ва-банке нет: открывать на стол нечего; «прогон до …» над столом не пишется, а в форме комнаты под этим полем — строка, что без общих карт прогона нет. В бомб-поте борд у неё один. В списке — строкой вида ${v.ownNoBoardLineExample}; в правилах за столом — что общих карт нет, сколько кругов торгов и что рука — лучшие пять из своих. Своя игра без общих карт или с пятью кругами торгов — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Дро: обмен карт', text: [
        `«Дро (обмен карт)» — третий вид в «Какая игра»: общих карт нет, у каждого ${v.ownDrawHole} закрытых карт (в бадуги — меньше, о нём ниже), а между кругами торгов ненужные меняют на новые из колоды. На экране остаётся только нужное дро: «Обменов» — ${v.ownDrawChoices}, под ними подпись ${v.ownDrawsHint}, «Лимит» и «Кто берёт банк». Название, лимит и кто берёт банк при переходе к дро и обратно — какими были; вернули «С общими картами» — стол снова ${v.ownBoardStart}. За столом — до ${v.ownDrawSeats} игроков. Готовые такие игры — ${v.ownDrawPresets}: в первой один обмен и ставки без лимита, банк берёт старшая рука, в остальных три обмена и фикс-лимит — две малые ставки и две большие, — а банк берёт младшая рука или бадуги. В списке — строкой вида ${v.ownDrawLineExample}.`,
        `За столом: круг торгов закрылся — меняют по очереди, первым — слева от кнопки D. Чья очередь — у того внизу полоса «Ваш обмен» с его картами: коснитесь тех, что меняете, — от нуля до всех, — и ${v.ownDrawButton}; никого не отметили — «Не менять». Остальные видят «… меняет карты» и отсчёт. Время на обмен — столько же, сколько на ход, у каждого своё; времени на ход у стола нет — ${v.ownDrawSeconds} с; не ответили — карты остаются. Сколько сменил сосед, видят все — у его места, например, ${v.ownDrawMark} или «не менял», — а какие карты, не видит никто: это главная подсказка дро. В центре стола — «Обмен», обменов несколько — ${v.ownDrawStage}. Все в олл-ине — обмены всё равно идут до последнего, потом вскрытие. Колода кончилась — замешиваются карты, сброшенные раньше, кроме карт спасовавших и тех, что игрок меняет сейчас. В бомб-поте после взноса — сразу обмен.`,
        `Круги торгов подписаны «До обмена» и «После обмена», обменов несколько — ${v.ownDrawRound} и дальше. В «Ход раздачи» и «История раздач» обмен — первой строкой круга: ${v.ownDrawMoves}; свои карты в ней видите только вы, а в «Ходе раздачи» они есть, только когда включено «Мои карты всегда открыты», — иначе там одно число. «Прогнать несколько раз» в дро не действует, шансов на ва-банке нет. Своя игра с обменом — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Бадуги', text: [
        `«Бадуги» — четвёртая кнопка в «Кто берёт банк», только у «Дро (обмен карт)»: коснулись — карт на руках становится ${v.ownBadugiHole}, выбрали другое — снова ${v.ownDrawHole}; сменили вид игры — банк берёт старшая рука. Подпись под кнопками — ${v.ownBadugiHint}. Как считать руку: ${v.ownBadugiExtra}. ${v.ownBadugiCompare}. Пар, стритов и флешей здесь нет.`,
        `Готовая такая игра — ${v.ownBadugiPreset}: три обмена, фикс-лимит. За столом — до ${v.ownBadugiSeats} игроков; меняют от нуля до всех своих карт, по очереди, как в любом дро. Под своими картами всё время написано, что собрано, — например, ${v.ownBadugiHands}. В списке — строкой вида ${v.ownBadugiLineExample}, в правилах за столом — всё, что здесь о руке. Своя игра с бадуги — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Стад', text: [
        `«Стад» — четвёртый вид в «Какая игра»: общих карт нет, свои приходят по одной между торгами, и часть из них лежит лицом — их видят все. «Карт на руках» — ${v.ownStudChoices}: в первом — ${v.ownStudSevenHint}, во втором — ${v.ownStudFiveHint}; после каждой новой карты — круг ставок. Рука — лучшие пять из своих. Ещё в редакторе — «Лимит», «Кто начинает», «Кто берёт банк» и «Хай/лоу» с порогом; остальных групп нет: карты и круги задаёт раскладка. Название, лимит, кто берёт банк и «Хай/лоу» при переходе к стаду — какими были; вернули «С общими картами» — стол снова ${v.ownBoardStart}, карт на руках столько же, все закрытые. За столом — до ${v.ownStudSeats} игроков. В списке — строкой вида ${v.ownStudLineExample}.`,
        `«Кто начинает» — ${v.ownStartChoices}. Сначала — первое: ${v.ownStudBlinds}: малый и большой блайнд, очередь по кругу, первым после раздачи новых карт — слева от кнопки; анте, если хочется, включается в форме комнаты, как для любой игры. Второе — порядок казино, о нём — следующая строка подробностей.`,
        `Готовые такие игры — ${v.ownStudPresets}. В первой банк берёт старшая рука, ставки — фикс-лимит; вторая — короче, одна карта закрыта, ставки без лимита; в третьей банк берёт младшая рука; в четвёртой банк пополам: старшей руке и лоу не старше восьмёрки, лоу нет — весь банк старшей.`,
        `За столом круги названы по числу карт на руках — например, ${v.ownStudStreet}. Соперник спасовал — его открытые карты со стола уходят: запоминайте, что уже вышло. В «Ход раздачи» и «История раздач» у каждой улицы — кому какая карта пришла, потом ходы; свои закрытые в «Ходе раздачи» — рубашкой, пока не держите на них палец (или не включили «Мои карты всегда открыты»). Все в олл-ине — остальные карты приходят сразу, потом вскрытие. «Прогнать несколько раз» в стаде не действует, шансов на ва-банке нет. Своя игра со стадом — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Стад как в казино: bring-in', text: [
        `Bring-in (бринг-ин) — обязательная первая ставка: блайндов нет, все ставят анте, а раздачу обязан начать тот, у кого младшая открытая карта, а если банк берёт младшая рука, как в Razz, — у кого старшая. Включается кнопкой «Bring-in, как в казино» в группе «Кто начинает». Только с фикс-лимитом: лимит другой — кнопка неактивна, а пока она выбрана — неактивны другие лимиты; почему — написано под группами. Сменили вид игры — снова от кнопки. Готовые стады — от кнопки; включили bring-in — игра уже ваша, описания готовой в правилах за столом нет. В списке — строкой вида ${v.ownBringInLineExample}.`,
        `Пример — стол с блайндами ${v.ownBringInBlinds}. Каждый ставит анте ${v.ownBringInAnte}: своего анте у стола нет — это пятая часть большого блайнда. Сдали первые карты: у Ани открыта двойка, младшая из всех, — у неё внизу только ${v.ownBringInButtons}, без «Пас» и «Чек». Первая кнопка — bring-in, он равен малому блайнду, вторая — сразу полная ставка, она равна большому. Аня ставит bring-in; Боре остаётся уравнять его, поставить полную ставку или спасовать, после полной ставки — рейзы, как в любом фикс-лимите. Карты равны — начинает младшая масть: трефы, за ними бубны, черви и пики. Фишек не больше bring-in — кнопка одна, ${v.ownBringInShort}. Время вышло — bring-in ставится сам; «Чек/пас» и «Колл любой» за того, кто обязан начать, не срабатывают.`,
        `На следующих улицах первым говорит тот, у кого лучше открытые карты: пара — раньше туза; равны — кто раньше по кругу от кнопки D. Если банк берёт младшая рука, всё наоборот: начинает старшая открытая карта, а дальше первым — у кого открытые младше и без пары. Над столом вместо блайндов — ${v.ownBringInLine}; в турнире деньги — от блайндов уровня. У начавшего до конца круга — метка «bring-in», а подписей позиций у мест нет. «Отойду перед своим BB» и страддла за такой игрой нет: пропускали — «Вернуться в раздачи», и вы в игре со следующей раздачи. В «Ход раздачи» и «История раздач» — свои слова: bring-in, затем ставка и рейзы; отбор по позиции такие раздачи не показывает. Своя игра с bring-in — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Название, карты, колода, круги стола', text: [
        `«Свои игры» — свои варианты покера; играются только в комнате с картами на телефонах. Заводит их ведущий в «Настройках», «Покер онлайн и стол», карточка «Свои игры»: «Добавить игру» и поля кнопками, как в форме комнаты. «Название» — до ${v.ownNameMax} знаков. «Карт на руках» — от ${v.ownHoleMin} до ${v.ownHoleMax}. «Играть из руки» — «Любые» (рука — лучшие пять из своих карт и стола, как в холдеме) или «Ровно N» (ровно столько своих и остальные со стола, как в омахе); кнопка, для которой карт стола мало, неактивна. «Колода» — ${v.ownDecks}. «Старшинство» — «Обычное» или «Как в шорт-деке» (флеш старше фулл-хауса, тройка старше стрита); при ${v.ownShortDeck} сначала — как в шорт-деке, можно сменить. «Карты стола по кругам» — сколько карт открывается в каждом круге после раздачи рук, в каждом круге свои торги: в круге от нуля до ${v.ownRoundMax}, кругов до ${v.ownRoundsMax}, всего карт стола от ${v.ownBoardMin} до ${v.ownBoardMax}; сначала ${v.ownBoardStart} — флоп, тёрн и ривер; «+ круг» и «− круг» добавляют и убирают круг. «Лимит» — «Без лимита», «Пот-лимит» или «Фикс-лимит».`,
        ] },
        { title: 'Фикс-лимит', text: [
        `«Фикс-лимит» — как в покер-румах: ставка и повышение — ровно фиксированная сумма. На первой половине кругов торгов — малая ставка, она равна большому блайнду; на остальных — большая, вдвое больше. Например, ${v.ownFixedExample}. За круг — ставка и не больше трёх повышений; когда в раздаче остались двое — без потолка. Страддл считается первым повышением: после него рейз — ещё на одну малую ставку; рестраддла в фикс-лимите нет — только страддл UTG.Фишек меньше, чем на ставку, — олл-ин можно всегда; он не считается повышением. За столом вместо ползунка — одна кнопка «Ставка N» или «Рейз до N» (фишек меньше — «Олл-ин N»), под кнопками строка «Фикс-лимит: ещё …», сколько повышений осталось, «Потолок: повышать больше нельзя» — тогда кнопки рейза нет — или «Вдвоём — без потолка». В правилах за столом — строка о фикс-лимите; над столом, в истории и под карточкой «Быстрая комната» — «фикс-лимит»; в выгрузке для трекеров — «Limit», в скобках — ставки, например ${v.ownFixedStakes}, а не блайнды. Своя игра с фикс-лимитом — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Из них открытых', text: [
        `«Из них открытых» — сколько из карт на руках сдаются в открытую: от нуля (сначала, все закрытые) до числа карт на руках без одной — хотя бы одна карта закрытая. Например, три карты, из них одна открытая: две видите только вы, третью — все за столом; торги — как обычно. Сначала всем по кругу сдаются закрытые, затем открытые. В списке игра с открытыми — строкой вида ${v.ownOpenLineExample}. За столом у соперника открытые карты лежат лицом, закрытые — рубашкой. У себя открытая карта видна всегда, даже когда свои закрыты и нужно держать палец, и обведена рамкой с точкой в углу — «видна всем». После раздачи и в истории открытые карты сбросивших — лицом, остальные — рубашкой; на ва-банке шансы считаются без этих карт в колоде. Взяли банк без вскрытия или сбросили — открытые уже видели все, «Показать» открывает остальные. Своя игра с открытыми — новая версия приложения: на телефоне со старой версией за стол не пустит, скажет обновить приложение.`,
        ] },
        { title: 'Карта стола с руками', text: [
        `«Карта стола с руками» — ${v.ownPreBoardChoices} (сначала — нет), как в «Куршевеле»: одна карта стола сдаётся сразу после рук и лежит открытой до первых торгов — все видят её, когда решают на первом круге. Дальше круги стола — по полю «Карты стола по кругам»; карта с руками считается в общем числе карт стола (от ${v.ownBoardMin} до ${v.ownBoardMax}), в «Ровно N» и в числе мест — поэтому при кругах ${v.ownBoardStart} сначала уберите карту из первого круга; иначе под кругами строка почему. За столом карта лежит на столе с начала раздачи, в «Ход раздачи» и в «История раздач» — у круга «Префлоп»; в выгрузке для трекеров — строкой «Board dealt with hole cards» до ходов первого круга; шансы на ва-банке до флопа считают её известной. В списке — строкой вида ${v.ownPreBoardLineExample}.`,
        ] },
        { title: 'Круг торгов без карт', text: [
        `${v.ownNoCardsButton} в круге стола — круг торгов без новых карт: под кнопкой подпись ${v.ownNoCardsLabel}, под полем — ${v.ownRoundsHint}. Например, холдем с паузой — круги ${v.ownNoCardsExample}: после флопа ещё круг торгов, а карт на столе не прибавляется, затем сразу две карты. Кругов торгов — не больше пяти: первый, до карт стола, и до четырёх кругов стола; карт стола — от ${v.ownBoardMin} до ${v.ownBoardMax}, круг без карт их не прибавляет. «+ круг» доступен, пока кругов стола меньше четырёх, и при полном столе — тогда новый круг без карт: например, стол как в холдеме и ещё одни торги после ривера. За столом круг без карт подписан ${v.ownNoCardsStage} или ${v.ownFifthStage}, в «Ход раздачи» и «История раздач» — ${v.ownNoCardsStreet}; раздача кончилась раньше (все сбросили) — этого круга там нет, а после ва-банка он есть, без ходов. В правилах за столом — словами: после флопа торги без новых карт, затем две карты; в списке — строкой вида ${v.ownNoCardsLineExample}. Своя игра с кругом без карт — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Кто берёт банк: лоуболл', text: [
        `«Кто берёт банк» — группа под полем «Лимит»: ${v.ownWinChoices}; сначала — старшая. У дро есть и четвёртая — «Бадуги», о ней выше. Младшая — это лоуболл, покер наоборот: весь банк берёт одна, младшая рука. Этим он отличается от «Хай/лоу»: там банк делится пополам между старшей рукой и лоу, а лоу бывает не у всех — у него есть квалификатор; в лоуболле старшая рука не получает ничего, а порога нет — если пары у всех, банк берёт младшая пара. Шкалы две, и подпись под группой говорит, какая рука лучшая. ${v.ownLowball27Hint}. ${v.ownLowballA5Hint}. «Ровно N» из руки — и здесь: ровно столько своих, остальные со стола.`,
        `Выбрана младшая — неактивны «Хай/лоу», колода ${v.ownShortDeck} и старшинство «Как в шорт-деке»; включено любое из них — неактивна младшая. Почему — написано под каждой группой; само при этом ничего не выключается. Готовые такие игры — ${v.ownLowballPresets}. В списке — строкой вида ${v.ownLowballLineExample}, в правилах за столом — та же подпись, что под группой. За столом рука без пары, стрита и флеша подписана «Лоу» и пятью картами от старшей, остальные — обычным названием. Шансов на ва-банке, кулера и особых рук в лоуболле нет: они считают старшую руку. Своя игра с лоуболлом — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Хай/лоу и квалификатор', text: [
        `«Хай/лоу» — галочка под группой «Кто берёт банк»: каждый банк, и побочный, делится пополам — половина лучшей старшей руке, половина лучшему лоу. Под галочкой, пока она стоит, — «Лоу — до какой карты»: ${v.ownLowChoices} (сначала — восьмёрка, как было) — квалификатор, до какой карты лоу: при восьмёрке — пять карт разных рангов не старше восьмёрки, при семёрке — не старше семёрки, при девятке — не старше девятки; при «Без» порога нет — годятся любые пять карт разных рангов, но пары в лоу по-прежнему не идут. Подпись под полем говорит, что берёт лоу при выбранном. В списке квалификатор не восьмёрка — в строке, например ${v.ownPreBoardLineExample}, или «хай/лоу без квалиф.»; в правилах за столом — словами: лоу девятка или ниже, лоу без порога. Сняли галочку — квалификатор снова восьмёрка. Лоу при восьмёрке — пять карт разных рангов не старше восьмёрки; туз в нём младший, стриты и флеши не мешают; сравнивают от старшей карты вниз, меньше — лучше: лучший лоу — от пятёрки до туза, а лоу до семёрки лучше любого до восьмёрки. «Ровно N» из руки — и для лоу: ровно столько своих и остальные со стола, а карты для лоу выбираются отдельно от старшей руки. Лоу ни у кого нет — весь банк старшей руке; одинаковый лоу у двоих — младшая половина пополам; нечётная фишка — старшей половине. Прогнали несколько раз — банк сначала делится по бордам, затем доля каждого борда — пополам. Только с полной колодой: при ${v.ownShortDeck} галочка неактивна; неактивна она и когда банк берёт младшая рука. В списке — строкой вида ${v.ownHiLoLineExample}, над столом и в истории — «…, хай/лоу». За столом у своей руки — и лоу: старшая рука, через точку — «лоу» и его карты от старшей. В итоге раздачи и в истории у каждого банка — кто взял хай и кто лоу, с их руками; лоу нет — «Лоу нет — весь банк хаю»; оба у одних и тех же — «… — весь банк: хай и лоу». У мест — и старшая рука, и лоу. Шансов на ва-банке в хай/лоу нет. Своя игра хай/лоу — новая версия приложения: старая за стол не пустит; с квалификатором не восьмёрка или с картой стола с руками — ещё новее, и копию с такой игрой старое приложение не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Бордов', text: [
        `«Бордов» — поле под «Карты стола по кругам»: ${v.ownBoardsChoices} (сначала — один, как обычно), подпись под ним — ${v.ownBoardsHint}. Бордов несколько — каждый круг стола кладёт свои карты на каждый борд, торги — одни на все борды; рука игрока — своя на каждом борде. На вскрытии у каждого борда свой победитель, а каждый банк, и побочный тоже, делится поровну между бордами; нечётная фишка — как при ничьей. С «Хай/лоу» доля каждого борда — ещё пополам. Карт стола уходит на каждый борд, поэтому мест меньше: число под полями пересчитывается — например, у омахи на пять карт с тремя бордами ${v.ownBoardsSeatsExample}; кнопка, при которой за стол не сядут и двое, неактивна. Прогона в такой игре нет: «Прогнать несколько раз» на неё не действует, «прогон до …» над столом не пишется, а в форме комнаты под этим полем — строка, что в игре с несколькими бордами прогона нет; в «Миксе» другие игры комнаты прогоняются как обычно. За столом во время раздачи борды лежат друг под другом, подписанные ${v.ownBoardsTags}, карты мельче обычного, чтобы пять бордов вошли и на узком телефоне; улица — в строке над столом. У своих карт рука — по каждому борду, коротко, строкой на борд: ${v.ownBoardsHandExample}. После раздачи под каждым бордом — кто на нём взял и с чем. В «Ход раздачи» и «История раздач» у каждого круга — карты каждого борда; в выгрузке для трекеров — «FIRST FLOP», «SECOND FLOP» и так до пятого, без строки о прогоне. Кулера, особых рук и шансов на ва-банке у такой раздачи нет. В списке — строкой вида ${v.ownBoardsLineExample}, в правилах за столом — ${v.ownBoardsRule}. Своя игра с бордами — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Открыть свои карты', text: [
        `«Открыть свои карты» — поле под «Хай/лоу», в нём два независимых выбора, можно оба сразу. «Обязательно — после круга»: «Нет» (сначала) или номер круга торгов, после которого каждый, кто в раздаче, открывает свои закрытые карты, — под номером круг словами, как за столом (префлоп, флоп, тёрн, а без общих карт — первый круг, второй круг); после последнего круга открывать незачем — там вскрытие. Выбрали круг — «По сколько карт»: от одной до числа закрытых на руках. Подпись под полем говорит, что будет, например ${v.ownRevealHint}. За столом торги этого круга закрылись — у всех, кто в раздаче, внизу полоса ${v.ownPickLine} с их картами и отсчётом ${v.ownRevealSeconds} с: коснитесь закрытой и «Готово»; у остальных — «Игроки открывают карты». Ответили все или вышло время — следующий круг; кто не выбрал — у него открываются первые закрытые по порядку. Все в олл-ине и торгов дальше нет — паузы нет, сразу первые по порядку. «По желанию — в свой ход» — галочка, подпись — ${v.ownFlipAnyHint}. За столом в свой ход, пока не сходили, над кнопками хода — «Открыть карту»: коснитесь, затем своей закрытой карты — вопрос ${v.ownFlipConfirm}; «ОК» — карта открыта всем, ход по-прежнему ваш, время на ход не сбрасывается и запас не тратится. Открыть можно и несколько — по одной; в чужой ход кнопки нет. Так можно показать сильную карту, чтобы соперники сбросили, — или слабую, чтобы заплатили. Открытые карты у соперника лежат лицом, у себя — с рамкой «видна всем», как открытые по описанию. В «Ход раздачи», «История раздач» и «Прошлая раздача» — строкой в круге: ${v.ownFlipLine} на месте среди ходов, а обязательное — в конце круга: ${v.ownRevealLine}; HUD и выгрузка для трекеров открытий не считают. Пример — холдем с открытием: обязательно после первого круга по одной карте и по желанию; в списке — строкой вида ${v.ownRevealLineExample}, в правилах за столом — обе подписи. Своя игра с открытием — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Сбросить карты', text: [
        `«Сбросить карты» — группа под «Открыть свои карты», как в Pineapple: карт сдают больше, чем нужно, а лишние каждый, кто в раздаче, сбрасывает закрытыми посреди неё. Кнопки — «Нет» (сначала), ${v.ownDiscardChoices}: только круги этой игры, кроме последнего. Выбрали круг — под ним «Сколько карт»: сбросить можно только закрытые, а на руках должно остаться не меньше двух, при «Ровно N» — не меньше N, а в игре без общих карт — не меньше пяти. Подпись говорит, что будет, например ${v.ownDiscardHint}. Поменяли карты или круги так, что сброс больше не помещается, — он остаётся, как выбран, под группой строка почему, и «Сохранить» неактивна, пока не поправите. Вместе с «Открыть свои карты» нельзя: включено одно — другое неактивно. Готовые такие игры — Pineapple, Crazy Pineapple и Irish. В списке — строкой вида ${v.ownDiscardLineExample}, в правилах за столом — та же подпись.`,
        `За столом торги этого круга закрылись — у всех, кто в раздаче, внизу полоса ${v.ownDiscardPickLine} с их картами и отсчётом ${v.ownRevealSeconds} с: коснитесь лишней и «Сбросить»; остальным видно «Игроки сбрасывают карты». Ответили все или вышло время — раздача идёт дальше; кто не выбрал — у него уходят последние из сданных. Пропала связь — стол ждёт те же ${v.ownRevealSeconds} с: вернулись — выбираете сами. При ва-банке выбирают так же: сначала ложатся карты стола этого круга, потом все сбрасывают, и только затем открываются остальные. Что именно сбросили, не видит никто, и после раздачи тоже, — видно лишь, сколько: рубашек у соседа становится меньше, а в «Ход раздачи», «История раздач» и «Прошлая раздача» в конце круга — строка ${v.ownDiscardLine}; своя карта в ней названа только у вас, а в «Ходе раздачи» — только когда включено «Мои карты всегда открыты», иначе «вы» и число. В истории «Вам сдано» — карты, что остались; в выгрузке для трекеров — и сброшенные, а между улицами строка «discards». Шансов на ва-банке у такой игры нет. Своя игра со сбросом — новая версия приложения: старая за стол не пустит, а копию с такой игрой не откроет — скажет обновить приложение.`,
        ] },
        { title: 'Бомб-пот со своей игрой', text: [
        `Бомб-пот (раздел «Кэш и турнир») идёт и со своей игрой — это настройка стола кэша с картами «На телефонах», а не поле игры. В раздаче бомб-пота все ставят взнос, сдаются руки (и карта стола с руками, если она есть в игре), торгов до первого круга стола нет — сразу открывается он. Бордов в бомб-поте столько, сколько задано у бомб-пота, — вместо поля «Бордов» игры. Бордов должно хватить колоды на все места в каждой игре, что может идти за столом, — в выбранной своей, а с «Миксом» или «Программой вечера» — в каждой её игре; не хватает — под полями строка, на сколько бордов хватит карт, и «Создать комнату» неактивна. «Обязательно — после круга» первого и сброс после префлопа — в бомб-поте выбор карт сразу после сдачи, до первого круга стола. В карточке «Правила:» за столом — и строка бомб-пота.`,
        ] },
        { title: 'Места и список игр', text: [
        `Под полями — «За столом — до N игроков»: на сколько мест хватит колоды, когда у каждого свои карты на руках и ещё карты стола, но не больше ${v.ownSeatsMax}. Что-то не сходится — под полем строка почему, и «Сохранить» неактивна. В списке у каждой игры — название и строка вида ${v.ownLineExample}; касание — правка, там же «Удалить» (с вопросом). Своих игр на телефоне — до ${v.ownGamesMax}: помещаются все готовые и ещё свои; больше — «Добавить игру» неактивна; за одним столом — до ${v.ownTableGamesMax}. После восстановления из копии их бывает и больше: все на месте, играются и правятся, только новую не добавить, пока лишние не удалите. Свои игры — только на этом телефоне; есть в копии.`,
        ] },
        { title: 'Своя игра в комнате', text: [
        `В форме «Новая комната» и в карточке «Быстрая комната» в «Настройках» при картах «На телефонах» свои игры — в «Покере» после холдема, омахи и шорт-дека; под выбранной — её строка. В комнату уходит выбранная своя игра, а с «Миксом» — все свои, но не больше ${v.ownTableGamesMax}: выбранная и дальше по списку, — и батон может предложить любую из них. Кто за стол не вошёл — строкой под «Миксом», например ${v.ownLeftOutExample}; выберите такую игру в «Покере» — войдёт она, а не войдёт другая. Мест за столом — меньшее из ${v.roomSeats} и того, на сколько хватит карт каждой своей игры этой комнаты; меньше — в форме строка «За столом не больше N — из-за …» с названием игры. В «Программе вечера» иначе: тесную игру она пропускает (раздел «Программа вечера»). Переключили карты на «Живые» со своей игрой — выбор становится «Холдем». У стола на этом телефоне, против ботов и в казино своих игр нет. Над столом и в истории раздач своя игра — своим названием.`,
        ] },
        { title: 'Правила за столом', text: [
        `Правила своей игры видны за столом всем, и тем, кто её не придумывал: в конце строки над столом — значок «ⓘ», коснитесь строки — откроется карточка «Правила:» с названием игры — чем игра отличается от холдема, списком: сколько карт на руках и сколько из них открытых, сколько карт брать из руки, карта стола с руками, как открывается стол (а без общих карт — что их нет и сколько кругов торгов), сколько бордов, короткая колода и старшинство, пот-лимит или фикс-лимит, хай/лоу, кто берёт банк в лоуболле и бадуги и какая рука там лучшая, открыть свои карты, сброс карт, а в дро — сколько обменов, в каком порядке меняют, сколько на это времени и что будет, когда колода кончится, в стаде — раскладка и кто начинает: от кнопки с блайндами или bring-in, сколько он и что пасовать тому, кто его ставит, нельзя, — и до скольких игроков за столом. То же — у омахи, шорт-дека и холдема с фикс-лимитом, и за столом на этом телефоне и против ботов; у холдема без лимита значка нет, пока за столом нет бомб-пота (раздел «Кэш и турнир»): с ним в карточке — и его строка. С «Миксом» — правила игры, которая идёт сейчас. Карточка лежит поверх страницы, стол под ней работает и отсчёт хода идёт; закрывается «Закрыть», Esc на компьютере или повторным касанием строки.`,
        ] },
      ],
    },
    {
      id: 'mix',
      title: 'Микс',
      about: 'Смена игры по ходу вечера: между раздачами батон — тот, на ком кнопка D, — предлагает другую игру, стол голосует. Только при картах на телефонах, в кэше и в турнире.',
      steps: [
        'При создании комнаты под «Покером» отметьте «Батон предлагает игру перед раздачей» и выберите «Сменить игру, если против не больше …».',
        'Раздача кончилась — у батона внизу «Предложить игру»: он выбирает холдем, омаху, шорт-дек или свою игру комнаты.',
        `Остальные за ${v.mixVoteSeconds} с отвечают «За» или «Против»; не ответил — «За».`,
        'Итог — у всех: «Следующая раздача — омаха» или «Остаёмся в холдем»; новая игра — со следующей раздачи.',
      ],
      example: `Пятница у Бори: комната с «Миксом», «Сменить игру, если против не больше …» — «половины», играют холдем. Раздача кончилась, кнопка D у Веры — она жмёт «Предложить игру» и выбирает омаху. У остальных — отсчёт ${v.mixVoteSeconds} с и «За» или «Против»: Аня, Боря и Дима — «За», Гена — «Против». Против один из пяти голосовавших — у всех «Следующая раздача — омаха», и омаха держится, пока следующий батон не предложит другую игру.`,
      more: [
        { title: 'Как включить', text: [
        `«Микс» — смена игры по ходу вечера, только при картах на телефонах (и в кэше, и в турнире). При создании комнаты под «Покером» отметьте «Батон предлагает игру перед раздачей» и выберите «Сменить игру, если против не больше …» — «трети», «половины» (сначала) или «двух третей».`,
        ] },
        { title: 'Предложение батона', text: [
        `Когда раздача кончилась, за столом — строка «Игру может сменить батон — …» с его именем, а у того, на ком стоит кнопка D, внизу экрана — «Предложить игру»: коснитесь и выберите другую игру — холдем, омаху, шорт-дек или свою игру этой комнаты (раздел «Свои игры»).`,
        ] },
        { title: 'Голосование', text: [
        `У остальных, кто играет следующую раздачу, внизу — «Имя (батон) предлагает омаху», отсчёт ${v.mixVoteSeconds} с и кнопки «За» и «Против»; до конца отсчёта ответ можно сменить, не ответил — считается «За»; предложивший — тоже «За». Пока идёт отсчёт, у всех — счёт голосов: «За … · Против … · не ответили …». Ответили все или вышло время — итог у всех: «Следующая раздача — омаха», если «против» не больше выбранной доли всех голосовавших (при «половине» двое против из четырёх голосовавших — смена проходит, трое — нет), иначе — «Остаёмся в холдем».`,
        ] },
        { title: 'Новая игра и лимит', text: [
        `Новая игра — со следующей раздачи целиком: колода, число карт, сила руки, лимит, подпись над столом. Лимит у стола один — выбранный при создании: фикс-лимит действует и на холдем, и на омаху; пот-лимит — только на омаху, холдем при нём — без лимита; шорт-дек — всегда без лимита (у своей игры лимит — свой). Новая игра держится, пока следующий батон не предложит другую.`,
        ] },
        { title: 'Раздачи во время голосования', text: [
        `Одно предложение между раздачами. Пока идёт голосование, раздача не начинается — ни кнопкой, ни сама: «Следующая раздача сама» ждёт итога и начинается через свою паузу после него. Ведущий может прервать голосование — «Без смены»: игра остаётся прежней. Батон не предлагает — ведущий просто начинает раздачу. Без «Микса» игра стола не меняется — если не включена «Программа вечера».`,
        `Хотите, чтобы игры сменялись сами, без голосования, — раздел «Программа вечера». «Микс» и программа вместе не включаются: включено одно — другое в форме неактивно.`,
        ] },
      ],
    },
    {
      id: 'program',
      title: 'Программа вечера',
      about: 'Игры за столом сменяются сами, по расписанию: холдем, омаха, стады — как в казино. Набор готовый или свой, голосовать не нужно. Только в комнате с картами на телефонах, в кэше и в турнире.',
      steps: [
        `При создании комнаты отметьте «Программа вечера: игры сменяются сами» — набор уже выбран: ${v.programFirst}.`,
        'Нужно другое — нажмите другой готовый набор или поправьте список: «Выше», «Ниже», «Убрать», «Добавить игру».',
        'Выберите «Менять игру» — «По кругу», «Каждые N раздач» или «Каждые N минут» — и «Порядок».',
        '«Создать комнату» — над столом у всех строка: во что играете, сколько осталось и что дальше.',
        'Ведущий между раздачами может «Пропустить игру» или «Остаться на этой игре».',
      ],
      example: `Пятница у Бори: Боря отмечает «Программа вечера: игры сменяются сами», набор — ${v.programFirst}, «По кругу». За столом пятеро — пять раздач холдема, и строка над столом говорит «Новая игра: …»: началась омаха. На стаде все увлеклись — Боря жмёт «Остаться на этой игре», а через полчаса «Продолжить программу».`,
      more: [
        { title: 'Как включить', text: [
        `В форме «Новая комната» при картах «На телефонах» — галочка «Программа вечера: игры сменяются сами». Пока она стоит, поля «Покер» нет: игру и лимит задаёт набор; сняли — прежний выбор на месте. Программа и «Микс» (раздел «Микс») — что-то одно: включено одно — другое неактивно, само ничего не выключается. Бомб-пот, «Прогнать несколько раз», страддл и турнир с программой работают.`,
        `Те же поля — у «Быстрой комнаты» в «Настройках»: сохранили — и кнопка создаёт вечер с вашим набором одним касанием, а под ней написано, с каким, например ${v.programLines}. Набор есть и в копии.`,
        ] },
        { title: 'Готовые наборы', text: [
        `Кнопками: ${v.programSets}. Стады в них — как в казино: начинает младшая открытая карта, bring-in (раздел «Свои игры»). Заводить эти игры в «Своих играх» не нужно.`,
        ] },
        { title: 'Свой набор', text: [
        `В списке у каждой игры — лимит и на сколько игроков она рассчитана. «Выше» и «Ниже» меняют порядок, «Убрать» — убирает. «Добавить игру» открывает три списка: встроенные с каждым лимитом, игры готовых наборов и свои игры этого телефона; что уже в наборе — неактивно. Поменяли — набор называется «Свой», а готовые кнопки возвращают готовые. Игр — от ${v.programMin} до ${v.programMax}, своих и готовых вместе — до ${v.ownTableGamesMax}.`,
        `Поправили свою игру в «Своих играх» — в новую комнату уйдёт поправленная. Удалили — она выпадет из набора «Быстрой комнаты», и форма скажет: ${v.programGone}. Осталось меньше двух игр — комната создастся с обычной игрой, и строка под кнопкой предупредит заранее.`,
        ] },
        { title: 'Когда сменяются игры', text: [
        `«По кругу» (сначала) — столько раздач, скольких сдали в первой раздаче игры. «Каждые N раздач» — сначала ${v.programHands}, до ${v.programHandsMax}. «Каждые N минут» — сначала ${v.programMinutes}, от ${v.programMinutesMin} до ${v.programMinutesMax}: игра сменится после раздачи, на которой вышло время, а в «Перерыв» время стоит. «Порядок» — «По списку» (сначала) или «Случайный»: каждый проход набора — в новом порядке.`,
        ] },
        { title: 'Почему игра пропущена', text: [
        `Стады и игры с обменом — на меньшее число игроков. Сядет больше — такую игру программа пропустит и сразу возьмёт следующую, а в новом проходе проверит снова; за столом об этом — подпись. В форме видно заранее: ${v.programSeats}. Если тесные все игры набора, мест за столом — сколько у самой вместительной.`,
        ] },
        { title: 'Что делает ведущий', text: [
        '«Пропустить игру» — между раздачами следующая игра начинается сразу, во время раздачи кнопка в карточке «Ведущий» — отметка: игра сменится после этой раздачи, второе касание снимает. «Остаться на этой игре» — игра держится, пока ведущий не нажмёт «Продолжить программу». Сам набор за столом не меняется — для другого создайте новую комнату.',
        ] },
      ],
    },
    {
      id: 'runs',
      title: 'Прогнать несколько раз',
      about: 'Как в покер-румах: все, кто остался в раздаче, в олл-ине до ривера — оставшиеся карты стола можно раздать два или три раза, банк делится по бордам. Только при картах на телефонах.',
      steps: [
        'При создании комнаты выберите «Прогнать несколько раз»: «Нет» (сначала), «До двух» или «До трёх».',
        `Все, кто остался в раздаче, в олл-ине до ривера — у каждого внизу «Сколько раз прогнать?» и отсчёт ${v.runVoteSeconds} с.`,
        'Выберите, сколько раз; не ответил — один раз. Раздают наименьшее из выбранного.',
        'На столе — борды друг под другом, под каждым — кто на нём взял и с чем; каждый банк делится поровну по бордам.',
      ],
      example: `Пятница у Бори, комната с «До двух». Аня и Вера в олл-ине на флопе — у обеих «Сколько раз прогнать?», обе выбирают два. Тёрн и ривер раздаются дважды: первый борд берёт Аня, второй — Вера, банк — пополам. Выбери Вера один — раздали бы один борд сразу.`,
      more: [
        { title: 'Как включить', text: [
        `«Прогнать несколько раз» — как в покер-румах, только при картах на телефонах (и в кэше, и в турнире). При создании комнаты выберите «Нет» (сначала), «До двух» или «До трёх»; что выбрано, видно в строке над столом — «прогон до двух раз» (в игре, где прогона нет, — не пишется).`,
        ] },
        { title: 'Сколько раз прогнать', text: [
        `Когда все, кто остался в раздаче, в олл-ине до ривера, программа не досдаёт карты сразу: у каждого из них внизу — «Сколько раз прогнать?», отсчёт ${v.runVoteSeconds} с и кнопки с числом раз — один, два (и три, если разрешено до трёх); до конца отсчёта выбор можно сменить, не ответил — один раз. Раздают наименьшее из выбранного: кто-то выбрал один раз — один борд сразу. У остальных за столом — кто выбирает.`,
        ] },
        { title: 'Борды и делёж', text: [
        `Прогон дважды — оставшиеся карты стола раздаются два раза, на столе два борда друг под другом, под каждым — кто на нём взял и с чем; каждый банк, и побочный тоже, делится пополам по бордам, нечётная фишка — как при ничьей: первому по кругу от кнопки из взявших этот банк. Трижды — три борда, банк на три части.`,
        ] },
        { title: 'История и турнир', text: [
        `«Прошлая раздача», «История раздач» и «Выгрузить» показывают все борды. В турнире проиграл все борды — выбыл; выиграл хоть один — остаётся с выигранной частью.`,
        ] },
        { title: 'Когда прогона нет', text: [
        `Олл-ин на ривере — выбора нет; один в олл-ине, а другие ещё могут ставить, — торги идут, выбор — когда они закончатся. HUD считает такую раздачу один раз. При живых картах, против ботов и в своей игре с несколькими бордами или без общих карт (раздел «Свои игры») прогона нет.`,
        ] },
      ],
    },
    {
      id: 'timing',
      title: 'Время на ход, раздача сама, звук и анимация',
      about: 'Темп стола: сколько секунд на ход и запас сверх него, начинается ли новая раздача сама, а ещё звук, когда стол ждёт вас, и анимация карт.',
      steps: [
        'Ведущий при создании комнаты выбирает «Время на ход», «Запас времени» и «Следующая раздача сама»; между раздачами меняет их в «Настройках стола».',
        'Ваш ход — над кнопками секунды; время вышло — программа сама делает чек, если можно, иначе пас, а если в стаде вы обязаны начать — ставит bring-in.',
        'Кончилось время на ход — пошёл ваш запас, если он есть.',
        'Звук хода и «Анимация карт» выключаются в «Настройках», «За столом», на этом устройстве.',
      ],
      example: `Пятница у Бори, комната: Боря ставит ход ${v.tipTurn} с и запас ${v.tipBank} с — совет для вечера — и «Следующая раздача сама» — «Быстро». Вера задумалась на ривере: ${v.tipTurn} с прошли, у её места пошёл запас другим цветом; она уравнивает, и из запаса уходит потраченное. Банк раздан — через паузу новая раздача начинается сама, без Бори.`,
      more: [
        { title: '«Время на ход»', text: [
        `«Время на ход» — «Выкл» или ${v.turnPresets} с, «Своё» — от ${v.turnMin} до ${v.turnMax} с. Пока идёт ход, у места того, чей ход, в полосе «Ждём хода» и над своими кнопками — сколько секунд осталось. Время вышло — программа сама делает за игрока чек, если можно, иначе пас, а в стаде с bring-in за того, кто обязан начать, ставит bring-in; в «Ходах» прошлой раздачи — «время вышло». Так ${v.sitOutAfter} раза подряд — игрок «пропускает раздачи»; вернуться — его кнопкой «Вернуться в раздачи» (раздачи без него шли — «Поставить BB и играть» или «Ждать свой BB», раздел «Комната покера»). В турнире он «отошёл»: его по-прежнему сдают, блайнды и анте с него, а в его ход программа сразу делает то же самое, не дожидаясь таймера; вернуться — «Вернуться». Срок ведёт сервер: ход истекает вовремя, даже когда ведущий вне сети, а телефон игрока спит; отсчёт на экране не зависит от часов телефона.`,
        ] },
        { title: '«Запас времени»', text: [
        `«Запас времени» — как таймбанк в покер-румах, только в комнате и только вместе со временем на ход: «Выкл» (сначала) или ${v.timeBankPresets} с на каждого игрока на весь вечер. Кончилось время на ход — сам пошёл ваш запас: у места вместо секунд — «запас N с» другим цветом, над кнопками — «Ваш ход · запас N с». Сходили — из запаса уходит потраченное, следующий ход — снова с полного времени на ход; кончился и запас — ход за вас делает программа, как без него. Пока запас не тратится, он виден только вам — над кнопками: «Ваш ход · ${v.tipTurn} с · запас ${v.tipBank} с»; чужой не виден. Каждые ${v.timeBankEvery} раздач стола всем за столом +${v.timeBankAdd} с, но не больше ${v.timeBankMax} с. Вне сети запас не тратится — ход истекает по времени на ход. «Перерыв» его останавливает: потраченное до перерыва уходит, после «Продолжить» — снова полное время на ход, затем остаток запаса. Новый за столом садится с начальным запасом; ведущий сменил запас в «Настройках стола» — у всех снова начальный. Совет для вечера — ход ${v.tipTurn} с и запас ${v.tipBank} с: короткий ход держит темп, запас даёт подумать в важной раздаче.`,
        ] },
        { title: 'Звук хода', text: [
        'В комнате, когда наступает ваш ход или стол ждёт вашего выбора, телефон даёт знак — короткий звук и вибрацию (на iPhone — только звук). Выбор — это ваша очередь менять карты, сброс, открытие своих карт, «Сколько раз прогнать?» и сделка в турнире, которую предложил другой. Знак — один на каждый ход и каждый выбор; ждут не вас или вы уже ответили — его нет. Звук выключается в «Настройках», «За столом», на этом устройстве — сразу и для хода, и для выбора; вибрация остаётся.',
        ] },
        { title: 'Анимация карт', text: [
        `Анимация карт: когда карты раздаёт программа (комната, «Против ботов», казино-стол), новая раздача прилетает к местам из центра стола по одной, по кругу с места после кнопки, как сдаёт дилер, — вся раздача не дольше ${v.dealSeconds} с; ваши карты прилетают рубашкой. Флоп выкладывается по одной карте, тёрн и ривер — каждая своей короткой анимацией, улица — не дольше ${v.streetSeconds} с. На казино-столе карты открывающегося стола переворачиваются по одной (раздел «Казино»). Анимация ничего не ждёт: кнопки хода, ползунок и таймер работают сразу, а бот или игрок, успевший сходить, просто ходит. Открыли или обновили страницу, вернулись после обрыва связи или на вкладку — карты уже лежат, анимация не повторяется. При живых картах карт на экране нет — и анимации нет.`,
        ] },
        { title: 'Кулер и особые руки', text: [
        `«Кулер!» (раздел «Стол покера») — тоже анимация: всплывает раз на раздачу, когда она кончилась на глазах, после последней карты стола, — у мест и крупно в центре стола, около четырёх секунд; при открытии страницы и возврате на вкладку — нет. Особые руки — такая же анимация. До флопа в холдеме пришли тузы, короли или туз-король — на секунду-полторы ваше место подсвечивается и над картами — скромная надпись: «Карманные тузы», «Карманные короли», «Туз-король одной масти» или «Туз-король»; только у вас на телефоне, у других — ничего, иначе выдало бы ваши карты; у «Стола на этом телефоне» — нет: экран видят все. На ривере в холдеме или омахе собрался стрит-флеш или роял-флеш — в центре стола крупно, секунды три, название руки и чья она: открыли на вскрытии — видят все, взяли банк без вскрытия — только у себя; прогнали несколько раз — по первому борду. Игру это не держит: ход и следующая раздача идут, как всегда. Выключается в «Настройках», «За столом», на этом устройстве; при «Уменьшить движение» в телефоне «Кулер!» и особые руки не всплывают, даже если анимация карт включена.`,
        ] },
        { title: '«Следующая раздача сама»', text: [
        `«Следующая раздача сама» — «Быстро», «Средне» или «Медленно»: новая раздача начнётся без ведущего через ${v.autoStartPauses} с после раздачи банков, если за столом двое и больше с фишками, которые не пропускают раздачи (в турнире — двое с фишками и хотя бы один не отошёл), и нет перерыва; при живых картах — после того, как ведущий отметил победителей. Раздача кончилась вскрытием (карты на телефонах, дошли двое и больше) — пауза дольше, чтобы успеть увидеть карты соперников и кто взял: не меньше ${v.showdownSeconds} с, а если после последнего хода ещё докручивались общие карты (ва-банк до ривера), — плюс по ${v.streetSeconds} с на каждую докрученную улицу и на каждый лишний борд при прогоне несколько раз; все сбросили — пауза прежняя. Пока идёт пауза, в центре стола — «Новая раздача через N с». Если играть было некому, а потом снова стало двое — кто-то докупился, вернулся в раздачи, сел за стол или ведущий поднял стек с нуля, — отсчёт начинается сам с этой минуты. «Выкл» — раздачу начинает ведущий. Взявший банк без вскрытия и сбросившие могут «Показать» карты только в эту паузу — до новой раздачи.`,
        ] },
      ],
    },
    {
      id: 'host',
      title: 'Ведущий',
      about: 'Кто создал комнату, тот ведёт стол: начинает раздачи, отвечает на докупы, правит стеки, объявляет перерыв и меняет настройки стола.',
      steps: [
        'Между раздачами внизу — «Начать раздачу»; до первой раздачи рядом с ней — «Перемешать места».',
        'Пришёл запрос на докуп — ответьте «Да» или «Нет».',
        'Нажатие на игрока — «Поправить стек», «Пропускает раздачи», пересадка, «Передать ведение» или «Убрать со стола».',
        '«Перерыв» — новая раздача не начинается; «Продолжить» снимает его.',
        'Между раздачами — «Настройки стола»: первым там «Стол закрыт»; поправьте нужное и «Сохранить» — действует со следующей раздачи.',
      ],
      example: 'Пятница у Бори, ведёт Боря. Все пришли — «Перемешать места»: старшая карта у Веры, у неё — «Баттон». Боря отмечает «Стол закрыт» — ссылка новым больше не работает. Дима уходит пораньше — Боря нажимает на него и «Убрать со стола»: Дима уносит свой стек, он станет его «Выходом».',
      more: [
        { title: 'Раздачи, докуп и игроки', text: [
        'Ведущий начинает раздачи, а при живых картах, когда торги закрыты, отмечает победителя каждого банка — можно нескольких, банк поделят поровну. Он же отвечает «Да» или «Нет» на докуп, пропускает ход отошедшего («Пропустить ход»), а нажатием на игрока — правит стек («Поправить стек»), отмечает «Пропускает раздачи» или «Вернуть в раздачи» (возвращает сразу, без BB; в турнире — «Отошёл — карты сбрасываются сами» или «Вернулся — играет сам»), пересаживает на свободное место между раздачами (под «Место N · пересадить на место» — номера свободных мест), «Пересадить на новое устройство» (новая ссылка для игрока, старое устройство отключится), «Передать ведение» и «Убрать со стола». Ушедший со стола уносит свой стек — он станет его «Выходом».',
        ] },
        { title: '«Перерыв» и «Настройки стола»', text: [
        '«Перерыв» у ведущего — новая раздача не начинается (идущая доигрывается), таймер хода стоит, у всех — «Перерыв»; «Продолжить» снимает его, и ход снова получает полное время. Между раздачами у ведущего — «Настройки стола»: «Время на ход», «Запас времени» и «Следующая раздача сама», при картах на телефонах — и «Вскрытие» (раздел «Стол покера»), в кэше — «Анте», а при картах на телефонах ещё и «Бомб-пот», в турнире до начала — «Призы по местам» (раздел «Кэш и турнир»), а ещё «Статистику игроков (HUD) видят» (раздел «HUD») и «Ход раздачи по касанию банка»; «Сохранить» — действует со следующей раздачи. Когда раздача начинается сама, сначала нажмите «Перерыв» — тогда менять можно спокойно.',
        ] },
        { title: '«Стол закрыт»', text: [
        'Первым в «Настройках стола» — «Стол закрыт»: когда все собрались, ведущий закрывает вход, и ссылка новым больше не работает — открывший её видит «Стол закрыт ведущим». Кто уже за столом, возвращается на своё место как раньше: после обрыва связи и со своего телефона; на другой телефон — «Пересадить на новое устройство». Убранный со стола по ссылке не вернётся. В турнире закрытый стол закрывает и позднюю регистрацию. Переключатель действует сразу, и во время раздачи тоже; снимите отметку — ссылка снова работает. Пока стол закрыт, у всех на кнопке «Поделиться» — пометка «стол закрыт».',
        ] },
        { title: '«Перемешать места»', text: [
        '«Перемешать места» — как за живым столом: игроки случайно пересаживаются по тем же местам (свободные остаются свободными), затем каждому, кто играет, летит по карте и открывается. У старшей — «Баттон»: с него начнётся следующая раздача. Равные по рангу решает масть: ♠ старше ♥, ♥ старше ♦, ♦ старше ♣. Рассадку и карты выбирает сервер комнаты, у всех телефонов они одни. До первой раздачи кнопка — внизу, рядом с «Начать раздачу»; потом — в «Настройках стола», только между раздачами; перемешать можно снова — кнопку разыграют заново. Стеки, докупы и журнал фишек не меняются. В турнире — только до старта, после — «Места в турнире перемешиваются до старта».',
        ] },
      ],
    },
    {
      id: 'cash-tournament',
      title: 'Кэш и турнир',
      about: 'Комната и стол на этом телефоне играют кэш — фишки докупают когда угодно — или турнир: бай-ин, растущие блайнды, выбывание и призы по местам.',
      steps: [
        'В форме комнаты или стола выберите «Игра»: «Кэш» (сначала) или «Турнир».',
        'Кэш: при желании — «Анте», «Страддл» («Нет», «Обязательный» или «По желанию») и «Бомб-пот».',
        'Турнир: бай-ин, уровни блайндов, ребай, поздняя регистрация, аддон, перерыв по расписанию и призы по местам.',
        'Ведущий нажимает «Начать турнир» — идут часы уровней и первая раздача.',
        'Остался один с фишками или все согласились на сделку — турнир окончен; «Закончить игру» → «Записать» (у стола на этом телефоне — «Записать игру») кладёт его в историю.',
      ],
      example: `Пятница у Бори — турнир. Боря выбирает «Турнир», «Бай-ин, ₽» — ${v.tournamentBuyIn}, «Минут на уровень» — ${v.levelMinutes}, стартовые блайнды ${v.blinds} и стек ${v.buyin}, призы «По числу игроков» (${v.prizeRule}). Играют пятеро — в фонде пять бай-инов. Остались Аня и Вера — Аня жмёт «Предложить сделку», обе отвечают «Согласен»: призы первого и второго места они делят поровну. «Закончить игру» → «Записать» — турнир в истории по курсу ${v.tournamentRate} ₽ за фишку.`,
      more: [
        { title: 'Анте', text: [
        '«Игра» при создании комнаты и стола на этом телефоне — «Кэш» (сначала) или «Турнир». У кэша есть «Анте» (сначала нет): его ставят все в раздаче до блайндов, сразу в банк, — к ставке круга оно не прибавляется; не хватает фишек — олл-ин на остаток, как с блайндами. В «Ходах» прошлой раздачи анте — отдельной строкой. Ведущий меняет анте между раздачами в «Настройках стола».',
        ] },
        { title: 'Страддл', text: [
        'Под «Анте» у кэша — «Страддл: UTG ставит …» и три кнопки: «Нет» (сначала), «Обязательный» и «По желанию»; в турнире их нет. «Обязательный» — в каждой раздаче следующий после большого блайнда (втроём — кнопка) после блайндов вслепую ставит два больших блайнда, и до флопа уравнивать нужно их.',
        '«По желанию» — страддл ставит только тот, кто хочет: в «Мои фишки», над «Отойду перед своим BB», — переключатель «Страддл в мою раздачу UTG». Нажали — под ним строка «В ближайшей раздаче, где вы UTG, — страддл …»: никто ничего не ждёт, в той раздаче два больших блайнда вслепую ставятся сами, и переключатель отжимается — поставили вы его или нет (в бомб-поте и вдвоём UTG нет — отметка ждёт следующей обычной раздачи). Отметить и снять можно когда угодно, во время раздачи — со следующей; встали из-за стола — отметка снята. Ведущий в управлении столом, а на столе на этом телефоне — в карточке игрока, отмечает ту же кнопку за любого. Без отметки у UTG раздача — без страддла.',
        'Страддл в раздаче: первым ходит следующий после страддла, большой блайнд не пропускается, а страддл ходит последним: все уравняли — может чек или повысить; повышение — минимум до четырёх больших блайндов. После флопа порядок прежний. Вдвоём или когда у UTG меньше двух больших блайндов — в этой раздаче страддла нет. Над столом после блайндов — «страддл» и его сумма, в «Ходах» — тоже. Страддл задаётся только при создании стола, между раздачами не меняется; против ботов его нет.',
        'Под кнопками страддла (кроме «Нет») — галочка «Рестраддл: следующие по кругу до кнопки могут удваивать …», сначала снята, тоже только при создании. С ней за страддлом UTG следующий по часовой вслепую удваивает его (четыре больших блайнда), следующий за ним — ещё раз (восемь), и так до кнопки включительно: цепочка идёт один круг, блайнды в ней не участвуют. Удваивают только отметившие «Страддл в мою раздачу UTG» — одна отметка значит согласие и на страддл, и на рестраддл; нажата — под ней «UTG — страддл …; если перед вами страддл — удвоите его вслепую». У обязательного страддла с рестраддлом UTG ставит сам, а переключатель называется «Рестраддл в ближайшую раздачу» — он только для удвоений.',
        'Цепочка обрывается на первом, кто не отметился, и на том, у кого фишек меньше, чем на его удвоение целиком, — меньше удвоения ставить нельзя, дальше никто не ставит. Хватает ровно — удваивает олл-ином, и цепочка идёт дальше. Поставили удвоение — отметка отжимается; цепочка до вас не дошла или оборвалась на вас из-за фишек — отметка остаётся. Последний в цепочке ходит до флопа последним, первым — следующий за ним (дошла до кнопки — малый блайнд); повышение — минимум до удвоенной последней ставки цепочки. Над столом — вся цепочка: «страддл …» и суммы через стрелку, а звеньев больше четырёх — только первая и последняя сумма, между ними многоточие. В «Ходах» и в истории раздач первая ставка — «страддл …», следующие — «рестраддл …», каждая своей строкой. В фикс-лимите рестраддла нет.',
        ] },
        { title: 'Бомб-пот', text: [
        `«Бомб-пот» — у кэша и только при картах «На телефонах» (в турнире и при живых картах этих полей нет; у стола на этом телефоне и против ботов его нет): раздача, где все сразу ставят взнос в банк, блайндов и торгов до флопа нет — сразу открывается флоп, торги начинает первый после кнопки. В форме комнаты отметьте «Бомб-пот за этим столом», под галочкой — «Взнос, ББ» (от ${v.bombBbMin} до ${v.bombBbMax}), «Сам каждые N раздач» (${v.bombOnlyButton} — только по кнопке ведущего) и «Бордов» — от ${v.bombBoardsMin} до ${v.bombBoardsMax}; сначала — ${v.bombDefault}. Под полями — что получится словами. Бордов несколько — карты стола кладутся на каждый борд, у каждого борда свой победитель, каждый банк делится поровну между бордами. Карт колоды на все места с таким числом бордов не хватит — под полями строка вида ${v.bombCardsExample}, и «Создать комнату» неактивна. У кого фишек меньше взноса — ставит всё, олл-ин. Кнопка D в бомб-поте не двигается: следующая обычная раздача — с той же кнопки; «Отойду перед своим BB» и «Ждать свой BB» ждут обычной раздачи.`,
        `У ведущего, пока бомб-пот за столом включён, — «Бомб-пот в следующей раздаче»: между раздачами — внизу экрана, во время раздачи — в карточке «Ведущий»; касание отмечает следующую раздачу, повторное — снимает. Следующая раздача — бомб-пот (по кнопке или пришёл черёд «каждые N») — у всех над столом строка «Следующая раздача — бомб-пот»; в самой раздаче над столом — плашка ${v.bombBadge}, а в строке над столом вместо блайндов — «Бомб-пот, взнос …». В «Ход раздачи» и «История раздач» вместо круга «Префлоп» — «До флопа»: «Бомб-пот: все по …», у поставившего меньше — «Имя: …, олл-ин»; в списке истории у такой раздачи — пометка «бомб-пот», в её шапке — «бомб-пот, взнос …» вместо блайндов. В правилах за столом (касание строки над столом — значок «ⓘ» есть и у холдема) — строка вида ${v.bombRule}. Ведущий между раздачами меняет взнос, «каждые N» и борды или снимает галочку в «Настройках стола» — со следующей раздачи. «Быстрая комната» в «Настройках» помнит бомб-пот, копия — тоже. HUD считает бомб-пот только в итоге в фишках. Бомб-пот — новая версия приложения: старая за стол не пустит.`,
        ] },
        { title: 'Настройки турнира', text: [
        `«Турнир»: блайнды и стек в форме — стартовые; «Бай-ин, ₽» (сначала — ${v.tournamentBuyIn}); «Уровни блайндов» — «Классика» (шкала, как в покер-румах) или «Проценты» (каждый уровень больше прошлого на заданный процент); «Минут на уровень» (сначала — ${v.levelMinutes}); «Анте, % большого блайнда»; «Ребай» — да или нет и до конца какого уровня; «Поздняя регистрация» — да или нет (сначала нет) и до конца какого уровня; «Аддон — разовая докупка в перерыв» — да или нет (сначала нет), «Аддон, ₽» и «Фишек за аддон» (сначала — бай-ин и стартовый стек); «Призы по местам» — «По числу игроков» (${v.prizeRule}, в процентах фонда) или «Свои» проценты по местам, в сумме сто. Призы можно поправить и в «Настройках стола» — до начала турнира, когда видно, сколько пришло; мест с призом не может быть больше, чем игроков.`,
        ] },
        { title: 'Часы и уровни', text: [
        '«Начать турнир» у ведущего запускает часы и первую раздачу. Под столом у всех — уровень, его блайнды и анте, сколько до следующего уровня (минуты и секунды) и следующие блайнды, фонд и призы. Новый уровень действует со следующей раздачи — идущая доигрывается со своими. Часы ведёт время начала турнира, а не телефон ведущего: ведущий вне сети или телефон в фоне — уровень всё равно верный. «Перерыв» стоит часы у всех (идущая раздача доигрывается), «Продолжить» пускает их с того же места; на столе на этом телефоне «Перерыв» в турнире тоже есть.',
        ] },
        { title: 'Перерыв по расписанию', text: [
        `«Перерыв по расписанию» в форме турнира (сначала выключен): «Каждые, мин игры» (сначала — ${v.breakEvery}) и «Длина, мин» (сначала — ${v.breakMinutes}). Подошёл срок — перерыв начинается сам и работает как «Перерыв»: часы уровней стоят, новая раздача не начинается, идущая доигрывается. Под столом — «До перерыва» с отсчётом, в перерыв — «Перерыв до» со временем конца и сколько осталось. Кончился — часы идут с того же уровня, при «Следующая раздача сама» раздача начнётся сама. Ведущий может закончить перерыв раньше — «Продолжить» — или продлить: ${v.breakMore}. Минуты считаются по игре: ручной «Перерыв» сдвигает и следующий перерыв по расписанию.`,
        ] },
        { title: 'Выбывание, ребай и поздняя регистрация', text: [
        'Кончились фишки — игрок выбывает, у его места — занятое место; выбыли в одной раздаче — выше тот, у кого до неё было больше фишек. Пока ребай открыт, у выбывшего — «Ребай»: стартовый стек за бай-ин, жмёт он сам (на одном телефоне — ведущий за него), деньги отдают вживую. Докупов и правки стека в турнире нет. Новые за стол садятся, только пока открыта поздняя регистрация: под столом — «Регистрация — до конца уровня N», опоздавший входит по ссылке (на одном телефоне — «Посадить игрока») со стартовым стеком, его бай-ин — в фонд, играет со следующей раздачи; число призовых мест не меняется. Регистрация закрылась по часам или турнир окончен — «Регистрация закрыта», новых не сажают; на «Перерыве» её часы тоже стоят. «Убрать со стола» — игрок выбывает сразу, место — по моменту ухода, его фишки уходят из игры. Двое — блайнды как в кэше: кнопка ставит малый.',
        ] },
        { title: 'Отойти в турнире', text: [
        'Отойти в турнире — как в покер-румах: в карточке «Мои фишки» — «Отойти». Отошедшего сдают, как всех: блайнды и анте с него ставятся (не хватает — олл-ин тем, что есть), в его ход программа сразу делает чек, если можно, иначе пас, а если тот обязан начать стад — ставит bring-in; таймера не ждёт; стек тает. У места — «отошёл». «Вернуться» — играете со следующего хода, ничего не должны. «Отойду перед своим BB» в турнире нет. Раздача «сама» начинается, пока за столом двое с фишками и хотя бы один не отошёл.',
        ] },
        { title: 'Ждём ребай', text: [
        'Остался один с фишками, а ребай ещё открыт — турнир ждёт: на столе «Ждём ребай — до конца уровня N» и сколько осталось, раздача не начинается, у выбывших — «Ребай». Сделал ребай — снова в игре со стартовым стеком. Ребай закрылся по часам — турнир окончен сам; на «Перерыве» часы стоят и ребай не закрывается. Ведущий может не ждать: «Закончить турнир» — окончен сразу.',
        ] },
        { title: 'Аддон', text: [
        'Аддон — если ведущий включил его в форме турнира: в любой перерыв (ручной «Перерыв» и по расписанию), когда раздачи нет, каждый, у кого есть фишки, может один раз докупить пачку фишек за заданную цену. Под столом — «Аддон: … — +… фишек, в перерыв» (цена и фишки), в перерыв — «Аддон — сейчас, пока перерыв»; в «Моих фишках» — «Аддон за … — +… фишек», после — «Аддон взят». На одном телефоне ведущий жмёт за игрока — «Аддон: … — +…» с его именем, в его строке. Деньги аддона — в призовой фонд, отдают вживую. «Продолжить» — окно закрыто до следующего перерыва. Выбывшему аддона нет — ему ребай.',
        ] },
        { title: 'Сделка поровну', text: [
        `Сделка — поделить призы, не доигрывая. Можно между раздачами (и в перерыв), когда с фишками двое и больше, поздняя регистрация закрыта, а ребай закрыт или каждый из оставшихся уже делал ребай. Под столом у каждого оставшегося и у ведущего — «Предложить сделку»: касание показывает, сколько получит каждый, затем «Предложить». У всех внизу — полоса «… предлагает сделку · …» с отсчётом секунд и под ней сколько каждому; каждый оставшийся отвечает «Согласен» или «Нет» за ${v.dealVoteSeconds} секунд (ответ можно сменить), остальным видно, кого ждём. Предложивший с фишками уже согласен; он или ведущий может «Отменить». Одно «Нет» или кто-то не ответил — «Сделки нет: … против» (или «не все ответили»), игра идёт. Все согласны — турнир окончен сразу: оставшиеся делят поровну призы своих мест (с первого по их число), неделимый рубль — по одному тем, у кого больше фишек; выбывшим в призах — призы их мест; места — по стеку. Под столом — «Турнир окончен — сделка: …», в местах и призах у участников — «· сделка». На одном телефоне у ведущего — «Сделка за всех»: доли каждого и «Сделка» — турнир окончен сразу, без голосования.`,
        ] },
        { title: 'Конец турнира и запись', text: [
        `Остался один с фишками, а ребай закрыт или его нет, — турнир окончен: места и призы в рублях; не делятся ровно — остаток первому месту. Фонд — все бай-ины и аддоны. «Закончить игру» → «Записать» у комнаты и «Записать игру» у стола на этом телефоне кладут турнир в историю обычной игрой по курсу ${v.tournamentRate} ₽ за фишку: каждый бай-ин — «Закуп» или «Докуп», аддон — «Докуп» на его цену, приз — «Выход», у каждого итог — приз минус всё, что он заплатил, игра сходится и сразу закрыта. Места тоже сохраняются — их видно в «Итоге» игры. В итоге турнира у взявшего аддон — «· аддон», у участника сделки — «· сделка», его приз — доля. До конца турнира у комнаты в «Закончить игру» вместо «Записать» — «Закрыть комнату»: в истории турнира не будет, раздачи останутся у всех; «Не сохранять» стирает и их (раздел «Конец игры и связь»). У стола на телефоне до конца — только «Удалить стол».`,
        ] },
      ],
    },
    {
      id: 'table-look',
      title: 'Вид стола',
      about: 'Сукно, рубашка, колода, аватарки и где вы сидите на экране: вид для всех за столом выбирает ведущий, свой на этом телефоне — каждый.',
      steps: [
        'Ведущий выбирает «Вид стола» при создании комнаты и меняет его у себя за столом в любой момент — у всех сразу.',
        'Свой вид — «Настройки» → «Вид стола» или за столом «⚙ Мой вид стола» (за столом с ботами — «⚙ Стол»).',
        'Там же — «Аватарка» и «Стол: я внизу / как сидим».',
        '«Как у стола» — снова вид, выбранный ведущим.',
      ],
      example: 'Пятница у Бори: Боря создаёт комнату с синим сукном — у всех стол синий. Ане ближе графит: в «⚙ Мой вид стола» она выбирает графит, а в «Аватарка» — рисунок кота: стол графитовый только у неё, а кота у её места видят все.',
      more: [
        { title: 'Сукно и рубашка', text: [
        '«Вид стола» — «Сукно»: зелёное (сначала), синее, бордовое или графит — и «Рубашка карт»: классика (сначала), синяя, зелёная или гео. Выбирается при создании комнаты, а потом у ведущего — «Вид стола», в любой момент, и во время раздачи: касание — и у всех за столом сукно и рубашки меняются сразу; кто войдёт позже, увидит выбранное. Рубашки видны только при картах на телефонах. У «Стола на этом телефоне» карты живые — там выбирается только сукно: при начале стола и в «Вид стола» у ведущего. Менять вид для всех может только ведущий, а свой — каждый: в «Настройках», «Вид стола» (там же — колода: сначала в четыре цвета, можно выбрать две масти цветом, — и своя рубашка картинкой, видна только вам) или прямо за столом — «⚙ Мой вид стола» под столом, за столом с ботами — «⚙ Стол»; тогда на вашем экране — ваш выбор, у остальных — их. «Как у стола» — выбор ведущего комнаты или сукно, выбранное при начале стола на этом телефоне; у игры против ботов — зелёное сукно и классика. У казино-стола своего выбора нет: его вид — тоже «Вид стола» в «Настройках».',
        ] },
        { title: 'Аватарки', text: [
        `Аватарки: у имени каждого места за столом покера — маленький рисунок, в комнате, на одном телефоне и против ботов. Сначала у каждого — рисунок из набора по имени: молния, облако, солнце, луна, машина, акула, кот, ёж, мозг или сердце; у одного имени он один и тот же на всех телефонах, у ботов — свой у каждого. Свою выбирает каждый сам — «Аватарка» в «Настройках», «Вид стола», или за столом в «⚙ Мой вид стола» (с ботами — «⚙ Стол»): «По умолчанию», любой из десяти рисунков или «Своя картинка…» — фото или картинка с телефона (файл до ${v.ownBackFileMb} МБ) обрежется по центру в квадрат, сожмётся здесь же и сразу станет вашей аватаркой — кнопка «Своя». Новая картинка заменяет прежнюю; «Удалить свою аватарку» — снова рисунок, если выбран, иначе по умолчанию. В комнате вашу аватарку видят все: она уходит на сервер, когда вы садитесь за стол, и сразу, когда меняете, — меняется у всех на ходу; закончилась комната — стирается с сервера. Своя картинка хранится только на этом телефоне и в копию не идёт; выбранный рисунок — идёт. Мешают — «Аватарки: не показывать» в «⚙» за столом: места без них, как раньше; это только на вашем телефоне, у других всё как было.`,
        ] },
        { title: '«Стол: я внизу / как сидим»', text: [
        '«Стол: я внизу / как сидим» — первым в «Виде стола» в «Настройках» и в «⚙ Мой вид стола» за столом (с ботами — «⚙ Стол»). «Я внизу» (сначала): стол повёрнут так, что вы всегда внизу по центру, остальные — по часовой от вас; пересели — соседи сдвинулись. «Как сидим»: места стоят одинаково на всех телефонах — первое место внизу, дальше по часовой, — и вы видите себя там, где сидите; пересели касанием свободного места — ваше место на экране сменилось. Ваше место тогда обычного размера, ваши карты у него — как у соседей: посмотреть — держите на них палец, как раньше, или «Мои карты всегда открыты» под столом. Панель хода и кнопки ставок — внизу экрана в обоих видах. Выбор — только на этом телефоне, за всеми столами, в копию не идёт; у других игроков всё как было. У «Стола на этом телефоне» «вас» нет — там всегда первое место внизу.',
        ] },
      ],
    },
    {
      id: 'hud',
      title: 'HUD',
      about: 'Статистика игроков за вечер, как в покер-румах: у места — строка «VPIP/PFR · раздач», касание — все числа подробно.',
      steps: [
        'Ведущий выбирает «Статистику игроков (HUD) видят»: «Только свою» (сначала) или «Все».',
        'После первой раздачи у места — строка HUD; коснитесь её — карточка с числами, «Закрыть» — назад.',
        'Коротко или подробно — «HUD у мест: коротко / подробно» в «⚙ Мой вид стола».',
        'За всё время — «Покер за всё время» в карточке постоянного игрока.',
      ],
      example: `Пятница у Бори: Боря поставил «Статистику игроков (HUD) видят» — «Все». У Гены VPIP высокий, а PFR низкий — входит часто, повышает редко; но раздач пока меньше ${v.hudFewHands} — у строки пометка «мало раздач»: цифрам рано верить. Аня касается строки — карточка Гены с AF, три-бетом, WTSD и остальными числами.`,
      more: [
        { title: 'Строка у места', text: [
        `Статистика игроков за вечер (HUD), как в покер-румах: после первой раздачи у места — строка «VPIP/PFR · раздач»; с «HUD у мест: коротко / подробно» на «Подробно» в строке ещё и три-бет — после PFR, через косую черту; случаев три-бета не было — «—» (выбор этого телефона для всех столов — в «⚙ Мой вид стола» за столом, за столом с ботами — в «⚙ Стол», сначала «Коротко»); коснитесь её — подробно, «Закрыть» или касание карточки — назад. Считается по ставкам, карт не нужно.`,
        ] },
        { title: 'Что значат числа', text: [
        `VPIP — в скольких раздачах из ста игрок сам вложил фишки до флопа: колл, рейз или олл-ин (блайнд не в счёт, чек большого блайнда — тоже). PFR — в скольких повысил до флопа. AF — агрессия: сколько ставок и рейзов на один колл за все улицы; коллов не было, а ставки были — «∞», ни того ни другого — «—». ATS — как часто крадёт блайнды: повышает с BTN, CO или SB, когда до него никто не повышал (вдвоём — только с кнопки). CB — как часто тот, кто последним повысил до флопа, ставит или повышает на флопе. В карточке ещё пять чисел. Три-бет — как часто перерейзил до флопа, когда до него было ровно одно повышение (коллы после него не мешают). Фолд на три-бет — как часто сбросил, когда открыл повышением и получил перерейз. WTSD — как часто доходит до вскрытия из раздач, где увидел флоп (и олл-ин до флопа). W$SD — как часто берёт банк или его часть, дойдя до вскрытия. Строка bb на сто раздач — выигрыш в больших блайндах на сто раздач, со знаком: выплаты минус вложенное, большой блайнд — свой у каждой раздачи. Проценты — целые; случая ещё не было — «—» (и у новых чисел, пока сервер комнат не обновился).`,
        ] },
        { title: 'Мало раздач и счёт за стол', text: [
        `Меньше ${v.hudFewHands} раздач — пометка «мало раздач»: цифрам рано верить. Счёт — только за этот стол: вышли и вернулись — ваша статистика на месте, новая комната — с нуля, после «Закончить игру» не сохраняется.`,
        ] },
        { title: 'Кто видит', text: [
        '«Статистику игроков (HUD) видят» выбирает ведущий при создании комнаты и меняет между раздачами в «Настройках стола»: «Только свою» (сначала) — каждый видит статистику только у себя, у чужих мест её нет, чужие числа на телефон не приходят вовсе; «Все» — каждый видит статистику всех. У «Стола на этом телефоне» статистика видна у всех мест — телефон один.',
        ] },
        { title: 'За всё время', text: [
        `За всё время — «Покер за всё время» в карточке постоянного игрока: те же десять чисел по всем вечерам, сохранённым на этом телефоне в «Прошлых вечерах» (раздел «Карточка игрока»), а с ними — лучшие и худшие раздачи. Меньше ${v.hudFewHands} раздач — блок приглушён.`,
        ] },
      ],
    },
    {
      id: 'notes',
      title: 'Заметки об игроках',
      about: 'Свои заметки о соперниках, как в покер-румах: цвет и текст у имени игрока. Видны только на этом телефоне.',
      steps: [
        'Коснитесь имени другого игрока у места — откроется «Заметка».',
        'Выберите цвет, напишите текст — «Сохранить».',
        'У места появится точка этого цвета; касание точки — текст и «Поправить».',
        '«Удалить заметку» — заметки и точки нет.',
      ],
      example: 'Пятница у Бори: Гена третий раз подряд уравнял до ривера со слабой рукой — Аня касается его имени, выбирает цвет «фиш», пишет, что он уравнивает до конца, и «Сохранить». Через неделю Гена в другой комнате — у его места та же точка.',
      more: [
        { title: 'Заметка у места', text: [
        'Заметки об игроках, как в покер-румах: коснитесь имени другого игрока у места — откроется «Заметка» (касание своего имени заметку не открывает, а переключает суммы — раздел «Стол покера»): выберите цвет (касание выбранного снимает его) и напишите текст, «Сохранить». У места появится точка этого цвета слева от имени (заметка без цвета — пустой кружок); коснитесь точки — подпись цвета и текст, там же «Поправить». Заметка привязана к имени: тот же игрок в другой вечер, в другой комнате, за столом на этом телефоне или против ботов — точка на месте; у двух игроков с одним именем заметка общая.',
        ] },
        { title: 'Кто видит, подписи цветов и карточка игрока', text: [
        '«Удалить заметку» или «Сохранить» без цвета и текста — заметки и точки нет. Заметки видны только на этом телефоне: в комнату и на сервер они не уходят, остальные за столом их не видят. Подписи цветов (сначала — «фиш», «маньяк», «тайтовый» и другие) меняются в «Настройках», «Заметки об игроках». Заметки и подписи входят в файл-копию.',
        'Те же заметки видны и правятся в карточке игрока — раздел «Карточка игрока».',
        ] },
      ],
    },
    {
      id: 'end',
      title: 'Конец игры и связь',
      about: '«Закончить игру» закрывает комнату у всех и записывает вечер в историю ведущего — или стирает его, если играли на пробу; здесь же — что делать, когда пропала связь или разошлись версии.',
      steps: [
        'Ведущий нажимает «Закончить игру» → «Записать» — вечер ложится игрой в его историю, комната закрыта у всех. Пробная игра — «Не сохранять».',
        'Игроки видят «Игра закончена, итог — в таблице»: у каждого, кто играл, — стек и итог. Сама игра с переводами «кто кому» — у ведущего.',
        `Пропала связь — приложение подключится само; ведущий вне сети дольше ${v.takeover} мин. — у остальных «Взять ведение».`,
        'Ссылка из Телеграма не пускает на ваше место — попросите ведущего «Пересадить» вас.',
        'Разошлись версии — экран скажет, что старее: приложение или сервер.',
      ],
      example: `Пятница у Бори кончилась: Боря жмёт «Закончить игру» → «Записать». В его истории — игра по курсу из его настроек (сначала ${v.rate}): у каждого стартовый стек ${v.buyin} — «Закуп», одобренные докупы — «Докуп», стек в конце — «Выход»; фишки сошлись — игра сразу закрыта. У Ани, Веры, Гены и Димы — «Игра закончена, итог — в таблице», а «кто кому» Боря присылает в чат.`,
      more: [
        { title: '«Закончить игру»', text: [
        '«Закончить игру» у ведущего открывает окно: «Записать», «Не сохранять» и «Отмена». «Записать» кладёт вечер обычной игрой в историю на телефоне ведущего и закрывает комнату у всех. Курс — из настроек ведущего, дата — сегодняшняя; у каждого стартовый стек — «Закуп», каждый одобренный докуп — «Докуп», стек в конце — «Выход». Кто выбрал себя из списка, попадает в свою статистику; гость — участник без связи. Фишки сошлись — игра сразу закрыта; ведущий правил стеки и фишки не сходятся — игра открыта и показывает расхождение, как записанная руками. Раздача не доиграна — она отменяется, в итог идут стеки до неё. Нет связи — игра всё равно записывается, а комната закроется при следующем «Закончить игру» или сама через сутки; второй раз та же игра не записывается. Игроки видят «Игра закончена, итог — в таблице. Сама игра записана на телефоне ведущего»: в их историю она не попадает, «кто кому» присылает ведущий. Таблица — у всех: стек и итог против закупа у каждого, кто играл. Кто ушёл или кого убрали — ниже остальных, с пометкой «ушёл раньше» и стеком, с которым ушёл; кто вернулся — одной строкой, итог — за весь вечер.',
        ] },
        { title: '«Не сохранять»', text: [
        '«Не сохранять» — для пробной игры: комната закрывается, в «Игры» ничего не пишется, а раздачи этого вечера исчезают из «Прошлых вечеров» у всех, кто был за столом, — и из статистики, что по ним считается. Решает ведущий за всех. Была хоть одна раздача — сначала второй шаг: сколько раздач сотрётся и на какую сумму были закупы и докупы; «Стереть» — сотрутся, «Назад» — вернуться к выбору. Вернуть стёртое нельзя, итога и того, кто кому должен, не останется нигде: играли на деньги — сначала запишите. Нет связи с сервером — «Не сохранять» неактивна: у остальных раздачи без связи не стереть. Нажали «Стереть», а сервер молчит десять секунд — «Сервер не ответил — попробуйте ещё раз»: нажмите снова, повтор ничего не испортит. Передумали и нажали «Записать», а «Стереть» всё-таки дошло — игра и раздачи останутся на вашем телефоне, у остальных раздачи сотрутся.',
        `Кто на связи, сразу видит «Ведущий закончил игру без записи» и свой последний стол со стеками. Телефон спал или страница была закрыта — его раздачи сотрутся, когда он снова откроет этот стол: по ссылке или из «Мои столы», в течение ${v.erasedDays} дней. Позже или если к столу не вернуться вовсе — раздачи останутся: их убирает «Удалить» в «Прошлых вечерах». Заметки об игроках и список постоянных остаются. Комнату, брошенную без «Закончить игру», через сутки закроет сервер — раздачи на телефонах тогда тоже остаются.`,
        ] },
        { title: 'Вне сети и «Взять ведение»', text: [
        `Телефон сел, выключен или потерял сеть — меньше чем через минуту игрок у всех «вне сети». Ведущий вне сети дольше ${v.takeover} мин. — у остальных появится «Взять ведение»; само ведение не переходит и назад не возвращается — только «Передать ведение».`,
        ] },
        { title: 'Ссылка из Телеграма', text: [
        'Ссылка из Телеграма открывается во встроенном браузере — там своя память, и место из установленного приложения не видно. Попросите ведущего «Пересадить» вас — и откройте новую ссылку. Ссылку можно и вставить в «Войти по ссылке».',
        ] },
        { title: 'Нет связи и разные версии', text: [
        `«Нет связи с сервером» — приложение подключится само, когда сеть вернётся. «Комната закрыта» — ведущий закончил игру или сутки не было ходов. Версии приложения и сервера разошлись — при создании комнаты и в карточке стола сказано, что старее. «${UPDATE_APP}» — новее сервер: закройте приложение и откройте снова. «${SERVER_UPDATING}» — постоянный сервер старее: его новая версия выкатывается, потом «Подключиться снова». «${OWN_SERVER_OLD}» — старее свой сервер ведущего (адрес из «Настроек» или ссылки): обновление приложения не поможет; ведущему — открыть свою копию на GitHub, «Sync fork» → «Update branch», сервер выкатится сам за несколько минут.`,
        ] },
      ],
    },
    {
      id: 'wide',
      title: 'Компьютер и широкое окно',
      about: 'На ноутбуке и мониторе экраны учёта — колонкой по центру, стол покера — во всё окно, ставку двигает колесо мыши.',
      steps: [
        'Откройте приложение в широком окне: шапка, кнопки, формы и списки — одной колонкой по центру, игры и участники — в две колонки внутри неё.',
        'За столом покера стол — во всё окно, панель хода — в правом нижнем углу; что под столом — ниже, до него листается страница.',
        'Ставку двигайте колесом мыши над ползунком — на шаг за щелчок.',
        'Размер стола и панели ставок — в «Настройках», «Вид стола»; шаг колеса — там же, «За столом».',
      ],
      example: `Боря ведёт пятницу у Бори с ноутбука: пятеро участников — в две колонки по центру экрана. Вечером стол покера на ноутбуке — во всё окно, место Бори внизу левее центра, панель хода — правее; колесо мыши над ползунком меняет ставку на ${v.betSteps} за щелчок.`,
      more: [
        { title: 'Экраны учёта', text: [
        'На ноутбуке и мониторе (широкое окно) экран — одной колонкой по центру: шапка, кнопки, формы и списки одной ширины; игры, игроки и участники игры — в две колонки внутри неё; «Настройки» и «Справка» — карточками в две колонки, заголовок раздела «Настроек» и группы справки — во всю ширину над их карточками. «Играть» и «Тренажёр» — шире этой колонки; в калькуляторе тренажёра стороны — по две в ряд. На телефоне и планшете всё одной колонкой.',
        ] },
        { title: 'Стол покера', text: [
        'Стол покера на широком окне — во всё окно и целиком, без своей прокрутки: стол по центру своего места, панель хода — в правом нижнем углу, поверх края стола, как в покер-румах (окно выше, чем шире, — панель под столом). Ваше место — внизу левее центра, панель — правее него; остальные сидят слева, по верху и справа вверху — ни одно место не попадает под панель, даже крупную. Панель появилась или ушла — стол не сдвигается. Что под столом — сведения о столе, история раздач, карточка ведущего — ниже: до них листается страница. Размер стола и панели ставок меняются в «Настройках», «Вид стола».',
        ] },
        { title: 'Колесо мыши', text: [
        `За столом покера на компьютере ставку можно двигать колесом мыши над ползунком — на шаг за щелчок, ${v.betSteps}; шаг выбирается в «Настройках», «Покер онлайн и стол», «За столом» — «Шаг колеса и «−»/«+»» (раздел «Настройки»), а сам ползунок — в разделе «Стол покера»; казино-стол на широком окне — в разделе «Казино».`,
        ] },
      ],
    },
    {
      id: 'settings',
      title: 'Настройки',
      about: 'Что задаётся один раз: цвета, курс и закуп новой игры, постоянные игроки, сервер и вид стола покера, копия и синхронизация.',
      steps: [
        'В шапке «Игр» нажмите «Настройки».',
        'Касание заголовка раздела разворачивает его (▾) и сворачивает (▸); сначала развёрнуто только «Оформление».',
        'Поменяйте нужное: курс, закуп и адрес сервера запоминает кнопка «Сохранить», выборы и галочки действуют сразу.',
        'Внизу — версия, «Что нового» и «Сообщить об ошибке или идее».',
      ],
      example: `Боря перед пятницей: «Учёт игр» — «Курс новой игры, ₽ за фишку» ${v.rate} и «Закуп по умолчанию, фишек» ${v.buyin}, «Сохранить»; «Постоянные игроки» — Аня, Вера, Гена и он сам. Новая игра «Пятница у Бори» отмечает их сразу и спрашивает «Записать всем закуп по … фишек?».`,
      more: [
        { title: 'Как устроены', text: [
        'Настройки идут разделами: «Оформление», «Учёт игр», «Игроки», «Покер онлайн и стол», «Заметки об игроках», «Копия данных», «Синхронизация» и «Демо-данные». Каждая настройка — в одном месте; где то же выбирается и при создании стола, в «Настройках» — значение по умолчанию или свой вид на этом телефоне, а в форме — для этого стола.',
        'Заголовок раздела — кнопка: касание сворачивает раздел (▸) и разворачивает его (▾). Сначала развёрнуто только «Оформление»; какие разделы развёрнуты, телефон помнит и после перезапуска, в копию это не идёт.',
        ] },
        { title: 'Версия, «Что нового» и отзыв', text: [
        'Внизу «Настроек» — версия: день сборки приложения, её короткий номер и номер протокола покера. За столом можно сверить, у всех ли новое: у кого протокол меньше, тот пусть обновит приложение — закроет и откроет снова. Под версией — «Что нового»: список изменений приложения по датам, свежие — сверху. После обновления новое из этого списка один раз показывается само, поверх экрана при запуске (за столом — не сразу, а когда выйдете из-за него); «Понятно» (или Esc на компьютере, или касание мимо окна) — больше не показывать. Что уже прочитано, помнит этот телефон; только что установленное приложение старый список само не показывает — он есть в «Настройках». Под «Что нового» — «Сообщить об ошибке или идее»: окно с формой отзыва разработчику; подробно — в разделе «Если что-то не так».',
        ] },
        { title: '«Оформление»', text: [
        '«Оформление» — цвета всего приложения на этом телефоне: «Ночь» (сначала — графит с синим), «Клуб» (зелень с золотом, как было раньше) или «День» (светлая). У каждой кнопки — кружок-образец: половина — фон, половина — цвет главной кнопки. Касание меняет цвета сразу, перезапускать не нужно. Сукно, рубашки и колода от этого не меняются — они в «Виде стола». Выбор есть в копии.',
        ] },
        { title: '«Учёт игр» и «Игроки»', text: [
        `«Учёт игр», «Новая игра»: «Курс новой игры, ₽ за фишку» (сначала — ${v.rate}) и «Закуп по умолчанию, фишек» (сначала — ${v.buyin}) сохраняются кнопкой «Сохранить». У начатых игр курс свой — он меняется на экране игры. Закуп по умолчанию — и вопрос «Записать всем закуп по … фишек?» в новой игре, и стартовый стек, с которого начинаются формы столов покера и «Быстрая комната».`,
        `«Быстрые суммы, фишек» (сначала — ${v.amounts}) — кнопки записи одним касанием в игре: новая — полем «Сумма, фишек» и «Добавить», ↑ ↓ переставляют, ✕ убирает.`,
        '«Игроки», «Постоянные игроки» — те, кто отмечен в новой игре сразу и попадает в статистику. Нового добавляет поле «Имя игрока» и «Добавить». Их можно переставить ↑ ↓, переименовать ✎ или убрать ✕; прошлые игры от этого не меняются.',
        'Под списком — «Найти в играх» и число: сколько людей из прошлых игр не попадает в статистику — гости, те, кого в списке больше нет, и те, кто в списке есть, но часть игр с ними не связана. Касание открывает их: имя и сколько закрытых игр добавится. Свои отмечены сразу; кто был гостем меньше двух закрытых игр и кого вы убрали сами — нет. Снимите лишних и нажмите «Добавить отмеченных»: новые встанут в конец списка, их прошлые игры попадут в статистику, а имена, ставки и итоги в играх останутся прежними. Саша и Александр для приложения — разные люди. Предлагать некого — кнопки нет; демо-игры не в счёт.',
        `«Окно сравнения, игр» (сначала — ${v.window}, можно от ${v.minWindow} до ${v.maxWindow}) — сколько игр сравнивает карточка игрока: последние против предыдущих и лучший и худший промежуток. Кнопки − и + меняют его сразу.`,
        ] },
        { title: 'Сервер покера', text: [
        `«Покер онлайн и стол», «Сервер покера», «Адрес сервера» — пусто значит постоянный сервер. Свой адрес нужен, только если сервер переехал или есть свой: новые комнаты создаются на нём, а входы по коду и по старым ссылкам идут на него. Адрес — вида https://… без пробелов, иначе под полем «Адрес — вида https://сервер, без пробелов»; запоминается кнопкой «Сохранить». Вписывает его только ведущий: ссылка на комнату со своего сервера («Поделиться», «Пересадить») сама несёт его адрес, и игрок попадает куда нужно, ничего не меняя в «Настройках». Как поднять свой сервер комнат — копия приложения на GitHub, Cloudflare, пароль компании и адрес сюда — по шагам в инструкции «Свой сервер покера»: ${v.ownServerDoc}`,
        ] },
        { title: '«Быстрая комната» и «Свои игры»', text: [
        '«Быстрая комната» — с чем кнопка «Быстрая комната» на «Играть» создаёт стол: те же поля, что в форме «Новая комната», кроме игроков и пароля, — блайнды и стек (сначала — закуп по умолчанию), «Игра», «Карты», «Программа вечера», «Покер» с лимитом (и свои игры), «Микс», «Прогнать несколько раз», «Время на ход», «Следующая раздача сама», вид стола и «Статистику игроков (HUD) видят». «Настроить быструю комнату» открывает поля, «Сохранить» — запомнить; блайнды проверяются, как в форме, а стек меньше большого блайнда сохранить нельзя. Стек, равный закупу по умолчанию, следует за ним. «Сбросить» — снова как в форме сначала. Над кнопкой — с чем комната создаётся сейчас. Форма «Настроить…» на «Играть» этих значений не берёт — она для одного стола. Только на этом телефоне; есть в копии.',
        '«Свои игры» — следом за «Быстрая комната»: список своих вариантов покера для комнаты с картами на телефонах, «Добавить игру», касание игры — правка и «Удалить»; подробно — в разделе «Свои игры».',
        ] },
        { title: '«За столом»', text: [
        '«За столом» — как стол ведёт себя на этом телефоне; всё сохраняется сразу. «Звук «Ваш ход»» — галочка сразу включает или выключает звук, когда ваш ход или стол ждёт вашего выбора; вибрация остаётся. «Анимация карт» — выключено: карты за столом покера и казино появляются сразу, без полёта, а столы казино открываются сразу, без переворота карт, и у мест не всплывает «Кулер!». Сначала она включена, а если в телефоне включено «Уменьшить движение» — выключена; ваш выбор здесь главнее. Звук и анимация — только на этом устройстве, в копию не идут.',
        `«Стеки и ставки в больших блайндах» — за столом стеки, ставки, банк и суммы на кнопках хода в больших блайндах раздачи («${v.bbExample}»); только показ: история раздач и выгрузка — фишками, ставка вводится фишками. Та же настройка переключается за столом касанием своего имени или стека (у «Стола на этом телефоне» — касанием банка): галочка здесь встанет так же. «Шаг колеса и «−»/«+»» — ${v.betSteps}: на сколько больших блайндов меняют ставку колесо мыши над ползунком и кнопки «−» и «+» рядом с ним; на столе действует сразу, есть в копии. «Быстрые ставки» — свои кнопки над ползунком в свой ход: после флопа — доля банка в процентах (от ${v.potPctMin} до ${v.potPctMax}; треть, половина, три четверти и «Банк» подписаны так), до флопа — сколько больших блайндов (от ${v.preMin} до ${v.preMax}, до десятых). До ${v.quickBetsMax} кнопок каждого вида; ✕ — убрать, «Сбросить быстрые ставки» — снова ${v.quickBetsPot} и ${v.quickBetsPre}. «Мин» и «Олл-ин» есть всегда. Показ в больших блайндах и быстрые ставки есть в копии.`,
        ] },
        { title: '«Вид стола»', text: [
        `«Вид стола» — как столы выглядят на этом телефоне: в комнате, на одном телефоне, против ботов и в казино; у казино-стола другого выбора вида нет. Поля открывает «Выбрать вид стола», прячет — «Свернуть вид стола».`,
        `«Сукно»: «Как у стола» (сначала — то, что выбрано для стола: ведущим комнаты или при начале стола на этом телефоне), зелёное, синее, бордовое, графит, тёмно-синее или чёрное. «Рубашка»: «Как у стола» (сначала), классика, синяя, зелёная, гео, «Фишка» — однотонная с фишкой в середине — или тёмная с тонким узором. «Своя картинка…» — рубашка из своей картинки: выберите фото или картинку на телефоне или компьютере (файл до ${v.ownBackFileMb} МБ), она обрежется по центру под карту, сожмётся здесь же и сразу станет рубашкой — кнопка «Своя» с маленьким образцом. Новая картинка заменяет прежнюю; на мелких картах видны цвет и крупный рисунок. Встроенную рубашку можно выбрать в любой момент, а «Своя» остаётся и выбирается снова без загрузки. «Удалить свою рубашку» — картинки больше нет, рубашка «Как у стола». Своя картинка — только на этом телефоне: другим игрокам комнаты и на сервер она не уходит, в копию не идёт. Картинку не открыть — «Не удалось открыть картинку», не хватило места — «Не хватило места на устройстве — рубашка не сохранена»; прежняя рубашка остаётся.`,
        `«Колода»: «Четыре цвета» (сначала — пики чёрные, черви красные, бубны синие, трефы зелёные) или «Две масти цветом» — черви и бубны красные, пики и трефы чёрные; выбор «Две масти цветом» запоминается, даже если больше ничего не менять; так карты выглядят везде — за столом, в прошлой раздаче, истории раздач и прошлых вечерах. Под колодой — образец: туз, король, дама и валет каждой масти.`,
        `«Лицо карт»: «Крупное» (сначала — ранг и масть одной строкой по центру белой карты), «Классическое» — белая карта, в левом верхнем углу ранг и под ним масть, крупная масть по центру, или «Цветное» — карта целиком залита цветом масти по колоде (колода «Четыре цвета» — пики чёрные, черви красные, бубны синие, трефы зелёные; «Две масти цветом» — красные и чёрные), ранг и масть белые, крупный ранг по центру и маленький в углу. Мелкие карты — у чужих мест, в пятёрке победителя, на столе и в казино на телефоне — в лицах «Классическое» и «Цветное» показывают ранг над мастью, без угла: иначе не прочесть. Образец колоды сразу рисуется выбранным лицом; выбор, и «Крупное» тоже, запоминается. Выбор сохраняется сразу, у других игроков стол выглядит по-своему. Тёмно-синее и чёрное сукно, «Фишка», тёмная и своя рубашка есть только здесь — ведущему при создании комнаты доступны прежние четыре. Выбор вида есть в копии, кроме своей картинки рубашки.`,
        '«Аватарка» — ваша аватарка у места за столом: «По умолчанию» (рисунок по имени), один из десяти рисунков или своя картинка; подробно — в разделе «Вид стола». Выбранный рисунок есть в копии, своей картинки там нет.',
        `На широком окне (ноутбук, монитор) в «Вид стола» ещё два выбора для столов покера. «Размер стола» — ползунок от ${v.tableSizeMin} до ${v.tableSizeMax} % (сначала ${v.tableSizeMax} % — во всё место; больше нельзя — стол перестал бы помещаться в окно): меньше — стол по центру, места тоже мельче. «Панель ставок» — «Маленькая», «Средняя» (сначала — как была) или «Крупная». Действуют сразу на всех столах этого устройства: в комнате, на одном телефоне и против ботов. «Сбросить размер стола и панели» — снова ${v.tableSizeMax} % и «Средняя». На телефоне и планшете этих выборов нет: маленький стол на девять–десять мест не вместил бы места, а маленькая панель — кнопки под палец. Размер стола и панели есть в копии.`,
        ] },
        { title: 'Заметки, копия, прошлые вечера и демо', text: [
        '«Заметки об игроках», «Цвета заметок» — восемь цветов с подписями: зелёный — «фиш», красный — «маньяк», синий — «тайтовый», фиолетовый — «регуляр», оранжевый — «блефует», жёлтый — «не верить», голубой — «колл-станция», серый — «другое». Впишите свою подпись — она сохраняется сразу и видна везде, где стоит этот цвет: за столом и в карточке игрока. Стёрли подпись — снова по умолчанию. Сами заметки пишутся за столом покера и в карточке игрока (раздел «Заметки об игроках»).',
        '«Копия данных» — файл со всеми играми и тем, что хранится только на этом телефоне; подробно — в разделе «Данные».',
        'Там же карточка «Прошлые вечера» — раздачи покера на этом телефоне: «Удалить вечера против ботов» и «Удалить все прошлые вечера», в скобках — сколько вечеров и раздач. Перед удалением — вопрос с теми же числами: сколько вечеров и раздач сотрётся с этого телефона; вернуть их можно только из файл-копии. Таких вечеров нет — кнопка неактивна, рядом «нет вечеров»; после удаления числа обновляются. Игры учёта не удаляются — у них удаление своё. Игра против ботов ещё идёт, а её вечер удалили — стол на месте, его «История раздач» начинается заново, следующие раздачи пишутся в тот же вечер. У идущей комнаты сервер хранит всю историю — при следующем входе за стол её раздачи запишутся на телефон снова.',
        '«Демо-данные»: «Добавить демо-данные» заводит несколько выдуманных игр с выдуманными игроками — показать приложение, не трогая настоящие игры. Пока они есть, кнопка неактивна. «Удалить демо-данные» убирает все демо-игры и только их. В статистику и в копию демо-игры не идут, постоянные игроки от них не меняются.',
        ] },
      ],
    },
    {
      id: 'sync',
      title: 'Синхронизация',
      about: 'Игры, раздачи, чарты, настройки и заметки — одни и те же на телефоне и ноутбуке: через ваш приватный репозиторий на GitHub, без копии файлом.',
      steps: [
        'На GitHub заведите новый репозиторий — приватный и пустой.',
        'Выпустите токен: Settings → Developer settings → Fine-grained tokens → Generate new token; доступ — только к этому репозиторию, права «Contents: Read and write».',
        'В «Настройках», раздел «Синхронизация»: «Репозиторий данных» — владелец/имя, «Токен доступа» — токен, затем «Проверить доступ».',
        'На втором устройстве — те же репозиторий и токен. Дальше правки ходят сами.',
      ],
      example: `Боря записывает пятницу на телефоне — через ${v.syncQuiet} тишины правка уходит в репозиторий. Дома он открывает приложение на ноутбуке: оно само забирает новое, и вечер с переводами уже там; «Синхронизировать сейчас» — не ждать.`,
      more: [
        { title: 'Что синхронизируется', text: [
        'Зачем: игры учёта, раздачи «Прошлых вечеров», свои чарты, настройки, заметки об игроках и «Вид стола» — одни и те же на телефоне и ноутбуке, без копии файлом. Данные лежат в вашем приватном репозитории на GitHub, приложение само отправляет туда правки и забирает их на другие устройства. Синхронизируется то же, что входит в копию; демо-игры, стол, который идёт сейчас, свои картинки рубашки и аватарки, пароль и адрес сервера — нет. Друзьям без GitHub — по-прежнему копия файлом.',
        ] },
        { title: 'Как завести', text: [
        'Как завести (один раз): на GitHub — новый репозиторий, приватный и пустой. Затем токен: Settings → Developer settings → Fine-grained tokens → Generate new token; доступ — только к этому репозиторию, права «Contents: Read and write»; срок — какой удобно, GitHub покажет дату. В «Настройках», раздел «Синхронизация»: «Репозиторий данных» — владелец/имя (можно вставить ссылку), «Токен доступа» — вставить токен, затем «Проверить доступ»: приложение скажет, найден ли репозиторий и приватный ли он. Подсказка «Как завести репозиторий и токен» — там же.',
        ] },
        { title: 'Второе устройство и обмен', text: [
        'Второе устройство: те же репозиторий и токен. Первый обмен сначала забирает всё из репозитория, потом отправляет своё — ничего не теряется, вечера с обоих устройств сходятся в одно.',
        'Постоянные игроки: списки складываются — после обмена на обоих устройствах все, кто был на любом из них. Одинаковое имя — один человек: в списке он один раз, и игры с обоих устройств считаются ему. Убрали игрока на одном — он пропадёт и на другом, если там его позже не переименовали; переименовали — новое имя придёт на оба, прошлые игры останутся за ним. Порядок — оттуда, где переставляли последним, новые встают в конец. Курс, закуп, быстрые суммы и окно сравнения сходятся каждый сам по себе: поменяли на одном закуп, а на другом курс — останутся обе правки. Пока на одном из устройств старая версия приложения, убранный на нём игрок может вернуться, а порядок — сброситься: обновите приложение на обоих.',
        `Дальше всё само: правка уходит через ${v.syncQuiet} тишины, при возврате в приложение оно забирает новое (не чаще раза в ${v.syncGap}), «Синхронизировать сейчас» — сразу. Если одну и ту же игру, раздачу, чарт, имя игрока или настройку правили на двух устройствах, остаётся поздняя правка. Связь с игроком, поставленная «Найти в играх», правке той же игры уступает — тогда нажмите «Найти в играх» ещё раз. Удаление игр, раздач и чартов тоже доходит до другого устройства: метка об удалении живёт ${v.tombstoneDays} дней; устройство, которое не открывали дольше, удалённое не вернёт — его правки, сделанные на нём, вернут.`,
        ] },
        { title: 'Состояние и ошибки', text: [
        `Состояние — строкой и точкой у заголовка раздела: «Отправлено в …» — всё ушло, серая точка и «Ждут отправки: …» — правки ещё не ушли, «Ждёт сети» — связи нет: правки уедут сами, как только телефон снова поймает сеть, приложение закрывать и открывать не нужно (свёрнутое отправит их, когда вы в него вернётесь). Красная точка — ошибка словами. Связь слабая или GitHub временно не отвечает — приложение повторит само: через ${v.syncRetry}, потом всё реже. Другое устройство отправляло в то же время — повтор через ${v.syncRetry}. Без сети и без настройки приложение работает как раньше, ошибка синхронизации записи не мешает. За столом покера влитое с другого устройства на стол не влияет; «Прошлые вечера», игры, чарты и «Настройки» перечитываются сами.`,
        ] },
        { title: 'Токен', text: [
        `Токен и имя репозитория хранятся только на этом устройстве — в копию данных и в репозиторий не попадают. «Забыть токен» стирает токен с этого устройства (с вопросом), «Заменить» — вставить новый. За ${v.tokenWarnDays} дней до конца срока раздел предупреждает, что токен истекает.`,
        '«Токен истёк» или «Токен не принят»: на GitHub — Settings → Developer settings → Fine-grained tokens → выпустить новый токен с теми же правами (или «Regenerate token» у прежнего), в разделе «Синхронизация» — «Заменить» и вставить новый. Данные никуда не делись: правки, сделанные без синхронизации, уйдут с первым обменом.',
        ] },
      ],
    },
    {
      id: 'transfers',
      title: 'Как считаются переводы',
      about: 'Из записей вечера — итог каждого в фишках и рублях, а из итогов — как можно меньше переводов, кто кому сколько.',
      steps: [
        'Итог игрока — выведено минус закуплено с докупами. В рублях — фишки, умноженные на курс игры.',
        'Игра сходится, когда фишек выведено столько же, сколько закуплено. Пока не сходится, переводов нет — итог пишет, сколько не хватает.',
        'Переводы: тот, кто больше всех в минусе, платит тому, кто больше всех в плюсе, и так, пока все не на нуле.',
        'Переводов всегда меньше, чем игроков с ненулевым итогом.',
      ],
      example: `Пятница у Бори, курс ${v.rate}: ${v.fridayEntries}. Итоги: ${v.fridayTotals}; ${v.fridayBalance}. Переводы: ${v.fridayTransfers}. Дима при своих — ему переводов нет.`,
      more: [
        { title: 'С казино', text: [
        'С казино всё считается в рублях: к покеру прибавляется сумма раундов, переводы — по итого. При дробном курсе может остаться копейка без перевода.',
        ] },
      ],
    },
    {
      id: 'data',
      title: 'Данные',
      about: 'Игры хранятся только на этом телефоне и работают без сети. Чтобы не потерять их — копия файлом или синхронизация.',
      steps: [
        '«Настройки» → «Копия данных» → «Сохранить копию» — проверьте, что файл сохранился.',
        '«Поделиться копией» (если телефон умеет) — отправьте файл, например, себе в Телеграм.',
        'Там же видно, когда была последняя копия на этом устройстве и сколько игр заведено или изменено после неё.',
        'На другом телефоне — «Восстановить из копии» и файл: добавятся игры, которых здесь нет, ничего не перезапишется.',
      ],
      example: 'После вечера «Пятница у Бори» Боря нажимает «Поделиться копией» и отправляет файл себе в Телеграм. Через месяц у него новый телефон: «Восстановить из копии» → «Добавлено …, уже были …» — пятница со всеми записями на месте, Аня, Вера и Гена снова в постоянных игроках.',
      more: [
        { title: 'Где хранятся игры', text: [
        'Игры хранятся только в этом браузере на этом телефоне: никуда не отправляются, приложение работает без сети. Очистка данных сайта или новый телефон их сотрут. Своё между своими устройствами — синхронизацией через приватный репозиторий (раздел «Синхронизация»).',
        ] },
        { title: 'Копия и когда она была', text: [
        'В «Настройках», «Копия данных»: «Сохранить копию» отдаёт браузеру файл со всеми играми, настройками, раздачами «Прошлых вечеров» покера, заметками об игроках, видом и размером стола, своей быстрой комнатой, показом в больших блайндах, шагом колеса и «−»/«+», быстрыми ставками, оформлением, своими чартами тренажёра и своими играми покера — проверьте, что он сохранился; «Поделиться копией» (если телефон умеет) отправляет его, например, себе в Телеграм.',
        'Там же — когда была последняя копия на этом устройстве и сколько игр заведено или изменено после неё. Закрытое без отправки «Поделиться» копией не считается. Очистка данных сайта стирает и эту дату — тогда «Копию на этом устройстве ещё не делали».',
        ] },
        { title: 'Восстановление', text: [
        '«Восстановить из копии» добавляет из файла игры, которых здесь нет, и ничего не перезаписывает: «Добавлено …, уже были …». Так игры переносятся на другой телефон. Постоянные игроки из копии: кто здесь уже есть (тот же или с тем же именем), тот и остаётся, а его игры из копии привязываются к нему; новых приложение дописывает в конец списка. Курс и закуп новой игры, быстрые суммы и окно сравнения из копии не берутся — на этом телефоне они остаются свои.',
        ] },
        { title: 'Раздачи, заметки и вид стола', text: [
        'Раздачи «Прошлых вечеров» покера тоже хранятся только на этом телефоне и входят в копию: восстановление добавляет раздачи, которых здесь нет, — «раздач покера добавлено …», — а уже записанные не трогает. Копия старой версии, без раздач, восстанавливается как раньше. Раздач много — копия больше: тысячи раздач — несколько мегабайт.',
        'Заметки об игроках и подписи цветов тоже хранятся только на этом телефоне и входят в копию: восстановление добавляет заметки игроков, у которых здесь заметки нет, — «заметок об игроках добавлено …», — а свои не трогает; подписи — только у цветов, которые здесь не переименованы. Копия старой версии, без заметок, восстанавливается как раньше.',
        'Свой «Вид стола» (сукно, рубашка, колода, лицо карт, аватарка) тоже входит в копию: восстановление берёт из неё то, что на этом телефоне не выбрано («Как у стола», колода, лицо карт и аватарка, если их здесь не выбирали), а свой выбор не трогает — и выбранные здесь «Две масти цветом» и «Крупное» тоже. Копия старой версии, без вида или без лица карт, восстанавливается как раньше и колоду и лицо не меняет. Своей картинки рубашки в копии нет: в ней вместо «Своей» — «Как у стола», а на другом телефоне картинку выбирают заново; восстановление свою картинку на этом телефоне не трогает. Так же своя картинка аватарки: в копии вместо «Своей» — «По умолчанию», выбранный рисунок из набора — есть.',
        ] },
        { title: 'Быстрая комната, ставки и оформление', text: [
        'Своя «Быстрая комната», «Стеки и ставки в больших блайндах», «Шаг колеса и «−»/«+»», «Быстрые ставки», размер стола и панели ставок — так же: восстановление берёт из копии то, что на этом телефоне не задано, а заданное здесь не трогает. Копия старой версии, без них, восстанавливается как раньше.',
        '«Оформление» — так же: если на этом телефоне гамму не выбирали, восстановление берёт её из копии и цвета меняются сразу; выбранная здесь — даже «Ночь» — остаётся. Копия без оформления гамму не меняет.',
        ] },
        { title: 'Чарты и свои игры', text: [
        'Свои чарты «Тренажёра» тоже хранятся только на этом телефоне и входят в копию: восстановление добавляет чарты, которых здесь нет, — «чартов добавлено …», — а свои, даже изменённые после копии, не трогает. Копия старой версии, без чартов, восстанавливается как раньше. Копию с чартами старая версия приложения не прочтёт — скажет обновить приложение.',
        'Свои игры покера тоже хранятся только на этом телефоне и входят в копию: восстановление добавляет игры, которых здесь нет, — «своих игр добавлено …», — а свои, даже изменённые после копии, не трогает. Копия старой версии, без своих игр, восстанавливается как раньше; новую копию старая версия приложения не прочтёт — скажет обновить приложение.',
        ] },
        { title: 'Что в копию не идёт', text: [
        'Адрес сервера, пароль компании, «Звук «Ваш ход»», «Анимация карт», выборы казино-стола, «Мои карты всегда открыты», «HUD у мест» (коротко или подробно), «Аватарки: показывать / не показывать», какие разделы «Настроек» развёрнуты и свои картинки рубашки и аватарки в копию не идут — они только для этого устройства.',
        ] },
      ],
    },
    {
      id: 'trouble',
      title: 'Если что-то не так',
      about: 'Частые сбои учёта и что с ними делать. Ошибку приложения или идею можно отправить разработчику прямо отсюда.',
      steps: [
        '«Не хватает … фишек» — у кого-то не записан выход: найдите его и нажмите «Выход».',
        '«Выведено больше, чем закуплено» — лишний выход или забытый докуп: проверьте записи, ошибочную уберите ✕.',
        'Записи не правятся: в закрытой игре нажмите «Открыть снова».',
        'Игрока нет в статистике — он гость, или его игры не закрыты. Пропали игры — восстановите их из копии в «Настройках».',
        'Нашли ошибку или есть идея — «Сообщить об ошибке или идее» внизу «Настроек» и внизу «Справки».',
      ],
      example: `Пятница у Бори: Дима ушёл, не записав выход, — в «Итоге» ${v.fridayShort}. Боря нажимает у Димы «Выход» и вписывает его фишки — ${v.fridayBalance}, и переводы появились.`,
      more: [
        { title: 'Гость и статистика', text: [
        'Гостя можно добавить в «Постоянные игроки» в настройках: в новых играх связь появится сама, в прошлых — через «Найти в играх» там же («Настройки» → «Игроки»).',
        ] },
        { title: 'Копия', text: [
        'Пропали игры — восстановите их из копии в «Настройках». Сохраняйте копию время от времени.',
        ] },
        { title: 'Сообщить об ошибке или идее', text: [
        'Нашли ошибку или есть идея — напишите разработчику прямо из приложения: внизу «Настроек» и внизу «Справки» — кнопка «Сообщить об ошибке или идее». В окне — вид отзыва: «Ошибка», «Пожелание» (сначала) или «Идея», текст отзыва (под полем — сколько знаков набрано из возможных) и «Как вас подписать (по желанию)». «Отправить» доступна, когда в тексте хотя бы три знака. Отзыв увидит только разработчик, аккаунт GitHub не нужен; не пишите паролей и личного. Вместе с текстом сами уходят версия приложения, сборка, откуда открыли окно, ширина окна, гамма и браузер — всё это видно в «Что приложится»; игр, имён, сумм, заметок, кода комнаты и синхронизации там нет. Ушло — «Спасибо, отправлено», текст и подпись очищаются. Нет связи или ответа долго нет — «Не получилось — попробуйте позже», текст остаётся: окно можно закрыть кнопкой «Закрыть» и открыть снова — набранное на месте, пока его не отправили. Без нажатия «Отправить» ничего никуда не уходит.',
        ] },
      ],
    },
  ]
}
