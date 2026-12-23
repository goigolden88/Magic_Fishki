// Выгрузка раздач файлом (Р-54): текст в формате истории покер-румов — его читают трекеры и ИИ.
// Раздача: шапка (номер, игра, блайнды, дата), места и стеки, свои карты, ходы по улицам, борд, итог.
// Стад (#402) — карты по улицам: под каждой — кому какая пришла.
// Свои карты — видны; чужие — только вскрытые и показанные; карты взявшего банк без вскрытия — только свои
import { bringInSize, isBringIn } from '../poker/bringIn'
import { BADUGI_NAMES, type Card } from '../poker/cards'
import { noBoardGame, studOf, type GameId, type GameRound, type Limit } from '../poker/game'
import { ALL_STREETS, HOLDEM_STREETS, type HandLogEntry, type Street } from '../poker/hand'
import { handFor, hiddenOwner, hiddenWinner } from '../poker/history'
import { hiddenOf } from '../poker/table'
import { isOwnGameId } from '../poker/ownGame'
import { completionOf } from './bringInView'
import { drawsOf, firstDrawCards, lastOwnCards } from './drawView'
import { eveningName, type SavedHand } from './evenings'
import { withLow } from './hiLoView'
import { gameBoards } from './pokerRuns'
import { showedOwn, studStreetHead, studStreetText } from './studStreets'

const GAME_NAMES: Record<GameId, string> = { holdem: "Hold'em", omaha: 'Omaha', shortdeck: "6+ Hold'em" }
// Фикс-лимит (#333) — как у PokerStars: «Hold'em Limit»
const LIMIT_NAMES: Record<Limit, string> = { nolimit: 'No Limit', pot: 'Pot Limit', fixed: 'Limit' }

// Карт на столе к улице холдема; пятый круг (#391) бывает только у своей игры — его число даёт boardAtOf
export const BOARD_AT: Record<Street, number> = { preflop: 0, flop: 3, turn: 4, river: 5, fifth: 5 }
const FOLDED: Record<Street, string> = {
  preflop: 'folded before Flop',
  flop: 'folded on the Flop',
  turn: 'folded on the Turn',
  river: 'folded on the River',
  fifth: 'folded on the Fifth Round',
}
// Номер круга словом — у пятого круга и у всех кругов игры без общих карт (#391): «*** SECOND ROUND ***»
const ROUND_ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth']
const roundText = (s: Street) => `${ROUND_ORDINALS[ALL_STREETS.indexOf(s)]} Round`
// Дро (#400): круг после k-го обмена — «*** FIRST DRAW ***»; спасовал на нём — «folded after the First Draw»
const drawText = (s: Street) => `${ROUND_ORDINALS[ALL_STREETS.indexOf(s) - 1]} Draw`
const drawFold = (s: Street) => (s === 'preflop' ? 'folded before the Draw' : `folded after the ${drawText(s)}`)

// Раздачи по порядку: вечера — по началу, в вечере — по номеру; между раздачами — пустые строки, как у покер-румов
export function handsText(hands: SavedHand[]): string {
  const sorted = [...hands].sort(
    (a, b) => a.startedAt - b.startedAt || a.evening.localeCompare(b.evening) || a.number - b.number,
  )
  return sorted.map(handText).join('\n\n\n') + (sorted.length > 0 ? '\n' : '')
}

// Имя файла: fishki-hands-2026-11-06.txt — вечер; fishki-hands-all-2026-11-06.txt — все вечера на сегодня
export function handsFileName(day: string, all = false): string {
  return `fishki-hands-${all ? 'all-' : ''}${day}.txt`
}

function isGameId(id: string): id is GameId {
  return id in GAME_NAMES
}

// Карт на столе к каждой улице описания: у холдема — 0, 3, 4, 5; у своей игры (#224) — по её кругам
export function boardAtOf(rounds: GameRound[]): Record<Street, number> {
  const at = { ...BOARD_AT }
  let n = 0
  for (const r of rounds) {
    for (const d of r.deal) if (d.kind === 'board') n += d.count
    at[r.street] = n
  }
  return at
}

// Улица без ходов открыта (#335): к ней хватает карт стола; круг без новых карт (Р-124) — только если раздача до него
// дошла: карты открывались дальше или улица не дальше reached (индекс в streets последней, до которой дошла
// наверняка: вскрытие — все). Иначе все спасовали раньше — круга не было
export function streetOpen(
  streets: Street[],
  boardAt: Record<Street, number>,
  i: number,
  boardLength: number,
  reached: number,
): boolean {
  const at = boardAt[streets[i]]
  if (boardLength < at) return false
  return !noNewCards(streets, boardAt, i) || boardLength > at || i <= reached
}

// Круг без новых карт стола (Р-124): к нему на столе столько же карт, сколько к прошлому; префлоп — не он
export function noNewCards(streets: Street[], boardAt: Record<Street, number>, i: number): boolean {
  return i > 0 && boardAt[streets[i]] === boardAt[streets[i - 1]]
}

// Рука бадуги (#394) — по-английски, как у покер-румов: «Badugi 7-5-3-A», «3-card 7-4-2»; в записи — «Бадуги 7-5-3-A»,
// «Три карты 7-4-2». Прочие руки — как в записи
const BADUGI_ENGLISH = ['1-card', '2-card', '3-card', 'Badugi']
function badugiText(name: string): string {
  const i = BADUGI_NAMES.findIndex((start) => name.startsWith(`${start} `))
  return i === -1 ? name : BADUGI_ENGLISH[i] + name.slice(BADUGI_NAMES[i].length)
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0')

// Дата по часам телефона: 2026/11/06 21:15:00
function dateText(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const cardsText = (cards: Card[]) => `[${cards.join(' ')}]`

// Несколько бордов (#167) — подписи покер-румов; борды игры (#337) — до пяти
const RUN_ORDINALS = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH']
const RUN_TIMES: Record<number, string> = { 2: 'twice', 3: 'three times' }

// Сколько первых карт у всех бордов общие
function commonLength(boards: Card[][]): number {
  let n = 0
  while (boards.every((b) => n < b.length && b[n] === boards[0][n])) n++
  return n
}

// Номер для трекера — уникальный между вечерами: начало вечера в секундах и номер раздачи в нём
function handId(s: SavedHand): string {
  return `${Math.floor(s.startedAt / 1000)}${pad(s.number, 4)}`
}

export function handText(saved: SavedHand): string {
  const t = saved.table
  // Чей телефон: у записей до Р-54 — взявший банк без вскрытия (чужим эти карты не приходят)
  // Стол на одном телефоне — карты взявшего без вскрытия видны (#242)
  const hero = t ? (t.me ?? hiddenWinner(saved.hand)) : hiddenOwner(saved.hand)
  const h = handFor(saved.hand, hero)
  const record = h.record
  const seats = record?.seats ?? h.live?.seats ?? []
  const button = record?.button ?? h.live?.button ?? 0
  const log: HandLogEntry[] = record?.log ?? h.live?.log ?? []
  // Прогнали несколько раз (#167): общая часть бордов сдана до олл-ина, остальное — у каждого борда своё
  const runs = record?.runs && record.runs.length > 1 ? record.runs : null
  // Борды игры (#337): сдаются поровну с первой карты — улица открывается у каждого борда своей строкой
  // («*** FIRST FLOP ***», «*** SECOND FLOP ***»), board — первый борд (для счёта открытых карт); это не прогон
  const multi = runs && gameBoards(record) ? runs : null
  const board = multi ? multi[0].board : runs ? runs[0].board.slice(0, commonLength(runs.map((r) => r.board))) : (record?.board ?? [])
  const names = new Map(seats.map((s) => [s.id, s.name]))
  const name = (id: string) => names.get(id) ?? 'Ушёл'

  const rawGame = record?.game.id ?? t?.game ?? 'holdem'
  const game: GameId = isGameId(rawGame) ? rawGame : 'holdem'
  // Своя игра (#224) — её названием. Лимит — из записи раздачи (#421); записи до неё — стола, если игра та же, иначе без лимита
  const ownName = isOwnGameId(rawGame) ? record?.game.name : undefined
  // Стад с bring-in (#403): блайндов нет, лимит — всегда фикс; full — дополнение, первая полная ставка первого круга
  const bringIn = isBringIn(record?.game)
  const full = record && bringIn ? completionOf(log, record.bb) : null
  const oldLimit: Limit = ownName !== undefined && t?.game !== rawGame ? 'nolimit' : (t?.limit ?? (game === 'omaha' ? 'pot' : 'nolimit'))
  const limit: Limit = bringIn ? 'fixed' : (record?.limit ?? oldLimit)
  // Улицы и карт стола к каждой — по описанию игры раздачи; у живых карт — как в холдеме
  const rounds = Array.isArray(record?.game.rounds) && record.game.rounds.length > 0 ? record.game.rounds : null
  const streets: Street[] = rounds ? rounds.map((r) => r.street) : HOLDEM_STREETS
  const boardAt = rounds ? boardAtOf(rounds) : BOARD_AT
  // Игра без общих карт (#391): флопа нет — круги по номерам, и у первого тоже своя строка: «*** FIRST ROUND ***»
  const noBoard = noBoardGame(record?.game)
  // Дро (#400) — круги по обменам, как у покер-румов: «*** DEALING HANDS ***», «*** FIRST DRAW ***»
  const draw = drawsOf(record?.game) > 0
  // Стад (#402) — улицы по числу карт на руках: «*** 3rd STREET ***», под каждой — кому какие карты пришли (dealtLines)
  const stud = studOf(record?.game)
  const studCount = (s: Street) => stud?.counts[streets.indexOf(s)] ?? 0
  const headOf = (s: Street) =>
    stud ? studStreetHead(studCount(s)) : (draw ? drawText(s) : noBoard || s === 'fifth' ? roundText(s) : s).toUpperCase()
  // Блайнды: из записи раздачи; у живых карт — стола, если не турнир (там они растут)
  const blinds = record
    ? { sb: record.sb, bb: record.bb }
    : t && !t.tournament
      ? { sb: t.sb, bb: t.bb }
      : null

  // Хай/лоу (#227) — имя игры, как у покер-румов: «Omaha Hi/Lo» (ровно 2 из руки), иначе «Hold'em Hi/Lo»; без общих
  // карт (#391) это не холдем — название игры и «Hi/Lo»
  const plainName = ownName ?? GAME_NAMES[game]
  const hiLoName = noBoard ? plainName : record?.game.variant?.fromHand === 2 ? 'Omaha' : "Hold'em"
  const gameName = record?.game.hiLo ? `${hiLoName} Hi/Lo` : plainName
  // В скобках — блайнды; у фикс-лимита (#333) — ставки «малая/большая» (BB/2 BB), как у покер-румов: по блайндам
  // трекер прочёл бы лимит вдвое меньше
  const stakes = blinds ? (limit === 'fixed' ? `${blinds.bb}/${2 * blinds.bb}` : `${blinds.sb}/${blinds.bb}`) : null
  const lines: string[] = []
  lines.push(
    `PokerStars Hand #${handId(saved)}: ${gameName} ${LIMIT_NAMES[limit]}${stakes ? ` (${stakes})` : ''} - ${dateText(saved.startedAt)}`,
  )
  lines.push(`Table '${eveningName({ id: saved.evening, code: saved.code, startedAt: saved.startedAt })}' ${t?.maxSeats ?? 9}-max Seat #${button + 1} is the button`)
  seats.forEach((s, i) => lines.push(`Seat ${i + 1}: ${s.name} (${s.chips} in chips)`))

  const left = new Map(seats.map((s) => [s.id, s.chips])) // в стеке сейчас
  const committed = new Map(seats.map((s) => [s.id, 0])) // вложено за раздачу
  const put = (id: string, amount: number) => {
    left.set(id, (left.get(id) ?? 0) - amount)
    committed.set(id, (committed.get(id) ?? 0) + amount)
  }
  const allIn = (on: boolean) => (on ? ' and is all-in' : '')

  for (const e of log) {
    if (e.type !== 'ante') continue
    put(e.playerId, e.bet)
    lines.push(`${name(e.playerId)}: posts the ante ${e.bet}${allIn(e.allIn)}`)
  }

  // Блайнды в журнал ходов не пишутся — по местам от кнопки, как в раздаче: хедз-ап — малый у кнопки.
  // Бомб-пот (#338) — без блайндов: взносы уже выше, строками «posts the ante»; стад с bring-in (#403) — тоже: анте выше,
  // а сам bring-in — первый ход
  const streetBet = new Map<string, number>()
  let max = 0
  let sbIndex = -1
  let bbIndex = -1
  const n = seats.length
  if (blinds && n >= 2 && !record?.bomb && !bringIn) {
    sbIndex = n === 2 ? button : (button + 1) % n
    bbIndex = (sbIndex + 1) % n
    for (const [index, blind, label] of [
      [sbIndex, blinds.sb, 'small blind'],
      [bbIndex, blinds.bb, 'big blind'],
    ] as const) {
      const id = seats[index].id
      const amount = Math.min(blind, left.get(id) ?? 0)
      if (amount <= 0) continue
      put(id, amount)
      streetBet.set(id, amount)
      max = Math.max(max, amount)
      lines.push(`${name(id)}: posts ${label} ${amount}${allIn(left.get(id) === 0)}`)
    }
  }
  // Страддл (#222) и BB вслепую вернувшегося (#323) — записью журнала, после блайндов: ставка круга до первого хода
  for (const e of log) {
    if (e.type !== 'straddle' && e.type !== 'post') continue
    const add = e.bet - (streetBet.get(e.playerId) ?? 0)
    put(e.playerId, add)
    streetBet.set(e.playerId, e.bet)
    max = Math.max(max, e.bet)
    const what = e.type === 'post' ? `big blind ${add}` : `straddle ${e.bet}`
    lines.push(`${name(e.playerId)}: posts ${what}${allIn(e.allIn)}`)
  }

  lines.push(stud ? `*** ${headOf(streets[0])} ***` : draw ? '*** DEALING HANDS ***' : '*** HOLE CARDS ***')
  const mine = hero ? heroCards(saved, hero) : null
  // Стад (#402): что пришло на улице k — «Dealt to Имя [Kd]», по местам. Чужие — только пришедшие открытыми, и после
  // вскрытия: закрытые тогда — в строке shows; свои — все
  const dealtLines = (k: number) => {
    if (!stud) return
    for (const s of seats) {
      const own = s.id === hero && mine !== null
      const got = (own ? mine : (record?.shown[s.id] ?? [])).filter(
        (c, i): c is Card => c !== null && i >= (stud.counts[k - 1] ?? 0) && i < stud.counts[k] && (own || stud.up.includes(i)),
      )
      if (got.length > 0) lines.push(`Dealt to ${s.name} ${cardsText(got)}`)
    }
  }
  dealtLines(0)
  // Сбросы (#389): свои карты раздачи (mine) — оставшиеся, а сдали и сброшенные. Сами карты в записи — только свои.
  // Обмены (#400): mine — последние карты, а сдали — те, что были до первого обмена
  const discards = record?.discards ?? []
  const own = discards.filter((d) => d.playerId === hero)
  if (hero && mine && !stud) {
    const gone = own.flatMap((d) => d.cards ?? []).filter((c) => !mine.includes(c))
    lines.push(`Dealt to ${name(hero)} ${cardsText(draw ? firstDrawCards(mine, own) : [...mine, ...gone])}`)
  }
  // Карта стола с руками (#331, «Куршевель») — открыта до первых торгов: строкой до ходов первого круга
  const preBoard = boardAt[streets[0]] ?? 0
  if (preBoard > 0 && board.length >= preBoard) {
    if (multi) multi.forEach((run, b) => lines.push(`${RUN_ORDINALS[b]} board dealt with hole cards ${cardsText(run.board.slice(0, preBoard))}`))
    else lines.push(`Board dealt with hole cards ${cardsText(board.slice(0, preBoard))}`)
  }
  // Первый круг без общих карт (#391) — своей строкой; в бомб-поте торгов на нём нет — сразу второй
  if (noBoard && !draw && !stud && !record?.bomb) lines.push(`*** ${headOf(streets[0])} ***`)

  let street = 0 // индекс в streets
  const folded = new Map<string, Street>()
  // Улица стола: «*** FLOP *** [Ah Kd 2c]», дальше — прежние карты и новые: «*** TURN *** [Ah Kd 2c] [7s]».
  // Круг без новых карт (Р-124) — только прежние, без пустых скобок: «*** TURN *** [Ah Kd 2c]»
  const streetLine = (head: string, s: Street, cards: Card[]) => {
    const at = boardAt[s]
    const before = boardAt[streets[streets.indexOf(s) - 1]] ?? 0
    if (cards.length < at || at === 0) return `*** ${head} ***`
    if (before === 0 || before === at) return `*** ${head} *** ${cardsText(cards.slice(0, at))}`
    return `*** ${head} *** ${cardsText(cards.slice(0, before))} ${cardsText(cards.slice(before, at))}`
  }
  // Сброс (#389) — после ходов улицы, за которой сбрасывали: «Имя: discards 1 card», свой — с картами: «… [7c]».
  // Обмен (#400) — под строкой своего круга, до ходов; не менял — «Имя: stands pat»
  const discardLines = (after: Street) => {
    for (const d of discards) {
      if (d.street !== after) continue
      if (d.count === 0) lines.push(`${name(d.playerId)}: stands pat`)
      else lines.push(`${name(d.playerId)}: discards ${d.count} ${d.count === 1 ? 'card' : 'cards'}${d.cards ? ` ${cardsText(d.cards)}` : ''}`)
    }
  }
  const nextStreet = () => {
    if (!draw) discardLines(streets[street])
    street++
    streetBet.clear()
    max = 0
    const s = streets[street]
    if (multi) multi.forEach((run, b) => lines.push(streetLine(`${RUN_ORDINALS[b]} ${headOf(s)}`, s, run.board)))
    else lines.push(streetLine(headOf(s), s, board))
    if (draw) discardLines(streets[street - 1])
    dealtLines(street)
  }

  for (const e of log) {
    if (e.type === 'ante' || e.type === 'straddle' || e.type === 'post') continue
    while (street < streets.indexOf(e.street)) nextStreet()
    const who = name(e.playerId)
    const before = streetBet.get(e.playerId) ?? 0
    const add = Math.max(0, e.bet - before)
    if (e.type === 'fold') {
      folded.set(e.playerId, streets[street])
      lines.push(`${who}: folds`)
      continue
    }
    if (e.type === 'check') lines.push(`${who}: checks`)
    else if (e.type === 'bringin') {
      lines.push(`${who}: brings in for ${e.bet}${allIn(e.allIn)}`)
      // Вышел коротким — уравнивать остальным всё равно полный
      if (record) max = bringInSize(record.sb, record.bb)
    } else if (e === full && max > 0) lines.push(`${who}: completes to ${e.bet}${allIn(e.allIn)}`)
    else if (e.type === 'call' || e.bet <= max) lines.push(`${who}: calls ${add}${allIn(e.allIn)}`)
    else if (max === 0) lines.push(`${who}: bets ${e.bet}${allIn(e.allIn)}`)
    else lines.push(`${who}: raises ${e.bet - max} to ${e.bet}${allIn(e.allIn)}`)
    if (add > 0) put(e.playerId, add)
    streetBet.set(e.playerId, Math.max(before, e.bet))
    max = Math.max(max, e.bet)
  }
  // Ва-банк до ривера — остальные улицы открываются без ходов; круг без новых карт (Р-124) — если до него дошли:
  // карты дальше или вскрытие (у прогонов — карты дальше на первом борде)
  const reached = Object.keys(record?.hands ?? {}).length > 0 ? streets.length : street
  const opened = runs ? runs[0].board.length : board.length
  while (street < streets.length - 1 && board.length >= boardAt[streets[street + 1]] && streetOpen(streets, boardAt, street + 1, opened, reached)) {
    nextStreet()
  }
  // После последней открытой улицы сброса обычно нет; прогнали несколько раз — он до строк бордов
  if (!draw) discardLines(streets[street])
  // Прогнали несколько раз — оставшиеся улицы каждого борда, как у покер-румов: «*** FIRST FLOP ***», «*** SECOND TURN ***»;
  // круг без новых карт — общий для бордов, отдельной строкой у каждого не пишется. Борды игры (#337) уже открыты
  // каждый своей строкой (nextStreet)
  if (!multi) runs?.forEach((run, b) => {
    for (let k = street + 1; k < streets.length; k++) {
      const s = streets[k]
      if (run.board.length < boardAt[s]) break
      if (noNewCards(streets, boardAt, k)) continue
      lines.push(streetLine(`${RUN_ORDINALS[b]} ${headOf(s)}`, s, run.board))
    }
  })

  // Непокрытая ставка вернулась: вложено больше, чем во всех банках, — у вложившего больше всех
  const total = h.pots.reduce((sum, p) => sum + p.amount, 0)
  const returned = [...committed.values()].reduce((a, b) => a + b, 0) - total
  if (returned > 0 && n > 0) {
    const top = seats.reduce((a, b) => ((committed.get(b.id) ?? 0) > (committed.get(a.id) ?? 0) ? b : a))
    lines.push(`Uncalled bet (${returned}) returned to ${top.name}`)
  }

  const named = record?.hands ?? {}
  // Бордов у бадуги (#394) не бывает — названия рук бордов (runs) остаются как есть
  const hands = record?.game.variant?.lowball === 'badugi' ? Object.fromEntries(Object.entries(named).map(([id, name]) => [id, badugiText(name)])) : named
  const shown = record?.shown ?? {}
  const shownOf = (id: string) => (shown[id] ?? []).filter((c): c is Card => c !== null)
  // Сбросил без показа на вскрытии (#279), пока не показал все: «mucks hand», как у покер-румов; у себя в итоге — свои карты
  const open = (id: string) => (shown[id]?.length ?? 0) > 0 && shownOf(id).length === shown[id].length
  const mucked = new Set((record?.mucked ?? []).filter((id) => !open(id)))
  const atShowdown = seats.filter((s) => hands[s.id] !== undefined && !mucked.has(s.id))
  // Хай/лоу (#227) — рука с лоу: «(Тройка, короли · лоу 7-4-3-2-A)»
  // Борды игры (#337) без вскрытия (взял пасом) — без строк вскрытия
  if (runs && (!multi || atShowdown.length > 0 || mucked.size > 0)) {
    runs.forEach((run, b) => {
      lines.push(`*** ${RUN_ORDINALS[b]} SHOW DOWN ***`)
      for (const s of atShowdown) {
        lines.push(`${s.name}: shows ${cardsText(shownOf(s.id))} (${withLow(run.hands[s.id] ?? hands[s.id], run.lows?.[s.id])})`)
      }
      for (const s of seats) if (mucked.has(s.id)) lines.push(`${s.name}: mucks hand`)
    })
  } else if (atShowdown.length > 0) {
    lines.push('*** SHOW DOWN ***')
    for (const s of atShowdown) lines.push(`${s.name}: shows ${cardsText(shownOf(s.id))} (${withLow(hands[s.id], record?.lows?.[s.id])})`)
    for (const s of seats) if (mucked.has(s.id)) lines.push(`${s.name}: mucks hand`)
  }
  for (const s of seats) {
    const won = h.payouts[s.id] ?? 0
    if (won > 0) lines.push(`${s.name} collected ${won} from pot`)
  }
  // «Показать» после банка без вскрытия — видно всем; карты стада, пришедшие открытыми (#402), — не показ
  for (const s of seats) {
    if ((hands[s.id] === undefined || mucked.has(s.id)) && showedOwn(record, s.id)) lines.push(`${s.name}: shows ${cardsText(shownOf(s.id))}`)
  }

  lines.push('*** SUMMARY ***')
  lines.push(`Total pot ${total} | Rake 0`)
  if (runs) {
    // Борды игры (#337) — не прогон: без «Hand was run twice»
    if (!multi) lines.push(`Hand was run ${RUN_TIMES[runs.length] ?? `${runs.length} times`}`)
    runs.forEach((run, b) => lines.push(`${RUN_ORDINALS[b]} Board ${cardsText(run.board)}`))
  } else if (board.length > 0) lines.push(`Board ${cardsText(board)}`)
  seats.forEach((s, i) => {
    const tags = `${i === button ? ' (button)' : ''}${i === sbIndex ? ' (small blind)' : i === bbIndex ? ' (big blind)' : ''}`
    const won = h.payouts[s.id] ?? 0
    const fold = folded.get(s.id)
    const result = fold
      ? draw
        ? drawFold(fold)
        : stud
          ? `folded on the ${studStreetText(studCount(fold))}`
          : noBoard
            ? `folded on the ${roundText(fold)}`
            : FOLDED[fold]
      : mucked.has(s.id)
        ? `mucked${s.id === hero && mine ? ` ${cardsText(mine)}` : ''}`
        : hands[s.id] !== undefined
        ? won > 0
          ? `showed ${cardsText(shownOf(s.id))} and won (${won})${runs ? '' : ` with ${hands[s.id]}`}`
          : `showed ${cardsText(shownOf(s.id))} and lost${runs ? '' : ` with ${hands[s.id]}`}`
        : won > 0
          ? `collected (${won})`
          : 'mucked'
    lines.push(`Seat ${i + 1}: ${s.name}${tags} ${result}`)
  })
  return lines.join('\n')
}

// Свои карты: что видел телефон в раздаче, иначе — из записи (взял без вскрытия или вскрылся); после сброса — оставшиеся;
// дро (#400) — последние, стад (#402) — все, что пришли: их знает запись
export function heroCards(saved: SavedHand, hero: string): Card[] | null {
  const last = lastOwnCards(saved.hand.record, hero)
  if (last) return last
  if (saved.mine && saved.mine.length > 0) return saved.mine
  const record = saved.hand.record
  const closed = hiddenOf(record)[hero]
  if (closed) return closed
  const shown = record?.shown[hero]
  return shown && shown.length > 0 && shown.every((c) => c !== null) ? (shown as Card[]) : null
}
