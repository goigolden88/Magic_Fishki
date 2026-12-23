import { useEffect, useState } from 'react'

// Экран не гаснет, пока показан компонент (#425, «Часы турнира»): Screen Wake Lock. Браузер снимает запрет, когда
// страница уходит с глаз, — при возврате просим снова. Не умеет, отказал или снял сам (мало заряда) — true: экран
// может погаснуть; отказ пробуем ещё раз по касанию
export function useWakeLock(): boolean {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const api = navigator.wakeLock as WakeLock | undefined // в старых браузерах и без https его нет
    if (!api) {
      setFailed(true)
      return
    }
    const wakeLock = api
    let lock: WakeLockSentinel | null = null
    let asking = false
    let over = false
    const visible = () => document.visibilityState === 'visible'

    async function ask() {
      if (lock || asking || !visible()) return
      asking = true
      try {
        const got = await wakeLock.request('screen')
        if (over) {
          await got.release()
          return
        }
        lock = got
        got.addEventListener('release', () => {
          lock = null
          if (!over && visible()) setFailed(true)
        })
        setFailed(false)
      } catch {
        if (!over && visible()) setFailed(true)
      } finally {
        asking = false
      }
    }

    const onAsk = () => void ask()
    onAsk()
    document.addEventListener('visibilitychange', onAsk)
    document.addEventListener('click', onAsk)
    return () => {
      over = true
      document.removeEventListener('visibilitychange', onAsk)
      document.removeEventListener('click', onAsk)
      void lock?.release().catch(() => {})
    }
  }, [])

  return failed
}
