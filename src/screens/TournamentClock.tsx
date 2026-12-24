import { useEffect, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { DEFAULT_CLOCK_BREAKS, LEVEL_MAX, LEVEL_STEP } from '../calc/clockBlinds'
import {
  asksRecount,
  changeClock,
  changeDraft,
  clockFace,
  clockLine,
  draftError,
  endedText,
  formPlan,
  gameFacts,
  keepEdits,
  levelNumber,
  MINUTE_BUTTONS,
  newDraft,
  plannedMs,
  recount,
  stepText,
  withForm,
  withGame,
  type ClockDraft,
  type ClockForm,
  type StepChange,
} from '../calc/clockForm'
import { pool, winner } from '../calc/clockGame'
import { gameOf, newGameForm } from '../calc/clockGameForm'
import {
  changeMinutes,
  clockView,
  dueSignal,
  endClock,
  jumpStep,
  pauseClock,
  resumeClock,
  signalGiven,
  startClock,
  type ClockStep,
  type EveningClock,
} from '../calc/eveningClock'
import { wholeField } from '../calc/format'
import { dayTimeText } from '../calc/pokerView'
import type { Regular } from '../model'
import { getSettings } from '../store/db'
import { ulid } from '../ulid'
import { ClockGameFields, ClockGameSetup, ClockMoneySetup, ClockPlayersPop, ClockResults } from './ClockPlayers'
import {
  loadClock,
  loadClockDraft,
  loadClockSound,
  saveClock,
  saveClockDraft,
  saveClockSound,
  storageWorks,
  subscribeClock,
  subscribeClockDraft,
  updateClock,
} from './pokerStorage'
import { GearPop } from './TableGear'
import { openSound, signalClock, soundClosed, subscribeSound } from './turnSignal'
import { useWakeLock } from './wakeLock'

// Адрес часов: под код комнаты (6 знаков) не подходит
export const CLOCK_HASH = '#/poker/clock'

const NO_CLOCK_STORAGE = 'Память браузера недоступна (например, приватный режим) — часы идут, но после закрытия приложения пропадут'

const LONG_BLINDS = 9 // знаков: «500/1 000» — ещё в строку

export const useClock =() => useSyncExternalStore(subscribeClock, loadClock)

// Перерисовка раз в секунду, сразу после смены цифры, и при возврате на страницу; само время экран берёт из Date.now()
export function useClockTick(clock: EveningClock | null) {
  const [, setTick] = useState(0)
  const runs = clock !== null && clock.pausedAt === null && clock.endedAt === null
  const phase = clock === null ? 0 : clock.startedAt + clock.pausedMs - clock.shiftMs
  useEffect(() => {
    const redraw = () => setTick((n) => n + 1)
    let timer = 0
    const plan = () => {
      const passed = (((Date.now() - phase) % 1000) + 1000) % 1000
      timer = window.setTimeout(() => {
        redraw()
        plan()
      }, 1010 - passed)
    }
    if (runs) plan()
    document.addEventListener('visibilitychange', redraw)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', redraw)
    }
  }, [runs, phase])
}

// «Удалить часы» — с вопросом; true — удалены
export function removeClock(): boolean {
  const game = loadClock()?.game
  const lost = !game ? 'Время и расписание сотрутся.' : 'Время, расписание, места и деньги сотрутся.'
  const unsaved = game && pool(game) > 0 ? ' Вечер в «Игры» не запишется.' : ''
  if (!confirm(`Удалить часы? ${lost}${unsaved}`)) return false
  saveClock(null)
  return true
}

// «Часы турнира» (#425, Р-154): живые карты и фишки, телефон посреди стола ведёт время и блайнды, а с «Игроками и
// деньгами» (#426, Р-159) — ещё вылеты, фонд и призы. Без сервера и сети; часы на устройстве одни. Нет часов —
// настройка, идут — экран часов, окончены — итог; записали вечер — часы стёрты, на экране ссылка на игру
export function TournamentClockScreen() {
  const clock = useClock()
  const [recorded, setRecorded] = useState<string | null>(null)
  if (recorded !== null) return <Recorded gameId={recorded} />
  if (clock === null) return <ClockSetup />
  const Screen = clock.endedAt === null ? RunningClock : EndedClock
  return <Screen clock={clock} onRecorded={setRecorded} />
}

function ClockBar({ title }: { title?: string }) {
  return (
    <header className="bar">
      <a className="bar-link" href="#/poker">
        ← Играть
      </a>
      {title && <h1 className="bar-title">{title}</h1>}
      <a className="bar-link" href="#/help/clock" aria-label="Справка">
        ?
      </a>
    </header>
  )
}

// ─── Настройка ───────────────────────────────────────────────────────────────

function ClockSetup() {
  const stored = useSyncExternalStore(subscribeClockDraft, loadClockDraft)
  const [fresh, setFresh] = useState<ClockDraft | null>(null) // ничего не тронуто — в память устройства не пишем
  const [regulars, setRegulars] = useState<Regular[] | null>(null)
  const [, setTick] = useState(0)

  useEffect(() => {
    void getSettings().then((s) => {
      setFresh(newDraft(s.players.length, s.defaultBuyin))
      setRegulars(s.players)
    })
    const id = setInterval(() => setTick((n) => n + 1), 30_000) // «Конец примерно в …» — от нынешней минуты
    return () => clearInterval(id)
  }, [])

  const draft = stored ?? fresh
  if (!draft || !regulars) return null

  const { form, game } = draft
  const plan = formPlan(form)
  const asks = asksRecount(draft)
  const error = draftError(draft)
  // Перемена — поверх того, что в памяти: настройка может быть открыта и в соседней вкладке
  const change = (make: (d: ClockDraft) => ClockDraft) => saveClockDraft(make(loadClockDraft() ?? draft))
  const setForm = (part: Partial<ClockForm>) => change((d) => withForm(d, { ...d.form, ...part }))

  function changeStep(c: StepChange): string | null {
    const r = changeDraft(loadClockDraft() ?? draft!, c)
    if (!r.ok) return r.error
    saveClockDraft(r.draft)
    return null
  }

  function begin() {
    if (error !== null) return
    openSound() // касание «Начать» открывает звук
    const r = startClock(draft!.steps, Date.now())
    if (!r.ok) return
    const stack = wholeField(form.stack)
    const made = game?.on ? gameOf(game, stack, regulars!, () => ulid()) : null
    if (made && !made.ok) return
    if (loadClock() === null) saveClock({ ...r.clock, stack, ...(made ? { game: made.game } : {}) })
    saveClockDraft(null)
  }

  const field = (key: Exclude<keyof ClockForm, 'levelOwn' | 'breaks'>, label: string, decimal = false, disabled = false) => (
    <label className="field">
      {label}
      <input
        inputMode={decimal ? 'decimal' : 'numeric'}
        value={form[key]}
        disabled={disabled}
        onChange={(e) => setForm({ [key]: e.target.value })}
      />
    </label>
  )

  return (
    <main className="screen poker clock-setup">
      <ClockBar />
      <h1>Часы турнира</h1>
      <p className="muted lead">Живые карты и фишки, телефон посреди стола показывает уровень, блайнды и время. Без сети.</p>
      {!storageWorks() && <p className="card warn">{NO_CLOCK_STORAGE}</p>}

      <section className="card">
        <div className="draft-grid clock-fields">
          {field('hours', 'Сколько часов играем', true)}
          {field('players', game?.on ? 'Игроков — по списку ниже' : 'Игроков', false, game?.on)}
          {field('stack', 'Стартовый стек, фишек')}
          {field('smallChip', 'Самая мелкая фишка')}
        </div>

        <fieldset className="players-pick clock-group">
          <legend className="muted">Длина уровня</legend>
          <div className="row">
            <button
              type="button"
              className={form.levelOwn ? 'big grow' : 'big primary grow'}
              aria-pressed={!form.levelOwn}
              onClick={() => setForm({ levelOwn: false })}
            >
              Сама
            </button>
            <button
              type="button"
              className={form.levelOwn ? 'big primary grow' : 'big grow'}
              aria-pressed={form.levelOwn}
              onClick={() => setForm({ levelOwn: true })}
            >
              Своя
            </button>
          </div>
          {form.levelOwn
            ? field('levelMinutes', `Минут (${LEVEL_STEP}–${LEVEL_MAX}, шаг ${LEVEL_STEP})`)
            : plan.ok && <p className="muted">Подобрана под часы игры: {plan.plan.levelMinutes} мин</p>}
        </fieldset>

        <label className="check">
          <input type="checkbox" checked={form.breaks} onChange={(e) => setForm({ breaks: e.target.checked })} />
          Перерывы
        </label>
        {form.breaks && (
          <div className="draft-grid clock-fields">
            {field('breakEvery', 'Каждые, уровней')}
            {field('breakMinutes', 'Перерыв, мин')}
          </div>
        )}

        {!plan.ok && <p className="warn">{plan.error}</p>}
        {plan.ok && plan.plan.warning && <p className="warn">{plan.plan.warning}</p>}
        {asks && (
          <div role="status">
            <p className="warn">Пересчитать? Правки пропадут</p>
            <div className="amounts">
              <button type="button" className="big primary" disabled={!plan.ok} onClick={() => change(recount)}>
                Пересчитать
              </button>
              <button type="button" className="big"onClick={() => change(keepEdits)}>
                Оставить правки
              </button>
            </div>
          </div>
        )}
      </section>

      {/* #426: не обязательно — без него часы ведут только время */}
      <section className="card">
        <label className="check clock-game-on">
          <input
            type="checkbox"
            checked={game?.on ?? false}
            onChange={(e) => change((d) => withGame(d, { ...(d.game ?? newGameForm(regulars)), on: e.target.checked }))}
          />
          Игроки и деньги
        </label>
        {game?.on ? (
          <ClockGameFields form={game} regulars={regulars} stack={form.stack} onChange={(next) => change((d) => withGame(d, next))} />
        ) : (
          <p className="muted">Не обязательно: вылеты, ребаи и призы — на часах, а вечер потом ляжет в «Игры» сам.</p>
        )}
      </section>

      <section className="card">
        <h2>Расписание</h2>
        <p>
          <strong>Конец примерно в {dayTimeText(Date.now() + plannedMs(draft))}</strong>
        </p>
        <p className="muted">Коснитесь строки — поправить, убрать или добавить ниже.</p>
        <Schedule steps={draft.steps} spareFrom={draft.planned} onChange={changeStep} />
      </section>

      {error !== null && <p className="warn">{error}</p>}
      <button type="button" className="big primary wide" disabled={error !== null} onClick={begin}>
        Начать
      </button>
    </main>
  )
}

// ─── Расписание: и до «Начать», и у идущих часов ─────────────────────────────

type OpenStep = { mode: 'edit' | 'level' | 'break'; index: number; was: string }

// current — идущий шаг (−1 — часы не начаты): до него заперто, сам он правится, но не убирается.
// spareFrom — с какого шага запас. onChange — отказ словами или null
function Schedule(props: { steps: ClockStep[]; current?: number; spareFrom?: number; onChange: (change: StepChange) => string | null }) {
  const { steps, current = -1, spareFrom = steps.length, onChange } = props
  const [open, setOpen] = useState<OpenStep | null>(null)
  // Строку под касанием сменили в соседней вкладке или она прошла — правка закрывается
  const active = open && open.index >= current && JSON.stringify(steps[open.index]) === open.was ? open : null
  const last = steps.length - 1

  function apply(change: StepChange): string | null {
    const error = onChange(change)
    if (error === null) setOpen(null)
    return error
  }

  return (
    <ol className="list schedule">
      {steps.map((s, i) => {
        const text = (
          <>
            <span className="step-number">{s.kind === 'level' ? levelNumber(steps, i) : ''}</span>
            <span className="step-what">
              {stepText(s)}
              {i === current && <strong className="step-now"> сейчас</strong>}
            </span>
            <span className="num">{s.minutes} мин</span>
          </>
        )
        const show = (mode: OpenStep['mode']) => setOpen({ mode, index: i, was: JSON.stringify(s) })
        const here = active?.index === i ? active : null
        return (
          <li key={i} className={s.kind === 'break' ? 'step-break' : undefined}>
            {i === spareFrom && <p className="muted step-spare">Запас — если затянулось</p>}
            {i < current ? (
              <div className="step-row step-past">{text}</div>
            ) : (
              <button type="button" className="step-row" aria-expanded={here !== null} onClick={() => (here ? setOpen(null) : show('edit'))}>
                {text}
              </button>
            )}
            {here && (
              <div className="step-open">
                <StepForm
                  key={here.mode}
                  step={here.mode === 'edit' ? s : newStep(here.mode, steps, i)}
                  adding={here.mode !== 'edit'}
                  onSave={(step) => apply(here.mode === 'edit' ? { type: 'edit', index: i, step } : { type: 'add', index: i + 1, step })}
                  onRemove={here.mode === 'edit' && i > current ? () => apply({ type: 'remove', index: i }) : null}
                  onCancel={() => setOpen(null)}
                />
                {here.mode === 'edit' && (
                  <div className="amounts">
                    <button type="button" className="big" onClick={() => show('level')}>
                      + Уровень ниже
                    </button>
                    {i < last && (
                      <button type="button" className="big" onClick={() => show('break')}>
                        + Перерыв ниже
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

// Начальные значения добавляемого: уровень — как ближайший выше, перерыв — обычный
function newStep(kind: 'level' | 'break', steps: ClockStep[], after: number): ClockStep {
  if (kind === 'break') return { kind: 'break', minutes: DEFAULT_CLOCK_BREAKS.minutes }
  return steps.slice(0, after + 1).filter((s) => s.kind === 'level')[levelNumber(steps, after) - 1]
}

function StepForm(props: {
  step: ClockStep
  adding: boolean
  onSave: (step: ClockStep) => string | null
  onRemove: (() => string | null) | null
  onCancel: () => void
}) {
  const { step, adding, onSave, onRemove, onCancel } = props
  const level = step.kind === 'level' ? step : null
  const [sb, setSb] = useState(String(level?.sb ?? ''))
  const [bb, setBb] = useState(String(level?.bb ?? ''))
  const [ante, setAnte] = useState(String(level?.ante ?? 0))
  const [minutes, setMinutes] = useState(String(step.minutes))
  const [error, setError] = useState<string | null>(null)

  // Большой был вдвое больше малого — таким и остаётся
  function changeSb(text: string) {
    const next = wholeField(text)
    if (wholeField(bb) === wholeField(sb) * 2 && next > 0) setBb(String(next * 2))
    setSb(text)
  }

  function save(e: FormEvent) {
    e.preventDefault()
    const m = wholeField(minutes)
    setError(
      onSave(
        level
          ? { kind: 'level', minutes: m, sb: wholeField(sb), bb: wholeField(bb), ante: ante.trim() === '' ? 0 : wholeField(ante) }
          : { kind: 'break', minutes: m },
      ),
    )
  }

  const input = (label: string, value: string, set: (text: string) => void) => (
    <label className="field">
      {label}
      <input inputMode="numeric" value={value} onChange={(e) => set(e.target.value)} />
    </label>
  )

  return (
    <form onSubmit={save}>
      {adding && <p className="muted">{level ? 'Новый уровень' : 'Новый перерыв'}</p>}
      <div className="draft-grid clock-fields">
        {level && input('Малый блайнд', sb, changeSb)}
        {level && input('Большой блайнд', bb, setBb)}
        {level && input('Анте', ante, setAnte)}
        {input('Минут', minutes, setMinutes)}
      </div>
      {error && <p className="warn">{error}</p>}
      <div className="amounts">
        <button className="big primary">{adding ? 'Добавить' : 'Сохранить'}</button>
        {onRemove && (
          <button type="button" className="big danger-text" onClick={() => setError(onRemove())}>
            Убрать
          </button>
        )}
        {adding && (
          <button type="button" className="big" onClick={onCancel}>
            Отмена
          </button>
        )}
      </div>
    </form>
  )
}

// ─── Идущие часы ─────────────────────────────────────────────────────────────

const act = (change: (clock: EveningClock, now: number) => EveningClock) => updateClock((clock) => change(clock, Date.now()))

type ClockProps = { clock: EveningClock; onRecorded: (gameId: string) => void }

function RunningClock({ clock, onRecorded }: ClockProps) {
  const [sound, setSound] = useState(loadClockSound)
  const [gear, setGear] = useState(false)
  const [players, setPlayers] = useState(false)
  const [page, setPage] = useState<'clock' | 'schedule' | 'players' | 'money' | 'results'>('clock')
  const [memory] = useState(storageWorks)
  const mayDim = useWakeLock()
  const silent = useSyncExternalStore(subscribeSound, soundClosed) && sound
  useClockTick(clock)
  const now = Date.now()
  const { game } = clock
  const won = game ? winner(game) : null
  const money = game !== undefined && pool(game) > 0

  // Вернули ошибочно отмеченного — победителя нет: снова часы, и следующий победитель сам таблицу не откроет
  useEffect(() => {
    if (page === 'results' && !won) setPage('clock')
  }, [page, won])

  // Звук открывает касание, а после блокировки телефона пробуем и сами
  useEffect(() => {
    const events = ['pointerup', 'click', 'keydown', 'visibilitychange']
    for (const e of events) document.addEventListener(e, openSound)
    return () => {
      for (const e of events) document.removeEventListener(e, openSound)
    }
  }, [])

  // Пора ли подать сигнал — после каждой перерисовки, по часам из памяти: соседняя вкладка могла уже подать
  useEffect(() => {
    const fresh = loadClock()
    const signal = fresh && dueSignal(fresh, Date.now())
    if (!signal) return
    updateClock((c) => signalGiven(c, signal))
    signalClock(signal.kind, sound)
  })

  function changeStep(change: StepChange): string | null {
    const fresh = loadClock()
    if (!fresh) return null
    const r = changeClock(fresh, change, Date.now())
    if (!r.ok) return r.error
    saveClock(r.clock)
    return null
  }

  function toggleSound() {
    saveClockSound(!sound)
    setSound(!sound)
  }

  function finish() {
    if (confirm(`Закончить игру? Часы остановятся насовсем${clock.game ? ', дальше — места и призы' : ''}.`)) act(endClock)
  }

  // Страница вместо часов; часы за ней идут и подают сигналы
  const instead = (title: string, body: ReactNode) => (
    <main className="screen poker clock-setup">
      <header className="bar">
        <button type="button" className="link clock-back" onClick={() => setPage('clock')}>
          ← Часы
        </button>
      </header>
      <h1>{title}</h1>
      <p>
        <strong>{clockLine(clock, now)}</strong>
      </p>
      {body}
    </main>
  )

  if (page === 'schedule') {
    return instead(
      'Расписание',
      <>
        <p className="muted">Прошедшее заперто. Коснитесь строки — поправить, убрать или добавить ниже.</p>
        <section className="card">
          <Schedule steps={clock.steps} current={clockView(clock, now).index} onChange={changeStep} />
        </section>
      </>,
    )
  }
  if (page === 'players' && !game) return instead('Игроки и деньги', <ClockGameSetup clock={clock} onClose={() => setPage('clock')} />)
  if (page === 'money' && game) return instead('Исправить условия', <ClockMoneySetup game={game} onClose={() => setPage('clock')} />)
  if (page === 'results' && game && won) {
    return instead(
      `Победитель — ${won.name}`,
      <ClockResults clock={clock} game={game} onRecorded={onRecorded}>
        {!money && <RemoveButton />}
      </ClockResults>,
    )
  }

  const face = clockFace(clock, now)
  const [smallBlind, bigBlind] = face.blinds.split('/')
  const paused = clock.pausedAt !== null
  // Перемена ничего не даст (край расписания, шаг уже почти прошёл) — кнопка недоступна
  const idle = (change: (clock: EveningClock, now: number) => EveningClock) => change(clock, now) === clock
  const minute = (delta: 1 | -1) => (c: EveningClock, at: number) => changeMinutes(c, delta, at)
  const jump = (delta: 1 | -1) => (c: EveningClock, at: number) => jumpStep(c, delta, at)
  const chars = (text: string) => ({ '--chars': text.length }) as CSSProperties

  return (
    <main className={`clock-screen clock-${face.tone}`}>
      <ClockBar title="Часы турнира" />
      <div className="clock-face">
        <div className="clock-lines">
          <p className="clock-head">
            <strong>{face.title}</strong>
            {face.notes.map((note) => (
              <span key={note} className={note === 'Пауза' ? 'clock-note clock-paused' : 'clock-note'}>
                {note}
              </span>
            ))}
          </p>
          <p className="clock-time" role="timer" style={chars(face.time)}>
            {face.time}
          </p>
          <div>
            <p className="clock-label">{face.blindsLabel}</p>
            {/* Длинные блайнды у стоящего телефона — в две строки: в одну цифры были бы мелкими */}
            <p className={face.blinds.length > LONG_BLINDS ? 'clock-blinds clock-long' : 'clock-blinds'}>
              <strong style={{ ...chars(face.blinds), '--half': bigBlind.length + 1 } as CSSProperties}>
                <span>{smallBlind}/</span>
                <span>{bigBlind}</span>
              </strong>
              {face.ante && (
                <span className="clock-ante" style={chars(face.ante)}>
                  {face.ante}
                </span>
              )}
            </p>
          </div>
          <p className={game ? 'clock-facts clock-many' : 'clock-facts'}>
            {[...gameFacts(clock, now), ...face.facts].map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </p>
        </div>
      </div>
      {silent && <p className="clock-caption clock-tap">Коснитесь экрана — включится звук</p>}
      {mayDim && (
        <p className="clock-caption">
          Экран может погаснуть: отключите автоблокировку в настройках телефона. Погасший телефон звука не даёт.
        </p>
      )}
      {!memory && <p className="clock-caption">{NO_CLOCK_STORAGE}</p>}
      <div className={won ? 'clock-dock clock-won' : 'clock-dock'}>
        {won && (
          <>
            <strong className="clock-winner">Победитель — {won.name}</strong>
            <button type="button" className="big primary" onClick={() => setPage('results')}>
              {money ? 'Записать вечер' : 'Таблица мест'}
            </button>
          </>
        )}
        <button type="button" className={won ? 'big grow' : 'big primary grow'} onClick={() => act(paused ? resumeClock : pauseClock)}>
          {paused ? 'Продолжить' : 'Пауза'}
        </button>
        {game && (
          <button type="button" className="big" aria-haspopup="dialog" onClick={() => setPlayers(true)}>
            Игроки
          </button>
        )}
        <button type="button" className="big clock-gear-open" aria-label="Настройки часов" aria-haspopup="dialog" onClick={() => setGear(true)}>
          ⚙
        </button>
      </div>

      {players && game && <ClockPlayersPop clock={clock} game={game} onClose={() => setPlayers(false)} />}
      {gear && (
        <GearPop title="Часы турнира" onClose={() => setGear(false)}>
          <p className="muted clock-gear-line">{clockLine(clock, now)}</p>
          <div className="clock-gear">
            <button type="button" className="big" disabled={idle(minute(-1))} onClick={() => act(minute(-1))}>
              {MINUTE_BUTTONS[0]}
            </button>
            <button type="button" className="big" disabled={idle(minute(1))} onClick={() => act(minute(1))}>
              {MINUTE_BUTTONS[1]}
            </button>
            <button type="button" className="big" disabled={idle(jump(-1))} onClick={() => act(jump(-1))}>
              Предыдущий
            </button>
            <button type="button" className="big" disabled={idle(jump(1))} onClick={() => act(jump(1))}>
              Следующий
            </button>
            <button
              type="button"
              className="big"
              onClick={() => {
                setGear(false)
                setPage('schedule')
              }}
            >
              Расписание
            </button>
            <button
              type="button"
              className="big"
              onClick={() => {
                setGear(false)
                setPage(game ? 'money' : 'players')
              }}
            >
              {game ? 'Исправить условия' : 'Игроки и деньги'}
            </button>
            <button type="button" className="big" aria-pressed={sound} onClick={toggleSound}>
              {sound ? 'Звук: вкл' : 'Звук: выкл'}
            </button>
          </div>
          <button type="button" className="big wide danger-text" onClick={finish}>
            Закончить
          </button>
        </GearPop>
      )}
    </main>
  )
}

function RemoveButton() {
  return (
    <button
      type="button"
      className="big wide danger-text"
      onClick={() => {
        if (removeClock()) location.hash = '#/poker'
      }}
    >
      Удалить часы
    </button>
  )
}

function Recorded({ gameId }: { gameId: string }) {
  return (
    <main className="screen poker">
      <ClockBar />
      <h1>Часы турнира</h1>
      <section className="card">
        <p className="ok">Вечер записан в «Игры», часы стёрты</p>
        <a className="big primary wide button-link" href={`#/game/${gameId}`}>
          Открыть игру
        </a>
        <a className="big wide button-link" href="#/poker">
          К покеру
        </a>
      </section>
    </main>
  )
}

function EndedClock({ clock, onRecorded }: ClockProps) {
  const { played, reached } = endedText(clock)
  const { game } = clock
  if (game) {
    return (
      <main className="screen poker clock-setup">
        <ClockBar />
        <h1>Игра окончена</h1>
        <p>
          <strong>{played}</strong>, с перерывами. {reached}
        </p>
        <ClockResults clock={clock} game={game} onRecorded={onRecorded}>
          <RemoveButton />
        </ClockResults>
      </main>
    )
  }
  return (
    <main className="screen poker">
      <ClockBar />
      <h1>Часы турнира</h1>
      <section className="card">
        <h2>Игра окончена</h2>
        <p>
          <strong>{played}</strong>, с перерывами
        </p>
        <p>
          <strong>{reached}</strong>
        </p>
        <RemoveButton />
        <a className="big wide button-link" href="#/poker">
          К покеру
        </a>
      </section>
    </main>
  )
}
