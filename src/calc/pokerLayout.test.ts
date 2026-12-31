import { describe, expect, it } from 'vitest'
import {
  BET_STEP_DEFAULT,
  betShareText,
  betSide,
  betSlider,
  betStepChips,
  boardsFit,
  boardsPlace,
  dockOf,
  LOW_DENSE,
  LOW_ROW_H,
  LOW_TOP_W,
  MAX_RIGHT_Y,
  MY_SPOT_WIDE,
  parseBetStep,
  potShareAmount,
  SEAT_H,
  SEAT_H_WIDE,
  SEAT_W,
  SEAT_W_WIDE,
  seatScroll,
  seatSpots,
  seatSpotsLow,
  seatSpotsStud,
  seatSpotsWide,
  SLIDER_TRACK,
  sliderAmount,
  sliderIndex,
  SNAP_WIDTH,
  spotsBySeat,
  stepAmount,
  STUD_ROW_H,
  turnSeat,
  turnTitle,
  waitLine,
  type BetSlider,
  type BetSpot,
  type Spot,
} from './pokerLayout'

describe('рассадка вокруг стола', () => {
  it('точки по номерам мест: моё — внизу, дальше по номерам по часовой', () => {
    const spots = seatSpots(5)
    // Я на месте 2: место 2 — точка 0, место 3 — точка 1 … место 1 — точка 4
    expect(spotsBySeat(5, 2)).toEqual([spots[3], spots[4], spots[0], spots[1], spots[2]])
    expect(spotsBySeat(5, 0)).toEqual(spots)
    // Меня нет за столом (стол на одном телефоне) — внизу место 0
    expect(spotsBySeat(5, null)).toEqual(spots)
  })

  it('на все места стола — и свободные: точки разные, соседи не наезжают, моё — внизу', () => {
    for (let n = 2; n <= 10; n++) {
      for (let me = 0; me < n; me++) {
        const spots = spotsBySeat(n, me)
        expect(spots).toHaveLength(n)
        expect(spots[me]).toEqual({ x: 50, y: 100 })
        expect(new Set(spots.map((p) => `${p.x}:${p.y}`)).size).toBe(n)
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const dx = Math.abs(spots[i].x - spots[j].x)
            const dy = Math.abs(spots[i].y - spots[j].y)
            expect(dx >= SEAT_W || dy >= SEAT_H, `${n} мест, я на ${me}: ${i} и ${j}`).toBe(true)
          }
        }
        // Следующий за мной по номеру — слева от меня, предыдущий — справа
        if (n > 2) {
          expect(spots[(me + 1) % n].x).toBeLessThan(50)
          expect(spots[(me + n - 1) % n].x).toBeGreaterThan(50)
        }
      }
    }
  })

  it('«как сидим» (#315): без поворота место k у всех телефонов в одной точке, место 0 — внизу', () => {
    for (const wide of [false, true]) {
      for (let n = 2; n <= 10; n++) {
        const plain = wide ? seatSpotsWide(n) : seatSpots(n)
        for (let me = 0; me < n; me++) {
          const spots = spotsBySeat(n, turnSeat(me, true), wide)
          // Телефон на любом месте видит ту же картину, что стол без «я»
          expect(spots, `${n} мест, я на ${me}${wide ? ', широкое' : ''}`).toEqual(plain)
          expect(spots).toEqual(spotsBySeat(n, null, wide))
        }
        expect(plain[0]).toEqual(wide ? MY_SPOT_WIDE : { x: 50, y: 100 })
      }
    }
    // «Я внизу» — как прежде: поворот на моё место
    expect(turnSeat(3, false)).toBe(3)
    expect(turnSeat(null, false)).toBeNull()
    expect(spotsBySeat(6, turnSeat(2, false))).toEqual(spotsBySeat(6, 2))
  })

  it('первое место — внизу по центру, следующие — по часовой: влево, вверх, вправо', () => {
    expect(seatSpots(4)).toEqual([
      { x: 50, y: 100 },
      { x: 0, y: 45 },
      { x: 50, y: 0 },
      { x: 100, y: 45 },
    ])
    // Один — только я; двое — друг напротив друга
    expect(seatSpots(1)).toEqual([{ x: 50, y: 100 }])
    expect(seatSpots(2)).toEqual([
      { x: 50, y: 100 },
      { x: 50, y: 0 },
    ])
  })

  it('от 2 до 10 мест: внутри рамки, по часовой, справа — зеркало левого, соседи не наезжают', () => {
    for (let n = 1; n <= 10; n++) {
      const spots = seatSpots(n)
      expect(spots).toHaveLength(n)
      for (const p of spots) {
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.x).toBeLessThanOrEqual(100)
        expect(p.y).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(100)
      }
      // Зеркало: место i и место n − i — по разные стороны на той же высоте
      for (let i = 1; i < n; i++) expect(spots[n - i]).toEqual({ x: 100 - spots[i].x, y: spots[i].y })
      if (n > 2) {
        expect(spots[1].x).toBeLessThan(50) // следующий за мной — слева
        expect(spots[n - 1].x).toBeGreaterThan(50) // предыдущий — справа
      }
      // Любые два места: по ширине не ближе места, или по высоте не ближе места
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = Math.abs(spots[i].x - spots[j].x)
          const dy = Math.abs(spots[i].y - spots[j].y)
          expect(dx >= SEAT_W || dy >= SEAT_H, `${n} мест: ${i} и ${j}`).toBe(true)
        }
      }
    }
  })

  it('моё место шире прочих (в 1,3 раза) — соседи внизу дальше от него по ширине', () => {
    for (let n = 2; n <= 10; n++) {
      const [me, ...rest] = seatSpots(n)
      for (const p of rest) expect(Math.abs(p.x - me.x) >= 1.25 * SEAT_W || me.y - p.y >= SEAT_H).toBe(true)
    }
  })

  it('стад на телефоне (#395): соседи — только у боков, по часовой, ряды не ближе STUD_ROW_H; широкое окно — как у всех', () => {
    for (let n = 1; n <= 7; n++) {
      const [me, ...rest] = seatSpotsStud(n)
      expect(me).toEqual({ x: 50, y: 100 })
      expect(rest).toHaveLength(n - 1)
      const left = rest.filter((p) => p.x === 0).map((p) => p.y)
      const right = rest.filter((p) => p.x === 100).map((p) => p.y)
      // Сначала вверх по левому краю, потом вниз по правому
      expect(rest.map((p) => p.x)).toEqual([...left.map(() => 0), ...right.map(() => 100)])
      for (let i = 1; i < left.length; i++) expect(left[i - 1] - left[i]).toBeGreaterThanOrEqual(STUD_ROW_H)
      for (let i = 1; i < right.length; i++) expect(right[i] - right[i - 1]).toBeGreaterThanOrEqual(STUD_ROW_H)
      for (const y of [...left, ...right]) expect(y).toBeLessThanOrEqual(80)
    }
    expect(spotsBySeat(7, 2, false, true)).toEqual(Array.from({ length: 7 }, (_, k) => seatSpotsStud(7)[(k + 5) % 7]))
    expect(spotsBySeat(7, 2, true, true)).toEqual(spotsBySeat(7, 2, true))
  })

  it('телефон боком (Р-172): по часовой, до семи мест — только у боков, ряды и верхние места не ближе своего', () => {
    for (let n = 1; n <= 10; n++) {
      const [me, ...rest] = seatSpotsLow(n)
      expect(me).toEqual({ x: 50, y: 100 })
      expect(rest).toHaveLength(n - 1)
      const left = rest.filter((p) => p.x === 0)
      const right = rest.filter((p) => p.x === 100)
      const top = rest.filter((p) => p.x > 0 && p.x < 100)
      // Вверх по левому краю, по верху слева направо, вниз по правому
      expect(rest).toEqual([...left, ...top, ...right])
      if (n <= 7) expect(top).toEqual([])
      expect(top.every((p) => p.y === 0)).toBe(true)
      for (const column of [left.map((p) => -p.y), right.map((p) => p.y)]) {
        expect(column.length).toBeLessThanOrEqual(3)
        for (let i = 1; i < column.length; i++) expect(column[i] - column[i - 1]).toBeGreaterThanOrEqual(LOW_ROW_H)
        if (column.length === 3) expect(n).toBeGreaterThanOrEqual(LOW_DENSE)
      }
      const row = [0, ...top.map((p) => p.x), 100]
      for (let i = 1; i < row.length; i++) expect(row[i] - row[i - 1]).toBeGreaterThanOrEqual(LOW_TOP_W)
    }
    // И у стада; широкое окно — по-своему
    expect(spotsBySeat(7, 0, false, true, true)).toEqual(seatSpotsLow(7))
    expect(spotsBySeat(9, 2, false, false, true)).toEqual(Array.from({ length: 9 }, (_, k) => seatSpotsLow(9)[(k + 7) % 9]))
    expect(spotsBySeat(6, 2, true, false, true)).toEqual(spotsBySeat(6, 2, true))
  })

  it('больше десяти — по кругу овала', () => {
    const spots = seatSpots(12)
    expect(spots).toHaveLength(12)
    expect(spots[0]).toEqual({ x: 50, y: 100 })
    expect(spots[6]).toEqual({ x: 50, y: 0 })
    expect(new Set(spots.map((p) => `${p.x}:${p.y}`)).size).toBe(12)
  })

  it('широкое окно: на шестерых — я левее центра внизу, справа — выше панели', () => {
    expect(seatSpotsWide(6)).toEqual([
      { x: 36, y: 100 },
      { x: 0, y: 40 },
      { x: 15, y: 0 },
      { x: 50, y: 0 },
      { x: 85, y: 0 },
      { x: 100, y: 28 },
    ])
    expect(seatSpotsWide(1)).toEqual([MY_SPOT_WIDE])
    // Я на месте 2: место 2 — точка 0, место 3 — точка 1 … место 1 — точка 5
    expect(spotsBySeat(6, 2, true)).toEqual(Array.from({ length: 6 }, (_, k) => seatSpotsWide(6)[(k + 4) % 6]))
    expect(spotsBySeat(6, null, true)).toEqual(seatSpotsWide(6))
  })

  it('широкое окно, 2…10 мест, любое моё место: точки разные, по часовой, соседи не наезжают, справа внизу пусто', () => {
    for (let n = 2; n <= 10; n++) {
      for (let me = 0; me < n; me++) {
        const spots = spotsBySeat(n, me, true)
        expect(spots).toHaveLength(n)
        expect(spots[me]).toEqual(MY_SPOT_WIDE)
        expect(new Set(spots.map((p) => `${p.x}:${p.y}`)).size, `${n} мест, я на ${me}`).toBe(n)
        // По часовой от меня: угол от центра стола (экранный, y вниз) растёт по номерам мест
        const angles = Array.from({ length: n }, (_, k) => spotAngle(spots[(me + k) % n]))
        const from = angles[0]
        const turned = angles.map((a) => (a - from + 720) % 360)
        for (let k = 1; k < n; k++) expect(turned[k], `${n} мест, я на ${me}: ${k}-й после меня`).toBeGreaterThan(turned[k - 1])
        // Места — прямоугольники, как на экране: не пересекаются
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const a = wideRect(spots[i], i === me)
            const b = wideRect(spots[j], j === me)
            expect(overlap(a, b), `${n} мест, я на ${me}: ${i} и ${j}`).toBe(false)
          }
        }
        // Справа внизу — панель хода: чужих мест там нет, справа — не ниже MAX_RIGHT_Y
        for (const [k, p] of spots.entries()) {
          if (k === me) continue
          expect(p.x > 45 && p.y > 45, `${n} мест, я на ${me}: место ${k} под панелью`).toBe(false)
          if (p.x > 45) expect(p.y).toBeLessThanOrEqual(MAX_RIGHT_Y)
          expect(p.x).toBeGreaterThanOrEqual(0)
          expect(p.x).toBeLessThanOrEqual(100)
          expect(p.y).toBeGreaterThanOrEqual(0)
          expect(p.y).toBeLessThanOrEqual(100)
        }
      }
    }
  })

  it('ставка — у края места со стороны стола; у моего места — сбоку: над ним центр стола', () => {
    expect(betSide({ x: 50, y: 100 })).toBe('right')
    expect(betSide({ x: 70, y: 80 })).toBe('left')
    expect(betSide({ x: 0, y: 45 })).toBe('right')
    expect(betSide({ x: 3, y: 0 })).toBe('right')
    expect(betSide({ x: 100, y: 20 })).toBe('left')
    expect(betSide({ x: 33, y: 0 })).toBe('below')
    expect(betSide({ x: 67, y: 0 })).toBe('below')
  })
})

// Угол точки от центра слоя мест, 0…360°, по часовой на экране (y вниз)
function spotAngle(p: Spot): number {
  return ((Math.atan2(p.y - 50, p.x - 50) * 180) / Math.PI + 360) % 360
}

type Rect = { left: number; right: number; top: number; bottom: number }

// Место на широком окне в процентах слоя мест — как в styles.css: моё и нижние (y ≥ 90) растут вверх от точки,
// остальные — по центру точки; моё — в 1,3 раза шире
function wideRect(p: Spot, mine: boolean): Rect {
  const w = (mine ? 1.3 : 1) * SEAT_W_WIDE
  const up = mine || p.y >= 90
  const top = up ? p.y - SEAT_H_WIDE : p.y - SEAT_H_WIDE / 2
  return { left: p.x - w / 2, right: p.x + w / 2, top, bottom: top + SEAT_H_WIDE }
}

function overlap(a: Rect, b: Rect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

describe('несколько бордов в центре стола (#467)', () => {
  const at = (o: Partial<Parameters<typeof boardsPlace>[0]> = {}) => boardsPlace({ height: 600, center: 150, base: 0.4, above: 85, below: 190, ...o })

  it('места хватает — центр на своей доле, как без замера', () => {
    expect(at()).toEqual({ top: null, min: 425, tight: false })
  })

  it('своё место мешает — центр выше, ровно до него; верхнее — ниже', () => {
    expect(at({ height: 440 })).toEqual({ top: 175, min: 425, tight: false })
    expect(at({ height: 440, base: 0.2 })).toEqual({ top: 160, min: 425, tight: false })
  })

  it('высоты не хватает — стол не ниже суммы, центр под верхним местом; стол вырос до неё — то же', () => {
    expect(at({ height: 300 })).toEqual({ top: 160, min: 425, tight: true })
    expect(at({ height: 425 })).toEqual({ top: 160, min: 425, tight: true })
  })

  it('от 390 px стол трогают, только когда центр на своей доле задевает место (#474)', () => {
    const fits = (height: number, o = {}) => boardsFit({ height, center: 150, base: 0.4, above: 70, below: 180, ...o })
    expect(fits(590)).toBe(true)
    expect(fits(425)).toBe(true) // впритык снизу: 170 + 75 = 425 − 180
    expect(fits(424)).toBe(false)
    expect(fits(354)).toBe(false)
    expect(fits(590, { above: 162 })).toBe(false) // мешает верхнее место
  })
})

describe('докрутка до моего места', () => {
  // Телефон, стол холдема с программой, раздача 5 идёт, ход не мой
  const at = (o: Partial<Parameters<typeof seatScroll>[0]> = {}) =>
    seatScroll({ wide: false, stud: false, program: true, boards: false, myTurn: false, stage: 'flop', handNumber: 5, scrolled: null, ...o })
  const ended = { stage: null }

  it('мой ход — у стола с программой и у стада; чужой — нет', () => {
    expect(at({ myTurn: true })).toBe('turn')
    expect(at({ myTurn: true, program: false, stud: true })).toBe('turn')
    expect(at({ myTurn: true, program: false, boards: true })).toBe('turn')
    expect(at({ myTurn: true, program: false })).toBeNull()
    expect(at()).toBeNull()
    // Докрутка после прошлой раздачи ходу не мешает
    expect(at({ myTurn: true, scrolled: 4 })).toBe('turn')
  })

  it('раздача кончилась — раз на раздачу; следующая — снова', () => {
    expect(at(ended)).toBe('end')
    expect(at({ ...ended, scrolled: 5 })).toBeNull()
    expect(at({ stage: 'preflop', handNumber: 6, scrolled: 5 })).toBeNull()
    expect(at({ ...ended, handNumber: 6, scrolled: 5 })).toBe('end')
  })

  it('до первой раздачи — не трогает', () => {
    expect(at({ ...ended, handNumber: 0 })).toBeNull()
  })

  it('широкое окно — никогда', () => {
    expect(at({ wide: true, myTurn: true })).toBeNull()
    expect(at({ wide: true, stud: true, myTurn: true })).toBeNull()
    expect(at({ wide: true, ...ended })).toBeNull()
  })

  it('стол без программы: холдем — никогда, стад — только в мой ход', () => {
    expect(at({ program: false, myTurn: true })).toBeNull()
    expect(at({ program: false, ...ended })).toBeNull()
    expect(at({ program: false, stud: true, ...ended })).toBeNull()
  })
})

describe('панель внизу экрана стола', () => {
  const view = (o: Partial<Parameters<typeof dockOf>[0]> = {}) => ({
    actions: null,
    stage: null,
    isHost: false,
    tournament: null,
    ...o,
  })

  it('свой ход — кнопки хода; раздача идёт без моего хода — полоса; между раздачами — кнопки ведущего', () => {
    expect(dockOf(view({ actions: { myTurn: true }, stage: 'flop' }))).toBe('turn')
    expect(dockOf(view({ actions: { myTurn: false }, stage: 'flop' }))).toBe('wait')
    // Сбросил или олл-ин — кнопок хода нет, раздача ещё идёт
    expect(dockOf(view({ stage: 'turn' }))).toBe('wait')
    expect(dockOf(view({ stage: 'showdown', isHost: true }))).toBe('wait')
    expect(dockOf(view({ isHost: true }))).toBe('host')
    expect(dockOf(view({ isHost: true, tournament: { ended: false } }))).toBe('host')
    // Между раздачами у игрока и в оконченном турнире — панели нет
    expect(dockOf(view())).toBe('none')
    expect(dockOf(view({ isHost: true, tournament: { ended: true } }))).toBe('none')
  })

  it('полоса: чей ход и секунды; торги закрыты при живых картах — кто отдаёт банк', () => {
    const v = { toActName: 'Аня', turnLeft: 12, stage: 'flop', stageLabel: 'Флоп', isHost: false, phoneCards: true }
    expect(waitLine(v)).toBe('Ждём хода · Аня · 12 с')
    expect(waitLine({ ...v, turnLeft: null })).toBe('Ждём хода · Аня')
    const showdown = { ...v, toActName: null, turnLeft: null, stage: 'showdown', stageLabel: 'Торги закрыты' }
    expect(waitLine(showdown)).toBe('Торги закрыты')
    expect(waitLine({ ...showdown, phoneCards: false })).toBe('Торги закрыты — ведущий отмечает победителя')
    expect(waitLine({ ...showdown, phoneCards: false, isHost: true })).toBe('Торги закрыты — отметьте победителя ниже')
  })

  it('запас времени (#223): в полосе — только когда тратится; над своими кнопками — время и свой запас', () => {
    const v = { toActName: 'Аня', turnLeft: 12, stage: 'flop', stageLabel: 'Флоп', isHost: false, phoneCards: true }
    expect(waitLine({ ...v, turnBank: false })).toBe('Ждём хода · Аня · 12 с')
    expect(waitLine({ ...v, turnBank: true })).toBe('Ждём хода · Аня · запас 12 с')
    expect(turnTitle(20, 30)).toBe('Ваш ход · 20 с · запас 30 с')
    expect(turnTitle(7, 30, true)).toBe('Ваш ход · запас 7 с')
    expect(turnTitle(20)).toBe('Ваш ход · 20 с')
    expect(turnTitle(null)).toBe('Ваш ход')
  })
})

// Ползунок ставки (Р-69): после флопа — доли банка после колла, до флопа — ББ; прилипание; колесо и «−»/«+»
describe('ползунок ставки', () => {
  // После флопа: ставки круга нет, банк 1 000 (10 ББ), стек 100 ББ
  const FLOP: BetSpot = { preflop: false, currentBet: 0, pot: 1000, bb: 100, pre: [] }
  // До флопа: ББ 10, банк после колла 25, быстрые 2,5, 3, 4 ББ
  const PRE: BetSpot = { preflop: true, currentBet: 10, pot: 25, bb: 10, pre: [25, 30, 40] }

  // Сумма на каждом положении дорожки
  const walk = (s: BetSlider) => Array.from({ length: SLIDER_TRACK + 1 }, (_, p) => sliderAmount(s, p))
  const count = (list: number[], f: (a: number) => boolean) => list.filter(f).length

  it('края — ровно минимум и олл-ин; суммы целые, по порядку, не за границы', () => {
    for (const [spot, min, max] of [
      [FLOP, 100, 10000],
      [PRE, 20, 1000],
    ] as const) {
      const s = betSlider({ min, max, spot })!
      const all = walk(s)
      expect(all[0]).toBe(min)
      expect(all[SLIDER_TRACK]).toBe(max)
      expect(sliderAmount(s, -5)).toBe(min)
      expect(sliderAmount(s, SLIDER_TRACK + 50)).toBe(max)
      expect(all.every((a) => Number.isInteger(a) && a >= min && a <= max)).toBe(true)
      expect(all.every((a, i) => i === 0 || a >= all[i - 1])).toBe(true)
    }
  })

  it('после флопа: до банка — каждый целый процент; дальше — целыми ББ, к олл-ину крупнее', () => {
    const s = betSlider({ min: 100, max: 10000, spot: FLOP })!
    const all = walk(s)
    const seen = new Set(all)
    for (let pct = 10; pct <= 100; pct++) expect(seen.has(potShareAmount(FLOP, pct))).toBe(true)
    // До банка — больше половины дорожки
    expect(sliderIndex(s, 1000)).toBeGreaterThan(SLIDER_TRACK / 2)
    // Выше банка — только целые ББ и олл-ин
    expect(all.filter((a) => a > 1000).every((a) => a % 100 === 0 || a === 10000)).toBe(true)
    // Первые 10 ББ над банком занимают дорожки больше, чем последние 10 ББ до олл-ина
    expect(count(all, (a) => a > 1000 && a <= 2000)).toBeGreaterThan(count(all, (a) => a > 9000 && a < 10000) * 3)
  })

  it('после флопа: прилипает к 33, 50, 66, 75 и 100 % банка; между ними — любое значение', () => {
    const s = betSlider({ min: 100, max: 10000, spot: FLOP })!
    expect(s.snaps).toEqual([330, 500, 660, 750, 1000])
    const all = walk(s)
    for (const a of s.snaps) {
      expect(count(all, (x) => x === a)).toBeGreaterThanOrEqual(SNAP_WIDTH)
      // Сумма точки — середина её полоски
      expect(sliderAmount(s, sliderIndex(s, a))).toBe(a)
    }
    // Соседние проценты — не полоска: несколько положений
    for (const a of [650, 670, 740, 760]) expect(count(all, (x) => x === a)).toBeLessThan(SNAP_WIDTH / 2)
    // 68…74 % — все ставятся
    for (let pct = 67; pct <= 74; pct++) expect(all).toContain(potShareAmount(FLOP, pct))
  })

  it('своя сумма и быстрые кнопки ставят ползунок туда, где эта сумма', () => {
    const s = betSlider({ min: 100, max: 10000, spot: FLOP })!
    for (const a of [100, 200, 420, 900, 10000]) expect(sliderAmount(s, sliderIndex(s, a))).toBe(a)
    expect(sliderIndex(s, 50)).toBe(0)
    expect(sliderIndex(s, 20000)).toBe(SLIDER_TRACK)
    // Сумма не на шкале — ближайшее положение, сумма рядом
    expect(Math.abs(sliderAmount(s, sliderIndex(s, 3333)) - 3333)).toBeLessThanOrEqual(100)
  })

  it('до флопа: шкала в ББ по 0,1, прилипает к быстрым суммам; выше — целыми ББ', () => {
    const s = betSlider({ min: 20, max: 1000, spot: PRE })!
    expect(s.snaps).toEqual([25, 30, 40])
    const all = walk(s)
    for (const a of [25, 30, 40]) expect(count(all, (x) => x === a)).toBeGreaterThanOrEqual(SNAP_WIDTH)
    for (let a = 20; a <= 40; a++) expect(all).toContain(a)
    expect(all.filter((a) => a > 40).every((a) => a % 10 === 0 || a === 1000)).toBe(true)
    // После чужого рейза до 30 — к «×2,5» и «×3»
    const raised = betSlider({ min: 50, max: 990, spot: { ...PRE, currentBet: 30, pot: 70, pre: [75, 90] } })!
    expect(raised.snaps).toEqual([75, 90])
  })

  it('олл-ин меньше банка — вся дорожка мелко; пот-лимит — правый край «Пот», без лишней точки', () => {
    const short = betSlider({ min: 100, max: 600, spot: FLOP })!
    expect(short.fine).toBe(1)
    expect(short.snaps).toEqual([330, 500])
    expect(walk(short).filter((a) => a !== 600).every((a) => a % 10 === 0)).toBe(true)
    const pot = betSlider({ min: 100, max: 1000, spot: FLOP })!
    expect(pot.snaps).toEqual([330, 500, 660, 750])
    expect(sliderAmount(pot, SLIDER_TRACK)).toBe(1000)
    // Минимум выше банка — вся дорожка крупно, точек ниже минимума нет
    const big = betSlider({ min: 2000, max: 10000, spot: FLOP })!
    expect([big.fine, big.snaps.length]).toEqual([0, 0])
    expect(walk(big)[1]).toBeGreaterThanOrEqual(2000)
  })

  it('повысить нельзя или можно только олл-ин — ползунка нет', () => {
    expect(betSlider(null)).toBeNull()
    expect(betSlider({ min: 15, max: 15, spot: PRE })).toBeNull()
    expect(betSlider({ min: 20, max: 15, spot: PRE })).toBeNull()
  })

  it('колесо и «−»/«+» — на шаг от суммы; у минимума и олл-ина упирается', () => {
    const s = { min: 20, max: 1003 }
    expect(stepAmount(s, 20, 1, 10)).toBe(30)
    expect(stepAmount(s, 27, 1, 10)).toBe(37)
    expect(stepAmount(s, 25, -1, 10)).toBe(20)
    expect(stepAmount(s, 20, -1, 10)).toBe(20)
    expect(stepAmount(s, 1000, 1, 10)).toBe(1003)
    expect(stepAmount(s, 1003, 1, 10)).toBe(1003)
    expect(stepAmount(s, 1003, -1, 10)).toBe(993)
    expect(stepAmount(s, 5000, -1, 10)).toBe(1003)
    // Шаг — 1 ББ (сначала) или 0,5 ББ, целый и не меньше фишки
    expect(BET_STEP_DEFAULT).toBe('bb')
    expect([betStepChips('bb', 10), betStepChips('half', 10), betStepChips('half', 5), betStepChips('bb', 0)]).toEqual([10, 5, 3, 1])
  })

  it('шаг из памяти и копии: годный — как есть, иначе не задан', () => {
    expect([parseBetStep('bb'), parseBetStep('half'), parseBetStep('quarter'), parseBetStep(null)]).toEqual(['bb', 'half', null, null])
  })

  it('подпись под суммой: доля банка и сумма — в ББ или фишках', () => {
    const plain = (t: string) => t.replace(/\u00a0/g, ' ')
    const spot: BetSpot = { preflop: false, currentBet: 0, pot: 1818, bb: 100, pre: [] }
    expect(plain(betShareText(spot, 1200, 100))).toBe('66 % банка · 12 ББ')
    expect(plain(betShareText(spot, 1200, null))).toBe('66 % банка · 1 200')
    // Рейз до 300 при ставке 100 и банке после колла 400 — половина банка
    expect(plain(betShareText({ ...spot, currentBet: 100, pot: 400 }, 300, null))).toBe('50 % банка · 300')
    expect(plain(betShareText({ ...spot, currentBet: 100 }, 100, null))).toBe('100')
  })
})
