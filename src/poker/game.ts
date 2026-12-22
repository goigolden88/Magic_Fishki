// Карты на телефонах (этап 2, Р-23): вариант игры — данными (Ш-169), колода, сдача по описанию.
// Описание хранится у раздачи — под будущий «микс». Тасует сервер комнаты (shuffle) и подаёт
// колоду в handle; сами функции чистые. Карты сдаются по описанию, без сжигания
import { defaultPick } from './cardPick'
import { buildDeck, HOLDEM, OMAHA, SHORT_DECK, type Card, type Variant } from './cards'
import type { Street } from './hand'
import type { RandomBytes } from './tokens'

// Режим карт комнаты: живые — на столе (этап 1), на телефонах — сдаёт программа
export type CardsMode = 'live' | 'phones'

// Шаг сдачи перед кругом торгов
export type DealStep =
  | { kind: 'hole'; down: number; up: number } // каждому в раздаче: закрытых и открытых
  | { kind: 'flip'; count: number } // каждому открыть столько своих закрытых
  | { kind: 'discard'; count: number } // каждому сбросить закрытыми столько своих закрытых (#388)
  | { kind: 'draw'; count: number } // каждому по очереди обменять от 0 до стольких своих закрытых (дро, #392)
  | { kind: 'board'; count: number } // на стол

// Круг торгов и сдача перед ним. Свой режим со своими кругами — новое имя круга в Street
export type GameRound = { street: Street; deal: DealStep[] }

export type GameDef = {
  id: string
  name?: string // у своей игры (#224) — её название; у встроенных поля нет
  variant: Variant // колода и правило руки
  rounds: GameRound[]
  // Хай/лоу (#227): каждый банк пополам — лучшей старшей руке и лучшему лоу (bestLow); только у своей игры
  // с колодой 52. Нет поля — весь банк старшей руке
  hiLo?: true
  // Борды (#336, Р-125): 2–5 — каждый круг кладёт свои карты стола на каждый борд, каждый банк делится по бордам
  // поровну; только у своей игры. Нет поля — один борд
  boards?: number
  // Открыть по желанию (#341, Р-127): в свой ход до действия игрок открывает всем любые свои закрытые («Показать»
  // во время раздачи); только у своей игры. Нет поля — нельзя
  flipAny?: true
  // Стад с bring-in (#397, Р-151): блайндов нет — анте, первой обязана поставить младшая открытая карта, дальше первой
  // говорит лучшая открытая рука (bringIn.ts); только у стада с фикс-лимитом. Нет поля — блайнды и ход от кнопки
  bringIn?: true
}

// Сколько бордов у описания: нет поля — один
export function boardsOfGame(game: GameDef): number {
  return game.boards ?? 1
}

// Игра без общих карт (#391): ни один круг описания карт на стол не кладёт — рука из своих, борд один и пустой.
// Описания нет (живые карты, старая запись) — стол есть
export function noBoardGame(game: { rounds?: GameRound[] } | null | undefined): boolean {
  const rounds = game?.rounds
  if (!Array.isArray(rounds) || rounds.length === 0) return false
  return !rounds.some((r) => r.deal.some((s) => s.kind === 'board' && s.count > 0))
}

// Стад (#395, Р-148): свои карты приходят и после первых торгов — шаг hole не только в первом круге описания.
// counts — сколько карт у каждого к торгам каждого круга, up — номера карт (по порядку сдачи), что сдаются лицом.
// Какая карта когда пришла, отдельно не хранится: это говорят порядок в hole и описание. Не стад — null
export type StudDeal = { counts: number[]; up: number[] }

export function studOf(game: { rounds?: GameRound[] } | null | undefined): StudDeal | null {
  const rounds = game?.rounds
  if (!Array.isArray(rounds) || !rounds.slice(1).some((r) => r.deal.some((s) => s.kind === 'hole'))) return null
  const counts: number[] = []
  const up: number[] = []
  let n = 0
  for (const round of rounds) {
    for (const step of round.deal) {
      if (step.kind !== 'hole') continue
      for (let k = 0; k < step.up; k++) up.push(n + step.down + k)
      n += step.down + step.up
    }
    counts.push(n)
  }
  return { counts, up }
}

export const HOLDEM_GAME: GameDef = {
  id: 'holdem',
  variant: HOLDEM,
  rounds: [
    { street: 'preflop', deal: [{ kind: 'hole', down: 2, up: 0 }] },
    { street: 'flop', deal: [{ kind: 'board', count: 3 }] },
    { street: 'turn', deal: [{ kind: 'board', count: 1 }] },
    { street: 'river', deal: [{ kind: 'board', count: 1 }] },
  ],
}

// Омаха (#80): 4 закрытых, стол — как в холдеме; рука — ровно 2 из своих и 3 со стола (OMAHA)
export const OMAHA_GAME: GameDef = {
  id: 'omaha',
  variant: OMAHA,
  rounds: [
    { street: 'preflop', deal: [{ kind: 'hole', down: 4, up: 0 }] },
    { street: 'flop', deal: [{ kind: 'board', count: 3 }] },
    { street: 'turn', deal: [{ kind: 'board', count: 1 }] },
    { street: 'river', deal: [{ kind: 'board', count: 1 }] },
  ],
}

// Шорт-дек (#81): сдача — как в холдеме, колода 36 и старшинство шорт-дека (SHORT_DECK)
export const SHORT_DECK_GAME: GameDef = {
  id: 'shortdeck',
  variant: SHORT_DECK,
  rounds: HOLDEM_GAME.rounds,
}

// Игра стола на выбор ведущего (#80)
export const GAMES = { holdem: HOLDEM_GAME, omaha: OMAHA_GAME, shortdeck: SHORT_DECK_GAME } as const
export type GameId = keyof typeof GAMES

// Предел ставки: без лимита, пот-лимит — рейз не больше банка (#80), или фикс-лимит (#333, Р-123) — ставка и рейз
// ровно BB на первой половине кругов торгов и 2 BB на остальных, за круг — ставка и три повышения
export type Limit = 'nolimit' | 'pot' | 'fixed'

// Карты раздачи. На сервере — все; в виде для телефона (viewFor) колоды нет, а чужие
// закрытые — null (рубашка)
export type HandCards = {
  game: GameDef
  deck: Card[] // остаток колоды по порядку сдачи
  hole: Record<string, (Card | null)[]> // карты игрока по порядку сдачи
  open: Record<string, number[]> // какие из них видны всем (открытые по описанию)
  board: Card[] // карты стола; бордов несколько (#336) — первого
  dealt: number // сколько кругов описания уже сдано
  // «Прогнать несколько раз» (#167, Р-58): все борды по порядку, первый — он же board; прогон один — поля нет.
  // Бордов у раздачи несколько (#336, boardCount) — все борды с первой сдачи
  boards?: Card[][]
  // Борды раздачи (#336, Р-125): 2–5 — из описания игры или переданное при старте (бомб-пот); один — поля нет
  boardCount?: number
  // Открытия шага flip (#340, Р-127): кто какие свои карты открыл и после какого круга торгов, по порядку. Не журнал
  // ходов hand.log: его длина — счётчик хода для таймера. Открытий не было — поля нет
  reveals?: Reveal[]
  // Сбросы шага discard (#388): кто, после какого круга торгов и сколько карт сбросил, по порядку; самих карт в hole уже
  // нет. Не журнал ходов hand.log — как reveals. Сброса не было — поля нет. Обмены дро (#392) — сюда же, по записи на
  // каждый ответ, и «не менял» (count 0)
  discards?: Discard[]
}

// Сброс своих закрытых (#388): street — круг торгов, после которого сбросил; cards — сами карты, на сервере есть у всех,
// в виде телефона (viewFor, recordFor) — только у своего сброса: чужие не видны никогда, видно лишь число.
// drawn (#392) — у обмена: пришедшие взамен, по местам сброшенных; видны так же, как cards
export type Discard = { street: Street; playerId: string; count: number; cards?: Card[]; drawn?: Card[] }

// Открытие своих закрытых (#340): street — круг торгов, после которого открыли; cards — номера карт по порядку сдачи.
// at (#341) — открыл по желанию в свой ход: street — круг, где открыл, at — сколько ходов в журнале hand.log было
// до открытия (место строки среди ходов круга); у обязательного открытия поля нет
export type Reveal = { street: Street; playerId: string; cards: number[]; at?: number }

// Сколько бордов у раздачи: нет поля — один
export function boardsOf(cards: HandCards): number {
  return cards.boardCount ?? 1
}

// Колода варианта описания — по порядку; перемешивает shuffle
export function deckFor(game: GameDef): Card[] {
  return buildDeck(game.variant)
}

// Фишер–Йейтс на криптослучайности; random — для тестов
export function shuffle<T>(items: T[], random: RandomBytes = (b) => crypto.getRandomValues(b)): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1, random)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Равномерно 0…n−1: числа из хвоста, где n не укладывается целиком, отбрасываются
function randomBelow(n: number, random: RandomBytes): number {
  const limit = Math.floor(0x1_0000_0000 / n) * n
  for (;;) {
    const b = random(new Uint8Array(4))
    const x = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0
    if (x < limit) return x % n
  }
}

// Колода подходит описанию: ровно его карты, каждая по разу
export function isDeckOf(game: GameDef, deck: unknown): deck is Card[] {
  const full = deckFor(game)
  if (!Array.isArray(deck) || deck.length !== full.length) return false
  const set = new Set<unknown>(deck)
  return set.size === full.length && full.every((c) => set.has(c))
}

// Сколько карт уйдёт из колоды при n игроках, если сдать всё описание; карты стола — на каждый из boards бордов
// (#336; по умолчанию — сколько у описания)
export function cardsNeeded(game: GameDef, n: number, boards = boardsOfGame(game)): number {
  let total = 0
  for (const round of game.rounds) {
    for (const step of round.deal) {
      if (step.kind === 'hole') total += (step.down + step.up) * n
      if (step.kind === 'board') total += step.count * boards
    }
  }
  return total
}

// Начало раздачи: пустые руки игроков (ids — по местам); boards — бордов раздачи (#336), по умолчанию — у описания
export function newCards(game: GameDef, deck: Card[], ids: string[], boards = boardsOfGame(game)): HandCards {
  return {
    game,
    deck: [...deck],
    hole: Object.fromEntries(ids.map((id) => [id, []])),
    open: Object.fromEntries(ids.map((id) => [id, []])),
    board: [],
    dealt: 0,
    ...(boards > 1 ? { boards: Array.from({ length: boards }, () => []), boardCount: boards } : {}),
  }
}

// Сдать следующий круг описания. order — игроки в раздаче по кругу от первого после кнопки,
// сбросившие уже пропущены. picks (#340) — выбор шага flip: игрок открывает ровно эти свои закрытые; кого в нём
// нет — первые закрытые по порядку (выбора не было: торгов дальше нет, олл-ин). Шаг discard (#388) — discardCards
export function dealRound(cards: HandCards, order: string[], picks: Record<string, number[]> = {}): void {
  const index = cards.dealt
  const round = cards.game.rounds[index]
  if (!round) return
  cards.dealt++
  for (const step of round.deal) {
    if (step.kind === 'board') {
      // Бордов несколько (#336) — каждому свои карты, по порядку бордов; первый — он же board
      const n = boardsOf(cards)
      for (let b = 0; b < n; b++) {
        const dealt = take(cards, step.count)
        if (b === 0) cards.board.push(...dealt)
        if (n > 1) (cards.boards as Card[][])[b].push(...dealt)
      }
    } else if (step.kind === 'hole') {
      // По одной карте по кругу: сначала закрытые, затем открытые
      for (let k = 0; k < step.down + step.up; k++) {
        for (const id of order) {
          const [card] = take(cards, 1)
          if (k >= step.down) cards.open[id].push(cards.hole[id].length)
          cards.hole[id].push(card)
        }
      }
    } else if (step.kind === 'discard') {
      discardCards(cards, order, picks, index)
    } else if (step.kind === 'draw') {
      // Обмен (#392) к сдаче круга уже прошёл: по очереди, каждый своим ответом (exchangeCards)
    } else {
      // Открытие (#340): после круга торгов перед этим; каждое — в список открытий раздачи
      const street = streetBefore(cards.game, index)
      for (const id of order) {
        const opened = Object.hasOwn(picks, id) ? picks[id] : defaultPick(cards, id, step.count, 'reveal')
        if (opened.length === 0) continue
        cards.open[id].push(...opened)
        ;(cards.reveals ??= []).push({ street, playerId: id, cards: [...opened] })
      }
    }
  }
}

// Круг торгов перед кругом описания index — после него открывают и сбрасывают
function streetBefore(game: GameDef, index: number): Street {
  return (game.rounds[index - 1] ?? game.rounds[index]).street
}

type DiscardStep = Extract<DealStep, { kind: 'discard' }>

// Шаг сброса (#388) круга описания index, который ещё не прошёл; нет такого — null. При ва-банке сброс проходит раньше
// карт стола своего круга (table.ts, runPick) — прошёл он или нет, говорит список сбросов раздачи
export function discardStep(cards: HandCards, index = cards.dealt): DiscardStep | null {
  const step = cards.game.rounds[index]?.deal.find((s): s is DiscardStep => s.kind === 'discard')
  if (!step) return null
  const street = streetBefore(cards.game, index)
  return cards.discards?.some((d) => d.street === street) ? null : step
}

// Сброс впереди — в любом из ещё не сданных кругов описания; нет — null
export function discardAhead(cards: HandCards): DiscardStep | null {
  for (let i = cards.dealt; i < cards.game.rounds.length; i++) {
    const step = discardStep(cards, i)
    if (step) return step
  }
  return null
}

// Есть ли в описании сброс (#388); у записей раздач до него — нет
export function hasDiscard(game: GameDef | undefined): boolean {
  return game?.rounds?.some((r) => r.deal.some((s) => s.kind === 'discard')) === true
}

// Сбросить (#388): каждый из order — свои выбранные закрытые (picks), кого в нём нет — последние закрытые по порядку
// сдачи. Карты уходят из руки в список сбросов раздачи, номера открытых по описанию — пересчитываются. index — круг
// описания с шагом сброса; сброс уже прошёл — ничего
export function discardCards(cards: HandCards, order: string[], picks: Record<string, number[]> = {}, index = cards.dealt): void {
  const step = discardStep(cards, index)
  if (!step) return
  const street = streetBefore(cards.game, index)
  for (const id of order) {
    const gone = [...(Object.hasOwn(picks, id) ? picks[id] : defaultPick(cards, id, step.count, 'discard'))].sort((a, b) => a - b)
    if (gone.length === 0) continue
    const hole = cards.hole[id]
    ;(cards.discards ??= []).push({ street, playerId: id, count: gone.length, cards: gone.map((i) => hole[i] as Card) })
    cards.hole[id] = hole.filter((_, i) => !gone.includes(i))
    cards.open[id] = cards.open[id].filter((i) => !gone.includes(i)).map((i) => i - gone.filter((g) => g < i).length)
  }
}

type DrawStep = Extract<DealStep, { kind: 'draw' }>

// Шаг обмена (дро, #392) ближайшего несданного круга описания; нет — null. Обмен круга идёт до его сдачи: круг сдан —
// обмен прошёл
export function drawStep(cards: HandCards): DrawStep | null {
  return cards.game.rounds[cards.dealt]?.deal.find((s): s is DrawStep => s.kind === 'draw') ?? null
}

// Обмен одного игрока (#392): его карты с номерами picked уходят, новые ложатся на те же места; запись — в список
// сбросов раздачи, и «не менял» (picked пуст). Сначала — остаток колоды; не хватило — замешиваются ушедшие в обмен
// раньше: вся колода минус карты на всех руках (и спасовавших, и сброшенное сейчас — оно ещё на руке) и минус взятый
// остаток. Их порядок — как в fresh, заново перемешанной сервером полной колоде: помнящий свои сброшенные не знает, что
// придёт. fresh нужна только при обмене хотя бы одной карты
export function exchangeCards(cards: HandCards, id: string, picked: number[], fresh: Card[] = []): void {
  const places = [...picked].sort((a, b) => a - b)
  const hole = cards.hole[id]
  const drawn = take(cards, places.length)
  if (drawn.length < places.length) {
    const busy = new Set<Card | null>([...Object.values(cards.hole).flat(), ...drawn])
    cards.deck = fresh.filter((c) => !busy.has(c))
    drawn.push(...take(cards, places.length - drawn.length))
  }
  const gone = places.map((i) => hole[i] as Card)
  places.forEach((i, k) => (hole[i] = drawn[k]))
  ;(cards.discards ??= []).push({ street: streetBefore(cards.game, cards.dealt), playerId: id, count: gone.length, cards: gone, drawn })
}

// Список сбросов и обменов для телефона игрока playerId (#388, #392): карты — только у своих, у чужих — лишь число.
// null — не вошедший
export function ownDiscards(discards: Discard[], playerId: string | null): Discard[] {
  return discards.map((d) => (d.playerId === playerId ? d : { street: d.street, playerId: d.playerId, count: d.count }))
}

function take(cards: HandCards, n: number): Card[] {
  return cards.deck.splice(0, n)
}

// Торги закрыты, а в раздаче двое и больше: досдать оставшиеся круги (олл-ин до ривера); бордов несколько (#336) —
// каждый круг на все борды (dealRound)
export function runOut(cards: HandCards, order: string[]): void {
  while (cards.dealt < cards.game.rounds.length) dealRound(cards, order)
}

// Сколько карт стола ещё не сдано по описанию — на всех бордах раздачи (#336): 0 — стол полный (торги закрылись
// на ривере)
export function boardLeft(cards: HandCards): number {
  let left = 0
  for (const round of cards.game.rounds.slice(cards.dealt)) {
    for (const step of round.deal) if (step.kind === 'board') left += step.count
  }
  return left * boardsOf(cards)
}

// Сколько раз можно прогнать оставшиеся карты стола: каждому прогону — свои карты из колоды.
// Бордов у раздачи несколько (#336, Р-125) — прогон один: «Прогнать несколько раз» выключено
export function runsPossible(cards: HandCards): number {
  if (boardsOf(cards) > 1) return 1
  const left = boardLeft(cards)
  return left === 0 ? 1 : Math.floor(cards.deck.length / left)
}

// «Прогнать несколько раз» (#167, Р-58): досдать описание, как runOut, — это первый борд; каждый следующий —
// те же открытые карты стола и свои оставшиеся из колоды, по порядку. Больше одного прогона — все борды в boards.
// Бордов у раздачи несколько (#336) — прогона нет: досдать все борды, runs не смотрится. Возвращает борды по порядку
export function runOutTimes(cards: HandCards, order: string[], runs: number): Card[][] {
  if (boardsOf(cards) > 1) {
    runOut(cards, order)
    return (cards.boards ?? [cards.board]).map((b) => [...b])
  }
  const known = cards.board.length
  const left = boardLeft(cards)
  runOut(cards, order)
  const boards = [[...cards.board]]
  for (let k = 1; k < runs && left > 0 && cards.deck.length >= left; k++) {
    boards.push([...cards.board.slice(0, known), ...take(cards, left)])
  }
  if (boards.length > 1) cards.boards = boards
  return boards
}

// «Докрутить борд» (#297, Р-112): раздача кончилась пасом до ривера — карты стола, что вышли бы следующими.
// Описание досдаётся на копии, как runOut (order — оставшиеся в раздаче: карманные круги описания берут из колоды
// свои карты, как взяли бы); стол полный или бордов несколько (#336) — пусто. Сама раздача не меняется
export function boardRunout(cards: HandCards, order: string[]): Card[] {
  if (boardLeft(cards) === 0 || boardsOf(cards) > 1) return []
  const copy: HandCards = { ...cards, deck: [...cards.deck], hole: {}, open: {}, board: [...cards.board] }
  // Открытия (#340) и сбросы (#388) копии — своими списками: досдача на копии не пишет в раздачу
  if (cards.reveals) copy.reveals = [...cards.reveals]
  if (cards.discards) copy.discards = [...cards.discards]
  for (const id of order) {
    copy.hole[id] = [...(cards.hole[id] ?? [])]
    copy.open[id] = [...(cards.open[id] ?? [])]
  }
  runOut(copy, order)
  return copy.board.slice(cards.board.length)
}

// Карты игрока, которые видят все: открытые по описанию; закрытые — null
export function publicCards(cards: HandCards, id: string): (Card | null)[] {
  return (cards.hole[id] ?? []).map((c, i) => (cards.open[id]?.includes(i) ? c : null))
}
