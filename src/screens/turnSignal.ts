// Знак «ваш ход» (#75): короткий тон Web Audio — без звуковых файлов — и вибрация, где браузер
// умеет (Safari на iPhone не умеет — тогда только звук). Звук браузер пускает только после касания
// страницы: контекст открывается на касании (unlockSound) и дальше играет сам. Ниже — сигналы «Часов турнира» (#425)
import type { ClockSignal } from '../calc/eveningClock'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (ctx) return ctx
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    ctx = new Ctor()
  } catch {
    return null
  }
  return ctx
}

// На касании экрана стола — разрешить звук на потом
export function unlockSound(): void {
  const c = audio()
  if (c && c.state === 'suspended') void c.resume().catch(() => {})
}

export function signalTurn(sound: boolean): void {
  try {
    navigator.vibrate?.(200)
  } catch {
    // вибрации нет — только звук
  }
  if (!sound) return
  const c = audio()
  if (!c) return
  if (c.state === 'suspended') void c.resume().catch(() => {})
  try {
    const t = c.currentTime
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
    osc.connect(gain).connect(c.destination)
    osc.start(t)
    osc.stop(t + 0.3)
  } catch {
    // звук не вышел — ход всё равно виден на экране
  }
}

// ─── «Часы турнира» (#425) ───────────────────────────────────────────────────

// Разные на слух: уровень — три ноты вверх, дважды; перерыв — две долгие вниз; «осталась минута» — два коротких
// одинаковых. Нота — [герц, секунд]
const CLOCK_SIGNALS: Record<ClockSignal['kind'], { notes: [number, number][]; vibrate: number[] }> = {
  level: { notes: [[660, 0.18], [880, 0.18], [1320, 0.4], [660, 0.18], [880, 0.18], [1320, 0.5]], vibrate: [300, 100, 300, 100, 500] },
  break: { notes: [[880, 0.7], [440, 1.1]], vibrate: [900, 200, 900] },
  minute: { notes: [[1100, 0.12], [1100, 0.12]], vibrate: [150, 120, 150] },
}
const NOTE_GAP = 0.07
const CLOCK_GAIN = 0.7 // громче «вашего хода» (0,3, синус): телефон один на стол, тембр — резче
const LATE_MS = 1500 // звук открылся позже — сигнал уже не к месту

// Закрыт ли звук: пока контекст не идёт, сигнала не слышно. Звука в браузере нет совсем — касание не поможет: false
export function soundClosed(): boolean {
  const c = audio()
  return c !== null && c.state !== 'running'
}

export function subscribeSound(listener: () => void): () => void {
  const c = audio()
  c?.addEventListener('statechange', listener)
  return () => c?.removeEventListener('statechange', listener)
}

// Открыть звук — по касанию, а после блокировки телефона — и сам; прерванный звонком iPhone — тоже не 'running'
export function openSound(): void {
  const c = audio()
  if (c && c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => {})
}

export function signalClock(kind: ClockSignal['kind'], sound: boolean): void {
  const { notes, vibrate } = CLOCK_SIGNALS[kind]
  try {
    navigator.vibrate?.(vibrate)
  } catch {
    // вибрации нет — только звук
  }
  const c = sound ? audio() : null
  if (!c) return
  if (c.state === 'running') {
    playNotes(c, notes)
    return
  }
  const asked = Date.now()
  c.resume().then(
    () => {
      if (Date.now() - asked < LATE_MS) playNotes(c, notes)
    },
    () => {},
  )
}

function playNotes(c: AudioContext, notes: [number, number][]): void {
  try {
    let t = c.currentTime + 0.02
    for (const [hertz, seconds] of notes) {
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'square'
      osc.frequency.value = hertz
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(CLOCK_GAIN, t + 0.01)
      gain.gain.setValueAtTime(CLOCK_GAIN, t + seconds * 0.6)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
      osc.connect(gain).connect(c.destination)
      osc.start(t)
      osc.stop(t + seconds + 0.02)
      t += seconds + NOTE_GAP
    }
  } catch {
    // звук не вышел — смена видна на экране
  }
}
