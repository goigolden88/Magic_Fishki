import { describe, expect, it } from 'vitest'
import { buildDeck, HOLDEM, type Card } from '../poker/cards'
import {
  betOf,
  columnBet,
  deal,
  draw,
  handCards,
  handLine,
  newVideoPoker,
  nextStep,
  parseVideoPoker,
  PAY_TABLE,
  payOf,
  payout,
  setBet,
  stepLabel,
  takeLoan,
  toggleHeld,
  VIDEO_BETS,
  videoLine,
  wonPay,
  type PayId,
  type VideoPoker,
} from './videoPoker'

const cards = (text: string): Card[] => text.split(' ')

// Колода с нужным верхом: дальше — остальные карты по порядку
function deck(top: string): Card[] {
  const first = cards(top)
  return [...first, ...buildDeck(HOLDEM).filter((c) => !first.includes(c))]
}

const game = (fields: Partial<VideoPoker> = {}): VideoPoker => ({ ...newVideoPoker(), ...fields })

const LOSING = 'Ks 9h 7d 4c 2s 3h 5h 6c 8d Td' // раздача без выплаты, если ничего не менять
const keepAll = (g: VideoPoker) => [0, 1, 2, 3, 4].reduce(toggleHeld, g)

describe('видеопокер: комбинации и выплаты', () => {
  it.each<[string, PayId | null]>([
    ['As Ks Qs Js Ts', 'royal'],
    ['Ks Qs Js Ts 9s', 'straightFlush'],
    ['5h 4h 3h 2h Ah', 'straightFlush'],
    ['7s 7h 7d 7c 2s', 'quads'],
    ['7s 7h 7d 2c 2s', 'fullHouse'],
    ['As Js 8s 4s 2s', 'flush'],
    ['Ah Kd Qs Js Ts', 'straight'],
    ['5h 4d 3h 2h Ah', 'straight'],
    ['7s 7h 7d Kc 2s', 'trips'],
    ['7s 7h 2d Kc 2s', 'twoPair'],
    ['Js Jh 2d Kc 4s', 'jacks'],
    ['As Ah 2d Kc 4s', 'jacks'],
    ['Ts Th 2d Kc 4s', null],
    ['As Kh 2d 9c 4s', null],
  ])('%s — %s', (hand, pay) => {
    expect(payOf(cards(hand))).toBe(pay)
  })

  it('таблица 9/6 при ставке 1 и 5; роял при 5 — по 800 за фишку', () => {
    const column = (bet: number) => PAY_TABLE.map((l) => payout(l.id, bet))
    expect(column(1)).toEqual([250, 50, 25, 9, 6, 4, 3, 2, 1])
    expect(column(4)).toEqual([1000, 200, 100, 36, 24, 16, 12, 8, 4])
    expect(column(5)).toEqual([4000, 250, 125, 45, 30, 20, 15, 10, 5])
  })
})

// Свой быстрый подсчёт: карта — номер в колоде, ранг — n / 4, масть — n % 4; номера строк — как в PAY_TABLE, −1 — нет выплаты
const ROYAL = 0b1111100000000
const WHEEL = 0b1000000001111
const HIGH_PAIRS = 0b1111000000000 // валеты, дамы, короли, тузы
function fastPay(a: number, b: number, c: number, d: number, e: number): number {
  const [ra, rb, rc, rd, re] = [1 << (a >> 2), 1 << (b >> 2), 1 << (c >> 2), 1 << (d >> 2), 1 << (e >> 2)]
  const mask = ra | rb | rc | rd | re
  const low = mask & -mask
  let distinct = 0
  for (let m = mask; m; m &= m - 1) distinct++
  if (distinct === 5) {
    const flush = (a & 3) === (b & 3) && (a & 3) === (c & 3) && (a & 3) === (d & 3) && (a & 3) === (e & 3)
    const straight = mask === low * 31 || mask === WHEEL
    if (flush) return mask === ROYAL ? 0 : straight ? 1 : 4
    return straight ? 5 : -1
  }
  // Ранги, встреченные нечётное число раз: у пары — три, у двух пар и каре — один (и у фулл-хауса — тройка)
  const odd = ra ^ rb ^ rc ^ rd ^ re
  if (distinct === 4) return (mask & ~odd & HIGH_PAIRS) !== 0 ? 8 : -1
  if (distinct === 3) return odd === mask ? 6 : 7
  let first = 0
  for (const r of [ra, rb, rc, rd, re]) if (r === low) first++
  return first === 1 || first === 4 ? 2 : 3
}

describe('видеопокер: полный перебор', () => {
  it('2 598 960 рук: у каждой комбинации — верное число; быстрый подсчёт сверен с bestHand', { timeout: 10_000 }, () => {
    const all = buildDeck(HOLDEM)
    const counts = new Array<number>(PAY_TABLE.length + 1).fill(0) // последним — без выплаты
    const differ: string[] = []
    let hands = 0
    for (let a = 0; a < 48; a++)
      for (let b = a + 1; b < 49; b++)
        for (let c = b + 1; c < 50; c++)
          for (let d = c + 1; d < 51; d++)
            for (let e = d + 1; e < 52; e++) {
              const pay = fastPay(a, b, c, d, e)
              counts[pay < 0 ? PAY_TABLE.length : pay]++
              // Сверка: каждая 499-я рука и все редкие — роял, стрит-флеш, каре
              if (hands++ % 499 !== 0 && (pay < 0 || pay > 2)) continue
              const hand = [all[a], all[b], all[c], all[d], all[e]]
              if (payOf(hand) !== (PAY_TABLE[pay]?.id ?? null)) differ.push(hand.join(' '))
            }
    expect(differ).toEqual([])
    expect(hands).toBe(2_598_960)
    expect(Object.fromEntries(PAY_TABLE.map((l, i) => [l.id, counts[i]]))).toEqual({
      royal: 4,
      straightFlush: 36,
      quads: 624,
      fullHouse: 3_744,
      flush: 5_108,
      straight: 10_200,
      trips: 54_912,
      twoPair: 123_552,
      jacks: 337_920,
    })
  })
})

describe('видеопокер: раздача', () => {
  it('ставка списана при раздаче, замена — следующие карты колоды по порядку', () => {
    let g = deal(game(), deck('Js Jh 9d 4c 2s Jd 5h 6c 8d Td'))
    expect(g.chips).toBe(195)
    expect(g.hand && handCards(g.hand)).toEqual(cards('Js Jh 9d 4c 2s'))
    expect(handLine(g)).toBe('Уже есть: Валеты и старше')
    g = toggleHeld(toggleHeld(toggleHeld(toggleHeld(g, 0), 1), 2), 2)
    expect(g.hand?.held).toEqual([true, true, false, false, false])
    expect(stepLabel(g)).toBe('Сменить 3 карты')
    g = draw(g)
    expect(g.hand && handCards(g.hand)).toEqual(cards('Js Jh Jd 5h 6c'))
    expect(wonPay(g)).toBe('trips')
    expect(handLine(g)).toBe('Тройка — выигрыш 15')
    expect(g).toMatchObject({ chips: 210, played: 1, best: 'trips' })
  })

  it('пара валетов возвращает ставку, без комбинации — нет выплаты', () => {
    const back = draw(keepAll(deal(game(), deck('Js Jh 9d 4c 2s'))))
    expect(back.chips).toBe(200)
    const lost = draw(keepAll(deal(game(), deck(LOSING))))
    expect(lost).toMatchObject({ chips: 195, played: 1, best: null })
    expect(handLine(lost)).toBe('Нет выплаты')
    expect(wonPay(lost)).toBeNull()
  })

  it('ушедшая карта не возвращается: десять карт раздачи разные', () => {
    for (let i = 0; i < 200; i++) {
      const g = draw(deal(game()))
      const dealt = g.hand?.deck ?? []
      expect(new Set(dealt).size).toBe(10)
      expect(g.hand && handCards(g.hand)).toEqual(dealt.slice(5))
    }
  })

  it('посреди раздачи — ни новой раздачи, ни другой ставки; после обмена — ни второго обмена, ни отметок', () => {
    const g = deal(game(), deck(LOSING))
    expect(deal(g)).toBe(g)
    expect(setBet(g, 1)).toBe(g)
    expect(takeLoan(g)).toBe(g)
    const done = draw(g)
    expect(draw(done)).toBe(done)
    expect(toggleHeld(done, 0)).toBe(done)
    expect(toggleHeld(g, 5)).toBe(g)
  })

  it('слова главной кнопки', () => {
    expect(stepLabel(game())).toBe('Раздать')
    let g = deal(game(), deck(LOSING))
    expect(handLine(g)).toBe('Отметьте, какие карты оставить')
    expect(stepLabel(g)).toBe('Сменить 5 карт')
    g = keepAll(g)
    expect(stepLabel(g)).toBe('Ничего не менять')
    expect(stepLabel(toggleHeld(g, 4))).toBe('Сменить 1 карту')
    expect(stepLabel(draw(g))).toBe('Раздать')
    expect(stepLabel(game({ chips: 0 }))).toBe('Взять ещё 200')
  })

  it('лучшая комбинация не ухудшается', () => {
    const flush = draw(keepAll(deal(game(), deck('As Js 8s 4s 2s'))))
    expect(flush.best).toBe('flush')
    expect(draw(keepAll(deal(flush, deck('Js Jh 9d 4c 2s')))).best).toBe('flush')
    expect(draw(keepAll(deal(flush, deck('7s 7h 7d 7c 2s')))).best).toBe('quads')
  })
})

describe('видеопокер: счёт', () => {
  it('сначала 200 фишек и ставка 5', () => {
    expect(newVideoPoker()).toEqual({ v: 1, chips: 200, bet: 5, loans: 0, played: 0, best: null, hand: null })
    expect(videoLine(game({ chips: 185, played: 40 }))).toBe('Счёт 185 · раздач 40')
  })

  it('ставка больше остатка — остаток; выросла сумма — снова выбранная', () => {
    const g = game({ chips: 3 })
    expect(betOf(g)).toBe(3)
    expect(setBet(g, 4)).toBe(g)
    expect(betOf(setBet(g, 2))).toBe(2)
    const dealt = deal(g, deck('Js Jh 2d 2c 9s'))
    expect(dealt).toMatchObject({ chips: 0, hand: { bet: 3 } })
    expect(betOf(dealt)).toBe(3)
    expect(nextStep(dealt)).toBe('draw') // счёт пуст, но раздача идёт — сначала доиграть
    const won = draw(keepAll(dealt))
    expect(won.chips).toBe(6)
    expect(betOf(won)).toBe(5)
  })

  it('столбец таблицы (#460): после выигрыша — сыгранная ставка, число в нём — выплата; иначе — ставка с кнопок', () => {
    const dealt = deal(game({ chips: 3 }), deck('Js Jh 2d 2c 9s'))
    expect(columnBet(dealt)).toBe(3) // раздача идёт — её ставка
    const won = draw(keepAll(dealt))
    expect(won.chips).toBe(6)
    expect(betOf(won)).toBe(5)
    expect(columnBet(won)).toBe(3)
    expect(payout('twoPair', columnBet(won))).toBe(6)
    expect(handLine(won)).toBe('Две пары — выигрыш 6')
    const back = parseVideoPoker(JSON.stringify(won))
    expect(back && columnBet(back)).toBe(3)

    // Без выплаты — ставка следующей раздачи: сыграли по 5, осталось 2
    const lost = draw(keepAll(deal(game({ chips: 7 }), deck(LOSING))))
    expect(lost.hand?.bet).toBe(5)
    expect(columnBet(lost)).toBe(2)
    expect(columnBet(game())).toBe(5)
  })

  it('в минус не уходит: играем до нуля, потом берём ещё', () => {
    let g = game({ chips: 12 })
    for (const left of [7, 2, 0]) {
      g = draw(keepAll(deal(g, deck(LOSING))))
      expect(g.chips).toBe(left)
    }
    expect(deal(g)).toBe(g)
    g = takeLoan(g)
    expect(g).toMatchObject({ chips: 200, loans: 1, played: 3 })
    expect(takeLoan(g)).toBe(g)
    expect(betOf(g)).toBe(5)
  })

  it('тысяча случайных раздач: счёт целый и не меньше нуля', () => {
    let g = game()
    for (let i = 0; i < 1000; i++) {
      if (nextStep(g) === 'loan') g = takeLoan(g)
      g = deal(setBet(g, VIDEO_BETS[i % VIDEO_BETS.length]))
      expect(g.chips).toBeGreaterThanOrEqual(0)
      g = draw(toggleHeld(g, i % 5))
      expect(Number.isInteger(g.chips) && g.chips >= 0).toBe(true)
    }
    expect(g.played).toBe(1000)
  })
})

describe('видеопокер: память', () => {
  it('раздача с отметками — туда и обратно; обмен после перезагрузки даёт те же карты', () => {
    const g = toggleHeld(deal(game()), 2)
    const back = parseVideoPoker(JSON.stringify(g))
    expect(back).toEqual(g)
    expect(back && draw(back)).toEqual(draw(g))
    expect(parseVideoPoker(JSON.stringify(draw(g)))).toEqual(draw(g))
    expect(parseVideoPoker(JSON.stringify(newVideoPoker()))).toEqual(newVideoPoker())
  })

  it('битая или чужая запись — null', () => {
    const g = deal(game(), deck(LOSING))
    const hand = g.hand
    const bad: unknown[] = [
      null,
      [],
      7,
      { ...g, v: 2 },
      { ...g, chips: -1 },
      { ...g, chips: 1.5 },
      { ...g, chips: '200' },
      { ...g, bet: 0 },
      { ...g, bet: 6 },
      { ...g, loans: null },
      { ...g, played: -3 },
      { ...g, best: 'pair' },
      { ...g, best: undefined },
      { ...g, hand: undefined },
      { ...g, hand: 'Ks' },
      { ...g, hand: { ...hand, bet: 9 } },
      { ...g, hand: { ...hand, held: [true] } },
      { ...g, hand: { ...hand, held: [1, 0, 0, 0, 0] } },
      { ...g, hand: { ...hand, drawn: 'no' } },
      { ...g, hand: { ...hand, deck: cards('Ks 9h 7d 4c 2s') } },
      { ...g, hand: { ...hand, deck: cards('Ks Ks 7d 4c 2s 3h 5h 6c 8d Td') } },
      { ...g, hand: { ...hand, deck: cards('1s 9h 7d 4c 2s 3h 5h 6c 8d Td') } },
    ]
    for (const x of bad) expect(parseVideoPoker(JSON.stringify(x)), JSON.stringify(x)).toBeNull()
    expect(parseVideoPoker('')).toBeNull()
    expect(parseVideoPoker('{')).toBeNull()
  })
})
