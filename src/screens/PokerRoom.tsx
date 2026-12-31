import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type HTMLAttributes, type ReactNode, type RefObject } from 'react'
import {
  BOARD_GROUP,
  boardGroup,
  dealPlan,
  drawFlights,
  drawGroup,
  flightsEnd,
  flyKey,
  seatGroup,
  tableSnapshot,
  type DealSnapshot,
} from '../calc/dealAnimation'
import type { Cooler } from '../calc/cooler'
import { bombPotForm, bombPotOf, bombPotShown, bombSettingsError } from '../calc/bombPot'
import { closedLine, ERASE_OFFLINE, ERASE_SILENT, eraseWait, handsFate, roomFinish } from '../calc/finishGame'
import type { SpecialHand } from '../calc/specialHand'
import { HandBurst } from './HandBurst'
import { formatChips, formatNumber, formatRub, parseChips, signedStackText, stackText } from '../calc/format'
import {
  betShareText,
  betSide,
  betSlider,
  betStepChips,
  boardsFit,
  boardsPlace,
  dockOf,
  LOW_DENSE,
  seatScroll,
  secondsText,
  SLIDER_TRACK,
  sliderAmount,
  sliderIndex,
  spotsBySeat,
  turnSeat,
  stepAmount,
  turnTitle,
  waitLine,
  type BetSlider,
  type BetStep,
  type BoardsPlace,
  type Spot,
} from '../calc/pokerLayout'
import { NO_CONNECTION, roomLink, ROOM_CLOSED, serverHost, UPDATE_APP, versionText, type Seat } from '../calc/pokerLink'
import {
  BREAK_MORE_LABEL,
  cardFace,
  defaultWinners,
  historyHandView,
  lastHandLine,
  lastHandRecord,
  lastHandWins,
  liveHandView,
  myTurnMark,
  pauseNote,
  signalMark,
  tableView,
  toggleWinner,
  wholeHandName,
  winnersReady,
  type ActionsView,
  type DealView,
  type HistoryHandView,
  type HistoryStreet,
  type LastHandView,
  type MyHandView,
  type SeatView,
  type StraddleMark,
  type TableView,
  straddleLine,
} from '../calc/pokerView'
import { showPreActions } from '../calc/preAction'
import { PreActionsDock, usePreAction } from './PreActions'
import { roomEvening, savedHands, type SavedHand } from '../calc/evenings'
import {
  historyRows,
  isPicked,
  NO_PICK,
  pickHistory,
  pickOptions,
  SORT_LABELS,
  streetPick,
  type HistoryPick,
  type HistorySort,
  type PickOptions,
} from '../calc/historyFilter'
import { RANGE_EXAMPLE } from '../calc/rangeText'
import type { Street } from '../poker/hand'
import { mixView, type MixView } from '../calc/pokerMix'
import { keepSkipped, programView, type ProgramView, type SkippedNote } from '../calc/pokerProgram'
import { boardTag, runView, type RunView } from '../calc/pokerRuns'
import { muckView, type MuckView } from '../calc/pokerMuck'
import { markPick, pickButton, pickReady, pickView, type PickView } from '../calc/pokerPick'
import { flipConfirm, flipView, type FlipView } from '../calc/pokerFlip'
import type { StreetDealt } from '../calc/studStreets'
import { runsText } from '../calc/quickRoom'
import { finalStacks, gameFromTable, gameFromTournament } from '../calc/pokerGame'
import { deckOf, faceOf, lookClass, lookOf, suitClass } from '../calc/pokerLook'
import { timeBankOf, timerSettings, turnSecondsOf } from '../calc/pokerTimer'
import { levelText, prizesOf } from '../calc/tournamentForm'
import { formatDate, today } from '../dates'
import { DEFAULT_QUICK_AMOUNTS } from '../model'
import type { Card } from '../poker/cards'
import { FINISHED, type ClientBody } from '../poker/protocol'
import { CLOSED_ERROR, limitFor, ownGameOf, type MuckMode, type TableState } from '../poker/table'
import { limitText } from '../calc/ownGameForm'
import { getSettings, saveGame } from '../store/db'
import { ulid } from '../ulid'
import { FinishPop } from './FinishPop'
import { NO_COPY, useEraseCopy, useHandCopy, useMyCards, type CopyErase } from './handCopy'
import { openGameYear } from './openYears'
import { HudCard, HudFields, HudLine, useHudDetailed } from './Hud'
import { TableInfo } from './GameRules'
import { noteOf, type NoteLabels, type PlayerNote } from '../calc/playerNotes'
import { NoteDot, NotePop, useNotes } from './PlayerNote'
import { LookFields } from './LookFields'
import { BombPotFields, LiveHandField, MuckFields } from './RoomFields'
import { LookGear } from './TableGear'
import { playFlights, useLandOnHide } from './cardFly'
import { SHUFFLE_TOURNAMENT } from '../poker/seatDraw'
import { avatarOf } from '../poker/avatar'
import { Avatar } from './Avatar'
import {
  hasOwnBack,
  loadAvatarsShown,
  loadMyAvatar,
  loadBigBlinds,
  loadCardAnim,
  loadMyLook,
  loadOpenCards,
  loadQuickBets,
  hasRecordedGame,
  loadRecordedGame,
  loadSeat,
  loadSeatedView,
  loadSignaled,
  loadTurnSound,
  saveBigBlinds,
  saveLastGame,
  saveOpenCards,
  saveRecordedGame,
  saveSignaled,
  loadBetStep,
  lookVersionNow,
  subscribeBetStep,
  subscribeBigBlinds,
  subscribeLook,
  tableFitStyle,
} from './pokerStorage'
import { TimerFields, timerForm, type TimerForm } from './TimerFields'
import { dealEachText, PrizeFields, TournamentPanel, TournamentResults } from './Tournament'
import { signalTurn, unlockSound } from './turnSignal'
import { useRoom, type Lobby, type Room } from './useRoom'
import { LOW_QUERY, NARROW_QUERY, useWide, WIDE_TABLE_QUERY } from './useWide'

// Стол покера онлайн (Р-14, Р-19): вход по ссылке, ставки с телефонов, кнопки ведущего.
// Карты живые — на столе; экран ведёт фишки, банки и очередь хода. Карты на телефонах (Р-23) —
// свои карты под пальцем («Подглядеть»), общие — в центре стола, банки раздаются сами
// server — сервер из ссылки (#83): комната на своём сервере ведущего
export function PokerRoomScreen({ code, server }: { code: string; server?: string }) {
  const room = useRoom(code, server)
  const [note, setNote] = useState<string | null>(null)
  const [gameId, setGameId] = useState<string | null>(null) // итог этого стола записан игрой на этом телефоне
  const host = serverHost(room.server)

  useEffect(() => {
    setGameId(room.me ? loadRecordedGame(code, room.me) : null)
    // Своё место в комнате — она последняя для «Продолжить» на «Играть» (#209); сервер — как у места
    const seat = room.me ? loadSeat(code) : null
    if (seat) saveLastGame('room', code, seat.server)
  }, [code, room.me])

  // Закрытый стол (#313): ссылка та же, но новые по ней не сядут — сказать об этом рядом
  async function shareRoom(closed: boolean) {
    const url = roomLink(location.href, code, undefined, room.server)
    const note = await shareLink(`Покер — стол ${code}: ${url}`)
    setNote(closed ? `${note ? `${note}. ` : ''}Стол закрыт ведущим — новые по ссылке не сядут, пока его не откроют` : note)
  }

  // Закончили без записи (#465, Р-169) — копия вечера стирается у каждого, и у вернувшегося позже, и у стоящего на «Кто вы?».
  // Но не там, где игру успели записать (#474, handsFate): без раздач она не останется. Комната закрыта — место уже
  // забыто, поэтому без него — по коду
  const [saving, setSaving] = useState(false)
  const erased = room.ended?.erased ?? null
  const fate = handsFate({ erased: erased !== null, saving, saved: gameId !== null || (room.me === null && hasRecordedGame(code)) })
  const erasing = useEraseCopy(code, fate === 'erase' ? erased : null)
  const erase = fate === 'none' ? null : fate === 'keep' ? 'kept' : (erasing ?? 'going')

  // «Закончить игру» → «Записать» (Р-20): итог — игрой в историю на этом телефоне, затем комната закрывается у всех.
  // Без связи игра всё равно записывается — из стола, который уже есть; повтор второй игры не пишет.
  // Турнир (#78) пишется, только когда окончен, — по курсу 1 ₽ за фишку; не окончен — комната закрывается без записи
  async function finish(table: TableState): Promise<string | null> {
    const me = room.me
    if (!me) return null
    let id = loadRecordedGame(code, me)
    const tournament = table.settings.format === 'tournament'
    if (!id && (!tournament || typeof table.tournament?.endedAt === 'number')) {
      setSaving(true) // «стёрто» от сервера, пришедшее сейчас, подождёт записи
      try {
        const settings = await getSettings()
        const date = today()
        const now = new Date().toISOString()
        const game = tournament
          ? gameFromTournament(table, { name: `Турнир ${formatDate(date)}`, date, now }, () => ulid())
          : gameFromTable(table, { name: formatDate(date), date, rate: settings.defaultRate, now }, () => ulid())
        await saveGame(game)
        saveRecordedGame(code, me, game.id)
        openGameYear(date)
        id = game.id
      } catch {
        setSaving(false)
        return 'Не удалось записать игру на этом телефоне — комната не закрыта'
      }
    }
    setGameId(id)
    setSaving(false)
    room.send({ type: 'finish' })
    return null
  }

  // За столом (#97) — экран колонкой по высоте окна: шапка в строку, стол, панель хода внизу
  const seated = room.phase === 'seated' && room.table !== null && room.me !== null
  // «Стол закрыт» (#313): за столом — из настроек стола, до входа — из списка входа
  const closed = seated ? room.table?.settings.closed === true : room.phase === 'lobby' && room.lobby?.closed === true
  return (
    <main className={seated ? 'screen poker table-screen' : 'screen poker'}>
      <header className="bar">
        <a className="bar-link" href="#/poker">
          ← Покер
        </a>
        {/* Код — целиком (#467, #474): не входит со словом «Стол» — слово скрыто, читалке экрана оно слышно */}
        {seated && (
          <h1 className="bar-title" aria-label={`Стол ${code}`}>
            <span className="bar-word">Стол </span>
            {code}
          </h1>
        )}
        {(room.phase === 'lobby' || room.phase === 'seated') && (
          <button
            type="button"
            className={`${seated ? 'primary bar-button' : 'big primary'}${closed ? ' share-closed' : ''}`}
            onClick={() => void shareRoom(closed)}
          >
            Поделиться
            {closed && <small>стол закрыт</small>}
          </button>
        )}
      </header>
      {!seated && <h1>Стол {code}</h1>}
      {!seated && host && <p className="muted server-line">Сервер: {host}</p>}
      {note && <p className="ok">{note}</p>}

      {!room.online && room.failed && (room.phase === 'loading' || room.phase === 'lobby' || room.phase === 'seated') && (
        <p className="card warn">{NO_CONNECTION} — подключаемся снова… Учёт вечера работает и без сети.</p>
      )}

      {room.phase === 'loading' && !room.failed && <p className="muted">Подключение…</p>}
      {room.phase === 'lobby' && room.lobby && <LobbyCard lobby={room.lobby} room={room} />}
      {room.phase === 'seated' && room.table && room.me && (
        <TableCard room={room} table={room.table} me={room.me} code={code} gameId={gameId} onFinish={finish} />
      )}
      {room.phase === 'closed' && <ClosedCard ended={room.ended} gameId={gameId} erase={erase} />}
      {room.phase === 'update' &&
        (room.versionGap === 'app' ? (
          <section className="card">
            <h2>{UPDATE_APP}</h2>
            <p className="muted">У сервера другая версия. Закройте приложение и откройте снова — оно обновится само.</p>
            <button type="button" className="big primary wide" onClick={() => location.reload()}>
              Обновить
            </button>
          </section>
        ) : (
          // Отстал сервер (#107): обновление приложения не поможет — ждать или обновить свой сервер
          <section className="card">
            <h2>Другая версия сервера</h2>
            <p>{versionText(room.versionGap)}</p>
            <p className="muted">
              {/* Р-131: прямо на раздел справки */}
              Подробнее — в <a href="#/help/end">справке</a>, «Конец игры и связь».
            </p>
            <button type="button" className="big primary wide" onClick={() => location.reload()}>
              Подключиться снова
            </button>
          </section>
        ))}
      {room.phase === 'replaced' && (
        <section className="card">
          <h2>Стол открыт на другом устройстве</h2>
          <p className="muted">Ваше место сейчас на другом телефоне или в другом браузере.</p>
          <button type="button" className="big primary wide" onClick={room.resume}>
            Вернуться сюда
          </button>
        </section>
      )}
    </main>
  )
}

// Ссылка на комнату с кривым адресом сервера (#83): не подключаемся никуда, говорим, что делать
export function PokerBadLinkScreen({ error }: { error: string }) {
  return (
    <main className="screen poker">
      <header className="bar">
        <a className="bar-link" href="#/poker">
          ← Покер
        </a>
      </header>
      <h1>Ссылка не открывается</h1>
      <p className="card warn">{error}</p>
    </main>
  )
}

// Телефон — системное «Поделиться» (Телеграм и т. п.); где его нет — в буфер обмена
async function shareLink(text: string): Promise<string | null> {
  if ('share' in navigator) {
    try {
      await navigator.share({ text })
      return null
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null // передумали
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    return 'Ссылка скопирована — вставьте её в чат'
  } catch {
    return 'Не удалось скопировать'
  }
}

function LobbyCard({ lobby, room }: { lobby: Lobby; room: Room }) {
  const [guest, setGuest] = useState(lobby.roster.length === 0)
  const [name, setName] = useState('')
  const seated = new Set(lobby.seated)

  function sitGuest(e: FormEvent) {
    e.preventDefault()
    if (name.trim()) room.join({ name: name.trim() })
  }

  return (
    <section className="card">
      <h2>Кто вы?</h2>
      {/* «Стол закрыт» (#313): новым не сесть, пока ведущий не откроет; свои возвращаются по своей ссылке */}
      {lobby.closed && (
        <p className="warn">
          {CLOSED_ERROR} — новых по ссылке не сажают. Кто уже за столом, вернётся сам на своём телефоне; на другом —
          попросите ведущего «Пересадить на новое устройство».
        </p>
      )}
      {lobby.roster.map((r) => (
        <button
          key={r.id}
          type="button"
          className="big wide"
          disabled={seated.has(r.id) || !room.online}
          onClick={() => room.join({ regularId: r.id })}
        >
          {r.name}
          {seated.has(r.id) && <span className="muted"> · за столом</span>}
        </button>
      ))}
      {guest ? (
        <form onSubmit={sitGuest}>
          <label className="field">
            Ваше имя
            <input autoFocus={lobby.roster.length > 0} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="big primary wide" disabled={!name.trim() || !room.online}>
            Сесть за стол
          </button>
        </form>
      ) : (
        <button type="button" className="big wide" onClick={() => setGuest(true)}>
          Гость
        </button>
      )}
      {room.error && !(lobby.closed && room.error === CLOSED_ERROR) && <p className="warn">{room.error}</p>}
    </section>
  )
}

type Finish = (table: TableState) => Promise<string | null> // отказ — текст ошибки

function TableCard(props: { room: Room; table: TableState; me: string; code: string; gameId: string | null; onFinish: Finish }) {
  const { room, table, me, code, gameId, onFinish } = props
  const [, setTick] = useState(0)
  const [amounts, setAmounts] = useState<number[]>(DEFAULT_QUICK_AMOUNTS)
  const [signaledBefore] = useState(() => loadSignaled(code, me)) // до перезагрузки и прошлого выхода из комнаты (#460)
  const signaled = useRef(signaledBefore)
  const [open, setOpen] = useState(loadOpenCards) // «Карты всегда открыты» на этом устройстве (#86) — сохраняется сразу
  const onOpen = (on: boolean) => {
    setOpen(on)
    saveOpenCards(on)
  }

  // Часы раз в секунду — секунды на ход и «Взять ведение»: ведущий вне сети дольше минуты.
  // Время — сервера (room.serverNow), не телефона
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    void getSettings().then((s) => setAmounts(s.quickAmounts))
  }, [])

  // Звук браузер пускает только после касания страницы
  useEffect(() => {
    document.addEventListener('pointerdown', unlockSound)
    return () => document.removeEventListener('pointerdown', unlockSound)
  }, [])

  // Стол начал ждать меня — мой ход или мой выбор со сроком (#442) — знак: звук (если не выключен на этом устройстве)
  // и вибрация; раз на каждое ожидание, и после перезагрузки и возврата в комнату (#460); ждать перестали — забыто
  const signal = signalMark(table, me)
  useEffect(() => {
    if (signal !== null && signal !== signaled.current) signalTurn(loadTurnSound())
    signaled.current = signal
    saveSignaled(code, me, signal)
  }, [signal])

  // История раздач (#113) — у сервера: взять при входе, и заново, когда окончилась раздача, кто-то «Показал»
  // или вернулась связь. Без связи не просим: в карточке — «нет связи», стол работает дальше.
  // Каждый ответ — в копию на этом телефоне (#114), и когда карточка «История раздач» закрыта.
  // askHistory — новый на каждый вид стола, поэтому в зависимостях только эти два
  const [history, setHistory] = useState(false)
  useLookVersion() // свой вид сменили в «⚙» (#243) — стол сразу в новом
  const lastKey = JSON.stringify([table.lastHand?.number, table.lastHand?.record?.shown])
  const { online, askHistory } = room
  useEffect(() => {
    if (online) askHistory()
  }, [online, lastKey])

  // Анимация раздачи (#133) — только для стола, сменившегося на глазах. Первый стол после (пере)подключения
  // догоняет пропущенное: карты уже лежат; стол при входе на экран — уже догнавший. Без связи стол не меняется
  const sync = useRef<{ online: boolean; before: TableState | null; first: TableState | null }>({
    online: room.online,
    before: null,
    first: room.online ? table : null,
  })
  const sy = sync.current
  if (room.online && !sy.online) {
    sy.before = table
    sy.first = null
  }
  sy.online = room.online
  if (room.online && sy.first === null && table !== sy.before) sy.first = table
  const live = room.online && sy.first !== null && table !== sy.first

  const v = tableView(table, me, room.serverNow(), loadQuickBets()) // свои быстрые ставки (Р-62)
  const mix = mixView(table, me, room.serverNow()) // «Микс» (#166) — между раздачами, над кнопками ведущего
  // «Программа вечера» (#422): кого пропустили, стол с началом раздачи забывает — до конца первой помнит экран
  const skipped = useRef<SkippedNote | null>(null)
  skipped.current = keepSkipped(skipped.current, table)
  const program = programView(table, me, room.serverNow(), skipped.current)
  const runs = runView(table, me, room.serverNow()) // «Сколько раз прогнать» (#167) — вместо полосы «Ждём хода»
  const muck = muckView(table, me, room.serverNow()) // «Мак по выбору» (#286) — пауза после раздачи, над кнопками ведущего
  const pick = pickView(table, me, room.serverNow()) // шаг выбора карт (#340) — пауза между кругами, вместо «Ждём хода»
  const flip = flipView(table, me) // открыть по желанию (#341) — в свой ход над панелью хода
  // Выбор карты открыт — для этого хода и этих закрытых карт; открыл, сходил или раздача сменилась — снова кнопка
  const flipKey = flip ? `${v.handNumber}-${v.stage}-${table.hand?.log.length ?? 0}-${flip.closed.join()}` : null
  const [flipOpen, setFlipOpen] = useState<string | null>(null)
  const flipChoosing = flipKey !== null && flipOpen === flipKey
  // Копия раздач (#114) — со своими картами каждой раздачи (Р-54): к ответу истории они уже запомнены,
  // до записи раздачи — и на устройстве (#239): перезагрузка посреди раздачи их не теряет
  const evening = roomEvening(code, table, me)
  const mine = useMyCards(evening.id, table, v.myCards, true)
  const copyWorks = useHandCopy(evening, room.history, mine)
  const dock = dockOf(v)
  const host = serverHost(room.server) // не постоянный сервер (#83) — мелкой строкой под строкой стола

  // Ход заранее (#115, общий с ботами — PreActions.tsx): без связи ждёт её
  const { pre, autoMove, toggle } = usePreAction(v, myTurnMark(table, me), room.online, (action) => room.send({ type: 'act', action }))

  // Вид стола (#77) — классом на обёртке: сукно и рубашки своих и чужих карт; свой выбор телефона — поверх (Р-61).
  // Колонка (#97): стол — на весь первый экран, под ним листается остальное, панель хода — внизу.
  // Широкое окно (Р-63): стол и панель — целиком в окне, панель — справа внизу поверх края стола (#210); под ними листается страница
  return (
    <div className={`table-layout ${lookClass(table.settings, loadMyLook(), hasOwnBack())}`} style={tableFitStyle()}>
      <div className="table-scroll">
        <div className="table-stage">
          {/* Не холдем (#277) — касание строки: правила игры */}
          <TableInfo settings={table.settings}>
            {blindsLine(table, v)} · {v.handNumber > 0 ? `раздача ${v.handNumber} · ` : ''}
            {v.stageLabel} · ведущий — {v.hostName}
          </TableInfo>
          {program && <ProgramLines program={program} />}
          {host && <p className="muted server-line">Сервер: {host}</p>}
          {/* Бомб-пот (#339): плашка всю раздачу; следующая — бомб-пот — строка у всех */}
          {v.bomb ? (
            <p className="bomb-badge" role="status">
              {v.bomb}
            </p>
          ) : (
            v.bombNext && <p className="bomb-next">Следующая раздача — бомб-пот</p>
          )}
          <LastHandLine table={table} view={v} />
          <PokerTable
            view={v}
            table={table}
            open={open}
            live={live}
            onSeat={room.online ? (seat) => room.send({ type: 'moveSeat', seat }) : undefined}
            avatars={room.avatars}
          />
        </div>

        <div className="table-below">
          {v.myCards && <OpenCards open={open} onOpen={onOpen} />}
          {v.tournament && (
            <TournamentPanel
              view={v.tournament}
              onEnd={() => room.send({ type: 'endTournament' })}
              onDeal={() => room.send({ type: 'dealPropose' })}
              online={room.online}
            />
          )}

          {v.paused && <p className="card warn">{pauseNote(v, table.settings.autoStart ?? 'off')}</p>}

          <PotList view={v} />
          <LastHand table={table} view={v} />

          {history ? (
            <HandHistory
              hands={room.history && savedHands(evening, room.history, mine)}
              note={room.online ? null : `${NO_CONNECTION} — история придёт, когда связь вернётся`}
              onClose={() => setHistory(false)}
            />
          ) : (
            <button type="button" className="big wide" onClick={() => setHistory(true)}>
              История раздач
            </button>
          )}
          {!copyWorks && <p className="warn">{NO_COPY}</p>}
          {/* «⚙» (#243): свой вид и HUD коротко / подробно — не выходя из комнаты; «Настройки стола» ведущего — у него */}
          <LookGear />

          {v.canShow && (
            <ShowCard
              show={v.canShow}
              online={room.online}
              open={open}
              onOpen={onOpen}
              onShow={(cards) => room.send({ type: 'show', cards })}
            />
          )}

          {v.canTakeHost && (
            <button type="button" className="big primary wide" onClick={() => room.send({ type: 'takeHost' })}>
              Взять ведение
            </button>
          )}

          {v.isHost && (
            <HostCard room={room} table={table} view={v} program={program?.host ?? null} code={code} gameId={gameId} onFinish={onFinish} />
          )}

          <MyCard room={room} table={table} view={v} amounts={amounts} />
        </div>
      </div>

      <div className="table-dock">
        {room.error && (
          <p className="warn table-error" onClick={room.clearError}>
            {room.error}
          </p>
        )}

        {dock === 'turn' && v.actions && autoMove === null && flip && v.myCards && (
          <FlipDock
            flip={flip}
            cards={v.myCards}
            online={room.online}
            choosing={flipChoosing}
            setChoosing={(on) => setFlipOpen(on ? flipKey : null)}
            onFlip={(cards) => room.send({ type: 'show', cards })}
          />
        )}
        {dock === 'turn' && v.actions && autoMove === null && !flipChoosing && (
          // Свой ход и новый минимум — сумма снова с минимума
          <ActionsCard
            key={`${v.handNumber}-${v.stage}-${v.actions.raise?.min ?? ''}`}
            actions={v.actions}
            bb={v.bb}
            who={null}
            left={v.turnLeft}
            bank={v.myBank}
            onBank={v.turnBank}
            online={room.online}
            onAct={(body) => room.send(body)}
          />
        )}
        {runs && <RunDock run={runs} online={room.online} onChoose={(times) => room.send({ type: 'runChoice', times })} />}
        {pick && (
          // Ключ — свой у каждой паузы: у нового обмена (#400) отметок прошлого нет
          <PickDock
            key={pick.key}
            pick={pick}
            table={table}
            online={room.online}
            onPick={(cards) => room.send({ type: 'pickCards', cards, draw: table.cardPick?.draw })}
          />
        )}
        {!runs &&
          !pick &&
          (dock === 'wait' || autoMove !== null) &&
          (showPreActions(v.actions) || autoMove !== null ? (
            <PreActionsDock line={waitLine(v)} pre={pre} onToggle={toggle} />
          ) : (
            <p className="dock wait-strip">{waitLine(v)}</p>
          ))}
        {muck && <MuckDock muck={muck} online={room.online} onAnswer={(show) => room.send({ type: 'muck', show })} />}
        {mix && <MixDock mix={mix} online={room.online} onSend={(body) => room.send(body)} />}
        {v.tournament && <DealDock deal={v.tournament.deal} online={room.online} onSend={(body) => room.send(body)} />}
        {dock === 'host' && (
          <HostDock
            view={v}
            pause
            voting={mix?.kind === 'vote' || muck !== null || Boolean(v.tournament?.deal.vote)}
            onStart={() => room.send({ type: 'start' })}
            onPause={() => room.send({ type: 'pause', paused: !v.paused })}
            onShuffle={() => room.send({ type: 'shuffleSeats' })}
            onBomb={() => room.send({ type: 'bombNext', on: !v.bombMark })}
            onMore={() => room.send({ type: 'breakMore' })}
            program={program?.host && <ProgramButtons host={program.host} online={room.online} className="dock-row" onSend={(body) => room.send(body)} />}
          />
        )}
      </div>
    </div>
  )
}

// «Программа вечера» (#422, Р-153) — под строкой блайндов, у всех: во что играем, сколько осталось и что дальше; перед
// новой игрой и всю её первую раздачу — выделена. Ниже — какие игры пропущены из-за числа игроков
function ProgramLines({ program }: { program: ProgramView }) {
  return (
    <div className="program">
      <p className={program.isNew ? 'program-line new' : 'program-line'}>{program.line}</p>
      {program.skipped && <p className="muted program-skipped">{program.skipped}</p>}
    </div>
  )
}

// «Пропустить игру» и «Остаться на этой игре» (#422) — ведущему: между раздачами — внизу экрана (HostDock), во время
// раздачи — в карточке «Ведущий»; там «Пропустить» — отметка на конец раздачи, второе касание снимает
function ProgramButtons(props: {
  host: NonNullable<ProgramView['host']>
  online: boolean
  className: string
  onSend: (body: ClientBody) => void
}) {
  const { host, online, className, onSend } = props
  const { step, skip, hold } = host
  return (
    <div className={`${className} program-row`}>
      <button
        type="button"
        className={skip ? 'big primary grow' : 'big grow'}
        aria-pressed={skip ?? undefined}
        disabled={!online}
        onClick={() => onSend({ type: 'programSkip', step, on: !skip })}
      >
        {skip ? 'Пропустить игру ✓' : 'Пропустить игру'}
      </button>
      <button type="button" className="big grow" disabled={!online} onClick={() => onSend({ type: 'programHold', step, on: !hold })}>
        {hold ? 'Продолжить программу' : 'Остаться на этой игре'}
      </button>
    </div>
  )
}

// Свои карты лежат на моём месте внизу стола (#97), «как сидим» (#315) — у моего места, где оно есть;
// переключатель «Всегда открыты» (#86) — под столом
function OpenCards({ open, onOpen }: { open: boolean; onOpen: (on: boolean) => void }) {
  useLookVersion() // вид стола сменили — подсказка о месте своих карт сразу новая
  const where = loadSeatedView() ? 'на вашем месте у стола' : 'на вашем месте внизу стола'
  return (
    <div className="open-cards">
      {!open && <p className="muted">Свои карты — {where}: держите на них палец, чтобы посмотреть</p>}
      <label className="check">
        <input type="checkbox" checked={open} onChange={(e) => onOpen(e.target.checked)} />
        Мои карты всегда открыты
      </label>
    </div>
  )
}

// Между раздачами у ведущего — внизу экрана: «Начать раздачу» и «Перерыв» / «Продолжить».
// pause — «Перерыв» есть на этом столе (на одном телефоне — только в идущем турнире);
// voting — идёт голосование «Микса» (#166): раздача ждёт его итога.
// onShuffle — «Перемешать места» (#316): до первой раздачи — здесь, рядом с «Начать раздачу»; потом — в «Настройках стола».
// onBomb — «Бомб-пот в следующей раздаче» (#339): когда бомб-пот у стола включён; во время раздачи — у ведущего под столом.
// onMore — «+5 минут» (#357): рядом с «Продолжить», пока идёт перерыв по расписанию.
// program — ряд «Пропустить игру» / «Остаться на этой игре» (#422): у стола с программой вечера
export function HostDock(props: {
  view: TableView
  pause: boolean
  voting?: boolean
  onStart: () => void
  onPause: () => void
  onShuffle?: () => void
  onBomb?: () => void
  onMore?: () => void
  program?: ReactNode
}) {
  const { view: v, pause, voting = false, onStart, onPause, onShuffle, onBomb, onMore, program } = props
  const t = v.tournament
  return (
    <section className="dock">
      {onShuffle && v.handNumber === 0 && (
        <div className="dock-row shuffle-row">
          <button type="button" className="big grow" disabled={!v.canShuffle || voting} onClick={onShuffle}>
            Перемешать места
          </button>
        </div>
      )}
      {onBomb && v.bombMark !== null && (
        <div className="dock-row">
          <BombNextButton marked={v.bombMark} className="grow" onToggle={onBomb} />
        </div>
      )}
      {program}
      <div className="dock-row">
        {!v.paused && (
          <button type="button" className="big primary grow" disabled={!v.canStart || voting} onClick={onStart}>
            {t && !t.started ? 'Начать турнир' : 'Начать раздачу'}
          </button>
        )}
        {pause && (
          <button type="button" className={v.paused ? 'big primary grow' : 'big'} onClick={onPause}>
            {v.paused ? 'Продолжить' : 'Перерыв'}
          </button>
        )}
        {pause && onMore && t?.breakUntil != null && (
          <button type="button" className="big" onClick={onMore}>
            {BREAK_MORE_LABEL}
          </button>
        )}
      </div>
      {!v.paused && !v.canStart && <p className="muted dock-note">Нужно хотя бы двое с фишками, которые не пропускают раздачи</p>}
    </section>
  )
}

// «Бомб-пот в следующей раздаче» (#339) — ведущему: касание отмечает следующую раздачу, повторное — снимает
function BombNextButton(props: { marked: boolean; className: string; onToggle: () => void }) {
  const { marked, className, onToggle } = props
  return (
    <button type="button" className={`big ${marked ? 'primary ' : ''}${className}`} aria-pressed={marked} onClick={onToggle}>
      {marked ? 'Бомб-пот в следующей раздаче ✓' : 'Бомб-пот в следующей раздаче'}
    </button>
  )
}

// «Микс» (#166, Р-57) — внизу экрана между раздачами: батону — «Предложить игру» с выбором; в голосовании —
// кто что предложил, отсчёт, «За» / «Против», ведущему — «Без смены»; затем — итог
function MixDock(props: { mix: MixView; online: boolean; onSend: (body: ClientBody) => void }) {
  const { mix, online, onSend } = props
  const [picking, setPicking] = useState(false)
  if (mix.kind === 'idle' || mix.kind === 'result') {
    return <p className={mix.kind === 'result' ? 'dock wait-strip mix-result' : 'dock wait-strip'}>{mix.line}</p>
  }
  if (mix.kind === 'propose') {
    return (
      <section className="dock">
        {picking ? (
          <>
            <p className="dock-title muted">Предложить игру — остальные проголосуют</p>
            <div className="dock-row mix-pick">
              {mix.choices.map(([game, label]) => (
                <button
                  key={game}
                  type="button"
                  className="big primary grow"
                  disabled={!online}
                  onClick={() => {
                    setPicking(false)
                    onSend({ type: 'mixPropose', game })
                  }}
                >
                  {label}
                </button>
              ))}
              <button type="button" className="big" onClick={() => setPicking(false)}>
                Нет
              </button>
            </div>
          </>
        ) : (
          <div className="dock-row">
            <button type="button" className="big grow" onClick={() => setPicking(true)}>
              Предложить игру
            </button>
          </div>
        )}
      </section>
    )
  }
  const vote = (yes: boolean) => onSend({ type: 'mixVote', yes })
  return (
    <section className="dock">
      <p className="dock-title muted">
        {mix.line} · {mix.left} с
      </p>
      {mix.canVote && (
        <div className="dock-row">
          <button type="button" className={mix.answer === true ? 'big primary grow' : 'big grow'} aria-pressed={mix.answer === true} disabled={!online} onClick={() => vote(true)}>
            {mix.answer === true ? '✓ ' : ''}За
          </button>
          <button type="button" className={mix.answer === false ? 'big primary grow' : 'big grow'} aria-pressed={mix.answer === false} disabled={!online} onClick={() => vote(false)}>
            {mix.answer === false ? '✓ ' : ''}Против
          </button>
        </div>
      )}
      <div className="dock-row mix-tally">
        <p className="muted dock-note grow">{mix.tally}{mix.canVote && mix.answer === null ? ' · не ответите — «За»' : ''}</p>
        {mix.canCancel && (
          <button type="button" className="big" onClick={() => onSend({ type: 'mixCancel' })}>
            Без смены
          </button>
        )}
      </div>
    </section>
  )
}

// Сделка турнира (#360, Р-129) — внизу экрана, как «Микс»: идёт голосование — кто предложил, доли и отсчёт;
// участнику — «Согласен» / «Нет» (свой ответ отмечен), остальным — кого ждём; предложившему и ведущему — «Отменить».
// Сделки нет — строка до следующей раздачи; состоялась — итог в карточке турнира, здесь ничего
function DealDock(props: { deal: DealView; online: boolean; onSend: (body: ClientBody) => void }) {
  const { deal, online, onSend } = props
  const result = deal.result
  const vote = deal.vote
  if (!vote) {
    if (!result || result.done) return null
    return (
      <p className="dock wait-strip mix-result deal-result">
        Сделки нет: {result.refusedBy === null ? 'не все ответили' : `${result.refusedBy} против`}
      </p>
    )
  }
  const answer = (yes: boolean) => onSend({ type: 'dealVote', yes })
  return (
    <section className="dock deal-dock">
      {/* Двумя строками: одной на 390 px не влезает (нужно ~450 px из ~316) — кто и отсчёт, ниже — сколько каждому */}
      <p className="dock-title">
        {vote.by} предлагает сделку · {vote.left} с
      </p>
      <p className="deal-each">
        {dealEachText(vote.shares)} каждому из {vote.shares.length}
      </p>
      <div className="dock-row deal-row">
        {vote.canAnswer ? (
          <>
            <button
              type="button"
              className={vote.answer === true ? 'big primary grow' : 'big grow'}
              aria-pressed={vote.answer === true}
              disabled={!online}
              onClick={() => answer(true)}
            >
              {vote.answer === true ? '✓ ' : ''}Согласен
            </button>
            <button
              type="button"
              className={vote.answer === false ? 'big primary grow' : 'big grow'}
              aria-pressed={vote.answer === false}
              disabled={!online}
              onClick={() => answer(false)}
            >
              {vote.answer === false ? '✓ ' : ''}Нет
            </button>
          </>
        ) : (
          <p className="muted dock-note grow">Ждём: {vote.waiting.join(', ')}</p>
        )}
        {vote.canCancel && (
          <button type="button" className="big" disabled={!online} onClick={() => onSend({ type: 'dealCancel' })}>
            Отменить
          </button>
        )}
      </div>
    </section>
  )
}

// «Мак по выбору» (#286) — внизу экрана после раздачи банков: решающему — карточка «Показать карты?» со своими картами,
// двумя крупными кнопками и отсчётом; остальным — строка, кто решает. Не ответил — карты открываются
export function MuckDock(props: { muck: MuckView; online: boolean; onAnswer: (show: boolean) => void }) {
  const { muck, online, onAnswer } = props
  if (!muck.canChoose) {
    return (
      <p className="dock wait-strip">
        {muck.line} · {muck.left} с
      </p>
    )
  }
  return (
    <section className="dock muck-dock">
      <p className="dock-title">
        {muck.line} · {muck.left} с
      </p>
      {muck.cards && (
        <div className="muck-cards">
          {muck.cards.map((c) => (
            <PlayingCard key={c} card={c} size="mid" />
          ))}
        </div>
      )}
      <div className="dock-row">
        <button type="button" className="big primary grow" disabled={!online} onClick={() => onAnswer(true)}>
          Показать
        </button>
        <button type="button" className="big grow" disabled={!online} onClick={() => onAnswer(false)}>
          Сбросить
        </button>
      </div>
      <p className="muted dock-note">Соперники ваших карт не видели · не ответите — карты откроются</p>
    </section>
  )
}

// Открыть по желанию (#341, Р-127) — в свой ход над панелью хода: «Открыть карту»; касание — мои карты (закрытые —
// кнопками), касание карты — подтверждение «Открыть K♠ всем? Обратно не закрыть» → карта открыта всем, ход — мой.
// Открытые у меня помечены, как открытые по описанию (seen)
// Пока выбираю карту (choosing) — панели хода нет: выбор и «Не открывать» вместо неё, стол не ужимается
export function FlipDock(props: {
  flip: FlipView
  cards: Card[]
  online: boolean
  choosing: boolean
  setChoosing: (on: boolean) => void
  onFlip: (cards: number[]) => void
}) {
  const { flip, cards, online, choosing, setChoosing, onFlip } = props
  if (!choosing) {
    return (
      <section className="dock flip-dock">
        <div className="dock-row">
          <button type="button" className="big grow" disabled={!online} onClick={() => setChoosing(true)}>
            Открыть карту
          </button>
        </div>
      </section>
    )
  }
  return (
    <section className="dock pick-dock flip-dock">
      <p className="dock-title">Какую карту открыть всем?</p>
      <div className="pick-cards">
        {cards.map((c, i) => {
          const closed = flip.closed.includes(i)
          return (
            <button
              key={c}
              type="button"
              className="pick-card"
              disabled={!online || !closed}
              onClick={() => {
                if (!confirm(flipConfirm(c))) return
                onFlip([i])
                setChoosing(false)
              }}
            >
              <PlayingCard card={c} size="mid" seen={!closed} />
            </button>
          )
        })}
      </div>
      <div className="dock-row">
        <button type="button" className="big grow" onClick={() => setChoosing(false)}>
          Не открывать
        </button>
      </div>
    </section>
  )
}

// Шаг выбора карт (#340, Р-127) — внизу экрана в паузе между кругами торгов: выбирающему — свои карты (касание отмечает
// закрытую), «Готово» и отсчёт; ответ уходит один раз. Ответил или не выбирает — строка с отсчётом. Не ответил —
// откроются первые закрытые по порядку. Сброс (#388) — та же полоса: «Сбросить», не ответил — уйдут последние.
// Обмен (дро, #400) — в свой черёд «Ваш обмен»: отметить можно от нуля до всех, «Не менять» или «Сменить 2 карты»;
// остальным — «Аня меняет карты». Ответ ушёл — кнопка и карты неактивны до нового вида стола (table)
export function PickDock(props: { pick: PickView; table: TableState; online: boolean; onPick: (cards: number[]) => boolean }) {
  const { pick, table, online, onPick } = props
  const [picked, setPicked] = useState<number[]>([])
  // Стол, при котором ушёл ответ обмена. Ref — сразу: касание раньше перерисовки второй раз не шлёт
  const sent = useRef<TableState | null>(null)
  const [, setSent] = useState<TableState | null>(null)
  const waiting = sent.current === table
  const answer = () => {
    if (sent.current === table || !onPick([...picked].sort((a, b) => a - b)) || pick.kind !== 'draw') return
    sent.current = table
    setSent(table) // перерисовать: кнопка неактивна
  }
  if (!pick.canChoose || !pick.cards) {
    return (
      <p className={pick.kind === 'draw' ? 'dock wait-strip draw-strip' : 'dock wait-strip'}>
        {pick.line} · {pick.left} с
      </p>
    )
  }
  return (
    <section className="dock pick-dock">
      <p className="dock-title">
        {pick.line} · {pick.left} с
      </p>
      <div className="pick-cards">
        {pick.cards.map((c, i) => {
          const closed = pick.closed.includes(i)
          const on = picked.includes(i)
          return (
            <button
              key={c}
              type="button"
              className={on ? 'pick-card on' : 'pick-card'}
              aria-pressed={on}
              disabled={!closed || waiting}
              onClick={() => setPicked((p) => markPick(pick, p, i))}
            >
              <PlayingCard card={c} size="mid" seen={!closed} />
            </button>
          )
        })}
      </div>
      <div className="dock-row">
        <button type="button" className="big primary grow" disabled={!online || waiting || !pickReady(pick, picked.length)} onClick={answer}>
          {pickButton(pick, picked.length)}
        </button>
      </div>
      <p className="muted dock-note">{pick.note}</p>
    </section>
  )
}

// «Сколько раз прогнать» (#167, Р-58) — внизу экрана, пока все в олл-ине до ривера: дошедшим — кнопки 1…3
// с отсчётом, остальным — кто выбирает. Не ответил — 1
export function RunDock(props: { run: RunView; online: boolean; onChoose: (times: number) => void }) {
  const { run, online, onChoose } = props
  return (
    <section className="dock">
      <p className="dock-title muted">
        {run.line} · {run.left} с
      </p>
      {run.canChoose && (
        <div className="dock-row">
          {run.choices.map((times) => (
            <button
              key={times}
              type="button"
              className={run.answer === times ? 'big primary grow' : 'big grow'}
              aria-pressed={run.answer === times}
              disabled={!online}
              onClick={() => onChoose(times)}
            >
              {run.answer === times ? '✓ ' : ''}
              {times}
            </button>
          ))}
        </div>
      )}
      <p className="muted dock-note">
        {run.waiting.length > 0 ? `Не ответили: ${run.waiting.join(', ')}` : 'Ответили все'}
        {run.canChoose && run.answer === null ? ' · не ответите — 1' : ' · прогоняется наименьшее'}
      </p>
    </section>
  )
}

// Строка над столом: блайнды и анте раздачи (между раздачами — следующей); в турнире — с уровнем;
// омаха (#80) — с лимитом, шорт-дек (#81) — названием, своя игра (#224) — названием и лимитом, холдем — без подписи,
// а с фикс-лимитом (#334) — «Холдем, фикс-лимит»; «прогон до двух раз» (#167) — в конце; в раздаче бомб-пота (#339) —
// взнос вместо блайндов, у стада с bring-in (#403) — анте, bring-in и ставки: «7-Card Stud, фикс-лимит · Анте 2 · bring-in 5 · ставки 10/20»
export function blindsLine(table: TableState, v: TableView): string {
  const runs = runsText(table.settings)
  const hand = table.hand
  const t = v.tournament
  const blinds = hand ? { sb: hand.sb, bb: hand.bb, ante: hand.ante ?? 0 } : t ? t.blinds : { ...table.settings, ante: v.ante }
  // Своя игра (#224) — названием и лимитом; хай/лоу (#227) — «…, хай/лоу»
  const own = ownGameOf(table.settings)
  const limit = limitFor(table.settings)
  const game = own
    ? `${own.name}, ${limitText(own.limit)}${own.hiLo ? ', хай/лоу' : ''} · `
    : table.settings.game === 'omaha'
      ? `Омаха, ${limitText(limit)} · `
      : table.settings.game === 'shortdeck'
        ? 'Шорт-дек · '
        : limit === 'fixed'
          ? `Холдем, ${limitText(limit)} · `
          : ''
  // Страддл (#222): «Блайнды 5/10 · страддл 20»; рестраддл (#378) — «страддл 20 → 40 → 80 → 160» (straddleLine)
  const straddle = v.straddle.length > 0 ? ` · ${straddleLine(v.straddle)}` : ''
  // Бомб-пот (#339): блайндов в раздаче нет — «Бомб-пот, взнос 20»
  const stakes = hand?.bomb ? `Бомб-пот, взнос ${formatNumber(hand.bomb)}` : v.bringIn ?? `Блайнды ${levelText(blinds)}${straddle}`
  return `${game}${t ? 'Турнир · ' : ''}${stakes}${runs ? ` · ${runs}` : ''}`
}

// Суммы за столом (Р-62): «Стеки и ставки в больших блайндах» на этом телефоне — в ББ раздачи, иначе фишками.
// Только показ: ввод суммы, история раздач (кроме моего итога за раздачу, #239) и выгрузка — фишками.
// Переключить можно и за столом касанием своего места (Р-64): стол, банки и панель хода перерисовываются сразу
export function useBigBlinds(): boolean {
  return useSyncExternalStore(subscribeBigBlinds, loadBigBlinds)
}

function useBbUnit(bb: number): number | null {
  return useBigBlinds() ? bb : null
}

// Шаг колеса и «−»/«+» у ползунка (Р-69): выбор в «Настройках» действует на столе сразу
export function useBetStep(): BetStep {
  return useSyncExternalStore(subscribeBetStep, loadBetStep)
}

// Свой вид стола сменили (#243: «⚙» за столом) — стол с этим хуком перерисовывается с новым видом
export function useLookVersion(): number {
  return useSyncExternalStore(subscribeLook, lookVersionNow)
}

// «Докрутить борд» (#297, Р-112): нажато — только на этом телефоне и только в памяти страницы, до новой раздачи.
// Ключ — номер раздачи и её докрутка: стол и «Прошлая раздача» видят одно нажатие
let runoutShown: string | null = null
const runoutListeners = new Set<() => void>()

function subscribeRunout(listener: () => void): () => void {
  runoutListeners.add(listener)
  return () => runoutListeners.delete(listener)
}

function useRunout(v: TableView): { shown: boolean; show: () => void } {
  const key = v.runout ? `${v.handNumber}:${v.runout.join(',')}` : null
  const shown = useSyncExternalStore(subscribeRunout, () => runoutShown) === key && key !== null
  const show = () => {
    runoutShown = key
    for (const listener of runoutListeners) listener()
  }
  return { shown, show }
}

// Под столом — банки с претендентами
export function PotList({ view: v }: { view: TableView }) {
  const unit = useBbUnit(v.bb)
  if (v.pots.length === 0) return null
  return (
    <ul className="list pots muted">
      {v.pots.map((p) => (
        <li key={p.label}>
          {p.label}: {stackText(p.amount, unit)} — {p.eligible.map((x) => x.name).join(', ')}
        </li>
      ))}
    </ul>
  )
}

// Между раздачами — кто сколько забрал в прошлой; с картами на телефонах — вся запись раздачи
export function LastHand({ table, view: v }: { table: TableState; view: TableView }) {
  const wins = lastHandWins(table)
  const record = lastHandRecord(table, v.me?.id)
  if (v.stage !== null || wins.length === 0) return null
  if (!record) return <WinsLine wins={wins} />
  return (
    <section className="card last-hand">
      <h2>Прошлая раздача {record.number}</h2>
      <HandBody view={record} />
      <RunoutButton view={v} />
    </section>
  )
}

function WinsLine({ wins }: { wins: ReturnType<typeof lastHandWins> }) {
  return <p className="muted">Прошлая раздача: {wins.map((w) => `${w.name} +${formatNumber(w.amount)}`).join(', ')}</p>
}

// Итог прошлой раздачи строкой над столом (#384, Р-136) — у ботов, на одном телефоне и в комнате: всю следующую
// раздачу и между раздачами, место под неё держится — стол ниже не прыгает. Касание — под строкой та же карточка, что
// между раздачами (HandBody; мои карты — только мне, #278), поверх стола, не ниже его края — листается внутри;
// ещё касание — свернуть; новая раздача — свёрнута. Раздач ещё не было — строки нет
export function LastHandLine({ table, view: v }: { table: TableState; view: TableView }) {
  const [open, setOpen] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState<number | null>(null)
  const line = lastHandLine(table)
  const number = table.lastHand?.number ?? null
  const expanded = line !== null && open !== null && open === number
  // Высота карточки — до низа места стола (.table-stage): панель хода под ним не закрывается
  useLayoutEffect(() => {
    if (!expanded) return
    const fit = () => {
      const el = box.current
      const stage = el?.closest('.table-stage')
      if (el && stage) setRoom(Math.max(0, stage.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom - 8))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [expanded])
  if (!line) return null
  const record = expanded ? lastHandRecord(table, v.me?.id) : null
  return (
    <div className="last-line" ref={box}>
      <button
        type="button"
        className="last-line-button"
        aria-expanded={expanded}
        title={line}
        onClick={() => setOpen(expanded ? null : number)}
      >
        <span className="last-line-text">{line}</span>
        <span className="last-line-mark" aria-hidden="true">
          {expanded ? '▾' : '▸'}
        </span>
      </button>
      {expanded && (
        <section className="card last-hand last-line-card" style={room !== null ? { maxHeight: room } : undefined}>
          {record ? <HandBody view={record} /> : <WinsLine wins={lastHandWins(table)} />}
        </section>
      )}
    </div>
  )
}

// «Докрутить» (#297, Р-112): прошлая кончилась пасом до ривера — открыть на столе карты, что вышли бы; у себя,
// только посмотреть. Нажато — вместо кнопки подпись
function RunoutButton({ view: v }: { view: TableView }) {
  const runout = useRunout(v)
  if (!v.runout) return null
  if (runout.shown) return <p className="muted">Докрутка — на столе, до новой раздачи; в историю не пишется</p>
  return (
    <button type="button" className="big wide" onClick={runout.show}>
      Докрутить
    </button>
  )
}

// Прогнали несколько раз (#167): каждый борд и кто на нём взял
function RunRows({ runs }: { runs: NonNullable<LastHandView['runs']> }) {
  return (
    <>
      {runs.map((run) => (
        <div key={run.label} className="run-row">
          <CardRow cards={run.cards} win={run.win} />
          <span className="muted">
            {run.label}: {run.winners}
          </span>
        </div>
      ))}
    </>
  )
}

// Место с картами: что у него и пятёрка победителя банка на вскрытии, карты, «+N» взявшему
function PlayerRow({ player: p, extra }: { player: LastHandView['players'][number]; extra?: string }) {
  return (
    <li className="row">
      <span className="grow">
        {p.name}
        {extra && <span className="muted"> · {extra}</span>}
        {/* #279: «Имя — сбросил без показа»; у себя — свои карты, «не показаны» */}
        {p.note && <span className="muted"> — {p.note}</span>}
        {p.hand && <span className="muted"> · {p.hand}</span>}
        {p.best && (
          <span className="last-best">
            <CardRow cards={p.best} size="small" />
          </span>
        )}
      </span>
      {p.cards && <CardRow cards={p.cards} size="small" />}
      {p.won > 0 && <span className="num plus">+{formatNumber(p.won)}</span>}
    </li>
  )
}

// Прошлая раздача: стол, места с картами и комбинациями, кто сколько взял, делёж хай/лоу (#227), шансы на ва-банке
// (#116), ходы по улицам
function HandBody({ view: v }: { view: LastHandView }) {
  return (
    <>
      {v.runs ? <RunRows runs={v.runs} /> : v.board.length > 0 && <CardRow cards={v.board} />}
      <ul className="list">
        {v.players.map((p, i) => (
          <PlayerRow key={i} player={p} />
        ))}
      </ul>
      {v.split?.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {v.odds && <p>{v.odds}</p>}
      {v.rounds.length > 0 && (
        <details>
          <summary>Ходы</summary>
          {v.rounds.map((r) =>
            r.dealt ? (
              <div key={r.label} className="history-street">
                <strong>{r.label}</strong>
                <StreetDealtList dealt={r.dealt} />
                {r.moves.length > 0 && <p className="history-moves">{r.moves.join('; ')}</p>}
              </div>
            ) : (
              <p key={r.label}>
                <strong>{r.label}:</strong> {r.moves.join('; ')}
              </p>
            ),
          )}
        </details>
      )}
    </>
  )
}

// Итог за раздачу со знаком и цветом — в тех же единицах, что суммы за столом (Р-62)
function NetText({ mine }: { mine: MyHandView }) {
  const unit = useBbUnit(mine.bb ?? 0)
  if (mine.net === null) return null
  return <span className={`num ${mine.net > 0 ? 'plus' : mine.net < 0 ? 'minus' : ''}`}>{signedStackText(mine.net, unit)}</span>
}

// Раздача из истории (#239), как в покер-румах: шапка (игра, лимит, блайнды, время), места со стеками в начале
// и позициями, «Вам сдано» — и после паса, улицы — карты, банк на начало и ходы; в конце — вскрытие, банки,
// мой итог; «В калькулятор» (#221) — если есть адрес калькулятора (trainer); «Текстом» — тот же текст,
// что в файле «Выгрузить», и «Скопировать»
function HistoryBody({ view: v, trainer }: { view: HistoryHandView; trainer: string | null }) {
  const [text, setText] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  // Вскрытие и показанные: мои карты взятого без вскрытия — уже в «Вам сдано»; сбросившие без показа (#279) — тоже здесь
  const shown = v.players.filter((p, i) => (p.cards || p.note) && (p.hand !== null || p.note !== null || i !== v.meIndex))

  async function copy() {
    try {
      await navigator.clipboard.writeText(v.text)
      setNote('Скопировано')
    } catch {
      setNote('Не удалось скопировать')
    }
    setTimeout(() => setNote(null), 3000)
  }

  return (
    <>
      <p className="muted history-hand-head">
        {v.head}
        <br />
        Стол открыт {v.time}
      </p>
      <ul className="list history-seats">
        {v.players.map((p, i) => (
          <li key={i} className={i === v.meIndex ? 'row history-me' : 'row'}>
            {v.positions[i] && <span className="history-pos">{v.positions[i]}</span>}
            <span className="grow">{p.name}</span>
            <span className="num muted">{formatNumber(v.chips[i])}</span>
          </li>
        ))}
      </ul>
      {v.mine?.cards && (
        <div className="run-row history-dealt">
          {/* Дро (#400): карты — последние, после обменов, а не те, что сдали */}
          <strong>{v.drawn ? 'Моя рука' : 'Вам сдано'}</strong>
          <CardRow cards={v.mine.cards} size="small" />
        </div>
      )}
      {v.streets.map((s) => (
        <div key={s.label} className="history-street">
          <div className="run-row">
            <strong>{s.label}</strong>
            <StreetCards street={s} />
            {s.pot !== null && <span className="muted">банк {formatNumber(s.pot)}</span>}
          </div>
          {s.dealt && <StreetDealtList dealt={s.dealt} />}
          {s.moves.length > 0 && <p className="history-moves">{s.moves.join('; ')}</p>}
        </div>
      ))}
      {v.runs && <RunRows runs={v.runs} />}
      {shown.length > 0 && (
        <>
          <h3 className="history-sub">{shown.some((p) => p.hand !== null) ? 'Вскрытие' : 'Показали'}</h3>
          <ul className="list">
            {shown.map((p, k) => (
              <PlayerRow key={k} player={p} />
            ))}
          </ul>
        </>
      )}
      {v.odds && <p>{v.odds}</p>}
      {v.pots.map((pot) => (
        <p key={pot.label} className="muted">
          {pot.label} {formatNumber(pot.amount)} — {pot.winners.join(', ')}
          {pot.split && <> · {pot.split}</>}
        </p>
      ))}
      {v.mine && v.mine.net !== null && (
        <p className="history-net">
          Ваш итог за раздачу: <NetText mine={v.mine} />
        </p>
      )}
      {trainer && (
        <a className="big wide button-link" href={trainer}>
          В калькулятор
        </a>
      )}
      <button type="button" className="big wide" aria-expanded={text} onClick={() => setText(!text)}>
        {text ? 'Скрыть текст' : 'Текстом'}
      </button>
      {text && (
        <>
          <pre className="hand-text">{v.text}</pre>
          <button type="button" className="big wide" onClick={() => void copy()}>
            Скопировать
          </button>
          {note && <p className="muted">{note}</p>}
        </>
      )}
    </>
  )
}

const SORTS: HistorySort[] = ['new', 'old', 'won', 'lost', 'pot']

// Ряд кнопок выбора одного из вариантов; note — строка под ним
function PickRow<T>(props: { title: string; items: [T, string][]; value: T; onPick: (value: T) => void; note?: string | null }) {
  const { title, items, value, onPick, note } = props
  return (
    <fieldset className="players-pick">
      <legend className="muted">{title}</legend>
      <div className="amounts">
        {items.map(([v, label]) => (
          <button key={label} type="button" className={v === value ? 'big primary' : 'big'} aria-pressed={v === value} onClick={() => onPick(v)}>
            {label}
          </button>
        ))}
      </div>
      {note && <p className="muted">{note}</p>}
    </fieldset>
  )
}

// «Отбор» над списком раздач (#294), как в покер-румах: свёрнут по умолчанию; раскрыт — сортировка и отборы
// (сочетаются). Чего в этом списке нет (меня в раздачах, рук из двух карт, записей с картами) — того и не видно
function HistoryPickPanel(props: {
  open: boolean
  onToggle: () => void
  pick: HistoryPick
  options: PickOptions
  streets: ReturnType<typeof streetPick>
  rangeError: string | null
  onChange: (pick: HistoryPick) => void
}) {
  const { open, onToggle, pick, options: o, streets, rangeError, onChange } = props
  const set = (part: Partial<HistoryPick>) => onChange({ ...pick, ...part })
  return (
    <div className="history-pick">
      <button type="button" className="big wide" aria-expanded={open} onClick={onToggle}>
        {open ? 'Отбор ▴' : 'Отбор ▾'}
      </button>
      {open && (
        <div className="history-pick-body">
          <PickRow<HistorySort>
            title="Сортировка"
            items={SORTS.map((s): [HistorySort, string] => [s, SORT_LABELS[s]])}
            value={pick.sort}
            onPick={(sort) => set({ sort })}
          />
          {o.result && (
            <PickRow<HistoryPick['result']>
              title="Итог"
              items={[
                ['all', 'Все'],
                ['plus', 'В плюс'],
                ['minus', 'В минус'],
              ]}
              value={pick.result}
              onPick={(result) => set({ result })}
            />
          )}
          {o.range && (
            <label className="field">
              Моя рука — диапазоном, как в чартах
              <input
                className={rangeError ? 'bad' : undefined}
                value={pick.range}
                onChange={(e) => set({ range: e.target.value })}
                placeholder={RANGE_EXAMPLE}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
              />
              {rangeError && <span className="warn">{rangeError}</span>}
            </label>
          )}
          {o.positions.length > 0 && (
            <PickRow<string | null>
              title="Позиция"
              items={[[null, 'Все'], ...o.positions.map((p): [string, string] => [p, p])]}
              value={pick.position}
              onPick={(position) => set({ position })}
            />
          )}
          {/* Круги одной игры без общих карт — её словами, иначе — слова холдема (#441, streetPick) */}
          {o.streets && (
            <PickRow<Street | null>
              title="Дошла до улицы"
              items={[[null, 'Все'], ...streets.items]}
              value={pick.street}
              onPick={(street) => set({ street })}
              note={streets.note}
            />
          )}
          {o.showdown && (
            <PickRow<HistoryPick['showdown']>
              title="Вскрытие"
              items={[
                ['all', 'Все'],
                ['yes', 'Было'],
                ['no', 'Не было'],
              ]}
              value={pick.showdown}
              onPick={(showdown) => set({ showdown })}
            />
          )}
        </div>
      )}
    </div>
  )
}

// «История раздач» вечера (#113): список — новые сверху, тап — раздача целиком, «← Все раздачи» — назад.
// Карточкой под столом: панель хода внизу экрана не закрывает, игра идёт. hands — null: ещё не пришла;
// note — почему не приходит (нет связи); старый список при этом остаётся.
// Прошлый вечер (#114) — та же карточка: title — вместо «История раздач», back — вместо «Закрыть».
// Из карточки игрока (#197) — сразу раздача initial, «← Все раздачи» — весь её вечер.
// hands — записи раздач вечера (#239): со столом вечера — чей телефон, и своими картами.
// toTrainer (#221) — адрес калькулятора для раздачи или null; только у прошлых вечеров и карточки игрока:
// под столом уход в калькулятор рвёт связь с комнатой
export function HandHistory(props: {
  hands: SavedHand[] | null
  note?: string | null
  title?: string
  back?: string
  initial?: number
  // Над списком раздач — итог прошлого вечера (#242) и отчёт сессии (#263); функцией — открыть раздачу по номеру
  top?: ReactNode | ((openHand: (number: number) => void) => ReactNode)
  noList?: boolean // только top, без списка: «Отчёт сессии» за столом с ботами (#263)
  toTrainer?: (saved: SavedHand) => string | null
  onClose: () => void
}) {
  const { hands, note = null, title = 'История раздач', back = 'Закрыть', initial, top, noList, toTrainer, onClose } = props
  const [open, setOpen] = useState<number | null>(initial ?? null)
  const ref = useRef<HTMLElement>(null)
  // «Отбор» (#294): свёрнут — список как раньше; выбор помнится, пока открыта история, и никуда не пишется
  const [picking, setPicking] = useState(false)
  const [pick, setPick] = useState<HistoryPick>(NO_PICK)
  const hand = hands?.find((h) => h.number === open) ?? null
  const all = hands ? historyRows(hands) : []
  const picked = picking ? pickHistory(all, pick) : { rows: all, rangeError: null }
  const list = picked.rows

  // Открыли историю или раздачу — к её началу. Тело в фигурных скобках: плавная прокрутка в новом Chrome
  // возвращает обещание, а React принял бы его за функцию уборки и снял бы весь экран
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [open])

  return (
    <section ref={ref} className="card hand-history last-hand">
      <div className="history-head">
        <h2>{hand ? `Раздача ${hand.number}` : title}</h2>
        <button type="button" className="big" onClick={hand ? () => setOpen(null) : onClose}>
          {hand ? (noList ? `← ${title}` : '← Все раздачи') : back}
        </button>
      </div>
      {hand ? (
        <HistoryBody view={historyHandView(hand)} trainer={toTrainer?.(hand) ?? null} />
      ) : (
        <>
          {note && <p className="warn">{note}</p>}
          {typeof top === 'function' ? top(setOpen) : top}
          {noList ? null : hands === null ? (
            !note && <p className="muted">Загружаем…</p>
          ) : all.length === 0 ? (
            <p className="muted">Раздач ещё не было</p>
          ) : (
            <>
              <HistoryPickPanel
                open={picking}
                onToggle={() => setPicking(!picking)}
                pick={pick}
                options={pickOptions(all)}
                streets={streetPick(all)}
                rangeError={picked.rangeError}
                onChange={setPick}
              />
              {picking && isPicked(pick) && (
                <div className="row history-found">
                  <span className="grow">
                    Найдено {formatNumber(list.length)} из {formatNumber(all.length)}
                  </span>
                  <button type="button" className="big" onClick={() => setPick(NO_PICK)}>
                    Сбросить
                  </button>
                </div>
              )}
              {list.length === 0 ? (
                <p className="muted">Нет раздач под отбор</p>
              ) : (
                <ul className="list history-list">
                  {list.map((item) => (
                    <li key={item.number}>
                      {/* Строка (#239): № · мои карты · позиция · мой итог · борд, кто взял — мельче под ней */}
                      <button type="button" className="history-item history-hand" onClick={() => setOpen(item.number)}>
                        <span className="history-line">
                          <span className="history-number">№ {item.number}</span>
                          {item.cooler && <span className="history-cooler">кулер</span>}
                          {item.bomb && <span className="history-bomb">бомб-пот</span>}
                          {item.mine?.cards && <CardRow cards={item.mine.cards} size="small" />}
                          {item.mine?.position && <span className="history-pos">{item.mine.position}</span>}
                          {item.mine && <NetText mine={item.mine} />}
                          {item.board.length > 0 && <CardRow cards={item.board} size="small" />}
                          {item.more?.map((board, k) => <CardRow key={k} cards={board} size="small" />)}
                        </span>
                        <span className="history-wins">{item.wins.map((w) => `${w.name} +${formatNumber(w.amount)}`).join(', ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}

// Карта лицом или рубашкой (null); mark — карта стола после вскрытия: из пятёрки победителя или приглушена.
// size: small — у чужих мест, mid — свои на моём месте (#97), big — «Банк ваш без вскрытия»
type CardSize = 'small' | 'mid' | 'big'

// fly — ключ карты для анимации раздачи (#133, cardFly): группа и номер в ней; без него карта не летает.
// Цвет масти — по колоде из личного «Вида стола» (Р-61): две масти цветом или четыре цвета; не выбрана — четыре (#192).
// Лицо (#219) — оттуда же: «Крупное» — ранг и масть строкой; «Классическое» и «Цветное» — индекс (ранг над мастью)
// и повтор по центру: масть или крупный ранг. Узкая карта показывает только индекс по центру (styles.css).
// Читалка экрана слышит индекс, повтор по центру скрыт от неё.
// seen — моя открытая карта своей игры (#226): её видят все за столом — рамка и значок, читалке — «карта видна всем»
export function PlayingCard(props: { card: Card | null; size?: CardSize; mark?: 'win' | 'dim'; fly?: string; seen?: boolean }) {
  const { card, size, mark, fly, seen } = props
  const f = card === null ? null : cardFace(card)
  const mine = loadMyLook()
  const color = card === null ? '' : suitClass(card, deckOf(mine))
  const face = f ? faceOf(mine) : 'big'
  const cls = ['playing-card', size, !f && 'back', color, face !== 'big' && `face-${face}`, mark, seen && f && 'seen'].filter(Boolean).join(' ')
  if (!f) return <span className={cls} data-fly={fly} aria-label="карта рубашкой" />
  const note = seen && <span className="visually-hidden">, карта видна всем</span>
  if (face === 'big')
    return (
      <span className={cls} data-fly={fly}>
        {f.rank}
        {f.suit}
        {note}
      </span>
    )
  return (
    <span className={cls} data-fly={fly}>
      <span className="card-index">
        <span>{f.rank}</span>
        <span>{f.suit}</span>
      </span>
      <span className="card-pip" aria-hidden="true">
        {face === 'classic' ? f.suit : f.rank}
      </span>
      {note}
    </span>
  )
}

// best — пятёрка победителя: ряд плотнее, чтобы войти в место у стола;
// win — карты из пятёрок победителей: они подсвечены, остальные в ряду приглушены;
// fly — группа карт ряда для анимации раздачи (#133);
// perRow — карты в несколько рядов, по столько в каждом (стад, #395); нет — все в один
function CardRow(props: { cards: (Card | null)[]; size?: CardSize; best?: boolean; win?: Card[] | null; fly?: string; perRow?: number }) {
  const { cards, size, best, win, fly, perRow } = props
  return (
    <span className={['card-row', best && 'best-row', perRow && 'card-lines'].filter(Boolean).join(' ')}>
      {cardLines(
        cards.map((c, i) => (
          <PlayingCard
            key={i}
            card={c}
            size={size}
            mark={win && c ? (win.includes(c) ? 'win' : 'dim') : undefined}
            fly={fly && flyKey(fly, i)}
          />
        )),
        perRow,
      )}
    </span>
  )
}

// Карты рядами по perRow, порядок сдачи сохраняется; perRow нет — как есть, одним рядом
function cardLines(cards: ReactNode[], perRow: number | undefined): ReactNode {
  if (!perRow) return cards
  return Array.from({ length: Math.ceil(cards.length / perRow) }, (_, k) => (
    <span key={`line-${k}`} className="card-line">
      {cards.slice(k * perRow, (k + 1) * perRow)}
    </span>
  ))
}

// Карты улицы в «Ходе раздачи» и «Истории»: общие — рядом; борды игры (#337) — каждый своей группой с подписью «Б1»
function StreetCards({ street }: { street: HistoryStreet }) {
  if (street.boards) {
    return (
      <>
        {street.boards.map(
          (b, k) =>
            b.length > 0 && (
              <span key={k} className="street-board">
                <span className="muted" aria-label={`Борд ${k + 1}`}>
                  {boardTag(k)}
                </span>
                <CardRow cards={b} size="small" />
              </span>
            ),
        )}
      </>
    )
  }
  return street.board.length > 0 ? <CardRow cards={street.board} size="small" /> : null
}

// Стад (#402): кому какие карты пришли на улице — перед её ходами; чужая закрытая — рубашкой, как у места; я — жирно.
// open: false (#427, «Ход раздачи») — и мои закрытые рубашкой, пока на них не держат палец (StreetPeek)
function StreetDealtList({ dealt, open = true }: { dealt: StreetDealt[]; open?: boolean }) {
  return (
    <ul className="street-dealt">
      {dealt.map((p) => (
        <li key={p.id} className={p.mine && 'history-me'}>
          {!open && p.closed ? (
            <StreetPeek name={p.name} cards={p.cards} closed={p.closed} />
          ) : (
            <>
              <span className="street-dealt-name">{p.name}</span>
              <CardRow cards={p.cards} size="small" />
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

// Мои карты улицы, среди которых есть закрытые (#427): держишь палец на имени или картах — лицом, отпустил — рубашкой.
// Карты мелкие, поэтому касание ловит вся строка игрока
function StreetPeek({ name, cards, closed }: { name: string; cards: (Card | null)[]; closed: number[] }) {
  const { peek, hold } = usePeek()
  return (
    <span className="street-peek" {...hold}>
      <span className="street-dealt-name">{name}</span>
      <CardRow cards={cards.map((c, i) => (peek || !closed.includes(i) ? c : null))} size="small" />
    </span>
  )
}

// Палец на картах — peek, отпустил или ушёл с экрана — нет. hold — на элемент, который держат
function usePeek() {
  const [peek, setPeek] = useState(false)
  const on = () => setPeek(true)
  const off = () => setPeek(false)

  // Ушли с экрана с пальцем на картах — закрыть
  useEffect(() => {
    document.addEventListener('visibilitychange', off)
    return () => document.removeEventListener('visibilitychange', off)
  }, [])

  const hold: HTMLAttributes<HTMLElement> = {
    role: 'button',
    tabIndex: 0,
    'aria-pressed': peek,
    'aria-label': 'Подглядеть свои карты — держите палец',
    onPointerDown: (e) => {
      e.preventDefault()
      on()
    },
    onPointerUp: off,
    onPointerLeave: off,
    onPointerCancel: off,
    onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => {
      if (e.key === ' ' || e.key === 'Enter') on()
    },
    onKeyUp: off,
    onBlur: off,
  }
  return { peek, hold }
}

// «Подглядеть»: свои карты рубашкой; держишь палец — лицом, отпустил — снова рубашкой.
// «Всегда открыты» (#86) — лицом без пальца; только на своём экране, сервер не знает.
// На моём месте у стола (#97) — без подписи (hint) и без переключателя: он под столом.
// label — моя комбинация сейчас (#105): видна, только пока карты лицом, иначе выдаст руку
// fly — группа карт для анимации раздачи (#133)
// seen — номера моих открытых карт своей игры (#226): их видят все — лицом всегда, с пометкой «видна всем»
function PeekCards(props: {
  cards: Card[]
  open: boolean
  size: CardSize
  hint?: boolean
  label?: string | null
  className?: string
  fly?: string
  seen?: number[]
  wrap?: boolean // подпись целиком, в сколько нужно строк (#337: рука по каждому борду игры); иначе — до двух строк
  perRow?: number // карты рядами, по столько в каждом (стад на семь карт, #395); нет — в один ряд
}) {
  const { cards, open, size, hint, label = null, fly, seen = [], wrap = false, perRow } = props
  const className = `${props.className ?? 'peek-cards'}${perRow ? ' card-lines' : ''}`
  const { peek, hold } = usePeek()

  // Рубашкой — пустая строка того же места: карты не прыгают под пальцем, когда подпись появляется
  // Подпись целиком (wrap): рубашкой — та же подпись невидимой, место то же
  const now = (shown: boolean) =>
    label &&
    (wrap ? (
      // Каждый борд — своей строкой: «Б1: пара A», «Б2: флеш»
      <span className={shown ? 'seat-now whole' : 'seat-now whole unseen'}>
        {label.split(' · ').map((line) => (
          <span key={line} className="seat-now-line">
            {line}
          </span>
        ))}
      </span>
    ) : (
      <span className="seat-now">{shown ? label : ' '}</span>
    ))

  if (open)
    return (
      <>
        <div className={className}>
          {cardLines(
            cards.map((c, i) => <PlayingCard key={i} card={c} size={size} fly={fly && flyKey(fly, i)} seen={seen.includes(i)} />),
            perRow,
          )}
        </div>
        {now(true)}
      </>
    )

  return (
    <>
      <div className={className} {...hold}>
        {cardLines(
          cards.map((c, i) => (
            <PlayingCard key={i} card={peek || seen.includes(i) ? c : null} size={size} fly={fly && flyKey(fly, i)} seen={seen.includes(i)} />
          )),
          perRow,
        )}
      </div>
      {now(peek)}
      {hint && <p className="muted">{peek ? 'Отпустите — карты закроются' : 'Подглядеть — держите палец на картах'}</p>}
    </>
  )
}

const ORDINALS = ['первую', 'вторую', 'третью', 'четвёртую', 'пятую', 'шестую', 'седьмую']

// После раздачи взял банк без вскрытия или сбросил (#278): показать всем все карты или одну — по желанию
function ShowCard(props: {
  show: { cards: Card[]; shown: boolean[]; won: boolean }
  online: boolean
  open: boolean
  onOpen: (on: boolean) => void
  onShow: (cards: number[]) => void
}) {
  const { show, online, open, onOpen, onShow } = props
  const left = show.cards.map((_, i) => i).filter((i) => !show.shown[i])
  return (
    <section className="card">
      <h2>{show.won ? 'Банк ваш без вскрытия' : 'Вы сбросили'}</h2>
      <p className="muted">Можно показать карты всем — все или одну. До новой раздачи.</p>
      <PeekCards cards={show.cards} open={open} size="big" hint />
      <label className="check">
        <input type="checkbox" checked={open} onChange={(e) => onOpen(e.target.checked)} />
        Всегда открыты
      </label>
      <div className="amounts">
        {left.length > 1 && (
          <button type="button" className="big primary" disabled={!online} onClick={() => onShow(left)}>
            Показать все
          </button>
        )}
        {left.map((i) => (
          <button key={i} type="button" className="big" disabled={!online} onClick={() => onShow([i])}>
            Показать {ORDINALS[i] ?? i + 1}
          </button>
        ))}
      </div>
    </section>
  )
}

// Доля высоты стола, где середина центра (.felt-center в styles.css): борды игры в раздаче и борды после неё
const BOARDS_BASE = 0.4
const RUNS_BASE = 0.48
const LOW_BASE = 0.42 // телефон боком (Р-172) — у любого центра

// Высота стола, какой она была бы без --boards-min (#474): видимая часть над панелью — не ниже 18rem, как у
// .table-stage, — без строк над столом, но не ниже --felt-min (программа вечера). Боком (Р-172) не нужна: там always
function naturalHeight(el: HTMLElement, height: number, rem: number): number {
  const stage = el.closest('.table-stage')
  const area = el.closest('.table-scroll')
  if (!stage || !area || !el.parentElement) return height
  const least = (parseFloat(getComputedStyle(el.parentElement).getPropertyValue('--felt-min')) || 0) * rem
  return Math.max(least, Math.max(area.clientHeight, 18 * rem) - (stage.getBoundingClientRect().height - height))
}

// Несколько бордов в центре (#467): сколько высоты им оставляют места сверху и снизу — замером, сдвиг и предел —
// boardsPlace. Моё место выше на строку руки за каждый борд, поэтому числом его не задать. base null — борд
// один или окно широкое: центр по стилю. always — узкий телефон и телефон боком (Р-172: и с одним бордом); шире (#474) — только когда борды сами не помещаются
// (boardsFit), иначе null: стол как без замера
function useBoardsPlace(wrap: RefObject<HTMLDivElement | null>, base: number | null, always: boolean): BoardsPlace | null {
  const [place, setPlace] = useState<BoardsPlace | null>(null)
  const measure = () => {
    const el = wrap.current
    const center = el?.querySelector('.felt-center')?.getBoundingClientRect()
    if (base === null || !el || !center) return setPlace(null)
    const box = el.getBoundingClientRect()
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 18
    let above = 0
    let below = 0
    const taken = { above: 0, below: 0 } // то же без запаса: место с меткой позиции, фишкой дилера, отсчётом и ставкой
    for (const seat of el.querySelectorAll<HTMLElement>('.spots > *')) {
      const s = seat.getBoundingClientRect()
      if (s.right <= center.left || s.left >= center.right) continue // столбиком у бока — рядом с бордами, а не над ними
      // Ставка верхнего места свисает под ним; над нижним — подпись позиции, фишка дилера и отсчёт хода
      const parts = [s, ...[...seat.querySelectorAll('.seat-pos, .seat-dealer, .seat-timer, .bet-chip')].map((p) => p.getBoundingClientRect())]
      if (seat.style.top === '0%') {
        above = Math.max(above, s.bottom - box.top + rem * (seat.querySelector('.bet-chip.below') ? 0.75 : 0.15))
        taken.above = Math.max(taken.above, ...parts.map((p) => p.bottom - box.top))
      } else if (seat.classList.contains('bottom')) {
        below = Math.max(below, box.bottom - s.top + rem * 0.75)
        taken.below = Math.max(taken.below, ...parts.map((p) => box.bottom - p.top))
      }
    }
    if (!always && boardsFit({ height: naturalHeight(el, box.height, rem), center: center.height, base, ...taken })) return setPlace(null)
    const next = boardsPlace({ height: box.height, center: center.height, base, above, below })
    setPlace((was) => (was && was.top === next.top && was.min === next.min && was.tight === next.tight ? was : next))
  }
  const latest = useRef(measure)
  latest.current = measure
  useLayoutEffect(measure)
  // Панель хода под столом сменилась без нового вида стола или окно повернули. Видимая часть — тоже: стол на пределе
  // высоты вместе с ней не растёт
  useEffect(() => {
    if (base === null || !wrap.current || typeof ResizeObserver !== 'function') return
    const watch = new ResizeObserver(() => latest.current())
    watch.observe(wrap.current)
    const area = wrap.current.closest('.table-scroll')
    if (area) watch.observe(area)
    return () => watch.disconnect()
  }, [base])
  return place
}

// Стол — «стадион» (#210): я внизу по центру, остальные по номерам мест по часовой (готовые точки — seatSpots
// на все «Мест за столом», spotsBySeat); на широком окне с панелью у угла стола — я левее центра,
// точки seatSpotsWide; «как сидим» (#315) — без поворота: место 0 внизу у всех, я на своём.
// Между раздачами — и свободные места (#98). Ставка улицы — у места
// со стороны стола, в центре — улица и банк. Стол заполняет свою рамку (#97): у комнаты и у стола
// на телефоне — всё место над панелью хода. open — свои карты лицом без пальца (#86).
// onSeat — касание свободного места пересаживает меня туда; нет — свободные места только видны.
// HUD вечера (#79) — строкой у места, касание строки — подробно поверх стола
// live — стол меняется на глазах: раздачу и улицы можно проигрывать (#133); первый стол после (пере)подключения — нет.
// Заметки (Р-56, #165) — только этого телефона: точка у места, касание точки — заметка, касание имени — правка.
// Касание своего места — имени или стека — суммы ББ ↔ фишки (Р-64); моего места нет (стол на одном телефоне) — касание банка.
// table — стол в виде этого телефона: касание банка открывает «Ход раздачи» (#258), если настройка стола не выкл;
// выкл (или стола не дали) — банк как до #258
// Аватарки (#298): avatars — присланные комнатой (id игрока → аватарка), у кого нет — по умолчанию по имени;
// avatarKey 'id' — по умолчанию по id (боты); своё место — своя аватарка этого телефона. «Не показывать» — без них
export function PokerTable(props: {
  view: TableView
  table?: TableState
  open?: boolean
  live?: boolean
  onSeat?: (seat: number) => void
  avatars?: Record<string, string>
  avatarKey?: 'name' | 'id'
}) {
  const { view: v, table, open = false, live = true, onSeat, avatars, avatarKey = 'name' } = props
  useLookVersion() // аватарки включили, выключили или сменили свою — места сразу в новом
  const avatarsShown = loadAvatarsShown()
  const seatAvatar = (s: SeatView): string | null =>
    avatarsShown ? avatarOf(s.isMe ? loadMyAvatar() : avatars?.[s.id], avatarKey === 'id' && !s.isMe ? s.id : s.name) : null
  const [logOpen, setLogOpen] = useState(false)
  const handLog = table !== undefined && table.settings.liveHand !== false
  const [hudOf, setHudOf] = useState<string | null>(null)
  const [noteFor, setNoteFor] = useState<{ name: string; edit: boolean } | null>(null)
  const { notes, labels } = useNotes()
  const wrap = useRef<HTMLDivElement>(null)
  const { dealing, cooler, special } = useTableDeal(wrap, v, live)
  const drawOpen = useSeatDraw(wrap, v, live)
  const runout = useRunout(v)
  // В центре стола (#295): ривер со стрит-флешем — крупно, с именем; иначе кулер — крупно «Кулер!»
  const river = special?.kind === 'river' ? special : null
  const riverWho = river ? (v.seats.find((s) => s.id === river.playerId) ?? null) : null
  const inBB = useBigBlinds()
  const unit = inBB ? v.bb : null
  const toggleUnit = useUnitToggle(inBB)
  const hudDetailed = useHudDetailed()
  const mine = v.seats.some((s) => s.isMe)
  // «Стол: как сидим» (#315): места у всех одинаково — место 0 внизу, я — на своём; иначе я внизу.
  // Крупное своё место (big) — только когда я внизу; меня за столом нет — как прежде, место 0 внизу
  const seated = loadSeatedView()
  const mySeat = turnSeat(v.me?.seat ?? null, seated)
  const bottom = mySeat ?? 0
  // Широкое окно (#210): панель хода — у правого нижнего угла стола, точки мест — свои, справа внизу мест нет
  const wide = useWide(WIDE_TABLE_QUERY)
  // Телефон боком (Р-172): панель хода справа от стола, соседи — столбиками у боков; по три в столбике — места теснее
  const low = useWide(LOW_QUERY)
  const spots = spotsBySeat(v.maxSeats, mySeat, wide, v.stud !== null, low)
  const dense = low && v.maxSeats >= LOW_DENSE
  // Уже 390 px — всегда (#467), шире — когда бордам не хватает места (#474); широкое окно — как было
  const narrow = useWide(NARROW_QUERY)
  const desktop = useWide()
  const boards = useBoardsPlace(wrap, desktop ? null : low ? LOW_BASE : v.boards ? BOARDS_BASE : v.runs ? RUNS_BASE : null, narrow || low)
  // Стад (#395) на низком телефоне, стол со строкой программы вечера (#422) и борды, которым тесно (#467): в мой ход и после раздачи (#451) панель
  // высокая, стол под ней листается — показать моё место целиком
  const scrolled = useRef<number | null>(null) // раздача, после которой уже докрутили
  const scroll = seatScroll({
    wide,
    stud: v.stud !== null,
    program: low || table?.program !== undefined, // боком — у любого стола: на вскрытии места выше, стол может листаться
    boards: low || boards?.tight === true, // боком — у любого стола: не поместился — моё место на виду
    myTurn: v.actions?.myTurn === true,
    stage: v.stage,
    handNumber: v.handNumber,
    scrolled: scrolled.current,
  })
  useLayoutEffect(() => {
    const seat = wrap.current?.querySelector('.seat.me')
    if (!scroll || !seat) return
    if (scroll === 'end') {
      scrolled.current = v.handNumber
      // Моё место не под кнопками, а выше — человек сам ушёл вниз, к карточкам под столом: не возвращать
      const area = seat.closest('.table-scroll')
      if (area && seat.getBoundingClientRect().bottom <= area.getBoundingClientRect().bottom) return
    }
    seat.scrollIntoView({ block: 'nearest' })
  }, [scroll, boards?.min, low]) // телефон повернули, стол с бордами подрос, пока ход мой, — место снова над панелью
  const hudSeat = v.seats.find((s) => s.id === hudOf && s.hud !== null)
  const showNote = (name: string, edit: boolean) => {
    setHudOf(null)
    setNoteFor({ name, edit })
  }
  const pot = (
    <>
      Банк <strong>{stackText(v.pot, unit)}</strong>
    </>
  )
  // Рамка стола (Р-63): на широком окне стол — по центру неё, своего размера из «Настроек»; на телефоне — во всю рамку
  const feltBox = (
    <div className={`felt-box${boards ? ' boards-room' : ''}${dense ? ' dense' : ''}`} style={boards ? ({ '--boards-min': `${boards.min}px` } as CSSProperties) : undefined}>
      <div className={v.stud ? 'felt-wrap stud' : 'felt-wrap'} ref={wrap}>
        <div className="felt" />
        <div
          className={v.boards ? 'felt-center with-boards' : 'felt-center'}
          style={boards && boards.top !== null ? { top: boards.top } : undefined}
          data-fly-origin
        >
          {/* Борды игры (#337) — без улицы в центре: она в строке над столом, а место по высоте — бордам */}
          {!v.boards && <div className="muted">{v.stageLabel}</div>}
          {v.stage !== null &&
            (handLog ? (
              <button
                type="button"
                className="pot-total"
                aria-label="Банк — ход раздачи"
                aria-haspopup="dialog"
                onClick={() => setLogOpen(true)}
              >
                {pot}
              </button>
            ) : mine ? (
              <div className="pot-total">{pot}</div>
            ) : (
              <button
                type="button"
                className="pot-total"
                aria-label={inBB ? 'Банк — показать суммы в фишках' : 'Банк — показать суммы в ББ'}
                onClick={toggleUnit.toggle}
              >
                {pot}
              </button>
            ))}
          {v.pots.length > 1 &&
            v.pots.map((p) => (
              <div key={p.label}>
                {p.label} {stackText(p.amount, unit)}
              </div>
            ))}
          {v.boards ? (
            // Борды игры во время раздачи (#337, Р-125) — друг под другом, сжато: подпись «Б1» и карты в ряд
            v.boards[0].length > 0 && (
              <div className="game-boards">
                {v.boards.map((b, k) => (
                  <div key={k} className="board game-board">
                    <span className="board-tag" aria-label={`Борд ${k + 1}`}>
                      {boardTag(k)}
                    </span>
                    <CardRow cards={b} fly={boardGroup(k)} />
                  </div>
                ))}
              </div>
            )
          ) : v.runs ? (
            // Прогнали несколько раз (#167) или борды игры после раздачи (#336) — друг под другом, у каждого свой
            // победитель
            v.runs.map((run, k) => (
              <div key={run.label} className="board run-board">
                <CardRow cards={run.cards} win={run.win} fly={boardGroup(k)} />
                <span className="run-winner">
                  {run.label}: {run.winners}
                </span>
              </div>
            ))
          ) : (
            (v.board.length > 0 || runout.shown) && (
              <div className={runout.shown ? 'board runout-board' : 'board'}>
                <span>
                  {v.board.length > 0 && <CardRow cards={v.board} win={v.boardWin} fly={BOARD_GROUP} />}
                  {/* «Докрутить» (#297): карты, что вышли бы, — после борда, в пунктирной рамке, с подписью */}
                  {runout.shown && v.runout && (
                    <span className="runout-cards">
                      <CardRow cards={v.runout} />
                    </span>
                  )}
                </span>
                {runout.shown && <span className="run-winner">докрутка</span>}
              </div>
            )
          )}
          {v.paused && v.stage !== null && (
            <div>
              <strong>Перерыв</strong>
            </div>
          )}
          {v.nextHandLeft !== null && <div>Новая раздача через {v.nextHandLeft} с</div>}
        </div>
        <div className="spots">
          {v.seats.map((s) => (
            <SeatSpot
              key={s.id}
              seat={s}
              avatar={seatAvatar(s)}
              at={spots[s.seat]}
              bottom={s.seat === bottom}
              big={s.isMe && !seated}
              myCards={s.isMe ? v.myCards : null}
              myHand={s.isMe ? v.myHand : null}
              handWrap={v.boards !== null}
              open={open && !dealing}
              hudDetailed={hudDetailed}
              onHud={() => {
                setNoteFor(null)
                setHudOf(s.id)
              }}
              note={s.isMe ? null : noteOf(notes, s.name)}
              labels={labels}
              onNote={(edit) => showNote(s.name, edit)}
              unit={unit}
              onUnit={toggleUnit.toggle}
              cooler={cooler !== null && (cooler.winner === s.id || cooler.loser === s.id)}
              preflop={special?.kind === 'preflop' && s.isMe ? special.label : null}
              drawOpen={drawOpen}
              stud={v.stud?.cards ?? null}
            />
          ))}
          {v.freeSeats.map((k) => (
            <FreeSeat key={`free-${k}`} seat={k} at={spots[k]} bottom={k === bottom} onSeat={onSeat} />
          ))}
        </div>
        {river ? (
          <HandBurst
            key={`river-${v.handNumber}`}
            title={river.label}
            sub={riverWho?.isMe ? 'у вас' : (riverWho?.name ?? null)}
            big
            ms={RIVER_MS}
          />
        ) : (
          cooler && <HandBurst key={`cooler-${v.handNumber}`} title="Кулер!" big red ms={COOLER_MS} />
        )}
        {hudSeat?.hud && <HudCard name={hudSeat.name} hud={hudSeat.hud} onClose={() => setHudOf(null)} />}
        {noteFor && (
          <NotePop
            key={`${noteFor.name}/${noteFor.edit}`}
            name={noteFor.name}
            edit={noteFor.edit}
            onClose={() => setNoteFor(null)}
          />
        )}
        {toggleUnit.hint && (
          <div key={toggleUnit.hint.at} className="unit-hint" role="status">
            {toggleUnit.hint.text}
          </div>
        )}
      </div>
    </div>
  )
  // «Ход раздачи» — вне рамки стола: на широком окне рамка — контейнер размера, и fixed внутри неё держался бы за рамку
  return (
    <>
      {feltBox}
      {logOpen && table && <HandLogPop table={table} me={v.me?.id ?? null} open={open} onClose={() => setLogOpen(false)} />}
    </>
  )
}

// «Ход раздачи» (#258) — поверх стола: улицы текущей раздачи вживую (liveHandView), последний ход — внизу, на виду.
// Раздача кончилась при открытой панели — она целиком, с пометкой «раздача закончена», до закрытия (у живых карт
// журнала прошлой в столе нет — держится последний стол этой раздачи). Суммы: в фишках / в ББ — та же настройка,
// что касание своего места (Р-64). Закрыть — «✕», Esc, касание вне панели. me — я: мои карты стада по улицам (#402).
// open (#427) — «Мои карты всегда открыты», как у моего места: нет — мои закрытые рубашкой, пока не держат палец, а свои
// сброс и обмен — строкой без карт
function HandLogPop({ table, me, open, onClose }: { table: TableState; me: string | null; open: boolean; onClose: () => void }) {
  const inBB = useBigBlinds()
  const pinned = useRef<number | null>(null) // раздача, открытая касанием
  const kept = useRef<TableState | null>(null) // последний стол с ней
  const current = liveHandView(table)
  if (pinned.current === null && current) pinned.current = current.number
  if (current && current.number === pinned.current) kept.current = table
  const source = kept.current ?? table
  const view = liveHandView(source, inBB, me, open)
  const ended = view !== null && (view.ended || source !== table)
  const unit = inBB && view ? view.bb : null
  const body = useRef<HTMLDivElement>(null)
  const last = view ? JSON.stringify(view.streets) : ''
  useLayoutEffect(() => {
    const el = body.current
    if (el) el.scrollTop = el.scrollHeight
  }, [last])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="log-shade" onClick={onClose}>
      <section className="card log-pop" role="dialog" aria-label="Ход раздачи" onClick={(e) => e.stopPropagation()}>
        <div className="log-head">
          <h2 className="grow">
            Ход раздачи{view ? ` ${view.number}` : ''}
            {ended && <span className="muted log-ended"> · раздача закончена</span>}
          </h2>
          <button type="button" className="log-close" aria-label="Закрыть" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="log-units" role="group" aria-label="Суммы">
          <span className="muted">Суммы:</span>
          <button type="button" className={inBB ? '' : 'primary'} aria-pressed={!inBB} onClick={() => saveBigBlinds(false)}>
            в фишках
          </button>
          <button type="button" className={inBB ? 'primary' : ''} aria-pressed={inBB} onClick={() => saveBigBlinds(true)}>
            в ББ
          </button>
        </div>
        <div className="log-body" ref={body}>
          {view === null ? (
            <p className="muted">Раздачи сейчас нет.</p>
          ) : (
            <>
              {view.streets.map((s) => (
                <div key={s.label} className="history-street">
                  <div className="run-row">
                    <strong>{s.label}</strong>
                    <StreetCards street={s} />
                    {s.pot !== null && <span className="muted">банк {stackText(s.pot, unit)}</span>}
                  </div>
                  {s.dealt && <StreetDealtList dealt={s.dealt} open={open} />}
                  {s.moves.length > 0 && (
                    <ol className="log-moves">
                      {s.moves.map((m, k) => (
                        <li key={k}>{m}</li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
              {view.boards?.map((b, k) => b.length > 0 && (
                <div key={k} className="run-row">
                  <CardRow cards={b} size="small" />
                  <span className="muted">{k + 1}-й борд</span>
                </div>
              ))}
            </>
          )}
        </div>
      </section>
    </div>
  )
}

// Переключить суммы ББ ↔ фишки за столом (Р-64): та же настройка, что галочка в «Настройках»;
// подсказка «Суммы в ББ» / «Суммы в фишках» — на полторы секунды, новое касание показывает её заново
const UNIT_HINT_MS = 1500

function useUnitToggle(inBB: boolean): { hint: { text: string; at: number } | null; toggle: () => void } {
  const [hint, setHint] = useState<{ text: string; at: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const toggle = () => {
    saveBigBlinds(!inBB)
    setHint({ text: inBB ? 'Суммы в фишках' : 'Суммы в ББ', at: Date.now() })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHint(null), UNIT_HINT_MS)
  }
  return { hint, toggle }
}

// Анимация раздачи (#133): стол сменился на глазах — новая раздача летит к местам, новые общие карты — на стол.
// Стол только открыли, он не live, вкладка не видна или «Анимация карт» выключена — карты сразу на местах.
// Пока раздача летит — true: мои карты летят рубашкой и при «Всегда открыты», «Подглядеть» работает как всегда
const WAKE_MS = 1000
// Кулер (#262, Р-97): «Кулер!» у мест победителя и проигравшего и крупно в центре стола (#295) — столько,
// после полёта последних карт стола
const COOLER_MS = 4000
// Особые руки (#295): префлоп — скромно у моего места, после полёта карт раздачи; ривер — крупно в центре.
// Те же сроки — в казино (#296): префлоп у мест, стол — на открывшемся столе
export const PREFLOP_MS = 1500
export const RIVER_MS = 3000

// Системное «Уменьшить движение» — кулер не всплывает, даже если «Анимация карт» включена своим выбором; казино — так же
export function reducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

// Пока играет раздача — dealing; кулер прошлой раздачи на глазах — места победителя и проигравшего (иначе null);
// особая рука на глазах (#295) — special (иначе null).
// Кулер и особая рука — раз на раздачу: только когда появились на глазах (не первый стол, не возврат на вкладку)
function useTableDeal(
  ref: RefObject<HTMLDivElement | null>,
  v: TableView,
  live: boolean,
): { dealing: boolean; cooler: Cooler | null; special: SpecialHand | null } {
  const prev = useRef<DealSnapshot | null>(null)
  const prevCooler = useRef('')
  const prevSpecial = useRef('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const coolerTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const specialTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const shownAt = useRef(0) // когда вернулись на вкладку: накопленное во сне догоняет — не проигрывать
  const [dealing, setDealing] = useState(false)
  const [cooler, setCooler] = useState<Cooler | null>(null)
  const [special, setSpecial] = useState<SpecialHand | null>(null)
  const snap = tableSnapshot(v)
  const key = JSON.stringify(snap)
  const coolerKey = v.cooler ? JSON.stringify([v.handNumber, v.cooler.winner, v.cooler.loser]) : ''
  const specialKey = v.special ? JSON.stringify([v.handNumber, v.special.kind, v.special.playerId]) : ''

  // Показать found после полёта карт (wait) на ms: таймер свой у каждой надписи
  const later = <T,>(slot: typeof timer, set: (x: T | null) => void, found: T, wait: number, ms: number) => {
    clearTimeout(slot.current)
    slot.current = setTimeout(() => {
      set(found)
      slot.current = setTimeout(() => set(null), ms)
    }, wait)
  }

  // До отрисовки: карты не мелькают на местах перед полётом
  useLayoutEffect(() => {
    const before = prev.current
    prev.current = snap
    const coolerBefore = prevCooler.current
    prevCooler.current = coolerKey
    const specialBefore = prevSpecial.current
    prevSpecial.current = specialKey
    const root = ref.current
    const waking = Date.now() - shownAt.current < WAKE_MS
    if (!root || !live || waking || document.visibilityState !== 'visible' || !loadCardAnim()) return
    const plan = dealPlan(before, snap)
    if (plan) playFlights(root, plan.flights)
    if (plan?.kind === 'deal') {
      clearTimeout(timer.current)
      setDealing(true)
      timer.current = setTimeout(() => setDealing(false), flightsEnd(plan.flights))
    }
    if (before === null || reducedMotion()) return
    // Досданный на олл-ине борд летит — «Кулер!» и ривер после его последней карты; префлоп — после карт раздачи
    const wait = plan ? flightsEnd(plan.flights) : 0
    const found = v.cooler
    if (found && coolerKey !== coolerBefore) later(coolerTimer, setCooler, found, wait, COOLER_MS)
    const hand = v.special
    if (hand && specialKey !== specialBefore) later(specialTimer, setSpecial, hand, wait, hand.kind === 'river' ? RIVER_MS : PREFLOP_MS)
  }, [key, coolerKey, specialKey])

  useLandOnHide(ref, () => {
    if (document.visibilityState === 'visible') shownAt.current = Date.now()
    clearTimeout(timer.current)
    clearTimeout(coolerTimer.current)
    clearTimeout(specialTimer.current)
    setDealing(false)
    setCooler(null)
    setSpecial(null)
  })
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      clearTimeout(coolerTimer.current)
      clearTimeout(specialTimer.current)
    },
    [],
  )
  // Новая раздача началась раньше конца — кулер и ривер прошлой не держатся; префлоп — до флопа
  const same = special !== null && v.special !== null && special.kind === v.special.kind && special.playerId === v.special.playerId
  return { dealing, cooler: v.cooler ? cooler : null, special: same ? special : null }
}

// Розыгрыш кнопки (#316): новый розыгрыш на глазах — карты летят к местам рубашкой, сели — открываются,
// у старшей — «Баттон». Стол только открыли, он не live, вкладка не видна или «Анимация карт» выключена — карты
// сразу лицом. Возвращает: карты розыгрыша открыты (пока летят — false)
function useSeatDraw(ref: RefObject<HTMLDivElement | null>, v: TableView, live: boolean): boolean {
  const at = v.draw?.at ?? null
  const prev = useRef<number | null | undefined>(undefined)
  const [closed, setClosed] = useState<number | null>(null) // розыгрыш (at), чьи карты ещё летят рубашкой
  const flying = useRef<number[]>([])
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Новый розыгрыш — сначала рубашки (до отрисовки), потом полёт
  useLayoutEffect(() => {
    const before = prev.current
    prev.current = at
    if (at === null || before === undefined || before === at) return
    if (!ref.current || !live || document.visibilityState !== 'visible' || !loadCardAnim()) return
    flying.current = v.seats.filter((s) => s.draw).map((s) => s.seat)
    setClosed(at)
  }, [at])
  useLayoutEffect(() => {
    const root = ref.current
    if (closed === null || !root) return
    const flights = drawFlights(flying.current)
    playFlights(root, flights)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setClosed(null), flightsEnd(flights))
  }, [closed])
  useLandOnHide(ref, () => {
    clearTimeout(timer.current)
    setClosed(null)
  })
  useEffect(() => () => clearTimeout(timer.current), [])
  return closed === null || closed !== at
}

// У бокового края — прижато к нему
function edgeOf(at: Spot): string | null {
  return at.x <= 10 ? 'edge-l' : at.x >= 90 ? 'edge-r' : null
}

// Не моё место у самого низа (9–10 мест): на широком окне растёт вверх от точки, как моё, — не уходит под край окна (Р-63)
function lowOf(at: Spot, bottom: boolean): string | null {
  return !bottom && at.y >= 90 ? 'low' : null
}

// Свободное место между раздачами (#98): «Место N»; с onSeat — кнопка «пересесть», без — только видно
function FreeSeat(props: { seat: number; at: Spot; bottom: boolean; onSeat?: (seat: number) => void }) {
  const { seat, at, bottom, onSeat } = props
  const cls = ['seat', 'free', bottom ? 'bottom' : edgeOf(at), lowOf(at, bottom)].filter(Boolean).join(' ')
  const style = { left: `${at.x}%`, top: `${at.y}%` }
  const name = <span className="seat-name">Место {seat + 1}</span>
  if (!onSeat) {
    return (
      <div className={cls} style={style}>
        {name}
        <span className="seat-mark">свободно</span>
      </div>
    )
  }
  return (
    <button type="button" className={cls} style={style} aria-label={`Пересесть на место ${seat + 1}`} onClick={() => onSeat(seat)}>
      {name}
      <span className="seat-mark">пересесть</span>
    </button>
  )
}

// Мои открытые карты своей игры (#226) — номера карт, которые у моего места видят все (SeatView.cards: открытые —
// лицом, закрытые — null)
function seenOf(cards: (Card | null)[] | null): number[] {
  return (cards ?? []).flatMap((c, i) => (c !== null ? [i] : []))
}

// Рука у места после вскрытия. Лоуболл (#390) и бадуги (#394) — целиком: перенос — только перед картами, «Три карты» /
// «7-4-2»; остальные — в строку, лишнее обрезано
function HandMark({ name }: { name: string }) {
  if (!wholeHandName(name)) return <span className="seat-mark">{name}</span>
  const at = name.lastIndexOf(' ') + 1
  return (
    <span className="seat-mark whole">
      {name.slice(0, at)}
      <span className="hand-ranks">{name.slice(at)}</span>
    </span>
  )
}

// Карт лицом в ряду у места в стаде на семь карт (#395)
const STUD_ROW = 4

// Место у стола. bottom — нижнее по центру: растёт вверх от низа рамки, остальные — от своей точки
// в обе стороны. big — моё место крупно (я внизу): шире прочих, карты крупнее; «как сидим» (#315) — моё место
// обычного размера, мои карты — как открытые карты соседей.
// myCards — мои карты в раздаче, лицом — пока держишь палец или «всегда открыты»;
// myHand — подпись моей комбинации сейчас, у открытых карт.
// onHud — касание строки HUD (#79): подробно. hudDetailed — строка подробная, с 3-бетом (#241, #243).
// note —заметка этого телефона об игроке с этим именем (Р-56): точка у имени; onNote(false) — касание точки, onNote(true) — имени.
// Моё место (Р-64): касание имени или стека — onUnit, суммы ББ ↔ фишки; заметки о себе нет.
// avatar (#298) — аватарка у имени, высотой в строку имени: карты и фишки не сдвигает; null — без неё
function SeatSpot(props: {
  seat: SeatView
  avatar: string | null
  at: Spot
  bottom: boolean
  big: boolean
  myCards: Card[] | null
  myHand: string | null
  open: boolean
  hudDetailed: boolean
  onHud: () => void
  note: PlayerNote | null
  labels: NoteLabels
  onNote: (edit: boolean) => void
  unit: number | null // стек и ставка — в ББ (Р-62); null — фишками
  onUnit: () => void
  cooler?: boolean // кулер прошлой раздачи (#262): место подсвечено и «Кулер!» над ним, ~4 с (#295)
  preflop?: string | null // моя особая рука на префлопе (#295): место подсвечено и скромная надпись, ~1,5 с
  // Розыгрыш кнопки (#316): карты розыгрыша открыты; пока летят рубашкой — false, и кнопки «D» у мест не видно
  drawOpen?: boolean
  handWrap?: boolean // борды игры (#337): моя рука по каждому борду — целиком, в несколько строк
  // Стад (#395): сколько всего карт у каждого, 5 или 7; другая игра — null. Карты — в порядке сдачи: у соседей рубашки
  // узкие, открытые — во всю ширину карты омахи; семь моих и семь открытых на вскрытии — рядами по четыре
  stud: number | null
}) {
  const { seat: s, at, bottom, big, myCards, myHand, open, hudDetailed, onHud, note, labels, onNote, unit, onUnit, cooler = false, handWrap = false, stud } = props
  const drawOpen = props.drawOpen ?? true
  // Карта розыгрыша у места — вместо карт и руки прошлой раздачи
  const draw = s.draw
  const cardSize = big ? 'mid' : 'small'
  const preflop = props.preflop ?? null
  const unitLabel = unit === null ? 'показать суммы в ББ' : 'показать суммы в фишках'
  const marks = [
    s.place !== null && `${s.place} место`,
    s.allIn && 'олл-ин',
    !s.online && 'вне сети',
    s.outMark,
    s.folded && 'пас',
  ].filter(Boolean)
  // Под картами; у стада (#395) — в строке стека, если влезает: места по высоте на семерых впритык
  const markLine = marks.length > 0 && <span className="seat-mark">{marks.join(' · ')}</span>
  // Дро (#400): «сменил 2» — своей строкой и целиком там, где её не закроет ставка: у верхних мест она под местом —
  // пометка над картами, у остальных ставка сбоку — под картами
  const side = betSide(at)
  const swapped = s.swapped && <span className="seat-mark whole">{s.swapped}</span>
  // Омаха (#80): четыре карты у места — карты плотнее, моё место шире
  const many = stud === null && (myCards ?? s.cards ?? []).length > 2
  // Семь карт стада — рядами: мои — всегда, у соседа — когда открыто больше, чем входит в ряд (вскрытие)
  const rows = stud === 7 ? STUD_ROW : undefined
  const openCount = (s.cards ?? []).filter((c) => c !== null).length
  const cls = [
    'seat',
    bottom ? 'bottom' : edgeOf(at),
    lowOf(at, bottom),
    s.toAct && 'to-act',
    s.folded && 'folded',
    s.isMe && 'me',
    big && 'big',
    s.best && 'winner',
    s.best && s.best.length < 5 && 'short',
    many && 'many',
    cooler && 'cooler',
    preflop && 'special',
    s.swapped && side === 'below' && 'tall-top',
    stud !== null && at.y === 0 && 'top-row',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <div className={cls} style={{ left: `${at.x}%`, top: `${at.y}%` }}>
      {cooler && (
        <span className="seat-cooler" role="status">
          Кулер!
        </span>
      )}
      {preflop && <HandBurst title={preflop} ms={PREFLOP_MS} />}
      {/* Стад с bring-in (#403): позиций нет, на их месте — метка того, кто обязан начать */}
      {(s.position || s.bringIn) && <span className={s.bringIn ? 'seat-pos bring-in' : 'seat-pos'}>{s.bringIn ? 'bring-in' : s.position}</span>}
      {s.button && drawOpen && (
        <span className="seat-dealer" aria-label="кнопка">
          D
        </span>
      )}
      {s.turnLeft !== null && <span className={s.turnBank ? 'seat-timer bank' : 'seat-timer'}>{secondsText(s.turnLeft, s.turnBank)}</span>}
      <span className="seat-head">
        {props.avatar && <Avatar value={props.avatar} className="seat-avatar" />}
        {note && <NoteDot note={note} labels={labels} onOpen={() => onNote(false)} />}
        {s.isMe ? (
          <button type="button" className="seat-name" aria-label={`${s.name} (вы) — ${unitLabel}`} onClick={onUnit}>
            {s.name}
          </button>
        ) : (
          <button type="button" className="seat-name" aria-label={`${s.name} — заметка`} onClick={() => onNote(true)}>
            {s.name}
          </button>
        )}
      </span>
      {s.tag && <span className="seat-tag">{s.tag}</span>}
      {s.isMe ? (
        <button type="button" className="seat-chips" aria-label={`Стек ${stackText(s.chips, unit)} — ${unitLabel}`} onClick={onUnit}>
          {stackText(s.chips, unit)}
        </button>
      ) : (
        <span className="seat-chips">{stackText(s.chips, unit)}</span>
      )}
      {stud !== null && markLine}
      {s.hud && <HudLine hud={s.hud} onOpen={onHud} detailed={hudDetailed} />}
      {side === 'below' && swapped}
      {draw ? (
        <span className="card-row seat-draw" aria-label={drawOpen ? 'карта розыгрыша кнопки' : 'карта розыгрыша летит'}>
          <PlayingCard card={drawOpen ? draw : null} size={cardSize} fly={flyKey(drawGroup(s.seat), 0)} />
        </span>
      ) : myCards ? (
        <PeekCards
          cards={myCards}
          open={open}
          size={cardSize}
          label={myHand}
          className="seat-cards"
          fly={seatGroup(s.seat)}
          seen={seenOf(s.cards)}
          wrap={handWrap}
          perRow={rows}
        />
      ) : (
        s.cards && (
          <CardRow
            cards={s.cards}
            size={cardSize}
            fly={seatGroup(s.seat)}
            win={stud !== null && s.best && s.cards.length > s.best.length ? s.best : null}
            perRow={big || openCount > STUD_ROW ? rows : undefined}
          />
        )
      )}
      {draw && s.button && drawOpen && <span className="seat-mark draw-button">Баттон</span>}
      {!draw && s.handName && <HandMark name={s.handName} />}
      {/* Стад (#395): свои карты и есть вся рука — пятёрка отмечена в них, отдельного ряда нет */}
      {!draw && s.best && stud === null && <CardRow cards={s.best} size="small" best />}
      {stud === null && markLine}
      {side !== 'below' && swapped}
      {s.bet > 0 && <span className={`bet-chip ${side}`}>{stackText(s.bet, unit)}</span>}
    </div>
  )
}

// Панель хода внизу экрана (#97) — только в свой ход: сверху быстрые суммы и ползунок, под ними своё
// число и «Ставка» / «Рейз до» в одном ряду (открыта клавиатура — видны оба), внизу «Пас» и «Чек» / «Колл».
// Повысить можно только олл-ином — вместо ползунка кнопка «Олл-ин N». Пот-лимит (#80) — среди быстрых сумм
// «Пот», под ползунком «Не больше банка: N»; олл-ина больше «пота» нет. Фикс-лимит (#333) — без ползунка, поля
// и быстрых сумм: кнопка «Ставка N» / «Рейз до N» (фишек меньше — «Олл-ин N»), под кнопками — строка потолка.
// Обязан начать bring-in (#403) — вместо «Пас» и «Чек» / «Колл» одна «Bring-in N», рядом «Ставка N» или «Олл-ин N».
// who — за кого ход на одном телефоне («Ход: имя»); null — свои: «Ваш ход».
// left — секунд на мой ход (таймер стола); bank — мой запас (#223), секунд, null — запаса нет; onBank — запас
// уже идёт, тогда left — его секунды; online — есть связь: без неё кнопки неактивны.
// Быстрые суммы — свои кнопки этого телефона (Р-62); bb — большой блайнд раздачи: суммы на кнопках — в ББ,
// если так выбрано в «Настройках»; число в поле — всегда фишками.
// Ползунок (Р-69): по бокам «−» и «+» на шаг из «Настроек» (1 ББ или 0,5 ББ), под суммой — «N % банка · сумма»
export function ActionsCard(props: {
  actions: ActionsView
  bb: number
  who: string | null
  left?: number | null
  bank?: number | null
  onBank?: boolean
  online: boolean
  onAct: (body: Extract<ClientBody, { type: 'act' }>) => void
}) {
  const { actions: a, bb, who, left = null, bank = null, onBank = false, online, onAct: act } = props
  const unit = useBbUnit(bb)
  const money = (n: number) => stackText(n, unit)
  const r = a.raise
  // Фикс-лимит (#333): рейз — одна сумма: своя кнопка в ряду с «Пас» и «Колл», ползунка и поля суммы нет
  const fixed = a.fixed !== undefined
  const slider = a.myTurn && !fixed ? betSlider(r) : null
  const handBb = r?.spot.bb ?? bb
  const step = betStepChips(useBetStep(), handBb)
  const [text, setText] = useState(r ? String(r.min) : '')
  const to = parseChips(text)
  const okTo = r !== null && to !== null && to >= r.min && to <= r.max

  function confirmRaise(e: FormEvent) {
    e.preventDefault()
    if (!r || to === null || !okTo) return
    act({ type: 'act', action: to === r.max && r.allIn ? { type: 'allin' } : { type: 'raise', to } })
  }

  // Телефон боком (Р-172): клавиатура оставляет от окна полоску — поле суммы докрутить в неё, когда окно сжалось
  const amountField = useRef<HTMLInputElement>(null)
  const low = useWide(LOW_QUERY)
  useEffect(() => {
    if (!low) return
    const show = () => {
      const field = amountField.current
      if (field && document.activeElement === field) field.scrollIntoView({ block: 'nearest' })
    }
    show()
    window.addEventListener('resize', show)
    return () => window.removeEventListener('resize', show)
  }, [low])

  const setAmount = (n: number) => setText(String(n))
  const off =!a.myTurn || !online
  const raiseLabel = r && to === r.max && r.allIn ? 'Олл-ин' : r?.label === 'Ставка' ? 'Ставка' : 'Рейз до'
  return (
    <section className="dock actions">
      <p className="dock-title">{who !== null ? `Ход: ${who}` : turnTitle(left, bank, onBank)}</p>
      {slider && r && (
        <form className="bet-form" onSubmit={confirmRaise}>
          <div className="quick-row">
            {r.quick.map((q) => (
              <button key={q.label} type="button" onClick={() => setAmount(q.to)}>
                <span>{q.label}</span> <span className="num">{money(q.to)}</span>
              </button>
            ))}
            {r.allIn && (
              <button type="button" onClick={() => setAmount(r.max)}>
                <span>Олл-ин</span> <span className="num">{money(r.max)}</span>
              </button>
            )}
          </div>
          <BetRange slider={slider} amount={to ?? r.min} step={step} stepText={stackText(step, handBb)} onChange={setAmount} />
          {r.potLimit !== null && <p className="muted dock-note">Не больше банка: {money(r.potLimit)}</p>}
          <div className="dock-row">
            <input
              ref={amountField}
              className="bet-amount"
              inputMode="numeric"
              pattern="[0-9 ]*"
              aria-label={`Сумма — от ${formatNumber(r.min)} до ${formatNumber(r.max)}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="big primary grow" disabled={off || !okTo}>
              {raiseLabel} {to !== null ? money(to) : '…'}
            </button>
          </div>
          {to !== null && <p className="muted dock-note bet-share">{betShareText(r.spot, to, unit)}</p>}
        </form>
      )}
      <div className={a.bringIn ? 'action-grid payer' : 'action-grid'}>
        {!a.bringIn && (
          <button type="button" className="big danger" disabled={off} onClick={() => act({ type: 'act', action: { type: 'fold' } })}>
            Пас
          </button>
        )}
        {a.bringIn ? (
          a.bringIn.amount !== null && (
            <button type="button" className="big primary" disabled={off} onClick={() => act({ type: 'act', action: { type: 'bringin' } })}>
              Bring-in {money(a.bringIn.amount)}
              {a.bringIn.allIn && ' — олл-ин'}
            </button>
          )
        ) : a.check ? (
          <button type="button" className="big primary" disabled={off} onClick={() => act({ type: 'act', action: { type: 'check' } })}>
            Чек
          </button>
        ) : (
          <button type="button" className="big primary" disabled={off} onClick={() => act({ type: 'act', action: { type: 'call' } })}>
            Колл {money(a.call)}
          </button>
        )}
        {fixed && r && (
          <button
            type="button"
            className="big cashout"
            disabled={off}
            onClick={() => act({ type: 'act', action: { type: 'raise', to: r.min } })}
          >
            {r.label === 'Ставка' ? 'Ставка' : 'Рейз до'} {money(r.min)}
          </button>
        )}
        {!slider && a.allIn !== null && (
          <button type="button" className="big cashout" disabled={off} onClick={() => act({ type: 'act', action: { type: 'allin' } })}>
            Олл-ин {money(a.allIn)}
          </button>
        )}
      </div>
      {fixed && <p className="muted dock-note">{a.fixed}</p>}
    </section>
  )
}

// Ползунок суммы (Р-69): палец — по шкале (после флопа — доли банка, до флопа — ББ) с прилипанием к круглым
// суммам; колесо мыши над ним и «−»/«+» по бокам — на шаг (1 ББ или 0,5 ББ), страница не крутится.
// Колесо — своим слушателем: у React он пассивный и не может отменить прокрутку
function BetRange(props: { slider: BetSlider; amount: number; step: number; stepText: string; onChange: (n: number) => void }) {
  const { slider, amount, step, stepText, onChange } = props
  const ref = useRef<HTMLInputElement>(null)
  const latest = useRef({ slider, amount, step, onChange })
  latest.current = { slider, amount, step, onChange }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return
      e.preventDefault()
      const { slider, amount, step, onChange } = latest.current
      onChange(stepAmount(slider, amount, e.deltaY < 0 ? 1 : -1, step))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  return (
    <div className="bet-range-row">
      <button
        type="button"
        className="bet-step"
        aria-label={`Меньше на ${stepText}`}
        disabled={amount <= slider.min}
        onClick={() => onChange(stepAmount(slider, amount, -1, step))}
      >
        −
      </button>
      <input
        ref={ref}
        type="range"
        className="bet-range"
        aria-label="Сумма ставки"
        min={0}
        max={SLIDER_TRACK}
        step={1}
        value={sliderIndex(slider, amount)}
        onChange={(e) => onChange(sliderAmount(slider, Number(e.target.value)))}
      />
      <button
        type="button"
        className="bet-step"
        aria-label={`Больше на ${stepText}`}
        disabled={amount >= slider.max}
        onClick={() => onChange(stepAmount(slider, amount, 1, step))}
      >
        +
      </button>
    </div>
  )
}

// Свои кнопки: докуп и пропуск раздач
function MyCard({ room, table, view: v, amounts }: { room: Room; table: TableState; view: TableView; amounts: number[] }) {
  const [asking, setAsking] = useState(false)
  const [text, setText] = useState('')
  const { rebuyMaxBB, bb, startingStack } = table.settings
  const limit = rebuyMaxBB === null ? null : rebuyMaxBB * bb
  const options = [...new Set([startingStack, ...amounts])].filter((x) => limit === null || x <= limit)
  const amount = parseChips(text)
  const me = v.me

  function ask(n: number) {
    if (room.send({ type: 'rebuy', amount: n })) setAsking(false)
  }

  if (!me) return null
  const t = v.tournament
  if (t) {
    // Турнир (#78): докупов нет; выбыл, а ребай открыт — «Ребай» сам, без одобрения ведущего; в перерыв — «Аддон» (#358)
    return (
      <section className="card">
        <h2>Мои фишки</h2>
        <p>Бай-ин {formatRub(t.buyIn * 100)}</p>
        {t.canRebuy && (
          <button type="button" className="big rebuy wide" disabled={!room.online} onClick={() => room.send({ type: 'tournamentRebuy' })}>
            Ребай за {formatRub(t.buyIn * 100)} — стек {formatNumber(startingStack)}
          </button>
        )}
        {/* Аддон (#358): в перерыв между раздачами, у кого есть фишки, один раз */}
        {t.canAddon && t.addon && (
          <button type="button" className="big rebuy wide" disabled={!room.online} onClick={() => room.send({ type: 'tournamentAddon' })}>
            Аддон за {formatRub(t.addon.price * 100)} — +{formatNumber(t.addon.chips)} фишек
          </button>
        )}
        {t.addonTaken && <p className="muted">Аддон взят</p>}
        {me.place !== null && !t.ended && !t.canRebuy && <p className="muted">Вы выбыли: {me.place} место</p>}
        {/* Турнир (#323): отошедшего сдают — блайнды и анте идут, карты сбрасываются сами */}
        {me.sittingOut && (
          <p className="muted">Вы отошли: {v.bringIn ? 'анте и bring-in' : 'блайнды и анте'} идут, карты сбрасываются сами</p>
        )}
        <button type="button" className="big wide" onClick={() => room.send({ type: 'sitOut', sittingOut: !me.sittingOut })}>
          {me.sittingOut ? 'Вернуться' : 'Отойти'}
        </button>
      </section>
    )
  }
  return (
    <section className="card">
      <h2>Мои фишки</h2>
      <p>
        Закуплено: {formatNumber(table.players.find((p) => p.id === me.id)?.buyIn ?? 0)}
      </p>
      {v.myRebuy !== null ? (
        <p className="muted">Запрос на докуп {formatNumber(v.myRebuy)} ждёт ведущего</p>
      ) : rebuyMaxBB === 0 ? (
        <p className="muted">Докупы за этим столом выключены</p>
      ) : asking ? (
        <>
          <div className="amounts">
            {options.map((n) => (
              <button key={n} type="button" className="big rebuy" onClick={() => ask(n)}>
                {formatNumber(n)}
              </button>
            ))}
          </div>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              if (amount !== null) ask(amount)
            }}
          >
            <input
              className="grow"
              inputMode="numeric"
              pattern="[0-9 ]*"
              placeholder="Другая сумма"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="big primary" disabled={amount === null || (limit !== null && amount > limit)}>
              Попросить
            </button>
          </form>
          {limit !== null && <p className="muted">Не больше {formatNumber(limit)} за раз</p>}
          <button type="button" className="big wide" onClick={() => setAsking(false)}>
            Отмена
          </button>
        </>
      ) : (
        <button type="button" className="big rebuy wide" onClick={() => setAsking(true)}>
          Попросить докуп
        </button>
      )}
      {v.canStraddle && !me.sittingOut && (
        <StraddleNextButton on={me.straddleNext} mine mark={v.straddleMark} onToggle={(on) => room.send({ type: 'straddleNext', on })} />
      )}
      <SitOutButtons room={room} me={me} owes={v.backOwesBB} noBlinds={v.bringIn !== null} />
    </section>
  )
}

// Страддл по желанию (#377, Р-135): «Страддл в мою раздачу UTG» — переключатель (нажат — primary). mine — у себя в «Мои
// фишки»; иначе — ведущий за игрока в управлении столом или на столе на одном телефоне. mark (#378) — какая отметка
// у стола: с рестраддлом подпись говорит и об удвоении; у обязательного с рестраддлом — «Рестраддл в ближайшую раздачу»
export function StraddleNextButton(props: { on: boolean; mine?: boolean; mark: StraddleMark | null; onToggle: (on: boolean) => void }) {
  const { on, mine, mark, onToggle } = props
  const note =
    mark === 'restraddle'
      ? mine
        ? 'Если перед вами страддл — удвоите его вслепую'
        : 'Если перед игроком страддл — удвоит его вслепую'
      : mark === 'chain'
        ? mine
          ? 'UTG — страддл 2 ББ; если перед вами страддл — удвоите его вслепую'
          : 'UTG — страддл 2 ББ; если перед игроком страддл — удвоит его вслепую'
        : mine
          ? 'В ближайшей раздаче, где вы UTG, — страддл 2 ББ вслепую'
          : 'В ближайшей раздаче, где игрок UTG, — страддл 2 ББ вслепую'
  return (
    <>
      <button type="button" className={on ? 'big primary wide' : 'big wide'} aria-pressed={on} onClick={() => onToggle(!on)}>
        {mark === 'restraddle' ? 'Рестраддл в ближайшую раздачу' : 'Страддл в мою раздачу UTG'}
      </button>
      {on && <p className="muted">{note}</p>}
    </>
  )
}

// Кэш (#323): «Отойду перед своим BB» — переключатель, «Пропускать раздачи» — встать сразу. Вернуться после
// пропущенных раздач — «Поставить BB и играть» или «Ждать свой BB»; не пропустил или играть некому — сразу.
// noBlinds — стад с bring-in (#403): большого блайнда нет, остаются «Пропускать раздачи» и «Вернуться в раздачи»
function SitOutButtons({ room, me, owes, noBlinds }: { room: Room; me: SeatView; owes: boolean; noBlinds: boolean }) {
  const send = (back?: 'post' | 'wait') => room.send({ type: 'sitOut', sittingOut: false, ...(back ? { back } : {}) })
  if (!me.sittingOut) {
    return (
      <>
        {!noBlinds && (
          <>
            <button
              type="button"
              className={me.sitOutBB ? 'big primary wide' : 'big wide'}
              aria-pressed={me.sitOutBB}
              onClick={() => room.send({ type: 'sitOutBB', on: !me.sitOutBB })}
            >
              Отойду перед своим BB
            </button>
            {me.sitOutBB && <p className="muted">Доиграете и встанете сами перед раздачей, где BB ваш</p>}
            {me.postBB && <p className="muted">В следующей раздаче — BB вслепую</p>}
          </>
        )}
        <button type="button" className="big wide" onClick={() => room.send({ type: 'sitOut', sittingOut: true })}>
          Пропускать раздачи
        </button>
      </>
    )
  }
  if (me.waitBB && !noBlinds) {
    return (
      <>
        <p className="muted">Ждёте свой BB: вернётесь сами в раздаче, где он ваш</p>
        <button type="button" className="big primary wide" onClick={() => send('post')}>
          Поставить BB и играть
        </button>
      </>
    )
  }
  if (!owes) {
    return (
      <button type="button" className="big wide" onClick={() => send()}>
        Вернуться в раздачи
      </button>
    )
  }
  return (
    <>
      <p className="muted">Пока вас не было, раздачи шли — вернуться:</p>
      <button type="button" className="big primary wide" onClick={() => send('post')}>
        Поставить BB и играть
      </button>
      <button type="button" className="big wide" onClick={() => send('wait')}>
        Ждать свой BB
      </button>
    </>
  )
}

function HostCard(props: {
  room: Room
  table: TableState
  view: TableView
  program: ProgramView['host']
  code: string
  gameId: string | null
  onFinish: Finish
}) {
  const { room, table, view: v, program, code, gameId, onFinish } = props
  const [open, setOpen] = useState<string | null>(null) // игрок, чьи кнопки раскрыты
  const [stackText, setStackText] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [finishError, setFinishError] = useState<string | null>(null)
  const [finishing, setFinishing] = useState(false)
  const [asking, setAsking] = useState(false) // окно «Закончить игру» (#465)
  const [erasing, setErasing] = useState(false) // «Стереть» ушло на сервер, ответа ещё нет
  const hand = table.hand

  const reseatedName = room.reseated ? table.players.find((p) => p.id === room.reseated?.playerId)?.name : undefined
  const stack = parseChips(stackText) ?? (stackText.trim() === '0' ? 0 : null)

  async function shareSeat(seat: Seat, name: string) {
    setNote(await shareLink(`${name}, ваше место за столом ${code}: ${roomLink(location.href, code, seat, room.server)}`))
  }

  const t = v.tournament
  // «Закончить игру» — окно с выбором (#465); игра уже записана (закончили без связи) — выбирать нечего, вопрос
  function askFinish() {
    setFinishError(null)
    if (!gameId) setAsking(true)
    else if (!finishing && confirm('Игра уже записана в историю. Закрыть комнату у всех?')) void finish()
  }

  async function finish() {
    if (finishing) return
    setFinishing(true)
    const error = await onFinish(table)
    setFinishing(false)
    setFinishError(error)
    if (error === null) setAsking(false)
  }

  // «Не сохранять» (#465): стирает сервер — у всех сразу; своя копия — тоже по его ответу (useEraseCopy), не раньше
  // Пока ответа нет, кнопки ждут: «Записать» вдогонку легло бы игрой, которую уже стёрли. Обрыв, отказ или 10 секунд без
  // ответа (#467, eraseWait) — снова можно
  const [wait] = useState(() =>
    eraseWait((state) => {
      setErasing(state === 'waiting')
      setFinishError((error) => (state === 'silent' ? ERASE_SILENT : state === 'waiting' || error === ERASE_SILENT ? null : error))
    }),
  )
  const eraseGame = () => wait.ask(() => room.send({ type: 'finish', erase: true }))
  useEffect(() => {
    if (!room.online || room.error) wait.settle()
  }, [room.online, room.error])
  useEffect(() => wait.settle, [])

  return (
    <section className="card host">
      <h2>Ведущий</h2>

      {v.rebuyRequests.map((r) => (
        <div key={r.playerId} className="request">
          <p>
            {r.name} просит докуп {formatNumber(r.amount)}
          </p>
          <div className="row">
            <button
              type="button"
              className="big primary grow"
              onClick={() => room.send({ type: 'rebuyAnswer', playerId: r.playerId, approve: true })}
            >
              Да
            </button>
            <button
              type="button"
              className="big grow"
              onClick={() => room.send({ type: 'rebuyAnswer', playerId: r.playerId, approve: false })}
            >
              Нет
            </button>
          </div>
        </div>
      ))}

      {t?.ended && (
        <>
          <h2>Места и призы</h2>
          <TournamentResults table={table} />
        </>
      )}

      {/* «Перерыв»: новая раздача не начинается, таймер стоит, в турнире — и часы уровней; «Продолжить» — снимает.
          Между раздачами он и «Начать раздачу» — внизу экрана (HostDock, #97) */}
      {hand && (
        <button
          type="button"
          className={v.paused ? 'big primary wide' : 'big wide'}
          onClick={() => room.send({ type: 'pause', paused: !v.paused })}
        >
          {v.paused ? 'Продолжить' : 'Перерыв'}
        </button>
      )}
      {/* Перерыв по расписанию (#357) начался во время раздачи — «+5 минут» рядом с «Продолжить» */}
      {hand && v.tournament?.breakUntil != null && (
        <button type="button" className="big wide" onClick={() => room.send({ type: 'breakMore' })}>
          {BREAK_MORE_LABEL}
        </button>
      )}
      {/* Бомб-пот (#339): во время раздачи — на следующую; между раздачами кнопка внизу экрана (HostDock) */}
      {hand && v.bombMark !== null && (
        <BombNextButton marked={v.bombMark} className="wide" onToggle={() => room.send({ type: 'bombNext', on: !v.bombMark })} />
      )}
      {/* «Программа вечера» (#422): как бомб-пот — между раздачами кнопки внизу экрана */}
      {hand && program && <ProgramButtons host={program} online={room.online} className="row" onSend={(body) => room.send(body)} />}

      {/* «Стол закрыт» (#313) — в любой момент, остальные настройки — между раздачами */}
      <TableSettingsCard
        key={JSON.stringify([
          timerSettings(table.settings),
          table.settings.ante,
          table.settings.tournament?.prizes,
          table.settings.publicHud,
          table.settings.bombPot,
        ])}
        room={room}
        table={table}
        view={v}
        between={!hand}
      />

      {/* Вид стола (#77) — и во время раздачи; у всех меняется сразу */}
      <details className="table-settings">
        <summary>Вид стола</summary>
        <LookFields
          look={lookOf(table.settings)}
          backs
          disabled={!room.online}
          onChange={(look) => room.send({ type: 'look', ...look })}
        />
        {table.settings.cards !== 'phones' && <p className="muted">Карты живые — рубашка на экране не видна.</p>}
      </details>

      {hand && hand.stage !== 'showdown' && v.toActName && (
        <button type="button" className="big wide" onClick={() => room.send({ type: 'skip' })}>
          Пропустить ход: {v.toActName}
        </button>
      )}

      {hand && hand.stage === 'showdown' && !hand.cards && (
        <AwardPanel
          key={hand.number}
          table={table}
          view={v}
          online={room.online}
          onAward={(winners) => room.send({ type: 'award', winners })}
        />
      )}

      {room.reseated && (
        <div className="card reseat">
          <p>Ссылка на место «{reseatedName ?? 'игрока'}» — откройте её на новом устройстве. Старое отключено.</p>
          <button
            type="button"
            className="big primary wide"
            onClick={() => room.reseated && void shareSeat(room.reseated, reseatedName ?? '')}
          >
            Поделиться ссылкой
          </button>
          <p className="link-text">{roomLink(location.href, code, room.reseated, room.server)}</p>
          <button type="button" className="big wide" onClick={room.clearReseated}>
            Готово
          </button>
        </div>
      )}
      {note && <p className="ok">{note}</p>}

      <h2>Игроки</h2>
      <ul className="list items">
        {table.players.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="player-toggle"
              aria-expanded={open === p.id}
              onClick={() => {
                setOpen(open === p.id ? null : p.id)
                setStackText(String(p.chips))
              }}
            >
              <span className="grow">{p.name}</span>
              <span className="num">
                {formatNumber(p.chips)}
                {t ? '' : ` · закуп ${formatNumber(p.buyIn)}`}
              </span>
            </button>
            {open === p.id && (
              <div className="player-actions">
                {/* Турнир (#78): стек не правится, итог — по местам */}
                {!t && (
                  <>
                    <form
                      className="row"
                      onSubmit={(e) => {
                        e.preventDefault()
                        if (stack !== null) room.send({ type: 'setStack', playerId: p.id, chips: stack })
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
                  </>
                )}
                {v.canStraddle && (
                  <StraddleNextButton
                    on={p.straddleNext === true}
                    mark={v.straddleMark}
                    onToggle={(on) => room.send({ type: 'straddleNext', on, playerId: p.id })}
                  />
                )}
                <button
                  type="button"
                  className="big wide"
                  onClick={() => room.send({ type: 'sitOut', sittingOut: !p.sittingOut, playerId: p.id })}
                >
                  {/* Ведущий возвращает сразу, без долга BB (#323); турнир — отошёл: сдают, ход за него сразу */}
                  {v.tournament
                    ? p.sittingOut
                      ? 'Вернулся — играет сам'
                      : 'Отошёл — карты сбрасываются сами'
                    : p.sittingOut
                      ? 'Вернуть в раздачи'
                      : 'Пропускает раздачи'}
                </button>
                <MoveSeat
                  view={v}
                  seat={p.seat}
                  online={room.online}
                  onMove={(seat) => room.send({ type: 'moveSeat', seat, playerId: p.id })}
                />
                {p.id !== table.hostId && (
                  <>
                    <button type="button" className="big wide" onClick={() => room.send({ type: 'reseat', playerId: p.id })}>
                      Пересадить на новое устройство
                    </button>
                    <button
                      type="button"
                      className="big wide"
                      onClick={() => {
                        if (confirm(`Передать ведение игроку «${p.name}»?`)) room.send({ type: 'passHost', to: p.id })
                      }}
                    >
                      Передать ведение
                    </button>
                    <button
                      type="button"
                      className="big wide danger-text"
                      onClick={() => {
                        const note = t ? 'Он выбывает сейчас, его фишки уходят из игры.' : 'Его остаток запишется в журнал.'
                        if (confirm(`Убрать «${p.name}» со стола? ${note}`)) room.send({ type: 'remove', playerId: p.id })
                      }}
                    >
                      Убрать со стола
                    </button>
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {gameId && (
        <>
          <p className="ok">
            Игра записана в историю.
            {!room.online &&
              ' Комната закроется, когда вернётся связь и вы снова нажмёте «Закончить игру», — или сама через сутки.'}
          </p>
          <a className="big wide button-link" href={`#/game/${gameId}`}>
            Открыть игру
          </a>
        </>
      )}
      {finishError && !asking && <p className="warn">{finishError}</p>}
      <button
        type="button"
        className={t?.ended && !gameId ? 'big wide primary' : 'big wide danger'}
        disabled={finishing || erasing}
        aria-haspopup={gameId ? undefined : 'dialog'}
        onClick={askFinish}
      >
        Закончить игру
      </button>
      {asking && (
        <FinishPop
          ask={roomFinish(table)}
          eraseOff={room.online ? null : ERASE_OFFLINE}
          busy={finishing || erasing}
          error={finishError}
          onSave={() => void finish()}
          onErase={eraseGame}
          onClose={() => setAsking(false)}
        />
      )}
    </section>
  )
}

// Ведущий пересаживает игрока (#98) — из меню игрока: свободные места стола кнопками, между раздачами
export function MoveSeat(props: { view: TableView; seat: number; online: boolean; onMove: (seat: number) => void }) {
  const { view: v, seat, online, onMove } = props
  if (v.stage !== null) return <p className="muted">Место {seat + 1} · пересадить можно между раздачами</p>
  if (v.freeSeats.length === 0) return <p className="muted">Место {seat + 1} · свободных мест нет</p>
  return (
    <>
      <p className="muted">Место {seat + 1} · пересадить на место</p>
      <div className="amounts">
        {v.freeSeats.map((k) => (
          <button key={k} type="button" className="big" disabled={!online} onClick={() => onMove(k)}>
            {k + 1}
          </button>
        ))}
      </div>
    </>
  )
}

// «Настройки стола» ведущего между раздачами (#75): время на ход, запас времени (#223) и раздача «сама» — со следующей раздачи.
// Сохранили — форма заново из стола (key)
// Кэш (#78) — ещё и анте; турнир до «Начать турнир» — призы по местам: тогда видно, сколько пришло.
// Кому виден HUD (#79), ход раздачи по касанию банка (#258) и вскрытие (#279, только карты на телефонах) — здесь же;
// бомб-пот (#339) — только кэш с картами на телефонах: взнос, «каждые N», борды или выключить; карт не хватит — строкой.
// «Стол закрыт» (#313) — первым и в раздаче тоже: действует сразу, без «Сохранить»; остальное — только между раздачами
function TableSettingsCard(props: { room: Room; table: TableState; view: TableView; between: boolean }) {
  const { room, table, view: v, between } = props
  const saved = timerSettings(table.settings)
  const [form, setForm] = useState<TimerForm>(() => timerForm(saved.turnSeconds, saved.autoStart, saved.timeBank))
  const savedAnte = table.settings.ante ?? 0
  const [anteText, setAnteText] = useState(String(savedAnte))
  const savedHud = table.settings.publicHud === true
  const [publicHud, setPublicHud] = useState(savedHud)
  const savedLog = table.settings.liveHand !== false // ход раздачи по касанию банка (#258); нет поля — вкл
  const [liveHand, setLiveHand] = useState(savedLog)
  const phones = table.settings.cards === 'phones'
  const savedMuck = table.settings.muck ?? null // вскрытие (#279); нет поля — все открывают
  const [muck, setMuck] = useState<MuckMode | null>(savedMuck)
  // Бомб-пот (#339): только кэш с картами на телефонах; нет поля — выключен
  const bombShown = bombPotShown(table.settings.cards, table.settings.format ?? 'cash')
  const savedBomb = table.settings.bombPot ?? null
  const [bombForm, setBombForm] = useState(() => bombPotForm(savedBomb))
  const bomb = bombShown ? bombPotOf(bombForm) : { ok: true as const, bombPot: savedBomb }
  const bombError = !bomb.ok ? bomb.error : bombSettingsError({ ...table.settings, bombPot: bomb.bombPot ?? undefined })
  const bombChanged = bomb.ok && JSON.stringify(bomb.bombPot) !== JSON.stringify(savedBomb)
  const savedPrizes = table.settings.tournament?.prizes ?? null
  const [prizesOwn, setPrizesOwn] = useState(savedPrizes !== null)
  const [prizes, setPrizes] = useState<string[]>(() => (savedPrizes ?? []).map(String))
  const turn = turnSecondsOf(form.choice, form.text)
  const bank = timeBankOf(turn.ok ? turn.seconds : null, form.bank)
  const t = v.tournament
  const ante = t ? savedAnte : (parseChips(anteText) ?? (anteText.trim() === '0' ? 0 : null))
  const editPrizes = t !== null && !t.started
  const ownPrizes = prizesOf(prizes)
  const newPrizes = prizesOwn ? (ownPrizes.ok ? ownPrizes.prizes : undefined) : null
  const prizesChanged = editPrizes && newPrizes !== undefined && JSON.stringify(newPrizes) !== JSON.stringify(savedPrizes)
  const ok = turn.ok && ante !== null && newPrizes !== undefined && bombError === null
  const changed =
    turn.ok &&
    (turn.seconds !== saved.turnSeconds ||
      bank !== saved.timeBank ||
      form.autoStart !== saved.autoStart ||
      ante !== savedAnte ||
      prizesChanged ||
      publicHud !== savedHud ||
      liveHand !== savedLog ||
      muck !== savedMuck ||
      bombChanged)

  function save() {
    if (!turn.ok || ante === null) return
    room.send({
      type: 'tableSettings',
      turnSeconds: turn.seconds,
      timeBank: bank,
      autoStart: form.autoStart,
      publicHud,
      liveHand,
      ...(phones && muck !== savedMuck ? { muck } : {}),
      // Бомб-пот (#339): null — выключить
      ...(bombShown && bombChanged && bomb.ok ? { bombPot: bomb.bombPot } : {}),
      ...(t ? {} : { ante }),
      ...(prizesChanged && newPrizes !== undefined ? { prizes: newPrizes } : {}),
    })
  }

  return (
    <details className="table-settings">
      <summary>Настройки стола</summary>
      <ClosedField
        closed={table.settings.closed === true}
        disabled={!room.online}
        onChange={(closed) => room.send({ type: 'closeTable', closed })}
      />
      {!between && <p className="muted">Остальные настройки — между раздачами.</p>}
      {between && (
        <>
          {v.handNumber > 0 && <ShuffleField view={v} disabled={!room.online} onShuffle={() => room.send({ type: 'shuffleSeats' })} />}
          {saved.autoStart !== 'off' && !v.paused && (
            <p className="muted">Раздача начнётся сама — чтобы спокойно поменять, сначала «Перерыв».</p>
          )}
          <TimerFields form={form} onChange={setForm} />
          {!t && (
            <label className="field">
              Анте, фишек — 0, если нет
              <input inputMode="numeric" pattern="[0-9 ]*" value={anteText} onChange={(e) => setAnteText(e.target.value)} />
            </label>
          )}
          {!t && ante === null && <p className="warn">Анте — целое число фишек, не меньше нуля</p>}
          {editPrizes && (
            <PrizeFields
              own={prizesOwn}
              prizes={prizes}
              players={table.players.length}
              onChange={(own, list) => {
                setPrizesOwn(own)
                setPrizes(list)
              }}
            />
          )}
          <HudFields all={publicHud} onChange={setPublicHud} />
          <LiveHandField on={liveHand} onChange={setLiveHand} />
          {phones && <MuckFields muck={muck} onChange={setMuck} />}
          {!t && bombShown && <BombPotFields form={bombForm} error={bombError} onChange={setBombForm} />}
          <button type="button" className="big primary wide" disabled={!changed || !ok || !room.online} onClick={save}>
            Сохранить
          </button>
          <p className="muted">Действует со следующей раздачи.</p>
        </>
      )}
    </details>
  )
}

// «Перемешать места» (#316) в «Настройках стола» — после первой раздачи, между раздачами (до неё — внизу экрана,
// рядом с «Начать раздачу»). Турнир начат — кнопка неактивна, под ней — почему
export function ShuffleField(props: { view: TableView; disabled: boolean; onShuffle: () => void }) {
  const { view: v, disabled, onShuffle } = props
  return (
    <fieldset className="players-pick">
      <legend className="muted">Места</legend>
      <button type="button" className="big wide" disabled={disabled || !v.canShuffle} onClick={onShuffle}>
        Перемешать места
      </button>
      <p className="muted">
        {v.tournament?.started
          ? `${SHUFFLE_TOURNAMENT}.`
          : 'Игроки случайно пересаживаются, затем каждому — по карте: у старшей — баттон следующей раздачи.'}
      </p>
    </fieldset>
  )
}

// «Стол закрыт» (#313): переключатель ведущего — действует сразу, у всех
function ClosedField(props: { closed: boolean; disabled: boolean; onChange: (closed: boolean) => void }) {
  const { closed, disabled, onChange } = props
  return (
    <fieldset className="players-pick">
      <legend className="muted">Вход по ссылке</legend>
      <label className="check">
        <input type="checkbox" checked={closed} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        Стол закрыт
      </label>
      <p className="muted">
        {closed
          ? 'Новые по ссылке не садятся. Кто уже за столом, возвращается на своё место после обрыва и со своего телефона.'
          : 'Ссылка открыта: по ней садится любой. Закройте, когда все собрались, — свои места никто не потеряет.'}
      </p>
    </fieldset>
  )
}

// Торги закрыты: ведущий отмечает победителя каждого банка. Новая раздача — отметки заново (key)
export function AwardPanel(props: {
  table: TableState
  view: TableView
  online: boolean
  onAward: (winners: string[][]) => void
}) {
  const { table, view: v, online, onAward } = props
  const [winners, setWinners] = useState<string[][]>(() => defaultWinners(table))
  return (
    <div className="award">
      <p>Отметьте победителя каждого банка; несколько — поделят поровну</p>
      {v.pots.map((pot, k) => (
        <div key={pot.label}>
          <p>
            <strong>
              {pot.label} {formatNumber(pot.amount)}
            </strong>
          </p>
          <div className="amounts">
            {pot.eligible.map((p) => (
              <button
                key={p.id}
                type="button"
                className={winners[k]?.includes(p.id) ? 'big primary' : 'big'}
                aria-pressed={winners[k]?.includes(p.id) ?? false}
                onClick={() => setWinners(toggleWinner(winners, k, p.id))}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        className="big primary wide"
        disabled={!winnersReady(table, winners) || !online}
        onClick={() => onAward(winners)}
      >
        Раздать банки
      </button>
    </div>
  )
}

// Конец стола: стек и итог против закупа у каждого, кто играл, ушедшие раньше — внизу (#470); турнир — места и призы
export function FinalStacks({ table }: { table: TableState }) {
  if (table.settings.format === 'tournament') return <TournamentResults table={table} />
  const stacks = finalStacks(table)
  if (stacks.length === 0) return null
  return (
    <>
      <table className="totals">
        <tbody>
          {stacks.map((s, i) => (
            <tr key={i}>
              <td>
                {s.name}
                {s.left && <span className="muted left-note">ушёл раньше</span>}
              </td>
              <td className="num">{formatNumber(s.chips)}</td>
              <td className={s.diff > 0 ? 'num plus' : s.diff < 0 ? 'num minus' : 'num'}>{formatChips(s.diff, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Стек и итог против закупа</p>
    </>
  )
}

// Закончили без записи (#465): что стало с раздачами вечера на этом телефоне — у ведущего те же слова
const ERASE_TEXT: Record<CopyErase | 'kept', string> = {
  going: 'Ведущий закончил игру без записи — стираем раздачи этого вечера…',
  done: 'Ведущий закончил игру без записи — раздачи этого вечера стёрты и на этом телефоне',
  failed:
    'Ведущий закончил игру без записи, но на этом телефоне раздачи вечера остались: память браузера недоступна. Удалить их — «Играть» → «Прошлые вечера», «Удалить» у этого вечера.',
  kept: '«Стереть» дошло до сервера позже: у остальных за столом раздачи этого вечера стёрты. У вас игра записана — раздачи на этом телефоне остались.',
}

// Ведущий, записавший итог, — «Игра записана в историю»; остальные после «Закончить игру» — closedLine: итог в таблице
// под словами (#474). erase — игра закончена без записи (#465): стирается ли копия раздач; 'kept' — нет, игра записана
function ClosedCard({ ended, gameId, erase }: { ended: Room['ended']; gameId: string | null; erase: CopyErase | 'kept' | null }) {
  return (
    <section className="card">
      <h2>{ROOM_CLOSED}</h2>
      {erase && <p className={erase === 'failed' ? 'warn' : undefined}>{ERASE_TEXT[erase]}</p>}
      {gameId ? (
        <p className="ok">Игра записана в историю</p>
      ) : ended?.reason === FINISHED ? (
        <p>{closedLine(ended.table)}</p>
      ) : (
        !erase && ended?.reason && <p className="muted">{ended.reason}</p>
      )}
      {ended?.table && <FinalStacks table={ended.table} />}
      {gameId && (
        <a className="big primary wide button-link" href={`#/game/${gameId}`}>
          Открыть игру
        </a>
      )}
      <a className={gameId ? 'big wide button-link' : 'big primary wide button-link'} href="#/poker">
        К покеру
      </a>
    </section>
  )
}
