import { useEffect, useRef, useState, type ReactNode } from 'react'
import { STACK_MAX } from '../calc/clockBlinds'
import { clockLine, lateRebuyText } from '../calc/clockForm'
import {
  addonCount,
  bust,
  buyInCount,
  cancelEvent,
  clockResults,
  clockSeats,
  extraPlayers,
  gameFromClock,
  joinLate,
  movePlace,
  payoutsError,
  payoutsNote,
  payoutsReset,
  payoutTexts,
  playing,
  pool,
  rebuy,
  REBUY_LEVELS_MAX,
  removeExtra,
  resetPayouts,
  rubText,
  setPayout,
  splitPayouts,
  takeAddon,
  unbust,
  type ClockEvent,
  type ClockGame,
  type ClockSeat,
} from '../calc/clockGame'
import {
  fixMoney,
  forMoney,
  gameFormCount,
  gameOf,
  moneyForm,
  newGameForm,
  withClockAddon,
  type ClockGameForm,
  type ClockMoneyForm,
} from '../calc/clockGameForm'
import type { EveningClock } from '../calc/eveningClock'
import { formatNumber, wholeField } from '../calc/format'
import { allPicked, toggleAll } from '../calc/pick'
import { dayOf, formatDate, formatTime } from '../dates'
import { playerByName, type Regular } from '../model'
import { getSettings, saveGame } from '../store/db'
import { ulid } from '../ulid'
import { GuestField, GuestList } from './GuestField'
import { openGameYear } from './openYears'
import { loadClock, saveClock, updateClock } from './pokerStorage'
import { GearPop } from './TableGear'
import { PrizeFields } from './Tournament'

// «Часы турнира»: игроки и деньги (#426, Р-159) — блок настройки, «Игроки» поверх часов и места с призами в конце.
// Счёт — calc/clockGame.ts, форма — calc/clockGameForm.ts

// Призы руками сброшены — id этой игры (#439). На всю страницу: сбросить могли в «Игроках» на часах, а призы — на другом
// экране. Меняется только вместе с часами, их перерисовка покажет и его
let resetIn: string | null = null

// Перемена — поверх часов из памяти устройства: они бывают открыты и в соседней вкладке
function changeGame(make: (game: ClockGame, at: number) => ClockGame) {
  updateClock((clock) => {
    if (!clock.game) return clock
    const game = make(clock.game, Math.max(Date.now(), clock.startedAt))
    if (game === clock.game) return clock
    resetIn = payoutsReset(clock.game, game, resetIn)
    return { ...clock, game }
  })
}

// Призы руками: что их сбросит — до, «Призы снова по процентам» — после. Место — под первый текст: после сброса он
// короче, а строки «Игроков» под ним не должны уехать из-под пальца
function PayoutsNote({ game }: { game: ClockGame }) {
  const note = payoutsNote(game, resetIn)
  const [first] = useState(note)
  return (
    note && (
      <p role="status" className="clock-payouts-note">
        <span>{note}</span>
        {first !== null && first !== note && (
          <span className="clock-note-room" aria-hidden="true">
            {first}
          </span>
        )}
      </p>
    )
  )
}

// ─── Настройка: до «Начать» и у идущих часов ─────────────────────────────────

// stack — стартовый стек, как набран: им «Аддон» заполняет пустое поле фишек
export function ClockGameFields(props: { form: ClockGameForm; regulars: Regular[]; stack: string; onChange: (form: ClockGameForm) => void }) {
  const { form, regulars, stack, onChange } = props
  const set = (part: Partial<ClockGameForm>) => onChange({ ...form, ...part })
  // Отмеченного могли убрать из постоянных, пока черновик лежал, — он всё ещё в списке
  const people = [...regulars, ...form.picked.filter((p) => !regulars.some((r) => r.id === p.id))]
  const ids = people.map((r) => r.id)
  const picked = new Set(form.picked.map((p) => p.id))
  const pick = (next: Set<string>) => set({ picked: people.filter((r) => next.has(r.id)).map(({ id, name }) => ({ id, name })) })
  const count = gameFormCount(form)

  function toggle(id: string) {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    pick(next)
  }

  return (
    <>
      <fieldset className="players-pick">
        <legend className="muted">Играют: {count}</legend>
        {people.length > 0 && (
          <button type="button" className="big wide" onClick={() => pick(toggleAll(ids, picked))}>
            {allPicked(ids, picked) ? 'Снять все' : 'Выбрать всех'}
          </button>
        )}
        <div className="clock-people">
          {people.map((r) => (
            <label key={r.id} className="check">
              <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
              {r.name}
            </label>
          ))}
        </div>
      </fieldset>
      <GuestList guests={form.guests} onRemove={(i) => set({ guests: form.guests.filter((_, k) => k !== i) })} />
      <GuestField taken={[...form.picked.map((p) => p.name), ...form.guests]} onAdd={(g) => set({ guests: [...form.guests, g] })} />
      <ClockMoneyFields form={form} players={count} stack={stack} onChange={set} />
    </>
  )
}

// Условия: бай-ин, ребай, аддон и призы — до «Начать» и в «Исправить условия»
function ClockMoneyFields(props: { form: ClockMoneyForm; players: number; stack: string; onChange: (part: Partial<ClockMoneyForm>) => void }) {
  const { form, players, stack, onChange } = props
  const field = (key: 'buyIn' | 'rebuyLevels' | 'addonPrice' | 'addonChips', label: string) => (
    <label className="field">
      {label}
      <input inputMode="numeric" value={form[key]} onChange={(e) => onChange({ [key]: e.target.value })} />
    </label>
  )
  return (
    <div className="clock-group">
      {field('buyIn', 'Бай-ин, ₽ — 0, если без денег')}
      <label className="check">
        <input type="checkbox" checked={form.rebuy} onChange={(e) => onChange({ rebuy: e.target.checked })} />
        Ребай — вылетевший покупает стартовый стек за бай-ин
      </label>
      {form.rebuy && field('rebuyLevels', `До конца уровня (1–${REBUY_LEVELS_MAX})`)}
      <label className="check">
        <input type="checkbox" checked={form.addon} onChange={(e) => onChange(withClockAddon(form, e.target.checked, stack))} />
        Аддон — разовая докупка тому, кто играет
      </label>
      {form.addon && (
        <div className="draft-grid clock-fields">
          {field('addonPrice', 'Аддон, ₽')}
          {field('addonChips', 'Фишек за аддон')}
        </div>
      )}
      {forMoney(form) && (
        <PrizeFields own={form.prizesOwn} prizes={form.prizes} players={players} onChange={(prizesOwn, prizes) => onChange({ prizesOwn, prizes })} />
      )}
    </div>
  )
}

const StackField = ({ value, onChange }: { value: string; onChange: (text: string) => void }) => (
  <label className="field">
    Стартовый стек, фишек
    <input inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
)

// Забыли до старта: тот же блок у идущих часов. Набранное живёт, пока экран открыт
export function ClockGameSetup({ clock, onClose }: { clock: EveningClock; onClose: () => void }) {
  const [regulars, setRegulars] = useState<Regular[]>([])
  const [form, setForm] = useState<ClockGameForm | null>(null)
  const [stack, setStack] = useState('')

  useEffect(() => {
    void getSettings().then((s) => {
      setRegulars(s.players)
      setForm(newGameForm(s.players))
      setStack(String(clock.stack ?? Math.min(STACK_MAX, s.defaultBuyin)))
    })
  }, [])

  if (!form) return null
  const made = gameOf(form, wholeField(stack), regulars, () => ulid())

  function save() {
    if (!made.ok) return
    updateClock((c) => (c.game ? c : { ...c, stack: made.game.stack, game: made.game }))
    onClose()
  }

  return (
    <>
      <p className="muted">Часы идут дальше. Кто уже вылетел или докупился — отметите потом в «Игроках».</p>
      <section className="card">
        <StackField value={stack} onChange={setStack} />
        <ClockGameFields form={form} regulars={regulars} stack={stack} onChange={setForm} />
      </section>
      {!made.ok && <p className="warn">{made.error}</p>}
      <button type="button" className="big primary wide" disabled={!made.ok} onClick={save}>
        Добавить к часам
      </button>
    </>
  )
}

// «Исправить условия» (#439, Р-160): ошиблись до «Начать». Часы и события не меняются, деньги пересчитаны
export function ClockMoneySetup({ game, onClose }: { game: ClockGame; onClose: () => void }) {
  const [form, setForm] = useState(() => moneyForm(game))
  const [stack, setStack] = useState(String(game.stack))
  const fixed = fixMoney(game, form, wholeField(stack))

  function save() {
    if (!fixed.ok) return
    changeGame((g) => {
      const r = fixMoney(g, form, wholeField(stack))
      return r.ok ? r.game : g
    })
    onClose()
  }

  return (
    <>
      <p className="muted">Часы идут дальше. Вылеты, ребаи и аддоны останутся, а фонд, средний стек и призы пересчитаются.</p>
      <PayoutsNote game={game} />
      <section className="card">
        <StackField value={stack} onChange={setStack} />
        <ClockMoneyFields form={form} players={game.players.length} stack={stack} onChange={(part) => setForm({ ...form, ...part })} />
      </section>
      {!fixed.ok && (
        <p role="status" className="warn">
          {fixed.error}
        </p>
      )}
      <button type="button" className="big primary wide" disabled={!fixed.ok} onClick={save}>
        Сохранить условия
      </button>
    </>
  )
}

// ─── «Игроки» поверх часов ───────────────────────────────────────────────────

const DOUBLE_TAP_MS = 500

// Порядок строк не меняется: строка не уезжает из-под пальца, место — подписью. После «Вылетел» на том же месте другая
// кнопка — второе касание подряд по той же строке не в счёт
export function ClockPlayersPop({ clock, game, onClose }: { clock: EveningClock; game: ClockGame; onClose: () => void }) {
  const tapped = useRef({ id: '', at: 0 })
  const last = playing(game).length === 1

  function tap(id: string, act: () => void) {
    if (tapped.current.id === id && Date.now() - tapped.current.at < DOUBLE_TAP_MS) return
    act()
    tapped.current = { id, at: Date.now() }
  }

  function buyBack(id: string) {
    const question = lateRebuyText(clock, Date.now())
    if (question === null || confirm(question)) changeGame((g, at) => rebuy(g, id, at, ulid()))
  }

  return (
    <GearPop title="Игроки" onClose={onClose} head={<p className="clock-pop-line">{clockLine(clock, Date.now())}</p>}>
      <PayoutsNote game={game} />
      <p className="muted">Двое вылетели в одной раздаче — первым отметьте того, у кого было меньше фишек.</p>
      <ul className="list items clock-players">
        {clockSeats(game).map((seat) => {
          const { id } = seat.player
          const act = (label: string, run: () => void, disabled = false) => (
            <button type="button" className="big" disabled={disabled} aria-label={`${label}: ${seat.player.name}`} onClick={() => tap(id, run)}>
              {label}
            </button>
          )
          return (
            <li key={id}>
              <div className="clock-player">
                <span className="clock-who">
                  <strong>{seat.player.name}</strong>
                  <span className="muted">{seatText(seat)}</span>
                </span>
                <span className="clock-acts">
                  {seat.place === null ? (
                    <>
                      {game.addon && !seat.addon && act('Аддон', () => changeGame((g, at) => takeAddon(g, id, at, ulid())))}
                      {act('Вылетел', () => changeGame((g, at) => bust(g, id, at, ulid())), last)}
                    </>
                  ) : (
                    <>
                      {game.rebuyLevels > 0 && act('Ребай', () => buyBack(id))}
                      {act('Вернуть', () => changeGame((g) => unbust(g, id)))}
                    </>
                  )}
                </span>
              </div>
              <Marks seat={seat} />
            </li>
          )
        })}
      </ul>
      {clock.endedAt === null && <LateJoin game={game} />}
      <RemoveExtra game={game} />
    </GearPop>
  )
}

function seatText({ place, paid }: ClockSeat): string {
  return [place === null ? 'играет' : `${place} место`, ...(paid > 0 ? [`внёс ${rubText(paid)}`] : [])].join(' · ')
}

// Ребаи, аддон и опоздание — кнопками: касание снимает, с вопросом
function Marks({ seat }: { seat: ClockSeat }) {
  const { player, joined, rebuys, addon } = seat
  const marks: [ClockEvent, string][] = [
    ...(joined ? [[joined, 'Опоздал'] as [ClockEvent, string]] : []),
    ...rebuys.map((e): [ClockEvent, string] => [e, 'Ребай']),
    ...(addon ? [[addon, 'Аддон'] as [ClockEvent, string]] : []),
  ]
  if (marks.length === 0) return null

  function cancel(event: ClockEvent, label: string, time: string) {
    const question =
      event.kind === 'join'
        ? `Убрать «${player.name}» из игры? Бай-ин и всё, что за игроком записано, уйдёт из фонда.`
        : `Снять: ${label.toLowerCase()} ${time}, ${player.name}? Деньги уйдут из фонда.`
    if (confirm(question)) changeGame((g) => cancelEvent(g, event.id))
  }

  return (
    <div className="clock-marks">
      {marks.map(([event, label]) => {
        const time = formatTime(new Date(event.at).toISOString())
        return (
          <button key={event.id} type="button" aria-label={`Снять: ${label} ${time}, ${player.name}`} onClick={() => cancel(event, label, time)}>
            {label} {time} ✕
          </button>
        )
      })}
    </div>
  )
}

function LateJoin({ game }: { game: ClockGame }) {
  const [open, setOpen] = useState(false)
  const [regulars, setRegulars] = useState<Regular[]>([])
  useEffect(() => {
    void getSettings().then((s) => setRegulars(s.players))
  }, [])

  function join(name: string) {
    changeGame((g, at) => joinLate(g, playerByName(name, regulars, ulid()), at, ulid()))
    setOpen(false)
  }

  if (!open) {
    return (
      <button type="button" className="big wide" onClick={() => setOpen(true)}>
        Добавить опоздавшего
      </button>
    )
  }
  const free = regulars.filter((r) => !game.players.some((p) => p.regularId === r.id || p.name === r.name))
  return (
    <div className="clock-late">
      <h3>Опоздавший</h3>
      <p className="muted">
        Садится со стартовым стеком {formatNumber(game.stack)}
        {game.buyIn > 0 && ` за бай-ин ${rubText(game.buyIn)}`}.
      </p>
      <div className="amounts">
        {free.map((r) => (
          <button key={r.id} type="button" className="big" onClick={() => join(r.name)}>
            {r.name}
          </button>
        ))}
      </div>
      <GuestField taken={game.players.map((p) => p.name)} onAdd={join} />
      <button type="button" className="big wide" onClick={() => setOpen(false)}>
        Отмена
      </button>
    </div>
  )
}

// Отметили до старта, а человек не пришёл (#439). Убирать некого — кнопки нет
function RemoveExtra({ game }: { game: ClockGame }) {
  const [open, setOpen] = useState(false)
  const extra = extraPlayers(game)
  if (extra.length === 0) return null

  function remove(id: string, name: string) {
    // Своих призовых мест станет больше, чем игроков
    const places = game.prizes !== null && game.prizes.length >= game.players.length ? ' Процент лишнего призового места уйдёт первому.' : ''
    const money = game.buyIn > 0 ? ' Бай-ин уйдёт из фонда.' : ''
    if (!confirm(`Убрать «${name}» из игры?${money}${places}`)) return
    changeGame((g) => removeExtra(g, id))
    setOpen(false)
  }

  if (!open) {
    return (
      <button type="button" className="big wide" onClick={() => setOpen(true)}>
        Убрать лишнего
      </button>
    )
  }
  return (
    <div className="clock-late">
      <h3>Кто не играет?</h3>
      <p className="muted">Здесь те, за кем ещё ничего не записано: ни вылета, ни ребая, ни аддона.</p>
      <div className="amounts">
        {extra.map((p) => (
          <button key={p.id} type="button" className="big" aria-label={`Убрать из игры: ${p.name}`} onClick={() => remove(p.id, p.name)}>
            {p.name} ✕
          </button>
        ))}
      </div>
      <button type="button" className="big wide" onClick={() => setOpen(false)}>
        Отмена
      </button>
    </div>
  )
}

// ─── Места и призы ───────────────────────────────────────────────────────────

const NOT_SAVED = 'Не удалось записать вечер на этом телефоне — часы на месте, попробуйте ещё раз'

// Перед записью вечера: места, кто сколько внёс, приз и итог. Денег не было — только места. children — кнопки экрана под
// таблицей; onRecorded — вечер записан, часы сейчас сотрутся
export function ClockResults(props: { clock: EveningClock; game: ClockGame; onRecorded: (gameId: string) => void; children?: ReactNode }) {
  const { clock, game, onRecorded, children } = props
  const [players, setPlayers] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false) // двойное касание: второе приходит раньше перерисовки
  const fund = pool(game)
  const money = fund > 0
  const texts = payoutTexts(game)
  const results = clockResults(game)
  const several = playing(game).length > 1
  const error = payoutsError(game)

  // Id игры лежит в часах: оборвалось между записью и стиранием — повтор перепишет ту же игру
  async function record() {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setFailed(false)
    try {
      const fresh = loadClock()
      const date = dayOf(fresh?.startedAt ?? 0)
      const saved = fresh && gameFromClock(fresh, { name: `Турнир ${formatDate(date)}`, date, now: new Date().toISOString() }, () => ulid())
      if (saved) {
        await saveGame(saved)
        openGameYear(date)
        onRecorded(saved.id)
        if (loadClock()?.game?.id === saved.id) saveClock(null)
      }
    } catch {
      setFailed(true)
    }
    busy.current = false
    setSaving(false)
  }

  return (
    <>
      <section className="card">
        <h2>{money ? 'Места и призы' : 'Места'}</h2>
        {money && <p>{fundText(game)}</p>}
        {several && <p className="muted">Кто ещё играл — на верхних местах: расставьте их стрелками.</p>}
        <ol className="list clock-results">
          {results.map((r, i) => (
            <li key={r.player.id} className={money ? undefined : 'clock-bare'}>
              <span className="num">{r.place}</span>
              <span className="clock-who">
                <strong>{r.player.name}</strong>
                {money && <span className="muted">внёс {rubText(r.paid)}</span>}
              </span>
              {several && !r.out && (
                <span className="clock-move">
                  <button
                    type="button"
                    className="icon"
                    aria-label={`${r.player.name} — выше`}
                    disabled={i === 0}
                    onClick={() => changeGame((g) => movePlace(g, r.player.id, -1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon"
                    aria-label={`${r.player.name} — ниже`}
                    disabled={i + 1 === results.length || results[i + 1].out}
                    onClick={() => changeGame((g) => movePlace(g, r.player.id, 1))}
                  >
                    ↓
                  </button>
                </span>
              )}
              {money && (
                <>
                  <label className="clock-prize muted">
                    Приз, ₽
                    <input inputMode="numeric" value={texts[i]} onChange={(e) => changeGame((g) => setPayout(g, i, e.target.value))} />
                  </label>
                  <span className="clock-net">
                    <span className="muted">итог</span>
                    <strong className={r.net > 0 ? 'num plus' : r.net < 0 ? 'num minus' : 'num'}>{Number.isNaN(r.net) ? '—' : rubText(r.net, true)}</strong>
                  </span>
                </>
              )}
            </li>
          ))}
        </ol>
        {money && (
          <>
            <p role="status" className={error ? 'warn' : 'ok'}>
              {error ?? `Призы сходятся с фондом: ${rubText(fund)}`}
            </p>
            <PayoutsNote game={game} />
            <div className="amounts">
              {several && (
                <button type="button" className="big" onClick={() => changeGame(splitPayouts)}>
                  Поделить поровну
                </button>
              )}
              {game.payouts && (
                <button type="button" className="big" onClick={() => changeGame(resetPayouts)}>
                  Призы по процентам
                </button>
              )}
            </div>
          </>
        )}
        <button type="button" className="big wide" aria-haspopup="dialog" onClick={() => setPlayers(true)}>
          Поправить вылеты и ребаи
        </button>
      </section>
      {failed && <p className="warn">{NOT_SAVED}</p>}
      {money && (
        <button type="button" className="big primary wide" disabled={error !== null || saving} onClick={() => void record()}>
          Записать вечер
        </button>
      )}
      {children}
      {players && <ClockPlayersPop clock={clock} game={game} onClose={() => setPlayers(false)} />}
    </>
  )
}

// «Фонд 750 ₽: бай-инов 7 по 100 ₽, аддонов 1 по 50 ₽»
function fundText(game: ClockGame): string {
  const addons = addonCount(game)
  const parts = [
    ...(game.buyIn > 0 ? [`бай-инов ${buyInCount(game)} по ${rubText(game.buyIn)}`] : []),
    ...(addons > 0 && game.addon ? [`аддонов ${addons} по ${rubText(game.addon.price)}`] : []),
  ]
  return `Фонд ${rubText(pool(game))}: ${parts.join(', ')}`
}
