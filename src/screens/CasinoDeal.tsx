import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
} from 'react'
import { addAmounts, gameResult } from '../calc/casino'
import {
  allShown,
  AUTO_OPEN_CHOICES,
  autoOpenLabel,
  BOARD_FLIP_MS,
  cardsShown,
  nextWake,
  openNext,
  openNow,
  revealEvery,
  revealHold,
  revealPause,
  revealRelease,
  revealResume,
  revealStart,
  revealTick,
  secondsLeft,
  turning,
  type Reveal,
} from '../calc/casinoReveal'
import { dealFlights, flightsEnd, flyKey, seatGroup, type Flight } from '../calc/dealAnimation'
import {
  boardResult,
  BOARD_CARDS,
  cardsUsed,
  DEAL_KINDS,
  deckSize,
  DEFAULT_STAKE,
  DEFAULT_TABLES,
  maxPlayers,
  maxTables,
  MIN_DEAL_PLAYERS,
  newDeal,
  roundShares,
  shareAmounts,
  tableParts,
  type BoardResult,
  type Deal,
  type DealKind,
} from '../calc/casinoDeal'
import {
  boardRoom,
  casinoLayout,
  oddsFit,
  MAX_CASINO_SEATS,
  MIN_WIDTH,
  phoneSpace,
  type CasinoLayout,
  type SeatFit,
} from '../calc/casinoLayout'
import { topOdds, type CasinoOdds } from '../calc/casinoOdds'
import { formatNumber, formatRub, parseChips, pluralForm } from '../calc/format'
import { casinoFinish, casinoFinishStep, pokerAdded } from '../calc/finishGame'
import { addCasino, gameMode } from '../calc/gameMode'
import { allPicked, toggleAll } from '../calc/pick'
import { lookClass, type Look } from '../calc/pokerLook'
import { SAME_NAME, withGuest, type Game } from '../model'
import type { Card } from '../poker/cards'
import { deleteGame, getGame, getSettings, saveGame } from '../store/db'
import { ulid } from '../ulid'
import { useCasinoOdds } from './casinoOddsClient'
import { casinoLine, lastCasino, lastCasinoPicked, restoredReveal, savedCasinoRound } from '../calc/savedCasino'
import {
  clearRound,
  loadAutoOpen,
  loadLastCasino,
  loadLook,
  loadOdds,
  loadRound,
  loadStake,
  saveAutoOpen,
  saveLastCasino,
  saveOdds,
  saveRound,
  saveStake,
} from './casinoStake'
import { playFlights, useLandOnHide } from './cardFly'
import { FinishPop } from './FinishPop'
import { GuestField } from './GuestField'
import { casinoBoardSpecial, casinoPreflop } from '../calc/specialHand'
import { HandBurst } from './HandBurst'
import { PlayingCard, PREFLOP_MS, reducedMotion, RIVER_MS } from './PokerRoom'
import { hasOwnBack, loadCardAnim, loadMyLook } from './pokerStorage'
import { NARROW_QUERY, useWide } from './useWide'

const KINDS: DealKind[] = ['holdem', 'omaha']
const KIND_NOTE: Record<DealKind, string> = {
  holdem: 'По 2 карты: рука — любые 5 из своих и стола.',
  omaha: 'По 4 карты: рука — ровно 2 своих и 3 со стола.',
}
const ABANDON = 'Бросить раунд? Он не запишется.'
const TOO_MANY = `За столом казино до ${MAX_CASINO_SEATS} участников`

const players = (n: number) => `${formatNumber(n)} ${pluralForm(n, 'участник', 'участника', 'участников')}`
const tablesOf = (n: number) => `${formatNumber(n)} ${pluralForm(n, 'стол', 'стола', 'столов')}`

// Раздача прошла: карты, победители столов, ставка этого раунда и план анимации раздачи (#133; нет — карты сразу)
type Dealt = { deal: Deal; results: BoardResult[]; stake: number; fly: Flight[] | null }

// Казино-стол (#76, #129): участники, ставка, вариант и столы → у мест карты в открытую, столы в центре
// друг под другом, открываются по одному; итог — обычным раундом казино игры (Р-13). До «Записать раунд»
// ничего не пишется; после — «Ещё раунд» с теми же настройками или «В игру»
export function CasinoDealScreen({ id }: { id: string }) {
  const [game, setGame] = useState<Game | null | undefined>(undefined)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [full, setFull] = useState(false) // гость добавлен в игру, но не отмечен: за столом уже предел
  const [stakeText, setStakeText] = useState(() => String((loadStake() ?? DEFAULT_STAKE) / 100))
  const [kind, setKind] = useState<DealKind>('holdem')
  const [tables, setTables] = useState(DEFAULT_TABLES)
  // «Как у стола» казино: сукно и рубашка, выбранные здесь до Р-59 (нет — зелёное и классика); свой — «Вид стола»
  const [look] = useState<Look>(loadLook)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [autoOpen, setAutoOpen] = useState(loadAutoOpen) // «Открывать столы сами», секунд; 0 — «Нет» (#134)
  const [showOdds, setShowOdds] = useState(loadOdds) // «Шансы» (#137)
  const [dealt, setDealt] = useState<Dealt | null>(null)
  const [reveal, setReveal] = useState<Reveal | null>(null) // сколько столов открыто и отсчёт до следующего
  const [now, setNow] = useState(() => Date.now()) // часы экрана: по ним переворот карт и отсчёт
  const [recorded, setRecorded] = useState(false) // раунд записан в игру
  const [summaryOpen, setSummaryOpen] = useState(true)
  // «Раунд» или «Весь вечер» в «Итоге раунда» (#376): держится до ухода с экрана, и через «Ещё раунд»; не хранится
  const [scope, setScope] = useState<SummaryScope>('round')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false) // окно «Закончить игру» (#466)
  const askingNow = useRef(false)
  askingNow.current = asking
  const [finishError, setFinishError] = useState<string | null>(null)

  // Незаписанный раунд этой игры на устройстве (#151) — тот же раунд: карты уже лежат, без анимации раздачи,
  // столы сами — на паузе до касания. Игры нет или закрыта — сохранённый стирается
  useEffect(() => {
    void getGame(id).then((g) => {
      setGame(g ?? null)
      if (!g || g.closed) {
        clearRound(id)
        return
      }
      const saved = loadRound(id, g.players.map((p) => p.id))
      if (!saved) {
        // «Прошлый раз» этой игры (#376): те же участники, вариант, столы и ставка; другой игры — как раньше
        const last = loadLastCasino()
        if (last && last.gameId === id) {
          setPicked(new Set(lastCasinoPicked(last, g.players)))
          setKind(last.kind)
          setTables(last.tables)
          setStakeText(String(last.stake / 100))
        } else setPicked(new Set(g.players.map((p) => p.id)))
        return
      }
      const { deal: d, stake: s, opened: o } = saved
      const t = Date.now()
      setPicked(new Set(d.ids))
      setKind(d.kind)
      setTables(d.boards.length)
      setStakeText(String(s / 100))
      setDealt({ deal: d, results: d.boards.map((_, i) => boardResult(d, i)), stake: s, fly: null })
      setNow(t)
      setReveal(restoredReveal(d.boards.length, o, autoOpen > 0 ? autoOpen * 1000 : null, loadCardAnim() ? BOARD_FLIP_MS : 0, t))
    })
  }, [id])

  // Шаг открытия столов в эту минуту: часы экрана — заодно
  function act(step: (r: Reveal, t: number) => Reveal) {
    const t = Date.now()
    setNow(t)
    setReveal((r) => (r ? step(r, t) : r))
  }

  // Будильник экрана: к следующей карте, смене секунды отсчёта или сроку; срок пришёл — открыть стол
  useEffect(() => {
    if (!reveal) return
    const wait = nextWake(reveal, now)
    if (wait === null) return
    const timer = setTimeout(() => act(revealTick), wait)
    return () => clearTimeout(timer)
  }, [reveal, now])

  // Свернули приложение или ушли на другую вкладку — отсчёт стоит; вернулись — с того же места.
  // Открыто окно «Закончить игру» (#466) — стоит и после возврата
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') act(revealHold)
      else if (!askingNow.current) act(revealRelease)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const gameHash = `#/game/${encodeURIComponent(id)}`
  const allOpen = dealt !== null && reveal !== null && allShown(reveal, now)
  const even =
    dealt !== null &&
    roundShares(
      dealt.stake,
      dealt.deal.ids,
      dealt.results.map((r) => r.winners),
    ).every((s) => s.net === 0)
  // Раунд кончен: записан или все при своих — писать нечего, уйти можно без вопроса
  const finished = recorded || (allOpen && even)
  const pending = dealt !== null && !finished

  // Открытие столов: сколько открыто, сколько карт лицом у последнего, переворачивается ли он
  const opened = reveal?.opened ?? 0

  // Раунд не записан — на устройстве после раздачи и каждого открытого стола (#151); кончен — стёрт
  useEffect(() => {
    if (!dealt) return
    if (finished) clearRound(id)
    else saveRound(savedCasinoRound(id, dealt.deal, dealt.stake, opened))
  }, [id, dealt, opened, finished])
  const shown = reveal ? cardsShown(reveal, now) : 0
  const flipping = reveal !== null && turning(reveal, now)
  // Шансы (#137): видимые карты столов — открытые целиком, открывающийся — сколько лицом, остальные рубашкой
  const visible = dealt ? dealt.deal.boards.map((_, i) => (i < opened - 1 ? BOARD_CARDS : i === opened - 1 ? shown : 0)) : []
  const odds = useCasinoOdds(showOdds && dealt ? dealt.deal : null, dealt?.stake ?? 0, visible)
  // Особые руки (#296): столов открыто целиком — открывающийся не в счёт
  const bursts = useCasinoBursts(dealt, reveal ? opened - (flipping ? 1 : 0) : 0)

  // «Бросить раунд?» — пока вопрос, отсчёт стоит; остались — идёт с того же места
  function abandon(): boolean {
    if (!pending) return true
    const held = reveal && revealHold(reveal, Date.now())
    const ok = confirm(ABANDON)
    if (ok) clearRound(id)
    if (!ok && held) {
      const t = Date.now()
      setNow(t)
      setReveal(revealRelease(held, t))
    }
    return ok
  }

  // Свои кнопки ухода спрашивают; системная «Назад» — нет (сторожа ухода в приложении нет),
  // но раунд остаётся на устройстве и ждёт возврата (#151)
  function leave(e?: MouseEvent) {
    if (!abandon()) {
      e?.preventDefault()
      return
    }
    if (!e) location.hash = gameHash
  }

  function dealWith(k: DealKind, ids: string[], count: number, stake: number) {
    const d = newDeal(k, ids, count)
    const anim = loadCardAnim()
    // Анимация раздачи (#133): карты по местам по одной, по часовой с первого; план — один на раздачу,
    // открытие столов его не проигрывает заново. Первый стол сам — через промежуток после неё (#134)
    const fly = anim ? dealFlights(d.ids.map((_, i) => i), 0, DEAL_KINDS[k].hand) : null
    const t = Date.now()
    setDealt({ deal: d, results: d.boards.map((_, i) => boardResult(d, i)), stake, fly })
    // «Прошлый раз» на устройстве (#376): каждая раздача — для «Как в прошлый раз» в «Играть»
    const seated = d.ids.flatMap((pid) => game?.players.filter((p) => p.id === pid) ?? [])
    saveLastCasino(lastCasino(id, k, d.boards.length, stake, seated, new Date(t).toISOString()))
    setNow(t)
    setReveal(
      revealStart(d.boards.length, autoOpen > 0 ? autoOpen * 1000 : null, anim ? BOARD_FLIP_MS : 0, t, fly ? flightsEnd(fly) : 0),
    )
    setRecorded(false)
    setSummaryOpen(true)
    setSettingsOpen(false)
    setError(null)
  }

  // Игра перечитывается перед записью: правки с экрана игры не теряются, закрытая — не пишется.
  // Все при своих — писать нечего: раунд без долей не добавляется. Записали — остаёмся за столом
  async function record(d: Dealt) {
    setBusy(true)
    try {
      const fresh = await getGame(id)
      if (!fresh || fresh.closed) {
        setError('Игра закрыта — раунд не записан')
        return
      }
      const shares = roundShares(
        d.stake,
        d.deal.ids,
        d.results.map((r) => r.winners),
      )
      if (shares.some((s) => s.net !== 0)) {
        // Игра «покер», выбранная из «Играть» → «Казино», становится «покер и казино» — как «Добавить казино» (Р-29)
        const next = addAmounts(addCasino(fresh), shareAmounts(shares), ulid, new Date().toISOString())
        await saveGame(next)
        setGame(next)
      }
      clearRound(id)
      saveStake(d.stake)
      setRecorded(true)
      setError(null)
    } catch {
      setError('Не удалось записать раунд — попробуйте ещё раз')
    } finally {
      setBusy(false)
    }
  }

  // «Закончить» (#466) — окно вместо «Бросить раунд?»: пока открыто, отсчёт стоит, «Отмена» — с того же места
  function askFinish() {
    act(revealHold)
    setFinishError(null)
    setAsking(true)
  }

  function closeFinish() {
    if (busy) return
    setAsking(false)
    act(revealRelease)
  }

  // Перед записью и удалением игра перечитывается. Удалена или закрыта на другом устройстве — экран это и скажет, заново
  // её не пишем; стали другими раунды или участники — в окне новые числа, решать ещё раз; добавили покер — отсюда её не
  // закончить: окно закрывается, раунд остаётся на столе, под столом — куда идти.
  // null — дальше делать нечего
  async function gameToFinish(shown: Game): Promise<Game | null> {
    const fresh = await getGame(id)
    const step = casinoFinishStep(shown, fresh)
    if (!fresh || step === 'gone') {
      clearRound(id)
      setAsking(false)
      setGame(fresh ?? null)
      return null
    }
    if (step === 'poker') {
      setGame(fresh)
      setAsking(false)
      act(revealRelease)
      setError(pokerAdded(pending))
      return null
    }
    if (step === 'changed') {
      setGame(fresh)
      setFinishError('Игра изменилась на другом устройстве — проверьте и нажмите ещё раз')
      return null
    }
    return fresh
  }

  // «Записать» — игра закрыта, открывается её экран с итогом
  async function closeGame(shown: Game) {
    setBusy(true)
    try {
      const fresh = await gameToFinish(shown)
      if (!fresh) return
      await saveGame({ ...fresh, mode: 'casino', closed: true })
      clearRound(id)
      location.hash = gameHash
    } catch {
      setFinishError('Не удалось записать игру — попробуйте ещё раз')
    } finally {
      setBusy(false)
    }
  }

  // «Не сохранять» — игра удалена; «прошлый раз» остаётся: «Как в прошлый раз» начнёт новую из тех же людей
  async function eraseGame(shown: Game) {
    setBusy(true)
    try {
      if (!(await gameToFinish(shown))) return
      await deleteGame(id)
      clearRound(id)
      location.hash = '#/poker'
    } catch {
      setFinishError('Не удалось удалить игру — попробуйте ещё раз')
    } finally {
      setBusy(false)
    }
  }

  const bar = (
    <header className="bar">
      <a className="bar-link" href={gameHash} onClick={(e) => leave(e)}>
        ← Игра
      </a>
      <div className="bar-end">
        {/* Только «только казино» (#466): в игре с покером удалился бы и покер вечера */}
        {game && !game.closed && gameMode(game) === 'casino' && (
          <button type="button" className="bar-button" disabled={busy} aria-haspopup="dialog" onClick={askFinish}>
            Закончить
          </button>
        )}
        <a className="bar-link" href="#/help" aria-label="Справка">
          ?
        </a>
      </div>
    </header>
  )

  if (game === undefined) return <main className="screen" />
  if (game === null || game.closed) {
    return (
      <main className="screen">
        {bar}
        <p className="muted center">{game === null ? 'Игра не найдена' : 'Игра закрыта — раунд не раздать'}</p>
      </main>
    )
  }

  const nameById = new Map(game.players.map((p) => [p.id, p.name]))
  const ids = game.players.map((p) => p.id).filter((p) => picked.has(p))
  const n = ids.length
  const { hand, label } = DEAL_KINDS[kind]
  const limit = maxTables(kind, n)
  const count = Math.max(1, Math.min(tables, limit))
  const rub = parseChips(stakeText)
  const stake = rub === null ? null : rub * 100
  const enough = n >= MIN_DEAL_PLAYERS
  const fits = n <= MAX_CASINO_SEATS
  const ready = enough && fits && limit >= 1 && stake !== null
  const why = !enough
    ? `Нужно хотя бы ${players(MIN_DEAL_PLAYERS)}`
    : !fits
      ? TOO_MANY
      : limit < 1
        ? `Карт одной колоды не хватит: ${label.toLowerCase()} — до ${players(maxPlayers(kind, 1))} даже на одном столе`
        : stake === null
          ? 'Ставка — целое число рублей больше нуля'
          : null

  function toggle(playerId: string) {
    const next = new Set(picked)
    if (next.has(playerId)) next.delete(playerId)
    else next.add(playerId)
    setPicked(next)
    setFull(false)
  }

  // Гость за столом (Р-44): сразу участник игры — игра перечитывается и сохраняется, как перед записью
  // раунда; отмечен в раунд, если за столом есть место, иначе — прежняя подсказка о пределе
  async function addGuest(guest: string) {
    setBusy(true)
    try {
      const fresh = await getGame(id)
      if (!fresh || fresh.closed) {
        setError('Игра закрыта — гость не добавлен')
        return
      }
      const { players: regulars } = await getSettings()
      const added = withGuest(fresh.players, guest, regulars, ulid())
      if (!added) {
        setError(SAME_NAME)
        return
      }
      const next = await saveGame({ ...fresh, players: added })
      setGame(next)
      const newId = added[added.length - 1].id
      const room = fresh.players.filter((p) => picked.has(p.id)).length < MAX_CASINO_SEATS
      if (room) setPicked(new Set([...picked, newId]))
      setFull(!room)
      setError(null)
    } catch {
      setError('Не удалось добавить гостя — попробуйте ещё раз')
    } finally {
      setBusy(false)
    }
  }

  // Промежуток помнится на устройстве; посреди раунда — отсчёт заново с новым, «Нет» — снят
  function changeAutoOpen(seconds: number) {
    setAutoOpen(seconds)
    saveAutoOpen(seconds)
    act((r, t) => revealEvery(r, seconds > 0 ? seconds * 1000 : null, t))
  }

  function changeOdds(on: boolean) {
    setShowOdds(on)
    saveOdds(on)
  }

  // «Раздать» из настроек или снизу: идёт незаписанный раунд — сначала вопрос
  function deal(e?: FormEvent) {
    e?.preventDefault()
    if (!ready || stake === null) return
    if (!abandon()) return
    dealWith(kind, ids, count, stake)
  }

  // «Ещё раунд» — та же раскладка заново: те же участники, вариант, столы и ставка
  function again() {
    if (!dealt) return
    dealWith(dealt.deal.kind, dealt.deal.ids, dealt.deal.boards.length, dealt.stake)
  }

  const line = casinoLine(kind, count, stake, n, autoOpen)

  const counting = reveal !== null && reveal.every !== null && reveal.opened < reveal.total
  const autoLine = !reveal
    ? ''
    : reveal.paused
      ? `Пауза · стол ${opened + 1}`
      : `Стол ${opened + 1} через ${secondsLeft(reveal, now) ?? autoOpen} с`

  return (
    <main className="screen casino-screen">
      {bar}
      <h1>Казино</h1>
      <p className="muted">{game.name} · карты раздаёт программа, всё в открытую</p>

      <button
        type="button"
        className="casino-fold"
        aria-expanded={settingsOpen}
        onClick={() => setSettingsOpen(!settingsOpen)}
      >
        <span className="grow">{line}</span>
        <span className="muted">{settingsOpen ? '▾' : '▸'}</span>
      </button>

      {settingsOpen && (
        <form className="card" onSubmit={deal}>
          <fieldset className="players-pick">
            <legend className="muted">
              Участники: {n} из {game.players.length}
            </legend>
            <button
              type="button"
              className="big wide"
              onClick={() => {
                setPicked(toggleAll(game.players.map((p) => p.id), picked))
                setFull(false)
              }}
            >
              {allPicked(game.players.map((p) => p.id), picked) ? 'Снять все' : 'Выбрать всех'}
            </button>
            {game.players.map((p) => (
              <label key={p.id} className="check">
                <input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
                {p.name}
              </label>
            ))}
            {(!fits || full) && <p className="warn">{TOO_MANY}</p>}
            {/* Р-44: гость — сразу участник игры; во время незаписанного раунда — нет */}
            {!pending && (
              <GuestField taken={game.players.map((p) => p.name)} onAdd={(g) => void addGuest(g)} />
            )}
          </fieldset>

          <label className="field">
            Ставка с каждого, ₽
            <input
              inputMode="numeric"
              pattern="[0-9 ]*"
              value={stakeText}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setStakeText(e.target.value)}
            />
          </label>
          {stake === null && <p className="warn">Ставка — целое число рублей больше нуля</p>}

          <fieldset className="players-pick">
            <legend className="muted">Вариант</legend>
            <div className="row">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={kind === k ? 'big primary grow' : 'big grow'}
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                >
                  {DEAL_KINDS[k].label}
                </button>
              ))}
            </div>
            <p className="muted">{KIND_NOTE[kind]}</p>
          </fieldset>

          <fieldset className="players-pick">
            <legend className="muted">Столов по {BOARD_CARDS} карт</legend>
            <div className="row">
              <button
                type="button"
                className="big"
                aria-label="Меньше столов"
                disabled={count <= 1}
                onClick={() => setTables(count - 1)}
              >
                −
              </button>
              <span className="grow stepper-value">{limit >= 1 ? count : '—'}</span>
              <button
                type="button"
                className="big"
                aria-label="Больше столов"
                disabled={count >= limit}
                onClick={() => setTables(count + 1)}
              >
                +
              </button>
            </div>
            {limit < 1 ? (
              <p className="warn">
                Карт одной колоды не хватит: {label.toLowerCase()} — до {players(maxPlayers(kind, 1))} даже на одном столе
              </p>
            ) : (
              <>
                {enough && count >= limit && (
                  <p className="warn">
                    Больше столов нельзя: {players(n)} × {hand} карты + {tablesOf(count)} × {BOARD_CARDS} ={' '}
                    {cardsUsed(kind, n, count)} из {deckSize(kind)} карт — на ещё один стол не хватит
                  </p>
                )}
                <p className="muted">
                  {label}, {tablesOf(count)} — до {players(maxPlayers(kind, count))}
                </p>
              </>
            )}
          </fieldset>

          {/* Столы сами через промежуток (#134): помнится на этом устройстве */}
          <fieldset className="players-pick">
            <legend className="muted">Открывать столы сами</legend>
            <div className="row casino-auto">
              {AUTO_OPEN_CHOICES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={autoOpen === s ? 'big primary grow' : 'big grow'}
                  aria-pressed={autoOpen === s}
                  onClick={() => changeAutoOpen(s)}
                >
                  {autoOpenLabel(s)}
                </button>
              ))}
            </div>
            <p className="muted">
              {autoOpen > 0
                ? `После раздачи столы открываются по одному, каждый через ${autoOpen} с после прошлого`
                : 'Столы открываются кнопкой «Открыть стол»'}
            </p>
          </fieldset>

          {/* Шансы победы (#137): помнится на этом устройстве */}
          <fieldset className="players-pick">
            <legend className="muted">Шансы</legend>
            <div className="row">
              {[true, false].map((on) => (
                <button
                  key={String(on)}
                  type="button"
                  className={showOdds === on ? 'big primary grow' : 'big grow'}
                  aria-pressed={showOdds === on}
                  onClick={() => changeOdds(on)}
                >
                  {on ? 'Да' : 'Нет'}
                </button>
              ))}
            </div>
            <p className="muted">
              {showOdds
                ? 'Под каждым столом — шансы победы, у мест — ожидаемый итог раунда; пересчёт после каждой открытой карты'
                : 'Только карты и победители столов'}
            </p>
          </fieldset>

          {/* Р-59: свой выбор вида в казино дублировал «Вид стола» в «Настройках» — выбор там; прежний читается */}
          <p className="muted">Сукно, рубашка и колода — в «Настройках», «Вид стола».</p>

          {ready && (
            <p>
              Банк: {formatRub(stake * n)} · на стол — {formatRub(tableParts(stake * n, count)[0])}
            </p>
          )}
          {!enough && <p className="muted">Нужно хотя бы {players(MIN_DEAL_PLAYERS)}</p>}
          <button className="big primary wide" disabled={!ready}>
            Раздать
          </button>
        </form>
      )}

      {dealt ? (
        <CasinoTable
          dealt={dealt}
          opened={opened}
          shown={shown}
          flipping={flipping}
          odds={odds}
          bursts={bursts}
          nameById={nameById}
          look={look}
        />
      ) : (
        ready &&
        stake !== null && <EmptyTable kind={kind} ids={ids} tables={count} stake={stake} nameById={nameById} look={look} />
      )}

      {dealt && allOpen && (
        <Summary
          dealt={dealt}
          game={game}
          unrecorded={!finished}
          nameById={nameById}
          open={summaryOpen}
          onToggle={() => setSummaryOpen(!summaryOpen)}
          scope={scope}
          onScope={setScope}
        />
      )}

      <div className="casino-dock">
        {error && (
          <p className="warn" role="alert">
            {error}
          </p>
        )}
        {!dealt ? (
          <>
            {why && <p className="warn">{why}</p>}
            <button type="button" className="big primary wide" disabled={!ready} onClick={() => deal()}>
              Раздать
            </button>
          </>
        ) : finished ? (
          <>
            <p className={recorded && !even ? 'ok' : 'muted'}>
              {recorded && !even ? 'Раунд записан в игру' : 'Все при своих — раунд не пишется'}
            </p>
            <div className="dock-row">
              <button type="button" className="big primary grow" onClick={again}>
                Ещё раунд
              </button>
              <a className="big grow button-link" href={gameHash}>
                В игру
              </a>
            </div>
          </>
        ) : (
          <>
            {allOpen ? (
              <button type="button" className="big primary wide" disabled={busy} onClick={() => void record(dealt)}>
                Записать раунд
              </button>
            ) : counting ? (
              <>
                <p className="muted" aria-live="polite">
                  {autoLine}
                </p>
                <div className="dock-row">
                  <button type="button" className="big primary grow" onClick={() => act(openNow)}>
                    Открыть сейчас
                  </button>
                  <button
                    type="button"
                    className="big grow"
                    onClick={() => act(reveal?.paused ? revealResume : revealPause)}
                  >
                    {reveal?.paused ? 'Продолжить' : 'Пауза'}
                  </button>
                </div>
              </>
            ) : opened < dealt.deal.boards.length ? (
              <button type="button" className="big primary wide" onClick={() => act(openNext)}>
                Открыть стол {opened + 1}
              </button>
            ) : (
              // Последний стол ещё переворачивается — открыть его сразу целиком
              <button type="button" className="big primary wide" onClick={() => act(openNow)}>
                Открыть сейчас
              </button>
            )}
            <button type="button" className="big wide danger-text" onClick={() => leave()}>
              Бросить раунд
            </button>
          </>
        )}
      </div>

      {asking && (
        <FinishPop
          ask={casinoFinish(game.casino?.length ?? 0, game.players.length, pending)}
          eraseOff={null}
          busy={busy}
          error={finishError}
          onSave={() => void closeGame(game)}
          onErase={() => void eraseGame(game)}
          onClose={closeFinish}
        />
      )}
    </main>
  )
}

// Особые руки на глазах (#296): preflop — у кого из участников AA, KK, AK (id → надпись), boards — открывшиеся
// столы со стрит-флешем (номер стола → надпись и победители). Карты казино открыты всем — видят все
type Bursts = { preflop: Record<string, string>; boards: Record<number, { label: string; ids: string[] }> }

// Префлоп — у мест после полёта карт раздачи, ~1,5 с: только свежая раздача с анимацией — восстановленный раунд
// (#151) карт не раздаёт. Стол — на нём, когда открылся целиком (complete — столов открыто целиком), ~3 с; столы,
// открытые до возврата на экран, — нет. Без «Анимации карт», при системном «Уменьшить движение» и на скрытой
// вкладке — ничего, как за покерным столом (#295)
function useCasinoBursts(dealt: Dealt | null, complete: number): Bursts {
  const deal = dealt?.deal ?? null
  const [preflop, setPreflop] = useState<{ deal: Deal; marks: Bursts['preflop'] } | null>(null)
  const [boards, setBoards] = useState<{ deal: Deal; marks: Bursts['boards'] } | null>(null)
  const seen = useRef<{ deal: Deal | null; complete: number }>({ deal: null, complete: 0 })
  const preflopTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const boardTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const calm = () => !loadCardAnim() || reducedMotion() || document.visibilityState !== 'visible'

  useEffect(() => {
    clearTimeout(preflopTimer.current)
    if (!dealt?.fly || calm()) return
    const marks = casinoPreflop(dealt.deal)
    if (Object.keys(marks).length === 0) return
    const d = dealt.deal
    preflopTimer.current = setTimeout(() => {
      setPreflop({ deal: d, marks })
      preflopTimer.current = setTimeout(() => setPreflop(null), PREFLOP_MS)
    }, flightsEnd(dealt.fly))
  }, [dealt])

  useEffect(() => {
    const before = seen.current
    seen.current = { deal, complete }
    // Новая или восстановленная раздача — только запомнить, сколько открыто
    if (!deal || before.deal !== deal || complete <= before.complete || calm()) return
    const marks: Bursts['boards'] = {}
    for (let i = before.complete; i < complete; i++) {
      const found = casinoBoardSpecial(deal, i)
      if (found) marks[i] = found
    }
    if (Object.keys(marks).length === 0) return
    clearTimeout(boardTimer.current)
    setBoards({ deal, marks })
    boardTimer.current = setTimeout(() => setBoards(null), RIVER_MS)
  }, [deal, complete])

  useEffect(
    () => () => {
      clearTimeout(preflopTimer.current)
      clearTimeout(boardTimer.current)
    },
    [],
  )
  // «Ещё раунд» раньше конца — надписи прошлой раздачи не держатся
  return {
    preflop: preflop?.deal === deal ? preflop.marks : {},
    boards: boards?.deal === deal ? boards.marks : {},
  }
}

// CSS-переменные размеров из раскладки: экран красит места и карты теми же rem, что проверяет тест
function layoutStyle(l: CasinoLayout): CSSProperties {
  const rem = (x: number) => `${x}rem`
  return {
    '--seat-w': rem(l.seat.w),
    '--seat-h': rem(l.seat.h),
    '--hand-w': rem(l.hand.w),
    '--hand-h': rem(l.hand.h),
    '--board-w': rem(l.board.w),
    '--board-cols': String(l.cols),
    '--gap': rem(l.gap),
    '--center-pad': rem(l.centerPad),
    // Сукно — от середины верхних мест до середины нижних; нижних нет (телефон, Р-67) — до низа столов
    '--felt-bottom': rem(l.bottom.length > 0 ? l.seat.h / 2 : 0),
    '--center-w': rem(l.center.w),
    '--layout-w': rem(l.width),
    '--board-card-w': rem(l.boardCard.w),
    '--board-card-h': rem(l.boardCard.h),
    '--win-card-w': rem(l.winCard.w),
    '--win-card-h': rem(l.winCard.h),
    '--win-row-h': rem(l.winRow.h),
  } as CSSProperties
}

// net — шансы включены (#137): ожидаемый итог раунда, копеек; exact — все столы открыты, итог точный
// burst — особая рука на префлопе (#296): надпись посреди места, ~1,5 с
type SeatData = {
  id: string
  name: string
  cards: (Card | null)[]
  win: string | null
  net?: number
  exact?: boolean
  burst?: string | null
}
type Chance = { name: string; percent: number }
// turn — стол открывается: карты лицом по одной (#134), победителя ещё не видно.
// chances — шансы стола вместо подписи под картами, пока он не открыт целиком (#137); more — «ещё N».
// Касание строки раскрывает её (#142): all — все ненулевые шансы, expanded — раскрыта, onToggle — касание
type Chances = { top: Chance[]; more: number; all: Chance[]; expanded: boolean; onToggle: () => void }
// Победитель открытого стола (Р-50): имя, название руки и пять карт лучшей руки — сначала комбинация, затем старшие
type Winner = { name: string; hand: string; cards: Card[] }
// winners — у открытого целиком стола, ничья — несколько (над ними «Ничья, поровну»); иначе пусто.
// burst — стол открылся со стрит-флешем (#296): крупно на столе название руки и кто, ~3 с
type BoardData = {
  cards: (Card | null)[]
  part: number
  open: boolean
  turn?: boolean
  last: boolean
  winners: Winner[]
  win: Card[]
  chances?: Chances
  burst?: { title: string; sub: string } | null
}

// Ширина сукна на телефоне, rem (Р-67): от ширины окна и размера rem; повернули телефон — раскладка заново
function measureSpace(): number {
  if (typeof document === 'undefined') return MIN_WIDTH
  const root = document.documentElement
  return phoneSpace(root.clientWidth, parseFloat(getComputedStyle(root).fontSize) || 18)
}

function usePhoneSpace(): number {
  const [space, setSpace] = useState(measureSpace)
  useEffect(() => {
    const update = () => setSpace(measureSpace())
    update()
    addEventListener('resize', update)
    return () => removeEventListener('resize', update)
  }, [])
  return space
}

// Сукно с рядами мест над и под столами (casinoLayout): места по часовой от верхнего левого; на телефоне
// (Р-67) все входят в ряд — одним рядом сверху. Раскладка — по числу мест и столов, ширине окна (useWide) и
// ширине сукна на телефоне. fly — анимация раздачи (#133): новый план — карты мест летят к ним из столов;
// нет — карты сразу на местах
function Felt(props: { kind: DealKind; seats: SeatData[]; boards: BoardData[]; look: Look; fly?: Flight[] | null }) {
  const { kind, seats, boards, look, fly = null } = props
  const wide = useWide()
  const narrow = useWide(NARROW_QUERY)
  const space = usePhoneSpace()
  const l = casinoLayout(
    kind,
    seats.length,
    boards.length,
    wide,
    space,
    seats.map((s) => s.name),
  )
  const ref = useRef<HTMLDivElement>(null)
  // До отрисовки: карты не мелькают на местах перед полётом
  useLayoutEffect(() => {
    if (fly && ref.current && document.visibilityState === 'visible') playFlights(ref.current, fly)
  }, [fly])
  useLandOnHide(ref)
  const block = (rows: number[][]) =>
    rows.map((row, r) => (
      <div key={r} className="casino-row">
        {row.map((k) => (
          <Seat key={seats[k].id} seat={seats[k]} index={k} fit={l.wide ? undefined : l.seats[k]} />
        ))}
      </div>
    ))
  return (
    <div ref={ref} className={`casino-table ${l.wide ? 'wide' : 'phone'} ${lookClass(look, loadMyLook(), hasOwnBack())}`} style={layoutStyle(l)}>
      <div className="felt casino-felt" />
      <div className="casino-seats">{block(l.top)}</div>
      <div className="casino-boards" data-fly-origin>
        {boards.map((b, i) => (
          <section
            key={i}
            className={['casino-board', b.open && 'open', b.turn && 'turn', b.last && 'last'].filter(Boolean).join(' ')}
          >
            <div className="casino-board-line">
              Стол {i + 1} · {formatRub(b.part)}
            </div>
            <div className="card-row">
              {b.cards.map((c, k) => (
                <PlayingCard key={k} card={c} mark={b.open && c ? (b.win.includes(c) ? 'win' : 'dim') : undefined} />
              ))}
            </div>
            {b.chances && <ChanceLine {...b.chances} room={narrow ? boardRoom(l, space) : null} />}
            {b.burst && <HandBurst title={b.burst.title} sub={b.burst.sub} big ms={RIVER_MS} />}
            {/* Победитель — под картами; на широком окне (Р-60) — тоже, имя и рука переносятся */}
            <div className="casino-board-side">
              {!b.chances && b.winners.length !== 1 && (
                <div className={b.winners.length > 1 ? 'casino-board-line' : 'casino-board-line casino-win-gap'}>
                  {b.winners.length > 1 ? 'Ничья, поровну' : ' '}
                </div>
              )}
              {b.winners.length > 0 ? (
                b.winners.map((w, k) => <WinnerLine key={k} winner={w} />)
              ) : (
                // Место под ряд карт победителя: открылся стол — столы ниже не сдвигаются
                <div className="casino-win-row" aria-hidden="true" />
              )}
            </div>
          </section>
        ))}
      </div>
      <div className="casino-seats">{block(l.bottom)}</div>
    </div>
  )
}

// Строка победителя стола (Р-50): «Имя · рука» — длинное имя сжимается многоточием, рука видна;
// под ней — пять мелких карт его лучшей руки, как у победителя в покерной комнате.
// На широком окне (Р-60) — то же, но имя и рука переносятся целиком, карты крупнее (стили .casino-table.wide)
function WinnerLine({ winner: w }: { winner: Winner }) {
  return (
    <>
      <div className="casino-board-line casino-win-line" title={`${w.name} · ${w.hand}`}>
        <span className="win-name">{w.name}</span>
        <span className="win-hand">· {w.hand}</span>
      </div>
      <span className="card-row casino-win-row">
        {w.cards.map((c) => (
          <PlayingCard key={c} card={c} size="small" />
        ))}
      </span>
    </>
  )
}

// Строка шансов стола (#137): одна строка подписи — имена сжимаются многоточием, проценты и «ещё N» — нет.
// Кнопка (#142): касание раскрывает список столбиком — все ненулевые шансы, полные имена; ещё касание сворачивает
// room — узкий телефон (#467): ширина строки, rem; имён — сколько входит целиком, остальные — в «ещё N»
function ChanceLine({ top: named, more: rest, all, expanded, onToggle, room }: Chances & { room: number | null }) {
  const top = room === null ? named : named.slice(0, oddsFit(named, rest, room))
  const more = rest + named.length - top.length
  if (expanded)
    return (
      <button
        type="button"
        className="casino-odds-toggle"
        aria-expanded
        title="Шансы стола — свернуть"
        onClick={onToggle}
      >
        <span className="odds-list">
          {all.map((c, i) => (
            <span key={i} className="odds-row">
              <span className="odds-full">{c.name}</span> — <span className="odds-pct">{`${c.percent} %`}</span>
            </span>
          ))}
        </span>
      </button>
    )
  return (
    <button
      type="button"
      className="casino-odds-toggle casino-board-line casino-odds"
      aria-expanded={false}
      disabled={top.length === 0}
      title="Шансы стола — раскрыть"
      onClick={onToggle}
    >
      {top.map((c, i) => (
        <span key={i} className="odds-item">
          <span className="odds-name">{c.name}</span>
          <span className="odds-pct">{`${c.percent} %`}</span>
        </span>
      ))}
      {more > 0 && <span className="odds-more">ещё {more}</span>}
      {top.length > 0 && (
        <span className="odds-more" aria-hidden="true">
          ▾
        </span>
      )}
      {top.length === 0 && ' '}
    </button>
  )
}

// Место: имя, карты лицом; победитель последнего открытого стола — рамка и подпись руки.
// С шансами (#137) вместо подписи руки — ожидаемый итог раунда («≈ +45 ₽»), рука — в подсказке; все столы
// открыты — итог точный, как в «Итоге раунда». index — номер места по часовой: по нему карты места в анимации раздачи.
// fit — телефон (#254): ширина места и шрифт имени из casinoLayout — имя целиком; не вошло и шрифтом 0,65rem —
// многоточие, полное имя — в подсказке и в тексте для чтения с экрана
function Seat({ seat, index, fit }: { seat: SeatData; index: number; fit?: SeatFit }) {
  const net = seat.net
  const estimate = net === undefined ? 0 : seat.exact ? net : Math.round(net / 100) * 100
  const style = fit && ({ '--seat-w': `${fit.w}rem`, '--name-font': `${fit.font}rem` } as CSSProperties)
  return (
    <div className={seat.win ? 'casino-seat winner' : 'casino-seat'} style={style || undefined}>
      <span className="seat-name" title={fit ? seat.name : undefined}>
        {seat.name}
      </span>
      <span className="card-row casino-hand">
        {seat.cards.map((c, i) => (
          <PlayingCard key={i} card={c} fly={flyKey(seatGroup(index), i)} />
        ))}
      </span>
      {net === undefined ? (
        <span className="seat-mark" title={seat.win ?? undefined}>
          {seat.win ?? ' '}
        </span>
      ) : (
        <span
          className={'seat-mark seat-net ' + (estimate > 0 ? 'plus' : estimate < 0 ? 'minus' : '')}
          title={seat.win ?? undefined}
        >
          {(seat.exact ? '' : '≈ ') + formatRub(estimate, true)}
        </span>
      )}
      {seat.burst && <HandBurst title={seatBurst(seat.burst)} ms={PREFLOP_MS} />}
    </div>
  )
}

// Надпись особой руки у места (#296): место на телефоне уже слова «Карманные» — мягкие переносы по слогам
// (автоперенос по словарю есть не в каждом браузере); на широком окне место шире — переносов не видно
function seatBurst(label: string): string {
  return label.replace('Карманные', 'Кар­ман­ные').replace('король', 'ко­роль')
}

// До раздачи — тот же стол: места с именами и рубашками, столы рубашкой с частью банка
function EmptyTable(props: {
  kind: DealKind
  ids: string[]
  tables: number
  stake: number
  nameById: Map<string, string>
  look: Look
}) {
  const { kind, ids, tables, stake, nameById, look } = props
  const back = Array.from({ length: DEAL_KINDS[kind].hand }, () => null)
  const parts = tableParts(stake * ids.length, tables)
  return (
    <Felt
      kind={kind}
      look={look}
      seats={ids.map((pid) => ({ id: pid, name: nameById.get(pid) ?? '?', cards: back, win: null }))}
      boards={parts.map((part) => ({
        cards: Array.from({ length: BOARD_CARDS }, () => null),
        part,
        open: false,
        last: false,
        winners: [],
        win: [],
      }))}
    />
  )
}

// После раздачи: у мест карты лицом, столы рубашкой до «Открыть стол» или своего срока (#134).
// Открывающийся стол (flipping) — shown карт лицом слева, остальные рубашкой; победитель — после последней
function CasinoTable(props: {
  dealt: Dealt
  opened: number
  shown: number
  flipping: boolean
  odds: CasinoOdds | null // шансы выключены или ещё не посчитаны — null (#137)
  bursts: Bursts // особые руки на глазах (#296)
  nameById: Map<string, string>
  look: Look
}) {
  const { dealt, opened, shown, flipping, odds, bursts, nameById, look } = props
  const { deal, results, stake, fly } = dealt
  const name = (pid: string) => nameById.get(pid) ?? '?'
  const parts = tableParts(stake * deal.ids.length, deal.boards.length)
  const current = opened > 0 && !flipping ? results[opened - 1] : null
  const exact = opened >= deal.boards.length && !flipping
  // Раскрытые строки шансов (#142) — только у этой раздачи: «Ещё раунд» — всё свёрнуто; не помнится
  const [unfolded, setUnfolded] = useState<{ deal: Deal; boards: number[] }>({ deal, boards: [] })
  const expanded = unfolded.deal === deal ? unfolded.boards : []
  const toggle = (t: number) =>
    setUnfolded({ deal, boards: expanded.includes(t) ? expanded.filter((b) => b !== t) : [...expanded, t] })
  const chancesOf = (t: number): Chances => {
    const shares = odds?.boards[t] ?? []
    const named = (list: { id: string; percent: number }[]) => list.map((c) => ({ name: name(c.id), percent: c.percent }))
    const { top, more } = topOdds(deal.ids, shares)
    return {
      top: named(top),
      more,
      all: named(topOdds(deal.ids, shares, deal.ids.length).top),
      expanded: expanded.includes(t),
      onToggle: () => toggle(t),
    }
  }
  return (
    <Felt
      kind={deal.kind}
      look={look}
      fly={fly}
      seats={deal.ids.map((pid, p) => ({
        id: pid,
        name: name(pid),
        cards: deal.hands[pid],
        win: current?.winners.includes(pid) ? current.hand : null,
        ...(odds && { net: odds.net[p], exact }),
        burst: bursts.preflop[pid] ?? null,
      }))}
      boards={deal.boards.map((board, i) => {
        const turn = flipping && i === opened - 1
        const open = i < opened && !turn // открыт целиком
        const r = results[i]
        const special = open ? bursts.boards[i] : undefined
        return {
          cards: open ? board : turn ? board.map((c, k) => (k < shown ? c : null)) : board.map(() => null),
          part: parts[i],
          open,
          turn,
          last: open && i === opened - 1,
          // У каждого открытого стола — его победители (Р-50), а не только у последнего
          winners: open ? r.winners.map((pid) => ({ name: name(pid), hand: r.hand, cards: r.best[pid] })) : [],
          win: open ? r.winners.flatMap((pid) => r.best[pid]) : [],
          ...(odds && !open && { chances: chancesOf(i) }),
          burst: special ? { title: special.label, sub: special.ids.map(name).join(', ') } : null,
        }
      })}
    />
  )
}

type SummaryScope = 'round' | 'evening'
const SCOPES: [SummaryScope, string][] = [
  ['round', 'Раунд'],
  ['evening', 'Весь вечер'],
]

// «Итог раунда» — раскрыт, касание заголовка сворачивает. Под заголовком — «Раунд» или «Весь вечер» (#376):
// итог этого раунда или раунды казино игры, как они записаны в неё, — тем же счётом, что экран игры
function Summary(props: {
  dealt: Dealt
  game: Game
  unrecorded: boolean // раунд не записан и будет записан (не все при своих)
  nameById: Map<string, string>
  open: boolean
  onToggle: () => void
  scope: SummaryScope
  onScope: (scope: SummaryScope) => void
}) {
  const { dealt, game, unrecorded, nameById, open, onToggle, scope, onScope } = props
  const { deal, results, stake } = dealt
  const pot = stake * deal.ids.length
  const shares = roundShares(
    stake,
    deal.ids,
    results.map((r) => r.winners),
  )
  return (
    <section className="card summary">
      <button type="button" className="casino-fold plain" aria-expanded={open} onClick={onToggle}>
        <strong className="grow">Итог раунда</strong>
        <span className="muted">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="row summary-scope">
          {SCOPES.map(([s, title]) => (
            <button
              key={s}
              type="button"
              className={scope === s ? 'big primary grow' : 'big grow'}
              aria-pressed={scope === s}
              onClick={() => onScope(s)}
            >
              {title}
            </button>
          ))}
        </div>
      )}
      {open && scope === 'evening' && <Evening game={game} unrecorded={unrecorded} nameById={nameById} />}
      {open && scope === 'round' && (
        <>
          <p className="ok">
            Раунд в ноль: роздано {formatRub(shares.reduce((s, x) => s + x.won, 0))} из {formatRub(pot)}
          </p>
          <table className="totals three">
            <thead>
              <tr>
                <th />
                <th className="num">выиграл</th>
                <th className="num">ставка</th>
                <th className="num">итог</th>
              </tr>
            </thead>
            <tbody>
              {shares.map((s) => (
                <tr key={s.id}>
                  <td>{nameById.get(s.id) ?? '?'}</td>
                  <td className="num">{formatRub(s.won)}</td>
                  <td className="num">−{formatRub(stake)}</td>
                  <td className={'num ' + (s.net > 0 ? 'plus' : s.net < 0 ? 'minus' : '')}>
                    <strong>{formatRub(s.net, true)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}

// «Весь вечер» (#376): раунды казино игры, как записаны в неё (и вписанные строкой), — счёт экрана игры
// (gameResult): «Раундов: N», сходится ли, итог казино у каждого с долей в раундах, в порядке участников игры.
// Этот раунд ещё не записан — строкой, в сумме его нет
function Evening(props: { game: Game; unrecorded: boolean; nameById: Map<string, string> }) {
  const { game, unrecorded, nameById } = props
  const rounds = game.casino ?? []
  const result = gameResult(game)
  const rows = result.players.filter((r) => r.inCasino)
  return (
    <>
      {unrecorded && <p className="muted">Этот раунд ещё не записан</p>}
      {rounds.length === 0 ? (
        <p className="muted">Раундов в этой игре ещё нет</p>
      ) : (
        <>
          <p>Раундов: {formatNumber(rounds.length)}</p>
          <p className={result.casinoOk ? 'ok' : 'warn'}>
            {result.casinoOk ? 'Казино сходится: все раунды в ноль' : 'Казино не сходится — проверьте раунды'}
          </p>
          {rows.length > 0 && (
            <table className="totals">
              <tbody>
                {rows.map((r) => (
                  <tr key={r.playerId}>
                    <td>{nameById.get(r.playerId) ?? '?'}</td>
                    <td className={'num ' + (r.casino > 0 ? 'plus' : r.casino < 0 ? 'minus' : '')}>
                      <strong>{formatRub(r.casino, true)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </>
  )
}
