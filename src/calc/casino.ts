import { playerByName, type CasinoRound, type Game, type Player, type Regular } from '../model'
import { balance, playerTotals, type Balance, type PlayerTotal } from './totals'
import { kopeckTransfers, transfers, type Payment } from './transfers'

// Раунд из текста: у каждого имени — сумма в копейках (имя дважды — сложено), порядок — первого появления
export type ParsedRound = {
  amounts: { name: string; kopecks: number }[]
  sum: number // копеек; не 0 — раунд не сходится
  bad: string[] // строки, которые не разобраны
}

// «Эрик, Артём +150», «Эдик 550», «Арман, Аскар -250», «Эдик 1 000,50 ₽»: имена через запятую, затем число в рублях
const LINE = /^(.+?)\s+([+\-−–]?)\s*(\d{1,3}(?:[  ]\d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(?:₽|руб\.?|р\.?)?$/i

// Строки раунда: каждый названный получает число строки; без знака — плюс; пустые строки пропускаются
export function parseRound(text: string): ParsedRound {
  const sums = new Map<string, number>()
  const bad: string[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line === '') continue
    const m = LINE.exec(line)
    const names = m
      ? m[1]
          .split(',')
          .map((n) => n.trim().replace(/:$/, '').trim())
          .filter((n) => n !== '')
      : []
    const rub = m ? Number(m[3].replace(/[  ]/g, '')) : 0
    const kop = m?.[4] ? Number(m[4].padEnd(2, '0')) : 0
    const kopecks = (rub * 100 + kop) * (m && m[2] !== '' && m[2] !== '+' ? -1 : 1)
    if (names.length === 0 || kopecks === 0 || !Number.isSafeInteger(kopecks)) {
      bad.push(line)
      continue
    }
    for (const name of names) sums.set(name, (sums.get(name) ?? 0) + kopecks)
  }
  const amounts = [...sums].map(([name, kopecks]) => ({ name, kopecks }))
  return { amounts, sum: amounts.reduce((s, a) => s + a.kopecks, 0), bad }
}

// Имя, которое в игре носят несколько участников, и как назвать каждого в строке раунда (Р-170)
export type SharedName = { name: string; labels: string[] }

// Как в строке раунда назвать участника. ids — имя или подпись → участник; shared — имена тёзок: само такое имя
// ни на кого не указывает, у каждого своя подпись «Саша (1)», «Саша (2)» — по порядку в игре.
// Подпись — только для ввода; занята чьим-то именем — номер пропускается
function roundNames(players: Player[]): { ids: Map<string, string>; shared: SharedName[] } {
  const byName = new Map<string, Player[]>()
  for (const p of players) byName.set(p.name, [...(byName.get(p.name) ?? []), p])
  const ids = new Map<string, string>()
  const shared: SharedName[] = []
  for (const [name, same] of byName) {
    if (same.length === 1) {
      ids.set(name, same[0].id)
      continue
    }
    let n = 0
    const labels = same.map((p) => {
      do n++
      while (byName.has(`${name} (${n})`))
      const label = `${name} (${n})`
      ids.set(label, p.id)
      return label
    })
    shared.push({ name, labels })
  }
  return { ids, shared }
}

// Тёзки игры — для подписей рядом с полем раунда
export function sharedNames(players: Player[]): SharedName[] {
  return roundNames(players).shared
}

// Имена раунда, которые носят несколько участников, — кому деньги, неясно: раунд с ними не добавить
export function unclearNames(round: ParsedRound, players: Player[]): SharedName[] {
  const named = new Set(round.amounts.map((a) => a.name))
  return sharedNames(players).filter((s) => named.has(s.name))
}

// Имена раунда, которых нет среди участников, — станут участниками только казино
export function newNames(round: ParsedRound, players: Player[]): string[] {
  const { ids, shared } = roundNames(players)
  return round.amounts.map((a) => a.name).filter((n) => !ids.has(n) && !shared.some((s) => s.name === n))
}

// Раунд, введённый строками, — в игру: новые имена — участниками (связь с постоянным по имени, Р-12), без покерных
// записей. Имя тёзок (unclearNames) — ошибка: участник не угадывается
export function addRound(game: Game, round: ParsedRound, regulars: Regular[], makeId: () => string, now: string): Game {
  const unclear = unclearNames(round, game.players)
  if (unclear.length > 0) throw new Error(`Неясно, кто в раунде: ${unclear.map((s) => s.name).join(', ')}`)
  const { ids } = roundNames(game.players)
  const players = [...game.players]
  const amounts = round.amounts
    .filter((a) => a.kopecks !== 0)
    .map((a) => {
      let playerId = ids.get(a.name)
      if (playerId === undefined) {
        const p = playerByName(a.name, regulars, makeId())
        players.push(p)
        playerId = p.id
      }
      return { playerId, kopecks: a.kopecks }
    })
  return addAmounts({ ...game, players }, amounts, makeId, now)
}

// Раунд по участникам — в игру; доли, сложившиеся в ноль, не пишутся. Участника нет в игре — ошибка: его деньги
// пропали бы из итога
export function addAmounts(game: Game, amounts: CasinoRound['amounts'], makeId: () => string, now: string): Game {
  const own = amounts.filter((a) => a.kopecks !== 0)
  if (own.some((a) => !game.players.some((p) => p.id === a.playerId))) throw new Error('Участника раунда нет в игре')
  const next: CasinoRound = { id: makeId(), amounts: own, at: now }
  return { ...game, casino: [...(game.casino ?? []), next] }
}

export function roundSum(round: CasinoRound): number {
  return round.amounts.reduce((s, a) => s + a.kopecks, 0)
}

// Три итога участника (Р-13), в копейках
export type PlayerResult = {
  playerId: string
  poker: PlayerTotal // покер — как без казино
  casino: number // сумма долей по раундам
  kopecks: number // итого: покер + казино
  inPoker: boolean // есть покерные записи
  inCasino: boolean // есть в раундах
}

export type GameResult = {
  players: PlayerResult[] // в порядке участников
  balance: Balance // покер
  hasCasino: boolean // есть раунды
  casinoOk: boolean // все раунды в ноль
  ok: boolean // игра сходится: покер и казино
  transfers: Payment[] // не сходится — пусто
}

// Итоги и переводы игры. Без казино — переводы в фишках, как были (Р-03);
// с казино — по «итого» в копейках
export function gameResult(game: Game): GameResult {
  const rounds = game.casino ?? []
  const totals = playerTotals(game.players, game.entries, game.rate)
  const casino = new Map<string, number>()
  for (const r of rounds) for (const a of r.amounts) casino.set(a.playerId, (casino.get(a.playerId) ?? 0) + a.kopecks)
  const inPoker = new Set(game.entries.map((e) => e.playerId))
  const players = totals.map((t) => {
    const c = casino.get(t.playerId) ?? 0
    return {
      playerId: t.playerId,
      poker: t,
      casino: c,
      kopecks: t.kopecks + c,
      inPoker: inPoker.has(t.playerId),
      inCasino: casino.has(t.playerId),
    }
  })
  const b = balance(totals)
  const hasCasino = rounds.length > 0
  const casinoOk = rounds.every((r) => roundSum(r) === 0)
  const ok = b.ok && casinoOk
  const list = !ok ? [] : hasCasino ? kopeckTransfers(players) : transfers(totals, game.rate)
  return { players, balance: b, hasCasino, casinoOk, ok, transfers: list }
}
