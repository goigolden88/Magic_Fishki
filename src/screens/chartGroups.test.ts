import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadChartGroups, onlyOpen, parseChartGroups, saveChartGroups } from './chartGroups'

// Память браузера: обычная или та, что не принимает записей (приватный режим)
function fakeStorage(broken = false) {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (broken) throw new DOMException('нет места', 'QuotaExceededError')
      data.set(k, v)
    },
    removeItem: (k: string) => void data.delete(k),
  }
}

const NONE = { open: false, threeBet: false, fourBet: false, allin: false }

afterEach(() => vi.unstubAllGlobals())

describe('раскрытые группы «Чартов» (#375)', () => {
  it('в первый раз записи нет — по умолчанию (раскрывается группа выбранной ситуации)', () => {
    vi.stubGlobal('localStorage', fakeStorage())
    expect(loadChartGroups()).toBeNull()
    expect(onlyOpen('threeBet')).toEqual({ ...NONE, threeBet: true })
    expect(onlyOpen('none')).toEqual(NONE)
  })

  it('выбор сохраняется и читается после перезапуска', () => {
    const storage = fakeStorage()
    vi.stubGlobal('localStorage', storage)
    saveChartGroups({ ...NONE, open: true, allin: true })
    expect(storage.data.size).toBe(1)
    expect(loadChartGroups()).toEqual({ ...NONE, open: true, allin: true })
    saveChartGroups(NONE)
    expect(loadChartGroups()).toEqual(NONE) // всё свёрнуто — тоже выбор, а не «по умолчанию»
  })

  it('битая запись — по умолчанию', () => {
    for (const raw of ['не json', '[]', 'null', '42', '"open"', '']) expect(parseChartGroups(raw)).toBeNull()
  })

  it('годное из записи берётся, неизвестное и негодное — свёрнуто', () => {
    expect(parseChartGroups('{"allin": true, "open": "да", "none": true, "lishnee": true, "fourBet": 1}')).toEqual({ ...NONE, allin: true })
  })

  it('память браузера недоступна — по умолчанию, запись не роняет экран', () => {
    vi.stubGlobal('localStorage', fakeStorage(true))
    expect(() => saveChartGroups({ ...NONE, open: true })).not.toThrow()
    expect(loadChartGroups()).toBeNull()
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('запрещено', 'SecurityError')
      },
    })
    expect(loadChartGroups()).toBeNull()
  })
})
