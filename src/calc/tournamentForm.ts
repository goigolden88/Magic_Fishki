// Форма «Кэш» / «Турнир» (#78): у новой комнаты и у стола на одном телефоне. Поля — строками,
// как их набрал ведущий; в настройки стола — после разбора, проверка — та же, что у стола
import type { Settings, TableFormat } from '../poker/table'
import {
  DEFAULT_TOURNAMENT,
  defaultPrizes,
  lateRegLevels,
  PRIZE_RULES,
  prizesError,
  tournamentError,
  type BlindScheme,
  type BreakSettings,
  type Level,
  type TournamentSettings,
} from '../poker/tournament'
import { formatNumber } from './format'

// Перерыв по расписанию в форме сначала (#357, Р-129): каждые 60 минут игры на 5 минут
export const BREAK_FORM_DEFAULT: BreakSettings = { every: 60, minutes: 5 }

export type TournamentForm = {
  format: TableFormat
  ante: string // кэш: анте, фишек; пусто — 0
  straddle: StraddleChoice // кэш: страддл (#222, #377) — нет, обязательный или по желанию
  restraddle: boolean // кэш: рестраддл (#378) — галочка под страддлом; при «Нет» не действует
  buyIn: string // ₽
  scheme: BlindScheme
  growth: string // % за уровень — для «процентов»
  minutes: string
  antePct: string // % от большого блайнда; пусто — 0
  rebuy: boolean
  rebuyLevels: string // ребай — до конца уровня
  lateReg: boolean // поздняя регистрация (#312)
  lateRegLevels: string // поздняя регистрация — до конца уровня
  breaks: boolean // перерыв по расписанию (#357)
  breakEvery: string // каждые столько минут игры
  breakMinutes: string // длина перерыва, минут
  addon: boolean // аддон (#358) — разовая докупка в перерыв
  addonPrice: string // ₽; включили — сначала бай-ин (withAddon)
  addonChips: string // фишек за аддон; включили — сначала стартовый стек
  prizesOwn: boolean // свои проценты призов; нет — по числу игроков
  prizes: string[] // свои проценты по местам
}

// Страддл в форме (#377, Р-135): ряд из трёх кнопок, «Нет» — первая и сначала
export type StraddleChoice = 'off' | 'forced' | 'optional'

export const STRADDLE_LABELS: [StraddleChoice, string][] = [
  ['off', 'Нет'],
  ['forced', 'Обязательный'],
  ['optional', 'По желанию'],
]

export const SCHEME_LABELS: [BlindScheme, string][] = [
  ['classic', 'Классика'],
  ['percent', 'Проценты'],
]

// Сначала — кэш без анте; турнир — по умолчанию стола, призы — по числу игроков
export function tournamentForm(players: number): TournamentForm {
  const t = DEFAULT_TOURNAMENT
  return {
    format: 'cash',
    ante: '0',
    straddle: 'off',
    restraddle: false,
    buyIn: String(t.buyIn),
    scheme: t.scheme,
    growth: String(t.growthPct),
    minutes: String(t.levelMinutes),
    antePct: String(t.antePct),
    rebuy: t.rebuyLevels > 0,
    rebuyLevels: String(t.rebuyLevels || 1),
    lateReg: lateRegLevels(t) > 0,
    lateRegLevels: String(lateRegLevels(t) || 1),
    breaks: false,
    breakEvery: String(BREAK_FORM_DEFAULT.every),
    breakMinutes: String(BREAK_FORM_DEFAULT.minutes),
    addon: false,
    addonPrice: '',
    addonChips: '',
    prizesOwn: false,
    prizes: defaultPrizes(players).map(String),
  }
}

// Настройки стола, которые задаёт форма «Кэш» / «Турнир»; straddle — только у кэша и только true или 'optional'
// (#222, #377); restraddle — только вместе с ним (#378)
export type FormatSettings = Pick<Settings, 'format' | 'ante' | 'straddle' | 'restraddle' | 'tournament'>

// Форма из уже разобранного выбора — своя «Быстрая комната» в «Настройках» (Р-62): formSettings вернёт то же
export function tournamentFormOf(s: FormatSettings, players: number): TournamentForm {
  const base = tournamentForm(players)
  const t = s.tournament
  if (s.format !== 'tournament' || !t) {
    const straddle: StraddleChoice = s.straddle === true ? 'forced' : s.straddle === 'optional' ? 'optional' : 'off'
    return { ...base, ante: String(s.ante ?? 0), straddle, restraddle: straddle !== 'off' && s.restraddle === true }
  }
  return {
    ...base,
    format: 'tournament',
    buyIn: String(t.buyIn),
    scheme: t.scheme,
    growth: String(t.growthPct),
    minutes: String(t.levelMinutes),
    antePct: String(t.antePct),
    rebuy: t.rebuyLevels > 0,
    rebuyLevels: String(t.rebuyLevels || 1),
    lateReg: lateRegLevels(t) > 0,
    lateRegLevels: String(lateRegLevels(t) || 1),
    ...(t.breaks ? { breaks: true, breakEvery: String(t.breaks.every), breakMinutes: String(t.breaks.minutes) } : {}),
    ...(t.addon ? { addon: true, addonPrice: String(t.addon.price), addonChips: String(t.addon.chips) } : {}),
    prizesOwn: t.prizes !== null,
    prizes: (t.prizes ?? defaultPrizes(players)).map(String),
  }
}

// Галочка «Аддон» (#358): включили — пустые поля берут бай-ин формы и стартовый стек стола (stack — как набран);
// набранное раньше остаётся. Выключили — поля как были: включат снова — те же
export function withAddon(form: TournamentForm, on: boolean, stack: string): TournamentForm {
  if (!on) return { ...form, addon: false }
  return {
    ...form,
    addon: true,
    addonPrice: form.addonPrice.trim() === '' ? form.buyIn : form.addonPrice,
    addonChips: form.addonChips.trim() === '' ? stack : form.addonChips,
  }
}

// Настройки стола из формы; ошибка — та же строка, что скажет стол. Страддл — полем только когда он есть
// (обязательный — true, по желанию — 'optional', #377): без него настройки — как до #222. Рестраддл (#378) —
// restraddle: true, только вместе со страддлом; галочка при «Нет» не действует
export function formSettings(form: TournamentForm): { ok: true; settings: FormatSettings } | { ok: false; error: string } {
  if (form.format === 'cash') {
    const ante = wholeOf(form.ante)
    if (ante === null) return { ok: false, error: 'Анте — целое число фишек, не меньше нуля' }
    const straddle = form.straddle === 'forced' ? { straddle: true } : form.straddle === 'optional' ? { straddle: 'optional' as const } : {}
    const restraddle = form.straddle !== 'off' && form.restraddle ? { restraddle: true as const } : {}
    return { ok: true, settings: { format: 'cash', ante, ...straddle, ...restraddle } }
  }
  const buyIn = wholeOf(form.buyIn)
  if (buyIn === null || buyIn === 0) return { ok: false, error: 'Бай-ин — целое число рублей больше нуля' }
  const prizes = form.prizesOwn ? prizesOf(form.prizes) : { ok: true as const, prizes: null }
  if (!prizes.ok) return prizes
  const tournament: TournamentSettings = {
    buyIn,
    scheme: form.scheme,
    growthPct: wholeOf(form.growth) ?? NaN,
    levelMinutes: wholeOf(form.minutes) ?? NaN,
    antePct: wholeOf(form.antePct) ?? NaN,
    rebuyLevels: form.rebuy ? (wholeOf(form.rebuyLevels) ?? NaN) : 0,
    lateRegLevels: form.lateReg ? (wholeOf(form.lateRegLevels) ?? NaN) : 0,
    prizes: prizes.prizes,
    // Перерыв по расписанию (#357) — полем только когда включён: без него настройки — как до него; пустое поле —
    // ноль, вне пределов — та же ошибка словами, что у стола
    ...(form.breaks ? { breaks: { every: wholeOf(form.breakEvery) ?? NaN, minutes: wholeOf(form.breakMinutes) ?? NaN } } : {}),
    // Аддон (#358) — так же: полем только когда включён; пустое поле — ноль, и та же ошибка словами, что у стола
    ...(form.addon ? { addon: { price: wholeOf(form.addonPrice) ?? NaN, chips: wholeOf(form.addonChips) ?? NaN } } : {}),
  }
  if (form.rebuy && tournament.rebuyLevels === 0) return { ok: false, error: 'Ребай — до конца уровня от 1' }
  if (form.lateReg && tournament.lateRegLevels === 0) return { ok: false, error: 'Поздняя регистрация — до конца уровня от 1' }
  // Рост нужен только «процентам»: у «классики» поле скрыто — берётся прежнее или по умолчанию
  if (form.scheme === 'classic' && !Number.isInteger(tournament.growthPct)) tournament.growthPct = DEFAULT_TOURNAMENT.growthPct
  const error = tournamentError(tournament)
  return error ? { ok: false, error } : { ok: true, settings: { format: 'tournament', tournament } }
}

// Свои проценты призов по местам
export function prizesOf(texts: string[]): { ok: true; prizes: number[] } | { ok: false; error: string } {
  const prizes = texts.map((x) => wholeOf(x) ?? NaN)
  const error = prizesError(prizes)
  return error ? { ok: false, error } : { ok: true, prizes }
}

// Сумма своих процентов — подпись «Сумма: N %»; нечисло — как ноль
export function prizesSum(texts: string[]): number {
  return texts.reduce((sum, x) => sum + (wholeOf(x) ?? 0), 0)
}

// «10/20, анте 2»
export function levelText(l: Level): string {
  return `${formatNumber(l.sb)}/${formatNumber(l.bb)}${l.ante > 0 ? `, анте ${formatNumber(l.ante)}` : ''}`
}

// Призы по умолчанию словами: «до 4 игроков — всё первому, 5–7 — 65/35, от 8 — 50/30/20»
export function prizeRuleText(): string {
  return PRIZE_RULES.map((r, i) => {
    const next = PRIZE_RULES[i + 1]
    const who = i === 0 ? `до ${next.from - 1} игроков` : next ? `${r.from}–${next.from - 1}` : `от ${r.from}`
    return `${who} — ${r.prizes.length === 1 ? 'всё первому' : r.prizes.join('/')}`
  }).join(', ')
}

// «1 000» → 1000, «0» → 0; пусто — 0; не целое — null
function wholeOf(text: string): number | null {
  const clean = text.replace(/[\s ]/g, '')
  if (clean === '') return 0
  if (!/^\d+$/.test(clean)) return null
  const n = Number(clean)
  return Number.isSafeInteger(n) ? n : null
}
