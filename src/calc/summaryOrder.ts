// Порядок строк «Итога» игры (Р-168). С казино — по «итого»; без него — по местам турнира сверху вниз, а у кого места
// нет — в конце, по фишкам. Мест нет ни у кого — все по фишкам, как было до мест
import type { Player } from '../model'
import type { PlayerResult } from './casino'

export function summaryOrder(results: PlayerResult[], players: Player[], withCasino: boolean): PlayerResult[] {
  if (withCasino) return [...results].sort((x, y) => y.kopecks - x.kopecks)
  const places = new Map(players.map((p) => [p.id, p.place]))
  const placeOf = (r: PlayerResult) => places.get(r.playerId) ?? Number.MAX_SAFE_INTEGER
  return [...results].sort((x, y) => placeOf(x) - placeOf(y) || y.poker.chips - x.poker.chips)
}
