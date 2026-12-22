// Стад с bring-in (#397, Р-151): блайндов нет — все ставят анте, первую ставку обязана сделать младшая открытая карта, на
// следующих кругах первой говорит лучшая открытая рука. Здесь — размеры из блайндов стола и сравнение открытых карт; ходы
// и круги — в hand.ts. Оценка рук движка (cards.ts) ждёт пять карт, а открытых — от одной до четырёх: сравнение своё
import type { Card, Variant } from './cards'
import type { GameDef, HandCards } from './game'

// Игра с bring-in — по описанию у раздачи и её записи: его же смотрят все, кто считает такую раздачу. Живые карты и
// старые записи — нет
export function isBringIn(game: Pick<GameDef, 'bringIn'> | null | undefined): boolean {
  return game?.bringIn === true
}

// Анте с каждого: анте стола или уровня; не задано — пятая часть большого блайнда, вниз до целого, не меньше 1
export function bringInAnte(ante: number, bb: number): number {
  return ante > 0 ? ante : Math.max(1, Math.floor(bb / 5))
}

// Bring-in: малый блайнд; блайнды равны — половина большого, вниз до целого, не меньше 1. Большой блайнд 1 — совпадает
// с полной ставкой
export function bringInSize(sb: number, bb: number): number {
  return sb < bb ? sb : Math.max(1, Math.floor(bb / 2))
}

const RANKS = '23456789TJQKA'
const SUITS_UP = 'cdhs' // масти от младшей: ♣, ♦, ♥, ♠

// Ранг открытой карты: 2…14, туз — 14; в A-5 туз — младший (1)
function rankOf(card: Card, variant: Variant): number {
  const rank = RANKS.indexOf(card[0]) + 2
  return variant.lowball === 'A-5' && rank === 14 ? 1 : rank
}

// Открытые карты игрока — по порядку сдачи
function openCards(cards: HandCards, id: string): Card[] {
  return (cards.open[id] ?? []).map((i) => cards.hole[id][i]).filter((c): c is Card => c !== null && c !== undefined)
}

// Кто из ids ставит bring-in — по первой открытой карте: младшая, ранги равны — младшая масть; в лоуболле (A-5 и 2-7) —
// наоборот, старшая, и масть старшая. Хай/лоу — как у старшей руки. ids — кто может ставить, хотя бы один
export function bringInPayer(cards: HandCards, ids: string[]): string {
  const { variant } = cards.game
  const sign = variant.lowball ? -1 : 1
  const place = (id: string) => {
    const [card] = openCards(cards, id)
    return sign * (rankOf(card, variant) * SUITS_UP.length + SUITS_UP.indexOf(card[1]))
  }
  return ids.reduce((best, id) => (place(id) < place(best) ? id : best))
}

// Кто из ids говорит первым — лучшая открытая рука: каре, тройка, две пары, пара, старшие карты (стриты и флеши не
// считаются); в лоуболле — младшая, пара хуже непарных. Равны — кто в ids раньше: их подают по кругу от первого после
// кнопки
export function bestOpen(cards: HandCards, ids: string[]): string {
  const { variant } = cards.game
  const sign = variant.lowball ? -1 : 1
  return ids.reduce((best, id) => (sign * compare(openValue(openCards(cards, id), variant), openValue(openCards(cards, best), variant)) > 0 ? id : best))
}

// Открытые карты числами для сравнения: сколько карт в каждой группе одного ранга (от большей), затем ранги групп
function openValue(open: Card[], variant: Variant): number[] {
  const counts = new Map<number, number>()
  for (const c of open) counts.set(rankOf(c, variant), (counts.get(rankOf(c, variant)) ?? 0) + 1)
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])
  // Групп меньше четырёх — нулями: у рук одной длины ранги тогда на одних местах
  const sizes = Array.from({ length: 4 }, (_, i) => groups[i]?.[1] ?? 0)
  return [...sizes, ...groups.map((g) => g[0])]
}

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}
