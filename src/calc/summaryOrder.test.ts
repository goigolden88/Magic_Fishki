import { describe, expect, it } from 'vitest'
import type { Game } from '../model'
import { gameResult } from './casino'
import { summaryOrder } from './summaryOrder'

// Итог в фишках: А −100, Б +300, В −200, Г 0; places — места по порядку участников
function gameWith(places: (number | undefined)[], over: Partial<Game> = {}): Game {
  const chips = [['А', 100, 0], ['Б', 100, 400], ['В', 200, 0], ['Г', 100, 100]] as const
  return {
    id: 'g',
    name: 'Турнир',
    date: '2026-12-30',
    rate: 1,
    players: chips.map(([name], i) => ({ id: name, name, ...(places[i] === undefined ? {} : { place: places[i] }) })),
    entries: chips.flatMap(([id, paid, prize]) => [
      { id: `${id}1`, playerId: id, kind: 'buyin' as const, chips: paid, at: '' },
      ...(prize > 0 ? [{ id: `${id}2`, playerId: id, kind: 'cashout' as const, chips: prize, at: '' }] : []),
    ]),
    updatedAt: '',
    ...over,
  }
}

const order = (game: Game, withCasino = false) =>
  summaryOrder(gameResult(game).players, game.players, withCasino).map((r) => r.playerId).join('')

describe('Порядок «Итога»', () => {
  it('места у всех — по местам, а не по деньгам', () => {
    expect(order(gameWith([1, 3, 2, 4]))).toBe('АВБГ')
  })

  it('места у части — сначала по местам, остальные в конце по фишкам', () => {
    expect(order(gameWith([undefined, undefined, 1, 2]))).toBe('ВГБА')
  })

  it('мест нет ни у кого — по фишкам, как раньше', () => {
    expect(order(gameWith([]))).toBe('БГАВ')
  })

  it('с казино — по «итого», места порядок не меняют', () => {
    const amounts = [{ playerId: 'А', kopecks: 100000 }, { playerId: 'Б', kopecks: -100000 }]
    expect(order(gameWith([4, 3, 1, 2], { casino: [{ id: 'c', amounts, at: '' }] }), true)).toBe('АГВБ')
  })

  it('удалённый участник забирает место с собой, остальные не пересчитаны', () => {
    const game = gameWith([1, 3, 2, 4])
    const less = { ...game, players: game.players.filter((p) => p.id !== 'А') }
    expect(order(less)).toBe('ВБГ')
    expect(less.players.map((p) => p.place)).toEqual([3, 2, 4])
  })
})
