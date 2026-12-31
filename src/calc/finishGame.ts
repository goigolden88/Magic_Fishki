// «Закончить игру» с выбором (#465, Р-169): «Записать» или «Не сохранять» — слова окна и числа к ним. Окно —
// src/screens/FinishPop.tsx; что сделать по кнопке, решает экран стола
import { ERASED_DAYS } from '../poker/protocol'
import type { TableState } from '../poker/table'
import { prizePool } from '../poker/tournament'
import { formatNumber, formatRub, pluralForm } from './format'

export type FinishAsk = {
  title: string
  lines: string[] // первый шаг: что будет по каждой кнопке
  save: string // главная кнопка: «Записать»; турнир не окончен — «Закрыть комнату»
  erase: string[] | null // второй шаг перед «Стереть»; раздач не было — null: стирать нечего, шага нет
}

export const ERASE_LABEL = 'Не сохранять'
export const ERASE_TITLE = 'Стереть игру?'
export const ERASE_OFFLINE = 'Нет связи с сервером — у остальных раздачи без связи не стереть.'

// Доигранных раздач: идущая отменяется и в историю не попадает
export function handsPlayed(table: TableState): number {
  return table.handCount - (table.hand ? 1 : 0)
}

// «1 раздача», «43 раздачи», «11 раздач»
export function handsText(n: number): string {
  return `${formatNumber(n)} ${pluralForm(n, 'раздача', 'раздачи', 'раздач')}`
}

// Закупы и докупы вечера, фишками, — те же, что легли бы в игру (gameFromTable): с ушедшими и с докупом, одобренным во
// время раздачи; правка стека ведущим — не закуп
export function chipsBought(table: TableState): number {
  let sum = 0
  for (const e of table.chipLog) {
    if (e.kind === 'buyin') sum += e.amount
    else if (e.kind === 'rebuy') sum += e.to - e.from
  }
  for (const r of table.approvedRebuys) sum += r.amount
  return sum
}

function boughtLine(table: TableState): string {
  const t = table.settings.tournament
  if (table.settings.format === 'tournament' && t) return `Бай-ины, ребаи и аддоны — ${formatRub(prizePool(table, t) * 100)}.`
  const chips = chipsBought(table)
  return `Закупы и докупы — ${formatNumber(chips)} ${pluralForm(chips, 'фишка', 'фишки', 'фишек')}.`
}

// Комната: слова окна ведущего
export function roomFinish(table: TableState): FinishAsk {
  const tournament = table.settings.format === 'tournament'
  const open = tournament && typeof table.tournament?.endedAt !== 'number' // турнир не окончен — его не записывают
  const hands = handsPlayed(table)
  const save = open ? 'Закрыть комнату' : 'Записать'

  const lines = ['Комната закроется у всех.']
  if (table.hand) lines[0] += open ? ' Раздача не доиграна — она отменится.' : ' Раздача не доиграна — она отменится, в итог пойдут стеки до неё.'
  if (open) lines.push('Турнир не окончен — в историю он не запишется.')
  else lines.push(`«${save}» — ${tournament ? 'турнир' : 'итог'} ляжет в историю на этом телефоне.`)
  if (open && hands > 0) lines.push(`«${save}» — раздачи останутся у всех в «Прошлых вечерах».`)
  lines.push(`«${ERASE_LABEL}» — в «Игры» ничего не попадёт${hands > 0 ? ', раздачи этого вечера сотрутся у всех за столом' : ''}.`)

  const erase = [
    `У всех за столом сотрётся: ${handsText(hands)}. ${boughtLine(table)}`,
    `Кто сейчас не на связи — у того сотрётся, когда откроет стол снова, в течение ${ERASED_DAYS} дней.`,
    'Итога вечера и «кто кому должен» не останется нигде. Вернуть будет нельзя.',
    open ? 'Играли на деньги — сначала доиграйте турнир и запишите его.' : `Играли на деньги — сначала нажмите «Назад» и «${save}».`,
  ]
  return { title: 'Закончить игру?', lines, save, erase: hands > 0 ? erase : null }
}
