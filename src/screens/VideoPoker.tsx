import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { formatNumber } from '../calc/format'
import { cardFace } from '../calc/pokerView'
import {
  betOf,
  columnBet,
  deal,
  draw,
  handCards,
  handLine,
  inHand,
  newVideoPoker,
  nextStep,
  PAY_TABLE,
  payName,
  payout,
  ROYAL_NOTE,
  setBet,
  stepLabel,
  takeLoan,
  toggleHeld,
  VIDEO_BETS,
  VIDEO_HAND,
  VIDEO_START,
  wonPay,
  type VideoPoker,
  type VideoStep,
} from '../calc/videoPoker'
import { lookClass } from '../calc/pokerLook'
import { DEFAULT_SETTINGS } from '../poker/table'
import type { Card } from '../poker/cards'
import { PlayingCard, reducedMotion } from './PokerRoom'
import { hasOwnBack, loadCardAnim, loadMyLook, loadVideoPoker, saveVideoPoker, storageWorks, subscribeVideoPoker } from './pokerStorage'

export const VIDEO_HASH = '#/poker/video'

// После смены шага главная кнопка столько не отвечает: второе быстрое касание не меняет и не раздаёт лишнего
const STEP_PAUSE_MS = 400
const RESET = `Начать заново? Счёт снова ${formatNumber(VIDEO_START)}, раздачи и лучшая комбинация — с нуля.`
const STEPS: Record<VideoStep, (g: VideoPoker) => VideoPoker> = { deal: (g) => deal(g), draw, loan: takeLoan }
const NO_CARDS: (Card | null)[] = Array.from({ length: VIDEO_HAND }, () => null)

// Счёт этого устройства; ещё не играли — null
export const useVideoPoker = () => useSyncExternalStore(subscribeVideoPoker, loadVideoPoker)

// Перемена ложится на записанное сейчас — и соседней вкладкой тоже; вернулся тот же счёт — писать нечего
function change(step: (g: VideoPoker) => VideoPoker): boolean {
  const before = loadVideoPoker() ?? newVideoPoker()
  const after = step(before)
  if (after === before) return false
  saveVideoPoker(after)
  return true
}

// «Видеопокер» (#458, Р-166): один против таблицы выплат, без сети. Раздача с отметками — в памяти устройства после
// каждого касания: перезагрузка и уход с экрана возвращают её же
export function VideoPokerScreen() {
  const [fresh] = useState(newVideoPoker)
  const [kept] = useState(storageWorks)
  const game = useVideoPoker() ?? fresh
  const steppedAt = useRef(-STEP_PAUSE_MS)
  // Карты переворачиваются, только когда сданы на глазах, а не при возврате на экран
  const [turned, setTurned] = useState(false)
  // Ставку тронули после раздачи: таблица — уже про следующую, выигравшая строка не выделена (Р-167)
  const [betTouched, setBetTouched] = useState(false)

  function press() {
    if (performance.now() - steppedAt.current < STEP_PAUSE_MS) return
    if (!change((g) => STEPS[nextStep(g)](g))) return
    steppedAt.current = performance.now()
    setTurned(true)
    setBetTouched(false)
  }

  function chooseBet(bet: number) {
    change((g) => setBet(g, bet))
    setBetTouched(true)
  }

  function restart() {
    if (!confirm(RESET)) return
    saveVideoPoker(newVideoPoker())
    steppedAt.current = performance.now()
  }

  // Клавиши: 1–5 — отметить карту, Enter — главная кнопка, где бы ни был фокус (карту и ставку с клавиатуры жмёт пробел);
  // на ссылках и «Начать заново» Enter — их собственный. Удержанная клавиша — одно нажатие
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Enter') {
        if (e.target instanceof Element && e.target.closest('a, .video-reset')) return
        e.preventDefault()
        if (!e.repeat) press()
        return
      }
      const card = '12345'.indexOf(e.key)
      if (e.key.length === 1 && card >= 0 && !e.repeat) change((g) => toggleHeld(g, card))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const playing = inHand(game)
  const bet = betOf(game)
  const won = wonPay(game)
  const column = betTouched ? bet : columnBet(game)
  const cards = game.hand ? handCards(game.hand) : NO_CARDS
  const anim = turned && loadCardAnim() && !reducedMotion()

  return (
    <main className={`screen video-screen ${lookClass(DEFAULT_SETTINGS, loadMyLook(), hasOwnBack())}`}>
      <header className="bar">
        <a className="bar-link" href="#/poker">
          ← Играть
        </a>
        <h1 className="video-title">Видеопокер</h1>
        <a className="bar-link" href="#/help/video" aria-label="Справка">
          ?
        </a>
      </header>

      <div className="video-layout">
        <section className="video-side">
          <div className="video-account">
            <p className="video-chips">
              Счёт <strong>{formatNumber(game.chips)}</strong>
            </p>
            {game.loans > 0 && <p className="muted video-small">брали ещё: {formatNumber(game.loans)}</p>}
            <button type="button" className="link video-reset" onClick={restart}>
              Начать заново
            </button>
          </div>
          <p className="muted video-small">
            Раздач сыграно: {formatNumber(game.played)} · лучшая: {game.best ? payName(game.best) : 'пока нет'}
          </p>

          <table className="video-pays">
            <caption className="visually-hidden">Таблица выплат: сколько фишек платит комбинация при каждой ставке</caption>
            <thead>
              <tr>
                <th scope="col">Ставка</th>
                {VIDEO_BETS.map((b) => (
                  <th key={b} scope="col" className={b === column ? 'num on' : 'num'}>
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PAY_TABLE.map((line) => (
                <tr key={line.id} className={line.id === won && !betTouched ? 'won' : undefined}>
                  <th scope="row">{line.name}</th>
                  {VIDEO_BETS.map((b) => (
                    <td key={b} className={b === column ? 'num on' : 'num'}>
                      {formatNumber(payout(line.id, b))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted video-small">{ROYAL_NOTE}</p>
        </section>

        <section className="video-play">
          <p className={won ? 'video-line ok' : 'video-line'} aria-live="polite">
            {handLine(game)}
          </p>

          <div className={anim ? 'video-cards anim' : 'video-cards'}>
            {cards.map((card, i) => {
              const held = playing && game.hand !== null && game.hand.held[i]
              const face = card && cardFace(card)
              return (
                <button
                  key={i}
                  type="button"
                  className={held ? 'video-card on' : 'video-card'}
                  aria-label={face ? (playing ? `Оставить ${face.rank}${face.suit}` : `${face.rank}${face.suit}`) : 'Карта рубашкой'}
                  aria-pressed={held}
                  aria-disabled={!playing}
                  onClick={() => change((g) => toggleHeld(g, i))}
                >
                  <PlayingCard key={card ?? 'back'} card={card} size="big" />
                  <span className="video-held">{held ? 'Оставить' : ' '}</span>
                </button>
              )
            })}
          </div>

          <div className="video-bet" role="group" aria-label="Ставка">
            <span className="video-bet-label">Ставка</span>
            {VIDEO_BETS.map((b) => {
              const off = playing || b > game.chips
              return (
                <button
                  key={b}
                  type="button"
                  className={b === bet ? 'big primary' : 'big'}
                  aria-pressed={b === bet}
                  aria-disabled={off}
                  onClick={() => !off && chooseBet(b)}
                >
                  {b}
                </button>
              )
            })}
          </div>
          <p className="muted video-small video-keys">Клавиши: 1–5 — оставить карту, Enter — раздать и сменить</p>
          {!kept &&<p className="warn video-small">Память браузера недоступна — счёт пропадёт, когда закроете приложение</p>}

          <div className="video-dock">
            <button type="button" className="big primary wide" onClick={press}>
              {stepLabel(game)}
            </button>
          </div>
        </section>
      </div>
    </main>
  )
}
