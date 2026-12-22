import { describe, expect, it } from 'vitest'
import { boardsRule, gameRules, hiLoRule, RULE_DECK_36, RULE_FIXED, RULE_HI_LO, RULE_LOW_STRAIGHT_36, RULE_POT, RULE_PRE_BOARD, RULE_SHORT_ORDER } from './gameRules'
import { HELP_VALUES, helpSections, sectionParagraphs } from '../screens/helpText'
import { bestHand, compareHands, HOLDEM, type Card } from '../poker/cards'
import { ownGameError, type OwnGame } from '../poker/ownGame'
import { lowballHint, OWN_PRESETS, ownGameOf as ownGameOfForm, withLowMax } from './ownGameForm'
import { DEFAULT_SETTINGS, type Settings } from '../poker/table'

const phones: Settings = { ...DEFAULT_SETTINGS, cards: 'phones' }

function own(game: Partial<OwnGame>): Settings {
  const g: OwnGame = { id: 'own-t', name: 'Своя', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', ...game }
  expect(ownGameError(g)).toBeNull()
  return { ...phones, games: [g], game: g.id }
}

// Описание готовой игры по названию (#332)
function about(name: string): string {
  const preset = OWN_PRESETS.find((p) => p.form.name === name)
  if (!preset) throw new Error(`нет готовой игры «${name}»`)
  return preset.about
}

describe('правила игры за столом (#277)', () => {
  it('холдем — карточки нет: и без поля игры, и явно', () => {
    expect(gameRules(DEFAULT_SETTINGS)).toBeNull()
    expect(gameRules({ ...phones, game: 'holdem' })).toBeNull()
    // Своей игры с таким id в столе нет — не своя
    expect(gameRules({ ...phones, game: 'own-nope' })).toBeNull()
  })

  it('омаха: 4 карты, ровно 2 из руки; пот-лимит — строкой, без лимита — как в холдеме', () => {
    expect(gameRules({ ...phones, game: 'omaha' })).toEqual({
      title: 'Омаха',
      lines: ['4 карты на руках', 'Рука — ровно 2 из руки и 3 со стола', RULE_POT],
    })
    expect(gameRules({ ...phones, game: 'omaha', limit: 'pot' })?.lines).toContain(RULE_POT)
    expect(gameRules({ ...phones, game: 'omaha', limit: 'nolimit' })).toEqual({
      title: 'Омаха',
      lines: ['4 карты на руках', 'Рука — ровно 2 из руки и 3 со стола'],
    })
    expect(RULE_POT).toBe('Пот-лимит: повысить можно не больше банка')
  })

  it('фикс-лимит у холдема и омахи (#334): карточка «Холдем» со строкой лимита; у омахи — вместо пот-лимита', () => {
    expect(gameRules({ ...phones, limit: 'fixed' })).toEqual({ title: 'Холдем', lines: [RULE_FIXED(10)] })
    expect(gameRules({ ...DEFAULT_SETTINGS, game: 'holdem', limit: 'fixed' })).toEqual({ title: 'Холдем', lines: [RULE_FIXED(10)] })
    expect(gameRules({ ...phones, game: 'omaha', limit: 'fixed' })).toEqual({
      title: 'Омаха',
      lines: ['4 карты на руках', 'Рука — ровно 2 из руки и 3 со стола', RULE_FIXED(10)],
    })
    // В турнире блайнды растут — словами; холдем с пот-лимитом стола (после «Микса» с омахи) — без лимита, карточки нет
    expect(gameRules({ ...phones, limit: 'fixed', format: 'tournament' })?.lines).toEqual([RULE_FIXED(null)])
    expect(gameRules({ ...phones, game: 'holdem', limit: 'pot', mix: true })).toBeNull()
    expect(gameRules({ ...phones, game: 'shortdeck', limit: 'fixed' })?.lines).not.toContain(RULE_FIXED(10))
  })

  it('шорт-дек: колода 36, старшинство и младший стрит — как в справке', () => {
    expect(gameRules({ ...phones, game: 'shortdeck' })).toEqual({
      title: 'Шорт-дек',
      lines: [RULE_DECK_36, RULE_SHORT_ORDER, RULE_LOW_STRAIGHT_36],
    })
    const help = helpSections(HELP_VALUES)
      .flatMap(sectionParagraphs)
      .join(' ')
    expect(help).toContain('без двоек–пятёрок')
    expect(help).toContain('Флеш в нём старше фулл-хауса')
    expect(help).toContain('туз с шестёркой, семёркой, восьмёркой и девяткой — младший стрит')
    expect(help).toContain('тройка старше стрита')
  })

  it('своя: открытые карты и «любые» из руки', () => {
    expect(gameRules(own({ name: 'Три с открытой', hole: 3, up: 1 }))).toEqual({
      title: 'Три с открытой',
      lines: ['3 карты на руках, 1 открытая — её видят все', 'Рука — любые из руки и стола', 'За столом — до 10 игроков'],
    })
    expect(gameRules(own({ hole: 7, up: 2 }))?.lines[0]).toBe('7 карт на руках, 2 открытые — их видят все')
  })

  it('своя без открытых: две карты и «любые» — как в холдеме, только места', () => {
    expect(gameRules(own({}))?.lines).toEqual(['За столом — до 10 игроков'])
    // Поля — как у готовой «Омахи-5» (#332): её описание первой строкой
    expect(gameRules(own({ hole: 5, fromHand: 2, limit: 'pot' }))?.lines).toEqual([
      about('Омаха-5'),
      '5 карт на руках',
      'Рука — ровно 2 из руки и 3 со стола, как в омахе',
      RULE_POT,
      'За столом — до 9 игроков',
    ])
  })

  it('своя «ровно N»: не два — без «как в омахе»; две карты и ровно 2 — строкой', () => {
    expect(gameRules(own({ hole: 4, fromHand: 3 }))?.lines[1]).toBe('Рука — ровно 3 из руки и 2 со стола')
    expect(gameRules(own({ fromHand: 2 }))?.lines).toEqual(['Рука — ровно 2 из руки и 3 со стола, как в омахе', 'За столом — до 10 игроков'])
  })

  it('своя: колода 36 с обычным старшинством и как в шорт-деке; 52 со старшинством шорт-дека', () => {
    expect(gameRules(own({ deck: 36 }))?.lines).toEqual([RULE_DECK_36, RULE_LOW_STRAIGHT_36, 'За столом — до 10 игроков'])
    // Поля — как у готового «Шорт-дека» (#332): его описание первой строкой
    expect(gameRules(own({ deck: 36, order: 'shortdeck' }))?.lines).toEqual([
      about('Шорт-дек'),
      RULE_DECK_36,
      RULE_LOW_STRAIGHT_36,
      RULE_SHORT_ORDER,
      'За столом — до 10 игроков',
    ])
    expect(gameRules(own({ order: 'shortdeck' }))?.lines).toEqual([RULE_SHORT_ORDER, 'За столом — до 10 игроков'])
  })

  it('своя хай/лоу: делёж банка строкой', () => {
    const rules = gameRules(own({ name: 'Омаха хай/лоу', hole: 4, fromHand: 2, limit: 'pot', hiLo: true }))
    expect(rules?.lines).toEqual([
      about('Омаха хай/лоу'),
      '4 карты на руках',
      'Рука — ровно 2 из руки и 3 со стола, как в омахе',
      RULE_POT,
      RULE_HI_LO,
      'За столом — до 10 игроков',
    ])
    expect(RULE_HI_LO).toContain('лоу «восьмёрка или ниже»')
    expect(RULE_HI_LO).toContain('лоу нет — весь банк старшей')
  })

  it('своя хай/лоу (#331): квалификатор — в строке делёжа; «8» — как раньше', () => {
    const hl = { hole: 4, fromHand: 2, hiLo: true } as const
    expect(gameRules(own(hl))?.lines).toContain(RULE_HI_LO)
    expect(gameRules(own({ ...hl, lowMax: 9 }))?.lines).toContain(hiLoRule(9))
    expect(hiLoRule(9)).toBe('Хай/лоу: банк пополам — старшей руке и лоу «девятка или ниже»; лоу нет — весь банк старшей')
    expect(hiLoRule(7)).toContain('лоу «семёрка или ниже»')
    expect(gameRules(own({ ...hl, lowMax: null }))?.lines).toContain(
      'Хай/лоу: банк пополам — старшей руке и лоу без порога — любые пять разных рангов; лоу нет — весь банк старшей',
    )
  })

  it('своя с картой стола с руками (#331): строкой перед кругами стола', () => {
    const rules = gameRules(own({ name: 'Куршевель', hole: 5, fromHand: 2, preBoard: 1, board: [2, 1, 1], limit: 'pot' }))
    expect(rules?.lines).toEqual([
      about('Куршевель'),
      '5 карт на руках',
      'Рука — ровно 2 из руки и 3 со стола, как в омахе',
      RULE_PRE_BOARD,
      'Стол: после раздачи — 2 карты, затем 1 и 1',
      RULE_POT,
      'За столом — до 9 игроков',
    ])
    expect(RULE_PRE_BOARD).toBe('1 карта стола сдаётся с руками и открыта до первых торгов')
    expect(gameRules(own({ board: [2, 1, 1] }))?.lines).not.toContain(RULE_PRE_BOARD)
  })

  it('своя с бордами (#337, Р-125): строка о делёже после кругов стола; места — с картами на каждый борд', () => {
    expect(gameRules(own({ name: 'Двойной холдем', boards: 2 }))?.lines).toEqual([
      '2 борда: каждый банк делится поровну, у каждого борда свой победитель',
      'За столом — до 10 игроков',
    ])
    expect(boardsRule(5)).toBe('5 бордов: каждый банк делится поровну, у каждого борда свой победитель')
    // Омаха-5 с тремя бордами — уже не готовая игра: её описания первой строкой нет
    const rules = gameRules(own({ name: 'Омаха-5', hole: 5, fromHand: 2, limit: 'pot', boards: 3 }))
    expect(rules?.lines).toEqual([
      '5 карт на руках',
      'Рука — ровно 2 из руки и 3 со стола, как в омахе',
      boardsRule(3),
      RULE_POT,
      'За столом — до 7 игроков',
    ])
    expect(gameRules(own({ name: 'Один борд' }))?.lines).toEqual(['За столом — до 10 игроков'])
  })

  it('своя с открытием своих карт (#341, Р-127): строки обоих полей — словами редактора; поля независимы', () => {
    const forced = 'После префлопа каждый открывает 1 карту — выбирает сам за 10 секунд, не выбрал — первая по порядку'
    const free = 'В свой ход до действия можно открыть любые свои закрытые — всем и навсегда'
    expect(gameRules(own({ name: 'Холдем с открытием', reveal: { after: 1, count: 1 }, flipAny: true }))?.lines).toEqual([
      forced,
      free,
      'За столом — до 10 игроков',
    ])
    expect(gameRules(own({ name: 'Только обязательно', reveal: { after: 1, count: 1 } }))?.lines).toEqual([forced, 'За столом — до 10 игроков'])
    expect(gameRules(own({ name: 'Только по желанию', flipAny: true }))?.lines).toEqual([free, 'За столом — до 10 игроков'])
  })

  it('своя со сбросом (#389, Р-138): строка — словами редактора; у готовой её описание первым', () => {
    const line = 'После торгов на флопе каждый сбрасывает 1 карту закрытой — у каждого 10 секунд. Не выбрал — уходит последняя из сданных'
    expect(gameRules(own({ hole: 3, discard: { after: 2, count: 1 } }))?.lines).toEqual([
      about('Crazy Pineapple'),
      '3 карты на руках',
      'Рука — любые из руки и стола',
      line,
      'За столом — до 10 игроков',
    ])
    expect(gameRules(own({ hole: 3 }))?.lines.join()).not.toContain('сбрасывает')
  })

  it('своя с лоуболлом (#398, Р-140): кто берёт банк и лучшая рука — словами редактора; старшая рука — без строки', () => {
    expect(gameRules(own({ name: 'Холдем 2-7', lowball: '2-7' }))?.lines).toEqual([
      about('Холдем 2-7'),
      lowballHint('2-7'),
      'За столом — до 10 игроков',
    ])
    expect(gameRules(own({ hole: 4, fromHand: 2, limit: 'pot', lowball: 'A-5' }))?.lines).toEqual([
      about('Омаха лоу'),
      '4 карты на руках',
      'Рука — ровно 2 из руки и 3 со стола, как в омахе',
      RULE_POT,
      lowballHint('A-5'),
      'За столом — до 10 игроков',
    ])
    expect(gameRules(own({ hole: 3 }))?.lines.join()).not.toContain('оуболл')
  })

  it('своя с фикс-лимитом (#333): строка о ставках по BB стола; в турнире — словами «BB» и «2 BB»', () => {
    expect(gameRules(own({ name: 'Холдем фикс', limit: 'fixed' }))?.lines).toEqual([RULE_FIXED(10), 'За столом — до 10 игроков'])
    expect(RULE_FIXED(10)).toBe(
      'Фикс-лимит: ставка и рейз — ровно 10 на первых кругах и 20 на последних; за круг — ставка и три повышения, вдвоём — без потолка',
    )
    expect(gameRules({ ...own({ limit: 'fixed' }), sb: 50, bb: 100 })?.lines[0]).toContain('ровно 100 на первых кругах и 200 на последних')
    expect(gameRules({ ...own({ limit: 'fixed' }), format: 'tournament' })?.lines[0]).toContain('ровно BB на первых кругах и 2 BB на последних')
    expect(gameRules(own({ limit: 'pot' }))?.lines).not.toContain(RULE_FIXED(10))
  })

  it('своя: стол 3-1-1 — как в холдеме, 2-2-1 и один круг — строкой', () => {
    expect(gameRules(own({ board: [3, 1, 1] }))?.lines.some((l) => l.startsWith('Стол'))).toBe(false)
    expect(gameRules(own({ board: [2, 2, 1] }))?.lines[0]).toBe('Стол: после раздачи — 2 карты, затем 2 и 1')
    expect(gameRules(own({ board: [3, 2] }))?.lines[0]).toBe('Стол: после раздачи — 3 карты, затем 2')
    expect(gameRules(own({ board: [3] }))?.lines[0]).toBe('Стол: после раздачи — 3 карты, других кругов нет')
  })

  it('своя: круг без карт (#335, Р-124) — словами', () => {
    expect(gameRules(own({ board: [3, 0, 2] }))?.lines[0]).toBe('Стол: после раздачи — 3 карты, затем торги без новых карт, затем 2')
    expect(gameRules(own({ board: [0, 3, 2] }))?.lines[0]).toBe('Стол: после раздачи — ещё торги без карт, затем 3 карты, затем 2')
    expect(gameRules(own({ board: [3, 2, 0] }))?.lines[0]).toBe('Стол: после раздачи — 3 карты, затем 2, затем торги без новых карт')
  })

  it('своя с пятью торгами (#399): строка стола — с пятым кругом', () => {
    const line = (board: number[]) => gameRules(own({ board }))?.lines[0]
    expect(line([3, 1, 1, 0])).toBe('Стол: после раздачи — 3 карты, затем 1 и 1, пятый круг — торги без новых карт')
    expect(line([3, 1, 0, 1])).toBe('Стол: после раздачи — 3 карты, затем 1, затем торги без новых карт, пятый круг — 1 карта')
    expect(line([1, 1, 1, 1])).toBe('Стол: после раздачи — 1 карта, затем 1 и 1, пятый круг — 1 карта')
  })

  it('своя без общих карт (#399, Р-142): общих карт нет, сколько кругов торгов, рука — из своих; круги — по номерам', () => {
    expect(gameRules(own({ name: 'Пять карт', hole: 5, up: 2, board: [0] }))).toEqual({
      title: 'Пять карт',
      lines: [
        about('Пять карт'),
        '5 карт на руках, 2 открытые — их видят все',
        'Общих карт нет',
        '2 круга торгов',
        'Рука — лучшие пять из своих карт',
        'За столом — до 10 игроков',
      ],
    })
    const dry = gameRules(own({ hole: 6, board: [0, 0, 0, 0], discard: { after: 1, count: 1 } }))?.lines
    expect(dry).toContain('5 кругов торгов')
    expect(dry?.some((l) => l.startsWith('После торгов на первом круге каждый сбрасывает 1 карту'))).toBe(true)
    expect(dry?.some((l) => l.startsWith('Стол'))).toBe(false)
    expect(gameRules(own({ hole: 5, board: [0, 0], reveal: { after: 2, count: 1 } }))?.lines.join()).toContain('После второго круга каждый открывает')
  })

  it('дро (#393, Р-145): сколько обменов и торгов, порядок, время каждому, ва-банк и кончившаяся колода', () => {
    const draw = (game: Partial<OwnGame>, table: Partial<Settings> = {}) => gameRules({ ...own({ hole: 5, ...game }), ...table })?.lines
    expect(draw({ board: [0], draw: 1 })).toEqual([
      about('5-Card Draw'),
      '5 карт на руках',
      'Общих карт нет',
      '2 круга торгов, 1 обмен — между ними',
      'Меняют по очереди, первым — слева от кнопки: от 0 до 5 своих карт на новые. Сколько сменили — видят все, какие — никто',
      'На обмен у каждого — 30 секунд. Не ответил — карты остаются',
      'Все в олл-ине — обмены всё равно идут до последнего, потом вскрытие',
      'Колода кончилась — замешиваются сброшенные раньше',
      'За столом — до 6 игроков',
    ])
    const triple = draw({ board: [0, 0, 0], draw: 3, limit: 'fixed', lowball: '2-7' }, { turnSeconds: 20 })
    expect(triple?.[0]).toBe(about('2-7 Triple Draw'))
    expect(triple).toContain('4 круга торгов, 3 обмена — после каждого круга, кроме последнего')
    expect(triple).toContain('На обмен у каждого — 20 секунд. Не ответил — карты остаются')
    expect(triple).toContain(RULE_FIXED(10))
    expect(triple).toContain(lowballHint('2-7'))
  })

  it('бадуги (#401, Р-147): четыре карты, меняют до четырёх, как считать руку — с примером; пример — как у оценки руки', () => {
    const badugi = { hole: 4, board: [0, 0, 0], draw: 3, limit: 'fixed', lowball: 'badugi' } as const
    expect(gameRules(own({ name: 'Badugi', ...badugi, board: [0, 0, 0] }))).toEqual({
      title: 'Badugi',
      lines: [
        about('Badugi'),
        '4 карты на руках',
        'Повторился ранг или масть — лишняя карта не в счёт: A♠ 2♠ 3♥ 4♦ — три карты 4-3-A, двойка лишняя',
        'Больше карт в счёт — рука сильнее: любые четыре бьют любые три. Поровну — сравнивают от старшей карты вниз, чья младше — та и лучше',
        'Общих карт нет',
        '4 круга торгов, 3 обмена — после каждого круга, кроме последнего',
        'Меняют по очереди, первым — слева от кнопки: от 0 до 4 своих карт на новые. Сколько сменили — видят все, какие — никто',
        'На обмен у каждого — 30 секунд. Не ответил — карты остаются',
        'Все в олл-ине — обмены всё равно идут до последнего, потом вскрытие',
        'Колода кончилась — замешиваются сброшенные раньше',
        RULE_FIXED(10),
        'За столом — до 8 игроков',
      ],
    })
    // Не готовая (два обмена) — вместо описания строка из редактора
    expect(gameRules(own({ ...badugi, board: [0, 0], draw: 2 }))?.lines.slice(0, 2)).toEqual(['4 карты на руках', lowballHint('badugi')])
    const hand = (cards: Card[]) => bestHand({ ...HOLDEM, lowball: 'badugi' }, cards, [])
    expect(hand(['As', '2s', '3h', '4d']).name).toBe('Три карты 4-3-A')
    expect(compareHands(hand(['Ks', 'Qh', 'Jd', 'Tc']), hand(['As', '2h', '3d', '3s']))).toBeGreaterThan(0)
    // A-5 Triple Draw — без строк бадуги
    const a5 = gameRules(own({ hole: 5, board: [0, 0, 0], draw: 3, limit: 'fixed', lowball: 'A-5' }))?.lines
    expect(a5?.[0]).toBe(about('A-5 Triple Draw'))
    expect(a5).toContain(lowballHint('A-5'))
    expect(a5?.join()).not.toMatch(/адуги|разных рангов/)
  })

  it('стад (#396, Р-150): раскладка, торги, блайнды и ход от кнопки, места; хай/лоу и лоуболл — своими строками', () => {
    const seven = { hole: 7, up: 4, board: [0, 0, 0, 0], stud: 7, limit: 'fixed' } as const
    const cards = [
      '7 карт каждому: 2 закрытые и 1 открытая, затем три открытые и последняя закрытая. Открытые видят все',
      'Общих карт нет',
      '5 кругов торгов: после первых карт и после каждой следующей',
      'Рука — лучшие пять из своих карт',
      'Блайнды и ход — от кнопки, как в холдеме',
      RULE_FIXED(10),
    ]
    const seats = 'За столом — до 7 игроков'
    expect(gameRules(own({ name: '7-Card Stud', ...seven, board: [0, 0, 0, 0] }))).toEqual({ title: '7-Card Stud', lines: [about('7-Card Stud'), ...cards, seats] })
    expect(gameRules(own({ ...seven, board: [0, 0, 0, 0], lowball: 'A-5' }))?.lines).toEqual([about('Razz'), ...cards, lowballHint('A-5'), seats])
    expect(gameRules(own({ ...seven, board: [0, 0, 0, 0], hiLo: true }))?.lines).toEqual([about('Stud хай/лоу'), ...cards, RULE_HI_LO, seats])
    expect(gameRules(own({ hole: 5, up: 4, board: [0, 0, 0], stud: 5 }))?.lines).toEqual([
      about('5-Card Stud'),
      '5 карт каждому: 1 закрытая и 1 открытая, затем три открытые. Открытые видят все',
      'Общих карт нет',
      '4 круга торгов: после первых карт и после каждой следующей',
      'Рука — лучшие пять из своих карт',
      'Блайнды и ход — от кнопки, как в холдеме',
      seats,
    ])
  })

  it('сохранённая готовая игра (#332): первая строка — её описание; переименовали — остаётся, сменили поле — нет', () => {
    for (const preset of OWN_PRESETS) {
      const game = ownGameOfForm(preset.form, 'own-saved')
      const settings: Settings = { ...phones, games: [game], game: game.id }
      expect(gameRules(settings)?.lines[0]).toBe(preset.about)
      const renamed = { ...game, name: 'Наша' }
      expect(gameRules({ ...settings, games: [renamed] })?.lines[0]).toBe(preset.about)
      const changed = { ...game, limit: game.limit === 'pot' ? ('nolimit' as const) : ('pot' as const) }
      expect(gameRules({ ...settings, games: [changed] })?.lines).not.toContain(preset.about)
    }
    // Квалификатор не «8» у Big O — уже не она
    const bigO = OWN_PRESETS.find((p) => p.form.name === 'Big O')
    if (!bigO) throw new Error('нет Big O')
    const nine = ownGameOfForm(withLowMax(bigO.form, 9), 'own-nine')
    expect(gameRules({ ...phones, games: [nine], game: nine.id })?.lines).not.toContain(bigO.about)
  })

  it('«Микс» на своей игре — её правила; сменили на холдем — карточки нет', () => {
    const g: OwnGame = { id: 'own-m', name: 'Пять', hole: 5, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }
    const mix: Settings = { ...phones, mix: true, games: [g], game: 'holdem' }
    expect(gameRules(mix)).toBeNull()
    expect(gameRules({ ...mix, game: 'own-m' })).toEqual({
      title: 'Пять',
      lines: ['5 карт на руках', 'Рука — любые из руки и стола', 'За столом — до 9 игроков'],
    })
    expect(gameRules({ ...mix, game: 'omaha' })?.title).toBe('Омаха')
  })

  it('бомб-пот (#339): строкой последней у любой игры; у холдема без лимита — карточка «Холдем» с одной строкой', () => {
    const line = 'Бомб-пот: каждые 10 раздач и по кнопке ведущего — все ставят 2 ББ, без торгов до флопа, 2 борда'
    const bombPot = { bb: 2, every: 10, boards: 2 }
    expect(gameRules({ ...phones, bombPot })).toEqual({ title: 'Холдем', lines: [line] })
    expect(gameRules({ ...phones, limit: 'fixed', bombPot })).toEqual({ title: 'Холдем', lines: [RULE_FIXED(10), line] })
    expect(gameRules({ ...phones, game: 'omaha', bombPot })?.lines.at(-1)).toBe(line)
    expect(gameRules({ ...phones, game: 'shortdeck', bombPot: { ...bombPot, every: 0 } })?.lines.at(-1)).toBe(
      'Бомб-пот: по кнопке ведущего — все ставят 2 ББ, без торгов до флопа, 2 борда',
    )
    // Без бомб-пота у холдема карточки по-прежнему нет
    expect(gameRules(phones)).toBeNull()
    // Справка показывает ту же строку
    expect(helpSections(HELP_VALUES).some((s) => sectionParagraphs(s).some((t) => t.includes(line)))).toBe(true)
  })
})
