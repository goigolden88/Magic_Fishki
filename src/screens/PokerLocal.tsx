import { useEffect, useState, type FormEvent } from 'react'
import { formatChips, formatNumber, parseChips } from '../calc/format'
import {
  actFor,
  dealForAll,
  hostDo,
  localTableView,
  pendingRebuy,
  rebuyNow,
  removePlayer,
  seatPlayer,
  shuffleSeatsNow,
  toActId,
  tournamentAddonFor,
  tournamentRebuyFor,
  withTable,
  type LocalTable,
} from '../calc/localTable'
import { localEvening, savedHands, type SavedHand } from '../calc/evenings'
import { gameFromTable, gameFromTournament } from '../calc/pokerGame'
import { dockOf, waitLine } from '../calc/pokerLayout'
import { lookClass, lookOf } from '../calc/pokerLook'
import { BREAK_MORE_LABEL, pauseNote, tournamentView, type TableView } from '../calc/pokerView'
import { formatDate, today } from '../dates'
import { DEFAULT_QUICK_AMOUNTS, type Regular } from '../model'
import { breakTick, closeRebuyWait, type Result, type TableState } from '../poker/table'
import { getSettings, saveGame, saveHands } from '../store/db'
import { ulid } from '../ulid'
import { openGameYear } from './openYears'
import { LookFields } from './LookFields'
import {
  clearLocalTable,
  hasOwnBack,
  loadLocalTable,
  loadMyLook,
  loadQuickBets,
  saveLastGame,
  saveLocalTable,
  storageWorks,
  tableFitStyle,
} from './pokerStorage'
import {
  ActionsCard,
  AwardPanel,
  blindsLine,
  FinalStacks,
  HandHistory,
  HostDock,
  LastHand,
  LastHandLine,
  MoveSeat,
  PokerTable,
  PotList,
  ShuffleField,
  StraddleNextButton,
  useLookVersion,
} from './PokerRoom'
import { TableInfo } from './GameRules'
import { LookGear } from './TableGear'
import { TournamentPanel, TournamentResults } from './Tournament'

// Адрес стола на телефоне: под код комнаты (6 знаков) не подходит
export const LOCAL_HASH = '#/poker/local'

export const NO_STORAGE =
  'Память браузера недоступна (например, приватный режим) — стол работает, но после закрытия приложения пропадёт'

// Стол на этом телефоне (Р-21): все за одним столом с живыми картами, телефон ведущего ведёт
// ходы, банки и фишки. Без сервера и сети: правила src/poker/ — прямо здесь, стол — в памяти
// устройства после каждого изменения
export function PokerLocalScreen() {
  const [local, setLocal] = useState<LocalTable | null>(() => loadLocalTable())
  // copied — раздачи записались в «Прошлые вечера»
  const [done, setDone] = useState<{ table: TableState; gameId: string; copied: boolean } | null>(null)
  const [volatile, setVolatile] = useState(() => !storageWorks())
  const [error, setError] = useState<string | null>(null)
  const [finishing, setFinishing] = useState(false)
  const [amounts, setAmounts] = useState<number[]>(DEFAULT_QUICK_AMOUNTS)
  const [regulars, setRegulars] = useState<Regular[]>([])

  useEffect(() => {
    void getSettings().then((s) => {
      setAmounts(s.quickAmounts)
      setRegulars(s.players)
    })
    // Открыли идущий стол — он последний для «Продолжить» на «Играть» (#209); записанный — стирается ниже
    if (local && !local.gameId) saveLastGame('local')
  }, [])

  // Итог уже записан, а стол не стёрт (оборвалось посередине) — второй игры не писать, раздачи —
  // в «Прошлые вечера» (повтор записи дублей не даёт), стол стереть
  useEffect(() => {
    if (!local?.gameId) return
    const gameId = local.gameId
    void copyHands(local).then((copied) => {
      setDone({ table: local.table, gameId, copied })
      clearLocalTable()
      setLocal(null)
    })
  }, [local])

  // Ход или команда ведущего: удалось — стол сразу в память устройства
  function apply(make: (table: TableState, now: number) => Result): boolean {
    if (!local) return false
    const r = make(local.table, Date.now())
    if (!r.ok) {
      setError(r.error)
      return false
    }
    const next = withTable(local, r.state)
    if (!saveLocalTable(next)) setVolatile(true)
    setLocal(next)
    setError(null)
    return true
  }

  // «Закончить игру» (Р-20, Р-21): игра в историю → отметка «записан» → стол стирается.
  // Оборвалось после записи — отметка не даст записать вторую
  // Турнир (#78) — только окончен: по курсу 1 ₽ за фишку
  async function finish() {
    if (!local || finishing) return
    const tournament = local.table.settings.format === 'tournament'
    const question = tournament
      ? 'Записать турнир в историю на этом телефоне? Стол сотрётся.'
      : 'Закончить игру? Итог запишется в историю на этом телефоне, стол сотрётся.' +
        (local.table.hand ? ' Раздача не доиграна — она отменится, в итог пойдут стеки до неё.' : '')
    if (!confirm(question)) return
    setFinishing(true)
    let gameId = local.gameId
    if (!gameId) {
      try {
        const settings = await getSettings()
        const date = today()
        const now = new Date().toISOString()
        const game = tournament
          ? gameFromTournament(local.table, { name: `Турнир ${formatDate(date)}`, date, now }, () => ulid())
          : gameFromTable(local.table, { name: formatDate(date), date, rate: settings.defaultRate, now }, () => ulid())
        await saveGame(game)
        gameId = game.id
        saveLocalTable({ ...local, gameId })
        openGameYear(date)
      } catch {
        setFinishing(false)
        setError('Не удалось записать игру на этом телефоне — стол на месте')
        return
      }
    }
    // Раздачи стола — в «Прошлые вечера» (#114); не вышло — игра всё равно записана, на экране предупреждение
    const copied = await copyHands(local)
    clearLocalTable()
    setDone({ table: local.table, gameId, copied })
    setLocal(null)
    setFinishing(false)
  }

  function remove() {
    if (!confirm('Удалить стол? Игра в историю не запишется.')) return
    clearLocalTable()
    location.hash = '#/poker'
  }

  // Идёт стол (#97) — экран колонкой по высоте окна: шапка в строку, стол, панель хода внизу
  const playing = !done && local !== null
  return (
    <main className={playing ? 'screen poker table-screen' : 'screen poker'}>
      <header className="bar">
        <a className="bar-link" href="#/poker">
          ← Покер
        </a>
        {playing && <h1 className="bar-title">Стол на этом телефоне</h1>}
      </header>
      {!playing && <h1>Стол на этом телефоне</h1>}
      {volatile && local && <p className="card warn">{NO_STORAGE}</p>}

      {done ? (
        <section className="card">
          <h2>Игра закончена</h2>
          <p className="ok">Игра записана в историю</p>
          {!done.copied && <p className="warn">Раздачи стола на телефоне не сохранились — память браузера недоступна</p>}
          <FinalStacks table={done.table} />
          <a className="big primary wide button-link" href={`#/game/${done.gameId}`}>
            Открыть игру
          </a>
          <a className="big wide button-link" href="#/poker">
            К покеру
          </a>
        </section>
      ) : !local ? (
        <section className="card">
          <p className="muted">Стола на этом телефоне нет — начните его на экране «Играть».</p>
          <a className="big primary wide button-link" href="#/poker">
            К покеру
          </a>
        </section>
      ) : (
        <LocalTableCard
          table={local.table}
          history={savedHands(localEvening(local.id, local.table), local.history)}
          amounts={amounts}
          regulars={regulars}
          error={error}
          finishing={finishing}
          onError={setError}
          apply={apply}
          onFinish={() => void finish()}
          onRemove={remove}
        />
      )}
    </main>
  )
}

// Раздачи законченного стола — в «Прошлые вечера» (#114); «Удалить стол» сюда не приходит. false — не записались
async function copyHands(local: LocalTable): Promise<boolean> {
  try {
    await saveHands(savedHands(localEvening(local.id, local.table), local.history))
    return true
  } catch {
    return false
  }
}

type Apply = (make: (table: TableState, now: number) => Result) => boolean

function LocalTableCard(props: {
  table: TableState
  history: SavedHand[] // записи вечера (#239): телефон общий — «моих» карт и итога нет
  amounts: number[]
  regulars: Regular[]
  error: string | null
  finishing: boolean
  onError: (error: string | null) => void
  apply: Apply
  onFinish: () => void
  onRemove: () => void
}) {
  const { table, history, amounts, regulars, error, finishing, onError, apply, onFinish, onRemove } = props
  const [, setTick] = useState(0)
  const [showHistory, setShowHistory] = useState(false)
  useLookVersion() // свой вид сменили в «⚙» (#243) — стол сразу в новом
  const v = localTableView(table, Date.now(), loadQuickBets()) // свои быстрые ставки (Р-62)
  const actId = toActId(table)
  const hand = table.hand
  const t = v.tournament
  const clockRuns = t !== null && t.started && !t.ended

  // Турнир: отсчёт до уровня — раз в секунду (часы этого телефона: он и ведёт стол)
  useEffect(() => {
    if (!clockRuns) return
    const id = setInterval(() => setTick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [clockRuns])

  // Ждали ребай, а он закрылся по часам (#94) — турнир окончен; подошёл срок перерыва по расписанию (#357) — он
  // начался или кончился: как по будильнику сервера
  useEffect(() => {
    if (!clockRuns) return
    const now = Date.now()
    const next = closeRebuyWait(table, now) ?? breakTick(table, now)
    if (next) apply(() => ({ ok: true, state: next }))
  })

  const dock = dockOf(v)
  const pause = () => apply((s, now) => hostDo(s, { type: 'pause', paused: !v.paused }, now))
  const breakMore = () => apply((s, now) => hostDo(s, { type: 'breakMore' }, now))
  const onBreak = t !== null && t.breakUntil !== null
  // «Перемешать места» (#316): сервера нет — колоду тасует этот телефон
  const shuffleSeats = () => apply((s, now) => shuffleSeatsNow(s, now))

  // Колонка (#97): стол — на весь первый экран, под ним листается ведущий, панель хода — внизу.
  // Широкое окно (Р-63): стол и панель — целиком в окне, панель — справа внизу поверх края стола (#210); под ними листается страница
  return (
    <div className={`table-layout ${lookClass(table.settings, loadMyLook(), hasOwnBack())}`} style={tableFitStyle()}>
      <div className="table-scroll">
        <div className="table-stage">
          <TableInfo settings={table.settings}>
            {blindsLine(table, v)} · {v.handNumber > 0 ? `раздача ${v.handNumber} · ` : ''}
            {v.stageLabel}
          </TableInfo>
          <LastHandLine table={table} view={v} />
          <PokerTable view={v} table={table} />
        </div>

        <div className="table-below">
          {/* «Сделка за всех» (#360): ведущий соглашается за каждого одним подтверждением — полосы голосования нет */}
          {t && (
            <TournamentPanel
              view={t}
              onEnd={() => apply((s, now) => hostDo(s, { type: 'endTournament' }, now))}
              onDeal={() => apply((s, now) => dealForAll(s, now))}
              dealForAll
            />
          )}
          {/* Перерыв по расписанию (#357) — полоса, как в комнате; раздачи «сама» здесь нет — начинает ведущий */}
          {v.paused && onBreak && <p className="card warn">{pauseNote(v, 'off')}</p>}
          <PotList view={v} />
          <LastHand table={table} view={v} />

          {/* История раздач (#113) — на этом телефоне, вместе со столом */}
          {showHistory ? (
            <HandHistory hands={history} onClose={() => setShowHistory(false)} />
          ) : (
            <button type="button" className="big wide" onClick={() => setShowHistory(true)}>
              История раздач
            </button>
          )}
          {/* «⚙» (#243): свой вид и HUD коротко / подробно; «Вид стола» ведущего — в его карточке, как был */}
          <LookGear />

          <section className="card host">
            <h2>Ведущий</h2>
            {t?.ended && (
              <>
                <h2>Места и призы</h2>
                <TournamentResults table={table} />
              </>
            )}
            {/* Турнир (#78): «Перерыв» стоит часы уровней — и здесь, на одном телефоне.
                Между раздачами он и «Начать раздачу» — внизу экрана (HostDock, #97) */}
            {hand && t?.started && !t.ended && (
              <button type="button" className={v.paused ? 'big primary wide' : 'big wide'} onClick={pause}>
                {v.paused ? 'Продолжить' : 'Перерыв'}
              </button>
            )}
            {hand && t?.started && !t.ended && onBreak && (
              <button type="button" className="big wide" onClick={breakMore}>
                {BREAK_MORE_LABEL}
              </button>
            )}
            {hand && hand.stage === 'showdown' && (
              <AwardPanel
                key={hand.number}
                table={table}
                view={v}
                online
                onAward={(winners) => apply((s, now) => hostDo(s, { type: 'award', winners }, now))}
              />
            )}

            <h2>Игроки</h2>
            <PlayerList table={table} view={v} amounts={amounts} apply={apply} />
            {/* Турнир идёт — новых не сажаем, кроме поздней регистрации (#312) */}
            {(!t?.started || t.lateRegOpen) && <SeatNew table={table} regulars={regulars} apply={apply} />}

            {/* «Перемешать места» (#316): после первой раздачи — здесь, между раздачами; до неё — внизу, у «Начать раздачу» */}
            {!hand && v.handNumber > 0 && (
              <details className="table-settings">
                <summary>Настройки стола</summary>
                <ShuffleField view={v} disabled={false} onShuffle={shuffleSeats} />
              </details>
            )}

            {/* Вид стола (#77): карты здесь живые (Р-21) — только сукно */}
            <details className="table-settings">
              <summary>Вид стола</summary>
              <LookFields
                look={lookOf(table.settings)}
                backs={false}
                onChange={(look) => apply((s, now) => hostDo(s, { type: 'look', ...look }, now))}
              />
            </details>

            {/* Турнир пишется, когда окончен; бросить раньше — «Удалить стол» */}
            {(!t || t.ended) && (
              <button
                type="button"
                className={t ? 'big wide primary' : 'big wide danger'}
                disabled={finishing}
                onClick={onFinish}
              >
                {t ? 'Записать игру' : 'Закончить игру'}
              </button>
            )}
            <button type="button" className="big wide danger-text" disabled={finishing} onClick={onRemove}>
              Удалить стол
            </button>
          </section>
        </div>
      </div>

      <div className="table-dock">
        {error && (
          <p className="warn table-error" onClick={() => onError(null)}>
            {error}
          </p>
        )}

        {dock === 'turn' && v.actions && v.toActName && (
          // Ход перешёл или новый минимум — сумма снова с минимума
          <ActionsCard
            key={`${v.handNumber}-${v.stage}-${actId}-${v.actions.raise?.min ?? ''}`}
            actions={v.actions}
            bb={v.bb}
            who={v.toActName}
            online
            onAct={(body) => apply((t, now) => actFor(t, body.action, now))}
          />
        )}
        {dock === 'wait' && <p className="dock wait-strip">{waitLine(v)}</p>}
        {dock === 'host' && (
          <HostDock
            view={v}
            pause={t !== null && t.started && !t.ended}
            onStart={() => apply((s, now) => hostDo(s, { type: 'start' }, now))}
            onPause={pause}
            onShuffle={shuffleSeats}
            onMore={breakMore}
          />
        )}
      </div>
    </div>
  )
}

// Нажатие на игрока: стек, докуп сразу, пропуск раздач, пересадка, «Убрать со стола»
function PlayerList({ table, view: v, amounts, apply }: { table: TableState; view: TableView; amounts: number[]; apply: Apply }) {
  const [open, setOpen] = useState<string | null>(null)
  const [stackText, setStackText] = useState('')
  const [rebuyText, setRebuyText] = useState('')
  const hand = table.hand
  const stack = parseChips(stackText) ?? (stackText.trim() === '0' ? 0 : null)
  const rebuy = parseChips(rebuyText)
  const { rebuyMaxBB, bb, startingStack } = table.settings
  const limit = rebuyMaxBB === null ? null : rebuyMaxBB * bb
  const options = [...new Set([startingStack, ...amounts])].filter((x) => limit === null || x <= limit)
  const players = [...table.players].sort((a, b) => a.seat - b.seat)
  const t = v.tournament
  const now = Date.now()

  function doRebuy(playerId: string, amount: number) {
    if (apply((s, at) => rebuyNow(s, playerId, amount, at))) setRebuyText('')
  }

  // Пересадка (#98): ведущий за игрока, между раздачами
  function moveSeat(playerId: string, seat: number) {
    apply((s, at) => hostDo(s, { type: 'moveSeat', seat, playerId }, at))
  }

  return (
    <ul className="list items">
      {players.map((p) => {
        const pending = pendingRebuy(table, p.id)
        const seat = v.seats.find((s) => s.id === p.id)
        // Турнир (#78): стек не правится, докупов нет; выбыл, а ребай открыт — «Ребай» за игрока;
        // в перерыв у кого есть фишки и аддона не брал — «Аддон» за игрока (#358)
        if (t) {
          const mine = tournamentView(table, p.id, now)
          const canRebuy = mine?.canRebuy ?? false
          return (
            <li key={p.id}>
              <button type="button" className="player-toggle" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                <span className="grow">{p.name}</span>
                <span className="num">{seat?.place != null ? `${seat.place} место` : formatNumber(seat?.chips ?? p.chips)}</span>
              </button>
              {canRebuy && (
                <button
                  type="button"
                  className="big rebuy wide"
                  onClick={() => apply((s, at) => tournamentRebuyFor(s, p.id, at))}
                >
                  Ребай: {p.name} — стек {formatNumber(startingStack)}
                </button>
              )}
              {mine?.canAddon && t.addon && (
                <button
                  type="button"
                  className="big rebuy wide"
                  onClick={() => apply((s, at) => tournamentAddonFor(s, p.id, at))}
                >
                  Аддон: {p.name} — +{formatNumber(t.addon.chips)}
                </button>
              )}
              {open === p.id && (
                <div className="player-actions">
                  <button
                    type="button"
                    className="big wide"
                    onClick={() => apply((s, at) => hostDo(s, { type: 'sitOut', sittingOut: !p.sittingOut, playerId: p.id }, at))}
                  >
                    {/* Турнир (#323): отошедшего сдают, блайнды и анте с него, ход за него — сразу */}
                    {p.sittingOut ? 'Вернулся — играет сам' : 'Отошёл — карты сбрасываются сами'}
                  </button>
                  <MoveSeat view={v} seat={p.seat} online onMove={(seat) => moveSeat(p.id, seat)} />
                  {!t.ended && (
                    <button
                      type="button"
                      className="big wide danger-text"
                      onClick={() => {
                        if (confirm(`Убрать «${p.name}» со стола? Он выбывает сейчас, его фишки уходят из игры.`)) {
                          if (apply((s, at) => removePlayer(s, p.id, at))) setOpen(null)
                        }
                      }}
                    >
                      Убрать со стола
                    </button>
                  )}
                </div>
              )}
            </li>
          )
        }
        return (
          <li key={p.id}>
            <button
              type="button"
              className="player-toggle"
              aria-expanded={open === p.id}
              onClick={() => {
                setOpen(open === p.id ? null : p.id)
                setStackText(String(p.chips))
                setRebuyText('')
              }}
            >
              <span className="grow">{p.name}</span>
              <span className="num">
                {formatNumber(seat?.chips ?? p.chips)} · закуп {formatNumber(p.buyIn)}
              </span>
            </button>
            {pending > 0 && <p className="muted">Докуп {formatNumber(pending)} — в стек после раздачи</p>}
            {open === p.id && (
              <div className="player-actions">
                {rebuyMaxBB === 0 ? (
                  <p className="muted">Докупы за этим столом выключены</p>
                ) : (
                  <>
                    <p className="muted">Докупить</p>
                    <div className="amounts">
                      {options.map((n) => (
                        <button key={n} type="button" className="big rebuy" onClick={() => doRebuy(p.id, n)}>
                          {formatNumber(n)}
                        </button>
                      ))}
                    </div>
                    <form
                      className="row"
                      onSubmit={(e) => {
                        e.preventDefault()
                        if (rebuy !== null) doRebuy(p.id, rebuy)
                      }}
                    >
                      <input
                        className="grow"
                        inputMode="numeric"
                        pattern="[0-9 ]*"
                        placeholder="Другая сумма"
                        value={rebuyText}
                        onChange={(e) => setRebuyText(e.target.value)}
                      />
                      <button className="big rebuy" disabled={rebuy === null || (limit !== null && rebuy > limit)}>
                        Докупить
                      </button>
                    </form>
                    {limit !== null && <p className="muted">Не больше {formatNumber(limit)} за раз</p>}
                  </>
                )}
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (stack !== null) apply((t, now) => hostDo(t, { type: 'setStack', playerId: p.id, chips: stack }, now))
                  }}
                >
                  <input
                    className="grow"
                    inputMode="numeric"
                    pattern="[0-9 ]*"
                    aria-label="Стек"
                    disabled={hand !== null}
                    value={stackText}
                    onChange={(e) => setStackText(e.target.value)}
                  />
                  <button className="big primary" disabled={hand !== null || stack === null || stack === p.chips}>
                    Поправить стек
                  </button>
                </form>
                {hand !== null && <p className="muted">Стек правится между раздачами</p>}
                {p.chips !== p.buyIn && <p className="muted">Итог сейчас: {formatChips(p.chips - p.buyIn, true)}</p>}
                {/* Страддл по желанию (#377): ведущий отмечает за игрока */}
                {v.canStraddle && (
                  <StraddleNextButton
                    on={p.straddleNext === true}
                    mark={v.straddleMark}
                    onToggle={(on) => apply((t, now) => hostDo(t, { type: 'straddleNext', on, playerId: p.id }, now))}
                  />
                )}
                <button
                  type="button"
                  className="big wide"
                  onClick={() => apply((t, now) => hostDo(t, { type: 'sitOut', sittingOut: !p.sittingOut, playerId: p.id }, now))}
                >
                  {p.sittingOut ? 'Вернуть в раздачи' : 'Пропускает раздачи'}
                </button>
                <MoveSeat view={v} seat={p.seat} online onMove={(seat) => moveSeat(p.id, seat)} />
                <button
                  type="button"
                  className="big wide danger-text"
                  onClick={() => {
                    if (confirm(`Убрать «${p.name}» со стола? Его остаток запишется в журнал.`)) {
                      if (apply((t, now) => removePlayer(t, p.id, now))) setOpen(null)
                    }
                  }}
                >
                  Убрать со стола
                </button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

// Посадить нового: постоянный, которого нет за столом, или гость по имени
function SeatNew({ table, regulars, apply }: { table: TableState; regulars: Regular[]; apply: Apply }) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const seated = new Set(table.players.map((p) => p.regularId))
  const free = regulars.filter((r) => !seated.has(r.id))

  function seat(player: { name: string; regularId: string | null }) {
    if (apply((t, now) => seatPlayer(t, ulid(), player, now))) {
      setName('')
      setAdding(false)
    }
  }

  function seatGuest(e: FormEvent) {
    e.preventDefault()
    if (name.trim()) seat({ name: name.trim(), regularId: null })
  }

  if (!adding) {
    return (
      <button type="button" className="big wide" onClick={() => setAdding(true)}>
        Посадить игрока
      </button>
    )
  }
  return (
    <div className="card">
      <h2>Посадить игрока</h2>
      {free.map((r) => (
        <button key={r.id} type="button" className="big wide" onClick={() => seat({ name: r.name, regularId: r.id })}>
          {r.name}
        </button>
      ))}
      <form onSubmit={seatGuest}>
        <label className="field">
          Гость
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя" />
        </label>
        <button className="big primary wide" disabled={!name.trim()}>
          Посадить гостя
        </button>
      </form>
      <p className="muted">Новый садится с закупом {formatNumber(table.settings.startingStack)}.</p>
      <button type="button" className="big wide" onClick={() => setAdding(false)}>
        Отмена
      </button>
    </div>
  )
}
