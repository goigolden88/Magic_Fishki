import { describe, expect, it } from 'vitest'
import { ownGameError, seatsFor, STUD_DEALS, type OwnGame } from '../poker/ownGame'
import {
  betRoundsChoices,
  betRoundsOf,
  boardCount,
  boardsAllowed,
  boardsChoices,
  canAddOwnGame,
  canAddRound,
  canHiLo,
  canRemoveRound,
  lowballOff,
  OWN_WIN_LABELS,
  winChoices,
  winHint,
  withLowball,
  withOrder,
  discardAfterChoices,
  discardAfterLabel,
  discardCountChoices,
  discardHint,
  discardOff,
  NOT_WITH_DISCARD,
  withDiscardAfter,
  withDiscardCount,
  fromHandAllowed,
  fromHandChoices,
  hiLoHint,
  holeChoices,
  limitText,
  lowChoiceOf,
  OWN_BOARDS_HINT,
  OWN_FIXED_HINT,
  OWN_GAME_NEW,
  OWN_KIND_LABELS,
  OWN_LIMIT_LABELS,
  OWN_LOW_LABELS,
  OWN_NO_CARDS_LABEL,
  drawChoices,
  OWN_DRAWS_HINT,
  OWN_GAMES_SAVED_MAX,
  OWN_PRESET_GROUPS,
  OWN_PRESETS,
  type OwnPreset,
  withDraws,
  OWN_STUD_HINTS,
  OWN_STUD_LABELS,
  withStud,
  OWN_ROUNDS_HINT,
  ownFormError,
  ownGameFormOf,
  ownGameLine,
  ownGameOf,
  ownKindOf,
  ownPresetOf,
  ownSeatsLine,
  preBoardChoices,
  putOwnGame,
  removeOwnGame,
  roundCardChoices,
  upChoices,
  withBetRounds,
  withBoards,
  withDeck,
  withHiLo,
  withHole,
  withKind,
  withLowMax,
  withoutRound,
  withPreBoard,
  withPreset,
  withRound,
  withRoundCards,
  OWN_FLIP_ANY_HINT,
  revealAfterChoices,
  revealAfterSub,
  revealCountChoices,
  revealHint,
  withFlipAny,
  withRevealAfter,
  withRevealCount,
  type OwnGameForm,
} from './ownGameForm'

const OMAHA6: OwnGameForm = { name: 'Омаха-6', hole: 6, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot' }

function presetOf(name: string): OwnPreset {
  const preset = OWN_PRESETS.find((p) => p.form.name === name)
  if (!preset) throw new Error(`нет готовой игры «${name}»`)
  return preset
}

describe('готовые игры (#332)', () => {
  it('состав и места: каждая проходит проверку описания', () => {
    const seats = OWN_PRESETS.map((p) => {
      expect(ownGameError(ownGameOf(p.form, 'own-preset'))).toBeNull()
      expect(ownFormError(p.form)).toBeNull()
      return [p.form.name, seatsFor(ownGameOf(p.form, 'own-preset'))]
    })
    expect(seats).toEqual([
      ['Омаха-5', 9],
      ['Омаха-6', 7],
      ['Омаха хай/лоу', 10],
      ['Big O', 9],
      ['Шорт-дек', 10],
      ['Куршевель', 9],
      ['Pineapple', 10],
      ['Crazy Pineapple', 10],
      ['Irish', 10],
      ['Холдем 2-7', 10],
      ['Омаха лоу', 10],
      ['Пять карт', 10],
      ['5-Card Draw', 6],
      ['2-7 Triple Draw', 6],
      ['Badugi', 8],
      ['A-5 Triple Draw', 6],
      ['7-Card Stud', 7],
      ['5-Card Stud', 7],
      ['Razz', 7],
      ['Stud хай/лоу', 7],
    ])
  })

  it('ряд — двумя группами с подписями (#393): все игры, каждая — раз, порядок прежний; дро и стад — без общих карт', () => {
    expect(OWN_PRESET_GROUPS.map(([title, games]) => [title, games.map((p) => p.form.name)])).toEqual([
      [
        'С общими картами',
        ['Омаха-5', 'Омаха-6', 'Омаха хай/лоу', 'Big O', 'Шорт-дек', 'Куршевель', 'Pineapple', 'Crazy Pineapple', 'Irish', 'Холдем 2-7', 'Омаха лоу'],
      ],
      [
        'Без общих карт',
        ['Пять карт', '5-Card Draw', '2-7 Triple Draw', 'Badugi', 'A-5 Triple Draw', '7-Card Stud', '5-Card Stud', 'Razz', 'Stud хай/лоу'],
      ],
    ])
    expect(OWN_PRESET_GROUPS.flatMap(([, games]) => games)).toEqual(OWN_PRESETS)
  })

  it('поля — как в задаче', () => {
    const line = Object.fromEntries(OWN_PRESETS.map((p) => [p.form.name, ownGameLine(p.form)]))
    expect(line).toEqual({
      'Омаха-5': '5 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · до 9 игроков',
      'Омаха-6': '6 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · до 7 игроков',
      'Омаха хай/лоу': '4 карты, ровно 2 из руки · стол 3-1-1 · пот-лимит · хай/лоу · до 10 игроков',
      'Big O': '5 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · хай/лоу · до 9 игроков',
      'Шорт-дек': '2 карты, любые из руки · стол 3-1-1 · колода 36 · без лимита · до 10 игроков',
      Куршевель: '5 карт, ровно 2 из руки · стол 2-1-1 · 1 карта стола с руками · пот-лимит · до 9 игроков',
      Pineapple: '3 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · сброс 1 после префлопа',
      'Crazy Pineapple': '3 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · сброс 1 после флопа',
      Irish: '4 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · сброс 2 после флопа',
      'Холдем 2-7': '2 карты, любые из руки · стол 3-1-1 · без лимита · лоуболл 2-7 · до 10 игроков',
      'Омаха лоу': '4 карты, ровно 2 из руки · стол 3-1-1 · пот-лимит · лоуболл A-5 · до 10 игроков',
      'Пять карт': '5 карт (2 открытые) · без общих карт · 2 круга торгов · без лимита · до 10 игроков',
      '5-Card Draw': '5 карт · дро, 1 обмен · без лимита · до 6 игроков',
      '2-7 Triple Draw': '5 карт · дро, 3 обмена · фикс-лимит · лоуболл 2-7 · до 6 игроков',
      Badugi: '4 карты · дро, 3 обмена · фикс-лимит · бадуги · до 8 игроков',
      'A-5 Triple Draw': '5 карт · дро, 3 обмена · фикс-лимит · лоуболл A-5 · до 6 игроков',
      '7-Card Stud': 'стад, 7 карт · фикс-лимит · до 7 игроков',
      '5-Card Stud': 'стад, 5 карт · без лимита · до 7 игроков',
      Razz: 'стад, 7 карт · фикс-лимит · лоуболл A-5 · до 7 игроков',
      'Stud хай/лоу': 'стад, 7 карт · фикс-лимит · хай/лоу · до 7 игроков',
    })
  })

  it('описания — по одной-две строки, без «;» (в справке — списком через «;»), разные', () => {
    for (const p of OWN_PRESETS) {
      expect(p.about.length).toBeGreaterThan(20)
      expect(p.about.length).toBeLessThanOrEqual(110)
      expect(p.about).not.toContain(';')
    }
    expect(new Set(OWN_PRESETS.map((p) => p.about)).size).toBe(OWN_PRESETS.length)
    expect(new Set(OWN_PRESETS.map((p) => p.form.name)).size).toBe(OWN_PRESETS.length)
  })

  it('совпадение — по всем полям, кроме id и названия; пустые поля и их «нет» — одно и то же', () => {
    const kurs = OWN_PRESETS[5]
    expect(ownPresetOf(kurs.form)).toBe(kurs)
    expect(ownPresetOf({ ...kurs.form, name: 'Наш вечер' })).toBe(kurs)
    expect(ownPresetOf(ownGameOf(kurs.form, 'own-x'))).toBe(kurs)
    expect(ownPresetOf({ ...kurs.form, up: 0, hiLo: false })).toBe(kurs)
    expect(ownPresetOf({ ...kurs.form, board: [1, 1, 1] })).toBeNull()
    expect(ownPresetOf(withPreBoard(kurs.form, 0))).toBeNull()
    expect(ownPresetOf({ ...kurs.form, up: 1 })).toBeNull()
    expect(ownPresetOf(OWN_GAME_NEW)).toBeNull()
    // Квалификатор «8» — без поля; другой — другая игра
    const bigO = OWN_PRESETS[3]
    expect(ownPresetOf(withLowMax(bigO.form, 8))).toBe(bigO)
    expect(ownPresetOf(withLowMax(bigO.form, 9))).toBeNull()
    expect(ownPresetOf(withHiLo(bigO.form, false))).toBe(OWN_PRESETS[0])
  })

  it('игры со сбросом (#389) различаются кругом и числом карт; порядок полей внутри сброса не важен', () => {
    const [pine, crazy, irish] = OWN_PRESETS.slice(6, 9)
    for (const p of [pine, crazy, irish]) expect(ownPresetOf(ownGameOf({ ...p.form, name: 'Наша' }, 'own-x'))).toBe(p)
    expect(ownPresetOf(withDiscardAfter(pine.form, 2))).toBe(crazy)
    expect(ownPresetOf(withDiscardAfter(pine.form, 3))).toBeNull()
    expect(ownPresetOf(withDiscardCount(irish.form, 1))).toBeNull()
    expect(ownPresetOf(withDiscardAfter(irish.form, null))).toBeNull()
    expect(ownPresetOf({ ...crazy.form, discard: { count: 1, after: 2 } })).toBe(crazy)
  })

  it('игры с лоуболлом (#398) узнаются; другая шкала или старшая рука — другая игра', () => {
    const [low27, lowA5] = OWN_PRESETS.filter((p) => p.form.lowball && !p.form.draw)
    for (const p of [low27, lowA5]) expect(ownPresetOf(ownGameOf({ ...p.form, name: 'Наша' }, 'own-x'))).toBe(p)
    expect(ownPresetOf(withLowball(low27.form, 'A-5'))).toBeNull()
    expect(ownPresetOf(withLowball(low27.form, null))).toBeNull()
    expect(ownPresetOf(withLowball(lowA5.form, '2-7'))).toBeNull()
  })

  it('выбор готовой — все её поля и название, без прежних правок; её круги — копией', () => {
    // Форма после правок (Омаха-6 с открытыми и хай/лоу 9) не протекает в выбранную: та строится только из готовой
    const next = withPreset(OWN_PRESETS[4])
    expect(next).toEqual(OWN_PRESETS[4].form)
    expect(next.up ?? 0).toBe(0)
    expect(next).not.toHaveProperty('hiLo')
    expect(next).not.toHaveProperty('lowMax')
    expect(ownPresetOf(next)).toBe(OWN_PRESETS[4])
    next.board.push(1)
    expect(OWN_PRESETS[4].form.board).toEqual([3, 1, 1])
  })
})

describe('форма своей игры (#225)', () => {
  it('новая — пустое название, стол «3, 1, 1»; сохранить нельзя, пока нет названия', () => {
    expect(OWN_GAME_NEW.board).toEqual([3, 1, 1])
    expect(ownFormError(OWN_GAME_NEW)).toEqual({ field: 'name', text: 'У своей игры нет названия' })
    expect(ownFormError({ ...OWN_GAME_NEW, name: '   ' })?.field).toBe('name')
    expect(ownFormError({ ...OWN_GAME_NEW, name: 'Я'.repeat(25) })?.field).toBe('name')
    expect(ownFormError({ ...OWN_GAME_NEW, name: 'Холдем друзей' })).toBeNull()
  })

  it('в описание и обратно: название без пробелов по краям, проверка — та же, что у сервера', () => {
    const game = ownGameOf({ ...OMAHA6, name: '  Омаха-6 ' }, 'own-a1')
    expect(game).toEqual({ id: 'own-a1', ...OMAHA6 })
    expect(ownGameError(game)).toBeNull()
    expect(ownGameFormOf(game)).toEqual(OMAHA6)
  })

  it('ошибка — под своим полем: «ровно N» или карты стола', () => {
    // Ровно одна из руки — нужно четыре карты стола, а их три
    const one = { ...OMAHA6, fromHand: 1, board: [3] }
    expect(ownFormError(one)).toEqual({ field: 'fromHand', text: '„Омаха-6“: из руки ровно 1 — нужно карт стола 4, а их 3' })
    expect(ownFormError({ ...OMAHA6, board: [1, 1] })?.field).toBe('board')
    expect(ownFormError({ ...OMAHA6, board: [3, 3] })).toEqual({ field: 'board', text: '„Омаха-6“: карт стола — от 3 до 5, а не 6' })
  })

  it('«ровно N»: кнопки до меньшего из карт на руках и 5; неактивны, если карт стола мало', () => {
    expect(fromHandChoices({ hole: 2 })).toEqual([1, 2])
    expect(fromHandChoices({ hole: 7 })).toEqual([1, 2, 3, 4, 5])
    expect(fromHandAllowed({ board: [3] }, 1)).toBe(false)
    expect(fromHandAllowed({ board: [3] }, 2)).toBe(true)
    expect(fromHandAllowed({ board: [3, 1] }, 1)).toBe(true)
  })

  it('меньше карт на руках — «ровно N» не больше их; колода 36 — старшинство шорт-дека', () => {
    expect(withHole({ ...OMAHA6, fromHand: 5, hole: 7 }, 3)).toMatchObject({ hole: 3, fromHand: 3 })
    expect(withHole(OMAHA6, 3)).toMatchObject({ hole: 3, fromHand: 2 })
    expect(withHole({ ...OMAHA6, fromHand: 'any' }, 2).fromHand).toBe('any')
    expect(withDeck(OMAHA6, 36)).toMatchObject({ deck: 36, order: 'shortdeck' })
    expect(withDeck({ ...OMAHA6, deck: 36, order: 'shortdeck' }, 52)).toMatchObject({ deck: 52, order: 'standard' })
  })

  it('круги стола: «+ круг» — в одну карту, до четырёх кругов (#399); при пяти картах стола — круг без карт (#335); «− круг» — пока кругов больше одного', () => {
    const flop = { ...OMAHA6, board: [3] }
    expect(withRound(flop).board).toEqual([3, 1])
    const fifth = withRound({ ...OMAHA6, board: [3, 1, 1] })
    expect(fifth.board).toEqual([3, 1, 1, 0])
    expect(ownFormError(fifth)).toBeNull()
    expect(canAddRound(fifth)).toBe(false)
    expect(withRound(fifth)).toBe(fifth)
    // Пять торгов: сброс и открытие — после любого, кроме последнего, словами стола
    expect(revealAfterChoices(fifth)).toEqual([1, 2, 3, 4])
    expect([1, 2, 3, 4].map((n) => revealAfterSub(n))).toEqual(['префлоп', 'флоп', 'тёрн', 'ривер'])
    expect(discardAfterChoices(fifth).map((n) => discardAfterLabel(n))).toEqual(['После префлопа', 'После флопа', 'После тёрна', 'После ривера'])
    expect(ownFormError(withDiscardAfter(fifth, 4))).toBeNull()
    // Пять карт стола, кругов два — «+ круг» доступен, новый круг — без карт
    expect(canAddRound({ ...OMAHA6, board: [3, 2] })).toBe(true)
    expect(withRound({ ...OMAHA6, board: [3, 2] }).board).toEqual([3, 2, 0])
    expect(ownFormError(withRound({ ...OMAHA6, board: [3, 2] }))).toBeNull()
    expect(withoutRound(OMAHA6).board).toEqual([3, 1])
    expect(canRemoveRound(flop)).toBe(false)
    expect(withoutRound(flop).board).toEqual([3])
    expect(withRoundCards(OMAHA6, 1, 2).board).toEqual([3, 2, 1])
  })

  it('круг без карт (#335, Р-124): кнопки «0 · 1 · 2 · 3», «0» — «без карт»; подпись под полем; строка «стол 3-0-2»', () => {
    expect(roundCardChoices()).toEqual([0, 1, 2, 3])
    expect(OWN_NO_CARDS_LABEL).toBe('без карт')
    expect(OWN_ROUNDS_HINT).toBe('0 — круг торгов без новых карт')
    const pause = withRoundCards({ ...OWN_GAME_NEW, name: 'Холдем с паузой' }, 1, 0)
    expect(pause.board).toEqual([3, 0, 1])
    // 3 + 0 + 1 = 4 — годится; 3-0-2 — тоже
    expect(ownFormError(pause)).toBeNull()
    const full = withRoundCards(pause, 2, 2)
    expect(full.board).toEqual([3, 0, 2])
    expect(ownFormError(full)).toBeNull()
    expect(ownGameLine(full)).toBe('2 карты, любые из руки · стол 3-0-2 · без лимита · до 10 игроков')
    // Четыре круга — «+ круг» недоступен и с кругом без карт
    expect(canAddRound(withRound(full))).toBe(false)
    // Без карт во всех кругах, кроме одного из двух карт, — карт стола мало, ошибка под кругами
    expect(ownFormError(withRoundCards(withRoundCards(full, 0, 0), 2, 2))).toEqual({
      field: 'board',
      text: '„Холдем с паузой“: карт стола — от 3 до 5, а не 2',
    })
  })

  describe('какая игра (#399, Р-142)', () => {
    const base: OwnGameForm = { ...OWN_GAME_NEW, name: 'Наша' }

    it('вид — по картам стола: прежние игры — с общими, все круги без карт — без общих', () => {
      expect(OWN_KIND_LABELS).toEqual([
        ['board', 'С общими картами'],
        ['noBoard', 'Без общих карт'],
        ['draw', 'Дро (обмен карт)'],
        ['stud', 'Стад'],
      ])
      expect(OWN_PRESETS.filter((p) => ownKindOf(p.form) === 'noBoard').map((p) => p.form.name)).toEqual(['Пять карт'])
      for (const board of [[3, 1, 1], [3, 0, 2], [0, 3], [3, 1, 1, 0]]) expect(ownKindOf({ board })).toBe('board')
      for (const board of [[0], [0, 0, 0, 0]]) expect(ownKindOf({ board })).toBe('noBoard')
      expect(ownKindOf({ board: [0, 0], preBoard: 1 })).toBe('board')
      // Сохранённая игра открывается со своим видом
      const dry = presetOf('Пять карт').form
      expect(ownKindOf(ownGameFormOf(ownGameOf(dry, 'own-x')))).toBe('noBoard')
      expect(ownKindOf(ownGameFormOf(ownGameOf(OMAHA6, 'own-x')))).toBe('board')
    })

    it('без общих карт: от пяти карт, поля скрытых групп сняты, кругов торгов столько же, остальное цело', () => {
      const from: OwnGameForm = { ...withLowball(base, '2-7'), hole: 4, up: 1, fromHand: 2, preBoard: 1, board: [2, 1], boards: 2, limit: 'pot', reveal: { after: 1, count: 1 }, flipAny: true }
      expect(ownFormError(from)).toBeNull()
      const to = withKind(from, 'board', 'noBoard')
      expect(to).toEqual({ ...withLowball(base, '2-7'), hole: 5, up: 1, fromHand: 'any', board: [0, 0], limit: 'pot', reveal: { after: 1, count: 1 }, flipAny: true })
      expect(to).not.toHaveProperty('preBoard')
      expect(to).not.toHaveProperty('boards')
      expect(ownFormError(to, 'noBoard')).toBeNull()
      expect(withKind(OMAHA6, 'board', 'noBoard')).toMatchObject({ hole: 6, board: [0, 0, 0] })
      expect(holeChoices('noBoard')).toEqual([5, 6, 7])
      expect(holeChoices('board')).toEqual([2, 3, 4, 5, 6, 7])
    })

    it('обратно: стол 3-1-1; название, колода, старшинство, лимит, хай/лоу и кто берёт банк — как были', () => {
      const forms: OwnGameForm[] = [
        { ...withDeck(base, 36), limit: 'fixed' },
        { ...withLowMax(withHiLo(base, true), 9), limit: 'pot' },
        withLowball(base, 'A-5'),
      ]
      for (const form of forms) {
        const back = withKind(withKind(form, 'board', 'noBoard'), 'noBoard', 'board')
        expect(back).toEqual({ ...form, hole: 5, board: [3, 1, 1] })
        expect(ownFormError(back, 'board')).toBeNull()
      }
      // Тот же вид — форма не меняется
      expect(withKind(OMAHA6, 'board', 'board')).toBe(OMAHA6)
      // Круги — копией: стол новой игры не портится
      withKind({ ...base, hole: 5, board: [0] }, 'noBoard', 'board').board.push(1)
      expect(OWN_GAME_NEW.board).toEqual([3, 1, 1])
    })

    it('кругов торгов — 2, 3, 4 или 5; любая такая игра проходит проверку описания', () => {
      expect(betRoundsChoices()).toEqual([2, 3, 4, 5])
      for (const hole of holeChoices('noBoard')) {
        for (const n of betRoundsChoices()) {
          const form = withBetRounds({ ...base, hole, board: [0] }, n)
          expect(betRoundsOf(form)).toBe(n)
          expect(ownFormError(form)).toBeNull()
          expect(ownGameError(ownGameOf(form, 'own-x'))).toBeNull()
          expect(revealAfterChoices(form)).toHaveLength(n - 1)
        }
      }
    })

    it('сброс: на руках остаётся не меньше пяти, иначе — строка у группы сброса; кнопки — ровно допустимые', () => {
      const dry: OwnGameForm = { ...base, hole: 7, board: [0, 0] }
      expect(discardCountChoices(dry)).toEqual([1, 2])
      const two = withDiscardCount(withDiscardAfter(dry, 1), 2)
      expect(ownFormError(two)).toBeNull()
      expect(ownFormError(withHole(two, 6))).toEqual({
        field: 'discard',
        text: '„Наша“: без карт стола рука — из своих, а после сброса на руках останется 4 — на 5 карт не хватит',
      })
      expect(discardOff({ ...dry, hole: 5 })).toBe('После сброса на руках должно остаться не меньше 5 карт, а сейчас их 5')
      // Перешли с игры, где сброс помещался
      const pine = withKind({ ...base, hole: 3, discard: { after: 1, count: 1 } }, 'board', 'noBoard')
      expect(pine.discard).toEqual({ after: 1, count: 1 })
      expect(ownFormError(pine, 'noBoard')?.field).toBe('discard')
      // Вернули стол, а сброс — после четвёртого круга, которого уже нет
      const late = withKind({ ...dry, board: [0, 0, 0, 0], discard: { after: 4, count: 1 } }, 'noBoard', 'board')
      expect(ownFormError(late, 'board')?.field).toBe('discard')
    })

    it('круги — словами стола: «первый круг», а не «префлоп»; и в подписях, и в строке игры', () => {
      expect([1, 2, 3, 4].map((n) => revealAfterSub(n, true))).toEqual(['первый круг', 'второй круг', 'третий круг', 'четвёртый круг'])
      expect([1, 2, 3, 4].map((n) => discardAfterLabel(n, true))).toEqual([
        'После первого круга',
        'После второго круга',
        'После третьего круга',
        'После четвёртого круга',
      ])
      expect(revealHint({ after: 1, count: 1 }, true)).toContain('После первого круга каждый открывает 1 карту')
      expect(discardHint({ after: 2, count: 1 }, true)).toContain('После торгов на втором круге каждый сбрасывает 1 карту')
      const dry: OwnGameForm = { ...base, hole: 6, board: [0, 0, 0, 0] }
      expect(ownGameLine(withDiscardAfter(dry, 4))).toBe(
        '6 карт · без общих карт · 5 кругов торгов · без лимита · до 8 игроков · сброс 1 после четвёртого круга',
      )
      expect(ownGameLine(withRevealAfter(withBetRounds(dry, 3), 1))).toBe(
        '6 карт · без общих карт · 3 круга торгов · без лимита · до 8 игроков · открыть 1 после первого круга',
      )
    })

    it('с общими картами, а во всех кругах «0» — ошибка о картах стола, вид сам не меняется', () => {
      const none: OwnGameForm = { ...base, name: 'Без стола', hole: 5, board: [0, 0, 0] }
      expect(ownFormError(none, 'noBoard')).toBeNull()
      const error = { field: 'board', text: '„Без стола“: карт стола — от 3 до 5, а не 0' }
      expect(ownFormError(none, 'board')).toEqual(error)
      // Ошибка о картах стола — первой, что бы ни стояло в других полях
      expect(ownFormError({ ...none, hole: 2 }, 'board')).toEqual(error)
      expect(ownFormError({ ...none, fromHand: 2, boards: 2 }, 'board')).toEqual(error)
      expect(ownFormError({ ...none, discard: { after: 1, count: 1 } }, 'board')).toEqual(error)
      expect(ownFormError({ ...none, reveal: { after: 1, count: 1 } }, 'board')).toEqual(error)
      for (const kind of ['board', 'noBoard'] as const) {
        expect(ownFormError({ ...none, name: '' }, kind)).toEqual({ field: 'name', text: 'У своей игры нет названия' })
      }
    })

    it('«Пять карт» узнаётся; другой круг или число открытых — другая игра', () => {
      const five = presetOf('Пять карт')
      expect(ownPresetOf(ownGameOf({ ...five.form, name: 'Наша' }, 'own-x'))).toBe(five)
      expect(ownPresetOf(withBetRounds(five.form, 3))).toBeNull()
      expect(ownPresetOf({ ...five.form, up: 1 })).toBeNull()
      expect(ownPresetOf(withKind(five.form, 'noBoard', 'board'))).toBeNull()
    })
  })

  describe('дро (#393, Р-145)', () => {
    const base: OwnGameForm = { ...OWN_GAME_NEW, name: 'Наша' }
    const KINDS = OWN_KIND_LABELS.map(([k]) => k)

    it('вид — по обмену: сохранённая открывается со своим видом, прежние — с прежним', () => {
      for (const p of OWN_PRESETS) {
        const kind = p.form.stud ? 'stud' : p.form.draw ? 'draw' : p.form.name === 'Пять карт' ? 'noBoard' : 'board'
        expect([p.form.name, ownKindOf(ownGameFormOf(ownGameOf(p.form, 'own-x')))]).toEqual([p.form.name, kind])
      }
      expect(ownKindOf({ board: [0, 0] })).toBe('noBoard')
      expect(ownKindOf({ board: [0, 0], draw: 2 })).toBe('draw')
    })

    it('в дро: остаются название, лимит и кто берёт банк, остальное — как требует обмен', () => {
      const from: OwnGameForm = {
        ...base, hole: 7, up: 2, fromHand: 2, preBoard: 1, board: [2, 1], boards: 2, limit: 'pot', lowball: 'A-5', reveal: { after: 1, count: 1 }, flipAny: true,
      }
      const same = { hole: 5, up: 0, fromHand: 'any', deck: 52, order: 'standard', board: [0], draw: 1 }
      expect(withKind(from, 'board', 'draw')).toEqual({ ...same, name: 'Наша', limit: 'pot', lowball: 'A-5' })
      const short: OwnGameForm = { ...withDeck(base, 36), hole: 6, limit: 'fixed', board: [0, 0, 0], discard: { after: 1, count: 1 } }
      expect(withKind(short, 'noBoard', 'draw')).toEqual({ ...same, name: 'Наша', limit: 'fixed' })
      expect(withKind(withLowMax(withHiLo(base, true), 9), 'board', 'draw')).toEqual({ ...same, name: 'Наша', limit: 'nolimit' })
      for (const form of [from, short]) expect(ownFormError(withKind(form, 'board', 'draw'), 'draw')).toBeNull()
    })

    it('из дро: к общим картам — стол 3-1-1, к игре без них — торгов столько же; обмена нет, имя и лимит те же', () => {
      const triple = presetOf('2-7 Triple Draw').form
      const board = withKind({ ...triple, name: 'Наша' }, 'draw', 'board')
      expect(board).toEqual({ ...base, hole: 5, board: [3, 1, 1], limit: 'fixed', lowball: '2-7' })
      expect(board).not.toHaveProperty('draw')
      expect(ownFormError(board, 'board')).toBeNull()
      const dry = withKind(triple, 'draw', 'noBoard')
      expect(dry).not.toHaveProperty('draw')
      expect(betRoundsOf(dry)).toBe(4)
      expect(ownFormError(dry, 'noBoard')).toBeNull()
    })

    it('любой переход туда и обратно — вид тот, форма проходит проверку, имя и лимит целы', () => {
      for (const a of KINDS) {
        for (const b of KINDS) {
          const from = withKind({ ...base, limit: 'pot' }, 'board', a)
          const to = withKind(from, a, b)
          expect([a, b, ownKindOf(to), ownFormError(to, b)]).toEqual([a, b, b, null])
          const back = withKind(to, b, a)
          expect([a, b, ownKindOf(back), ownFormError(back, a)]).toEqual([a, b, a, null])
          expect(back).toMatchObject({ name: 'Наша', limit: 'pot' })
        }
      }
    })

    it('обменов — 1, 2, 3, торгов на один больше; любой лимит и кто берёт банк проходят проверку описания', () => {
      expect(drawChoices()).toEqual([1, 2, 3])
      expect(OWN_DRAWS_HINT).toBe('Торгов — на один больше, чем обменов')
      expect(holeChoices('draw')).toEqual([5])
      for (const n of drawChoices()) {
        for (const [limit] of OWN_LIMIT_LABELS) {
          for (const [win] of OWN_WIN_LABELS) {
            const form = withLowball({ ...withDraws(withKind(base, 'board', 'draw'), n), limit }, win)
            expect(form.draw).toBe(n)
            expect(betRoundsOf(form)).toBe(n + 1)
            expect(ownGameError(ownGameOf(form, 'own-x'))).toBeNull()
          }
        }
      }
      expect(ownFormError({ ...withKind(base, 'board', 'draw'), name: '' }, 'draw')?.field).toBe('name')
    })

    it('строки: «дро, 2 обмена», мест — до шести', () => {
      const two = withDraws(withKind(base, 'board', 'draw'), 2)
      expect(ownGameLine(two)).toBe('5 карт · дро, 2 обмена · без лимита · до 6 игроков')
      expect(ownSeatsLine(two)).toBe('За столом — до 6 игроков')
    })

    it('готовые узнаются; другое число обменов, лимит или рука — другая игра', () => {
      const [one, triple] = [presetOf('5-Card Draw'), presetOf('2-7 Triple Draw')]
      for (const p of [one, triple]) expect(ownPresetOf(ownGameOf({ ...p.form, name: 'Наша' }, 'own-x'))).toBe(p)
      expect(ownPresetOf(withKind(base, 'board', 'draw'))).toBe(one)
      expect(ownPresetOf(withDraws(one.form, 2))).toBeNull()
      expect(ownPresetOf({ ...triple.form, limit: 'pot' })).toBeNull()
      expect(ownPresetOf(withLowball(triple.form, null))).toBeNull()
    })

    it('бадуги (#401, Р-147): кнопка — только у дро; касание — четыре карты, уход — снова пять, остальное цело', () => {
      expect(winChoices('draw').map(([, label]) => label)).toEqual(['Старшая рука', 'Младшая, 2-7', 'Младшая, A-5', 'Бадуги'])
      for (const kind of ['board', 'noBoard'] as const) {
        expect(winChoices(kind).map(([, label]) => label)).toEqual(['Старшая рука', 'Младшая, 2-7', 'Младшая, A-5'])
      }
      const draw: OwnGameForm = { ...withDraws(withKind(base, 'board', 'draw'), 2), limit: 'pot' }
      const badugi = withLowball(draw, 'badugi')
      expect(badugi).toEqual({ ...draw, hole: 4, lowball: 'badugi' })
      expect(ownFormError(badugi, 'draw')).toBeNull()
      expect(ownSeatsLine(badugi)).toBe('За столом — до 8 игроков')
      expect(ownGameLine(badugi)).toBe('4 карты · дро, 2 обмена · пот-лимит · бадуги · до 8 игроков')
      expect(winHint(badugi)).toBe('Бадуги: четыре карты разных рангов и мастей, чем младше — тем лучше, туз младший')
      // Число обменов и лимит карт не трогают; повторное касание ничего не меняет
      expect(withDraws(badugi, 3)).toMatchObject({ hole: 4, draw: 3, board: [0, 0, 0] })
      expect(withLowball(badugi, 'badugi')).toEqual(badugi)
      expect(withLowball(badugi, null)).toEqual(draw)
      expect(withLowball(badugi, 'A-5')).toEqual({ ...draw, lowball: 'A-5' })
      // Без обмена бадуги не бывает — форма не меняется
      expect(withLowball(base, 'badugi')).toBe(base)
    })

    it('сменили вид с бадуги — банк берёт старшая рука, карт пять; обратно в дро — тоже', () => {
      const badugi = presetOf('Badugi').form
      for (const kind of ['board', 'noBoard'] as const) {
        const to = withKind(badugi, 'draw', kind)
        expect(to).not.toHaveProperty('lowball')
        expect(to).not.toHaveProperty('draw')
        expect(to).toMatchObject({ name: 'Badugi', hole: 5, limit: 'fixed' })
        expect(ownKindOf(to)).toBe(kind)
        expect(ownFormError(to, kind)).toBeNull()
        const back = withKind(to, kind, 'draw')
        expect(back).toMatchObject({ hole: 5, draw: 1 })
        expect(back).not.toHaveProperty('lowball')
      }
      expect(withKind(badugi, 'draw', 'draw')).toBe(badugi)
    })

    it('Badugi и A-5 Triple Draw узнаются; другой банк — другая игра', () => {
      const [badugi, a5, low27] = [presetOf('Badugi'), presetOf('A-5 Triple Draw'), presetOf('2-7 Triple Draw')]
      for (const p of [badugi, a5]) {
        const saved = ownGameOf({ ...p.form, name: 'Наша' }, 'own-x')
        expect(ownPresetOf(saved)).toBe(p)
        expect(ownKindOf(ownGameFormOf(saved))).toBe('draw')
      }
      expect(ownPresetOf(withLowball(badugi.form, 'A-5'))).toBe(a5)
      expect(ownPresetOf(withLowball(a5.form, 'badugi'))).toBe(badugi)
      expect(ownPresetOf(withLowball(badugi.form, '2-7'))).toBe(low27)
      expect(ownPresetOf(withLowball(badugi.form, null))).toBeNull()
      expect(ownPresetOf(withDraws(badugi.form, 2))).toBeNull()
    })
  })

  describe('стад (#396, Р-150)', () => {
    const base: OwnGameForm = { ...OWN_GAME_NEW, name: 'Наша' }
    const SEVEN = { hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], stud: 7 }

    it('раскладки две; подпись словами — та же раскладка, что сдаёт стол', () => {
      expect(OWN_STUD_LABELS).toEqual([
        [7, 'Семь карт'],
        [5, 'Пять карт'],
      ])
      expect(holeChoices('stud')).toEqual([7, 5])
      expect(OWN_STUD_HINTS).toEqual({
        7: '2 закрытые и 1 открытая, затем три открытые и последняя закрытая',
        5: '1 закрытая и 1 открытая, затем три открытые',
      })
      expect(STUD_DEALS[7].map((x) => [x.down, x.up])).toEqual([[2, 1], [0, 1], [0, 1], [0, 1], [1, 0]])
      expect(STUD_DEALS[5].map((x) => [x.down, x.up])).toEqual([[1, 1], [0, 1], [0, 1], [0, 1]])
    })

    it('в стад: остаются название, лимит, кто берёт банк и хай/лоу с порогом, остальное — раскладка на семь карт', () => {
      const from: OwnGameForm = {
        ...base, hole: 4, up: 2, fromHand: 2, preBoard: 1, board: [2, 1], boards: 2, limit: 'pot', lowball: 'A-5', reveal: { after: 1, count: 1 }, flipAny: true,
      }
      expect(withKind(from, 'board', 'stud')).toEqual({ ...SEVEN, name: 'Наша', limit: 'pot', lowball: 'A-5' })
      const short: OwnGameForm = { ...withDeck(base, 36), hole: 6, limit: 'fixed', board: [0, 0, 0], discard: { after: 1, count: 1 } }
      expect(withKind(short, 'noBoard', 'stud')).toEqual({ ...SEVEN, name: 'Наша', limit: 'fixed' })
      expect(withKind(withHiLo(base, true), 'board', 'stud')).toEqual({ ...SEVEN, name: 'Наша', limit: 'nolimit', hiLo: true })
      expect(withKind(withLowMax(withHiLo(base, true), null), 'board', 'stud')).toMatchObject({ hiLo: true, lowMax: null })
      // Из дро — без обмена, из бадуги — банк берёт старшая рука
      expect(withKind(presetOf('2-7 Triple Draw').form, 'draw', 'stud')).toEqual({ ...SEVEN, name: '2-7 Triple Draw', limit: 'fixed', lowball: '2-7' })
      expect(withKind(presetOf('Badugi').form, 'draw', 'stud')).toEqual({ ...SEVEN, name: 'Badugi', limit: 'fixed' })
      for (const form of [from, short]) expect(ownFormError(withKind(form, 'board', 'stud'), 'stud')).toBeNull()
    })

    it('из стада: раскладки нет, все карты закрытые; к общим картам — стол 3-1-1, к игре без них — торгов столько же', () => {
      const hilo = { ...withLowMax(presetOf('Stud хай/лоу').form, 9), name: 'Наша' }
      const board = withKind(hilo, 'stud', 'board')
      expect(board).toEqual({ ...base, hole: 7, up: 0, limit: 'fixed', hiLo: true, lowMax: 9 })
      const dry = withKind(withStud(hilo, 5), 'stud', 'noBoard')
      expect(dry).toEqual({ ...base, hole: 5, up: 0, board: [0, 0, 0], limit: 'fixed', hiLo: true, lowMax: 9 })
      const draw = withKind(presetOf('Razz').form, 'stud', 'draw')
      expect(draw).toMatchObject({ hole: 5, up: 0, draw: 1, board: [0], limit: 'fixed', lowball: 'A-5' })
      for (const [form, kind] of [[board, 'board'], [dry, 'noBoard'], [draw, 'draw']] as const) {
        expect(form).not.toHaveProperty('stud')
        expect(ownKindOf(form)).toBe(kind)
        expect(ownFormError(form, kind)).toBeNull()
      }
    })

    it('семь или пять карт: любой лимит и любой банк проходят проверку описания; мест — до семи', () => {
      for (const [stud] of OWN_STUD_LABELS) {
        for (const [limit] of OWN_LIMIT_LABELS) {
          for (const [win] of winChoices('stud')) {
            const form = withLowball({ ...withStud(withKind(base, 'board', 'stud'), stud), limit }, win)
            expect(form).toMatchObject({ stud, hole: stud, up: 4 })
            expect(ownGameError(ownGameOf(form, 'own-x'))).toBeNull()
            expect(ownSeatsLine(form)).toBe('За столом — до 7 игроков')
          }
        }
      }
      const five = withStud(withKind(base, 'board', 'stud'), 5)
      expect(ownGameLine(five)).toBe('стад, 5 карт · без лимита · до 7 игроков')
      expect(withStud(five, 7)).toEqual(withKind(base, 'board', 'stud'))
      expect(ownFormError({ ...five, name: '' }, 'stud')?.field).toBe('name')
    })

    it('банк: бадуги нет; хай/лоу и младшая рука вместе недоступны — с пояснением', () => {
      expect(winChoices('stud').map(([, label]) => label)).toEqual(['Старшая рука', 'Младшая, 2-7', 'Младшая, A-5'])
      const [razz, hilo] = [presetOf('Razz').form, presetOf('Stud хай/лоу').form]
      expect(withLowball(razz, 'badugi')).toBe(razz)
      expect(canHiLo(razz)).toBe(false)
      expect(withHiLo(razz, true)).toBe(razz)
      expect(hiLoHint(razz)).toBe('«Хай/лоу» не включить: младшая рука берёт весь банк.')
      expect(lowballOff(hilo)).toBe('Младшую руку не выбрать: включено «Хай/лоу»')
      expect(withLowball(hilo, 'A-5')).toBe(hilo)
    })

    it('готовые узнаются и открываются стадом; другая раскладка, банк, порог или лимит — другая игра', () => {
      const [seven, five, razz, hilo] = ['7-Card Stud', '5-Card Stud', 'Razz', 'Stud хай/лоу'].map(presetOf)
      for (const p of [seven, five, razz, hilo]) {
        const saved = ownGameOf({ ...p.form, name: 'Наша' }, 'own-x')
        expect(ownPresetOf(saved)).toBe(p)
        expect(ownKindOf(ownGameFormOf(saved))).toBe('stud')
      }
      expect(ownPresetOf(withLowball(seven.form, 'A-5'))).toBe(razz)
      expect(ownPresetOf(withHiLo(seven.form, true))).toBe(hilo)
      expect(ownPresetOf(withLowball(seven.form, '2-7'))).toBeNull()
      expect(ownPresetOf(withLowMax(hilo.form, 7))).toBeNull()
      expect(ownPresetOf(withStud(seven.form, 5))).toBeNull()
      expect(ownPresetOf({ ...seven.form, limit: 'nolimit' })).toBeNull()
    })
  })

  it('строки: игра в списке и места за столом', () => {
    expect(ownGameLine({ ...OMAHA6, hole: 5 })).toBe('5 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · до 9 игроков')
    expect(ownGameLine(OMAHA6)).toBe('6 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · до 7 игроков')
    expect(ownGameLine({ ...OWN_GAME_NEW, name: 'Х', hole: 3, deck: 36, order: 'shortdeck', board: [3, 2] })).toBe(
      '3 карты, любые из руки · стол 3-2 · колода 36 · без лимита · до 10 игроков',
    )
    expect(ownGameLine({ ...OMAHA6, hole: 2, deck: 36, order: 'standard' })).toContain('колода 36, обычное старшинство')
    expect(ownGameLine({ ...OMAHA6, order: 'shortdeck' })).toContain('старшинство как в шорт-деке')
    expect(ownSeatsLine(OMAHA6)).toBe('За столом — до 7 игроков')
  })

  it('фикс-лимит (#333): третья кнопка «Лимит», слова — «фикс-лимит», описание проходит проверку', () => {
    expect(OWN_LIMIT_LABELS.map(([l]) => l)).toEqual(['nolimit', 'pot', 'fixed'])
    expect(OWN_LIMIT_LABELS[2][1]).toBe('Фикс-лимит')
    expect(limitText('fixed')).toBe('фикс-лимит')
    expect(limitText('pot')).toBe('пот-лимит')
    expect(limitText('nolimit')).toBe('без лимита')
    const form = { ...OWN_GAME_NEW, name: 'Холдем фикс', limit: 'fixed' as const }
    expect(ownFormError(form)).toBeNull()
    expect(ownGameLine(form)).toBe('2 карты, любые из руки · стол 3-1-1 · фикс-лимит · до 10 игроков')
    expect(OWN_FIXED_HINT).toContain('5/10')
  })

  it('«из них открытых» (#226): кнопки 0…карт − 1; меньше карт — открытых меньше; 0 — без поля; строка с открытыми', () => {
    expect(upChoices({ hole: 3 })).toEqual([0, 1, 2])
    expect(upChoices({ hole: 2 })).toEqual([0, 1])
    expect(withHole({ ...OMAHA6, up: 5 }, 3)).toMatchObject({ hole: 3, up: 2 })
    expect(withHole({ ...OMAHA6, up: 1 }, 3)).toMatchObject({ hole: 3, up: 1 })
    expect(withHole(OMAHA6, 3)).not.toHaveProperty('up')
    // 0 открытых — описание без поля up, как у игр до #226
    expect(ownGameOf({ ...OMAHA6, up: 0 }, 'own-a1')).not.toHaveProperty('up')
    const game = ownGameOf({ ...OWN_GAME_NEW, name: 'Три с открытой', hole: 3, up: 1 }, 'own-a2')
    expect(game.up).toBe(1)
    expect(ownGameError(game)).toBeNull()
    expect(ownGameFormOf(game).up).toBe(1)
    expect(ownGameLine(game)).toBe('3 карты (1 открытая), любые из руки · стол 3-1-1 · без лимита · до 10 игроков')
    expect(ownGameLine({ ...OMAHA6, up: 2 })).toBe('6 карт (2 открытые), ровно 2 из руки · стол 3-1-1 · пот-лимит · до 7 игроков')
    expect(ownGameLine({ ...OMAHA6, hole: 7, up: 5 })).toContain('7 карт (5 открытых),')
    expect(ownGameLine({ ...OMAHA6, up: 0 })).toBe(ownGameLine(OMAHA6))
  })

  it('квалификатор лоу (#331): «Без · 7 · 8 · 9» — только при хай/лоу; 8 — без поля; галочка снята — квалификатора нет', () => {
    expect(OWN_LOW_LABELS.map(([, label]) => label)).toEqual(['Без', '7', '8', '9'])
    const on = withHiLo(OMAHA6, true)
    expect(lowChoiceOf(on)).toBe(8)
    expect(withLowMax(OMAHA6, 9)).toEqual(OMAHA6) // без хай/лоу — не меняется
    const nine = withLowMax(on, 9)
    expect(nine.lowMax).toBe(9)
    expect(lowChoiceOf(nine)).toBe(9)
    expect(ownGameOf(nine, 'own-a').lowMax).toBe(9)
    expect(ownGameOf(withLowMax(on, null), 'own-a').lowMax).toBeNull()
    // 8 — без поля: такое описание прочтут телефоны до #331
    expect(withLowMax(nine, 8)).not.toHaveProperty('lowMax')
    expect(ownGameOf(withLowMax(nine, 8), 'own-a')).not.toHaveProperty('lowMax')
    // Снять галочку или взять колоду 36 — квалификатор уходит с хай/лоу
    expect(withHiLo(nine, false)).not.toHaveProperty('lowMax')
    expect(withDeck(nine, 36)).not.toHaveProperty('lowMax')
    expect(ownGameOf({ ...OMAHA6, lowMax: 9 }, 'own-a')).not.toHaveProperty('lowMax')
    expect(ownGameError(ownGameOf(withLowMax(on, 7), 'own-a'))).toBeNull()
    // Подпись под полем — по выбранному квалификатору
    expect(hiLoHint(on)).toContain('пяти разным картам не старше восьмёрки')
    expect(hiLoHint(nine)).toContain('пяти разным картам не старше девятки')
    expect(hiLoHint(withLowMax(on, null))).toContain('любым пяти картам разных рангов, без порога')
    expect(hiLoHint({ ...OMAHA6, deck: 36 })).toBe('Только с колодой 52: в 36 картах лоу не собрать.')
  })

  it('карта стола с руками (#331): «Нет · 1»; нет — без поля; лишняя карта стола — ошибка под кругами; ровно N и места — с ней', () => {
    expect(preBoardChoices()).toEqual([0, 1])
    const one = withPreBoard({ ...OMAHA6, board: [2, 1, 1] }, 1)
    expect(one.preBoard).toBe(1)
    expect(ownGameOf(one, 'own-a').preBoard).toBe(1)
    expect(ownFormError(one)).toBeNull()
    expect(withPreBoard(one, 0)).not.toHaveProperty('preBoard')
    expect(ownGameOf(withPreBoard(one, 0), 'own-a')).not.toHaveProperty('preBoard')
    expect(withPreBoard(one, 5).preBoard).toBe(1)
    // 1 и 3-1-1 — шесть карт стола
    expect(ownFormError(withPreBoard(OMAHA6, 1))).toEqual({ field: 'board', text: '„Омаха-6“: карт стола — от 3 до 5, а не 6' })
    expect(boardCount(one)).toBe(5)
    expect(withRound({ ...one, board: [2, 1] }).board).toEqual([2, 1, 1])
    // 1 и 3-1 — уже пять: новый круг — без карт (#335)
    expect(withRound({ ...one, board: [3, 1] }).board).toEqual([3, 1, 0])
    expect(fromHandAllowed({ board: [3], preBoard: 1 }, 1)).toBe(true)
    expect(ownSeatsLine({ ...one, hole: 7 })).toBe('За столом — до 6 игроков')
  })

  it('бордов (#337, Р-125): «1 · 2 · 3 · 4 · 5»; один — без поля; места пересчитываются; при меньше двух мест кнопка неактивна', () => {
    expect(boardsChoices()).toEqual([1, 2, 3, 4, 5])
    expect(OWN_BOARDS_HINT).toBe('Каждый банк делится поровну между бордами, у каждого свой победитель')
    const two = withBoards(OWN_GAME_NEW, 2)
    expect(two.boards).toBe(2)
    expect(ownGameOf(two, 'own-a').boards).toBe(2)
    expect(withBoards(two, 1)).not.toHaveProperty('boards')
    expect(ownGameOf({ ...OWN_GAME_NEW, boards: 1 }, 'own-a')).not.toHaveProperty('boards')
    expect(withBoards(two, 9).boards).toBe(5)
    // Омаха на пять карт: 52 − 5 × 3 = 37 карт на руки — семеро
    const omaha5: OwnGameForm = { ...OMAHA6, name: 'Омаха-5', hole: 5 }
    expect(ownSeatsLine(withBoards(omaha5, 3))).toBe('За столом — до 7 игроков')
    expect(ownSeatsLine(omaha5)).toBe('За столом — до 9 игроков')
    // Колода 36, шесть карт: с пятью бордами остаётся 11 карт — одному
    const short: OwnGameForm = { ...OMAHA6, deck: 36 }
    expect(boardsChoices().map((n) => boardsAllowed(short, n))).toEqual([true, true, true, true, false])
    expect(boardsChoices().every((n) => boardsAllowed(OMAHA6, n))).toBe(true)
    // Бордов уже пять, а колоду сменили — ошибка под полем «Бордов»
    expect(ownFormError(withBoards(short, 5))).toEqual({ field: 'boards', text: '„Омаха-6“: на 2 игроков с 5 бордами карт не хватит' })
    expect(ownFormError(withBoards(short, 4))).toBeNull()
    // Строка игры
    expect(ownGameLine(two)).toBe('2 карты, любые из руки · стол 3-1-1 · 2 борда · без лимита · до 10 игроков')
    expect(ownGameLine(withBoards(omaha5, 5))).toBe('5 карт, ровно 2 из руки · стол 3-1-1 · 5 бордов · пот-лимит · до 5 игроков')
    expect(ownGameLine(OWN_GAME_NEW)).not.toContain('борд')
    // С бордами — уже не готовая игра
    expect(ownPresetOf(withBoards(withPreset(OWN_PRESETS[0]), 2))).toBeNull()
  })

  it('открыть свои карты (#341, Р-127): обязательно — «Нет» или после круга 1…R−1, по 1…закрытых; по желанию — галочка; поля независимы', () => {
    const base: OwnGameForm = { ...OWN_GAME_NEW, name: 'Холдем с открытием' }
    // Кругов торгов 4 (префлоп и три круга стола) — открыть после 1, 2 или 3; закрытых две — по 1 или 2
    expect(revealAfterChoices(base)).toEqual([1, 2, 3])
    expect([1, 2, 3].map((n) => revealAfterSub(n))).toEqual(['префлоп', 'флоп', 'тёрн'])
    expect(revealCountChoices(base)).toEqual([1, 2])
    expect(revealCountChoices({ ...base, hole: 4, up: 1 })).toEqual([1, 2, 3])
    const forced = withRevealAfter(base, 2)
    expect(forced.reveal).toEqual({ after: 2, count: 1 })
    expect(withRevealAfter(withRevealCount(forced, 2), 1).reveal).toEqual({ after: 1, count: 2 })
    expect('reveal' in withRevealAfter(forced, null)).toBe(false)
    const both = withFlipAny(forced, true)
    expect(both.flipAny).toBe(true)
    expect('flipAny' in withFlipAny(both, false)).toBe(false)
    // В описание — как есть; проверка — та же, что у сервера
    const game = ownGameOf(both, 'own-x')
    expect(game).toMatchObject({ reveal: { after: 2, count: 1 }, flipAny: true })
    expect(ownGameError(game)).toBeNull()
    expect(ownGameOf(base, 'own-x')).not.toHaveProperty('flipAny')
    expect(ownGameOf(base, 'own-x')).not.toHaveProperty('reveal')
    // Подписи — словами задачи
    expect(revealHint({ after: 2, count: 1 })).toBe('После флопа каждый открывает 1 карту — выбирает сам за 10 секунд, не выбрал — первая по порядку')
    expect(revealHint({ after: 1, count: 2 })).toBe('После префлопа каждый открывает 2 карты — выбирает сам за 10 секунд, не выбрал — первые по порядку')
    expect(OWN_FLIP_ANY_HINT).toBe('В свой ход до действия можно открыть любые свои закрытые — всем и навсегда')
    // Строка игры — в конце
    expect(ownGameLine(both)).toBe('2 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · открыть 1 после флопа · открыть по желанию')
    expect(ownGameLine(withFlipAny(base, true))).toBe('2 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · открыть по желанию')
    expect(ownGameLine(base)).not.toContain('открыть')
    // Кругов стало меньше — ошибка под полем открытия
    const short = withoutRound(withoutRound(withRevealAfter(base, 3)))
    expect(ownFormError(short)?.field).toBe('reveal')
  })

  describe('сбросить карты (#389, Р-138)', () => {
    const base: OwnGameForm = { ...OWN_GAME_NEW, name: 'Со сбросом', hole: 4 }

    it('круги — все, кроме последнего; число карт — сколько можно; «Нет» — без поля; слова', () => {
      expect(discardAfterChoices(base)).toEqual([1, 2, 3])
      expect(discardAfterChoices({ board: [3, 1] })).toEqual([1, 2])
      expect([1, 2, 3].map((n) => discardAfterLabel(n))).toEqual(['После префлопа', 'После флопа', 'После тёрна'])
      expect(discardOff(base)).toBeNull()
      const on = withDiscardAfter(base, 2)
      expect(on.discard).toEqual({ after: 2, count: 1 })
      expect(discardCountChoices(on)).toEqual([1, 2])
      expect(withDiscardAfter(withDiscardCount(on, 2), 1).discard).toEqual({ after: 1, count: 2 })
      expect(withDiscardAfter(on, null)).not.toHaveProperty('discard')
      expect(ownGameOf(withDiscardAfter(on, null), 'own-x')).not.toHaveProperty('discard')
      expect(withDiscardCount(base, 2)).toEqual(base)
      const game = ownGameOf(on, 'own-x')
      expect(ownGameError(game)).toBeNull()
      expect(ownGameFormOf(game).discard).toEqual({ after: 2, count: 1 })
      expect(discardHint({ after: 2, count: 1 })).toBe(
        'После торгов на флопе каждый сбрасывает 1 карту закрытой — у каждого 10 секунд. Не выбрал — уходит последняя из сданных',
      )
      expect(discardHint({ after: 1, count: 2 })).toBe(
        'После торгов на префлопе каждый сбрасывает 2 карты закрытыми — у каждого 10 секунд. Не выбрал — уходят последние из сданных',
      )
      expect(ownGameLine(on)).toBe('4 карты, любые из руки · стол 3-1-1 · без лимита · до 10 игроков · сброс 1 после флопа')
      expect(ownGameLine(base)).not.toContain('сброс')
    })

    it('кнопки числа карт — ровно те, что пропускает проверка описания', () => {
      for (let hole = 2; hole <= 7; hole++) {
        for (let up = 0; up < hole; up++) {
          for (const fromHand of ['any', ...fromHandChoices({ hole })] as const) {
            for (const board of [[3, 1, 1], [3, 1], [3]]) {
              const form: OwnGameForm = { ...base, hole, up, fromHand, board }
              if (ownFormError(form)) continue
              const allowed = [1, 2, 3, 4, 5, 6, 7].filter((count) => ownFormError({ ...form, discard: { after: 1, count } }) === null)
              expect([hole, up, fromHand, discardCountChoices(form)]).toEqual([hole, up, fromHand, allowed])
              expect(discardOff(form) === null).toBe(allowed.length > 0)
            }
          }
        }
      }
    })

    it('вместе с «Открыть свои карты» — нельзя, в обе стороны; сбрасывать нечего — с пояснением', () => {
      const on = withDiscardAfter(base, 1)
      expect(withRevealAfter(on, 1)).toBe(on)
      expect(withFlipAny(on, true)).toBe(on)
      for (const open of [withRevealAfter(base, 1), withFlipAny(base, true)]) {
        expect(discardOff(open)).toBe('Вместе с «Открыть свои карты» нельзя')
        expect(withDiscardAfter(open, 1)).toBe(open)
      }
      // Сброс выключили — открыть снова можно
      expect(withRevealAfter(withDiscardAfter(on, null), 1).reveal).toEqual({ after: 1, count: 1 })
      expect(NOT_WITH_DISCARD).toBe('Вместе со сбросом нельзя')
      expect(discardOff({ ...base, hole: 2 })).toBe('После сброса на руках должно остаться не меньше 2 карт, а сейчас их 2')
      expect(discardOff({ ...base, fromHand: 4 })).toBe('После сброса на руках должно остаться не меньше 4 карт, а сейчас их 4')
    })

    it('больше не помещается — поле цело, ошибка у своей группы, выбранное — на кнопках', () => {
      const two = withDiscardCount(withDiscardAfter(base, 3), 2)
      const less = withHole(two, 3)
      expect(less.discard).toEqual({ after: 3, count: 2 })
      expect(ownFormError(less)).toEqual({ field: 'discard', text: '„Со сбросом“: после сброса на руках — не меньше 2 карт, а останется 1' })
      expect(discardCountChoices(less)).toEqual([1, 2])
      expect(ownFormError({ ...two, up: 3 })?.field).toBe('discard')
      expect(ownFormError({ ...two, fromHand: 3 })?.field).toBe('discard')
      const short = withoutRound(two)
      expect(short.discard).toEqual({ after: 3, count: 2 })
      expect(ownFormError(short)).toEqual({ field: 'discard', text: '„Со сбросом“: сброс — после круга торгов от 1 до 2' })
      expect(discardAfterChoices(short)).toEqual([1, 2, 3])
      expect(ownFormError(withDiscardAfter(short, null))).toBeNull()
      expect(ownFormError(withDiscardAfter(short, 2))).toBeNull()
    })

    it('несколько ошибок сразу — каждая у своей группы', () => {
      const bad = { after: 3, count: 3 }
      // Карт стола мало вообще или для «ровно 1» — о сбросе говорить рано
      expect(ownFormError({ ...base, board: [1, 1], discard: bad })?.field).toBe('board')
      expect(ownFormError({ ...base, fromHand: 1, board: [3], discard: bad })?.field).toBe('fromHand')
      // И бордов много, и сброс не помещается: сначала строка о сбросе, поправили — о бордах
      const boards: OwnGameForm = { ...base, hole: 6, deck: 36, boards: 5, discard: { after: 1, count: 5 } }
      expect(ownFormError(boards)?.field).toBe('discard')
      expect(ownFormError(withDiscardCount(boards, 1))?.field).toBe('boards')
    })
  })

  describe('кто берёт банк (#398, Р-140)', () => {
    const base: OwnGameForm = { ...OWN_GAME_NEW, name: 'Наоборот' }

    it('старшая — без поля, младшая — шкалой; описание проходит проверку и возвращается в форму', () => {
      expect(OWN_WIN_LABELS).toEqual([
        [null, 'Старшая рука'],
        ['2-7', 'Младшая, 2-7'],
        ['A-5', 'Младшая, A-5'],
        ['badugi', 'Бадуги'],
      ])
      for (const low of ['2-7', 'A-5'] as const) {
        const on = withLowball(base, low)
        const game = ownGameOf(on, 'own-x')
        expect(game.lowball).toBe(low)
        expect(ownFormError(on)).toBeNull()
        expect(ownGameFormOf(game).lowball).toBe(low)
        expect(ownGameLine(on)).toBe(`2 карты, любые из руки · стол 3-1-1 · без лимита · лоуболл ${low} · до 10 игроков`)
        expect(withLowball(on, null)).toEqual(base)
        expect(withLowball(on, null)).not.toHaveProperty('lowball')
      }
      expect(ownGameOf({ ...base, lowball: undefined }, 'own-x')).not.toHaveProperty('lowball')
      expect(ownGameLine(base)).not.toContain('лоуболл')
    })

    it('подпись — кто берёт и лучшая рука', () => {
      expect(winHint(base)).toBe('Банк берёт старшая рука, как в холдеме: лучшая — роял-флеш')
      expect(winHint(withHiLo(base, true))).toBe('Банк пополам: старшей руке и лоу')
      expect(winHint(withLowball(base, '2-7'))).toBe(
        'Лоуболл 2-7: банк берёт самая слабая рука, лучшая — 7-5-4-3-2 разных мастей. Стриты и флеши портят руку, туз — старший',
      )
      expect(winHint(withLowball(base, 'A-5'))).toBe(
        'Лоуболл A-5: банк берёт младшая рука, лучшая — 5-4-3-2-A. Стриты и флеши не мешают, туз — младший',
      )
    })

    it('выбрана младшая — хай/лоу, колода 36 и шорт-дек не включаются, сама она не выключается', () => {
      const on = withLowball(base, '2-7')
      expect(canHiLo(on)).toBe(false)
      expect(withHiLo(on, true)).toBe(on)
      expect(hiLoHint(on)).toBe('«Хай/лоу» не включить: младшая рука берёт весь банк.')
      expect(withDeck(on, 36)).toBe(on)
      expect(withDeck(on, 52)).toEqual(on)
      expect(withOrder(on, 'shortdeck')).toBe(on)
      // Шкалу сменить можно; вернули старшую — всё снова доступно
      expect(withLowball(on, 'A-5').lowball).toBe('A-5')
      const high = withLowball(on, null)
      expect(canHiLo(high)).toBe(true)
      expect(withDeck(high, 36).deck).toBe(36)
      expect(withOrder(high, 'shortdeck').order).toBe('shortdeck')
    })

    it('включено несовместимое — младшая не выбирается, с пояснением; само ничего не выключается', () => {
      const cases: [OwnGameForm, string][] = [
        [withHiLo(base, true), 'Младшую руку не выбрать: включено «Хай/лоу»'],
        [{ ...base, deck: 36 }, 'Младшую руку не выбрать: колода — 36 карт'],
        [withOrder(base, 'shortdeck'), 'Младшую руку не выбрать: старшинство — как в шорт-деке'],
        [withDeck(base, 36), 'Младшую руку не выбрать: колода — 36 карт, старшинство — как в шорт-деке'],
      ]
      for (const [form, why] of cases) {
        expect(lowballOff(form)).toBe(why)
        for (const low of ['2-7', 'A-5'] as const) {
          expect(withLowball(form, low)).toBe(form)
          // Запрет редактора — тот же, что у проверки описания
          expect(ownGameError(ownGameOf({ ...form, lowball: low }, 'own-x'))).not.toBeNull()
        }
      }
      expect(lowballOff(base)).toBeNull()
    })
  })

  it('строка игры (#331): «хай/лоу 9», «хай/лоу без квалиф.», «1 карта стола с руками»; 8 и без карты — как раньше', () => {
    const hl = withHiLo({ ...OMAHA6, hole: 5 }, true)
    expect(ownGameLine(hl)).toBe('5 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · хай/лоу · до 9 игроков')
    expect(ownGameLine(withLowMax(hl, 9))).toContain(' · хай/лоу 9 · ')
    expect(ownGameLine(withLowMax(hl, 7))).toContain(' · хай/лоу 7 · ')
    expect(ownGameLine(withLowMax(hl, null))).toContain(' · хай/лоу без квалиф. · ')
    expect(ownGameLine(withPreBoard(withLowMax({ ...hl, board: [2, 1, 1] }, 9), 1))).toBe(
      '5 карт, ровно 2 из руки · стол 2-1-1 · 1 карта стола с руками · пот-лимит · хай/лоу 9 · до 9 игроков',
    )
  })

  it('список: та же игра — на своём месте, новая — в конец; на телефоне — не больше 32 (#428), все готовые помещаются', () => {
    const a: OwnGame = { id: 'own-a', ...OMAHA6 }
    const b: OwnGame = { id: 'own-b', ...OMAHA6, name: 'Б' }
    expect(putOwnGame([a], b)).toEqual([a, b])
    expect(putOwnGame([a, b], { ...a, name: 'А2' })).toEqual([{ ...a, name: 'А2' }, b])
    expect(removeOwnGame([a, b], 'own-a')).toEqual([b])
    expect(OWN_GAMES_SAVED_MAX).toBe(32)
    expect(OWN_PRESETS.length).toBeLessThan(OWN_GAMES_SAVED_MAX)
    expect(canAddOwnGame(Array(16).fill(a))).toBe(true)
    expect(canAddOwnGame(Array(31).fill(a))).toBe(true)
    expect(canAddOwnGame(Array(32).fill(a))).toBe(false)
    // Из копии вышло больше — все на месте и правятся, новую не добавить
    const many = Array.from({ length: 40 }, (_, i): OwnGame => ({ ...a, id: `own-${i}` }))
    expect(canAddOwnGame(many)).toBe(false)
    const edited = putOwnGame(many, { ...many[39], name: 'Последняя' })
    expect(edited).toHaveLength(40)
    expect(edited[39].name).toBe('Последняя')
  })
})
