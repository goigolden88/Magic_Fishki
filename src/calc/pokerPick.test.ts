// Шаг выбора карт на экране (#340): строка, отсчёт, мои карты и ответ; отметка касанием
import { describe, expect, it } from 'vitest'
import { PICK_MS } from '../poker/cardPick'
import { deckFor } from '../poker/game'
import { ownGameDef, type OwnGame } from '../poker/ownGame'
import { viewFor, type TableState } from '../poker/table'
import { call, check, newTable, play, start, type Step } from '../poker/testing'
import { pickView, togglePick } from './pokerPick'

const OWN: OwnGame = {
  id: 'own-r',
  name: 'Холдем с открытием',
  hole: 3,
  up: 1,
  fromHand: 'any',
  deck: 52,
  order: 'standard',
  board: [3, 1, 1],
  limit: 'nolimit',
  reveal: { after: 1, count: 1 },
}
const pickStep = (from: string, cards: number[]): Step => ({ from, msg: { type: 'pickCards', cards } })

function paused(): TableState {
  const settings = { cards: 'phones' as const, games: [OWN], game: OWN.id }
  return play(newTable(['p0', 'p1', 'p2'], settings), [start('p0', deckFor(ownGameDef(OWN))), call('p0'), call('p1'), check('p2')], false)
}

describe('шаг выбора карт на экране', () => {
  it('выбирающему — «Откройте 1 карту», свои карты и закрытые; отсчёт — от срока', () => {
    const s = paused()
    const v = pickView(viewFor(s, 'p1'), 'p1', 3000)
    expect(v).toMatchObject({ line: 'Откройте 1 карту — коснитесь своей', left: (PICK_MS - 3000) / 1000, count: 1, canChoose: true, answer: null })
    expect(v?.cards).toEqual(s.hand?.cards?.hole.p1)
    // Третья карта — открытая по описанию: выбирать из первых двух
    expect(v?.closed).toEqual([0, 1])
  })

  it('ответил — строка без выбора и свой ответ; другим — «Игроки открывают карты»', () => {
    const s = play(paused(), [pickStep('p1', [1])], false)
    expect(pickView(viewFor(s, 'p1'), 'p1', 0)).toMatchObject({ canChoose: false, answer: [1], line: 'Выбор отправлен' })
    const other = pickView(viewFor(s, 'p2'), 'p2', 0)
    expect(other).toMatchObject({ canChoose: true, answer: null })
    // Не в раздаче (зритель) — только строка
    expect(pickView(viewFor(s, 'p9'), 'p9', 0)).toMatchObject({ line: 'Игроки открывают карты', canChoose: false, cards: null })
  })

  it('паузы нет — null', () => {
    const s = play(paused(), [pickStep('p1', [1]), pickStep('p2', [0]), pickStep('p0', [0])], false)
    expect(pickView(viewFor(s, 'p1'), 'p1', 0)).toBeNull()
  })

  it('отметка касанием: снять, отметить; больше нужного — первая уступает; открытые не отмечаются', () => {
    expect(togglePick([], 1, [0, 1], 1)).toEqual([1])
    expect(togglePick([1], 1, [0, 1], 1)).toEqual([])
    expect(togglePick([1], 0, [0, 1], 1)).toEqual([0])
    expect(togglePick([0, 1], 2, [0, 1, 2], 2)).toEqual([1, 2])
    expect(togglePick([], 2, [0, 1], 1)).toEqual([])
  })
})
