// Стад с bring-in (#403, Р-152) на экране: полоса плательщика и соседей, метка, строка вместо блайндов, история, выгрузка,
// правила и редактор. Правила раздачи — src/poker/bringIn.test.ts, счёт — bringInMoney.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../poker/cards'
import { finishedHand, handFor, type HistoryHand } from '../poker/history'
import type { OwnGame } from '../poker/ownGame'
import { viewFor, type Settings, type TableState } from '../poker/table'
import { allin, bet, call, check, fold, newTable, play, raise, start, type Step } from '../poker/testing'
import { DEFAULT_TOURNAMENT } from '../poker/tournament'
import { roomEvening, savedHands, type SavedHand } from './evenings'
import { gameRules } from './gameRules'
import { historyRows, NO_PICK, pickHistory } from './historyFilter'
import {
  BRING_IN_NOT_WITH_LIMIT,
  bringInOff,
  LIMIT_NOT_WITH_BRING_IN,
  OWN_PRESETS,
  OWN_START_LABELS,
  ownFormError,
  ownGameFormOf,
  ownGameLine,
  ownGameOf,
  ownPresetOf,
  startHint,
  withBringIn,
  withKind,
  withLimit,
  withLowball,
  withStud,
} from './ownGameForm'
import { actionsView, historyHandView, lastHandRecord, liveHandView, tableView } from './pokerView'
import { preActionMove, preActionNow } from './preAction'

const STUD: OwnGame = {
  id: 'own-stud7', name: '7-Card Stud', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'fixed', stud: 7, bringIn: true,
}
const BUTTON_STUD: OwnGame = (({ bringIn: _b, ...game }) => game)(STUD)
const RAZZ: OwnGame = { ...STUD, id: 'own-razz', name: 'Razz', lowball: 'A-5' }
const ALL = '23456789TJQKA'.split('').flatMap((r) => 'cdhs'.split('').map((s) => `${r}${s}` as Card))

// Трое, кнопка p0: первая открытая у p1 — двойка (он и платит), у p2 — девятка, у p0 — король
const DECK: Card[] = (() => {
  const doors: Card[] = ['2c', '9d', 'Kh']
  const rest = ALL.filter((c) => !doors.includes(c))
  return [...rest.slice(0, 6), ...doors, ...rest.slice(6)]
})()

const table = (extra: Partial<Settings> = {}, stacks: Record<string, number> = {}, game = STUD) =>
  newTable(['p0', 'p1', 'p2'], { cards: 'phones', maxSeats: 7, games: [game], game: game.id, sb: 5, bb: 10, ...extra }, stacks)
const deal = (steps: Step[] = [], extra: Partial<Settings> = {}, stacks: Record<string, number> = {}, game = STUD) =>
  play(table(extra, stacks, game), [start('p0', DECK), ...steps], false)
const bringin = (from: string): Step => bet(from, { type: 'bringin' })
const seat = (s: TableState, id: string) => tableView(s, id, 0).me!

describe('полоса плательщика', () => {
  // Анте 2: на ход остаётся на две фишки меньше
  const payer = (chips: number, extra: Partial<Settings> = {}) => actionsView(deal([], extra, { p1: chips + 2 }), 'p1')!

  it('фишек хватает — «Bring-in 5» и «Ставка 10», без паса, чека и колла; строка о потолке прежняя', () => {
    expect(payer(100)).toMatchObject({
      myTurn: true, check: false, call: 0, allIn: null, fixed: 'Фикс-лимит: ставка и три повышения за круг',
      bringIn: { amount: 5, allIn: false }, raise: { label: 'Ставка', min: 10, max: 10, allIn: false },
    })
    expect(payer(10)).toMatchObject({ allIn: null, bringIn: { amount: 5, allIn: false }, raise: { min: 10, allIn: true } })
  })

  it('больше bring-in, но меньше полной — «Bring-in 5» и «Олл-ин 7»', () => {
    expect(payer(7)).toMatchObject({ raise: null, allIn: 7, bringIn: { amount: 5, allIn: false } })
  })

  it('не больше bring-in — одна «Bring-in 3 — олл-ин»', () => {
    for (const chips of [1, 3, 5]) expect(payer(chips)).toMatchObject({ raise: null, allIn: null, bringIn: { amount: chips, allIn: true } })
  })

  it('bring-in и полная ставка совпали — одна «Ставка 1», и она проходит', () => {
    const s = deal([], { sb: 1, bb: 1 })
    expect(actionsView(s, 'p1')).toMatchObject({ allIn: null, bringIn: { amount: null, allIn: false }, raise: { label: 'Ставка', min: 1 } })
    const paid = play(s, [raise('p1', 1)], false)
    // Полная ставка сделана: дальше — рейз
    expect(actionsView(paid, 'p2')).toMatchObject({ call: 1, raise: { label: 'Рейз', min: 2 } })
  })

  it('каждая кнопка — ход, который сервер принимает', () => {
    for (const [chips, moves] of [[100, [bringin('p1'), raise('p1', 10)]], [7, [bringin('p1'), allin('p1')]], [3, [bringin('p1')]]] as const) {
      for (const move of moves) expect(deal([move], {}, { p1: chips + 2 }).hand!.toAct).not.toBe(1)
    }
  })

  it('стад от кнопки — обычная полоса', () => {
    const s = deal([], {}, {}, BUTTON_STUD)
    expect(actionsView(s, 'p0')).toMatchObject({ call: 10, raise: { label: 'Рейз', min: 20 } })
    expect(actionsView(s, 'p0')).not.toHaveProperty('bringIn')
  })
})

describe('полоса соседа', () => {
  it('до дополнения — «Колл 5» и «Ставка 10», после — «Рейз до 20»', () => {
    const before = actionsView(deal([bringin('p1')]), 'p2')!
    expect(before).toMatchObject({ myTurn: true, check: false, call: 5, allIn: null, raise: { label: 'Ставка', min: 10, max: 10 }, fixed: 'Фикс-лимит: ставка и три повышения за круг' })
    expect(before).not.toHaveProperty('bringIn')
    expect(actionsView(deal([bringin('p1'), raise('p2', 10)]), 'p0')).toMatchObject({ call: 10, raise: { label: 'Рейз', min: 20 }, fixed: 'Фикс-лимит: ещё 3 повышения' })
    expect(actionsView(deal([raise('p1', 10)]), 'p2')).toMatchObject({ call: 10, raise: { label: 'Рейз', min: 20 } })
  })

  it('bring-in вышел коротким — уравнивать полный; поверх неполного олл-ина — всё ещё «Ставка 10»', () => {
    expect(actionsView(deal([bringin('p1')], {}, { p1: 5 }), 'p2')).toMatchObject({ call: 5, raise: { label: 'Ставка', min: 10 } })
    expect(actionsView(deal([bringin('p1'), allin('p2')], {}, { p2: 9 }), 'p0')).toMatchObject({ call: 7, raise: { label: 'Ставка', min: 10 } })
  })

  it('дополнили — плательщику снова «Пас», «Колл 5» и рейз', () => {
    const a = actionsView(deal([bringin('p1'), raise('p2', 10), call('p0')]), 'p1')!
    expect(a).toMatchObject({ myTurn: true, check: false, call: 5, raise: { label: 'Рейз', min: 20 } })
    expect(a).not.toHaveProperty('bringIn')
  })
})

describe('флажки хода заранее', () => {
  it('за плательщика не срабатывают: ни пас, ни чек, ни колл', () => {
    const s = deal()
    for (const kind of ['checkFold', 'callAny'] as const) {
      expect(preActionMove(kind, actionsView(s, 'p1'))).toBeNull()
      const v = tableView(s, 'p1', 0)
      expect(preActionNow({ kind, street: `${v.handNumber}-${v.stage}` }, v)).toMatchObject({ pre: kind, move: null })
    }
  })

  it('соседу и плательщику после дополнения — как обычно', () => {
    expect(preActionMove('checkFold', actionsView(deal([bringin('p1')]), 'p2'))).toEqual({ type: 'fold' })
    expect(preActionMove('callAny', actionsView(deal([bringin('p1')]), 'p2'))).toEqual({ type: 'call' })
    expect(preActionMove('callAny', actionsView(deal([bringin('p1'), raise('p2', 10), call('p0')]), 'p1'))).toEqual({ type: 'call' })
  })
})

describe('стол', () => {
  it('метка — у плательщика, до конца первого круга; позиций нет, кнопка дилера есть', () => {
    const marks = (s: TableState) => tableView(s, 'p0', 0).seats.filter((x) => x.bringIn).map((x) => x.id)
    expect(marks(deal())).toEqual(['p1'])
    expect(marks(deal([bringin('p1'), raise('p2', 10), raise('p0', 20)]))).toEqual(['p1'])
    expect(marks(deal([raise('p1', 10)]))).toEqual(['p1'])
    const next = deal([bringin('p1'), call('p2'), call('p0')])
    expect(next.hand!.stage).toBe('flop')
    expect(marks(next)).toEqual([])
    expect(marks(deal([], {}, {}, BUTTON_STUD))).toEqual([])
    const seats = tableView(deal(), 'p0', 0).seats
    expect(seats.map((x) => x.position)).toEqual([null, null, null])
    expect(seats.map((x) => x.button)).toEqual([true, false, false])
  })

  it('строка вместо блайндов: в раздаче и между ними, с анте стола; у других игр — нет', () => {
    const line = 'Анте 2 · bring-in 5 · ставки 10/20'
    expect(tableView(table(), 'p0', 0)).toMatchObject({ bringIn: line, ante: 2 })
    expect(tableView(deal(), 'p0', 0)).toMatchObject({ bringIn: line, ante: 2 })
    expect(tableView(table({ ante: 3, sb: 10, bb: 20 }), 'p0', 0).bringIn).toBe('Анте 3 · bring-in 10 · ставки 20/40')
    expect(tableView(table({}, {}, BUTTON_STUD), 'p0', 0).bringIn).toBeNull()
  })

  it('турнир — деньги уровня: до старта, в раздаче и на следующем уровне', () => {
    const cup = table({ format: 'tournament', tournament: { ...DEFAULT_TOURNAMENT, levelMinutes: 10, antePct: 10 }, sb: 10, bb: 20 })
    expect(tableView(cup, 'p0', 0).bringIn).toBe('Анте 2 · bring-in 10 · ставки 20/40')
    const s = play(cup, [start('p0', DECK)], false)
    expect(tableView(s, 'p0', 0).bringIn).toBe('Анте 2 · bring-in 10 · ставки 20/40')
    const between = play(s, [bringin('p1'), fold('p2'), fold('p0')], false)
    const later = tableView(between, 'p0', 11 * 60_000)
    expect(later.tournament!.level).toBe(2)
    const { sb, bb, ante } = later.tournament!.blinds
    expect(later.bringIn).toBe(`Анте ${ante} · bring-in ${sb} · ставки ${bb}/${2 * bb}`)
  })

  it('страддла и выбора «BB» нет — и когда у стола они включены', () => {
    for (const straddle of [true, 'optional'] as const) {
      const v = tableView(table({ straddle, restraddle: true }), 'p0', 0)
      expect(v).toMatchObject({ canStraddle: false, straddle: [], backOwesBB: false })
    }
    const out: Step = { from: 'p2', msg: { type: 'sitOut', sittingOut: true } }
    const s = play(table(), [start('p0', DECK), bringin('p1'), fold('p2'), fold('p0'), out, start('p0', DECK)], false)
    expect(tableView(s, 'p2', 0).backOwesBB).toBe(false)
    expect(seat(s, 'p2').outMark).toBe('пропуск')
    // Ждал свой BB в «Миксе», а пошёл такой стад — слов о BB у места нет
    const waiting = { ...s, players: s.players.map((p) => (p.id === 'p2' ? { ...p, waitBB: true as const } : p)) }
    expect(seat(waiting, 'p2').outMark).toBe('пропуск')
  })
})

// Раздача, какой её помнит телефон me
function saved(me: string, steps: Step[], extra: Partial<Settings> = {}, stacks: Record<string, number> = {}, game = STUD): SavedHand {
  const before = deal(steps.slice(0, -1), extra, stacks, game)
  const over = play(before, steps.slice(-1), false)
  return savedHands(roomEvening('ABCDEF', viewFor(over, me), me), [handFor(finishedHand(before, over) as HistoryHand, me)])[0]
}

// Доиграть без ставок: уравнять, иначе чек
function toEnd(steps: Step[], extra: Partial<Settings> = {}, stacks: Record<string, number> = {}): Step[] {
  let s = deal(steps, extra, stacks)
  const out = [...steps]
  while (s.hand) {
    const { seats, toAct, currentBet } = s.hand
    const step = currentBet > seats[toAct].bet ? call(seats[toAct].id) : check(seats[toAct].id)
    s = play(s, [step], false)
    out.push(step)
  }
  return out
}

describe('«Ход раздачи» и история', () => {
  const steps = [bringin('p1'), raise('p2', 10), raise('p0', 20), fold('p1'), fold('p2')]
  const moves = ['P1: bring-in 5', 'P2: ставка 10', 'P0: рейз до 20']

  it('bring-in, дополнение — «ставка 10», дальше — рейз; анте — как у всех', () => {
    const live = liveHandView(deal(steps.slice(0, 3)))!
    expect(live.streets[0].moves).toEqual(['P0: анте 2', 'P1: анте 2', 'P2: анте 2', ...moves])
    const h = historyHandView(saved('p0', steps))
    expect(h.streets[0].moves.slice(3, 6)).toEqual(moves)
    expect(h.rounds[0].moves.slice(3, 6)).toEqual(moves)
    expect(lastHandRecord(deal(steps))!.rounds[0].moves.slice(3, 6)).toEqual(moves)
  })

  it('сразу полная — «ставка 10»; короткий bring-in — с олл-ином; в стаде от кнопки — рейз, как был', () => {
    const first = (s: Step[], stacks = {}, game = STUD) => liveHandView(deal(s, {}, stacks, game))!.streets[0].moves.at(-1)
    expect(first([raise('p1', 10)])).toBe('P1: ставка 10')
    expect(first([bringin('p1')], { p1: 5 })).toBe('P1: bring-in 3, олл-ин')
    expect(first([raise('p1', 10), raise('p2', 20)])).toBe('P2: рейз до 20')
    expect(first([raise('p0', 20)], {}, BUTTON_STUD)).toBe('P0: рейз до 20')
    // Большой блайнд 1: bring-in и есть полная — следующий уже повышает
    expect(liveHandView(deal([bringin('p1'), raise('p2', 2)], { sb: 1, bb: 1 }))!.streets[0].moves.slice(3)).toEqual(['P1: bring-in 1', 'P2: рейз до 2'])
  })

  it('шапка — анте и bring-in вместо блайндов; позиций нет, отбор по позиции такие не показывает', () => {
    const h = saved('p0', steps)
    const v = historyHandView(h)
    expect(v.head).toBe('7-Card Stud, фикс-лимит · анте 2, bring-in 5')
    expect(v.positions).toEqual([null, null, null])
    expect(v.mine?.position).toBeNull()
    const rows = historyRows([h])
    for (const position of ['BTN', 'SB', 'BB']) expect(pickHistory(rows, { ...NO_PICK, position }).rows).toEqual([])
    expect(pickHistory(rows, NO_PICK).rows).toHaveLength(1)
    expect(historyHandView(saved('p0', [fold('p0'), fold('p1')], {}, {}, BUTTON_STUD)).head).toBe('7-Card Stud, фикс-лимит · блайнды 5/10')
  })

  it('бомб-пот такого стада — взнос, без bring-in', () => {
    const extra: Partial<Settings> = { bombPot: { bb: 2, every: 1, boards: 1 } }
    const v = historyHandView(saved('p0', [bet('p0', { type: 'raise', to: 10 }), fold('p1'), fold('p2')], extra))
    expect(v.head).toBe('7-Card Stud, фикс-лимит · бомб-пот, взнос 20')
    expect(v.text).toContain('P0: bets 10')
    expect(v.text).not.toMatch(/completes|brings in|blind/)
  })
})

describe('выгрузка', () => {
  // Сумма банка сходится с выплатами, блайндов в тексте нет
  const money = (h: SavedHand) => {
    const { text } = historyHandView(h)
    const pot = Number(/Total pot (\d+)/.exec(text)![1])
    const won = [...text.matchAll(/collected (\d+) from pot/g)].reduce((sum, m) => sum + Number(m[1]), 0)
    expect(won).toBe(pot)
    expect(Object.values(h.hand.payouts).reduce((a, b) => a + b, 0)).toBe(pot)
    // Вложенное строками, минус вернувшееся, — тот же банк
    const put = [...text.matchAll(/: (?:posts the ante|brings in for|calls|bets) (\d+)/g)].reduce((sum, m) => sum + Number(m[1]), 0)
    expect(text).not.toMatch(/blind/)
    return { text, pot, put }
  }

  it('все спасовали против bring-in: ставка вернулась, банк — анте', () => {
    const { text, pot, put } = money(saved('p1', [bringin('p1'), fold('p2'), fold('p0')]))
    expect(text).toContain('7-Card Stud Limit (10/20)')
    expect(text).toContain('P0: posts the ante 2\nP1: posts the ante 2\nP2: posts the ante 2\n*** 3rd STREET ***')
    expect(text).toContain('P1: brings in for 5\nP2: folds\nP0: folds\nUncalled bet (5) returned to P1')
    expect([pot, put]).toEqual([6, 11])
    expect(text).toContain('Seat 1: P0 (button) folded')
    expect(text).toContain('Seat 2: P1 collected (6)')
  })

  it('дополнение — completes, дальше — raises', () => {
    const { text } = money(saved('p0', [bringin('p1'), raise('p2', 10), raise('p0', 20), fold('p1'), fold('p2')]))
    expect(text).toContain('P1: brings in for 5\nP2: completes to 10\nP0: raises 10 to 20\nP1: folds')
    expect(money(saved('p0', [raise('p1', 10), fold('p2'), fold('p0')])).text).toContain('P1: bets 10\n')
  })

  it('ва-банк: короткий bring-in уравнивают полным; банк — со всеми вложениями', () => {
    const stacks = { p1: 5 }
    const { text, pot, put } = money(saved('p0', toEnd([bringin('p1'), call('p2'), call('p0')], {}, stacks), {}, stacks))
    expect(text).toContain('P1: brings in for 3 and is all-in\nP2: calls 5\nP0: calls 5')
    expect(pot).toBe(put)
  })

  it('ва-банк между bring-in и полной — raises, следующий дополняет', () => {
    const stacks = { p2: 9 }
    const { text } = money(saved('p0', toEnd([bringin('p1'), allin('p2'), raise('p0', 10), call('p1')], {}, stacks), {}, stacks))
    expect(text).toContain('P1: brings in for 5\nP2: raises 2 to 7 and is all-in\nP0: completes to 10\nP1: calls 5')
  })
})

describe('правила за столом', () => {
  const rules = (game: OwnGame, extra: Partial<Settings> = {}) => gameRules(table(extra, {}, game).settings)!.lines

  it('кто платит, сколько, что пасовать нельзя и кто говорит дальше', () => {
    const lines = rules(STUD)
    expect(lines).toContain('Блайндов нет: каждый ставит анте 2')
    expect(lines).toContain('Младшая открытая карта обязана начать: bring-in 5 или сразу полная ставка 10. Пасовать и чекать ей нельзя. Карты равны — платит младшая масть: ♣, за ней ♦, ♥, ♠')
    expect(lines).toContain('Остальные уравнивают bring-in, ставят полную ставку или пасуют')
    expect(lines).toContain('На следующих улицах первым говорит тот, у кого лучше открытые карты: пара — раньше туза')
    expect(lines.join()).not.toContain('от кнопки')
    expect(rules(BUTTON_STUD)).toContain('Блайнды и ход — от кнопки, как в холдеме')
  })

  it('лоуболл — старшая карта и старшая масть; ставки совпали — одна сумма; турнир — словами', () => {
    expect(rules(RAZZ).join('\n')).toContain('Старшая открытая карта обязана начать: bring-in 5 или сразу полная ставка 10. Пасовать и чекать ей нельзя. Карты равны — платит старшая масть: ♠, за ней ♥, ♦, ♣')
    expect(rules(RAZZ)).toContain('На следующих улицах первым говорит тот, у кого лучше открытые карты — младше и без пары')
    expect(rules(STUD, { sb: 1, bb: 1 }).join('\n')).toContain('обязана начать: ставка 1. Пасовать')
    const cup = rules(STUD, { format: 'tournament', tournament: DEFAULT_TOURNAMENT })
    expect(cup).toContain('Блайндов нет: каждый ставит анте уровня (его нет — пятую часть BB)')
    expect(cup.join('\n')).toContain('bring-in в малый блайнд или сразу полная ставка в большой')
  })
})

describe('редактор: «Кто начинает»', () => {
  const preset = (name: string) => OWN_PRESETS.find((p) => p.form.name === name)!
  const seven = preset('7-Card Stud').form

  it('две кнопки; включили — строка игры и подпись другие, игра уже не готовая, форма верна', () => {
    expect(OWN_START_LABELS.map(([, label]) => label)).toEqual(['От кнопки, с блайндами', 'Bring-in, как в казино'])
    for (const p of OWN_PRESETS) expect(p.form).not.toHaveProperty('bringIn')
    const on = withBringIn(seven, true)
    expect(on).toEqual({ ...seven, bringIn: true })
    expect(ownGameLine(on)).toBe('стад, 7 карт · bring-in · фикс-лимит · до 7 игроков')
    expect(startHint(on)).toBe('Блайндов нет: все ставят анте, младшая открытая карта обязана начать. Дальше первым говорит тот, у кого лучше открытые карты.')
    expect(startHint(seven)).toBe('Блайнды и ход — от кнопки, как в холдеме.')
    expect(ownFormError(on)).toBeNull()
    expect(ownPresetOf(on)).toBeNull()
    expect(withBringIn(on, false)).toEqual(seven)
    // Сохранили и открыли снова — то же
    expect(ownGameFormOf(ownGameOf(on, 'own-x'))).toEqual(on)
    expect(withStud(on, 5)).toMatchObject({ hole: 5, bringIn: true })
  })

  it('лоуболл — «старшая открытая карта»', () => {
    for (const win of ['A-5', '2-7'] as const) expect(startHint(withLowball(withBringIn(seven, true), win))).toContain('старшая открытая карта обязана начать')
    expect(startHint(withBringIn(preset('Razz').form, true))).toContain('старшая открытая карта обязана начать')
  })

  it('слова кнопки и пояснений о лимите (#428): чья карта начинает — только в подписи', () => {
    expect(BRING_IN_NOT_WITH_LIMIT).toBe('«Bring-in, как в казино» — только с фикс-лимитом: выберите его в «Лимите»')
    expect(LIMIT_NOT_WITH_BRING_IN).toBe('Другой лимит не выбрать: в «Кто начинает» — bring-in, а он — только с фикс-лимитом')
    for (const text of [...OWN_START_LABELS.map(([, label]) => label), BRING_IN_NOT_WITH_LIMIT, LIMIT_NOT_WITH_BRING_IN]) {
      expect(text).not.toMatch(/младш|старш/i)
    }
  })

  it('лимит не фикс — не включить; включён — другой лимит не выбрать; само ничего не сбрасывается', () => {
    const five = preset('5-Card Stud').form
    expect(bringInOff(five)).toBe(BRING_IN_NOT_WITH_LIMIT)
    expect(withBringIn(five, true)).toBe(five)
    const fixed = withLimit(five, 'fixed')
    expect(bringInOff(fixed)).toBeNull()
    const on = withBringIn(fixed, true)
    for (const limit of ['nolimit', 'pot'] as const) expect(withLimit(on, limit)).toBe(on)
    expect(withLimit(on, 'fixed')).toEqual(on)
    expect(withLimit(fixed, 'pot').limit).toBe('pot')
  })

  it('сменили вид игры — порядок снова от кнопки, и обратно в стад тоже', () => {
    for (const kind of ['board', 'noBoard', 'draw'] as const) {
      const other = withKind(withBringIn(seven, true), 'stud', kind)
      expect(other).not.toHaveProperty('bringIn')
      expect(ownFormError(other, kind)).toBeNull()
      expect(withKind(other, kind, 'stud')).not.toHaveProperty('bringIn')
    }
    const { board } = seven
    expect(withBringIn({ ...seven, board, stud: undefined }, true)).not.toHaveProperty('bringIn')
  })
})
