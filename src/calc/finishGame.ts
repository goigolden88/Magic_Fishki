// «Закончить игру» с выбором (#465, Р-169): «Записать» или «Не сохранять» — слова окна и числа к ним. Окно —
// src/screens/FinishPop.tsx; что сделать по кнопке, решает экран стола
import type { Game } from '../model'
import { ERASED_DAYS } from '../poker/protocol'
import type { TableState } from '../poker/table'
import { prizePool } from '../poker/tournament'
import { formatNumber, formatRub, pluralForm } from './format'
import { gameMode } from './gameMode'

export type FinishAsk = {
  title: string
  lines: string[] // первый шаг: что будет по каждой кнопке
  save: string // главная кнопка: «Записать»; турнир не окончен — «Закрыть комнату»; против ботов — «Закончить»
  erase: string[] | null // второй шаг перед «Стереть»; null — шага нет: стирать нечего или денег не бывает (боты)
}

const FINISH_TITLE = 'Закончить игру?'
export const ERASE_LABEL= 'Не сохранять'
export const ERASE_TITLE = 'Стереть игру?'
export const ERASE_OFFLINE = 'Нет связи с сервером — у остальных раздачи без связи не стереть.'

// «Стереть» ушло, а сервер молчит (#467): связь могла незаметно смениться, и просьба пропала. Столько ждём — дальше
// кнопки снова работают, со словами; ответ, пришедший позже, стирает как обычно — если игру тем временем не записали
// (handsFate)
export const ERASE_WAIT_MS = 10_000
export const ERASE_SILENT = 'Сервер не ответил — попробуйте ещё раз'

// waiting — просьба ушла, ждём; silent — ответа нет ERASE_WAIT_MS; idle — отказ или обрыв: ждать нечего
export type EraseState = 'idle' | 'waiting' | 'silent'

// ask — попросить (send отдаёт false — не ушло); пока ждём, вторая просьба не уходит. settle — ответ, отказ или обрыв
export function eraseWait(show: (state: EraseState) => void): { ask: (send: () => boolean) => void; settle: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    ask(send) {
      if (timer !== undefined || !send()) return
      show('waiting')
      timer = setTimeout(() => {
        timer = undefined
        show('silent')
      }, ERASE_WAIT_MS)
    },
    settle() {
      clearTimeout(timer)
      timer = undefined
      show('idle')
    },
  }
}

// Раздачи вечера на этом телефоне, когда сервер прислал «стёрто» (erased): с игрой, записанной здесь, они остаются (#474) —
// после «Сервер не ответил» нажали «Записать», а запоздавшее «Стереть» дошло. saving — «Записать» нажато, игра ещё
// ложится: ждём, чем кончится; saved — игра этого стола на телефоне есть
export type HandsFate = 'none' | 'wait' | 'erase' | 'keep'

export function handsFate(v: { erased: boolean; saving: boolean; saved: boolean }): HandsFate {
  if (!v.erased) return 'none'
  if (v.saved) return 'keep'
  return v.saving ? 'wait' : 'erase'
}

// «Комната закрыта» после обычного «Закончить игру» — слова над таблицей у тех, у кого игра не записана: итог — в самой
// таблице, а где игра лежит — отдельно. Турнир закрыли недоигранным — он не записан ни у кого
export function closedLine(table: TableState | null): string {
  if (!table) return 'Игра закончена. Она записана на телефоне ведущего.'
  if (isOpenTournament(table)) return 'Турнир закрыт недоигранным — в историю он не записан.'
  return 'Игра закончена, итог — в таблице. Сама игра записана на телефоне ведущего.'
}

// Турнир не окончен — его не записывают
function isOpenTournament(table: TableState): boolean {
  return table.settings.format === 'tournament' && typeof table.tournament?.endedAt !== 'number'
}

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
  const open = isOpenTournament(table)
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
  return { title: FINISH_TITLE, lines, save, erase: hands > 0 ? erase : null }
}

// Против ботов (#466): hands — сыграно раздач. Денег здесь нет — второго шага тоже; раздач не было — вместо окна
// вопрос BOTS_FINISH_ASK. Игра под окном идёт дальше, поэтому о недоигранной раздаче строка постоянная: окно не прыгает
export const BOTS_FINISH_ASK = 'Закончить игру с ботами?'
export const BOTS_ERASE_FAILED = 'Раздачи не стёрлись — они остались в «Прошлых вечерах» на экране «Играть», удалить их можно там.'

export function botsFinish(hands: number): FinishAsk {
  return {
    title: FINISH_TITLE,
    lines: [
      `Сыграно: ${handsText(hands)}. Недоигранная раздача пропадёт.`,
      '«Закончить» — стол сотрётся, раздачи останутся в «Прошлых вечерах».',
      `«${ERASE_LABEL}» — сотрутся и стол, и раздачи этой игры. Вернуть будет нельзя.`,
    ],
    save: 'Закончить',
    erase: null,
  }
}

// Казино-стол игры «только казино» (#466): rounds — записанных раундов, players — участников игры, pending — раунд на
// столе не записан
export function casinoFinish(rounds: number, players: number, pending: boolean): FinishAsk {
  const roundsText = `${formatNumber(rounds)} ${pluralForm(rounds, 'раунд', 'раунда', 'раундов')}`
  const playersText = `${formatNumber(players)} ${pluralForm(players, 'участник', 'участника', 'участников')}`
  const lines = [
    `«Записать» — игра закроется, откроется её итог. ${rounds > 0 ? `В ней ${roundsText}.` : 'Записанных раундов в ней нет.'}`,
    `«${ERASE_LABEL}» — игра удалится, в «Играх» её не будет.`,
  ]
  if (pending) lines.unshift('Раунд на столе не записан — он пропадёт в обоих случаях.')
  const erase = [
    `Сотрётся игра: ${roundsText}, ${playersText}.`,
    'Итога и «кто кому должен» не останется нигде. Вернуть будет нельзя.',
    'Играли на деньги — сначала нажмите «Назад» и «Записать».',
  ]
  return { title: FINISH_TITLE, lines, save: 'Записать', erase: rounds > 0 ? erase : null }
}

// Игра перечитана по кнопке окна: shown — та, чьи числа в окне, fresh — та, что в хранилище сейчас. go — записывать или
// удалять; gone — удалена или закрыта на другом устройстве; poker — в ней теперь и покер: закрыть или удалить её отсюда
// нельзя, пропал бы покер вечера, и сколько ни нажимай — окно закрывается (pokerAdded); changed — другие раунды или
// участники: в окне новые числа, решать ещё раз
export type CasinoFinishStep = 'go' | 'gone' | 'poker' | 'changed'

export function casinoFinishStep(shown: Game, fresh: Game | undefined): CasinoFinishStep {
  if (!fresh || fresh.closed) return 'gone'
  if (gameMode(fresh) !== 'casino') return 'poker'
  const roundIds = (g: Game) => (g.casino ?? []).map((r) => r.id).join()
  return roundIds(fresh) !== roundIds(shown) || fresh.players.length !== shown.players.length ? 'changed' : 'go'
}

// Слова под столом, когда окно закрылось из-за покера; pending — раунд на столе не записан, он остался
export function pokerAdded(pending: boolean): string {
  const first = pending ? 'Сначала запишите раунд, потом:' : 'Закончить её — на экране игры:'
  return `В игру добавили покер. ${first} «←\u00a0Игра» → «Закрыть игру».`
}
