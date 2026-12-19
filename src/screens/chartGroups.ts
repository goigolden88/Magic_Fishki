// Какие группы ситуаций «Чартов» раскрыты (#375, Р-133) — состояние экрана, а не данные: в localStorage этого
// устройства, не в IndexedDB, не в копию и не в синхронизацию. Одна память на все позиции: группа — глубина торгов.
// Записи нет или она битая — null: экран раскрывает только группу выбранной ситуации
import type { ChartGroup } from '../calc/charts'

// «Никто не входил» — одна кнопка, не сворачивается
export const FOLDING_GROUPS = ['open', 'threeBet', 'fourBet', 'allin'] as const satisfies readonly ChartGroup[]
export type FoldingGroup = (typeof FOLDING_GROUPS)[number]
export type OpenChartGroups = Record<FoldingGroup, boolean>

const OPEN_CHART_GROUPS_KEY = 'fishki.chartGroups'

export const isFolding = (g: ChartGroup): g is FoldingGroup => (FOLDING_GROUPS as readonly string[]).includes(g)

// Раскрыта только группа g (первый раз — группа выбранной ситуации)
export function onlyOpen(g: ChartGroup): OpenChartGroups {
  return { open: g === 'open', threeBet: g === 'threeBet', fourBet: g === 'fourBet', allin: g === 'allin' }
}

// Запись → раскрытые группы; не JSON, не объект — null; чего нет или что не «да/нет» — свёрнута
export function parseChartGroups(raw: string | null): OpenChartGroups | null {
  let parsed: unknown = null
  try {
    parsed = raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const saved = parsed as Record<string, unknown>
  const open = onlyOpen('none')
  for (const g of FOLDING_GROUPS) open[g] = saved[g] === true
  return open
}

export function loadChartGroups(): OpenChartGroups | null {
  try {
    return parseChartGroups(localStorage.getItem(OPEN_CHART_GROUPS_KEY))
  } catch {
    return null
  }
}

export function saveChartGroups(open: OpenChartGroups) {
  try {
    localStorage.setItem(OPEN_CHART_GROUPS_KEY, JSON.stringify(open))
  } catch {
    // нет места или запрещено — выбор действует до закрытия
  }
}
