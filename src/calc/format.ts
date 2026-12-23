import type { Balance } from './totals'

const NBSP = ' '
const MINUS = '−'

// 11000 → «11 000» (неразрывный пробел между разрядами)
export function formatNumber(n: number): string {
  const digits = String(Math.abs(Math.trunc(n)))
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
  return n < 0 ? MINUS + grouped : grouped
}

function signed(n: number, text: string): string {
  if (n > 0) return '+' + text
  if (n < 0) return MINUS + text
  return text
}

// Фишки со знаком: +2 950, −5 000, 0
export function formatChips(chips: number, withSign = false): string {
  const text = formatNumber(Math.abs(chips))
  return withSign ? signed(chips, text) : formatNumber(chips)
}

// Копейки → рубли: 147500 → «1 475 ₽», 18250 → «182,50 ₽»
export function formatRub(kopecks: number, withSign = false): string {
  const abs = Math.abs(kopecks)
  const rub = Math.floor(abs / 100)
  const kop = abs % 100
  const text = formatNumber(rub) + (kop ? ',' + String(kop).padStart(2, '0') : '') + NBSP + '₽'
  if (withSign) return signed(kopecks, text)
  return kopecks < 0 ? MINUS + text : text
}

// Курс: 0.5 → «0,5»
export function formatRate(rate: number): string {
  return String(rate).replace('.', ',')
}

// Один знак после запятой: 1.25 → «1,3», 2 → «2,0»; со знаком: −0,4, +1,0
export function formatTenths(n: number, withSign = false): string {
  const rounded = Math.round(n * 10) / 10
  if (!withSign) return rounded.toFixed(1).replace('.', ',')
  return signed(rounded, Math.abs(rounded).toFixed(1).replace('.', ','))
}

// Фишки в больших блайндах (Р-62): 425 при ББ 10 → «42,5 ББ», 400 → «40 ББ»; десятые — округлением
export function formatBB(chips: number, bb: number): string {
  const tenths = Math.round((Math.abs(chips) * 10) / bb)
  const rest = tenths % 10
  const text = `${formatNumber(Math.trunc(tenths / 10))}${rest ? `,${rest}` : ''}${NBSP}ББ`
  return chips < 0 && tenths > 0 ? MINUS + text : text
}

// Сумма за столом: bb — показ в больших блайндах, null — фишками
export function stackText(chips: number, bb: number | null): string {
  return bb !== null && bb > 0 ? formatBB(chips, bb) : formatNumber(chips)
}

// Итог за раздачу со знаком (#239), в тех же единицах, что суммы за столом: «+1 250», «−300», «+12,5 ББ», «0»
export function signedStackText(chips: number, bb: number | null): string {
  return signed(chips, stackText(Math.abs(chips), bb))
}

// «из 1 фишки», «из 21 фишки», «из 5 фишек», «из 11 фишек»
export function chipsGenitive(n: number): string {
  const abs = Math.abs(n)
  return abs % 10 === 1 && abs % 100 !== 11 ? 'фишки' : 'фишек'
}

// Форма слова после числа: 1 стол, 2 стола, 5 столов (11–14 — как 5)
export function pluralForm(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100
  if (abs >= 11 && abs <= 14) return many
  if (abs % 10 === 1) return one
  return abs % 10 >= 2 && abs % 10 <= 4 ? few : many
}

// Дней между двумя днями YYYY-MM-DD, по календарю
export function daysBetween(from: string, to: string): number {
  const utc = (d: string) => {
    const [y, m, day] = d.split('-').map(Number)
    return Date.UTC(y, m - 1, day)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

// Когда был день from, если сегодня to: «сегодня», «вчера», «3 дня назад», «21 день назад»; будущее — «сегодня»
export function daysAgoText(from: string, to: string): string {
  const days = Math.max(0, daysBetween(from, to))
  if (days === 0) return 'сегодня'
  if (days === 1) return 'вчера'
  return `${days} ${pluralForm(days, 'день', 'дня', 'дней')} назад`
}

// Строка «сходится ли игра» — число с основанием
export function balanceText(b: Balance): string {
  if (b.chipsIn === 0 && b.chipsOut === 0) return 'Записей пока нет'
  const ofTotal = `выведено ${formatNumber(b.chipsOut)} из ${formatNumber(b.chipsIn)} ${chipsGenitive(b.chipsIn)}`
  if (b.ok) return `Игра сходится: ${ofTotal}`
  if (b.diff > 0) {
    return `Не хватает ${formatNumber(b.diff)} ${chipsGenitive(b.diff)} — у кого-то не записан выход (${ofTotal})`
  }
  return `Выведено больше, чем закуплено, на ${formatNumber(-b.diff)} — проверьте записи (${ofTotal})`
}

// «0,5» или «0.5» → 0.5; не число или не больше нуля — null
export function parseRate(text: string): number | null {
  const n = Number(text.trim().replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(n) && n > 0 ? n : null
}

// Число из поля: «1 000» → 1000, «0» → 0; пусто и не целое — NaN, словами ответит проверка того, куда оно идёт
export function wholeField(text: string): number {
  const clean = text.replace(/\s/g, '')
  return /^\d+$/.test(clean) ? Number(clean) : NaN
}

// «1 000» → 1000; только целое больше нуля, иначе null
export function parseChips(text: string): number | null {
  const clean = text.replace(/[\s ]/g, '')
  if (!/^\d+$/.test(clean)) return null
  const n = Number(clean)
  return n > 0 && Number.isSafeInteger(n) ? n : null
}
