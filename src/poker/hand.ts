// Одна раздача кэш-игры: блайнды, очередь хода, ставки (без лимита, пот-лимит, #80, или фикс-лимит, #333), улицы, банки.
// Карты живые — силу руки движок не знает: после торгов раздача ждёт, пока ведущий
// отметит победителя каждого банка (awardPots). Карты на телефонах (cards) — сдаются
// по описанию игры перед каждым кругом торгов; банки после торгов раздаёт table.ts.
// Функции меняют переданную раздачу; копию состояния делает table.ts (handle)
import { bestOpen, bringInAnte, bringInPayer, bringInSize, isBringIn } from './bringIn'
import type { Card } from './cards'
import { PICK_WAIT } from './cardPick'
import { dealRound, discardAhead, discardStep, drawStep, newCards, type DealStep, type GameDef, type HandCards, type Limit } from './game'
import type { BetAction } from './protocol'
import { buildPots, splitPot, type Pot } from './pots'

// Имя круга торгов — по его номеру: первый — 'preflop'. 'fifth' (#391) — пятый круг, только у своих игр; у холдема,
// омахи и живых карт кругов четыре. Имена лежат в записях раздач — не переименовывать
export type HoldemStreet = 'preflop' | 'flop' | 'turn' | 'river'
export type Street = HoldemStreet | 'fifth'
export type Stage = Street | 'showdown' // showdown — торги закрыты, ждём ведущего

// Все круги по порядку: место в списке + 1 — номер круга
export const ALL_STREETS: Street[] = ['preflop', 'flop', 'turn', 'river', 'fifth']
// Круги холдема — у живых карт, где описания игры нет
export const HOLDEM_STREETS: HoldemStreet[] = ['preflop', 'flop', 'turn', 'river']

export type HandSeat = {
  id: string
  chips: number // стек в раздаче
  bet: number // вложено на этой улице
  committed: number // вложено за раздачу
  folded: boolean
  allIn: boolean
  acted: boolean // ходил на этой улице
  actedAt: number // ставка стола после его последнего хода
}

// timeout — ход сделан за игрока: время на ход вышло (#75, ставит table.ts).
// 'ante' — анте в начале раздачи (#78) и взнос бомб-пота (#338): bet — сколько поставил в банк, ставкой круга оно не считается.
// 'straddle' — страддл UTG после блайндов (#222): bet — его ставка круга, 2 ББ; рестраддл (#378) — запись на каждое
// звено цепочки по порядку, bet — сумма звена (4, 8, 16 ББ…).
// 'post' — BB вслепую вернувшегося в кэш (#323, «Поставить BB и играть»), после блайндов: bet — его ставка круга, ББ.
// 'bringin' — bring-in стада (#397): ход младшей открытой карты, но ставка вынужденная — не вход и не рейз; bet — сколько
// поставил (фишек не хватило — меньше bringInSize, а уравнивать остальным всё равно полный)
export type HandLogEntry = {
  street: Street
  playerId: string
  type: BetAction['type'] | 'ante' | 'straddle' | 'post'
  bet: number
  allIn: boolean
  timeout?: true
}

export type Hand = {
  number: number
  stage: Stage
  seats: HandSeat[] // по местам за столом
  button: number // индекс в seats
  sb: number
  bb: number
  ante?: number // анте с каждого (#78); у раздач до него поля нет — без анте
  toAct: number // индекс в seats; −1 — торги закрыты
  currentBet: number // ставка стола на этой улице
  minRaise: number // размер последнего полного повышения
  fullBet: number // ставка стола после последней полной ставки или повышения: выше неё — торги открыты снова
  pots: Pot[] // после торгов — банки на раздачу ведущим
  returned: { playerId: string; amount: number } | null // непокрытая ставка, вернувшаяся игроку
  log: HandLogEntry[]
  cards?: HandCards // карты на телефонах; нет — живые карты (и у раздач до этапа 2)
  limit?: Limit // предел ставки (#80); у раздач до него поля нет — без лимита
  straddle?: number // страддл этой раздачи (#222), 2 ББ; с рестраддлом (#378) — сумма последнего звена; не было (и у раздач до него) — поля нет
  // Фикс-лимит (#333): полных ставок на этом круге — ставка и повышения, в потолок (FIXED_CAP); до флопа BB — первая,
  // страддл — вторая; неполный олл-ин не считается. Сброс в nextStreet. Только у раздачи с фикс-лимитом
  raises?: number
  // Бомб-пот (#338, Р-126): взнос с каждого, фишек (в журнале — записями 'ante'); блайндов и первого круга торгов нет.
  // Обычная раздача (и раздачи до него) — поля нет
  bomb?: number
}

// Фикс-лимит (#333, Р-123): за круг — ставка и три повышения; вдвоём — без потолка
export const FIXED_CAP = 4

// Размер ставки круга в фикс-лимите: круги с номером (от 0) меньше ⌊R/2⌋ — малая ставка (BB), остальные — большая
// (2 BB); R — число кругов торгов игры
export function fixedBet(bb: number, round: number, rounds: number): number {
  return round < Math.floor(rounds / 2) ? bb : 2 * bb
}

// Размер ставки нынешнего круга раздачи: круги — по описанию игры, живые карты — четыре улицы холдема
export function fixedSize(hand: Hand): number {
  const streets = streetsOf(hand)
  return fixedBet(hand.bb, Math.max(0, streets.indexOf(hand.stage as Street)), streets.length)
}

// Потолок достигнут: ставка и три повышения сделаны, а не сбросивших больше двух. Не фикс-лимит — false
export function fixedCapped(hand: Hand): boolean {
  return hand.limit === 'fixed' && (hand.raises ?? 0) >= FIXED_CAP && hand.seats.filter((s) => !s.folded).length !== 2
}

export type StartSeat = { id: string; chips: number }

// seats — играющие в порядке мест, button — индекс кнопки в них; deal — карты на телефонах:
// описание игры, перемешанная колода и число бордов раздачи (#336; нет — сколько у описания); ante — анте с каждого до блайндов (0 — нет); limit — предел ставки;
// UTG раздачи на n местах с кнопкой button (индексы по местам): следующий за ББ, втроём — кнопка; вдвоём — тот же
// счёт (кнопка — малый блайнд), но страддла там нет. Им же стол узнаёт, чья отметка страддла «по желанию» (#377)
export function utgOf(n: number, button: number): number {
  const sbIndex = n === 2 ? button : (button + 1) % n
  return (sbIndex + 2) % n
}

// Места цепочки страддла (#378, Р-135) раздачи на n местах с кнопкой button: от UTG по часовой до кнопки
// включительно, звеньев — n − 2 (блайнды не участвуют); вдвоём — пусто, втроём — UTG (он же кнопка)
export function straddleSeats(n: number, button: number): number[] {
  if (n < 3) return []
  const utg = utgOf(n, button)
  return Array.from({ length: n - 2 }, (_, k) => (utg + k) % n)
}

// Страддл раздачи (#377, #378): forced — UTG ставит звено 1 сам («Обязательный»), иначе — если он в marked;
// restraddle — дальше по цепочке (straddleSeats) звенья ставят отметившиеся (marked — id игроков).
// true — обязательный без рестраддла (как до #378), false — страддла нет
export type StraddleStart = boolean | { forced: boolean; restraddle: boolean; marked: string[] }

// straddle — страддл (#222): UTG после блайндов вслепую ставит 2 ББ, если в раздаче трое и больше
// и у него на это хватает фишек; рестраддл (#378) — следующие по цепочке удваивают (см. ниже); posts — вернувшиеся в кэш с «Поставить BB и играть» (#323): после блайндов
// доставляют свою ставку круга до ББ вслепую (не хватает — олл-ин тем, что есть), это не ход: в свой ход
// без повышения — чек. Кому выпал BB — ничего сверх.
// bomb — бомб-пот (#338, Р-126), взнос с каждого в фишках (0 — обычная раздача): см. startBomb; ante, straddle
// и posts тогда не смотрятся. Игра с bring-in (#397) — см. startBringIn; straddle и posts тоже не смотрятся
export function startHand(
  number: number,
  seats: StartSeat[],
  button: number,
  sb: number,
  bb: number,
  deal?: Deal,
  ante = 0,
  limit: Limit = 'nolimit',
  straddle: StraddleStart = false,
  posts: string[] = [],
  bomb = 0,
): Hand {
  const hand: Hand = {
    number,
    stage: 'preflop',
    seats: seats.map((s) => ({
      id: s.id,
      chips: s.chips,
      bet: 0,
      committed: 0,
      folded: false,
      allIn: false,
      acted: false,
      actedAt: 0,
    })),
    button,
    sb,
    bb,
    toAct: -1,
    currentBet: bb,
    minRaise: bb,
    fullBet: bb,
    pots: [],
    returned: null,
    log: [],
  }
  if (limit !== 'nolimit') hand.limit = limit
  if (limit === 'fixed') hand.raises = 1 // BB — ставка круга
  if (bomb > 0) return startBomb(hand, bomb, deal)
  if (deal && isBringIn(deal.game)) return startBringIn(hand, bringInAnte(ante, bb), deal)
  if (ante > 0) {
    hand.ante = ante
    putAntes(hand, ante)
  }
  dealFirst(hand, deal)
  const n = seats.length
  // Хедз-ап: кнопка ставит малый блайнд и ходит первой до флопа
  const sbIndex = n === 2 ? button : (button + 1) % n
  const bbIndex = (sbIndex + 1) % n
  put(hand.seats[sbIndex], Math.min(sb, hand.seats[sbIndex].chips))
  put(hand.seats[bbIndex], Math.min(bb, hand.seats[bbIndex].chips))
  for (const s of hand.seats) {
    if (!posts.includes(s.id) || s.bet >= bb || s.chips === 0) continue
    put(s, Math.min(bb - s.bet, s.chips))
    hand.log.push({ street: 'preflop', playerId: s.id, type: 'post', bet: s.bet, allIn: s.allIn })
  }
  // Страддл — следующий за ББ (втроём — кнопка): ставка круга и полное повышение — 2 ББ, минимальный
  // рейз — ещё на 2 ББ. Он не ходил, поэтому круг до флопа закрывается на нём: может чек или рейз.
  // Поставил BB вслепую (#323) — доставляет до 2 ББ. В фикс-лимите страддл — первое повышение, рейз после него —
  // на размер круга (до 3 ББ).
  // Рестраддл (#378, Р-135): за UTG по цепочке (straddleSeats) отметившийся ставит вдвое больше прошлого звена
  // (звено k — 2^k ББ); цепочка обрывается на первом без отметки или без фишек на своё звено целиком (ровно — олл-ин
  // звеном, дальше идёт). Ставка круга и полное повышение — последнее звено, минимальный рейз — ещё на него; первым
  // ходит следующий за последним, круг закрывается на последнем. В фикс-лимите рестраддла нет — только звено 1
  const plan = straddle === true ? { forced: true, restraddle: false, marked: [] } : straddle || null
  const chain = plan ? straddleSeats(n, button) : []
  const links = limit === 'fixed' || !plan?.restraddle ? chain.slice(0, 1) : chain
  let last = -1
  let amount = 2 * bb
  for (const [k, i] of links.entries()) {
    const seat = hand.seats[i]
    const marked = plan?.marked.includes(seat.id) === true
    if (!(k === 0 && plan?.forced) && !marked) break
    if (seat.chips < amount - seat.bet) break
    put(seat, amount - seat.bet)
    hand.log.push({ street: 'preflop', playerId: seat.id, type: 'straddle', bet: amount, allIn: seat.allIn })
    last = i
    amount *= 2
  }
  if (last === -1) {
    proceed(hand, utgOf(n, button))
    return hand
  }
  const top = hand.seats[last].bet
  hand.straddle = top
  hand.currentBet = top
  hand.fullBet = top
  hand.minRaise = limit === 'fixed' ? fixedSize(hand) : top
  if (limit === 'fixed') hand.raises = 2
  proceed(hand, (last + 1) % n)
  return hand
}

// Бомб-пот (#338, Р-126): каждый ставит min(взнос, стек) в банк — вкладом раздачи, как анте (не хватает — олл-ин
// на всё); блайндов, анте, страддла и BB вслепую нет. Сдаётся первый круг описания (руки и карта стола с ними),
// его торги пропускаются: сразу следующий круг стола, ход — от первого после кнопки (nextStreet). Торговаться
// некому (все или все, кроме одного, в олл-ине взносом) — торги закрыты: непокрытая часть взноса — назад, стол
// досдаёт table.ts. hand.bb остаётся мерой ставок: минимальный рейз, размер круга фикс-лимита
function startBomb(hand: Hand, bomb: number, deal: Deal | undefined): Hand {
  hand.bomb = bomb
  putAntes(hand, bomb)
  dealFirst(hand, deal)
  hand.currentBet = 0
  hand.fullBet = 0
  nextStreet(hand)
  return hand
}

type Deal = { game: GameDef; deck: Card[]; boards?: number }

// Анте или взнос бомб-пота с каждого — только в банк: вложено за раздачу, но не ставка круга (иначе засчитается в колл
// большого блайнда). Не хватает — олл-ин на остаток, как с блайндами
function putAntes(hand: Hand, ante: number): void {
  for (const s of hand.seats) {
    const amount = Math.min(ante, s.chips)
    s.chips -= amount
    s.committed += amount
    if (s.chips === 0) s.allIn = true
    hand.log.push({ street: 'preflop', playerId: s.id, type: 'ante', bet: amount, allIn: s.allIn })
  }
}

// Карты первого круга описания; живые карты — ничего
function dealFirst(hand: Hand, deal: Deal | undefined): void {
  if (!deal) return
  hand.cards = newCards(deal.game, deal.deck, hand.seats.map((s) => s.id), deal.boards)
  dealRound(hand.cards, dealOrder(hand))
}

// Стад с bring-in (#397, Р-151): анте с каждого, блайндов, страддла и BB вслепую нет. Первым ходит плательщик — по открытой
// карте, поэтому сдача раньше выбора ходящего; до его хода ставки круга нет. Кнопка остаётся: по ней сдают и ею ломают
// ничьи. С фишками меньше двух — bring-in нет, торги закрыты: карты досдаёт table.ts
function startBringIn(hand: Hand, ante: number, deal: Deal): Hand {
  hand.ante = ante
  putAntes(hand, ante)
  dealFirst(hand, deal)
  hand.currentBet = 0
  hand.fullBet = 0
  hand.raises = 0
  const ids = hand.seats.filter(canAct).map((s) => s.id)
  if (ids.length < 2) nextStreet(hand)
  else hand.toAct = hand.seats.findIndex((s) => s.id === bringInPayer(hand.cards as HandCards, ids))
  return hand
}

// Ход плательщика bring-in (#397): сколько он обязан поставить (фишек меньше — всё, что есть); уже поставил, не такая игра
// или бомб-пот — null. В журнале до него — только анте
export function bringInDue(hand: Hand): number | null {
  if (!isBringIn(hand.cards?.game) || hand.bomb || hand.stage !== 'preflop' || hand.toAct === -1) return null
  if (hand.log.some((e) => e.type !== 'ante')) return null
  return Math.min(bringInSize(hand.sb, hand.bb), hand.seats[hand.toAct].chips)
}

// Плательщик: bring-in (due) или сразу полная ставка — большой блайнд; олл-ин между ними — неполный. Пас и чек — отказ.
// Остальным уравнивать полный bring-in, хоть он и вышел коротким, — как с коротким большим блайндом. Неполная ставка:
// fullBet и raises — 0, поэтому дополнение — ровно до большого блайнда и в три повышения не идёт. Большой блайнд 1 —
// bring-in и есть полная ставка. Вид записи в журнале или { error }
function payBringIn(hand: Hand, seat: HandSeat, action: BetAction, due: number): { type: HandLogEntry['type'] } | { error: string } {
  if (action.type === 'fold' || action.type === 'check' || action.type === 'call') {
    const full = Math.min(hand.bb, seat.chips)
    return { error: `Ставить обязана ваша открытая карта: ${full > due ? `bring-in ${due} или сразу ${full}` : due} — ни паса, ни чека` }
  }
  const to = action.type === 'raise' ? action.to : action.type === 'allin' ? seat.chips : due
  if (to !== due) {
    const error = raise(hand, seat, to)
    return error ? { error } : { type: action.type }
  }
  put(seat, due)
  const size = bringInSize(hand.sb, hand.bb)
  hand.currentBet = size
  if (size >= hand.bb) {
    hand.fullBet = size
    hand.raises = 1
  }
  return { type: 'bringin' }
}

// Ход игрока. Ошибка — строка с причиной (раздача тогда не тронута), иначе null
export function act(hand: Hand, playerId: string, action: BetAction): string | null {
  if (picking(hand) || pickWaits(hand)) return PICK_WAIT
  if (hand.stage === 'showdown') return 'Торги закрыты — ведущий отмечает победителя'
  const index = hand.seats.findIndex((s) => s.id === playerId)
  if (index === -1) return 'Вы не играете в этой раздаче'
  if (index !== hand.toAct) return 'Сейчас не ваш ход'
  const seat = hand.seats[index]
  const toCall = hand.currentBet - seat.bet
  const due = bringInDue(hand)
  let type: HandLogEntry['type'] = action.type
  if (due !== null) {
    const paid = payBringIn(hand, seat, action, due)
    if ('error' in paid) return paid.error
    type = paid.type
  } else switch (action.type) {
    case 'fold':
      seat.folded = true
      break
    case 'check':
      if (toCall > 0) return `Нельзя чек: нужно уравнять ${toCall}`
      break
    case 'call':
      if (toCall <= 0) return 'Уравнивать нечего — можно чек'
      put(seat, Math.min(toCall, seat.chips))
      break
    case 'raise': {
      const error = raise(hand, seat, action.to)
      if (error) return error
      break
    }
    case 'allin': {
      const to = seat.bet + seat.chips
      if (to <= hand.currentBet) put(seat, seat.chips) // олл-ин в пределах уравнивания
      else {
        const error = raise(hand, seat, to)
        if (error) return error
      }
      break
    }
    case 'bringin':
      return 'Bring-in сейчас не ставят'
    default:
      return 'Неизвестный ход — обновите приложение'
  }
  seat.acted = true
  seat.actedAt = hand.currentBet
  hand.log.push({ street: hand.stage, playerId, type, bet: seat.bet, allIn: seat.allIn })
  proceed(hand, (index + 1) % hand.seats.length)
  return null
}

// Победители каждого банка — от ведущего. Делит банки, нечётная фишка — первому по кругу
// от кнопки. Ошибка — строка, иначе выплаты по игрокам (уже в стеках раздачи)
export function awardPots(hand: Hand, winners: string[][]): string | Record<string, number> {
  return awardRuns(hand, [winners])
}

// «Прогнать несколько раз» (#167, Р-58): runs — победители каждого банка на каждом борде, по порядку бордов.
// Каждый банк (и побочный) делится по бордам поровну, доля борда — его победителям, как awardPots;
// нечётные фишки деления по бордам — по правилу ничьей: по одной, по кругу от кнопки, среди взявших
// этот банк хоть на одном борде. Один борд — как awardPots.
// Хай/лоу (#227): lows — взявшие лоу каждого банка на каждом борде (как runs; пусто — лоу не было). Доля борда
// с лоу — пополам: старшей половине (runs) — с нечётной фишкой, младшей — lows; ничья внутри половины — по правилу
// ничьей. Лоу не было — вся доля старшей руке. Нечётные фишки деления по бордам — среди взявших хоть часть банка
export function awardRuns(hand: Hand, runs: string[][][], lows?: string[][][]): string | Record<string, number> {
  if (hand.stage !== 'showdown') return 'Торги ещё идут'
  if (runs.length === 0) return 'Нет ни одного борда'
  if (lows && lows.length !== runs.length) return 'Нужен лоу каждого борда'
  const payouts: Record<string, number> = {}
  const add = (part: Record<string, number>) => {
    for (const [id, amount] of Object.entries(part)) if (amount > 0) payouts[id] = (payouts[id] ?? 0) + amount
  }
  for (const winners of runs) {
    if (winners.length !== hand.pots.length) return `Нужен победитель каждого банка: банков ${hand.pots.length}`
    for (let k = 0; k < hand.pots.length; k++) {
      const ids = winners[k]
      if (ids.length === 0) return `Банк ${k + 1}: отметьте победителя`
      if (new Set(ids).size !== ids.length) return `Банк ${k + 1}: игрок отмечен дважды`
      if (ids.some((id) => !hand.pots[k].eligible.includes(id))) return `Банк ${k + 1}: отмечен игрок, который за него не борется`
    }
  }
  for (const low of lows ?? []) {
    if (low.length !== hand.pots.length) return `Нужен лоу каждого банка: банков ${hand.pots.length}`
    for (let k = 0; k < hand.pots.length; k++) {
      if (new Set(low[k]).size !== low[k].length) return `Банк ${k + 1}: лоу отмечен дважды`
      if (low[k].some((id) => !hand.pots[k].eligible.includes(id))) return `Банк ${k + 1}: лоу у игрока, который за него не борется`
    }
  }
  for (let k = 0; k < hand.pots.length; k++) {
    const amount = hand.pots[k].amount
    const share = Math.floor(amount / runs.length)
    runs.forEach((winners, r) => {
      const low = lows?.[r][k] ?? []
      const lowHalf = low.length > 0 ? Math.floor(share / 2) : 0
      add(splitPot(share - lowHalf, fromButton(hand, winners[k])))
      if (lowHalf > 0) add(splitPot(lowHalf, fromButton(hand, low)))
    })
    const odd = amount - share * runs.length
    if (odd > 0) add(splitPot(odd, fromButton(hand, runs.flatMap((w, r) => [...w[k], ...(lows?.[r][k] ?? [])]))))
  }
  for (const seat of hand.seats) seat.chips += payouts[seat.id] ?? 0
  return payouts
}

function put(seat: HandSeat, amount: number): void {
  seat.chips -= amount
  seat.bet += amount
  seat.committed += amount
  if (seat.chips === 0) seat.allIn = true
}

function raise(hand: Hand, seat: HandSeat, to: number): string | null {
  if (!Number.isInteger(to)) return 'Ставка — целое число фишек'
  const max = seat.bet + seat.chips
  if (to > max) return `Не хватает фишек: можно поставить до ${max}`
  if (to <= hand.currentBet) return `Ставка должна быть больше ${hand.currentBet}`
  // Неполный олл-ин-рейз не переоткрывает торги тем, кто уже ходил
  if (seat.acted && seat.actedAt >= hand.fullBet) return 'Неполный олл-ин не открывает торги: можно уравнять или сбросить'
  if (hand.limit === 'fixed') {
    const error = fixedError(hand, to, max)
    if (error) return error
  } else {
    if (to - hand.currentBet < hand.minRaise && to < max) return `Минимум — до ${hand.currentBet + hand.minRaise}`
    const cap = potLimit(hand, seat)
    if (cap !== null && to > cap) return `Не больше банка: ${cap}`
  }
  put(seat, to - seat.bet)
  // Полное повышение — и когда неполные олл-ины вместе набрали полный
  if (to - hand.fullBet >= hand.minRaise) {
    hand.minRaise = Math.max(hand.minRaise, to - hand.currentBet)
    hand.fullBet = to
    if (hand.raises !== undefined) hand.raises++
  }
  hand.currentBet = to
  return null
}

// Фикс-лимит (#333): ставка и повышение — ровно до последней полной ставки плюс размер круга (после неполного
// олл-ина — «доставить до полной»); олл-ин меньше — можно; потолок — ставка и три повышения, вдвоём — без потолка
function fixedError(hand: Hand, to: number, max: number): string | null {
  if (fixedCapped(hand)) return 'Потолок: повышать больше нельзя — можно уравнять или сбросить'
  const target = fixedTarget(hand)
  if (to === target || (to === max && max < target)) return null
  return `В фикс-лимите — ровно ${Math.min(target, max)}`
}

// До какой ставки круга — ставка или повышение в фикс-лимите
export function fixedTarget(hand: Hand): number {
  return hand.fullBet + fixedSize(hand)
}

// Пот-лимит (#80): до какой ставки улицы игрок может поднять — «пот»: колл, а сверху весь банк
// (с побочными и ставками на столе) вместе с этим коллом. Минимальный рейз — всегда можно.
// Без лимита — null
export function potLimit(hand: Hand, seat: HandSeat): number | null {
  if (hand.limit !== 'pot') return null
  const toCall = Math.max(0, hand.currentBet - seat.bet)
  const pot = hand.seats.reduce((sum, s) => sum + s.committed, 0)
  return Math.max(hand.currentBet + pot + toCall, hand.currentBet + hand.minRaise)
}

function canAct(seat: HandSeat): boolean {
  return !seat.folded && !seat.allIn
}

function needsAction(hand: Hand, seat: HandSeat): boolean {
  return canAct(seat) && (!seat.acted || seat.bet < hand.currentBet)
}

function roundOver(hand: Hand): boolean {
  const actors = hand.seats.filter(canAct)
  if (actors.length === 0) return true
  if (actors.length === 1) {
    // Один с фишками: ходить ему незачем, если он покрыл всех олл-инов
    const others = Math.max(0, ...hand.seats.filter((s) => !s.folded && s !== actors[0]).map((s) => s.bet))
    if (actors[0].bet >= others) return true
  }
  return !hand.seats.some((s) => needsAction(hand, s))
}

// После хода: следующий, кому ходить (от индекса from по кругу), или конец улицы
function proceed(hand: Hand, from: number): void {
  if (hand.seats.filter((s) => !s.folded).length === 1) return closeBetting(hand)
  if (roundOver(hand)) return nextStreet(hand)
  const n = hand.seats.length
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n
    if (needsAction(hand, hand.seats[i])) {
      hand.toAct = i
      return
    }
  }
}

// Круги торгов — по описанию игры у раздачи; живые карты — четыре улицы холдема
function streetsOf(hand: Hand): Street[] {
  return hand.cards ? hand.cards.game.rounds.map((r) => r.street) : HOLDEM_STREETS
}

function nextStreet(hand: Hand): void {
  const streets = streetsOf(hand)
  const next = streets.indexOf(hand.stage as Street) + 1
  // Последний круг закрыт или ставить больше некому (остальные олл-ин) — живые карты дилер
  // досдаст вживую, на телефонах — досдаёт table.ts
  if (next >= streets.length || hand.seats.filter(canAct).length < 2) return closeBetting(hand)
  // Впереди шаг выбора карт (#340, Р-127): торги круга закрыты, следующий круг не сдан — ход ничей (toAct −1, круг
  // прежний, не showdown); сдаёт table.ts после паузы выбора (dealStreet)
  if (pickAhead(hand)) {
    hand.toAct = -1
    return
  }
  dealStreet(hand)
}

// Шаг выбора карт следующего круга описания: открыть свои закрытые (flip, #340), сбросить (discard, #388, ещё не
// прошедший) или обменять (draw, #392); нет — null. Живые карты — null
export function pickAhead(hand: Hand): Extract<DealStep, { kind: 'flip' | 'discard' | 'draw' }> | null {
  if (!hand.cards) return null
  const round = hand.cards.game.rounds[hand.cards.dealt]
  return round?.deal.find((s): s is Extract<DealStep, { kind: 'flip' }> => s.kind === 'flip') ?? discardStep(hand.cards) ?? drawStep(hand.cards)
}

// Раздача ждёт выбора карт (#340): торги круга закрыты, следующий круг с шагом выбора не сдан. Ставить некому
// (showdown) — нет: открытие тогда идёт само, а сброс и обмен ждут по-своему (pickWaits)
export function picking(hand: Hand): boolean {
  return hand.stage !== 'showdown' && hand.toAct === -1 && pickAhead(hand) !== null
}

// Торги закрыты насовсем (ва-банк), в раздаче двое и больше, а сброс (#388) впереди: до вскрытия и «прогнать несколько
// раз» каждый сначала выбирает, что сбросить (table.ts, runPick)
export function discardWaits(hand: Hand): boolean {
  if (hand.stage !== 'showdown' || !hand.cards) return false
  return hand.seats.filter((s) => !s.folded).length > 1 && discardAhead(hand.cards) !== null
}

// То же для обмена (дро, #392): торги закрыты насовсем, а обмены впереди — до вскрытия проходят все
export function drawWaits(hand: Hand): boolean {
  if (hand.stage !== 'showdown' || !hand.cards) return false
  return hand.seats.filter((s) => !s.folded).length > 1 && drawStep(hand.cards) !== null
}

// Вскрытие ждёт выбора карт: сброса или обмена
export function pickWaits(hand: Hand): boolean {
  return discardWaits(hand) || drawWaits(hand)
}

// Сдать следующий круг и открыть его торги. picks — выбор шага flip (#340) или discard (#388): кто какие свои закрытые
// открывает или сбрасывает (кого нет — по умолчанию, defaultPick); после паузы выбора его передаёт table.ts
export function dealStreet(hand: Hand, picks?: Record<string, number[]>): void {
  const streets = streetsOf(hand)
  hand.stage = streets[streets.indexOf(hand.stage as Street) + 1]
  if (hand.cards) dealRound(hand.cards, dealOrder(hand), picks)
  for (const s of hand.seats) {
    s.bet = 0
    s.acted = false
    s.actedAt = 0
  }
  hand.currentBet = 0
  // Фикс-лимит (#333): рейз — на размер круга, счёт полных ставок — заново
  hand.minRaise = hand.limit === 'fixed' ? fixedSize(hand) : hand.bb
  if (hand.limit === 'fixed') hand.raises = 0
  hand.fullBet = 0
  proceed(hand, firstToAct(hand))
}

// С кого начинается круг после первого: следующий за кнопкой; в игре с bring-in (#397) — лучшая открытая рука среди тех,
// кто может ставить (равны — первый по кругу после кнопки): карты ва-банкующего видны, но первым он не говорит
function firstToAct(hand: Hand): number {
  const after = (hand.button + 1) % hand.seats.length
  if (!hand.cards || !isBringIn(hand.cards.game)) return after
  const ids = fromButton(hand, hand.seats.filter(canAct).map((s) => s.id))
  if (ids.length === 0) return after
  const first = bestOpen(hand.cards, ids)
  return hand.seats.findIndex((s) => s.id === first)
}

function closeBetting(hand: Hand): void {
  // Непокрытая часть самой большой ставки возвращается её хозяину
  const sorted = [...hand.seats].sort((a, b) => b.committed - a.committed)
  const [top, second] = sorted
  const uncovered = top.committed - (second?.committed ?? 0)
  if (uncovered > 0 && !top.folded) {
    top.chips += uncovered
    top.committed -= uncovered
    hand.returned = { playerId: top.id, amount: uncovered }
  }
  hand.pots = buildPots(hand.seats)
  hand.stage = 'showdown'
  hand.toAct = -1
}

// Кому сдавать: не сбросившие, по кругу от первого после кнопки
export function dealOrder(hand: Hand): string[] {
  return fromButton(hand, hand.seats.filter((s) => !s.folded).map((s) => s.id))
}

// Игроки по кругу, начиная с первого после кнопки
function fromButton(hand: Hand, ids: string[]): string[] {
  const n = hand.seats.length
  const out: string[] = []
  for (let k = 1; k <= n; k++) {
    const id = hand.seats[(hand.button + k) % n].id
    if (ids.includes(id)) out.push(id)
  }
  return out
}
