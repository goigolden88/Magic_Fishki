// Фикс-лимит (#333, Р-123): размер ставки по кругам, ставка и рейз ровно, потолок, страддл, неполный олл-ин
import { describe, expect, it } from 'vitest'
import { actionsView } from '../calc/pokerView'
import { deckFor, type GameDef } from './game'
import { act, fixedBet, fixedSize, startHand, type Hand, type StartSeat } from './hand'
import { ownGameDef, type OwnGame } from './ownGame'
import type { BetAction } from './protocol'
import { DEFAULT_SETTINGS, limitFor, type Settings, type TableState } from './table'
import { award, fold, newTable, play, start, type Step } from './testing'
import { buildLevels, DEFAULT_TOURNAMENT } from './tournament'

const seats = (n: number, chips = 1000): StartSeat[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, chips }))

// Раздача с фикс-лимитом, блайнды 5/10, кнопка — p0. Живые карты — четыре круга холдема
function fixedHand(n: number, opts: { chips?: number[]; straddle?: boolean; game?: GameDef } = {}): Hand {
  const list = seats(n).map((s, i) => ({ ...s, chips: opts.chips?.[i] ?? s.chips }))
  const deal = opts.game ? { game: opts.game, deck: deckFor(opts.game) } : undefined
  return startHand(1, list, 0, 5, 10, deal, 0, 'fixed', opts.straddle ?? false)
}

// Ход того, чья очередь; ошибка — исключение
function go(hand: Hand, playerId: string, action: BetAction): void {
  expect(hand.seats[hand.toAct]?.id).toBe(playerId)
  const error = act(hand, playerId, action)
  if (error) throw new Error(`${playerId}: ${error}`)
}

const raise = (to: number): BetAction => ({ type: 'raise', to })
const CALL: BetAction = { type: 'call' }
const CHECK: BetAction = { type: 'check' }
const FOLD: BetAction = { type: 'fold' }

// Своя игра с R кругами торгов: стол в R − 1 круг
const gameOf = (board: number[]): GameDef => {
  const g: OwnGame = { id: 'own-fix', name: 'Фикс', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board, limit: 'fixed' }
  return ownGameDef(g)
}

// Вид панели для стола с одной раздачей
const panel = (hand: Hand, id: string) => actionsView({ hand } as unknown as TableState, id)

describe('фикс-лимит: размер ставки круга', () => {
  it('R = 4 (холдем): до флопа и флоп — малая, тёрн и ривер — большая', () => {
    expect([0, 1, 2, 3].map((r) => fixedBet(10, r, 4))).toEqual([10, 10, 20, 20])
  })

  it('R = 3: первый круг — малая, второй и третий — большая', () => {
    expect([0, 1, 2].map((r) => fixedBet(10, r, 3))).toEqual([10, 20, 20])
  })

  it('R = 2: первый — малая, второй — большая', () => {
    expect([0, 1].map((r) => fixedBet(10, r, 2))).toEqual([10, 20])
  })

  it('R = 5 (#391): два круга — малая, три — большая; размер раздачи меняется на третьем', () => {
    expect([0, 1, 2, 3, 4].map((r) => fixedBet(10, r, 5))).toEqual([10, 10, 20, 20, 20])
    const hand = fixedHand(2, { game: gameOf([3, 1, 0, 1]) })
    const sizes = [fixedSize(hand)]
    go(hand, 'p0', CALL)
    go(hand, 'p1', CHECK)
    for (let k = 1; k < 5; k++) {
      sizes.push(fixedSize(hand))
      if (k === 4) break
      go(hand, 'p1', CHECK)
      go(hand, 'p0', CHECK)
    }
    expect(hand.stage).toBe('fifth')
    expect(sizes).toEqual([10, 10, 20, 20, 20])
    expect(act(hand, 'p1', raise(10))).toBe('В фикс-лимите — ровно 20')
  })

  it('размер раздачи — по кругам описания игры: стол 3-1 — три круга, на флопе уже большая', () => {
    const hand = fixedHand(2, { game: gameOf([3, 1]) })
    expect(hand.cards?.game.rounds).toHaveLength(3)
    expect(fixedSize(hand)).toBe(10)
    go(hand, 'p0', CALL)
    go(hand, 'p1', CHECK)
    expect(hand.stage).toBe('flop')
    expect(fixedSize(hand)).toBe(20)
    expect(hand.minRaise).toBe(20)
    expect(hand.raises).toBe(0)
  })
})

describe('фикс-лимит: ставка и рейз', () => {
  it('до флопа рейз — ровно до 20; другая сумма — отказ «В фикс-лимите — ровно N»', () => {
    const hand = fixedHand(4)
    // p0 — кнопка, p1 — SB, p2 — BB, ходит p3
    expect(hand.raises).toBe(1)
    expect(act(hand, 'p3', raise(25))).toBe('В фикс-лимите — ровно 20')
    expect(act(hand, 'p3', raise(40))).toBe('В фикс-лимите — ровно 20')
    expect(act(hand, 'p3', { type: 'allin' })).toBe('В фикс-лимите — ровно 20')
    go(hand, 'p3', raise(20))
    expect(hand.raises).toBe(2)
    expect(act(hand, 'p0', raise(40))).toBe('В фикс-лимите — ровно 30')
    go(hand, 'p0', raise(30))
    expect(hand.currentBet).toBe(30)
  })

  it('тёрн: ставка — 20, рейз — до 40', () => {
    const hand = fixedHand(2)
    go(hand, 'p0', CALL)
    go(hand, 'p1', CHECK)
    go(hand, 'p1', CHECK)
    go(hand, 'p0', CHECK)
    expect(hand.stage).toBe('turn')
    expect(act(hand, 'p1', raise(10))).toBe('В фикс-лимите — ровно 20')
    go(hand, 'p1', raise(20))
    expect(act(hand, 'p0', raise(60))).toBe('В фикс-лимите — ровно 40')
    go(hand, 'p0', raise(40))
    expect(hand.raises).toBe(2)
  })

  it('потолок — на четвёртой ставке: втроём дальше 40 до флопа не повысить, панель без рейза', () => {
    const hand = fixedHand(3)
    // Втроём: p0 — кнопка (ходит первым), p1 — SB, p2 — BB
    go(hand, 'p0', raise(20))
    go(hand, 'p1', raise(30))
    expect(panel(hand, 'p2')?.fixed).toBe('Фикс-лимит: ещё 1 повышение')
    go(hand, 'p2', raise(40))
    expect(hand.raises).toBe(4)
    expect(act(hand, 'p0', raise(50))).toBe('Потолок: повышать больше нельзя — можно уравнять или сбросить')
    const view = panel(hand, 'p0')
    expect(view?.raise).toBeNull()
    expect(view?.allIn).toBeNull()
    expect(view?.call).toBe(20)
    expect(view?.fixed).toBe('Потолок: повышать больше нельзя')
    go(hand, 'p0', CALL)
  })

  it('вдвоём — без потолка: один сбросил — повышать можно дальше четырёх ставок', () => {
    const hand = fixedHand(3)
    go(hand, 'p0', raise(20))
    go(hand, 'p1', raise(30))
    go(hand, 'p2', raise(40))
    go(hand, 'p0', FOLD)
    expect(panel(hand, 'p1')?.fixed).toBe('Вдвоём — без потолка')
    go(hand, 'p1', raise(50))
    go(hand, 'p2', raise(60))
    expect(hand.raises).toBe(6)
    expect(hand.currentBet).toBe(60)
  })

  it('страддл — первое повышение: рейз после него — до 30 (а не до 40), потолок — на 40', () => {
    const hand = fixedHand(4, { straddle: true })
    expect(hand.straddle).toBe(20)
    expect(hand.raises).toBe(2)
    expect(hand.minRaise).toBe(10)
    // Ходит следующий за страддлом — p0 (кнопка)
    expect(act(hand, 'p0', raise(40))).toBe('В фикс-лимите — ровно 30')
    go(hand, 'p0', raise(30))
    go(hand, 'p1', raise(40))
    expect(act(hand, 'p2', raise(50))).toBe('Потолок: повышать больше нельзя — можно уравнять или сбросить')
  })

  it('неполный олл-ин: можно, в потолок не считается; «доставить до полной» — до последней полной плюс размер', () => {
    // p3 — 15 фишек: олл-ин до 15 меньше рейза до 20
    const hand = fixedHand(4, { chips: [1000, 1000, 1000, 15] })
    expect(panel(hand, 'p3')?.allIn).toBe(15)
    expect(panel(hand, 'p3')?.raise).toBeNull()
    expect(act(hand, 'p3', raise(12))).toBe('В фикс-лимите — ровно 15')
    go(hand, 'p3', { type: 'allin' })
    expect(hand.currentBet).toBe(15)
    expect(hand.fullBet).toBe(10)
    expect(hand.raises).toBe(1)
    // Следующий доставляет до полной: 10 + 10 = 20, это полное повышение
    expect(panel(hand, 'p0')?.raise).toMatchObject({ label: 'Рейз', min: 20, max: 20 })
    expect(act(hand, 'p0', raise(25))).toBe('В фикс-лимите — ровно 20')
    go(hand, 'p0', raise(20))
    expect(hand.raises).toBe(2)
    expect(hand.fullBet).toBe(20)
  })

  it('неполный олл-ин не открывает торги тому, кто уже ходил', () => {
    // p0 — кнопка, 1000; p1 — SB, 25 фишек
    const hand = fixedHand(3, { chips: [1000, 25, 1000] })
    go(hand, 'p0', raise(20))
    go(hand, 'p1', { type: 'allin' }) // до 25 — меньше полного рейза до 30
    go(hand, 'p2', CALL)
    expect(hand.toAct).toBe(0)
    expect(act(hand, 'p0', raise(30))).toBe('Неполный олл-ин не открывает торги: можно уравнять или сбросить')
    expect(panel(hand, 'p0')?.raise).toBeNull()
  })

  it('после флопа первая ставка — ровно размер круга, кнопка «Ставка»', () => {
    const hand = fixedHand(2)
    go(hand, 'p0', CALL)
    go(hand, 'p1', CHECK)
    expect(hand.stage).toBe('flop')
    expect(panel(hand, 'p1')).toMatchObject({
      check: true,
      raise: { label: 'Ставка', min: 10, max: 10, quick: [] },
      allIn: null,
      fixed: 'Вдвоём — без потолка',
    })
    expect(act(hand, 'p1', raise(20))).toBe('В фикс-лимите — ровно 10')
    go(hand, 'p1', raise(10))
    expect(hand.raises).toBe(1)
  })

  it('строка панели: до флопа у первого — «ещё 3 повышения», на новом круге — «ставка и три повышения»', () => {
    const hand = fixedHand(3)
    expect(panel(hand, 'p0')?.fixed).toBe('Фикс-лимит: ещё 3 повышения')
    expect(panel(hand, 'p0')?.raise).toMatchObject({ label: 'Рейз', min: 20, max: 20 })
    go(hand, 'p0', CALL)
    go(hand, 'p1', CALL)
    go(hand, 'p2', CHECK)
    expect(panel(hand, 'p1')?.fixed).toBe('Фикс-лимит: ставка и три повышения за круг')
  })
})

// Фикс-лимит у встроенных игр (#334, Р-123): 'fixed' — у холдема и омахи, 'pot' — только у омахи
describe('фикс-лимит у холдема и омахи: limitFor', () => {
  const at = (s: Partial<Settings>) => limitFor({ ...DEFAULT_SETTINGS, ...s })

  it('холдем: фикс-лимит — по настройке; пот-лимит и без поля — без лимита', () => {
    expect(at({ limit: 'fixed' })).toBe('fixed')
    expect(at({ game: 'holdem', limit: 'fixed' })).toBe('fixed')
    expect(at({ game: 'holdem' })).toBe('nolimit')
    expect(at({ game: 'holdem', limit: 'nolimit' })).toBe('nolimit')
    expect(at({ game: 'holdem', limit: 'pot' })).toBe('nolimit')
  })

  it('омаха: по настройке, без поля — пот-лимит', () => {
    expect(at({ game: 'omaha' })).toBe('pot')
    expect(at({ game: 'omaha', limit: 'pot' })).toBe('pot')
    expect(at({ game: 'omaha', limit: 'nolimit' })).toBe('nolimit')
    expect(at({ game: 'omaha', limit: 'fixed' })).toBe('fixed')
  })

  it('шорт-дек — всегда без лимита', () => {
    for (const limit of [undefined, 'pot', 'nolimit', 'fixed'] as const) expect(at({ game: 'shortdeck', limit })).toBe('nolimit')
  })

  it('«Микс» меняет только игру: стол фикс-лимит — фикс и у холдема, и у омахи; пот-лимит — только у омахи', () => {
    const fixed: Partial<Settings> = { cards: 'phones', mix: true, limit: 'fixed' }
    expect(['holdem', 'omaha', 'shortdeck'].map((game) => at({ ...fixed, game: game as Settings['game'] }))).toEqual(['fixed', 'fixed', 'nolimit'])
    const pot: Partial<Settings> = { cards: 'phones', mix: true, limit: 'pot' }
    expect(['holdem', 'omaha', 'shortdeck'].map((game) => at({ ...pot, game: game as Settings['game'] }))).toEqual(['nolimit', 'pot', 'nolimit'])
  })

  it('стол холдема с фикс-лимитом: раздача — фикс, рейз до флопа — ровно до 20', () => {
    const s = play(newTable(['p0', 'p1', 'p2'], { limit: 'fixed' }), [start('p0')], false)
    expect(s.hand?.limit).toBe('fixed')
    expect(panel(s.hand!, 'p0')?.raise).toMatchObject({ label: 'Рейз', min: 20, max: 20 })
  })

  it('турнир: ставки растут с BB уровня — на втором уровне рейз до флопа ровно до 2 BB', () => {
    const MIN = 60_000
    const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10 }
    const cup: Partial<Settings> = { sb: 10, bb: 20, format: 'tournament', tournament, limit: 'fixed' }
    const when = (step: Step, now: number): Step => ({ ...step, now })
    let s = play(newTable(['h', 'g'], cup), [start('h'), when(fold('h'), 12 * MIN)], false)
    s = play(s, [award('h', s.hand!.pots.map(() => ['g']), 12 * MIN)], false)
    expect(s.hand).toBeNull()
    s = play(s, [when(start('h'), 12 * MIN)], false)
    const level = buildLevels(tournament, 10, 20)[1]
    expect(s.hand).toMatchObject({ limit: 'fixed', sb: level.sb, bb: level.bb })
    // Вдвоём кнопка — малый блайнд и ходит первой до флопа: рейз — ровно до 2 BB уровня
    expect(panel(s.hand!, 'h')?.raise).toMatchObject({ min: 2 * level.bb, max: 2 * level.bb })
  })
})
