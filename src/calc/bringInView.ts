// Стад с bring-in (#403, Р-152) на экране: слова вместо блайндов, полоса плательщика, метка у места и дополнение в
// журнале. Правила раздачи — src/poker/bringIn.ts и hand.ts (#397, Р-151)
import { bringInAnte, bringInSize, isBringIn } from '../poker/bringIn'
import type { Hand, HandLogEntry } from '../poker/hand'
import { formatNumber } from './format'

// Деньги такой раздачи из блайндов и анте стола или уровня: анте с каждого, bring-in и полная ставка первых кругов
export type BringInStakes = { ante: number; bringIn: number; bet: number }

export function bringInStakes(blinds: { sb: number; bb: number; ante?: number }): BringInStakes {
  return { ante: bringInAnte(blinds.ante ?? 0, blinds.bb), bringIn: bringInSize(blinds.sb, blinds.bb), bet: blinds.bb }
}

// Над столом вместо «Блайнды 5/10»: «Анте 2 · bring-in 5 · ставки 10/20»
export function bringInLine(s: BringInStakes): string {
  return `Анте ${formatNumber(s.ante)} · bring-in ${formatNumber(s.bringIn)} · ставки ${formatNumber(s.bet)}/${formatNumber(2 * s.bet)}`
}

// Шапка раздачи в истории: «анте 2, bring-in 5»
export function bringInHead(s: BringInStakes): string {
  return `анте ${formatNumber(s.ante)}, bring-in ${formatNumber(s.bringIn)}`
}

// Дополнение — первая полная ставка первого круга: после bring-in или сразу, вместо него. В журнале это 'raise', а по
// смыслу — ставка, не рейз. Bring-in сам равен полной ставке (большой блайнд 1) или до полной никто не поставил — null.
// Только для раздачи с bring-in; бомб-пот первого круга торгов не имеет — тоже null
export function completionOf(log: HandLogEntry[], bb: number): HandLogEntry | null {
  const full = log.find((e) => e.street === 'preflop' && (e.type === 'bringin' || e.type === 'raise' || e.type === 'allin') && e.bet >= bb)
  return full && full.type !== 'bringin' ? full : null
}

// Метка «bring-in» у места: кто обязан начать — пока решает и до конца первого круга; другая игра и бомб-пот — null
export function bringInPlayer(hand: Hand): string | null {
  if (!isBringIn(hand.cards?.game) || hand.bomb || hand.stage !== 'preflop') return null
  const first = hand.log.find((e) => e.type !== 'ante')
  return first ? first.playerId : (hand.seats[hand.toAct]?.id ?? null)
}
