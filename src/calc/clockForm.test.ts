import { describe, expect, it } from 'vitest'
import {
  asksRecount,
  changeClock,
  changeDraft,
  clockFace,
  clockLine,
  draftError,
  endedText,
  keepEdits,
  levelNumber,
  newDraft,
  parseClockDraft,
  plannedMs,
  recount,
  gameFacts,
  lateRebuyText,
  withForm,
  withGame,
  type ClockDraft,
  type ClockForm,
  type StepChange,
} from './clockForm'
import { bust, type ClockGame } from './clockGame'
import { newGameForm } from './clockGameForm'
import { endClock, jumpStep, pauseClock, startClock, type ClockStep, type EveningClock } from './eveningClock'

const MIN = 60_000
const T0 = 1_800_000_000_000
const at = (minutes: number) => T0 + minutes * MIN

const level = (sb: number, minutes: number, ante = 0): ClockStep => ({ kind: 'level', sb, bb: sb * 2, ante, minutes })
const rest = (minutes: number): ClockStep => ({ kind: 'break', minutes })
// Начала шагов: 0, 20, 40, 50; последний держится
const STEPS = [level(25, 20), level(50, 20, 5), rest(10), level(100, 30)]

function clockOf(steps = STEPS): EveningClock {
  const r = startClock(steps, T0)
  if (!r.ok) throw new Error(r.error)
  return r.clock
}

const set = (draft: ClockDraft, part: Partial<ClockForm>) => withForm(draft, { ...draft.form, ...part })

function change(draft: ClockDraft, c: StepChange): ClockDraft {
  const r = changeDraft(draft, c)
  if (!r.ok) throw new Error(r.error)
  return r.draft
}

// Пробелы между разрядами и перед «мин» — неразрывные
const plain = (text: string) => text.replace(/\s/g, ' ')

describe('Настройка часов', () => {
  it.each([
    [0, '2'],
    [6, '6'],
    [30, '20'],
  ])('постоянных %i — игроков сначала %s', (regulars, players) => {
    const draft = newDraft(regulars, 1000)
    expect(draft.form.players).toBe(players)
    expect(draftError(draft)).toBeNull()
  })

  it('закуп по умолчанию меньше фишки или больше предела — настройка всё равно годится', () => {
    expect(draftError(newDraft(6, 3))).toBeNull()
    expect(draftError(newDraft(6, 50_000_000))).toBeNull()
  })

  it('план укладывается в часы, запас — после него', () => {
    const draft = set(newDraft(6, 1000), { hours: '2,5' })
    expect(plannedMs(draft)).toBeLessThanOrEqual(150 * MIN)
    expect(plannedMs(draft)).toBeGreaterThan(100 * MIN)
    expect(draft.steps[draft.planned - 1].kind).toBe('level')
    expect(draft.steps.slice(draft.planned).filter((s) => s.kind === 'level')).toHaveLength(5)
  })

  it('смена полей пересчитывает расписание сама; поле не годится — расписание прежнее и начать нельзя', () => {
    const draft = newDraft(6, 1000)
    const own = set(draft, { levelOwn: true, levelMinutes: '10' })
    expect(own.steps.every((s) => s.minutes === 10)).toBe(true)
    const bad = set(own, { hours: '' })
    expect(bad.steps).toBe(own.steps)
    expect(draftError(bad)).toMatch(/часов/)
    expect(draftError(set(bad, { hours: '2' }))).toBeNull()
  })

  it('после ручной правки смена полей спрашивает; «Пересчитать» — заново, «Оставить» — поля назад', () => {
    const edited = change(newDraft(6, 1000), { type: 'edit', index: 0, step: level(7, 1) })
    expect(asksRecount(edited)).toBe(false)
    expect(draftError(edited)).toBeNull()
    const asked = set(edited, { hours: '5' })
    expect(asksRecount(asked)).toBe(true)
    expect(asked.steps).toBe(edited.steps)
    expect(draftError(asked)).toMatch(/пересчитать/)
    expect(keepEdits(asked)).toEqual(edited)
    const again = recount(asked)
    expect(again.edited).toBe(false)
    expect(again.steps).toEqual(set(newDraft(6, 1000), { hours: '5' }).steps)
    // Набрали то же число иначе — спрашивать не о чем
    expect(asksRecount(set(edited, { stack: '1 000' }))).toBe(false)
  })

  it('«Игроки и деньги»: выбрали людей — «Игроков» берётся отсюда, и после «Оставить правки»', () => {
    const regulars = 'абвгд'.split('').map((name) => ({ id: name, name }))
    const draft = withGame(newDraft(3, 1000), newGameForm(regulars))
    expect(draft.form.players).toBe('5')
    expect(draft.steps).toEqual(set(newDraft(3, 1000), { players: '5' }).steps)
    expect(set(draft, { hours: '4' }).game).toBe(draft.game)
    // Один человек — расписание прежнее, а начать нельзя; выключили блок — можно
    const one = withGame(draft, { ...draft.game!, picked: regulars.slice(0, 1) })
    expect(one.form.players).toBe('5')
    expect(draftError(one)).toMatch(/Кто играет/)
    expect(draftError(withGame(one, { ...one.game!, on: false }))).toBeNull()

    const edited = change(draft, { type: 'edit', index: 0, step: level(7, 1) })
    const more = withGame(edited, { ...edited.game!, guests: ['е'] })
    expect(asksRecount(more)).toBe(true)
    const kept = keepEdits(more)
    expect(asksRecount(kept)).toBe(false)
    expect(kept.steps).toBe(edited.steps)
    expect(kept.form.players).toBe('6')

    expect(parseClockDraft(JSON.stringify(more))).toEqual(more)
    expect(parseClockDraft(JSON.stringify({ ...more, game: {} }))).toBeNull()
  })

  it('добавить и убрать: конец плана едет, запас — нет', () => {
    const draft = newDraft(6, 1000)
    const ms = plannedMs(draft)
    const more = change(draft, { type: 'add', index: draft.planned, step: level(500, 7) })
    expect(plannedMs(more) - ms).toBe(7 * MIN)
    expect(plannedMs(change(more, { type: 'remove', index: more.planned - 1 }))).toBe(ms)
    expect(plannedMs(change(draft, { type: 'add', index: draft.steps.length, step: level(500, 7) }))).toBe(ms)
    expect(plannedMs(change(draft, { type: 'remove', index: draft.steps.length - 1 }))).toBe(ms)
  })

  it('неверная правка — отказ словами, расписание на месте', () => {
    const draft = newDraft(6, 1000)
    expect(changeDraft(draft, { type: 'edit', index: 0, step: level(NaN, 20) })).toMatchObject({ ok: false, error: expect.stringMatching(/Блайнды/) })
    expect(changeDraft(draft, { type: 'add', index: draft.steps.length, step: rest(10) })).toMatchObject({ ok: false })
  })

  it('записали и прочли — то же; битое — с начала', () => {
    const draft = change(newDraft(6, 1000), { type: 'edit', index: 0, step: level(7, 1) })
    const text = JSON.stringify(draft)
    expect(parseClockDraft(text)).toEqual(draft)
    for (const bad of ['', '{', 'null', '[]', '{}']) expect(parseClockDraft(bad)).toBeNull()
    for (const over of [{ planned: 0 }, { planned: 999 }, { steps: [] }, { form: { hours: 3 } }, { base: null }, { edited: 1 }]) {
      expect(parseClockDraft(JSON.stringify({ ...draft, ...over }))).toBeNull()
    }
  })
})

describe('Правка идущих часов', () => {
  it('правка, добавить и убрать; прошедшее заперто', () => {
    const now = at(25)
    const clock = clockOf()
    expect(changeClock(clock, { type: 'edit', index: 3, step: level(200, 15) }, now)).toMatchObject({ ok: true })
    expect(changeClock(clock, { type: 'add', index: 2, step: level(75, 15) }, now)).toMatchObject({ ok: true })
    expect(changeClock(clock, { type: 'remove', index: 2 }, now)).toMatchObject({ ok: true })
    expect(changeClock(clock, { type: 'edit', index: 0, step: level(30, 20) }, now)).toMatchObject({ ok: false })
  })
})

describe('Экран часов', () => {
  const face = (clock: EveningClock, now: number) => {
    const f = clockFace(clock, now)
    return { ...f, facts: f.facts.map(plain), blinds: plain(f.blinds) }
  }

  it('уровень: время, блайнды, что дальше', () => {
    expect(face(clockOf(), at(5))).toEqual({
      tone: 'level',
      title: 'Уровень 1',
      notes: [],
      time: '15:00',
      blindsLabel: 'Блайнды',
      blinds: '25/50',
      ante: null,
      facts: ['Дальше: 50/100, анте 5', 'Перерыв через 35 мин', 'Идёт игра: 5 мин'],
    })
  })

  it('последняя минута — своим видом и словами', () => {
    expect(face(clockOf(), at(38))).toMatchObject({ tone: 'level', notes: [], ante: 'анте 5' })
    expect(face(clockOf(), at(39.5))).toMatchObject({ tone: 'minute', notes: ['Последняя минута'], time: '00:30' })
  })

  it('перерыв — до конца и блайнды после него', () => {
    expect(face(clockOf(), at(42))).toMatchObject({
      tone: 'break',
      title: 'Перерыв',
      time: '08:00',
      blindsLabel: 'После перерыва — уровень 3',
      blinds: '100/200',
      facts: ['Идёт игра: 42 мин'],
    })
  })

  it('пауза видна, время стоит', () => {
    const paused = pauseClock(clockOf(), at(5))
    expect(face(paused, at(90))).toMatchObject({ notes: ['Пауза'], time: '15:00' })
    expect(plain(clockLine(paused, at(90)))).toBe('Пауза · Уровень 1 · 25/50 · 15:00')
  })

  it('последний уровень держится — показано, сколько он идёт', () => {
    expect(face(clockOf(), at(60) + 500)).toMatchObject({ tone: 'level', notes: ['Последний уровень, идёт'], time: '10:00' })
  })

  it('итог: сколько играли и до какого уровня дошли', () => {
    const texts = (clock: EveningClock) => Object.values(endedText(clock)).map(plain)
    expect(texts(endClock(clockOf(), at(65)))).toEqual(['Играли 1 ч 05 мин', 'Дошли до уровня 3 — блайнды 100/200'])
    expect(texts(endClock(clockOf(), at(45)))).toEqual(['Играли 45 мин', 'Дошли до уровня 2 — блайнды 50/100, анте 5'])
    // «Следующий» время игры не двигает
    expect(texts(endClock(jumpStep(clockOf(), 1, at(5)), at(6)))[0]).toBe('Играли 6 мин')
    expect(plain(clockLine(endClock(clockOf(), at(65)), at(99)))).toBe('Игра окончена · Играли 1 ч 05 мин')
  })

  describe('игроки и деньги', () => {
    const GAME: ClockGame = {
      id: 'G',
      players: 'абвг'.split('').map((name) => ({ id: name, name })),
      buyIn: 100,
      stack: 1000,
      rebuyLevels: 2,
      addon: null,
      prizes: null,
      events: [],
    }
    const withPlayers = (part: Partial<ClockGame> = {}): EveningClock => ({ ...clockOf(), game: { ...GAME, ...part } })
    const facts = (clock: EveningClock, now: number) => gameFacts(clock, now).map(plain)

    it('сколько играют, средний стек, фонд и срок ребая', () => {
      const out = withPlayers({ events: bust(GAME, 'а', T0, 'e').events })
      expect(facts(out, at(5))).toEqual(['Играют 3 из 4', 'Средний стек 1 333', 'Фонд 400 ₽', 'Ребаи — до конца уровня 2, ещё 35 мин'])
      expect(facts(withPlayers({ buyIn: 0, rebuyLevels: 0 }), at(5))).toEqual(['Играют 4 из 4', 'Средний стек 1 000'])
      expect(facts(clockOf(), at(5))).toEqual([])
    })

    it('ребай закрыт — вопрос; назад к уровню кнопкой — снова открыт', () => {
      const clock = withPlayers()
      expect(lateRebuyText(clock, at(39))).toBeNull()
      expect(lateRebuyText(clock, at(41))).toBe('Ребаи закрыты: уровень 2 кончился. Всё равно?')
      expect(lateRebuyText(clock, at(55))).toBe('Ребаи закрыты с уровня 3. Всё равно?')
      expect(facts(clock, at(41))).toHaveLength(3)
      expect(lateRebuyText(jumpStep(clock, -1, at(41)), at(42))).toBeNull()
    })

    it('ребай до последнего уровня или дальше — не закрывается', () => {
      for (const rebuyLevels of [3, 9]) {
        const clock = withPlayers({ rebuyLevels })
        expect(facts(clock, at(300))[3]).toBe('Ребаи — до конца игры')
        expect(lateRebuyText(clock, at(300))).toBeNull()
      }
    })
  })

  it('номер уровня — без перерывов', () => {
    expect(STEPS.map((_, i) => levelNumber(STEPS, i))).toEqual([1, 2, 2, 3])
  })
})
