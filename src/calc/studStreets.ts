// Стад (#402, Р-149): какая карта на какой улице пришла — в «Ходе раздачи», истории, прошлой раздаче и выгрузке.
// Отдельно это не хранится: карты игрока лежат по порядку сдачи, а сколько их к каждой улице, говорит описание игры
// (studOf). Спасовавшему дальше не сдавали — карт у него ровно по улицу паса. Не стад — null, и всё остаётся прежним
import type { Card } from '../poker/cards'
import { publicCards, studOf, type GameRound, type HandCards } from '../poker/game'
import { hiddenOf, type HandRecord } from '../poker/table'

// Что пришло игроку на улице, по порядку сдачи; закрытая чужая — null; mine — это я
export type StreetDealt = { id: string; name: string; cards: (Card | null)[]; mine?: true }

type Seat = { id: string; name: string }
type Game = { rounds?: GameRound[] } | null | undefined

// По улицам описания, на каждой — по местам, кому на ней сдали; не дошла раздача до улицы — на ней пусто
function byStreets(game: Game, seats: Seat[], me: string | null, cardsOf: (id: string) => (Card | null)[]): StreetDealt[][] | null {
  const stud = studOf(game)
  if (!stud) return null
  return stud.counts.map((to, k) => {
    const from = k === 0 ? 0 : stud.counts[k - 1]
    return seats.flatMap(({ id, name }) => {
      const cards = cardsOf(id).slice(from, to)
      return cards.length > 0 ? [{ id, name, cards, ...(id === me ? { mine: true as const } : {}) }] : []
    })
  })
}

// Идущая раздача: мои карты — все, у остальных — только открытые, и в полном столе (стол с ботами)
export function handDealt(cards: HandCards | undefined, seats: Seat[], me: string | null): StreetDealt[][] | null {
  return byStreets(cards?.game, seats, me, (id) => (id === me ? cards?.hole[id] : cards && publicCards(cards, id)) ?? [])
}

// Запись раздачи: видные всем (открытые, вскрытие, «Показать»); мои — все, и закрытые
export function recordDealt(record: HandRecord | undefined, me: string | null): StreetDealt[][] | null {
  const mine = me === null ? undefined : hiddenOf(record)[me]
  return byStreets(record?.game, record?.seats ?? [], me, (id) => (id === me ? mine : undefined) ?? record?.shown[id] ?? [])
}

// Показал ли игрок свои карты — на вскрытии или «Показать»: в shown записи стада лежат и карты, что пришли открытыми,
// это не показ. Не стад — есть ли в shown хоть одна карта
export function showedOwn(record: HandRecord | undefined, id: string): boolean {
  const up = studOf(record?.game)?.up ?? []
  return (record?.shown?.[id] ?? []).some((c, i) => c !== null && !up.includes(i))
}

// Улица выгрузки по числу карт к ней — как у покер-румов: «3rd Street»; седьмая — «River»
const ORDINALS: Record<number, string> = { 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th' }

export function studStreetText(count: number): string {
  return ORDINALS[count] ? `${ORDINALS[count]} Street` : 'River'
}

// «*** 3rd STREET ***», «*** RIVER ***»
export function studStreetHead(count: number): string {
  return ORDINALS[count] ? `${ORDINALS[count]} STREET` : 'RIVER'
}
