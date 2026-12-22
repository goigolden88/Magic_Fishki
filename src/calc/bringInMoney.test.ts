// Стад с bring-in (#397, Р-151) в счёте: «Итог вечера», «Отчёт сессии», bb/100, лучшие раздачи, банк по улицам и позиции.
// Правила раздачи — src/poker/bringIn.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../poker/cards'
import { finishedHand, keepHand, type HistoryHand } from '../poker/history'
import type { OwnGame } from '../poker/ownGame'
import { createTable, type TableState } from '../poker/table'
import { bet, call, check, fold, play, raise, start, type Step } from '../poker/testing'
import { eveningResult, roomEvening, savedHands } from './evenings'
import { handMoney, handPosition } from './handResult'
import { historyRows, pickHistory, pickOptions, NO_PICK } from './historyFilter'
import { allTimeHud, allTimeMore } from './pokerAllTime'
import { historyHandView, liveHandView, tableView } from './pokerView'
import { sessionReport } from './sessionReport'

const STUD: OwnGame = {
  id: 'own-stud7', name: 'Стад', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'fixed', stud: 7, bringIn: true,
}
const PLAYERS = [['p0', 'Аня'], ['p1', 'Боря'], ['p2', 'Вера']]
const ALL = '23456789TJQKA'.split('').flatMap((r) => 'cdhs'.split('').map((s) => `${r}${s}` as Card))

// Первая открытая: у p1 двойка (ставит bring-in), у p2 тройка, у p0 туз; order — с первого после кнопки
function deck(order: string[]): Card[] {
  const door: Record<string, Card> = { p0: 'Ac', p1: '2c', p2: '3c' }
  const rest = ALL.filter((c) => !Object.values(door).includes(c))
  const first = [...rest.slice(0, 2 * order.length), ...order.map((id) => door[id])]
  return [...first, ...ALL.filter((c) => !first.includes(c))]
}

function table(): TableState {
  const r = createTable('p0', 'Аня', { cards: 'phones', maxSeats: 7, games: [STUD], game: STUD.id }, 0, 'r-anya')
  if (!r.ok) throw new Error(r.error)
  return play(r.state, PLAYERS.slice(1).map(([from, name]): Step => ({ from, msg: { type: 'sit', name } })), false)
}

// Три раздачи: все спасовали против bring-in; дополнение и ставка на 4-й улице; короткая — снова пас
function evening() {
  let state = table()
  let history: HistoryHand[] = []
  const go = (steps: Step[]) => {
    for (const step of steps) {
      const next = play(state, [step], false)
      history = keepHand(history, finishedHand(state, next))
      state = next
    }
  }
  const pay = bet('p1', { type: 'bringin' })
  go([start('p0', deck(['p1', 'p2', 'p0'])), pay, fold('p2'), fold('p0')])
  go([start('p0', deck(['p2', 'p0', 'p1'])), pay, call('p2'), raise('p0', 10), fold('p1'), call('p2')])
  let live = state
  while (state.hand) {
    // Идущая раздача — после первого хода на 4-й улице
    if (state.hand.stage === 'flop') live = state
    const { seats, toAct, currentBet, stage } = state.hand
    const seat = seats[toAct]
    go([stage === 'flop' && currentBet === 0 ? raise(seat.id, 10) : currentBet > seat.bet ? call(seat.id) : check(seat.id)])
  }
  go([start('p0', deck(['p0', 'p1', 'p2'])), raise('p1', 10), fold('p2'), fold('p0')])
  const nets = Object.fromEntries(state.players.map((p) => [p.id, p.chips - 1000]))
  return { state, history, live, nets, saved: savedHands(roomEvening('ABCDEF', state, 'p0'), history) }
}

describe('стад с bring-in: итоги', () => {
  const { state, history, live, nets, saved } = evening()

  it('«Итог вечера», «Отчёт сессии», bb/100 и лучшие раздачи — фишка в фишку со стеками', () => {
    expect(history).toHaveLength(3)
    const result = eveningResult(saved)!
    expect(Object.fromEntries(result.players.map((p) => [p.id, p.net]))).toEqual(nets)
    expect(result.plus + result.minus).toBe(0)
    const report = sessionReport(saved)!
    expect(report.net).toBe(nets.p0 * 10)
    expect(report.curve.slice(0, 2)).toEqual([0, -20])
    const anya = { id: 'r-anya', name: 'Аня' }
    expect(allTimeHud(anya, saved)).toMatchObject({ netHands: 3, net: nets.p0 * 10, stealChances: 0, hands: 3, vpip: 1, pfr: 1 })
    expect(allTimeHud(anya, saved)).toEqual({ ...state.hud!.p0 })
    const more = allTimeMore(anya, saved)
    expect([...more.best, ...more.worst].reduce((a, o) => a + o.chips, 0)).toBe(nets.p0)
  })

  it('банк улицы: до ходов — только анте, дальше — с bring-in и дополнением; в идущей раздаче — так же', () => {
    const money = handMoney(history[1])!
    expect([money.potAt.preflop, money.potAt.flop]).toEqual([6, 31])
    expect(money.committed.p1).toBe(7)
    const view = liveHandView(live)!
    expect(view.streets.map((x) => x.pot)).toEqual([6, 31])
    expect(view.streets[0].moves).toContain('Боря: bring-in 5')
  })

  it('позиций нет ни у стола, ни в записи, ни в отборе', () => {
    expect(tableView(live, 'p0', 0).seats.map((x) => x.position)).toEqual([null, null, null])
    expect(handPosition(history[1], 'p0')).toBeNull()
    expect(historyHandView(saved[1]).positions).toEqual([null, null, null])
    const rows = historyRows(saved)
    expect(rows.map((r) => r.mine?.position)).toEqual([null, null, null])
    expect(pickOptions(rows).positions).toEqual([])
    expect(pickHistory(rows, { ...NO_PICK, position: 'BTN' }).rows).toEqual([])
  })

  it('та же раздача без признака — считается от блайндов, как раньше', () => {
    const last = history[0]
    const { bringIn: _b, ...game } = last.record!.game
    const old = { ...last, record: { ...last.record!, game } }
    expect(handPosition(old, 'p0')).toBe('BTN')
    expect(handMoney(old)!.potAt.preflop).toBe(21)
  })
})
