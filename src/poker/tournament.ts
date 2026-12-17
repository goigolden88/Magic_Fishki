// Турнир (#78, Р-28): уровни блайндов по времени, анте уровня, места выбывших, призы.
// Чистые функции: время — параметром now. Уровень считается от времени старта и пауз,
// а не от нажатий: ведущий может быть вне сети, телефон — в фоне. Стол — table.ts
import type { TableState } from './table'

export type BlindScheme = 'classic' | 'percent'

export type TournamentSettings = {
  buyIn: number // бай-ин, целые рубли: в «Фишки» он пишется фишками по курсу 1 ₽ за фишку
  scheme: BlindScheme // «классика» — шкала CLASSIC_STEPS, «проценты» — рост на growthPct за уровень
  growthPct: number // рост блайндов за уровень, % (для «процентов»)
  levelMinutes: number // минут на уровень
  antePct: number // анте — % от большого блайнда уровня; 0 — без анте
  rebuyLevels: number // ребай — до конца этого уровня; 0 — без ребая
  // Поздняя регистрация (#312) — новый игрок садится до конца этого уровня; 0 — без неё.
  // У столов и быстрых комнат до неё поля нет — 0
  lateRegLevels?: number
  prizes: number[] | null // проценты по местам, сумма 100; null — по числу игроков (defaultPrizes)
  // Перерыв по расписанию (#357, Р-129): каждые every минут игры — перерыв на minutes минут. Нет поля — без него
  // (у столов и быстрых комнат до него поля нет)
  breaks?: BreakSettings
  // Аддон (#358, Р-129): в «Перерыв» каждый с фишками один раз докупает chips фишек за price рублей, деньги — в фонд.
  // Нет поля — без аддона (у столов и быстрых комнат до него поля нет)
  addon?: AddonSettings
}

export type BreakSettings = { every: number; minutes: number }

export type AddonSettings = { price: number; chips: number }

export type Level = { sb: number; bb: number; ante: number }

// Выбывший: номер раздачи (у ушедшего — сколько их было) и стек до неё — для мест при одновременном вылете
export type Bust = { playerId: string; hand: number; chips: number }

export type TournamentState = {
  startedAt: number // «Начать турнир»
  pausedAt: number | null // часы стоят с этого момента («Перерыв»)
  pausedMs: number // сколько стояли раньше
  entrants: string[] // кто играл с начала — по местам за столом
  prizes: number[] // проценты по местам, заданы при старте
  out: Bust[] // выбывшие по порядку: позже выбыл — выше место
  // Турнир окончен: остался один с фишками и ребай закрыт, или ведущий нажал «Закончить турнир» (#94)
  endedAt: number | null
  // Перерыв по расписанию (#357): сколько их уже началось (нет поля — 0) и, пока идёт, — до какого мгновения
  // (нет поля или null — не идёт). У столов до него полей нет
  breaks?: number
  breakUntil?: number | null
  // Сделка (#359, Р-129): оставшиеся с фишками поделили призы поровну — турнир окончен в at. Нет поля — сделки
  // не было (у столов до неё его нет)
  deal?: Deal
}

// Сделка: players — с фишками, по стеку сверху (как standings); amounts — их доли, ₽, тем же порядком
export type Deal = { at: number; players: string[]; amounts: number[] }

export const LEVEL_COUNT = 20 // уровней в расписании; после последнего блайнды не растут

// «Классика»: большой блайнд уровня — стартовый, умноженный на шаг шкалы
export const CLASSIC_STEPS = [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120]

// Призы по умолчанию: от стольких игроков — такие проценты по местам
export const PRIZE_RULES: { from: number; prizes: number[] }[] = [
  { from: 1, prizes: [100] },
  { from: 5, prizes: [65, 35] },
  { from: 8, prizes: [50, 30, 20] },
]

export const LEVEL_MIN_MINUTES = 1
export const LEVEL_MAX_MINUTES = 120
export const GROWTH_MIN_PCT = 1
export const GROWTH_MAX_PCT = 200
export const ANTE_MAX_PCT = 100
export const MAX_PRIZE_PLACES = 10 // один стол — до 10 мест
export const BREAK_EVERY_MIN = 10 // перерыв по расписанию — каждые 10…240 минут игры
export const BREAK_EVERY_MAX = 240
export const BREAK_MIN_MINUTES = 1 // длиной 1…60 минут
export const BREAK_MAX_MINUTES = 60
export const BREAK_MORE_MS = 5 * 60_000 // «+5 минут» ведущего

export const DEFAULT_TOURNAMENT: TournamentSettings = {
  buyIn: 1000,
  scheme: 'classic',
  growthPct: 50,
  levelMinutes: 15,
  antePct: 0,
  rebuyLevels: 0,
  lateRegLevels: 0,
  prizes: null,
}

export function defaultPrizes(players: number): number[] {
  let prizes = PRIZE_RULES[0].prizes
  for (const r of PRIZE_RULES) if (players >= r.from) prizes = r.prizes
  return [...prizes]
}

// Расписание: LEVEL_COUNT уровней от стартовых блайндов стола
export function buildLevels(t: TournamentSettings, sb: number, bb: number): Level[] {
  const levels: Level[] = []
  for (let i = 0; i < LEVEL_COUNT; i++) {
    const k = t.scheme === 'classic' ? CLASSIC_STEPS[i] : (1 + t.growthPct / 100) ** i
    const big = Math.max(1, Math.round(bb * k))
    const small = Math.min(big, Math.max(1, Math.round(sb * k)))
    levels.push({ sb: small, bb: big, ante: Math.round((big * t.antePct) / 100) })
  }
  return levels
}

// Уровень по часам (номер с нуля) и сколько мс до следующего; последний — null.
// Часы стоят на паузе: от старта — минус все паузы, идущая — до её начала
export function clockAt(t: TournamentSettings, clock: TournamentState, now: number): { index: number; msLeft: number | null } {
  const levelMs = t.levelMinutes * 60_000
  const elapsed = elapsedMs(clock, now)
  const index = Math.min(Math.floor(elapsed / levelMs), LEVEL_COUNT - 1)
  return { index, msLeft: index === LEVEL_COUNT - 1 ? null : (index + 1) * levelMs - elapsed }
}

// Часы встали («Перерыв») и пошли снова («Продолжить»)
export function pauseClock(clock: TournamentState, now: number): void {
  if (clock.pausedAt === null) clock.pausedAt = now
}

export function resumeClock(clock: TournamentState, now: number): void {
  if (clock.pausedAt === null) return
  clock.pausedMs += now - clock.pausedAt
  clock.pausedAt = null
}

// Ребай открыт: уровень по часам — не дальше rebuyLevels
export function rebuyOpen(t: TournamentSettings, clock: TournamentState, now: number): boolean {
  return clock.endedAt === null && clockAt(t, clock, now).index < t.rebuyLevels
}

// Поздняя регистрация (#312) — до конца уровня lateRegLevels; нет поля — 0, без неё
export function lateRegLevels(t: TournamentSettings): number {
  return t.lateRegLevels ?? 0
}

// Поздняя регистрация открыта: турнир не окончен, уровень по часам — не дальше lateRegLevels
export function lateRegOpen(t: TournamentSettings, clock: TournamentState, now: number): boolean {
  return clock.endedAt === null && clockAt(t, clock, now).index < lateRegLevels(t)
}

// Сколько мс ребай ещё открыт по часам (на «Перерыве» не убывает). Без ребая или ребай до конца
// последнего уровня — он не кончается — null
export function rebuyLeft(t: TournamentSettings, clock: TournamentState, now: number): number | null {
  const end = rebuyEndMs(t)
  return end === null ? null : Math.max(0, end - elapsedMs(clock, now))
}

// Когда ребай закроется по часам — срок будильника сервера (#94); часы стоят или не закроется — null
export function rebuyClosesAt(t: TournamentSettings, clock: TournamentState): number | null {
  const end = rebuyEndMs(t)
  return end === null || clock.pausedAt !== null ? null : clock.startedAt + clock.pausedMs + end
}

// Ребай закрывается в конце уровня rebuyLevels — столько мс игры от старта
function rebuyEndMs(t: TournamentSettings): number | null {
  return t.rebuyLevels > 0 && t.rebuyLevels < LEVEL_COUNT ? t.rebuyLevels * t.levelMinutes * 60_000 : null
}

// Перерыв по расписанию (#357): когда начнётся следующий — после (breaks + 1) × every минут игры, тех же, что
// у уровней: ручной перерыв и перерыв по расписанию сдвигают его. Без перерывов, часы стоят или турнир окончен — null
export function nextBreakAt(t: TournamentSettings, clock: TournamentState): number | null {
  if (!t.breaks || clock.pausedAt !== null || clock.endedAt !== null) return null
  return clock.startedAt + clock.pausedMs + ((clock.breaks ?? 0) + 1) * t.breaks.every * 60_000
}

// Сколько мс до следующего перерыва по расписанию, пока часы идут; иначе null
export function breakLeft(t: TournamentSettings, clock: TournamentState, now: number): number | null {
  const at = nextBreakAt(t, clock)
  return at === null ? null : Math.max(0, at - now)
}

// Идёт перерыв по расписанию — до этого мгновения; нет — null
export function breakUntil(clock: TournamentState): number | null {
  return typeof clock.breakUntil === 'number' ? clock.breakUntil : null
}

// Перерыв по расписанию начался: часы стоят, до конца — minutes минут. Номер — по минутам игры: телефон проспал
// несколько сроков — один перерыв, а не подряд
export function beginBreak(t: TournamentSettings, clock: TournamentState, now: number): void {
  if (!t.breaks) return
  const passed = Math.floor(elapsedMs(clock, now) / (t.breaks.every * 60_000))
  clock.breaks = Math.max((clock.breaks ?? 0) + 1, passed)
  clock.breakUntil = now + t.breaks.minutes * 60_000
  pauseClock(clock, now)
}

// Мс игры от старта: часы стоят на паузе — минус все паузы, идущая — до её начала
function elapsedMs(clock: TournamentState, now: number): number {
  return Math.max(0, (clock.pausedAt ?? now) - clock.startedAt - clock.pausedMs)
}

// Выбывшие в одной раздаче: в журнал по возрастанию стека до неё — у кого было больше, тот выше
export function addBusts(clock: TournamentState, busts: Bust[]): void {
  clock.out.push(...[...busts].sort((a, b) => a.chips - b.chips))
}

export type Standing = { playerId: string; place: number; out: boolean }

// Места: в игре — по стеку сверху, затем выбывшие — выбывший позже выше
export function standings(table: TableState): Standing[] {
  const clock = table.tournament
  const out = clock?.out ?? []
  const outIds = new Set(out.map((b) => b.playerId))
  const alive = table.players
    .filter((p) => !outIds.has(p.id))
    .sort((a, b) => b.chips - a.chips || a.seat - b.seat)
    .map((p) => ({ playerId: p.id, out: false }))
  const busted = [...out].reverse().map((b) => ({ playerId: b.playerId, out: true }))
  return [...alive, ...busted].map((s, i) => ({ ...s, place: i + 1 }))
}

// Призы в рублях по местам; не делится ровно — остаток первому месту
export function prizeAmounts(pool: number, prizes: number[]): number[] {
  const amounts = prizes.map((p) => Math.floor((pool * p) / 100))
  if (amounts.length > 0) amounts[0] += pool - amounts.reduce((sum, a) => sum + a, 0)
  return amounts
}

// Доли сделки по столу сейчас (#359, Р-129): k с фишками (по standings — по стеку сверху) делят поровну сумму
// призов мест 1…k (призовых мест меньше k — весь фонд); рубль, что не делится, — по одному сверху по стеку.
// Турнир не начат или с фишками меньше двоих — null
export function dealShares(table: TableState): { players: string[]; amounts: number[] } | null {
  const t = table.settings.tournament
  const clock = table.tournament
  if (!t || !clock) return null
  const players = standings(table)
    .filter((s) => !s.out)
    .map((s) => s.playerId)
  const k = players.length
  if (k < 2) return null
  const sum = prizeAmounts(prizePool(table, t), clock.prizes)
    .slice(0, k)
    .reduce((a, b) => a + b, 0)
  const base = Math.floor(sum / k)
  const rest = sum - base * k
  return { players, amounts: players.map((_, i) => base + (i < rest ? 1 : 0)) }
}

// Приз по местам, ₽ (#359) — по порядку standings; одна на итог, учёт и экран. Была сделка — участникам их доли,
// выбывшим — призы их мест, как без сделки; без неё — призы мест. Турнир не начат — []
export function payouts(table: TableState): number[] {
  const t = table.settings.tournament
  const clock = table.tournament
  if (!t || !clock) return []
  const prizes = prizeAmounts(prizePool(table, t), clock.prizes)
  const deal = clock.deal
  return standings(table).map((s, i) => {
    const k = deal ? deal.players.indexOf(s.playerId) : -1
    return deal && k !== -1 ? deal.amounts[k] : (prizes[i] ?? 0)
  })
}

// Бай-инов у игрока: вход и ребаи (ребай турнира — запись rebuy в журнале фишек). Аддон — не бай-ин: он в paid
export function buyIns(table: TableState, playerId: string): number {
  const entered = table.tournament?.entrants.includes(playerId) ? 1 : 0
  return entered + table.chipLog.filter((e) => e.kind === 'rebuy' && e.playerId === playerId).length
}

// Аддон (#358): игрок его уже брал — запись addon в журнале фишек
export function addonTaken(table: TableState, playerId: string): boolean {
  return table.chipLog.some((e) => e.kind === 'addon' && e.playerId === playerId)
}

// Аддоны, ₽: цены из журнала фишек — всех игроков или одного
function addonsPaid(table: TableState, playerId?: string): number {
  let sum = 0
  for (const e of table.chipLog) if (e.kind === 'addon' && (playerId === undefined || e.playerId === playerId)) sum += e.price
  return sum
}

// Сколько заплатил игрок, ₽ (#358): бай-ины входа и ребаев плюс цена его аддона
export function paid(table: TableState, t: TournamentSettings, playerId: string): number {
  return buyIns(table, playerId) * t.buyIn + addonsPaid(table, playerId)
}

// Призовой фонд, ₽: все бай-ины и аддоны; до старта — по одному бай-ину с каждого за столом
export function prizePool(table: TableState, t: TournamentSettings): number {
  const clock = table.tournament
  if (!clock) return table.players.length * t.buyIn
  const rebuys = table.chipLog.filter((e) => e.kind === 'rebuy').length
  return (clock.entrants.length + rebuys) * t.buyIn + addonsPaid(table)
}

export function prizesError(prizes: unknown): string | null {
  if (
    !Array.isArray(prizes) ||
    prizes.length === 0 ||
    prizes.length > MAX_PRIZE_PLACES ||
    !prizes.every((p) => Number.isInteger(p) && p > 0)
  ) {
    return `Призы — от 1 до ${MAX_PRIZE_PLACES} мест, проценты — целые больше нуля`
  }
  const sum = (prizes as number[]).reduce((a, b) => a + b, 0)
  return sum === 100 ? null : `Проценты призов в сумме — 100, сейчас ${sum}`
}

export function tournamentError(t: unknown): string | null {
  if (!isRecord(t)) return 'Нет настроек турнира'
  if (!isPositiveInt(t.buyIn)) return 'Бай-ин — целое число рублей больше нуля'
  if (t.scheme !== 'classic' && t.scheme !== 'percent') return 'Шкала уровней — классика или проценты'
  if (!isIntIn(t.growthPct, GROWTH_MIN_PCT, GROWTH_MAX_PCT)) {
    return `Рост блайндов — от ${GROWTH_MIN_PCT} до ${GROWTH_MAX_PCT} % за уровень`
  }
  if (!isIntIn(t.levelMinutes, LEVEL_MIN_MINUTES, LEVEL_MAX_MINUTES)) {
    return `Уровень — от ${LEVEL_MIN_MINUTES} до ${LEVEL_MAX_MINUTES} минут`
  }
  if (!isIntIn(t.antePct, 0, ANTE_MAX_PCT)) return `Анте — от 0 до ${ANTE_MAX_PCT} % большого блайнда`
  if (!isIntIn(t.rebuyLevels, 0, LEVEL_COUNT)) return `Ребай — до конца уровня от 1 до ${LEVEL_COUNT} или без ребая`
  if (t.lateRegLevels !== undefined && !isIntIn(t.lateRegLevels, 0, LEVEL_COUNT)) {
    return `Поздняя регистрация — до конца уровня от 1 до ${LEVEL_COUNT} или без неё`
  }
  if (t.breaks !== undefined && !breaksOk(t.breaks)) {
    return `Перерыв — каждые ${BREAK_EVERY_MIN}–${BREAK_EVERY_MAX} минут игры, длиной ${BREAK_MIN_MINUTES}–${BREAK_MAX_MINUTES} минут`
  }
  if (t.addon !== undefined && !addonOk(t.addon)) return ADDON_ERROR
  if (t.prizes !== null) return prizesError(t.prizes)
  return null
}

export const ADDON_ERROR = 'Аддон — цена в рублях и фишки — целые больше нуля'

function breaksOk(b: unknown): boolean {
  return isRecord(b) && isIntIn(b.every, BREAK_EVERY_MIN, BREAK_EVERY_MAX) && isIntIn(b.minutes, BREAK_MIN_MINUTES, BREAK_MAX_MINUTES)
}

function addonOk(a: unknown): boolean {
  return isRecord(a) && isPositiveInt(a.price) && isPositiveInt(a.chips)
}

function isIntIn(x: unknown, min: number, max: number): boolean {
  return typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max
}

function isPositiveInt(x: unknown): x is number {
  return typeof x === 'number' && Number.isInteger(x) && x > 0
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
