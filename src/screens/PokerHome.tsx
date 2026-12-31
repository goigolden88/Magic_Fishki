import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { BOT_LEVELS, type BotLevel } from '../calc/bot'
import {
  BOT_AUTO_START_DEFAULT,
  BOT_GAME_DEFAULT,
  BOT_GAMES,
  BOT_LEVEL_DEFAULT,
  BOTS_DEFAULT,
  BOTS_MAX,
  BOTS_MIN,
  startBotTable,
  type BotGame,
  type BotTable,
} from '../calc/botTable'
import { clockLine } from '../calc/clockForm'
import { BOTS_ERASE_FAILED, BOTS_FINISH_ASK, botsFinish, handsPlayed } from '../calc/finishGame'
import { botsEvening, eveningBalanceText, eveningDay, eveningLine, eveningResult, type EveningSummary, type SavedHand } from '../calc/evenings'
import { formatChips, formatNumber, formatTenths, parseChips } from '../calc/format'
import { lastGameText } from '../calc/lastGame'
import { LOCAL_MAX_SEATS, localStartError, startLocalTable } from '../calc/localTable'
import { allPicked, toggleAll } from '../calc/pick'
import { createFailure, DEFAULT_SERVER, NO_CONNECTION, parseRoomLink, roomHash, roomsUrl, serverBase } from '../calc/pokerLink'
import { lookOf } from '../calc/pokerLook'
import {
  DEFAULT_GAME,
  gameSettings,
  QUICK_ROOM_DEFAULT,
  quickRoomHost,
  quickRoomSettings,
  quickRoomText,
  roomSettings,
  type GameChoice,
  type QuickRoom,
} from '../calc/quickRoom'
import { formSettings, tournamentForm, type TournamentForm } from '../calc/tournamentForm'
import type { Regular } from '../model'
import { PROTOCOL_VERSION, type CreateRoomRequest, type CreateRoomResponse } from '../poker/protocol'
import { DEFAULT_SETTINGS, type AutoStart, type Felt } from '../poker/table'
import { formatDate, today } from '../dates'
import { handsFileName, handsText } from '../calc/handText'
import { allHands, deleteEvening, eveningRecords, getSettings, listEvenings } from '../store/db'
import { useRemoteVersion } from '../sync/instance'
import { download } from './download'
import { ulid } from '../ulid'
import { LookFields } from './LookFields'
import { CasinoPickCard, startLastCasino } from './CasinoPick'
import { loadLastCasino } from './casinoStake'
import { casinoLine, type LastCasino } from '../calc/savedCasino'
import { FinishPop } from './FinishPop'
import { BOTS_HASH } from './PokerBots'
import { LOCAL_HASH, NO_STORAGE } from './PokerLocal'
import { CLOCK_HASH, removeClock, useClock, useClockTick } from './TournamentClock'
import { TRAINER_HASH } from './Trainer'
import { useVideoPoker, VIDEO_HASH } from './VideoPoker'
import { TRAINER_SIDES_MAX } from '../calc/trainerView'
import { VIDEO_BET_MAX, videoLine } from '../calc/videoPoker'
import { trainerHashOf } from '../calc/trainerFromHand'
import { HandHistory } from './PokerRoom'
import { SessionReport } from './SessionReport'
import {
  clearBotTable,
  clearLocalTable,
  forgetBotHistory,
  loadBotTable,
  loadLastGame,
  loadLocalTable,
  loadMe,
  loadOwnGames,
  loadPassword,
  loadQuickRoom,
  loadSeat,
  loadSeats,
  loadServer,
  saveBotTable,
  saveLocalTable,
  saveMe,
  savePassword,
  saveSeat,
  storageWorks,
} from './pokerStorage'
import { GameFields, LiveHandField, RoomFields, roomChoiceOf, roomFormOf, TableFields, type RoomForm } from './RoomFields'
import { AutoStartField } from './TimerFields'
import { BotFlagFields, type BotFlags } from './BotFlagFields'
import { FormatFields } from './Tournament'

const GUEST = '' // «Вы за столом» — не из постоянных

// «Играть» (Р-14, Р-19; до #126 — «Покер онлайн»): новая комната, вход по ссылке или коду, свои комнаты.
// Учёт вечера от этого экрана не зависит: нет сети — он работает как раньше
export function PokerHomeScreen() {
  const [creating, setCreating] = useState<'room' | 'local' | 'bots' | 'casino' | null>(null)
  const [firstTime, setFirstTime] = useState(false) // форму открыла «Быстрая комната» без пароля
  // Своя «Быстрая комната» (Р-62) — из «Настроек» этого телефона; не задана — начальные значения формы
  const [quick, setQuick] = useState<{ players: Regular[]; buyin: number; room: QuickRoom | null } | null>(null)
  const [quickBusy, setQuickBusy] = useState(false)
  const [quickError, setQuickError] = useState<string | null>(null)
  const quickSending = useRef(false) // двойное касание — одна комната
  const [local, setLocal] = useState(() => loadLocalTable() !== null)
  const [bots, setBots] = useState(() => loadBotTable() !== null)
  const [askingBots, setAskingBots] = useState(false)
  const [botsError, setBotsError] = useState<string | null>(null)
  const [erasedBots, setErasedBots] = useState(0) // вечер с ботами стёрт здесь — «Прошлые вечера» читаются заново
  // «Прошлый раз» казино на этом устройстве (#376): есть — «Как в прошлый раз» на карточке «Казино»
  const [lastCasino] = useState(loadLastCasino)
  const [lastBusy, setLastBusy] = useState(false)
  const [lastError, setLastError] = useState<string | null>(null)
  const [linkText, setLinkText] = useState('')
  const rooms = Object.entries(loadSeats())
  const parsed = parseRoomLink(linkText)
  const link = parsed && !('error' in parsed) ? parsed : null

  useEffect(() => {
    void getSettings().then((s) => setQuick({ players: s.players, buyin: s.defaultBuyin, room: loadQuickRoom() }))
  }, [])

  // «Как в прошлый раз» (#376): казино-стол той же игры или новая «только казино» из тех же людей
  async function sameAsLast(last: LastCasino) {
    setLastBusy(true)
    try {
      await startLastCasino(last)
    } catch {
      setLastError('Не удалось открыть казино — попробуйте ещё раз')
      setLastBusy(false)
    }
  }

  function openForm(first: boolean) {
    setFirstTime(first)
    setQuickError(null)
    setCreating('room')
  }

  // «Быстрая комната» (#127): своя из «Настроек» (Р-62) или начальные значения формы, играют все постоянные,
  // ведущий — кем был в прошлый раз.
  // Пароль не запомнен или телефон не знает, кто ведущий, — форма
  async function quickRoom() {
    if (!quick || quickSending.current) return
    const password = loadPassword()
    const me = quickRoomHost(quick.players, loadMe())
    if (password === '' || !me) {
      openForm(password === '')
      return
    }
    quickSending.current = true
    setQuickBusy(true)
    setQuickError(null)
    const failure = await sendCreate(
      {
        v: PROTOCOL_VERSION,
        password,
        name: me.name,
        regularId: me.id,
        roster: quick.players,
        settings: quickRoomSettings(quick.buyin, quick.room, loadOwnGames()),
      },
      me.id,
    )
    quickSending.current = false
    setQuickBusy(false)
    if (failure) setQuickError(failure.error)
  }

  // Стол на телефоне один: идёт — второй не начать, пока не закончен или не удалён
  function removeLocal() {
    if (!confirm('Удалить стол на этом телефоне? Игра в историю не запишется.')) return
    clearLocalTable()
    setLocal(false)
  }

  // Стол с ботами (#117) — тоже один, свой: «Закончить» стирает его без записи в учёт; раздачи — в «Прошлых вечерах».
  // Окно — как за столом (#466): «Не сохранять» стирает и раздачи; раздач ещё не было — короткий вопрос
  const askedBots = askingBots ? loadBotTable() : null
  function askBots() {
    const table = loadBotTable()
    if (table && handsPlayed(table.table) > 0) setAskingBots(true)
    else if (confirm(BOTS_FINISH_ASK)) removeBots()
  }

  function removeBots() {
    clearBotTable()
    setBots(false)
    setAskingBots(false)
    setBotsError(null)
  }

  async function eraseBots(table: BotTable) {
    removeBots()
    try {
      await deleteEvening(botsEvening(table.id, table.table, table.meId).id)
      setErasedBots((n) => n + 1)
    } catch {
      setBotsError(BOTS_ERASE_FAILED)
    }
  }

  function enter(e: FormEvent) {
    e.preventDefault()
    if (!link) return
    // Как открытие ссылки (app.tsx): место — с сервером из ссылки, сервер — в адресе; «Настройки» не трогаем
    if (link.seat) saveSeat(link.code, { ...link.seat, server: link.server })
    location.hash = roomHash(link.code, undefined, link.server)
  }

  const last = continueOf()

  return (
    <main className="screen poker-home">
      <header className="bar">
        <a className="bar-link" href="#/">
          ← Игры
        </a>
        <a className="bar-link" href="#/help" aria-label="Справка">
          ?
        </a>
      </header>
      <h1>Играть</h1>

      {/* #209: последняя открытая незаконченная игра — вернуться одним касанием */}
      {last && (
        <section className="continue-strip" aria-label="Последняя игра">
          <div className="continue-text">
            <p className="continue-kicker">Последняя игра</p>
            <p className="continue-title">{last.title}</p>
            <p className="continue-line">{last.line}</p>
          </div>
          <a className="big button-link continue-go" href={last.href}>
            Продолжить
          </a>
        </section>
      )}

      <p className="muted lead">Комната по ссылке для всех телефонов, стол на одном телефоне, игра против ботов, казино, видеопокер, тренажёр или часы для живых фишек.</p>

      {creating === 'room' ? (
        <NewRoomCard first={firstTime} onCancel={() => setCreating(null)} />
      ) : creating === 'local' ? (
        <NewLocalCard onCancel={() => setCreating(null)} />
      ) : creating === 'bots' ? (
        <NewBotsCard onCancel={() => setCreating(null)} />
      ) : creating === 'casino' ? (
        <CasinoPickCard onCancel={() => setCreating(null)} />
      ) : (
        // Режимы карточками (#209): телефон — колонкой, от 600 px — по два, от 1024 px — по три
        <div className="modes">
          <ModeCard suit="♠" title="Комната по ссылке" text="У каждого карты на своём телефоне">
            {quick && <p className="mode-note">{quickRoomText(quick.buyin, quick.room, loadOwnGames())}</p>}
            {quickError && <p className="warn">{quickError}</p>}
            <div className="mode-buttons">
              <button type="button" className="big primary" disabled={!quick || quickBusy} onClick={() => void quickRoom()}>
                {quickBusy ? 'Создаём…' : 'Быстрая комната'}
              </button>
              <button type="button" className="big" onClick={() => openForm(false)}>
                Настроить…
              </button>
            </div>
          </ModeCard>

          <ModeCard suit="♥" red title="Стол на этом телефоне" text="Один телефон ведёт игру для всей компании">
            <p className="mode-note">До {LOCAL_MAX_SEATS} гостей</p>
            {local ? (
              <div className="mode-buttons">
                <a className="big primary button-link" href={LOCAL_HASH}>
                  Продолжить
                </a>
                <button type="button" className="big danger-text" onClick={removeLocal}>
                  Удалить стол
                </button>
              </div>
            ) : (
              <div className="mode-buttons">
                <button type="button" className="big primary" onClick={() => setCreating('local')}>
                  Открыть стол
                </button>
              </div>
            )}
          </ModeCard>

          {/* Стол с ботами — свой: «Стол на этом телефоне» ему не мешает */}
          <ModeCard suit="♦" red title="Против ботов" text="Без сети, соперники — программа">
            <p className="mode-note">
              От {BOTS_MIN} до {BOTS_MAX} ботов
            </p>
            {botsError && <p className="warn">{botsError}</p>}
            {bots ? (
              <div className="mode-buttons">
                <a className="big primary button-link" href={BOTS_HASH}>
                  Продолжить
                </a>
                <button type="button" className="big danger-text" onClick={askBots}>
                  Закончить
                </button>
              </div>
            ) : (
              <div className="mode-buttons">
                <button type="button" className="big primary" onClick={() => setCreating('bots')}>
                  Сесть за стол
                </button>
              </div>
            )}
          </ModeCard>

          {/* #129: казино — своя игра на этом телефоне; раунды пишутся в игру учёта */}
          <ModeCard suit="♣" title="Казино" text="Раунды на одном телефоне, итог — в игру учёта">
            {lastCasino && (
              <p className="mode-note">
                {casinoLine(lastCasino.kind, lastCasino.tables, lastCasino.stake, lastCasino.players.length)}
              </p>
            )}
            {lastError && <p className="warn">{lastError}</p>}
            <div className="mode-buttons">
              <button type="button" className="big primary" onClick={() => setCreating('casino')}>
                В казино
              </button>
              {lastCasino && (
                <button type="button" className="big" disabled={lastBusy} onClick={() => void sameAsLast(lastCasino)}>
                  Как в прошлый раз
                </button>
              )}
            </div>
          </ModeCard>

          <VideoCard />

          {/* #213: калькулятор эквити, без сети; за игровыми столами его нет (Р-73) */}
          <ModeCard suit="≈" title="Тренажёр" text="Сколько банка берёт рука или диапазон">
            <p className="mode-note">До {TRAINER_SIDES_MAX} сторон, сетка 13{' '}×{' '}13</p>
            <div className="mode-buttons">
              <a className="big primary button-link" href={TRAINER_HASH}>
                Открыть тренажёр
              </a>
            </div>
          </ModeCard>

          <ClockCard />
        </div>
      )}

      {rooms.length > 0 && (
        <section className="card">
          <h2>Мои столы</h2>
          {rooms.map(([code, seat]) => (
            <a key={code} className="big wide button-link" href={roomHash(code, undefined, seat.server)}>
              Стол {code}
            </a>
          ))}
        </section>
      )}

      <form className="card" onSubmit={enter}>
        <h2>Войти по ссылке</h2>
        <label className="field">
          Ссылка или код комнаты
          <input value={linkText} onChange={(e) => setLinkText(e.target.value)} placeholder="Например, KQ7MZP" />
        </label>
        {parsed && 'error' in parsed && <p className="warn">{parsed.error}</p>}
        {linkText.trim() !== '' && !parsed && <p className="warn">Не похоже на ссылку на стол или код из 6 знаков</p>}
        <button className="big primary wide" disabled={!link}>
          Войти
        </button>
      </form>

      <PastEvenings key={erasedBots} />
      {askedBots && (
        <FinishPop
          ask={botsFinish(handsPlayed(askedBots.table))}
          eraseOff={null}
          busy={false}
          error={null}
          onSave={removeBots}
          onErase={() => void eraseBots(askedBots)}
          onClose={() => setAskingBots(false)}
        />
      )}
    </main>
  )
}

// Карточка режима (#209): значок масти, заголовок, пояснение; ниже — мелкая строка и кнопки
function ModeCard({ suit, red = false, title, text, children }: { suit: string; red?: boolean; title: string; text: string; children: ReactNode }) {
  return (
    <section className="card mode-card">
      <h2 className="mode-title">
        <span className={red ? 'mode-suit red' : 'mode-suit'} aria-hidden="true">
          {suit}
        </span>
        {title}
      </h2>
      <p className="mode-text">{text}</p>
      {children}
    </section>
  )
}

// «Видеопокер» (#458): счёт уже есть — он и сыграно раздач, иначе — какие правила
function VideoCard() {
  const game = useVideoPoker()
  return (
    <ModeCard suit="★" title="Видеопокер" text="Один против таблицы выплат">
      <p className="mode-note">{game ? videoLine(game) : `«Валеты или старше», ставка — до ${VIDEO_BET_MAX} фишек`}</p>
      <div className="mode-buttons">
        <a className="big primary button-link" href={VIDEO_HASH}>
          Играть
        </a>
      </div>
    </ModeCard>
  )
}

// «Часы турнира» (#425): часы на телефоне одни. Идут — видно здесь, а не в полосе «Последняя игра»
function ClockCard() {
  const clock = useClock()
  useClockTick(clock)
  return (
    <ModeCard suit="◷" title="Часы турнира" text="Живые карты и фишки, телефон ведёт время">
      <p className="mode-note">{clock ? clockLine(clock, Date.now()) : 'Уровни, блайнды и перерывы'}</p>
      <div className="mode-buttons">
        <a className="big primary button-link" href={CLOCK_HASH}>
          {!clock ? 'Поставить часы' : clock.endedAt === null ? 'Продолжить' : 'Открыть итог'}
        </a>
        {clock && (
          <button type="button" className="big danger-text" onClick={removeClock}>
            Удалить часы
          </button>
        )}
      </div>
    </ModeCard>
  )
}

// Полоса «Продолжить» (#209): последняя открытая игра, если её стол ещё есть на этом телефоне; иначе — полосы нет
function continueOf(): { title: string; line: string; href: string } | null {
  const last = loadLastGame()
  if (!last) return null
  const day = today()
  if (last.kind === 'bots') {
    const bots = loadBotTable()
    return bots ? { ...lastGameText(last, bots.table, day), href: BOTS_HASH } : null
  }
  if (last.kind === 'local') {
    const local = loadLocalTable()
    return local && !local.gameId ? { ...lastGameText(last, local.table, day), href: LOCAL_HASH } : null
  }
  const seat = last.code ? loadSeat(last.code) : null
  if (!seat || !last.code) return null
  return { ...lastGameText(last, null, day), href: roomHash(last.code, undefined, seat.server ?? last.server) }
}

// «Прошлые вечера» (#114): копия раздач на этом телефоне — строка на вечер (дата, стол, раздач, мой итог — #242);
// касание — итог вечера по игрокам, мой отчёт сессии (#263) и его раздачи той же карточкой, что «История раздач» за столом; «Удалить» — с вопросом.
// «Выгрузить» у вечера и «Выгрузить все» под списком — файл текстом покер-румов (Р-54).
// Вечеров нет или память браузера не читается — раздела нет (и «Выгрузить все» нет)
function PastEvenings() {
  const [evenings, setEvenings] = useState<EveningSummary[]>([])
  const [open, setOpen] = useState<{ evening: EveningSummary; hands: SavedHand[] } | null>(null)
  const [error, setError] = useState<string | null>(null)

  function reload() {
    listEvenings().then(setEvenings, () => setEvenings([]))
  }

  const remote = useRemoteVersion() // влитое с другого устройства (#265) — список вечеров перечитывается
  useEffect(reload, [remote])

  async function show(evening: EveningSummary) {
    try {
      setOpen({ evening, hands: await eveningRecords(evening.id) }) // со своими картами и столом вечера (#239)
      setError(null)
    } catch {
      setError('Не удалось прочитать раздачи с этого телефона')
    }
  }

  // «Выгрузить» (Р-54): раздачи вечера — текстом покер-румов для трекера или ИИ; evening null — все вечера одним файлом
  async function exportHands(evening: EveningSummary | null) {
    try {
      const records = evening ? await eveningRecords(evening.id) : await allHands()
      const day = evening ? eveningDay(evening) : today()
      download(handsText(records), handsFileName(day, evening === null), 'text/plain')
      setError(null)
    } catch {
      setError('Не удалось прочитать раздачи с этого телефона')
    }
  }

  async function remove(evening: EveningSummary) {
    if (!confirm(`Удалить вечер ${formatDate(eveningDay(evening))}? Его раздачи сотрутся с этого телефона.`)) return
    try {
      await deleteEvening(evening.id)
      forgetBotHistory((id) => id === evening.id) // идущий стол с ботами не запишет стёртое заново (#242)
      setOpen(null)
      setError(null)
      reload()
    } catch {
      setError('Не удалось удалить вечер')
    }
  }

  if (open) {
    return (
      <>
        <HandHistory
          hands={open.hands}
          title={`${formatDate(eveningDay(open.evening))} · ${eveningLine(open.evening)}`}
          back="← Вечера"
          top={(openHand) => (
            <>
              <EveningResultTable hands={open.hands} />
              <SessionReport hands={open.hands} onHand={openHand} />
            </>
          )}
          toTrainer={trainerHashOf}
          onClose={() => setOpen(null)}
        />
        {error && <p className="warn">{error}</p>}
        <button type="button" className="big wide" onClick={() => void exportHands(open.evening)}>
          Выгрузить
        </button>
        <button type="button" className="big wide danger-text" onClick={() => void remove(open.evening)}>
          Удалить вечер
        </button>
      </>
    )
  }
  if (evenings.length === 0) return null
  return (
    <section className="card">
      <h2>Прошлые вечера</h2>
      <p className="muted">Раздачи — на этом телефоне и в копии данных. «Выгрузить» — файл для трекера или разбора.</p>
      <ul className="list">
        {evenings.map((e) => (
          <li key={e.id} className="row">
            <button type="button" className="history-item grow" onClick={() => void show(e)}>
              <span className="history-number">{formatDate(eveningDay(e))}</span>
              <span className="history-wins">{eveningLine(e)}</span>
              {/* #242: мой итог за вечер; меня в вечере нет — без итога */}
              {e.myNet !== undefined && <span className={`num ${signClass(e.myNet)}`}>{formatChips(e.myNet, true)}</span>}
            </button>
            <button type="button" className="big danger-text" onClick={() => void remove(e)}>
              Удалить
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="big wide" onClick={() => void exportHands(null)}>
        Выгрузить все
      </button>
      {error && <p className="warn">{error}</p>}
    </section>
  )
}

function signClass(n: number): string {
  return n > 0 ? 'plus' : n < 0 ? 'minus' : ''
}

// Итог вечера (#242) — над списком раздач: кто как сыграл (я, боты, игроки комнаты, ушедшие тоже) — раздач,
// итог фишками и в ББ, больший сверху, моя строка выделена; под таблицей — сходится ли: сумма итогов ноль
function EveningResultTable({ hands }: { hands: SavedHand[] }) {
  const result = eveningResult(hands)
  const balance = eveningBalanceText(result)
  if (result.players.length === 0) return null
  return (
    <div className="evening-result">
      <h3 className="history-sub">Итог вечера</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">Игрок</th>
            <th scope="col" className="num">
              Раздач
            </th>
            <th scope="col" className="num">
              Фишки
            </th>
            <th scope="col" className="num">
              ББ
            </th>
          </tr>
        </thead>
        <tbody>
          {result.players.map((p) => (
            <tr key={p.id} className={p.me ? 'history-me' : undefined}>
              <td>{p.me && p.name !== 'Вы' ? `${p.name} (вы)` : p.name}</td>
              <td className="num">{formatNumber(p.hands)}</td>
              <td className={`num ${signClass(p.net)}`}>{formatChips(p.net, true)}</td>
              <td className={`num ${signClass(Math.round(p.bb * 10))}`}>{formatTenths(p.bb, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {balance && <p className="muted">{balance}</p>}
    </div>
  )
}

// Запрос create — у формы и у «Быстрой комнаты» (#127). Комната — на сервере из «Настроек» (Р-39).
// Удалось — пароль, ведущий и место запомнены, переход за стол; нет — текст отказа, неверный пароль забыт
async function sendCreate(body: CreateRoomRequest, meId: string): Promise<{ error: string; password: boolean } | null> {
  let res: CreateRoomResponse
  const server = serverBase(loadServer()) ?? DEFAULT_SERVER
  try {
    const r = await fetch(roomsUrl(server), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    res = (await r.json()) as CreateRoomResponse
  } catch {
    return { error: NO_CONNECTION, password: false }
  }
  if ('error' in res) {
    const f = createFailure(res.error, res.v, server)
    if (f.kind === 'password') savePassword('')
    return { error: f.text, password: f.kind === 'password' }
  }
  // Пароль верный — телефон его запомнил; место ведущего — как у всех, по коду комнаты, с её сервером (#83)
  savePassword(body.password)
  saveMe(meId)
  saveSeat(res.code, { playerId: res.playerId, token: res.token, server })
  location.hash = roomHash(res.code, undefined, server)
  return null
}

// first — открыла «Быстрая комната», пароля ещё нет
function NewRoomCard({ first, onCancel }: { first: boolean; onCancel: () => void }) {
  const [regulars, setRegulars] = useState<Regular[] | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [meId, setMeId] = useState(GUEST)
  const [myName, setMyName] = useState('')
  const [hasPassword, setHasPassword] = useState(() => loadPassword() !== '')
  const [password, setPassword] = useState('')
  // Начальные значения формы (ROOM_DEFAULTS); стек — закуп по умолчанию. Своя «Быстрая комната» (Р-62) их не меняет.
  // Свои игры (#225) — из «Настроек» этого телефона
  const [own] = useState(loadOwnGames)
  const [form, setForm] = useState<RoomForm>(() => roomFormOf(QUICK_ROOM_DEFAULT, '', 0, own))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void getSettings().then((s) => {
      setRegulars(s.players)
      setPicked(new Set(s.players.map((r) => r.id)))
      setForm((f) => ({ ...f, stack: String(s.defaultBuyin) }))
      const me = loadMe()
      setMeId(s.players.some((r) => r.id === me) ? me : (s.players[0]?.id ?? GUEST))
    })
  }, [])

  function toggle(id: string) {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    setPicked(next)
    if (id === meId && !next.has(id)) setMeId(GUEST)
  }

  // «Выбрать всех» / «Снять все»; снятый ведущий — как при снятии одной галочки
  function toggleEveryone() {
    const next = toggleAll(regularIds, picked)
    setPicked(next)
    if (!next.has(meId)) setMeId(GUEST)
  }

  const roster = (regulars ?? []).filter((r) => picked.has(r.id))
  const regularIds = (regulars ?? []).map((r) => r.id)
  const me = roster.find((r) => r.id === meId)
  const name = me ? me.name : myName.trim()
  const choice = roomChoiceOf(form, own)
  const ready = name !== '' && choice !== null && (hasPassword || password !== '') && !busy

  async function create(e: FormEvent) {
    e.preventDefault()
    if (!ready || choice === null) return
    const secret = hasPassword ? loadPassword() : password
    const body: CreateRoomRequest = {
      v: PROTOCOL_VERSION,
      password: secret,
      name,
      ...(me ? { regularId: me.id } : {}),
      roster,
      settings: roomSettings(choice, own),
    }
    setBusy(true)
    setError(null)
    const failure = await sendCreate(body, me ? me.id : '')
    setBusy(false)
    if (!failure) return
    if (failure.password) {
      setHasPassword(false)
      setPassword('')
    }
    setError(failure.error)
  }

  if (regulars === null) return null
  return (
    <form className="card" onSubmit={(e) => void create(e)}>
      <h2>Новая комната</h2>

      {hasPassword ? (
        <p className="muted">
          Пароль компании запомнен на этом телефоне.
          <button
            type="button"
            className="link"
            onClick={() => {
              savePassword('')
              setHasPassword(false)
            }}
          >
            Ввести другой
          </button>
        </p>
      ) : (
        <label className="field">
          Пароль компании
          <input type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="muted">Его знает только ведущий; телефон запомнит его после первой комнаты.</span>
          {first && <span className="muted">Первый раз — введите пароль; дальше быстрая комната одним касанием</span>}
        </label>
      )}

      {regulars.length > 0 && (
        <fieldset className="players-pick">
          <legend className="muted">
            Играют: {picked.size} из {regulars.length}
          </legend>
          <button type="button" className="big wide" onClick={toggleEveryone}>
            {allPicked(regularIds, picked) ? 'Снять все' : 'Выбрать всех'}
          </button>
          {regulars.map((r) => (
            <label key={r.id} className="check">
              <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
              {r.name}
            </label>
          ))}
          <p className="muted">Отмеченные выберут себя из списка по ссылке; остальные войдут гостями.</p>
        </fieldset>
      )}

      <label className="field">
        Вы за столом
        <select className="merge" value={meId} onChange={(e) => setMeId(e.target.value)}>
          {roster.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
          <option value={GUEST}>Другое имя…</option>
        </select>
      </label>
      {!me && (
        <label className="field">
          Ваше имя
          <input value={myName} onChange={(e) => setMyName(e.target.value)} />
        </label>
      )}

      {/* Поля стола — общие с «Быстрой комнатой» в «Настройках» (Р-62) */}
      <RoomFields form={form} players={roster.length} own={own} onChange={setForm} />

      {error && <p className="warn">{error}</p>}
      <div className="row">
        <button className="big primary grow" disabled={!ready}>
          {busy ? 'Создаём…' : 'Создать комнату'}
        </button>
        <button type="button" className="big" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  )
}

// Против ботов (#117, Р-38): игра (холдем или омаха пот-лимит, #147), сколько ботов, их уровень, блайнды и стек;
// кэш, карты раздаёт программа
function NewBotsCard({ onCancel }: { onCancel: () => void }) {
  const [game, setGame] = useState<BotGame>(BOT_GAME_DEFAULT)
  const [count, setCount] = useState(BOTS_DEFAULT)
  const [level, setLevel] = useState<BotLevel>(BOT_LEVEL_DEFAULT)
  const [sbText, setSbText] = useState(String(DEFAULT_SETTINGS.sb))
  const [bbText, setBbText] = useState(String(DEFAULT_SETTINGS.bb))
  const [stackText, setStackText] = useState<string | null>(null)
  // Галочки стола (#243: общие с «⚙ Стол» за ним): карты ботов закрыты, стиль виден, HUD у всех, доигрывание кнопкой
  const [flags, setFlags] = useState<BotFlags>({ open: false, showStyles: true, hudAll: true, autoFinish: false })
  const { showStyles } = flags
  const [autoStart, setAutoStart] = useState<AutoStart>(BOT_AUTO_START_DEFAULT)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void getSettings().then((s) => setStackText(String(s.defaultBuyin)))
  }, [])

  const sb = parseChips(sbText)
  const bb = parseChips(bbText)
  const stack = stackText === null ? null : parseChips(stackText)
  const ready = sb !== null && bb !== null && sb <= bb && stack !== null

  function begin() {
    if (!ready || sb === null || bb === null || stack === null) return
    if (loadBotTable()) {
      setError('Игра против ботов уже идёт — продолжите или закончите её')
      return
    }
    const form = { bots: count, level, ...flags, sb, bb, startingStack: stack, game, autoStart }
    const r = startBotTable(form, Date.now(), () => ulid())
    if (!r.ok) {
      setError(r.error)
      return
    }
    saveBotTable(r.bots)
    location.hash = BOTS_HASH
  }

  if (stackText === null) return null
  return (
    <section className="card">
      <h2>Против ботов</h2>
      <p className="muted">Вы и боты за одним столом на этом телефоне. Карты раздаёт программа, боты ходят сами. Без сервера и сети.</p>
      {!storageWorks() && <p className="warn">{NO_STORAGE}</p>}

      <fieldset className="players-pick">
        <legend className="muted">Покер</legend>
        <div className="row">
          {BOT_GAMES.map(([g, label]) => (
            <button
              key={g}
              type="button"
              className={game === g ? 'big primary grow' : 'big grow'}
              aria-pressed={game === g}
              onClick={() => setGame(g)}
            >
              {label}
            </button>
          ))}
        </div>
        {game === 'omaha' && <p className="muted">Четыре карты на руках, рука — ровно две свои и три со стола. Рейз — не больше банка.</p>}
      </fieldset>

      <fieldset className="players-pick">
        <legend className="muted">Ботов</legend>
        <div className="amounts">
          {Array.from({ length: BOTS_MAX - BOTS_MIN + 1 }, (_, i) => BOTS_MIN + i).map((n) => (
            <button
              key={n}
              type="button"
              className={count === n ? 'big primary' : 'big'}
              aria-pressed={count === n}
              onClick={() => setCount(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="players-pick">
        <legend className="muted">Уровень</legend>
        <div className="amounts">
          {BOT_LEVELS.map(([l, label]) => (
            <button
              key={l}
              type="button"
              className={level === l ? 'big primary' : 'big'}
              aria-pressed={level === l}
              onClick={() => setLevel(l)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="muted">
          {BOT_LEVEL_TEXT[level]}
          {showStyles && ' Стиль виден под именем бота.'}
        </p>
      </fieldset>

      <TableFields sb={[sbText, setSbText]} bb={[bbText, setBbText]} stack={[stackText, setStackText]} tournament={false} />
      <p className="muted">Игра — {game === 'omaha' ? 'омаха, пот-лимит' : 'холдем'}, кэш. Кончились фишки у бота — он докупается сам.</p>

      {/* Раздача «сама» (#156, Р-51): первая — кнопкой, дальше — через паузу */}
      <AutoStartField value={autoStart} onChange={setAutoStart} />

      <BotFlagFields flags={flags} onChange={(flag, on) => setFlags((f) => ({ ...f, [flag]: on }))} />

      {error && <p className="warn">{error}</p>}
      <div className="row">
        <button type="button" className="big primary grow" disabled={!ready} onClick={begin}>
          Начать
        </button>
        <button type="button" className="big" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </section>
  )
}

const BOT_LEVEL_TEXT: Record<BotLevel, string> = {
  novice: 'Маньяк, колл-станция и нит вперемешку — каждый плох по-своему.',
  amateur: 'ABC: нормальные руки по позиции, ставит с силой, на повышение без руки пасует.',
  strong: 'ТАГ и ЛАГ: диапазоны по позиции, давят и блефуют в меру, читают ваши ставки.',
  mixed: 'Все стили за одним столом: маньяк, колл-станция, нит, ABC, ТАГ, ЛАГ.',
}

// Стол на этом телефоне (Р-21): кто играет — постоянные и гости по имени; без пароля и сервера
function NewLocalCard({ onCancel }: { onCancel: () => void }) {
  const [regulars, setRegulars] = useState<Regular[] | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [guests, setGuests] = useState<string[]>([])
  const [guestName, setGuestName] = useState('')
  const [sbText, setSbText] = useState(String(DEFAULT_SETTINGS.sb))
  const [bbText, setBbText] = useState(String(DEFAULT_SETTINGS.bb))
  const [stackText, setStackText] = useState('')
  const [felt, setFelt] = useState<Felt>(() => lookOf(DEFAULT_SETTINGS).felt)
  const [variant, setVariant] = useState<GameChoice>(DEFAULT_GAME)
  const [format, setFormat] = useState<TournamentForm>(() => tournamentForm(0))
  const [liveHand, setLiveHand] = useState(true) // ход раздачи по касанию банка (#258)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void getSettings().then((s) => {
      setRegulars(s.players)
      setPicked(new Set(s.players.map((r) => r.id)))
      setStackText(String(s.defaultBuyin))
    })
  }, [])

  function toggle(id: string) {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    setPicked(next)
  }

  function addGuest(e: FormEvent) {
    e.preventDefault()
    const name = guestName.trim()
    if (!name) return
    setGuests([...guests, name])
    setGuestName('')
  }

  const sb = parseChips(sbText)
  const bb = parseChips(bbText)
  const stack = parseChips(stackText)
  const regularIds = (regulars ?? []).map((r) => r.id)
  const players = [
    ...(regulars ?? []).filter((r) => picked.has(r.id)).map((r) => ({ name: r.name, regularId: r.id })),
    ...guests.map((name) => ({ name, regularId: null })),
  ]
  const countError = localStartError(players.length)
  const game = formSettings(format)
  const ready = countError === null && sb !== null && bb !== null && sb <= bb && stack !== null && game.ok

  function begin() {
    if (!ready || sb === null || bb === null || stack === null || !game.ok) return
    if (loadLocalTable()) {
      setError('Стол на этом телефоне уже идёт — закончите или удалите его')
      return
    }
    const settings = { sb, bb, startingStack: stack, felt, ...game.settings, ...gameSettings(variant), ...(liveHand ? {} : { liveHand }) }
    const r = startLocalTable(players, settings, Date.now(), () => ulid())
    if (!r.ok) {
      setError(r.error)
      return
    }
    saveLocalTable(r.local)
    location.hash = LOCAL_HASH
  }

  if (regulars === null) return null
  return (
    <section className="card">
      <h2>Стол на этом телефоне</h2>
      <p className="muted">Ведущий ходит за каждого с этого телефона. Без сервера, пароля и сети.</p>
      {!storageWorks() && <p className="warn">{NO_STORAGE}</p>}

      {regulars.length > 0 && (
        <fieldset className="players-pick">
          <legend className="muted">
            Играют: {picked.size} из {regulars.length}
          </legend>
          <button type="button" className="big wide" onClick={() => setPicked(toggleAll(regularIds, picked))}>
            {allPicked(regularIds, picked) ? 'Снять все' : 'Выбрать всех'}
          </button>
          {regulars.map((r) => (
            <label key={r.id} className="check">
              <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
              {r.name}
            </label>
          ))}
        </fieldset>
      )}

      {guests.length > 0 && (
        <ul className="list items">
          {guests.map((g, i) => (
            <li key={i} className="row">
              <span className="grow">{g}</span>
              <button
                type="button"
                className="big"
                aria-label={`Убрать гостя ${g}`}
                onClick={() => setGuests(guests.filter((_, k) => k !== i))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="row" onSubmit={addGuest}>
        <input
          className="grow"
          aria-label="Имя гостя"
          placeholder="Гость — имя"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
        />
        <button className="big" disabled={!guestName.trim()}>
          Добавить
        </button>
      </form>

      <TableFields
        sb={[sbText, setSbText]}
        bb={[bbText, setBbText]}
        stack={[stackText, setStackText]}
        tournament={format.format === 'tournament'}
      />
      {/* #78: те же кэш с анте и турнир, что у комнаты */}
      <FormatFields form={format} players={players.length} stack={stackText} onChange={setFormat} />
      {!game.ok && <p className="warn">{game.error}</p>}

      {/* #80: игра и лимит — карты живые, лимит считает программа */}
      <GameFields choice={variant} phones={false} onChange={setVariant} />

      {/* Карты живые (Р-21) — рубашки нет, только сукно */}
      <LookFields look={{ ...lookOf(DEFAULT_SETTINGS), felt }} backs={false} onChange={(l) => l.felt && setFelt(l.felt)} />
      <p className="muted">Сукно этого стола; свой вид на этом телефоне — в «Настройках», «Вид стола».</p>

      <LiveHandField on={liveHand} onChange={setLiveHand} />

      <p className="muted">За столом: {players.length}</p>
      {countError && <p className="warn">{countError}</p>}
      {error && <p className="warn">{error}</p>}
      <div className="row">
        <button type="button" className="big primary grow" disabled={!ready} onClick={begin}>
          Начать
        </button>
        <button type="button" className="big" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </section>
  )
}
