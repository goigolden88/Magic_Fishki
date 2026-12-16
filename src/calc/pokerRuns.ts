// «Прогнать несколько раз» на экране стола (#167, Р-58): выбор дошедших с отсчётом и борды прошлой раздачи.
// Правила выбора — в src/poker/table.ts, деление банков — awardRuns (src/poker/hand.ts)
import type { Card } from '../poker/cards'
import type { HandRecord, TableState } from '../poker/table'
import { splitFives, splitLines } from './hiLoView'

// Идёт выбор. canChoose — я в олл-ине и выбираю: кнопки 1…max; answer — мой выбор (null — нет);
// waiting — кто ещё не ответил, по именам
export type RunView = {
  line: string
  left: number
  canChoose: boolean
  choices: number[]
  answer: number | null
  waiting: string[]
}

// null — выбора нет
export function runView(table: TableState, me: string, now: number): RunView | null {
  const vote = table.runVote
  if (!vote || !table.hand || table.hand.number !== vote.hand) return null
  const nameOf = (id: string) => table.players.find((p) => p.id === id)?.name ?? 'Ушёл'
  const canChoose = vote.players.includes(me)
  return {
    line: canChoose ? 'Сколько раз прогнать?' : `${vote.players.map(nameOf).join(', ')} выбирают, сколько раз прогнать`,
    left: Math.max(0, Math.ceil((vote.deadline - now) / 1000)),
    canChoose,
    choices: Array.from({ length: vote.max }, (_, k) => k + 1),
    answer: canChoose && Object.hasOwn(vote.answers, me) ? vote.answers[me] : null,
    waiting: vote.players.filter((id) => !Object.hasOwn(vote.answers, id)).map(nameOf),
  }
}

// Борд прошлой раздачи: карты, подсветка пятёрок взявших и кто что взял — «Аня — Две пары, тузы и короли»;
// банков несколько — по банкам: «Основной: Аня; побочный: Боря»
export type RunBoardView = { label: string; cards: Card[]; win: Card[]; winners: string }

// Борды игры (#336, Р-125): раздача своей игры с несколькими бордами — в записи runs её борды, а не прогоны
// (пометка record.boards): слов «прогон» у неё нет, кулера и особой руки — тоже
export function gameBoards(record: HandRecord | undefined | null): boolean {
  return typeof record?.boards === 'number' && record.boards > 1
}

// Короткая подпись борда за столом и в ходе раздачи (#337): «Б1»…«Б5»
export function boardTag(k: number): string {
  return `Б${k + 1}`
}

// Прогнали несколько раз или борды игры (#336) — борды по порядку; борд один — null
export function runBoards(record: HandRecord | undefined, potLabels: string[]): RunBoardView[] | null {
  const runs = record?.runs
  if (!record || !runs || runs.length < 2) return null
  const names = new Map(record.seats.map((s) => [s.id, s.name]))
  const nameOf = (id: string) => names.get(id) ?? 'Ушёл'
  return runs.map((run, b) => {
    // Хай/лоу (#227): у борда — делёж каждого банка, подсветка — пятёрки взявших и хай, и лоу
    const split = splitLines(run, nameOf, potLabels)
    if (split) {
      const fives = [...splitFives(run).values()]
      return { label: `Борд ${b + 1}`, cards: run.board, win: run.board.filter((c) => fives.some((f) => f.includes(c))), winners: split.join('; ') }
    }
    const ids = [...new Set(run.winners.flat())]
    const who = (list: string[]) => list.map((id) => `${nameOf(id)} — ${run.hands[id] ?? ''}`.replace(/ — $/, '')).join(', ')
    const same = run.winners.every((w) => w.join() === run.winners[0].join())
    const winners = same
      ? who(run.winners[0] ?? [])
      : run.winners.map((w, k) => `${potLabels[k] ?? `Банк ${k + 1}`}: ${w.map(nameOf).join(', ')}`).join('; ')
    return {
      label: `Борд ${b + 1}`,
      cards: run.board,
      win: run.board.filter((c) => ids.some((id) => run.best[id]?.includes(c))),
      winners,
    }
  })
}
