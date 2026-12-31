import { describe, expect, it } from 'vitest'
import { formatBB, formatNumber, formatRub } from '../calc/format'
import { OWN_PRESETS } from '../calc/ownGameForm'
import { DEFAULT_TABLES } from '../calc/casinoDeal'
import { balance, playerTotals } from '../calc/totals'
import { transfers } from '../calc/transfers'
import {
  allHelpSections,
  FRIDAY,
  FRIDAY_CASINO_WINNERS,
  HELP_VALUES,
  helpGroups,
  helpSectionById,
  helpSections,
  OWN_SERVER_DOC,
  sectionParagraphs,
  type HelpSection,
  type HelpValues,
} from './helpText'

// Вместо чисел — метка: цифра в выводе значит, что число вписано в текст руками
const PLACEHOLDERS: HelpValues = {
  clockHours: '‹часов игры›',
  clockPlayers: '‹игроков у часов›',
  clockLevels: '‹своя длина уровня›',
  clockStep: '‹минут строки›',
  clockBreakEvery: '‹уровней до перерыва›',
  clockBreakMinutes: '‹перерыв часов›',
  clockMinuteButtons: '‹кнопки минут›',
  videoStart: '‹счёт сначала›',
  videoBets: '‹ставка от и до›',
  videoBetMax: '‹наибольшая ставка›',
  videoPays: '‹выплаты›',
  videoRoyal: '‹роял при наибольшей ставке›',
  videoLoan: '‹взять ещё›',
  videoKeys: '‹клавиши карт›',
  videoChange: '‹кнопка обмена карт›',
  videoWin: '‹строка выигрыша›',
  videoAfter: '‹счёт после выигрыша›',
  rate: '‹курс›',
  buyin: '‹закуп›',
  amounts: '‹суммы›',
  window: '‹окно›',
  minWindow: '‹окно от›',
  maxWindow: '‹окно до›',
  blinds: '‹блайнды›',
  takeover: '‹без ведущего›',
  turnPresets: '‹время на ход›',
  turnMin: '‹своё от›',
  turnMax: '‹своё до›',
  sitOutAfter: '‹истечений›',
  timeBankPresets: '‹запас›',
  timeBankEvery: '‹раздач до пополнения›',
  timeBankAdd: '‹пополнение›',
  timeBankMax: '‹запас не больше›',
  tipTurn: '‹совет: ход›',
  tipBank: '‹совет: запас›',
  autoStartPauses: '‹паузы›',
  showdownSeconds: '‹пауза вскрытия›',
  casinoStake: '‹ставка казино›',
  casinoTables: '‹столов казино›',
  casinoSeats: '‹мест казино›',
  tournamentBuyIn: '‹бай-ин›',
  levelMinutes: '‹минут на уровень›',
  prizeRule: '‹призы›',
  tournamentRate: '‹курс турнира›',
  hudFewHands: '‹мало раздач›',
  hudFirmHands: '‹твёрдое чтение›',
  botsMin: '‹ботов от›',
  botsMax: '‹ботов до›',
  botsDefault: '‹ботов сначала›',
  botPause: '‹пауза бота›',
  pushFold: '‹пуш-фолд›',
  forgottenHours: '‹забыли закрыть›',
  dealSeconds: '‹раздача летит›',
  streetSeconds: '‹улица летит›',
  coolerBB: '‹кулер от ББ›',
  autoOpenChoices: '‹столы сами›',
  autoOpenDefault: '‹столы сами сначала›',
  flipSeconds: '‹стол переворачивается›',
  mixVoteSeconds: '‹голосование микса›',
  programFirst: '‹набор сначала›',
  programSets: '‹готовые наборы›',
  programLines: '‹строки набора›',
  programMin: '‹игр в программе от›',
  programMax: '‹игр в программе до›',
  programGone: '‹игра выпала›',
  programHands: '‹раздач на игру›',
  programHandsMax: '‹раздач на игру до›',
  programMinutes: '‹минут на игру›',
  programMinutesMin: '‹минут на игру от›',
  programMinutesMax: '‹минут на игру до›',
  programSeats: '‹тесные игры›',
  runVoteSeconds: '‹выбор прогона›',
  muckVoteSeconds: '‹пауза мака›',
  quickBetsPot: '‹ставки после флопа›',
  quickBetsPre: '‹ставки до флопа›',
  quickBetsReraise: '‹перерейз до флопа›',
  quickBetsMax: '‹своих ставок до›',
  potPctMin: '‹доля банка от›',
  potPctMax: '‹доля банка до›',
  preMin: '‹ББ от›',
  preMax: '‹ББ до›',
  bbExample: '‹в ББ›',
  tableSizeMin: '‹размер стола от›',
  tableSizeMax: '‹размер стола до›',
  potSnaps: '‹прилипает после флопа›',
  reraiseSnaps: '‹прилипает после рейза›',
  betSteps: '‹шаг колеса›',
  betShareBB: '‹доля банка в ББ›',
  betShareChips: '‹доля банка в фишках›',
  trainerSidesMin: '‹сторон от›',
  trainerSidesMax: '‹сторон до›',
  trainerWeights: '‹веса касания›',
  trainerSamples: '‹досдач в выборке›',
  trainerExample: '‹диапазон текстом›',
  chartsGame: '‹игра чартов›',
  chartsRounding: '‹округление чартов›',
  chartGroups: '‹группы чартов›',
  chartButtons: '‹кнопки ситуаций›',
  chartAllin: '‹кнопки против олл-ина›',
  chartTitle: '‹фраза над чартом›',
  aiChartName: '‹имя чарта от ИИ›',
  aiShareSum: '‹доли ИИ в сумме›',
  ownBackFileMb: '‹своя рубашка, МБ›',
  ownNameMax: '‹название своей игры до›',
  ownHoleMin: '‹карт на руках от›',
  ownHoleMax: '‹карт на руках до›',
  ownDecks: '‹колоды своей игры›',
  ownShortDeck: '‹колода шорт-дека›',
  ownRoundMax: '‹карт в круге до›',
  ownRoundsMax: '‹кругов до›',
  ownNoBoardHoleMin: '‹карт без стола от›',
  ownBetRounds: '‹кнопки кругов торгов›',
  ownNoBoardLineExample: '‹строка игры без стола›',
  ownNoBoardPreset: '‹готовая без стола›',
  ownFifthStage: '‹пятый круг без карт›',
  ownBoardMin: '‹карт стола от›',
  ownBoardMax: '‹карт стола до›',
  ownBoardStart: '‹круги сначала›',
  ownBoardsChoices: '‹кнопки бордов›',
  ownBoardsHint: '‹подпись бордов›',
  ownBoardsLineExample: '‹строка игры с бордами›',
  ownBoardsSeatsExample: '‹места омахи с бордами›',
  ownBoardsRule: '‹правило бордов›',
  ownBoardsTags: '‹подписи бордов›',
  ownBoardsHandExample: '‹рука по бордам›',
  ownRevealLineExample: '‹строка игры с открытием›',
  ownRevealHint: '‹подпись обязательного открытия›',
  ownFlipAnyHint: '‹подпись открытия по желанию›',
  ownRevealSeconds: '‹секунд на выбор карт›',
  ownPickLine: '‹полоса выбора карт›',
  ownFlipConfirm: '‹вопрос перед открытием›',
  ownFlipLine: '‹строка открытия по желанию›',
  ownRevealLine: '‹строка обязательного открытия›',
  ownDiscardChoices: '‹кнопки сброса›',
  ownDiscardHint: '‹подпись сброса›',
  ownDiscardLineExample: '‹строка игры со сбросом›',
  ownDiscardPickLine: '‹полоса сброса›',
  ownDiscardLine: '‹строка сброса в ходе раздачи›',
  ownSeatsMax: '‹мест своей игры до›',
  roomSeats: '‹мест в комнате›',
  ownGamesMax: '‹своих игр до›',
  ownTableGamesMax: '‹своих игр за столом до›',
  ownLeftOutExample: '‹кто не войдёт за стол›',
  ownDrawChoices: '‹кнопки обменов›',
  ownDrawsHint: '‹подпись обменов›',
  ownDrawHole: '‹карт в дро›',
  ownDrawSeats: '‹мест в дро до›',
  ownDrawSeconds: '‹секунд на обмен›',
  ownDrawPresets: '‹готовые дро›',
  ownDrawLineExample: '‹строка дро›',
  ownBadugiHole: '‹карт в бадуги›',
  ownBadugiSeats: '‹мест в бадуги до›',
  ownBadugiHint: '‹подпись бадуги›',
  ownBadugiExtra: '‹пример руки бадуги›',
  ownBadugiCompare: '‹чья рука бадуги сильнее›',
  ownBadugiHands: '‹подписи руки бадуги›',
  ownBadugiPreset: '‹готовая бадуги›',
  ownBadugiLineExample: '‹строка бадуги›',
  ownDrawStage: '‹который обмен›',
  ownDrawButton: '‹кнопка обмена›',
  ownDrawMark: '‹сколько сменил›',
  ownDrawRound: '‹круг после обмена›',
  ownDrawMoves: '‹строка обмена в ходе раздачи›',
  ownStudChoices: '‹кнопки стада›',
  ownStudSevenHint: '‹раскладка семи карт›',
  ownStudFiveHint: '‹раскладка пяти карт›',
  ownStudSeats: '‹мест в стаде до›',
  ownStudBlinds: '‹блайнды и ход стада›',
  ownStudPresets: '‹готовые стады›',
  ownStudLineExample: '‹строка стада›',
  ownStudStreet: '‹первая улица стада›',
  ownStartChoices: '‹кнопки, кто начинает›',
  ownBringInLineExample: '‹строка стада с bring-in›',
  ownBringInBlinds: '‹блайнды примера bring-in›',
  ownBringInAnte: '‹анте примера bring-in›',
  ownBringInButtons: '‹кнопки bring-in›',
  ownBringInShort: '‹bring-in олл-ином›',
  ownBringInLine: '‹строка над столом с bring-in›',
  ownLineExample: '‹строка своей игры›',
  ownOpenLineExample: '‹строка своей игры с открытыми›',
  ownHiLoLineExample: '‹строка своей игры хай/лоу›',
  ownPreBoardLineExample: '‹строка своей игры с картой с руками›',
  ownPreBoardChoices: '‹кнопки карты с руками›',
  ownNoCardsButton: '‹кнопка без карт›',
  ownNoCardsLabel: '‹подпись без карт›',
  ownRoundsHint: '‹подпись под кругами›',
  ownNoCardsExample: '‹круги с паузой›',
  ownNoCardsLineExample: '‹строка игры с паузой›',
  ownNoCardsStage: '‹круг без карт за столом›',
  ownNoCardsStreet: '‹круг без карт в истории›',
  ownLowChoices: '‹кнопки квалификатора›',
  ownWinChoices: '‹кнопки кто берёт банк›',
  ownLowball27Hint: '‹подпись первой шкалы лоуболла›',
  ownLowballA5Hint: '‹подпись второй шкалы лоуболла›',
  ownLowballLineExample: '‹строка игры с лоуболлом›',
  ownLowballPresets: '‹готовые игры с лоуболлом›',
  ownPresets: '‹готовые игры›',
  ownPresetName: '‹готовая игра примера›',
  ownFixedExample: '‹пример фикс-лимита›',
  ownFixedStakes: '‹ставки фикс-лимита›',
  ownServerDoc: '‹свой сервер›',
  bombBbMin: '‹взнос от›',
  bombBbMax: '‹взнос до›',
  bombBoardsMin: '‹бордов от›',
  bombBoardsMax: '‹бордов до›',
  bombOnlyButton: '‹только по кнопке›',
  bombCardsExample: '‹карт не хватит›',
  bombDefault: '‹бомб-пот сначала›',
  bombBadge: '‹плашка бомб-пота›',
  bombRule: '‹правило бомб-пота›',
  breakEvery: '‹перерыв каждые›',
  breakMinutes: '‹длина перерыва›',
  breakMore: '‹продлить перерыв›',
  dealVoteSeconds: '‹срок сделки›',
  syncQuiet: '‹тишина синхронизации›',
  syncGap: '‹возврат не чаще›',
  syncRetry: '‹повтор гонки›',
  tokenWarnDays: '‹предупреждение о токене›',
  tombstoneDays: '‹метка живёт›',
  erasedDays: '‹помнит стёртое›',
  fridayEntries: '‹записи пятницы›',
  fridaySummary: '‹строка пятницы в играх›',
  fridayAnnaOut: '‹выход Ани›',
  fridayAnna: '‹итог Ани›',
  fridayTotals: '‹итоги пятницы›',
  fridayBalance: '‹пятница сходится›',
  fridayShort: '‹пятнице не хватает›',
  fridayTransfers: '‹переводы пятницы›',
  casinoBankExample: '‹банк раунда пятницы›',
  casinoRoundExample: '‹итог раунда пятницы›',
  windowNext: '‹сравнение с игры›',
  windowTwice: '‹промежутки с игры›',
}

// Числа, как их пишет formatNumber и formatRub: между разрядами и перед ₽ — неразрывный пробел
const nb = (text: string) => text.replace(/(\d) (?=\d{3}\b)/g, '$1 ').replace(/ ₽/g, ' ₽')

// Абзацы для проверки длины: что это, шаги, пример, абзацы подробностей (без их заголовков)
function paragraphsOf(s: HelpSection): string[] {
  return [s.about, ...s.steps, s.example, ...s.more.flatMap((m) => m.text)]
}

// Код приложения и сервера комнат текстом — без тестов и без самой справки
const SOURCES = import.meta.glob<string>(
  ['../**/*.{ts,tsx}', '../../server/src/**/*.ts', '!../**/*.test.ts', '!../../server/src/**/*.test.ts', '!./helpText.ts'],
  { query: '?raw', import: 'default', eager: true },
)

// «…» в справке, которых нет строкой в коде: формат ввода, примеры, термины, чужие экраны
const NOT_IN_CODE = new Set<string>([
  'имена через запятую и число в рублях',
  'Эрик … % · Артём … % · Оля … % · ещё …',
  '≈ −… ₽',
  'сильная рука или блеф',
  'олл-ин или пас',
  'VPIP/PFR · раздач',
  'Update branch',
  'Свой сервер покера',
  'Regenerate token',
  'Пятница у Бори', // выдуманный вечер примеров (Р-131)
  'Пятничная', // своя игра примера «Свои игры» (#370)
])

// В справке — в другом падеже или собрано из частей; в коде — эти части
const IN_CODE_AS: Record<string, string[]> = {
  'Анимацией карт': ['Анимация карт'],
  'Программе вечера': ['Программа вечера'],
  'Олл-ина': ['Олл-ин'],
  'Истории раздач': ['История раздач'],
  'Прошлых вечеров': ['Прошлые вечера'],
  Покером: ['Покер'],
  Ходах: ['Ходы'],
  Выходом: ['Выход'],
  половине: ['половины'],
  'Шансы: Да': ['Шансы', 'Да'],
  'Шансы: Нет': ['Шансы', 'Нет'],
  'Омаха, без лимита': ['Омаха, ', 'без лимита'],
  'Омаха, фикс-лимит': ['Омаха, ', 'фикс-лимит'],
  'Холдем, фикс-лимит': ['Холдем, ', 'фикс-лимит'],
  'Имя (батон) предлагает омаху': ['(батон) предлагает'],
  'Следующая раздача — омаха': ['Следующая раздача — '],
  'Остаёмся в холдем': ['Остаёмся в '],
  'Показать первую': ['Показать', 'первую'],
  'Показать вторую': ['Показать', 'вторую'],
}

// Части «…», которые должны быть в коде: многоточие и N — изменяемое (число, имя), короче двух знаков — не в счёт
function partsOf(quoted: string): string[] {
  return (
    IN_CODE_AS[quoted] ??
    quoted
      .replace(/\bN\b/g, '…')
      .split('…')
      .map((x) => x.trim())
      .filter((x) => x.length > 1)
  )
}

describe('справка', () => {
  // #245: разделы — группами, по порядку экранов
  it('группы и разделы в них — по экранам приложения', () => {
    expect(helpGroups(HELP_VALUES).map((g) => [g.title, g.sections.map((s) => s.title)])).toEqual([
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
    ])
  })

  it('каждый раздел — ровно в одной группе, пустых групп нет', () => {
    const inGroups = helpGroups(HELP_VALUES).flatMap((g) => g.sections.map((s) => s.title))
    const written = allHelpSections(HELP_VALUES).map((s) => s.title)
    expect(new Set(written).size).toBe(written.length)
    expect([...inGroups].sort()).toEqual([...written].sort())
    for (const g of helpGroups(HELP_VALUES)) expect(g.sections.length).toBeGreaterThan(0)
    expect(helpSections(HELP_VALUES).map((s) => s.title)).toEqual(inGroups)
    // Адрес раздела (#/help/<id>) — у каждого свой, латиницей
    const ids = allHelpSections(HELP_VALUES).map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z-]*$/)
  })

  // Р-131: адрес без раздела и неизвестный — первый раздел первой группы; известный — этот раздел и его группа
  it('раздел по адресу', () => {
    const groups = helpGroups(HELP_VALUES)
    expect(helpSectionById(groups, null).section.title).toBe('Игры')
    expect(helpSectionById(groups, 'net-takogo').section.title).toBe('Игры')
    const end = helpSectionById(groups, 'end')
    expect([end.group.title, end.section.title]).toEqual(['Покер: за столом', 'Конец игры и связь'])
  })

  // Ссылки с экранов прямо на раздел (#/help/<id>) — на существующие разделы; «Подробнее» о версии сервера — на «Конец игры и связь»
  it('ссылки экранов на разделы справки — на существующие разделы', () => {
    const ids = new Set(allHelpSections(HELP_VALUES).map((s) => s.id))
    const linked = Object.values(SOURCES).flatMap((code) => [...code.matchAll(/#\/help\/([a-z-]+)/g)].map((m) => m[1]))
    expect(linked).toContain('end')
    expect(linked.filter((id) => !ids.has(id))).toEqual([])
    expect(helpSectionById(helpGroups(HELP_VALUES), 'end').section.title).toBe('Конец игры и связь')
  })

  // Ссылка «раздел «…»» в тексте ведёт на заголовок раздела справки
  it('ссылки на разделы — на существующие разделы', () => {
    const titles = new Set(allHelpSections(PLACEHOLDERS).map((s) => s.title))
    const missing = new Set<string>()
    for (const p of allHelpSections(PLACEHOLDERS).flatMap(sectionParagraphs)) {
      for (const [, title] of p.matchAll(/раздел(?:е|а)? «([^«»]+)»/g)) {
        if (title !== 'Настроек' && !titles.has(title)) missing.add(title)
      }
    }
    expect([...missing]).toEqual([])
  })

  it('раздел о сервере в «Настройках» ведёт на инструкцию «Свой сервер покера»', () => {
    expect(OWN_SERVER_DOC).toBe('https://github.com/goigolden88/Magic_Fishki/blob/main/docs/Свой%20сервер%20покера.md')
    const settings = allHelpSections(HELP_VALUES).find((s) => s.title === 'Настройки')
    expect(settings && sectionParagraphs(settings).find((p) => p.includes('«Адрес сервера»'))).toContain(OWN_SERVER_DOC)
  })

  // Длинный раздел — абзацами по темам (#245): «Против ботов» был одним абзацем в несколько тысяч знаков.
  // У раздела нового вида — что это, каждый шаг, пример и каждый абзац подробностей
  it('абзацы — не длиннее трёх тысяч знаков', () => {
    const long = allHelpSections(HELP_VALUES)
      .flatMap((s) => paragraphsOf(s).map((p) => [s.title, p.length] as const))
      .filter(([, n]) => n > 3000)
    expect(long).toEqual([])
  })

  // Р-131, #370: все разделы одного устройства — что это не длиннее трёхсот знаков, три–пять шагов, пример
  // из «Пятницы у Бори», подробности с текстом
  it('все разделы — что это, шаги, пример, подробности', () => {
    const sections = allHelpSections(HELP_VALUES)
    expect(sections.length).toBe(34)
    for (const s of sections) {
      expect(s.about.length, s.title).toBeLessThanOrEqual(300)
      expect(s.about.length, s.title).toBeGreaterThan(0)
      expect(s.steps.length, s.title).toBeGreaterThanOrEqual(3)
      expect(s.steps.length, s.title).toBeLessThanOrEqual(5)
      expect(s.example, s.title).toMatch(/Бор/)
      expect(s.more.length, s.title).toBeGreaterThan(0)
      for (const m of s.more) expect(m.text.length, `${s.title}: ${m.title}`).toBeGreaterThan(0)
    }
    // Турнир (#369, Р-129) — своими подразделами: перерыв, аддон, сделка поровну
    const subsOf = (title: string) => sections.find((x) => x.title === title)?.more.map((m) => m.title) ?? []
    expect(subsOf('Кэш и турнир')).toEqual(expect.arrayContaining(['Перерыв по расписанию', 'Аддон', 'Сделка поровну']))
    // Свои игры (#370, Р-121…Р-127) — подразделами по полям редактора; пример — своя «Пятничная» из готовых
    expect(subsOf('Свои игры')).toEqual(
      expect.arrayContaining([
        'Готовые игры',
        'Какая игра: без общих карт',
        'Дро: обмен карт',
        'Бадуги',
        'Стад',
        'Стад как в казино: bring-in',
        'Фикс-лимит',
        'Карта стола с руками',
        'Круг торгов без карт',
        'Кто берёт банк: лоуболл',
        'Хай/лоу и квалификатор',
        'Бордов',
        'Открыть свои карты',
        'Сбросить карты',
        'Бомб-пот со своей игрой',
      ]),
    )
    expect(sections.find((x) => x.title === 'Свои игры')?.example).toContain('«Пятничная»')
  })

  // #442: знак — и когда ждут выбора; справка и подпись в «Настройках» — одними словами. Отошедший в турнире обязан
  // начать стад — ставится bring-in, а не «чек или сброс»
  it('звук: ход и каждый выбор, как в «Настройках»; за отошедшего — и bring-in', () => {
    const more = allHelpSections(HELP_VALUES).flatMap((s) => s.more)
    const sound = more.find((m) => m.title === 'Звук хода')?.text.join('\n') ?? ''
    for (const word of ['стол ждёт вашего выбора', 'менять карты', 'сброс', 'открытие своих карт', '«Сколько раз прогнать?»', 'сделка в турнире']) {
      expect(sound).toContain(word)
    }
    expect(Object.values(SOURCES).join('\n')).toContain('когда за столом ваш ход или стол ждёт вашего выбора')
    expect(more.find((m) => m.title === 'Кнопки ведущего')?.text.join('\n')).toContain('сразу чек или сброс, а если в стаде он обязан начать — bring-in')
  })

  // Пример «Пятница у Бори» (Р-131) посчитан по правилам учёта: сходится, переводов меньше, чем игроков не на нуле;
  // раунд казино — на все столы по умолчанию
  it('выдуманный вечер примеров сходится', () => {
    const totals = playerTotals(FRIDAY.players, FRIDAY.entries, FRIDAY.rate)
    expect(balance(totals).ok).toBe(true)
    expect(FRIDAY.players.map((p) => p.name)).toEqual(['Аня', 'Боря', 'Вера', 'Гена', 'Дима'])
    expect(transfers(totals, FRIDAY.rate).length).toBeLessThan(totals.filter((t) => t.chips !== 0).length)
    expect(FRIDAY_CASINO_WINNERS.length).toBe(DEFAULT_TABLES)
  })

  // Р-59: справка называет кнопки и экраны, как в приложении. Каждое «…» в тексте — строка из кода экранов
  // (многоточие в кавычках — изменяемая часть: «Ставка …» — «Ставка» есть в коде); не названия кнопок —
  // примеры, термины и подписи по умолчанию — списком ниже
  // Ссылки «раздел «…»» — на заголовки самой справки
  it('названия в «…» есть в коде', () => {
    const sections = helpSections(PLACEHOLDERS)
    const code = [...Object.values(SOURCES), ...sections.map((s) => s.title)].join('\n')
    const missing = new Set<string>()
    for (const p of sections.flatMap(sectionParagraphs)) {
      for (const [, quoted] of p.matchAll(/«([^«»]+)»/g)) {
        if (quoted.includes('‹') || NOT_IN_CODE.has(quoted)) continue
        if (partsOf(quoted).some((x) => !code.includes(x))) missing.add(quoted)
      }
    }
    expect([...missing]).toEqual([])
  })

  it('проверка названий не пустая: код читается, лишнего в списках нет', () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(50)
    const all = helpSections(PLACEHOLDERS)
      .flatMap(sectionParagraphs)
      .join('\n')
    for (const q of [...NOT_IN_CODE, ...Object.keys(IN_CODE_AS)]) expect(all).toContain(`«${q}»`)
  })

  it('цифрами в тексте ничего не написано', () => {
    for (const s of helpSections(PLACEHOLDERS)) {
      expect(s.title).not.toMatch(/\d/)
      for (const p of sectionParagraphs(s)) expect(p).not.toMatch(/\d/)
    }
  })

  it('каждое число берётся из констант и попадает в текст', () => {
    const all = helpSections(PLACEHOLDERS)
      .flatMap(sectionParagraphs)
      .join('\n')
    for (const mark of Object.values(PLACEHOLDERS)) expect(all).toContain(mark)
  })

  it('числа — те же, что у экранов', () => {
    expect(HELP_VALUES).toEqual({
      clockHours: 'от 1 до 12',
      clockPlayers: 'от 2 до 20',
      clockLevels: 'от 5 до 60',
      clockStep: 'от 1 до 120',
      clockBreakEvery: '4',
      clockBreakMinutes: '10',
      clockMinuteButtons: '«−1 мин» и «+1 мин»',
      videoStart: '200',
      videoBets: 'от 1 до 5',
      videoBetMax: '5',
      videoPays:
        'роял-флеш — 250, стрит-флеш — 50, каре — 25, фулл-хаус — 9, флеш — 6, стрит — 4, тройка — 3, две пары — 2, валеты и старше — 1',
      videoRoyal: '800',
      videoLoan: '«Взять ещё 200»',
      videoKeys: '1–5',
      videoChange: '«Сменить 1 карту»',
      videoWin: '«Флеш — выигрыш 30»',
      videoAfter: '225',
      rate: '0,5',
      buyin: formatNumber(1000),
      amounts: [500, 1000, 2000].map(formatNumber).join(', '),
      window: '5',
      minWindow: '3',
      maxWindow: '10',
      blinds: '5/10',
      takeover: '1',
      turnPresets: '20, 30 или 60',
      turnMin: '10',
      turnMax: '300',
      sitOutAfter: '2',
      timeBankPresets: '15, 30 или 60',
      timeBankEvery: '10',
      timeBankAdd: '5',
      timeBankMax: '60',
      tipTurn: '20',
      tipBank: '30',
      autoStartPauses: '3, 6 и 10',
      casinoStake: formatRub(10_000),
      casinoTables: '5',
      casinoSeats: '10',
      tournamentBuyIn: formatRub(100_000),
      levelMinutes: '15',
      prizeRule: 'до 4 игроков — всё первому, 5–7 — 65/35, от 8 — 50/30/20',
      tournamentRate: '1',
      hudFewHands: '30',
      hudFirmHands: '100',
      botsMin: '1',
      botsMax: '5',
      botsDefault: '3',
      botPause: '1',
      pushFold: '15',
      forgottenHours: '12',
      dealSeconds: '1,5',
      streetSeconds: '1',
      coolerBB: '20',
      autoOpenChoices: '3, 5 или 10',
      autoOpenDefault: '5',
      flipSeconds: '1,5',
      mixVoteSeconds: '15',
      // «Программа вечера» (#423)
      programFirst: '«HORSE»',
      programSets:
        '«HORSE» — холдем фикс-лимит, Омаха хай/лоу (фикс), Razz, 7-Card Stud, Stud хай/лоу; «8 игр» — 2-7 Triple Draw, холдем фикс-лимит, Омаха хай/лоу (фикс), Razz, 7-Card Stud, Stud хай/лоу, холдем без лимита, омаха пот-лимит',
      programLines: '«HORSE, по кругу» или «Свой набор: 4 игры, каждые 20 мин»',
      programMin: '2',
      programMax: '10',
      programGone: '«Из набора выпала 1 игра — её больше нет в „Своих играх“ этого телефона»',
      programHands: '8',
      programHandsMax: '50',
      programMinutes: '20',
      programMinutesMin: '5',
      programMinutesMax: '120',
      programSeats: '«Razz, 7-Card Stud, Stud хай/лоу — до 7 игроков: сядет больше — пропустятся»',
      runVoteSeconds: '10',
      showdownSeconds: '6',
      muckVoteSeconds: '7',
      quickBetsPot: '«⅓ банка», «½ банка», «¾ банка» и «Банк»',
      quickBetsPre: '«2,5 ББ», «3 ББ» и «4 ББ»',
      quickBetsReraise: '«×2,5», «×3» и «Банк»',
      quickBetsMax: '5',
      potPctMin: '10',
      potPctMax: '300',
      preMin: '2',
      preMax: '20',
      tableSizeMin: '70',
      tableSizeMax: '100',
      potSnaps: '33, 50, 66, 75 и 100',
      reraiseSnaps: '«×2,5» и «×3»',
      betSteps: `«${formatBB(10, 10)}» (сначала) или «${formatBB(5, 10)}»`,
      betShareBB: `«66 % банка · ${formatBB(1200, 100)}»`,
      betShareChips: `«66 % банка · ${formatNumber(1200)}»`,
      trainerSidesMin: '2',
      trainerSidesMax: '6',
      trainerWeights: '«100 %» (сначала), «75 %», «50 %», «25 %» или «0 %»',
      trainerSamples: formatNumber(20_000),
      trainerExample: '«77+, A9s+, AJo+, AKs:0.5»',
      chartsGame: '6-макс, 100 ББ',
      aiChartName: '«Чарт от ИИ»',
      aiShareSum: 'от 0,99 до 1,01',
      ownBackFileMb: '20',
      ownNameMax: '24',
      ownHoleMin: '2',
      ownHoleMax: '7',
      ownDecks: '«52 карты» или «36 карт»',
      ownShortDeck: '«36 карт»',
      ownRoundMax: '3',
      ownRoundsMax: '4',
      // Без общих карт и пятый круг (#399, Р-142)
      ownNoBoardHoleMin: '5',
      ownBetRounds: '«2», «3», «4» или «5»',
      ownNoBoardLineExample: '«5 карт (2 открытые) · без общих карт · 2 круга торгов · без лимита · до 10 игроков»',
      ownNoBoardPreset: '«Пять карт»',
      ownFifthStage: '«Пятый круг — торги без карт»',
      ownBoardMin: '3',
      ownBoardMax: '5',
      ownBoardStart: '3, 1, 1',
      ownBoardsChoices: '«1», «2», «3», «4» или «5»',
      ownBoardsHint: '«Каждый банк делится поровну между бордами, у каждого свой победитель»',
      ownBoardsLineExample: '«2 карты, любые из руки · стол 3-1-1 · 2 борда · без лимита · до 10 игроков»',
      ownBoardsSeatsExample: '«За столом — до 7 игроков»',
      ownBoardsRule: '«2 борда: каждый банк делится поровну, у каждого борда свой победитель»',
      ownBoardsTags: '«Б1»…«Б5»',
      ownBoardsHandExample: '«Б1: пара A», «Б2: флеш»',
      // Открыть свои карты (#341, Р-127): «Холдем с открытием» — обязательно после префлопа по 1 и по желанию
      ownRevealLineExample: '«2 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · открыть 1 после префлопа · открыть по желанию»',
      ownRevealHint: '«После префлопа каждый открывает 1 карту — выбирает сам за 10 секунд, не выбрал — первая по порядку»',
      ownFlipAnyHint: '«В свой ход до действия можно открыть любые свои закрытые — всем и навсегда»',
      ownRevealSeconds: '10',
      ownPickLine: '«Откройте 1 карту»',
      ownFlipConfirm: '«Открыть K♠ всем? Обратно не закрыть»',
      ownFlipLine: '«Аня открыл K♠»',
      ownRevealLine: '«После префлопа открыли: Аня K♠, Боря 7♦»',
      // Сбросить карты (#389, Р-138): пример — Crazy Pineapple
      ownDiscardChoices: '«После префлопа», «После флопа» или «После тёрна»',
      ownDiscardHint: '«После торгов на флопе каждый сбрасывает 1 карту закрытой — у каждого 10 секунд. Не выбрал — уходит последняя из сданных»',
      ownDiscardLineExample: '«3 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · сброс 1 после флопа»',
      ownDiscardPickLine: '«Сбросьте 1 карту»',
      ownDiscardLine: '«После флопа сбросили: Аня 1 карту, вы — 7♦»',
      ownSeatsMax: '10',
      roomSeats: '9',
      // Своих игр — на телефоне и за столом (#393, Р-145); дро
      ownGamesMax: '32',
      ownTableGamesMax: '8',
      ownLeftOutExample: '«За стол — 8 своих игр из 10. Не войдут: „Irish“, „Холдем 2-7“»',
      ownDrawChoices: '«1», «2» или «3»',
      ownDrawsHint: '«Торгов — на один больше, чем обменов»',
      ownDrawHole: '5',
      ownDrawSeats: '6',
      ownDrawSeconds: '30',
      ownDrawPresets: '«5-Card Draw», «2-7 Triple Draw», «Badugi» и «A-5 Triple Draw»',
      ownDrawLineExample: '«5 карт · дро, 3 обмена · фикс-лимит · лоуболл 2-7 · до 6 игроков»',
      // Бадуги (#401, Р-147)
      ownBadugiHole: '4',
      ownBadugiSeats: '8',
      ownBadugiHint: '«Бадуги: четыре карты разных рангов и мастей, чем младше — тем лучше, туз младший»',
      ownBadugiExtra: 'Повторился ранг или масть — лишняя карта не в счёт: A♠ 2♠ 3♥ 4♦ — три карты 4-3-A, двойка лишняя',
      ownBadugiCompare:
        'Больше карт в счёт — рука сильнее: любые четыре бьют любые три. Поровну — сравнивают от старшей карты вниз, чья младше — та и лучше',
      ownBadugiHands: '«Три карты 7-4-2», а после удачного обмена — «Бадуги 8-7-4-2»',
      ownBadugiPreset: '«Badugi»',
      ownBadugiLineExample: '«4 карты · дро, 3 обмена · фикс-лимит · бадуги · до 8 игроков»',
      ownDrawStage: '«Обмен 1 из 3»',
      ownDrawButton: '«Сменить 2 карты»',
      ownDrawMark: '«сменил 2»',
      ownDrawRound: '«После 1-го обмена»',
      ownDrawMoves: '«Обмен: Аня 2, Боря не менял, вы 1 (7♣ → K♠)»',
      // Стад (#396)
      ownStudChoices: '«Семь карт» или «Пять карт»',
      ownStudSevenHint: '2 закрытые и 1 открытая, затем три открытые и последняя закрытая',
      ownStudFiveHint: '1 закрытая и 1 открытая, затем три открытые',
      ownStudSeats: '7',
      ownStudBlinds: 'блайнды и ход — от кнопки, как в холдеме',
      ownStudPresets: '«7-Card Stud», «5-Card Stud», «Razz» и «Stud хай/лоу»',
      ownStudLineExample: '«стад, 7 карт · фикс-лимит · хай/лоу · до 7 игроков»',
      ownStudStreet: '«3-я улица»',
      // Bring-in (#403)
      ownStartChoices: '«От кнопки, с блайндами» или «Bring-in, как в казино»',
      ownBringInLineExample: '«стад, 7 карт · bring-in · фикс-лимит · до 7 игроков»',
      ownBringInBlinds: '5/10',
      ownBringInAnte: '2',
      ownBringInButtons: '«Bring-in 5» и «Ставка 10»',
      ownBringInShort: '«Bring-in 3 — олл-ин»',
      ownBringInLine: '«Анте 2 · bring-in 5 · ставки 10/20»',
      ownLineExample: '«5 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · до 9 игроков»',
      ownOpenLineExample: '«3 карты (1 открытая), любые из руки · стол 3-1-1 · без лимита · до 10 игроков»',
      ownHiLoLineExample: '«4 карты, ровно 2 из руки · стол 3-1-1 · пот-лимит · хай/лоу · до 10 игроков»',
      ownPreBoardLineExample: '«5 карт, ровно 2 из руки · стол 2-1-1 · 1 карта стола с руками · пот-лимит · хай/лоу 9 · до 9 игроков»',
      ownPreBoardChoices: '«Нет» или «1»',
      ownNoCardsButton: '«0»',
      ownNoCardsLabel: '«без карт»',
      ownRoundsHint: '«0 — круг торгов без новых карт»',
      ownNoCardsExample: '3, 0, 2',
      ownNoCardsLineExample: '«2 карты, любые из руки · стол 3-0-2 · без лимита · до 10 игроков»',
      ownNoCardsStage: '«Тёрн — торги без карт»',
      ownNoCardsStreet: '«Тёрн — без новых карт»',
      ownLowChoices: '«Без», «7», «8» или «9»',
      // Кто берёт банк (#398, Р-140): кнопки и подписи — как в редакторе
      ownWinChoices: '«Старшая рука», «Младшая, 2-7» или «Младшая, A-5»',
      ownLowball27Hint:
        '«Лоуболл 2-7: банк берёт самая слабая рука, лучшая — 7-5-4-3-2 разных мастей. Стриты и флеши портят руку, туз — старший»',
      ownLowballA5Hint: '«Лоуболл A-5: банк берёт младшая рука, лучшая — 5-4-3-2-A. Стриты и флеши не мешают, туз — младший»',
      ownLowballLineExample: '«2 карты, любые из руки · стол 3-1-1 · без лимита · лоуболл 2-7 · до 10 игроков»',
      ownLowballPresets: '«Холдем 2-7», «Омаха лоу», «2-7 Triple Draw», «A-5 Triple Draw» и «Razz»',
      // Готовые игры (#332) — из тех же данных, что ряд в редакторе: «Омаха-5» — омаха на пять карт: …
      ownPresets: OWN_PRESETS.map((p) => `«${p.form.name}» — ${p.about.charAt(0).toLowerCase()}${p.about.slice(1)}`).join('; '),
      ownPresetName: '«Омаха-5»',
      // Фикс-лимит (#333): холдем на блайндах 5/10 — малая 10, большая 20, рейзы до флопа — 20, 30, 40
      ownFixedExample:
        'блайнды 5/10, стол 3-1-1: до флопа и на флопе ставки по 10, на тёрне и ривере — по 20. До флопа большой блайнд — уже ставка, поэтому первый рейз — до 20, следующие — до 30 и 40',
      ownFixedStakes: '10/20',
      ownServerDoc: OWN_SERVER_DOC,
      bombBbMin: '1',
      bombBbMax: '20',
      bombBoardsMin: '1',
      bombBoardsMax: '5',
      bombOnlyButton: '0',
      bombCardsExample: '«Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе»',
      bombDefault: '2 ББ, только по кнопке ведущего, 2 борда',
      bombBadge: '«Бомб-пот · все по 2 ББ · 2 борда»',
      bombRule: '«Бомб-пот: каждые 10 раздач и по кнопке ведущего — все ставят 2 ББ, без торгов до флопа, 2 борда»',
      breakEvery: '60',
      breakMinutes: '5',
      breakMore: '«+5 минут»',
      dealVoteSeconds: '60',
      syncQuiet: '5 секунд',
      syncGap: 'минуту',
      syncRetry: 'минуту',
      tokenWarnDays: '30',
      tombstoneDays: '30',
      erasedDays: '30',
      chartsRounding: 'доли округлены до 25 % (у пар — до 1/6)',
      // Группы «Чартов» (#375): кнопка ситуации — соперник и размер, олл-ин — на что
      chartGroups: '«Против открытия», «Я открылся — против 3-бета», «Я сделал 3-бет — против 4-бета» и «Против олл-ина»',
      chartButtons: '«CO 2,5», «BB 14»',
      chartAllin: '«на 3-бет» или «на 4-бет»',
      chartTitle: `«BTN: Я открылся, 3-бет от BB (${formatBB(14, 1)})»`,
      // «Пятница у Бори» (Р-131): закуп 1 000 у всех, докуп — тот же закуп, курс 0,5; раунд казино — ставка 100 ₽, пять столов
      fridayEntries: nb(
        [
          'Аня — закуп 1 000, докуп 1 000, выход 3 000',
          'Боря — закуп 1 000, докуп 1 000, выход 500',
          'Вера — закуп 1 000, выход 2 000',
          'Гена — закуп 1 000, выход 500',
          'Дима — закуп 1 000, выход 1 000',
        ].join('; '),
      ),
      fridaySummary: nb('«игроков 5 · закуплено 7 000 · сходится»'),
      fridayAnnaOut: nb('3 000'),
      fridayAnna: nb('+1 000 фишек, +500 ₽'),
      fridayTotals: nb('Аня +1 000 (+500 ₽), Боря −1 500 (−750 ₽), Вера +1 000 (+500 ₽), Гена −500 (−250 ₽), Дима при своих'),
      fridayBalance: nb('«Игра сходится: выведено 7 000 из 7 000 фишек»'),
      fridayShort: nb('«Не хватает 1 000 фишек — у кого-то не записан выход (выведено 6 000 из 7 000 фишек)»'),
      fridayTransfers: nb('Боря → Аня 500 ₽, Боря → Вера 250 ₽, Гена → Вера 250 ₽'),
      casinoBankExample: nb('банк — 500 ₽, на стол — 100 ₽'),
      casinoRoundExample: nb('Аня +100 ₽, Боря −100 ₽, Вера +50 ₽, Гена −50 ₽, Дима при своих'),
      windowNext: '6',
      windowTwice: '10',
      bbExample: '42,5 ББ',
    })
  })
})
