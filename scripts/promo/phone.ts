// Телефон для съёмки ролика (scripts/promo.ts — вход): своё хранилище и своя страница в Chrome без окна.
// Действия — как у человека: касание видно (кружок под пальцем), текст набирается по букве. Запись — кадрами
// (Page.captureScreenshot по кругу) с отметками времени, сразу с нескольких телефонов; паузу съёмки ставит сцена
// (Clip.cut): ожидание в ролик не попадает. Запись режется на планы (Clip.shot) — их собирает монтаж (film.ts).
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sleep, type Cdp } from './chrome.ts'

// Свой порт сайта: ролик можно снимать, пока идут снимки (у них 4173)
export const PORT = 4174
export const SITE = `http://localhost:${PORT}/Magic_Fishki/`
export const PUBLIC_SITE = 'goigolden88.github.io/Magic_Fishki' // адрес сайта для зрителя
export const SERVER_PORT = 8791 // сервер комнат съёмки (scripts/promo/worker.ts)
export const SERVER = `http://localhost:${SERVER_PORT}`
const REAL_SERVER = 'fishki-poker.goigolden88.workers.dev' // DEFAULT_SERVER приложения (src/calc/pokerLink.ts)
export const PASSWORD = 'demo-password' // выдуманный: сервер живёт только на время съёмки
export const TIMEOUT = 30_000

// Экран телефона: 390 × 844 точки, кадр — вдвое плотнее (780 × 1688 px)
export const SCREEN = { width: 390, height: 844, scale: 2 }

// До скриптов страницы:
//  • адрес постоянного сервера комнат ведёт на сервер съёмки — в кадре нет строки «Сервер: localhost», ссылки
//    стола — как настоящие;
//  • «Что нового» прочитано; кружок касания; полосы прокрутки выключены;
//  • заказанная колода (__promoStack): следующая тасовка на этом телефоне (боты, казино, стол на телефоне)
//    положит наверх названные карты — как worker.ts у комнаты;
//  • сдвиг часов (__promoShift, мс): уровни турнира на этом телефоне идут без ожидания.
const ON_NEW_DOCUMENT = `(() => {
  const WS = window.WebSocket
  window.WebSocket = new Proxy(WS, { construct(target, args) { return new target(String(args[0]).replace('wss://${REAL_SERVER}', 'ws://localhost:${SERVER_PORT}'), ...args.slice(1)) } })
  const realFetch = window.fetch.bind(window)
  window.fetch = (input, init) => realFetch(typeof input === 'string' ? input.replace('https://${REAL_SERVER}', '${SERVER}') : input, init)
  try { localStorage.setItem('fishki.whatsNew.seen', '9999') } catch {}
  const realNow = Date.now.bind(Date)
  window.__promoShift = Number(sessionStorage.getItem('promo.shift') || 0)
  Date.now = () => realNow() + window.__promoShift
  const RANKS = '23456789TJQKA', SUITS = 'shdc'
  let swaps = []
  window.__promoStack = (top) => {
    const base = [...RANKS].flatMap((r) => [...SUITS].map((s) => r + s))
    const target = [...top, ...base.filter((c) => !top.includes(c))]
    const out = [...base]
    swaps = []
    for (let i = out.length - 1; i > 0; i--) {
      const j = out.indexOf(target[i])
      swaps.push(j)
      ;[out[i], out[j]] = [out[j], out[i]]
    }
  }
  const realRandom = crypto.getRandomValues.bind(crypto)
  crypto.getRandomValues = (bytes) => {
    if (bytes.length !== 4 || swaps.length === 0) return realRandom(bytes)
    const j = swaps.shift()
    bytes.set([0, 0, j >> 8, j & 255])
    return bytes
  }
  const style = document.createElement('style')
  style.textContent = \`
    ::-webkit-scrollbar { display: none; }
    .promo-touch {
      position: fixed; z-index: 2147483647; pointer-events: none;
      width: 54px; height: 54px; margin: -27px 0 0 -27px; border-radius: 50%;
      background: rgb(255 255 255 / 0.28); border: 2px solid rgb(255 255 255 / 0.7);
      animation: promo-touch 520ms ease-out forwards;
    }
    @keyframes promo-touch {
      0% { transform: scale(0.5); opacity: 0; }
      25% { transform: scale(1); opacity: 1; }
      55% { transform: scale(0.92); opacity: 1; }
      100% { transform: scale(1.5); opacity: 0; }
    }
  \`
  const add = () => document.head ? document.head.appendChild(style) : setTimeout(add, 0)
  add()
  window.confirm = () => true // «Закончить игру?» — согласие без окна браузера
  if (!navigator.share) navigator.share = () => Promise.resolve()
  // Что прокручивать: ближайший прокручиваемый предок блока, а без блока — самый большой прокручиваемый на экране
  const scrolls = (p) => { const o = getComputedStyle(p).overflowY; return (o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 4 }
  window.__promoScroller = (el) => {
    if (el) { for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) if (scrolls(p)) return p }
    else {
      const all = [...document.querySelectorAll('main *, main')].filter((p) => p.offsetParent !== null && scrolls(p))
      if (all.length && document.documentElement.scrollHeight <= innerHeight + 4) return all.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0]
    }
    return document.scrollingElement
  }
  window.__promoTouch = (x, y) => {
    const dot = document.createElement('div')
    dot.className = 'promo-touch'
    dot.style.left = x + 'px'
    dot.style.top = y + 'px'
    document.body.appendChild(dot)
    setTimeout(() => dot.remove(), 600)
  }
})()`

// Что нажать: текст кнопки, ссылки или подписи (точно, затем по началу) либо селектор; within — внутри блока
export type Target = string | { css: string }

function finder(target: Target, within?: string): string {
  const root = within ? `document.querySelector(${JSON.stringify(within)})` : 'document'
  if (typeof target !== 'string') return `(() => { const root = ${root}; return root ? root.querySelector(${JSON.stringify(target.css)}) : null })()`
  return `(() => {
    const root = ${root}
    if (!root) return null
    const text = ${JSON.stringify(target)}
    const shown = [...root.querySelectorAll('button, a, label, summary, [role="button"]')].filter((el) => el.offsetParent !== null && !el.disabled)
    const say = (el) => el.innerText.replace(/\\u00a0/g, ' ').replace(/\\s+/g, ' ').trim()
    return shown.find((e) => say(e) === text) || shown.find((e) => say(e).startsWith(text)) || null
  })()`
}

export class Phone {
  private cdp: Cdp
  private session: string
  readonly name: string

  private constructor(cdp: Cdp, session: string, name: string) {
    this.cdp = cdp
    this.session = session
    this.name = name
  }

  static async open(cdp: Cdp, name: string, height = SCREEN.height): Promise<Phone> {
    const browserContextId = await cdp.createContext()
    const { targetId } = await cdp.send<{ targetId: string }>('Target.createTarget', { url: 'about:blank', browserContextId })
    const { sessionId } = await cdp.send<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true })
    await cdp.send('Page.enable', {}, sessionId)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: SCREEN.width, height, deviceScaleFactor: SCREEN.scale, mobile: true }, sessionId)
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true }, sessionId)
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: ON_NEW_DOCUMENT }, sessionId)
    return new Phone(cdp, sessionId, name)
  }

  // Открыть экран приложения: '#/poker' или полный адрес
  async goto(hash: string): Promise<void> {
    const url = hash.startsWith('http') ? hash : SITE + hash
    await this.cdp.send('Page.navigate', { url }, this.session)
    await sleep(150)
    await this.until('страница', () => this.eval<boolean>(`document.readyState === 'complete' && !!document.querySelector('#root, #app, body > div')`))
    await this.eval(`document.fonts.ready.then(() => true)`)
  }

  async reload(): Promise<void> {
    await this.cdp.send('Page.reload', {}, this.session)
    await sleep(300)
    await this.until('страница', () => this.eval<boolean>(`document.readyState === 'complete'`))
  }

  async eval<T>(expression: string): Promise<T> {
    const r = await this.cdp.send<{ result: { value: T }; exceptionDetails?: { exception?: { description?: string }; text: string } }>(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true },
      this.session,
    )
    if (r.exceptionDetails) throw new Error(`${this.name}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`)
    return r.result.value
  }

  async until(what: string, check: () => Promise<boolean>, timeout = TIMEOUT): Promise<void> {
    const started = Date.now()
    while (Date.now() - started < timeout) {
      if (await check().catch(() => false)) return
      await sleep(100)
    }
    const screen = await this.eval<string>('document.body ? document.body.innerText : ""').catch(() => '')
    throw new Error(`${this.name}: не дождался — ${what}. На экране:\n${screen.replace(/\n+/g, ' | ').slice(0, 1500)}`)
  }

  text(): Promise<string> {
    return this.eval<string>(`document.body.innerText.replace(/\\u00a0/g, ' ')`)
  }

  // Ждать текст на экране (within — внутри блока); неразрывные пробелы сумм — как обычные
  async waitText(text: string, within = 'body', timeout = TIMEOUT): Promise<void> {
    const read = `(document.querySelector(${JSON.stringify(within)})?.innerText ?? '').replace(/\\u00a0/g, ' ').includes(${JSON.stringify(text)})`
    await this.until(`«${text}»`, () => this.eval<boolean>(read), timeout)
  }

  async waitGone(text: string): Promise<void> {
    await this.until(`без «${text}»`, () => this.eval<boolean>(`!document.body.innerText.replace(/\\u00a0/g, ' ').includes(${JSON.stringify(text)})`))
  }

  async waitFor(target: Target, within?: string, timeout = TIMEOUT): Promise<void> {
    await this.until(`нет «${typeof target === 'string' ? target : target.css}»`, () => this.eval<boolean>(`!!${finder(target, within)}`), timeout)
  }

  has(target: Target, within?: string): Promise<boolean> {
    return this.eval<boolean>(`!!${finder(target, within)}`)
  }

  // Плавно прокрутить так, чтобы блок оказался в середине экрана (если он не виден целиком)
  async reveal(target: Target, within?: string): Promise<void> {
    await this.waitFor(target, within)
    const moved = await this.eval<boolean>(`(() => {
      const el = ${finder(target, within)}
      const r = el.getBoundingClientRect()
      if (r.top >= 60 && r.bottom <= innerHeight - 20) return false
      const fixed = (() => { for (let p = el; p; p = p.parentElement) { const s = getComputedStyle(p).position; if (s === 'fixed' || s === 'sticky') return true } return false })()
      if (fixed) return false
      __promoScroller(el).scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'smooth' })
      return true
    })()`)
    if (moved) await sleep(520)
  }

  // Плавная прокрутка страницы: на dy точек, к блоку (его верх — на top точек ниже края экрана) или в начало
  async scroll(to: number | 'top' | { css: string; top?: number }, ms = 650): Promise<void> {
    if (to === 'top') await this.eval(`__promoScroller().scrollTo({ top: 0, behavior: 'smooth' })`)
    else if (typeof to === 'number') await this.eval(`__promoScroller().scrollBy({ top: ${to}, behavior: 'smooth' })`)
    else await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(to.css)}); if (el) __promoScroller(el).scrollBy({ top: el.getBoundingClientRect().top - ${to.top ?? 90}, behavior: 'smooth' }) })()`)
    await sleep(ms)
  }

  // Мгновенная прокрутка — за кадром
  async jump(to: 'top' | { css: string; top?: number }): Promise<void> {
    if (to === 'top') await this.eval(`__promoScroller().scrollTo(0, 0)`)
    else await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(to.css)}); if (el) __promoScroller(el).scrollBy(0, el.getBoundingClientRect().top - ${to.top ?? 90}) })()`)
    await sleep(80)
  }

  // Середина блока в точках экрана — куда наезжает камера (Clip.shot, zoom)
  async at(target: Target, within?: string): Promise<{ x: number; y: number }> {
    await this.waitFor(target, within)
    return this.eval(`(() => { const r = (${finder(target, within)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
  }

  // Касание: кружок под пальцем, затем нажатие. still — не прокручивать к блоку
  async tap(target: Target, within?: string, still = false): Promise<void> {
    if (still) await this.waitFor(target, within)
    else await this.reveal(target, within)
    await this.eval(`(() => {
      const el = ${finder(target, within)}
      const r = el.getBoundingClientRect()
      window.__promoTouch(r.left + Math.min(r.width / 2, 160), r.top + r.height / 2)
    })()`)
    await sleep(170)
    await this.eval(`(${finder(target, within)}).click()`)
    await sleep(230)
  }

  // Нажатие без кружка и прокрутки — то, что остаётся за кадром
  async press(target: Target, within?: string): Promise<void> {
    await this.waitFor(target, within)
    await this.eval(`(${finder(target, within)}).click()`)
    await sleep(60)
  }

  private input(selector: string): string {
    return `document.querySelector(${JSON.stringify(selector)})`
  }

  private async put(selector: string, value: string): Promise<void> {
    await this.eval(`(() => {
      const input = ${this.input(selector)}
      const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, ${JSON.stringify(value)})
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })()`)
  }

  // Ввести в поле (селектор) сразу — за кадром
  async fill(selector: string, value: string): Promise<void> {
    await this.until(`поле «${selector}»`, () => this.eval<boolean>(`!!${this.input(selector)}`))
    await this.put(selector, value)
  }

  // Набрать в поле по букве: касание поля, затем текст; pace — мс на букву
  async type(selector: string, value: string, pace = 55): Promise<void> {
    await this.until(`поле «${selector}»`, () => this.eval<boolean>(`!!${this.input(selector)}`))
    await this.eval(`(() => {
      const input = ${this.input(selector)}
      const r = input.getBoundingClientRect()
      window.__promoTouch(r.left + Math.min(r.width / 2, 120), r.top + r.height / 2)
    })()`)
    await sleep(220)
    await this.put(selector, '')
    for (let i = 1; i <= value.length; i++) {
      await this.put(selector, value.slice(0, i))
      await sleep(pace)
    }
    await sleep(140)
  }

  // Поле по подписи (label с текстом) → селектор через временную метку
  async field(label: string): Promise<string> {
    const mark = 'promo-' + Math.random().toString(36).slice(2, 8)
    await this.until(`поле «${label}»`, () =>
      this.eval<boolean>(`(() => {
        const l = [...document.querySelectorAll('label')].find((x) => x.offsetParent !== null && x.innerText.trim().startsWith(${JSON.stringify(label)}))
        const input = l ? l.querySelector('input, textarea') ?? (l.htmlFor ? document.getElementById(l.htmlFor) : null) : null
        if (!input) return false
        input.setAttribute('data-promo', ${JSON.stringify(mark)})
        return true
      })()`),
    )
    return `[data-promo="${mark}"]`
  }

  // Селектор самого внутреннего блока с таким текстом (через временную метку) — для прокрутки и наезда
  async mark(text: string): Promise<string> {
    const mark = 'promo-' + Math.random().toString(36).slice(2, 8)
    await this.until(`блок «${text}»`, () =>
      this.eval<boolean>(`(() => {
        const all = [...document.querySelectorAll('main *')].filter((el) => el.offsetParent !== null && el.innerText && el.innerText.replace(/\\u00a0/g, ' ').includes(${JSON.stringify(text)}))
        const el = all.find((x) => ![...x.children].some((c) => all.includes(c)))
        if (!el) return false
        el.setAttribute('data-promo', ${JSON.stringify(mark)})
        return true
      })()`),
    )
    return `[data-promo="${mark}"]`
  }

  // Заказать колоду следующей тасовки на этом телефоне (боты, казино, стол на телефоне)
  async stack(top: string[]): Promise<void> {
    await this.eval(`(window.__promoStack(${JSON.stringify(top)}), true)`)
  }

  // Перевести часы телефона вперёд (переживает перезагрузку страницы)
  async skip(ms: number): Promise<void> {
    await this.eval(`(window.__promoShift += ${ms}, sessionStorage.setItem('promo.shift', String(window.__promoShift)), true)`)
  }

  // Кадр экрана: JPEG — для записи, PNG — чистый снимок
  async frame(format: 'jpeg' | 'png'): Promise<Buffer> {
    const { data } = await this.cdp.send<{ data: string }>('Page.captureScreenshot', format === 'jpeg' ? { format, quality: 92, optimizeForSpeed: true } : { format }, this.session)
    return Buffer.from(data, 'base64')
  }
}

// ─── Запись: дубль с нескольких телефонов, порезанный на планы ───────────────

export type Layout = 'one' | 'duo' | 'trio'
export type Accent = 'hit' | 'whoosh' | 'tick' | 'chip' | null
// Наезд камеры: телефон (номер среди показанных), точка его экрана, во сколько раз; hold — с первого кадра
export type Zoom = { phone?: number; x: number; y: number; scale: number; hold?: boolean }
export type ShotOptions = {
  name?: string
  show?: number[] // какие телефоны дубля в кадре (по умолчанию все)
  labels?: string[] // подписи над телефонами (по умолчанию — имена, у одного — нет)
  caption?: string | null // плашка: 2–6 слов; «|» — перенос
  gold?: boolean // плашка особой функции
  accent?: Accent // звук на склейке
  flash?: boolean // вспышка на склейке
  zoom?: Zoom
  // Крупный план под рядом телефонов: полоса экрана одного из них (номер среди показанных) высотой h точек —
  // от y или вокруг блока on (камера идёт за ним: стол меняет размер вместе с панелью хода); dy — сдвиг от его середины
  inset?: { phone: number; y?: number; on?: string; dy?: number; h?: number }
  beats?: number // длина плана в долях музыки (иначе — по записи, округлённо)
  mood?: Mood
  still?: string // имя чистого кадра для портфолио: середина плана, без подписи
}
export type Mood = 'intro' | 'groove' | 'special' | 'fast' | 'end'
export type Frame = { file: string; at: number; y?: number } // y — середина блока, за которым идёт крупный план
export type Take = { name: string; dir: string; names: string[]; height: number; tracks: Frame[][]; duration: number }
export type Shot = ShotOptions & { take: Take | null; from: number; to: number; card?: string; length: number }

export const BPM = 120
export const BEAT = 60 / BPM
const PACE = 1.3 // запись ускоряется: человек нажимает медленнее, чем зрителю хочется смотреть

export class Clip {
  private phones: Phone[]
  private take: Take
  private started = 0
  private before = 0
  private running = false
  private loops: Promise<void>[] = []
  private open: { options: ShotOptions; from: number } | null = null
  private tracking: { index: number; css: string } | null = null
  readonly shots: Shot[] = []

  private constructor(phones: Phone[], take: Take) {
    this.phones = phones
    this.take = take
  }

  // Снять дубль: всё, что делает act, пишется кадрами со всех телефонов. Возвращает планы для монтажа
  static async shoot(dir: string, name: string, phones: Phone[], act: (clip: Clip) => Promise<void>, height = SCREEN.height): Promise<Shot[]> {
    const take: Take = { name, dir: join(dir, name), names: phones.map((p) => p.name), height, tracks: phones.map(() => []), duration: 0 }
    for (let i = 0; i < phones.length; i++) await mkdir(join(take.dir, `p${i}`), { recursive: true })
    const clip = new Clip(phones, take)
    try {
      await act(clip)
    } finally {
      await clip.pause()
    }
    clip.close()
    take.duration = clip.before / 1000
    console.log(`  дубль ${name}: ${take.duration.toFixed(1)} с записи, кадров ${take.tracks.map((t) => t.length).join('/')}, планов ${clip.shots.length}`)
    return clip.shots
  }

  private now(): number {
    return this.before + (this.running ? Date.now() - this.started : 0)
  }

  private resume(): void {
    if (this.running) return
    this.started = Date.now()
    this.running = true
    this.loops = this.phones.map(async (phone, i) => {
      const track = this.take.tracks[i]
      while (this.running) {
        const at = this.now()
        const css = this.tracking?.index === i ? this.tracking.css : null
        const y = css ? await phone.eval<number | null>(`(() => { const el = document.querySelector(${JSON.stringify(css)}); if (!el) return null; const r = el.getBoundingClientRect(); return r.top + r.height / 2 })()`).catch(() => null) : null
        const data = await phone.frame('jpeg')
        if (!this.running && track.length) break
        const file = `p${i}/f${String(track.length + 1).padStart(5, '0')}.jpg`
        await writeFile(join(this.take.dir, file), data)
        track.push({ file, at: at / 1000, ...(y !== null ? { y } : {}) })
      }
    })
  }

  private async pause(): Promise<void> {
    if (!this.running) return
    this.before = this.now()
    this.running = false
    await Promise.all(this.loops)
  }

  private close(): void {
    if (!this.open) return
    const from = this.open.from
    const to = this.now() / 1000
    const o = this.open.options
    this.open = null
    if (to - from < 0.08) return
    const beats = o.beats ?? Math.max(1, Math.round((to - from) / PACE / BEAT))
    this.shots.push({ ...o, name: o.name ?? `${this.take.name}-${this.shots.length + 1}`, take: this.take, from, to, length: beats * BEAT })
  }

  // Новый план — с этого момента и до следующего плана (или конца дубля). Запись идёт с первого плана
  shot(options: ShotOptions = {}): void {
    this.close()
    const show = options.show ?? this.phones.map((_, i) => i)
    this.tracking = options.inset?.on ? { index: show[options.inset.phone], css: options.inset.on } : null
    this.resume()
    this.open = { options, from: this.now() / 1000 }
  }

  hold(ms: number): Promise<void> {
    return sleep(ms)
  }

  // За кадром: запись стоит, пока идёт off (ожидание, действия вне кадра)
  async cut(off: () => Promise<void>): Promise<void> {
    const was = this.running
    await this.pause()
    try {
      await off()
    } finally {
      if (was) this.resume()
    }
  }
}
