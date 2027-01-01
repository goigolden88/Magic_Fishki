// Снимки экранов для отчёта PR (Ш-202 Штаба, #182): npm run shots.
// Собирает сайт (vite build), поднимает vite preview (порт 4173) и ведёт Chrome без окна по экранам:
// «Настройки» → демо-игры, «Игры», «Игроки», «Вид стола» в «Настройках», «Играть», «Тренажёр» (#213; с «Чартами» —
// #214; только он — npm run shots -- trainer), «Стол на этом телефоне»
// (10 гостей, панель хода), «Против ботов» (мой ход, панель хода; после паса — «История раздач» за столом
// и в «Прошлых вечерах», #239; только она — npm run shots -- history), «Казино» (столы идут; на телефоне — ещё
// на шестерых), «Справка» (чипы групп, раздел «Игра», Р-131; только она — npm run shots -- help, раздел «Свои игры», #370,
// в трёх гаммах).
// Сервер комнат не нужен — всё без сети; комната — только в шаге «Показать» (#278), с подменённым на странице
// соединением (npm run shots -- pokazat). Демо-игры и гости — выдуманные (src/calc/demo.ts).
// Chrome — по DevTools-протоколу (обычный --screenshot не умеет нажимать кнопки), без сторонних библиотек.
// Размеры: 390 × 844 (телефон), 1366 × 768 (ноутбук), 1920 × 1080 (монитор); у каждого — своё хранилище.
// PNG — в shots/ (не в репо), имя — «ширина-номер-экран.png». Сбой — код выхода 1 и строка, какой экран.
// Гамма (Р-70): весь сценарий — в «Ночи», а затем «Клуб» и «День» — «Настройки», «Игры», «Играть», стол против ботов
// и «Играть» с полосой «Продолжить» (#209) («ширина-гамма-номер-экран.png»). SHOTS_THEME=club или day — весь сценарий в этой гамме (имена прежние), без остальных;
// «Места и панель» — тоже в ней (#211).
// Гамма выбирается касанием в «Настройках», как у человека.
// Шрифты (#218): снимок — после document.fonts.ready; на первом экране каждого размера оба шрифта должны быть загружены.
// Кнопки выбора (#238): в формах «Новая комната» (снимок 03g) и «Против ботов» и в «Виде стола» — каждая надпись
// внутри своей кнопки, кнопки ряда одной высоты, от 44 px; на телефоне — ещё на 320, 360 и 768 px, иначе сбой.
// npm run shots -- vybor — только эти три экрана на 390 и 1366.
// Запас времени (#223): «Новая комната» (03g) — со временем на ход и запасом; npm run shots -- zapas — только
// «Быстрая комната» в «Настройках» с запасом (05b), «Играть» и «Новая комната» на 390 и 1366.
// Стол на широком окне (#210): на каждом снимке стола на 1366 и 1920 — проверка, что ни одно место (.seat) не под
// панелью хода (.table-dock), иначе сбой; ещё — свой шаг «Места и панель» (2, 6 и 10 мест, «Крупная» при 100 и 70 %).
// npm run shots -- table — только этот шаг.
// Учёт вечера (#211): открытая «Демо: игра идёт» после записи выхода, закрытая «Демо: пятница» с итогом, второе
// касание «Удалить игру» (без удаления), карточка постоянного игрока с открытой заметкой (своё хранилище: постоянный
// и закрытая игра с ним — только там). npm run shots -- uchet — сценарий без столов покера: учёт, «Игроки»,
// «Настройки», казино, справка.
// Контраст (#211): после каждого снимка — замер на странице: текст к своему фону (не ниже 4,5 : 1, крупный —
// 3 : 1) и края кнопок и полей к тому, что под ними (3 : 1); что ниже — строкой «контраст …», по разу на гамму.
// Сбоем не считается: это подсказка для глаз, снимок — главное.
// «⚙ Стол» за столом с ботами (#243): открытая карточка посреди раздачи, на 390 и 1366, в «Ночи» и «Дне» (снимки 13a, 13b);
// npm run shots -- gear — только он.
// Имена у мест казино (#254): четыре гостя с именами 8–12 букв, холдем и омаха, на 360 и 390 px (снимки 04f, 04g),
// имя с многоточием — сбой; npm run shots -- imena — только они.
// Своя рубашка (#220): картинка в поле выбора файла через DevTools — «Вид стола» со «Своей» (08d) и казино до «Раздать»
// (04f-kazino-svoya-rubashka), потом «Удалить свою рубашку»; npm run shots -- rubashka — только она.
// Разделы «Настроек» сворачиваются (#234): «Настройки» — снимок по умолчанию (05) и с одним развёрнутым «Учётом игр»
// (05a); шаги, которым нужны карточки свёрнутого раздела, разворачивают его касанием заголовка (openSettings).
// Страддл (#222): стол на этом телефоне на 4 гостей — форма с галочкой (09c) и первая раздача со страддлом (09d);
// npm run shots -- straddl — только он и рестраддл (#378): стол на 6 гостей, цепочка до кнопки (09f-restraddl).
// Свои игры (#225): «Настройки» → «Добавить игру», правка (05c) и список (05d), форма «Новая комната» со своей игрой
// (03h-novaya-komnata-svoya-igra); npm run shots -- svoi — только они.
// Открытые карты своей игры (#226): правка «Три с открытой» (05e), список (05f) и стол против ботов, собранный
// правилами стола из готового состояния, — три карты, одна открытая (09e), и семь, две открытые (09f); входят в svoi.
// «Что нового» (#261): окно после обновления поверх «Игр» (14) и список целиком из «Настроек» (14b), на 390 и 1366;
// npm run shots -- chto — только они.
// Кулер (#262): стол против ботов, мой колл на ривере — флеш против фулл-хауса, «Кулер!» у обоих мест (16), на 390
// и 1366; npm run shots -- kuler — только он.
// «Синхронизация» (#265): раздел в «Настройках» на 390 px — не настроено (05i) и настроено с подставным GitHub на
// странице (05j); npm run shots -- sinhr — только они.
// Бомб-пот (#339): форма «Новая комната» с полями (03p) и строкой «карт не хватит» (03q), комната — «Следующая
// раздача — бомб-пот» с кнопкой ведущего (09p) и раздача бомб-пота с плашкой (09o), с замером; npm run shots -- bomb.
// Без общих карт и пятый круг торгов (#391): комната своей игры — стол, «Ход раздачи», вскрытие (09w), с замером центра
// стола; npm run shots -- bezstola. «Какая игра» в редакторе (#399): без общих карт и с ними, готовая «Пять карт» (05y) и её
// правила за столом (09v-pyat-kart-pravila); npm run shots -- vid.
// Дро в редакторе и 32 своих игры (#393, #428): готовые игры двумя группами, редактор дро, список (05z), форма комнаты
// со строкой, кто за стол не войдёт (03i), правила за столом (09v-dro-pravila); npm run shots -- vid-dro.
// Стад (#395): семь мест по семь и пять карт — первая и последняя улица, вскрытие (09z), с замером мест и карт, ещё и на
// 360 × 640; npm run shots -- stad. В редакторе (#396): готовые игры, раскладки, список (05zs), форма комнаты (03s), правила
// (09v-stad-pravila), справка; npm run shots -- vid-stad. Карты стада по улицам (#402): «Ход раздачи», история и «Текстом» (09z); npm run shots -- stad-ulitsy.
// Стад с bring-in (#403): редактор (05zt), полоса плательщика и соседа, метка, «Мои фишки», история, правила (09zt), справка
// (14zt); npm run shots -- bringin.
// «Программа вечера» за столом (#422): строка, смена игры, пропуск, кнопки ведущего (09zu); npm run shots -- programma. Набор в форме
// комнаты и в «Быстрой комнате» (#423): 03t, 05ze, 02h, справка (14zp); npm run shots -- nabor.
// Обмен карт (#400): шесть мест, мой и чужой черёд, ва-банк, «Ход раздачи» и история (09x); npm run shots -- dro.
// «Сообщить об ошибке или идее» (#363): окно из «Настроек» с раскрытым «Что приложится» (19), ответ 503 и текст после
// закрытия и открытия (19b), «Справка» с кнопкой внизу (19c), с подменённым на странице Воркером отзывов: вызов —
// один на двойное касание, тело — с видом и ловушкой; на 390 и 1366; npm run shots -- otzyv — только они.
// «Часы турнира» (#425): карточка на «Играть», настройка, расписание, экран часов (уровень, последняя минута, перерыв,
// пауза, подписи), «⚙» и итог (20…) — на 390 × 844, 844 × 390 (телефон лёжа — только здесь), 1366 и 1920, с замером;
// npm run shots -- chasy — только они. С игроками и деньгами (#426): настройка, «Игроки», победитель, места и призы, запись,
// двадцать длинных имён, пауза в «Дне» (21…) — на тех же размерах; npm run shots -- chasy-igroki.
// «Видеопокер» (#458): карточка на «Играть», до раздачи, карты отмечены, выигрыш, пустой счёт (22…) — на 360 × 740,
// 390 × 844, 740 × 360 (телефон лёжа), 1366 и 1920, с замером и настоящими клавишами; npm run shots -- video.
// «Закончить игру» без записи (#465): окно ведущего, второй шаг, экран ведущего и гостя после стирания (23…), на 390 и
// 1366, с замером и проверкой, что копия раздач стёрта; npm run shots -- konec. То же против ботов и на казино-столе (#466) — npm run shots -- konec-svoi.
// Под окном казино-стола на другом телефоне добавили покер (Р-173; 23i, 23j) — npm run shots -- konec-poker.
// Двое с одинаковым именем в казино (#469): раунд со стола и «Добавить раунд» (04l, 04m), на 390 и 1366; npm run shots -- tezki.
// Мазок пальцем по пустой сетке диапазона (#470): до и после (02i, 02j) на 360 × 740, замер на 320, 360 и 390; npm run shots --
// mazok. «Комната закрыта» со всеми, кто играл (25a), на 390 и 1366; npm run shots -- itog. Вместе — npm run shots -- mazok itog
// Телефон боком (Р-172): стол слева, панель хода справа (26…) — снимки на 844 × 390 и 740 × 360, замер ещё на 932 × 430 и
// 667 × 375; npm run shots -- bokom — только он.
// Chrome — google-chrome, google-chrome-stable или chromium; свой путь — переменная CHROME
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build, preview, runnerImport } from 'vite'
import { chipIcon } from './icons.ts'

const OUT = 'shots'
const PORT = 4173
const SITE = `http://localhost:${PORT}/Magic_Fishki/`
type Size = { name: string; width: number; height: number }
const SIZES: Size[] = [
  { name: '390', width: 390, height: 844 },
  { name: '1366', width: 1366, height: 768 },
  { name: '1920', width: 1920, height: 1080 },
]
const TIMEOUT = 20_000
const GUESTS = ['Аня', 'Боря', 'Вика', 'Гоша', 'Даша', 'Егор', 'Женя', 'Зоя', 'Илья', 'Катя'] // выдуманные гости стола
const BOTS_TIMEOUT = 60_000 // боты ходят через секунду; моя очередь может прийти не в первой раздаче
type Theme = 'night' | 'club' | 'day'
const THEME_BUTTONS: Record<Theme, string> = { night: 'Ночь', club: 'Клуб', day: 'День' } // кнопки «Оформления»
const FONTS = ['Golos Text', 'Geologica'] // шрифты приложения (src/fonts, #218): текст и заголовки
let runTheme: Theme = 'night' // гамма всего сценария (SHOTS_THEME)
let ownBackPicture = '' // файл картинки для своей рубашки (#220): пишет main во временную папку
const reported = new Set<string>() // замеры контраста, уже выведенные: гамма, что, цвета

// ─── Замер контраста (#211) ──────────────────────────────────────────────────

// Пара ниже нормы: что (текст, выключено, край), образец, где, цвет и фон, контраст и норма
type Low = { kind: string; text: string; where: string; fg: string; bg: string; ratio: number; need: number }

// Выполняется в странице (через toString — без ссылок наружу). Фон — всё, что под точкой (elementsFromPoint),
// снизу вверх: заливки с прозрачностью и opacity предков; градиент (сукно) — каждый его цвет, берётся худший.
// Фон картинкой — не замеряется. Крупный текст — от 1,2 rem жирным (от 600) или от 24 px
function contrastProbe(): Low[] {
  type Rgba = [number, number, number, number]
  type Rgb = [number, number, number]
  const COLOR = /rgba?\(([^)]*)\)/g
  const parse = (s: string): Rgba | null => {
    const m = /rgba?\(([^)]*)\)/.exec(s)
    if (!m) return null
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]
  }
  const over = (top: Rgba, below: Rgb, alpha = 1): Rgb => {
    const a = top[3] * alpha
    return [top[0] * a + below[0] * (1 - a), top[1] * a + below[1] * (1 - a), top[2] * a + below[2] * (1 - a)]
  }
  const lum = (c: Rgb): number => {
    const f = (v: number) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
  }
  const contrast = (a: Rgb, b: Rgb): number => {
    const x = lum(a)
    const y = lum(b)
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
  }
  const hex = (c: Rgb): string => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
  const opacityOf = (el: Element): number => {
    let o = 1
    for (let x: Element | null = el; x; x = x.parentElement) o *= parseFloat(getComputedStyle(x).opacity)
    return o
  }
  const where = (el: Element): string => {
    const name = (x: Element) => x.tagName.toLowerCase() + [...x.classList].map((c) => '.' + c).join('')
    const parent = el.parentElement?.closest('[class]')
    return el.classList.length > 0 || !parent ? name(el) : `${name(el)} в ${name(parent)}`
  }
  // Цвета под точкой x, y — снизу вверх до el (self — и его заливка); null — фон картинкой или el не под точкой
  const backdrops = (el: Element, x: number, y: number, self: boolean): Rgb[] | null => {
    const stack = document.elementsFromPoint(x, y)
    const i = stack.findIndex((s) => s === el || s.contains(el))
    if (i < 0) return null
    const layers = stack.slice(i).reverse()
    // Сквозь касания (pointer-events: none — подсказка поверх стола) под точкой нет: el и его предки до найденного
    const missed: Element[] = []
    for (let x: Element | null = el; x && x !== stack[i]; x = x.parentElement) missed.unshift(x)
    layers.push(...missed)
    if (!self && layers[layers.length - 1] === el) layers.pop()
    let all: Rgb[] = [[255, 255, 255]]
    for (const layer of layers) {
      const cs = getComputedStyle(layer)
      const o = opacityOf(layer)
      const fill = parse(cs.backgroundColor)
      if (fill && fill[3] > 0) all = all.map((c) => over(fill, c, o))
      const image = cs.backgroundImage
      if (image && image !== 'none') {
        if (image.includes('url(')) return null
        const stops = [...image.matchAll(COLOR)].map((m) => parse(m[0])).filter((s): s is Rgba => s !== null)
        if (stops.length > 0) all = all.flatMap((c) => stops.map((s) => over(s, c, o))).slice(0, 48)
      }
    }
    return all
  }
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const lows: Low[] = []
  const seen = new Set<string>()
  const add = (low: Low) => {
    const key = `${low.kind}|${low.fg}|${low.bg}|${low.need}`
    if (seen.has(key)) return
    seen.add(key)
    lows.push(low)
  }
  // Текст к своему фону: el — где он, rect — где на экране, color — его цвет
  const text = (el: Element, sample: string, rect: DOMRect) => {
    const cs = getComputedStyle(el)
    if (cs.visibility !== 'visible' || rect.width < 1 || rect.height < 1) return
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return
    const color = parse(cs.color)
    const o = opacityOf(el)
    if (!color || color[3] * o < 0.05) return // не видно: анимация, пустая подсказка
    const under = backdrops(el, x, y, true)
    if (!under) return
    const size = parseFloat(cs.fontSize)
    const need = (size >= 1.2 * rem && parseInt(cs.fontWeight, 10) >= 600) || size >= 24 ? 3 : 4.5
    let worst = Infinity
    let fg: Rgb = [0, 0, 0]
    let bg: Rgb = [0, 0, 0]
    for (const b of under) {
      const f = over(color, b, o)
      const k = contrast(f, b)
      if (k < worst) [worst, fg, bg] = [k, f, b]
    }
    if (worst >= need) return
    const off = el.closest(':disabled') !== null
    add({ kind: off ? 'выключено' : 'текст', text: sample.slice(0, 40), where: where(el), fg: hex(fg), bg: hex(bg), ratio: worst, need })
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const sample = (n.textContent ?? '').trim()
    const el = n.parentElement
    if (!sample || !el || el.closest('script, style, option')) continue
    const range = document.createRange()
    range.selectNodeContents(n)
    const rect = range.getClientRects()[0]
    if (rect) text(el, sample, rect)
  }
  // Значения полей и выбранное в select
  for (const el of document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input:not([type=checkbox]):not([type=radio]):not([type=range]), select, textarea',
  )) {
    const value = el instanceof HTMLSelectElement ? (el.selectedOptions[0]?.text ?? '') : el.value
    if (value.trim()) text(el, value.trim(), el.getBoundingClientRect())
  }
  // Края: кнопки и поля с рамкой, рамка победителя казино и стола — рамка или заливка к тому, что под ними, от 3 : 1
  for (const el of document.querySelectorAll('button, input, select, textarea, .casino-seat.winner, .casino-board.last, .seat.winner')) {
    const cs = getComputedStyle(el)
    if (parseFloat(cs.borderTopWidth) < 1 || cs.borderTopStyle === 'none' || el.matches(':disabled')) continue
    if (el instanceof HTMLInputElement && ['checkbox', 'radio', 'range'].includes(el.type)) continue
    const line = parse(cs.borderTopColor)
    if (!line || line[3] === 0) continue
    const r = el.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    if (r.width < 1 || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue
    const under = backdrops(el, x, y, false)
    if (!under) continue
    const o = opacityOf(el)
    const fill = parse(cs.backgroundColor) ?? [0, 0, 0, 0]
    let worst = Infinity
    let fg: Rgb = [0, 0, 0]
    let bg: Rgb = [0, 0, 0]
    for (const b of under) {
      const edge = over(line, b, o)
      const k = Math.max(contrast(edge, b), contrast(over(fill, b, o), b))
      if (k < worst) [worst, fg, bg] = [k, edge, b]
    }
    if (worst >= 3) continue
    const sample = (el instanceof HTMLElement ? el.innerText : '').trim().split('\n')[0] || el.getAttribute('aria-label') || el.getAttribute('placeholder') || ''
    add({ kind: 'край', text: sample.slice(0, 40), where: where(el), fg: hex(fg), bg: hex(bg), ratio: worst, need: 3 })
  }
  return lows
}

// ─── DevTools-протокол ───────────────────────────────────────────────────────

type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void }

class Cdp {
  private next = 0
  private pending = new Map<number, Pending>()
  private ws: WebSocket

  private constructor(ws: WebSocket) {
    this.ws = ws
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data)) as { id?: number; result?: unknown; error?: { message: string } }
      if (message.id === undefined) return
      const p = this.pending.get(message.id)
      if (!p) return
      this.pending.delete(message.id)
      if (message.error) p.reject(new Error(message.error.message))
      else p.resolve(message.result)
    })
  }

  static connect(url: string): Promise<Cdp> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url)
      ws.addEventListener('open', () => resolve(new Cdp(ws)))
      ws.addEventListener('error', () => reject(new Error('Нет связи с Chrome: ' + url)))
    })
  }

  send<T = Record<string, unknown>>(method: string, params: object = {}, sessionId?: string): Promise<T> {
    const id = ++this.next
    this.ws.send(JSON.stringify({ id, method, params, sessionId }))
    return new Promise<T>((resolve, reject) => this.pending.set(id, { resolve: (v) => resolve(v as T), reject }))
  }

  close(): void {
    this.ws.close()
  }
}

// Найти Chrome и поднять без окна; адрес DevTools — из его вывода
async function launchChrome(profile: string): Promise<{ process: ChildProcess; url: string }> {
  const candidates = process.env.CHROME ? [process.env.CHROME] : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  for (const binary of candidates) {
    const chrome = spawn(
      binary,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        '--no-first-run',
        '--lang=ru-RU',
        '--remote-debugging-port=0',
        `--user-data-dir=${profile}`,
        'about:blank',
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    )
    const url = await new Promise<string | null>((resolve) => {
      let log = ''
      chrome.on('error', () => resolve(null))
      chrome.on('exit', () => resolve(null))
      chrome.stderr?.on('data', (chunk: Buffer) => {
        log += chunk.toString()
        const match = /DevTools listening on (ws:\/\/\S+)/.exec(log)
        if (match) resolve(match[1])
      })
      setTimeout(() => resolve(null), 15_000)
    })
    if (url) return { process: chrome, url }
    chrome.kill('SIGKILL')
  }
  throw new Error(`нет Chrome: не запустился ни один из ${candidates.join(', ')} (свой путь — переменная CHROME)`)
}

// ─── Устройство: своё хранилище, своя страница ───────────────────────────────

class Device {
  private cdp: Cdp
  private session: string
  readonly size: Size
  private prefix: string // перед именем снимка: «club-» у снимков другой гаммы, иначе пусто
  private theme: string // гамма снимков этого устройства — для строк замера контраста

  private constructor(cdp: Cdp, session: string, size: Size, prefix: string) {
    this.cdp = cdp
    this.session = session
    this.size = size
    this.prefix = prefix
    this.theme = prefix ? prefix.slice(0, -1) : runTheme
  }

  static async open(cdp: Cdp, size: Size, prefix = ''): Promise<Device> {
    const { browserContextId } = await cdp.send<{ browserContextId: string }>('Target.createBrowserContext')
    const { targetId } = await cdp.send<{ targetId: string }>('Target.createTarget', { url: 'about:blank', browserContextId })
    const { sessionId } = await cdp.send<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true })
    await cdp.send('Page.enable', {}, sessionId)
    const device = new Device(cdp, sessionId, size, prefix)
    await device.metrics(size.height)
    return device
  }

  async goto(hash: string): Promise<void> {
    await this.cdp.send('Page.navigate', { url: SITE + hash }, this.session)
  }

  // Скрипт — в каждую новую страницу этого устройства до её скриптов (#265: подставной GitHub для снимка синхронизации)
  async beforeLoad(script: string): Promise<void> {
    await this.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: script }, this.session)
  }

  // Перезагрузить страницу (смена одного хеша её не перезагружает) и дождаться новой
  async reload(): Promise<void> {
    await this.eval('window.__beforeReload = true')
    await this.cdp.send('Page.reload', {}, this.session)
    const started = Date.now()
    while (Date.now() - started < TIMEOUT) {
      const fresh = await this.eval<boolean>("!window.__beforeReload && document.readyState === 'complete'").catch(() => false)
      if (fresh) return
      await sleep(200)
    }
    throw new Error('страница не перезагрузилась')
  }

  async eval<T>(expression: string): Promise<T> {
    const r = await this.cdp.send<{ result: { value: T }; exceptionDetails?: { exception?: { description?: string }; text: string } }>(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true },
      this.session,
    )
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }

  // Ждать, пока на экране появится текст
  async waitText(text: string, timeout = TIMEOUT): Promise<void> {
    const started = Date.now()
    while (Date.now() - started < timeout) {
      const found = await this.eval<boolean>(`!!document.body && document.body.innerText.includes(${JSON.stringify(text)})`).catch(() => false)
      if (found) return
      await sleep(200)
    }
    const screen = await this.eval<string>('document.body ? document.body.innerText : ""').catch(() => '')
    throw new Error(`не дождался «${text}». На экране:\n${screen.slice(0, 1500)}`)
  }

  // Ждать, пока на экране появится элемент selector
  async waitFor(selector: string, timeout = TIMEOUT): Promise<void> {
    const started = Date.now()
    while (Date.now() - started < timeout) {
      const found = await this.eval<boolean>(`!!document.querySelector(${JSON.stringify(selector)})`).catch(() => false)
      if (found) return
      await sleep(200)
    }
    throw new Error(`не дождался ${selector} на экране`)
  }

  // Нажать видимую кнопку или ссылку по тексту: сначала точное совпадение, потом начало
  async click(text: string): Promise<void> {
    const done = await this.eval<boolean>(`(() => {
      const text = ${JSON.stringify(text)}
      const all = [...document.querySelectorAll('button, a, label')].filter((el) => el.offsetParent !== null && !el.disabled)
      const el = all.find((e) => e.innerText.trim() === text) || all.find((e) => e.innerText.trim().startsWith(text))
      if (!el) return false
      el.click()
      return true
    })()`)
    if (!done) throw new Error(`нет кнопки «${text}»`)
  }

  // Выбрать файл в поле <input type="file"> (#220) — как человек в окне выбора файла: через DevTools
  async setFile(selector: string, path: string): Promise<void> {
    const { root } = await this.cdp.send<{ root: { nodeId: number } }>('DOM.getDocument', {}, this.session)
    const { nodeId } = await this.cdp.send<{ nodeId: number }>('DOM.querySelector', { nodeId: root.nodeId, selector }, this.session)
    if (!nodeId) throw new Error(`нет поля ${selector}`)
    await this.cdp.send('DOM.setFileInputFiles', { files: [path], nodeId }, this.session)
  }

  // Вписать текст в поле: значение — через свойство поля и событие input, иначе React его не заметит
  async type(selector: string, text: string): Promise<void> {
    const done = await this.eval<boolean>(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)})
      if (!el) return false
      const kind = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
      Object.getOwnPropertyDescriptor(kind.prototype, 'value').set.call(el, ${JSON.stringify(text)})
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    })()`)
    if (!done) throw new Error(`нет поля ${selector}`)
  }

  // Настоящее касание точки окна (#425): нажатие из скрипта (click) браузер касанием не считает и звук не открывает
  async touch(x: number, y: number): Promise<void> {
    for (const type of ['mousePressed', 'mouseReleased']) {
      await this.cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }, this.session)
    }
  }

  // Палец на экране (#470): лёг, прошёл в точку, убран (без точки)
  async finger(type: 'touchStart' | 'touchMove' | 'touchEnd', point?: { x: number; y: number }): Promise<void> {
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] }, this.session)
  }

  // Настоящая клавиша (#458): цифра или Enter — с фокусом там, где он на странице
  async key(key: string): Promise<void> {
    const enter = key === 'Enter'
    const code = { key, code: enter ? key : `Digit${key}`, windowsVirtualKeyCode: enter ? 13 : key.charCodeAt(0) }
    await this.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', text: enter ? '\r' : key, ...code }, this.session)
    await this.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...code }, this.session)
  }

  // Системное «Уменьшить движение» (#458)
  async reduceMotion(on: boolean): Promise<void> {
    await this.cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: on ? 'reduce' : '' }] }, this.session)
  }

  private metrics(height: number, width = this.size.width): Promise<unknown> {
    return this.cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 }, this.session)
  }

  // Окно другой ширины — на время замера (#238); без числа — снова своя
  async setWidth(width = this.size.width): Promise<void> {
    await this.metrics(this.size.height, width)
    await sleep(300)
  }

  // Окно другого размера (Р-172): телефон повернули или открылась клавиатура; без чисел — снова своё
  async setWindow(width = this.size.width, height = this.size.height): Promise<void> {
    await this.metrics(height, width)
    await sleep(400)
  }

  // Снимок. whole — страница целиком: длинная вытягивается на время снимка во всю высоту.
  // Стол (боты) — только первый экран: он и так на весь экран, панель хода — внизу
  async shot(file: string, whole = true): Promise<void> {
    await this.eval('document.fonts.ready.then(() => true)') // шрифты из src/fonts догрузились (#218)
    await sleep(400) // перерисовка
    const height = whole ? await this.eval<number>('Math.max(document.documentElement.scrollHeight, innerHeight)') : this.size.height
    if (height > this.size.height) {
      await this.metrics(height)
      await sleep(300)
    }
    const { data } = await this.cdp.send<{ data: string }>('Page.captureScreenshot', { format: 'png' }, this.session)
    const lows = await this.eval<Low[]>(`(${contrastProbe.toString()})()`).catch((error: unknown) => {
      console.log('  контраст не замерен:', error instanceof Error ? error.message.split('\n')[0] : error)
      return [] as Low[]
    })
    if (height > this.size.height) await this.metrics(this.size.height)
    const path = join(OUT, `${this.size.name}-${this.prefix}${file}.png`)
    await writeFile(path, Buffer.from(data, 'base64'))
    console.log('  снимок', path)
    for (const low of lows) {
      const key = `${this.theme}|${low.kind}|${low.fg}|${low.bg}|${low.need}`
      if (reported.has(key)) continue
      reported.add(key)
      const ratio = low.ratio.toFixed(2).replace('.', ',')
      console.log(`  контраст ${this.theme}: ${ratio} : 1 (нужно ${String(low.need).replace('.', ',')}) — ${low.kind} «${low.text}», ${low.where}: ${low.fg} на ${low.bg}`)
    }
  }

  // Снимок стола покера — первый экран; на широком окне (#210) сначала — ни одно место не под панелью хода
  // Без лишней паузы: боты ходят раз в секунду, а следующий шаг может ждать их раздачу (#194)
  async tableShot(file: string): Promise<void> {
    await seatsClearOfDock(this)
    await this.shot(file, false)
  }

  // Оба шрифта приложения (#218) загружены: иначе снимки были бы системным шрифтом
  async fontsLoaded(): Promise<void> {
    const loaded = await this.eval<string[]>(
      "document.fonts.ready.then(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/[\"']/g, '')))",
    )
    const missing = FONTS.filter((family) => !loaded.includes(family))
    if (missing.length > 0) throw new Error(`не загрузился шрифт ${missing.join(', ')} (загружены: ${loaded.join(', ') || 'ни одного'})`)
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Стол на широком и не высоком окне (#210): панель хода — поверх правого нижнего угла стола, и ни одно место
// не под ней — прямоугольники каждого .seat и .table-dock не пересекаются, иначе сбой. Заодно — замер: самое
// крупное место в процентах слоя мест (SEAT_W_WIDE, SEAT_H_WIDE в src/calc/pokerLayout.ts)
async function seatsClearOfDock(d: Device): Promise<void> {
  if (d.size.width < 1024 || d.size.width < d.size.height) return
  const r = await d.eval<{ seats: number; hits: string[]; w: number; h: number; dock: string }>(`(() => {
    const dock = document.querySelector('.table-dock').getBoundingClientRect()
    const layer = document.querySelector('.spots').getBoundingClientRect()
    const seats = [...document.querySelectorAll('.seat')]
    const hits = []
    let w = 0
    let h = 0
    for (const el of seats) {
      const s = el.getBoundingClientRect()
      w = Math.max(w, (s.width * 100) / layer.width)
      h = Math.max(h, (s.height * 100) / layer.height)
      const open = dock.width > 0 && dock.height > 0 // панели нет — пустой блок без высоты
      if (open && s.left < dock.right && dock.left < s.right && s.top < dock.bottom && dock.top < s.bottom) {
        hits.push((el.querySelector('.seat-name') || el).textContent.trim())
      }
    }
    const pct = (n) => Math.round(n * 10) / 10
    return {
      seats: seats.length,
      hits,
      w: pct(w),
      h: pct(h),
      dock: Math.round(dock.width) + ' × ' + Math.round(dock.height) + ' px с ' + pct(((dock.left - layer.left) * 100) / layer.width) + ' % по ширине, ' + pct(((dock.top - layer.top) * 100) / layer.height) + ' % по высоте слоя мест',
    }
  })()`)
  if (r.seats === 0) throw new Error('за столом нет мест')
  console.log(`  мест ${r.seats}: самое крупное — ${r.w} × ${r.h} % слоя мест; панель ${r.dock}`)
  if (r.hits.length > 0) throw new Error(`места под панелью хода: ${r.hits.join(', ')}`)
}

// Ряды кнопок выбора (#238): .amounts и строки (.row, .dock-row) с кнопками выбора (aria-pressed). У каждой видимой
// кнопки надпись внутри (scrollWidth <= clientWidth) и не за краем окна, высота — от 44 px, кнопки ряда — одной
// высоты. На телефоне — ещё на 320, 360 и 768 px (окно на время замера), на широком — на своей ширине.
// Иначе сбой — с текстом кнопки и шириной окна
const CHOICE_WIDTHS = [320, 360, 390, 768]

// rows — свой ряд кнопок (не выбора), например '.mode-buttons' карточек «Играть» (#376): замер тот же
async function choicesFit(d: Device, where: string, rows?: string): Promise<void> {
  const widths = d.size.width < 600 ? CHOICE_WIDTHS : [d.size.width]
  const bad: string[] = []
  let checked = 0
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<{ buttons: number; bad: string[] }>(`(() => {
      const own = ${JSON.stringify(rows ?? '')}
      const rows = own ? [...document.querySelectorAll(own)] : [...document.querySelectorAll('.amounts, .row, .dock-row')].filter(
        (row) => row.classList.contains('amounts') || row.querySelector(':scope > button[aria-pressed]'),
      )
      const bad = []
      let buttons = 0
      for (const row of rows) {
        const all = [...row.children].filter((b) => b.tagName === 'BUTTON' && b.offsetParent !== null)
        const heights = []
        for (const b of all) {
          buttons++
          const label = b.innerText.trim().replace(/\\s+/g, ' ')
          const box = b.getBoundingClientRect()
          heights.push(Math.round(box.height))
          if (b.scrollWidth > b.clientWidth) bad.push('«' + label + '» вылезает: ' + b.scrollWidth + ' из ' + b.clientWidth + ' px')
          if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push('«' + label + '» за краем окна')
          if (box.height < 44) bad.push('«' + label + '» ниже 44 px: ' + Math.round(box.height))
        }
        if (heights.length > 1 && Math.max(...heights) - Math.min(...heights) > 1) {
          bad.push('ряд «' + all.map((b) => b.innerText.trim()).join(' / ') + '» разной высоты: ' + heights.join(', ') + ' px')
        }
      }
      return { buttons, bad }
    })()`)
    checked += r.buttons
    bad.push(...r.bad.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  кнопки выбора, ${where}: ${checked} замеров на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`кнопки выбора не по содержимому (${where}):\n${bad.join('\n')}`)
}

// Шаг сценария: сбой — с названием экрана и размером
async function screen(name: string, size: Size, run: () => Promise<void>): Promise<void> {
  try {
    await run()
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error)
    throw new Error(`Экран «${name}», ${size.width} × ${size.height}: ${why}`)
  }
}

// ─── Сценарий ────────────────────────────────────────────────────────────────

// Раздел «Настроек» (#234): заголовок — кнопка; свёрнут — развернуть касанием (open = false — свернуть), как человек
async function settingsGroup(d: Device, group: string, open = true): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < TIMEOUT) {
    const state = await d.eval<string>(`(() => {
      const b = [...document.querySelectorAll('button.group-toggle')]
        .find((e) => e.textContent.replace(/[▸▾]/g, '').trim() === ${JSON.stringify(group)})
      if (!b) return 'нет'
      if (b.getAttribute('aria-expanded') === ${JSON.stringify(String(open))}) return 'готово'
      b.click()
      return 'нажато'
    })()`).catch(() => 'нет')
    if (state === 'готово') return
    await sleep(200)
  }
  throw new Error(`раздел «${group}» не ${open ? 'развернулся' : 'свернулся'}`)
}

// Группа ситуаций «Чартов» (#375): заголовок — кнопка с названием, числом и ▸ / ▾; свёрнута — раскрыть касанием
async function chartGroup(d: Device, title: string, open = true): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < TIMEOUT) {
    const state = await d.eval<string>(`(() => {
      const b = [...document.querySelectorAll('.chart-group-title button.group-toggle')]
        .find((e) => e.querySelector('.grow').textContent.trim() === ${JSON.stringify(title)})
      if (!b) return 'нет'
      if (b.getAttribute('aria-expanded') === ${JSON.stringify(String(open))}) return 'готово'
      b.click()
      return 'нажато'
    })()`).catch(() => 'нет')
    if (state === 'готово') return
    await sleep(200)
  }
  throw new Error(`группа «${title}» не ${open ? 'раскрылась' : 'свернулась'}`)
}

// Компактная кнопка ситуации по надписи («BB 14» — позиция соперника и размер)
async function chartSituation(d: Device, text: string): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const b = [...document.querySelectorAll('.chart-sits button')]
      .find((e) => e.offsetParent !== null && e.innerText.replace(/\\s+/g, ' ').trim() === ${JSON.stringify(text)})
    if (!b) return false
    b.click()
    return true
  })()`)
  if (!done) throw new Error(`нет кнопки ситуации «${text}»`)
}

// Карточка выбора «Чартов» (#375): кнопки позиций, групп и ситуаций — от 44 px, надпись внутри, не за краем окна,
// страница без прокрутки вбок; на 320 px компактные кнопки — не меньше трёх в ряд. На телефоне — на 320, 360, 390 px
async function chartPickFit(d: Device, where: string): Promise<void> {
  const phone = d.size.width < 600
  const widths = phone ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  let checked = 0
  for (const width of widths) {
    if (phone) await d.setWidth(width) // каждая ширина — своей: 390 после 360 тоже выставляется
    const r = await d.eval<{ buttons: number; bad: string[] }>(`(() => {
      const bad = []
      const all = [...document.querySelectorAll('.chart-pick button')].filter((b) => b.offsetParent !== null)
      for (const b of all) {
        const label = b.innerText.trim().replace(/\\s+/g, ' ')
        const box = b.getBoundingClientRect()
        if (b.scrollWidth > b.clientWidth) bad.push('«' + label + '» вылезает: ' + b.scrollWidth + ' из ' + b.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push('«' + label + '» за краем окна')
        if (box.height < 44) bad.push('«' + label + '» ниже 44 px: ' + Math.round(box.height))
      }
      const page = document.documentElement
      if (page.scrollWidth - page.clientWidth > 0) bad.push('прокрутка вбок: ' + (page.scrollWidth - page.clientWidth) + ' px')
      if (innerWidth <= 320) {
        for (const grid of document.querySelectorAll('.chart-sits')) {
          const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length
          if (cols < 3) bad.push('«' + grid.getAttribute('aria-label') + '»: в ряд ' + cols + ' кнопки')
        }
      }
      return { buttons: all.length, bad }
    })()`)
    checked += r.buttons
    bad.push(...r.bad.map((line) => `${width} px: ${line}`))
  }
  if (phone) await d.setWidth()
  console.log(`  карточка выбора «Чартов», ${where}: ${checked} замеров на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`карточка выбора «Чартов» не по содержимому (${where}):\n${bad.join('\n')}`)
}

// Подставной GitHub для снимка «Синхронизация настроена» (#265): до скриптов страницы — выдуманные репо и токен
// в памяти браузера и fetch, который на api.github.com отвечает как пустой репо с README и принимает коммит;
// остальные адреса — настоящим fetch. Срок токена — заголовком ответа, как у GitHub
const FAKE_GITHUB = `(() => {
  try {
    if (location.protocol !== 'http:') return
    localStorage.setItem('fishki.sync.repo', 'vasya-test/fishki-data')
    localStorage.setItem('fishki.sync.token', 'github_pat_vydumannyj_dlya_snimka')
  } catch (e) { return }
  const real = window.fetch.bind(window)
  window.fetch = async (input, init = {}) => {
    const url = String(input instanceof Request ? input.url : input)
    if (!url.startsWith('https://api.github.com/')) return real(input, init)
    const method = (init.method || 'GET').toUpperCase()
    const json = (body) => new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'github-authentication-token-expiration': '2027-11-01 12:00:00 +0300' },
    })
    if (url.includes('/git/ref/heads/')) return json({ object: { sha: 'c0' } })
    if (url.includes('/git/trees/') && method === 'GET') return json({ tree: [{ path: 'README.md', sha: 'r0', type: 'blob' }] })
    if (url.endsWith('/git/trees')) return json({ sha: 't1' })
    if (url.endsWith('/git/commits')) return json({ sha: 'c1' })
    if (url.includes('/git/refs/heads/')) return json({})
    return json({ full_name: 'vasya-test/fishki-data', private: true, default_branch: 'main', permissions: { push: true } })
  }
})()`

// «Синхронизация» в «Настройках» (#265) на 390 px: не настроено (05i) и настроено — с подставным GitHub, после
// обмена (05j). npm run shots -- sinhr — только они
async function syncOnly(cdp: Cdp): Promise<void> {
  const size = SIZES[0]
  console.log(`Синхронизация, ${size.width} × ${size.height}`)
  const d = await Device.open(cdp, size)
  await screen('Синхронизация', size, async () => {
    await openSettings(d, 'Синхронизация')
    await d.waitText('Как завести репозиторий и токен')
    await d.shot('05i-sinhronizaciya')
  })
  const s = await Device.open(cdp, size)
  await s.beforeLoad(FAKE_GITHUB)
  await screen('Синхронизация настроена', size, async () => {
    await openSettings(s, 'Синхронизация')
    await s.waitText('Отправлено в')
    await s.waitText('Токен действует до')
    await s.shot('05j-sinhronizaciya-nastroena')
  })
}

// Открыть «Настройки» и развернуть нужные разделы (#234): в первый раз развёрнуто только «Оформление».
// Уже открыты — перезагрузить: тот же адрес страницу не перезагружает, и раскрытые карточки остались бы раскрытыми,
// а кнопка заголовка прежней страницы ответила бы раньше новой
async function openSettings(d: Device, ...groups: string[]): Promise<void> {
  if ((await d.eval<string>('location.hash')) === '#/settings') await d.reload()
  else await d.goto('#/settings')
  await d.waitFor('button.group-toggle')
  for (const group of groups) await settingsGroup(d, group)
}

// «Настройки»: гамма — касанием в «Оформлении» («Ночь» не выбрана — как у того, кто не выбирал), снимок по умолчанию
// (развёрнуто только «Оформление») и с одним развёрнутым «Учётом игр» (#234), демо-игры
async function settingsStep(d: Device, theme: Theme): Promise<void> {
  await screen('Настройки', d.size, async () => {
    await openSettings(d)
    await d.waitText('Демо-данные')
    await d.fontsLoaded() // первый экран каждого размера
    await pickTheme(d, theme)
    await d.shot('05-nastroyki')
    await settingsGroup(d, 'Оформление', false)
    await settingsGroup(d, 'Учёт игр')
    await d.waitText('Курс новой игры')
    await d.shot('05a-nastroyki-uchet')
    // Демо-игры (Р-04) — для «Игр» и казино
    await settingsGroup(d, 'Демо-данные')
    await d.click('Добавить демо-данные')
    await d.waitText('Добавлено демо-игр')
  })
}

// Учёт вечера (#211): открытая игра после записи выхода, закрытая с итогом и переводами, второе касание «Удалить игру»
async function accountingStep(d: Device): Promise<void> {
  await screen('Игра идёт', d.size, async () => {
    await d.goto('#/')
    await d.waitText('Демо: игра идёт')
    await d.click('Демо: игра идёт')
    await d.waitText('Закрыть игру')
    await recordExit(d, 'Вера', 1000) // у Веры выхода не было; 1 000 из 1 500 — игра не сходится на 500 фишек
    await d.waitText('Не хватает 500 фишек')
    await d.shot('10-igra')
  })
  await screen('Итог', d.size, async () => {
    await d.goto('#/')
    await d.waitText('Демо: пятница')
    await d.click('Демо: пятница')
    await d.waitText('Открыть снова')
    await d.shot('11-itog')
  })
  await screen('Удалить игру', d.size, async () => {
    await d.click('Удалить игру')
    await d.waitText('Точно удалить')
    await d.shot('13-udalit')
    await d.click('Отмена') // игру не удалять
    await d.waitText('Удалить игру')
  })
}

// Карточка постоянного игрока — своё хранилище: постоянные «Аня» и «Боря», закрытая игра с ними (закуп по умолчанию,
// выходы 1 500 и 500); в карточке Ани — открытая заметка с выбранным цветом. Постоянные — только здесь:
// у остальных шагов (столы, казино) участников они бы поменяли
async function playerStep(cdp: Cdp, size: Size, theme: Theme): Promise<void> {
  await screen('Карточка игрока', size, async () => {
    const d = await Device.open(cdp, size)
    await openSettings(d, 'Игроки')
    await d.waitText('Постоянные игроки')
    await pickTheme(d, theme)
    for (const name of ['Аня', 'Боря']) {
      await d.type('input[placeholder="Имя игрока"]', name)
      await submit(d, 'input[placeholder="Имя игрока"]')
      await d.waitText(name)
    }
    await d.goto('#/')
    await d.click('Записать игру')
    await d.click('Вручную')
    await d.waitText('Новая игра')
    await d.waitText('Участники: 2 из 2')
    await d.click('Создать')
    await d.waitText('Записать всем закуп')
    await d.click('Да')
    await d.waitText('Закрыть игру')
    await recordExit(d, 'Аня', 1500)
    await recordExit(d, 'Боря', 500)
    await d.click('Закрыть игру')
    await d.waitText('Открыть снова')
    await d.goto('#/players')
    await d.waitText('Аня')
    await d.click('Аня')
    await d.waitText('За всё время')
    await d.click('Написать заметку')
    await d.waitFor('button.note-color')
    await d.eval("(document.querySelector('button.note-color').click(), true)")
    await d.waitFor('button.note-color.on')
    await d.shot('12-igrok')
  })
}

// Копии закрытой игры в прошлом году — прямо в IndexedDB страницы (у формы «Новая игра» даты нет): «Пятница» —
// у Ани +1 000 фишек, «Суббота» — Аня +500; обе — 28 и 29 декабря прошлого года. Выдуманные, без демо
const LAST_YEAR_GAMES = `new Promise((resolve, reject) => {
  const open = indexedDB.open('magic_fishki')
  open.onerror = () => reject(open.error)
  open.onsuccess = () => {
    const db = open.result
    const tx = db.transaction('games', 'readwrite')
    const store = tx.objectStore('games')
    const all = store.getAll()
    all.onsuccess = () => {
      const game = all.result.find((g) => g.closed && !g.demo)
      if (!game) return reject(new Error('нет закрытой игры'))
      const year = Number(game.date.slice(0, 4)) - 1
      const copy = (id, day, name, out) => {
        const date = year + '-12-' + day
        const entries = game.entries.map((e, i) => {
          const at = date + 'T20:00:00.000Z'
          if (e.kind !== 'cashout') return { ...e, id: id + '-' + i, at }
          const who = game.players.find((p) => p.id === e.playerId)
          return { ...e, id: id + '-' + i, at, chips: out[who.name] }
        })
        store.put({ ...game, id, name, date, entries, updatedAt: date + 'T23:00:00.000Z' })
      }
      copy('shots-friday', '28', 'Пятница', { 'Аня': 2000, 'Боря': 0 })
      copy('shots-saturday', '29', 'Суббота', { 'Аня': 1500, 'Боря': 500 })
    }
    tx.oncomplete = () => resolve(true)
    tx.onerror = () => reject(tx.error)
  }
})`

// «Игроки» по годам (#328): постоянные «Аня» и «Боря», закрытая игра сегодня и две — в прошлом году;
// снимок по умолчанию — текущий год (07b), затем касание «Всё время» (07c); npm run shots -- gody — только он,
// на 390 и 1366
async function playersYearsOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Игроки по годам, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Игроки по годам', size, async () => {
      await openSettings(d, 'Игроки')
      await d.waitText('Постоянные игроки')
      await pickTheme(d, runTheme)
      for (const name of ['Аня', 'Боря']) {
        await d.type('input[placeholder="Имя игрока"]', name)
        await submit(d, 'input[placeholder="Имя игрока"]')
        await d.waitText(name)
      }
      await d.goto('#/')
      await d.waitText('Записать игру')
      await d.click('Записать игру')
      await d.click('Вручную')
      await d.waitText('Участники: 2 из 2')
      await d.click('Создать')
      await d.waitText('Записать всем закуп')
      await d.click('Да')
      await d.waitText('Закрыть игру')
      await recordExit(d, 'Аня', 1500)
      await recordExit(d, 'Боря', 500)
      await d.click('Закрыть игру')
      await d.waitText('Открыть снова')
      await d.eval(LAST_YEAR_GAMES)
      await d.goto('#/players')
      await d.waitText('Аня')
      // По умолчанию — текущий год (в нём игра); касание «Всё время» — все три игры
      const year = await d.eval<number>('new Date().getFullYear()')
      await d.waitText(`из 1 за ${year}`)
      await d.shot('07b-igroki-god')
      await d.click('Всё время')
      await d.waitText('из 3 за всё время')
      await d.shot('07c-igroki-vse-vremya')
    })
  }
}

// Пока «Настройки» открыты, в базу приходит «Гена» — как из другой вкладки: экран о нём не знает
const ANOTHER_TAB = `new Promise((resolve, reject) => {
  const open = indexedDB.open('magic_fishki')
  open.onerror = () => reject(open.error)
  open.onsuccess = () => {
    const tx = open.result.transaction('settings', 'readwrite')
    const store = tx.objectStore('settings')
    const old = store.get('settings')
    old.onsuccess = () => {
      const at = new Date().toISOString()
      store.put({ ...old.result, players: [...old.result.players, { id: 'shots-gena', name: 'Гена', updatedAt: at }], updatedAt: at }, 'settings')
    }
    tx.oncomplete = () => { open.result.close(); resolve(true) }
    tx.onerror = () => reject(tx.error)
  }
})`

// «Постоянные игроки» (#453): завести троих, переименовать, переставить, убрать; тем временем пришёл четвёртый —
// правка окна сравнения его не стирает; после перезагрузки список тот же. npm run shots -- postoyannye
async function regularsOnly(cdp: Cdp): Promise<void> {
  const press = (d: Device, name: string, label: string) =>
    d.eval(`(() => {
      const row = [...document.querySelectorAll('li.item')].find((li) => li.firstElementChild.textContent === ${JSON.stringify(name)})
      row.querySelector('button[aria-label=${JSON.stringify(label)}]').click()
      return true
    })()`)
  const list = async (d: Device, ...expected: string[]) => {
    const names = '[...document.querySelectorAll(\'li.item > .grow\')].map((el) => el.textContent).join(\', \')'
    for (let i = 0; i < 50 && (await d.eval<string>(names)) !== expected.join(', '); i++) await new Promise((r) => setTimeout(r, 100))
    const shown = await d.eval<string>(names)
    if (shown !== expected.join(', ')) throw new Error(`в списке «${shown}», а не «${expected.join(', ')}»`)
  }
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Постоянные игроки, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Постоянные игроки', size, async () => {
      await openSettings(d, 'Игроки')
      await d.waitText('Постоянные игроки')
      await pickTheme(d, runTheme)
      for (const name of ['Аня', 'Боря', 'Вера']) {
        await d.type('input[placeholder="Имя игрока"]', name)
        await submit(d, 'input[placeholder="Имя игрока"]')
        await d.waitText(name)
      }
      await press(d, 'Боря', 'Переименовать')
      await d.waitFor('input[aria-label="Новое имя"]')
      await d.type('input[aria-label="Новое имя"]', 'Борис')
      await submit(d, 'input[aria-label="Новое имя"]')
      await list(d, 'Аня', 'Борис', 'Вера')
      await press(d, 'Вера', 'Выше')
      await list(d, 'Аня', 'Вера', 'Борис')
      await d.eval('(window.confirm = () => true, true)')
      await press(d, 'Аня', 'Удалить')
      await list(d, 'Вера', 'Борис')
      await d.eval(ANOTHER_TAB)
      await d.eval(`(document.querySelector('button[aria-label="Больше"]').click(), true)`)
      await list(d, 'Вера', 'Борис', 'Гена')
      await openSettings(d, 'Игроки')
      await list(d, 'Вера', 'Борис', 'Гена')
      const step = await d.eval<string>(`document.querySelector('.stepper-value').textContent`)
      if (step !== '6') throw new Error(`окно сравнения ${step}, а не 6`)
      await choicesFit(d, 'Постоянные игроки', 'li.item')
      await d.shot('05zz-postoyannye')
    })
  }
}

// Прошлые игры для «Найти в играх» (#454) — прямо в IndexedDB: Аня — в списке, но в играх гостем; Боря — по связи
// (его уберут из списка); длинное имя — связь с тем, кого в списке нет; Вера и Дима — гости; Юля — в незакрытой
const FOUND_NAME = 'Константин Преображенский-Воскресенский'
const FOUND_GAMES = `new Promise((resolve, reject) => {
  const open = indexedDB.open('magic_fishki')
  open.onerror = () => reject(open.error)
  open.onsuccess = () => {
    const tx = open.result.transaction(['games', 'settings'], 'readwrite')
    const settings = tx.objectStore('settings').get('settings')
    settings.onsuccess = () => {
      const borya = settings.result.players.find((p) => p.name === 'Боря').id
      const long = { name: ${JSON.stringify(FOUND_NAME)}, regularId: 'shots-lost' }
      const nights = [
        [{ name: 'Аня' }, { name: 'Боря', regularId: borya }, long, { name: 'Вера' }],
        [{ name: 'Аня' }, { name: 'Вера' }, long],
        [{ name: 'Вера' }, { name: 'Дима' }],
        [{ name: 'Юля' }, { name: 'Вера' }],
      ]
      nights.forEach((who, i) => {
        const id = 'shots-found-' + i
        const at = '2026-10-0' + (i + 1) + 'T20:00:00.000Z'
        const players = who.map((p, k) => ({ id: id + '-' + k, ...p }))
        const entry = (p, kind, chips) => ({ id: p.id + kind, playerId: p.id, kind, chips, at })
        const entries = players.flatMap((p, k) => [entry(p, 'buyin', 1000), entry(p, 'cashout', k === 0 ? 1500 : k === 1 ? 500 : 1000)])
        tx.objectStore('games').put({ id, name: 'Вечер ' + (i + 1), date: at.slice(0, 10), rate: 0.5, players, entries, closed: i < 3, updatedAt: at })
      })
    }
    tx.oncomplete = () => { open.result.close(); resolve(true) }
    tx.onerror = () => reject(tx.error)
  }
})`

// Развёрнутый «Найти в играх»: имена и подписи внутри своих строк и окна, строки и кнопки — от 44 px, прокрутки вбок
// нет; на телефоне — на всех ширинах CHOICE_WIDTHS
async function foundFit(d: Device): Promise<void> {
  const widths = d.size.width < 600 ? CHOICE_WIDTHS : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    else await d.setWidth()
    const lines = await d.eval<string[]>(`(() => {
      const bad = []
      const page = document.documentElement
      if (page.scrollWidth > page.clientWidth) bad.push('прокрутка вбок: ' + (page.scrollWidth - page.clientWidth) + ' px')
      const box = document.querySelector('.found-player').closest('fieldset')
      const rows = [...box.querySelectorAll('.found-player, button')]
      if (rows.length < 7) bad.push('строк и кнопок только ' + rows.length)
      for (const el of [...rows, ...box.querySelectorAll('.found-player span')]) {
        const r = el.getBoundingClientRect()
        const text = '«' + el.innerText.trim().replace(/\\s+/g, ' ') + '»'
        if (el.scrollWidth > el.clientWidth) bad.push(text + ' вылезает: ' + el.scrollWidth + ' из ' + el.clientWidth + ' px')
        if (r.left < 0 || r.right > innerWidth) bad.push(text + ' за краем окна')
        if (el.tagName !== 'SPAN' && r.height < 44) bad.push(text + ' ниже 44 px')
      }
      return bad
    })()`)
    bad.push(...lines.map((line) => `${width} px: ${line}`))
  }
  await d.setWidth()
  console.log(`  «Найти в играх»: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`«Найти в играх» не по содержимому:\n${bad.join('\n')}`)
}

// «Найти в играх» (#454): развёрнутый список (05zy), «Добавить отмеченных» (05zy-dobavleno) и «Игроки» с итогами прошлых
// вечеров (07d); npm run shots -- naiti
async function foundOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Найти в играх, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Найти в играх', size, async () => {
      await openSettings(d, 'Игроки')
      await d.waitText('Постоянные игроки')
      await pickTheme(d, runTheme)
      for (const name of ['Аня', 'Боря']) {
        await d.type('input[placeholder="Имя игрока"]', name)
        await submit(d, 'input[placeholder="Имя игрока"]')
        await d.waitText(name)
      }
      await d.eval(FOUND_GAMES)
      await d.eval('(window.confirm = () => true, true)')
      await d.eval(`(() => {
        const row = [...document.querySelectorAll('li.item')].find((li) => li.firstElementChild.textContent === 'Боря')
        row.querySelector('button[aria-label="Удалить"]').click()
        return true
      })()`)
      await d.waitText('Найти в играх · 6')
      await d.click('Найти в играх')
      await d.waitText('отмечено 3 из 6')
      for (const text of ['уже в списке — связать прошлые игры', 'убран из списка', 'закрытых игр нет']) await d.waitText(text)
      await foundFit(d)
      await d.shot('05zy-naiti-v-igrah')
      await d.click('Добавить отмеченных: 3')
      await d.waitText('Добавлено 2, связано игр: 4')
      await d.waitText('Найти в играх · 3')
      await d.shot('05zy-dobavleno')
      await d.goto('#/players')
      await d.waitText(FOUND_NAME)
      await d.shot('07d-igroki-naydeny')
    })
  }
}

// Гамма — касанием в «Оформлении» на открытых «Настройках»; «Ночь» — как у того, кто не выбирал
async function pickTheme(d: Device, theme: Theme): Promise<void> {
  if (theme === 'night') return
  await settingsGroup(d, 'Оформление')
  await d.click(THEME_BUTTONS[theme])
  await d.waitFor(`html[data-theme="${theme}"]`)
}

// Свежее хранилище — гамма сценария (SHOTS_THEME) касанием в «Настройках», без снимка (#211)
async function themeOnly(d: Device): Promise<void> {
  if (runTheme === 'night') return
  await openSettings(d)
  await pickTheme(d, runTheme)
}

// Отправить форму поля selector — как Enter в поле
async function submit(d: Device, selector: string): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)})
    if (!el || !el.form) return false
    el.form.requestSubmit()
    return true
  })()`)
  if (!done) throw new Error(`нет формы у поля ${selector}`)
}

// Записать выход участнику игры: «Выход» в его карточке → число → «Выход»
async function recordExit(d: Device, name: string, chips: number): Promise<void> {
  const field = 'input[aria-label="Выход, фишек"]'
  const done = await d.eval<boolean>(`(() => {
    const card = [...document.querySelectorAll('li.card.player')].find((li) => li.querySelector('.player-head strong')?.textContent.trim() === ${JSON.stringify(name)})
    const button = card && [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Выход')
    if (!button) return false
    button.click()
    return true
  })()`)
  if (!done) throw new Error(`нет кнопки «Выход» у «${name}»`)
  await d.waitFor(field)
  await d.type(field, String(chips))
  await sleep(100)
  await submit(d, field)
  const started = Date.now()
  while (await d.eval<boolean>(`!!document.querySelector(${JSON.stringify(field)})`)) {
    if (Date.now() - started > TIMEOUT) throw new Error(`выход «${name}» не записался`)
    await sleep(200)
  }
}

async function gamesStep(d: Device): Promise<void> {
  await screen('Игры', d.size, async () => {
    await d.goto('#/')
    await d.waitText('Демо: игра идёт')
    await d.waitText('Демо: пятница')
    await d.shot('01-igry')
  })
}

async function playStep(d: Device): Promise<void> {
  await screen('Играть', d.size, async () => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.waitText('Сесть за стол')
    await d.shot('02-igrat')
  })
}

// «Тренажёр» (#213): с «Играть» — диапазон текстом против руки на флопе, итог посчитан
async function trainerStep(d: Device): Promise<void> {
  await screen('Тренажёр', d.size, async () => {
    await d.goto('#/poker')
    await d.waitText('Открыть тренажёр')
    await d.click('Открыть тренажёр')
    await d.waitText('Добавить сторону')
    await d.click('Диапазон') // первая — у стороны 1
    await d.waitFor('.range-text')
    await d.type('.range-text', '77+, A9s+, KQs, AJo+, AKs:0.5, JTs:0.75, 65s:0.25')
    await d.waitText('% рук')
    await d.click('Выбрать карты') // сторона 2 — рука
    await pickCards(d, ['Jd', 'Td'])
    await d.click('Выбрать борд')
    await pickCards(d, ['Qs', '9h', '2c'])
    await d.eval("document.querySelector('.trainer-board .card-slots').click()") // закрыть колоду борда
    await d.waitText('победа')
    await waitGone(d, 'Считаем…')
    await d.shot('02c-trenazher')
    // Колода руки стороны 2: её карты отмечены, карты борда приглушены
    await d.eval("document.querySelectorAll('.trainer-side .card-slots')[0].click()")
    await d.waitFor('.deck')
    await d.shot('02d-trenazher-koloda')
    // «Чарты» (#214): BTN против 3-бета BB, касание AKs — доли руки строкой
    // Ситуации группами (#375): касание заголовка «Я открылся — против 3-бета», затем кнопки «BB 14»
    await d.click('Чарты')
    await d.waitText('Моя позиция')
    await d.click('BTN')
    await chartGroup(d, 'Я открылся — против 3-бета')
    await chartSituation(d, 'BB 14')
    await d.waitText('BTN: Я открылся, 3-бет от BB')
    await d.eval(`document.querySelector('.chart-cell[aria-label^="AKs:"]').click()`)
    await d.waitText('AKs: ')
    await chartPickFit(d, 'BTN')
    await d.shot('02e-trenazher-charty')
    // SB: все группы видны, раскрыта одна — та, что раскрыта на BTN; затем назад к BTN против 3-бета BB
    await d.click('SB')
    await d.waitText('SB: Никто не входил')
    await chartPickFit(d, 'SB')
    await d.shot('02e2-trenazher-charty-gruppy')
    await d.click('BTN')
    await chartSituation(d, 'BB 14')
    await d.waitText('BTN: Я открылся, 3-бет от BB')
    // Свои чарты (#215): «Изменить» — правка клетки AKs и диапазон текстом на колл, затем «Сохранить как свой»
    await d.click('Изменить')
    await d.waitText('Загрузить текстом')
    await d.eval(`document.querySelector('.chart-edit .chart-cell[aria-label^="AKs:"]').click()`)
    await d.waitFor('.chart-share-row')
    await d.eval(`document.querySelectorAll('.chart-share-row button[aria-label$="больше на 25 %"]')[1].click()`)
    await d.eval(`(() => {
      const el = document.querySelector('textarea.chart-paste')
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, 'QQ, JJ, AQs:0.5, KQs')
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })()`)
    await d.click('Применить')
    await d.waitText('Диапазон лёг')
    await d.shot('02f-trenazher-pravka')
    await d.type('.chart-edit .field input', 'Мой BTN против 3-бета')
    await d.click('Сохранить как свой')
    await d.waitText('Переименовать')
    await d.waitText('Выгрузить')
    await d.shot('02g-trenazher-moi-charty')
    // Ответ ИИ (#253): текст вокруг и обёртка ```json, голый чарт без id и времени, доли 0,33 × 3 — «Загрузить»
    const aiAnswer = [
      'Вот чарт:',
      '```json',
      JSON.stringify({ name: 'SB против BTN (ИИ)', actions: ['fold', 'call', 'raise 9bb'], cells: { AA: [0, 0, 1], AKs: [0, 0.5, 0.5], KQs: [0.33, 0.33, 0.33], '22': [0.5, 0.5, 0] } }),
      '```',
    ].join('\n')
    await d.eval(`(() => {
      const el = document.querySelector('.chart-answer textarea')
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, ${JSON.stringify(aiAnswer)})
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })()`)
    await d.eval(`[...document.querySelectorAll('.chart-mine button')].find((b) => b.textContent.trim() === 'Загрузить').click()`)
    await d.waitText('загружен')
    await d.shot('02h-trenazher-otvet-ii')
    await d.goto('#/poker') // дальше сценарий идёт с «Играть»
    await d.waitText('Сесть за стол')
  })
}

// Раздача из истории по улицам (#273): адрес «В калькулятор» с полным бордом и street=preflop — касание «Флоп»
async function trainerStreetsStep(d: Device): Promise<void> {
  await screen('Тренажёр: раздача по улицам', d.size, async () => {
    await d.goto('#/poker/trainer?side=KhQh&side=AcAd&board=2s7h9dJd3s&street=preflop')
    await d.waitFor('.trainer-streets')
    await d.waitText('Ривер')
    await d.click('Флоп')
    await d.waitFor('.trainer-board .card-slots .playing-card')
    await d.waitText('победа')
    await waitGone(d, 'Считаем…')
    await d.shot('02c2-trenazher-ulicy')
    await d.goto('#/poker') // дальше сценарий идёт с «Играть»
    await d.waitText('Сесть за стол')
  })
}

// npm run shots -- trainer: только «Играть» и «Тренажёр», на телефоне и ноутбуке; «Тренажёр» — ещё в «Клубе» и «Дне»
async function trainerOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Тренажёр, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await playStep(d)
    await trainerStep(d)
    await trainerStreetsStep(d)
    for (const other of ['club', 'day'] as const) {
      const t = await Device.open(cdp, size, `${other}-`)
      await openSettings(t)
      await pickTheme(t, other)
      await trainerStep(t)
    }
  }
}

// npm run shots -- mazok (#470): у стороны 1 карты есть, у стороны 2 — пустая сетка; один мазок пальцем по ряду — до (02i) и
// после (02j). Замер на 320, 360 и 390: пока палец на сетке, она не сдвинулась; покрашены все 13 клеток ряда — и когда
// палец прошёл его в три точки. Второй случай — первая клетка без возможных рук: причина над сторонами в две строки
async function strokeOnly(cdp: Cdp): Promise<void> {
  const bad: string[] = []
  for (const size of NARROW_SIZES) {
    console.log(`Мазок по сетке, ${size.width} × ${size.height}`)
    for (const [name, hash, row, quick] of [
      ['медленный', '#/poker/trainer?side=KhQh&side=', 4, false],
      ['быстрый', '#/poker/trainer?side=KhQh&side=', 4, true],
      ['первая клетка без рук', '#/poker/trainer?side=AhAd&side=&board=As7h9d', 0, false],
    ] as const) {
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Тренажёр: мазок ${name}`, size, async () => {
        await d.goto(hash)
        await d.waitText('Сторона 2: пустой диапазон')
        await d.eval(`(document.querySelector('.range-grid').scrollIntoView({ block: 'center' }), true)`)
        await d.eval('document.fonts.ready.then(() => true)')
        await sleep(400)
        const top = () => d.eval<number>(`document.querySelector('.range-grid').getBoundingClientRect().top`)
        const cells = await d.eval<{ x: number; y: number }[]>(`[...document.querySelectorAll('.range-cell')].slice(${row * 13}, ${row * 13 + 13}).map((c) => {
          const r = c.getBoundingClientRect()
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        })`)
        const shoot = name === 'медленный' && size.width === 360
        if (shoot) await d.shot('02i-mazok-do', false)
        const before = await top()
        // Первая клетка — и пауза: счёт прошёл, проценты уже есть
        await d.finger('touchStart', cells[0])
        await sleep(900)
        const first = await top()
        const rest = quick ? [cells[6], cells[12]] : cells.slice(1)
        for (const point of rest) {
          await d.finger('touchMove', point)
          await sleep(60)
        }
        await sleep(600)
        const last = await top()
        await d.finger('touchEnd')
        await sleep(600)
        const painted = await d.eval<string[]>(`[...document.querySelectorAll('.range-cell.on')].map((c) => c.innerText)`)
        const want = await d.eval<string[]>(`[...document.querySelectorAll('.range-cell')].slice(${row * 13}, ${row * 13 + 13}).map((c) => c.innerText)`)
        const where = `${size.width} px, мазок ${name}`
        if (first !== before || last !== before) bad.push(`${where}: сетка сдвинулась — ${before} → ${first} → ${last}`)
        if (painted.join() !== want.join()) bad.push(`${where}: покрашены ${painted.join(', ')}, а не ${want.join(', ')}`)
        await waitGone(d, 'Считаем…')
        await d.waitText('победа')
        if (shoot) await d.shot('02j-mazok-posle', false)
        await noSideScroll(d, '.trainer-sides')
      })
    }
  }
  if (bad.length > 0) throw new Error(`мазок по сетке:\n${bad.join('\n')}`)
}

// npm run shots -- itog (#470): «Комната закрыта» у гостя — Дина (я), Жора и убранная Ева внизу с «ушёл раньше»; сумма разниц —
// ноль (25a), на 390 и 1366, замер — ещё на 320 и 360
async function closedTotalsOnly(cdp: Cdp): Promise<void> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { PROTOCOL_VERSION, FINISHED } = await load('protocol.ts')
  const now = Date.now()
  const created = table.createTable('me', 'Дина', { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off' }, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('eva', { type: 'sit', name: 'Ева' })
  send('zhora', { type: 'sit', name: 'Жора' })
  send('me', { type: 'start' }, rules.deckFor(rules.HOLDEM_GAME))
  while (state.hand) send(state.hand.seats[state.hand.toAct].id, { type: 'act', action: { type: 'fold' } })
  send('me', { type: 'remove', playerId: 'eva' })
  send('me', { type: 'passHost', to: 'zhora' })
  for (const size of SIZES.slice(0, 2)) {
    console.log(`«Комната закрыта», ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Комната закрыта: итог со всеми', size, async () => {
      await openRoom(d, table.viewFor(state, 'me'))
      await d.waitText('Поделиться')
      await d.eval(`(window.__end(${JSON.stringify(FINISHED)}), true)`)
      await d.waitText('Комната закрыта')
      await d.waitText('Игра закончена, итог — в таблице. Сама игра записана на телефоне ведущего.') // #474
      const rows = await d.eval<string[]>(`[...document.querySelectorAll('.totals tr')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim())`)
      const want = ['Дина 1 000 0', 'Жора 1 005 +5', 'Ева ушёл раньше 995 −5']
      if (rows.join('|') !== want.join('|')) throw new Error(`в таблице ${JSON.stringify(rows)}`)
      await noSideScroll(d, '.totals')
      await d.shot('25a-komnata-zakryta', false)
    })
  }
}

// Касания карт открытой колоды тренажёра
async function pickCards(d: Device, cards: string[]): Promise<void> {
  for (const card of cards) {
    await d.waitFor(`.deck [data-card="${card}"]`)
    await d.eval(`document.querySelector('.deck [data-card="${card}"]').click()`)
    await sleep(100)
  }
}

// «Играть» с полосой «Продолжить» (#209): после стола против ботов он — последняя игра
async function playContinueStep(d: Device): Promise<void> {
  await screen('Играть: продолжить', d.size, async () => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.waitText('Последняя игра')
    await d.shot('02b-igrat-prodolzhit')
  })
}

// Гамма, кроме основной: «Настройки», «Игры», «Играть» и стол против ботов в мой ход — своё хранилище, имена с гаммой
async function themeScenario(cdp: Cdp, size: Size, theme: Theme): Promise<void> {
  console.log(`Гамма ${theme}, ${size.width} × ${size.height}`)
  const d = await Device.open(cdp, size, `${theme}-`)
  await settingsStep(d, theme)
  await gamesStep(d)
  await playStep(d)
  await screen('Против ботов', size, async () => {
    await d.click('Сесть за стол')
    await d.waitText('Карты ботов открыты')
    await d.click('Начать')
    await d.waitText('Стол с ботами')
    await myTurn(d)
    await d.tableShot('03-protiv-botov')
  })
  await playContinueStep(d)
}

// uchet — без столов покера (npm run shots -- uchet): учёт, «Игроки», «Настройки», казино, справка
async function scenario(cdp: Cdp, size: Size, theme: Theme, uchet: boolean): Promise<void> {
  console.log(`Размер ${size.width} × ${size.height}`)
  const d = await Device.open(cdp, size)

  await settingsStep(d, theme)
  await gamesStep(d)
  await accountingStep(d)
  await playerStep(cdp, size, theme)

  await screen('Игроки', size, async () => {
    await d.goto('#/players')
    await d.waitFor('main h1')
    await d.shot('07-igroki')
  })

  // «Вид стола» в «Настройках»: на широком окне — ещё размер стола и панели ставок (Р-63)
  await screen('Вид стола', size, async () => {
    await openSettings(d, 'Покер онлайн и стол')
    await d.waitText('Выбрать вид стола')
    await d.click('Выбрать вид стола')
    await d.waitText('Колода')
    if (size.width >= 1024) await d.waitText('Размер стола')
    await choicesFit(d, 'Вид стола')
    await d.shot('08-vid-stola')
  })

  if (!uchet) await pokerSteps(d)
  await casinoAndHelpSteps(d)
}

// «Играть», против ботов, «Продолжить», стол на этом телефоне — после «Вида стола», до казино
async function pokerSteps(d: Device): Promise<void> {
  const size = d.size
  await playStep(d)
  await trainerStep(d)
  await trainerStreetsStep(d)

  await roomFormStep(d)

  await screen('Против ботов', size, async () => {
    await botsFormStep(d)
    await d.click('Начать')
    await d.waitText('Стол с ботами')
    await myTurn(d)
    await d.tableShot('03-protiv-botov')
    // Касание своего имени (Р-64) — суммы в ББ, с подсказкой; снова — обратно в фишки
    await tapMyName(d)
    await d.waitText('Суммы в ББ')
    await d.waitText(' ББ')
    await d.tableShot('03b-protiv-botov-bb')
    await tapMyName(d)
    await d.waitText('Суммы в фишках')
    // Пас — боты играют дальше: внизу «Доиграть сразу» (#194); нажал — сразу итог раздачи
    await foldUntilPlayOn(d)
    await d.tableShot('03c-protiv-botov-doigrat')
    await d.click('Доиграть сразу')
    await d.waitText('Новая раздача через') // раздача кончилась — отсчёт до следующей («Быстро» в форме сначала)
    await d.tableShot('03d-protiv-botov-itog')
    // «Докупить всех до N» (#195): после раздачи у кого-то меньше стартового стека; «Перерыв» — чтобы отсчёт
    // не начал следующую раздачу до снимка. Нажал — у всех не меньше стартового, кнопки нет
    await d.waitText('Докупить всех до')
    await d.click('Перерыв')
    await d.waitText('Продолжить')
    await d.tableShot('03e-protiv-botov-dokupit-vseh')
    await d.click('Докупить всех до')
    await waitGone(d, 'Докупить всех до')
    await d.tableShot('03f-protiv-botov-dokupleny')
  })
  await historyStep(d)

  await playContinueStep(d)

  // Стол на одном телефоне на 10 мест — самый тесный стол: места не наезжают на панель хода
  await screen('Стол на этом телефоне', size, async () => {
    await localTable(d)
    await d.tableShot('09-stol-na-telefone')
    // Рейз до флопа — у следующего быстрые кнопки перерейза от ставки круга (Р-66)
    await d.click('3 ББ')
    await d.click('Рейз до')
    await d.waitText('×2,5')
    await sleep(500)
    await d.tableShot('09b-stol-na-telefone-pererejz')
  })

  // Свои игры (#225) — последними: до них формы комнаты — без своих игр; затем стол с открытыми картами (#226) —
  // он заменяет стол с ботами в памяти
  await ownGamesStep(d)
  await openCardsStep(d)
  await hiLoStep(d)
  await lowballStep(d)
  await boardsStep(d)
}

// Форма «Новая комната» без сервера (#238): карты на телефонах, омаха и «Микс» — видны все ряды кнопок выбора;
// с «Играть» и обратно на него
async function roomFormStep(d: Device): Promise<void> {
  await screen('Новая комната', d.size, async () => {
    await d.click('Настроить…')
    await d.waitText('Новая комната')
    await d.click('На телефонах')
    await d.click('Омаха')
    await d.waitText('Пот-лимит')
    await d.click('Батон предлагает игру перед раздачей')
    await d.waitText('двух третей')
    // Запас времени (#223) — поле есть только при времени на ход
    await d.click('20 с')
    await pickTimeBank(d, '15 с')
    await d.waitText('15 с на вечер')
    await choicesFit(d, 'Новая комната')
    await d.shot('03g-novaya-komnata')
    await d.click('Отмена')
    await d.waitText('Сесть за стол')
  })
}

// «Свои игры» (#225): «Настройки» → «Добавить игру», омаха на шесть карт пот-лимит → «Сохранить» → карточка со
// списком; затем форма «Новая комната» с выбранной своей игрой и строкой мест. Кнопки выбора не вылезают (choicesFit)
async function ownGamesStep(d: Device): Promise<void> {
  await screen('Свои игры', d.size, async () => {
    await openSettings(d, 'Покер онлайн и стол')
    await d.waitText('Своих игр нет')
    await d.click('Добавить игру')
    await d.waitFor('.own-editor input')
    await d.type('.own-editor input', 'Омаха-6')
    // Надписи «6», «Ровно 2», «Пот-лимит» есть и в других карточках — касание внутри редактора
    for (const label of ['6', 'Ровно 2', 'Пот-лимит']) await ownEditorClick(d, label)
    await d.waitText('За столом — до 7 игроков')
    await choicesFit(d, 'Свои игры')
    await d.shot('05c-svoya-igra-pravka')
    const saved = await d.eval<boolean>(`(() => {
      const form = document.querySelector('.own-editor')
      if (!form) return false
      form.requestSubmit()
      return true
    })()`)
    if (!saved) throw new Error('нет редактора своей игры')
    await d.waitText('6 карт, ровно 2 из руки · стол 3-1-1 · пот-лимит · до 7 игроков')
    await d.shot('05d-svoi-igry')
    // Открытые карты (#226): три карты, из них одна открытая
    await d.click('Добавить игру')
    await d.waitFor('.own-editor input')
    await d.type('.own-editor input', 'Три с открытой')
    // «3» — первая такая кнопка в «Картах на руках», «1» — в «Из них открытых» (карт на руках — от двух)
    for (const label of ['3', '1']) await ownEditorClick(d, label)
    await d.waitText('1 из 3 — лицом для всех за столом')
    await choicesFit(d, 'Свои игры: открытые')
    await d.shot('05e-svoya-igra-otkrytye')
    const savedOpen = await d.eval<boolean>(`(() => {
      const form = document.querySelector('.own-editor')
      if (!form) return false
      form.requestSubmit()
      return true
    })()`)
    if (!savedOpen) throw new Error('нет редактора своей игры')
    await d.waitText('3 карты (1 открытая), любые из руки · стол 3-1-1 · без лимита · до 10 игроков')
    await d.shot('05f-svoi-igry-otkrytye')
    // Хай/лоу (#227): омаха на четыре карты, ровно 2, пот-лимит, галочка «Хай/лоу»
    await d.click('Добавить игру')
    await d.waitFor('.own-editor input')
    await d.type('.own-editor input', 'Омаха хай/лоу')
    for (const label of ['4', 'Ровно 2', 'Пот-лимит']) await ownEditorClick(d, label)
    await d.click('Хай/лоу')
    await d.waitText('Банк пополам: старшей руке и лучшему лоу')
    await choicesFit(d, 'Свои игры: хай/лоу')
    await d.shot('05g-svoya-igra-hi-lo')
    const savedHiLo = await d.eval<boolean>(`(() => {
      const form = document.querySelector('.own-editor')
      if (!form) return false
      form.requestSubmit()
      return true
    })()`)
    if (!savedHiLo) throw new Error('нет редактора своей игры')
    await d.waitText('4 карты, ровно 2 из руки · стол 3-1-1 · пот-лимит · хай/лоу · до 10 игроков')
    await d.shot('05h-svoi-igry-hi-lo')
    // Квалификатор лоу и карта стола с руками (#331): «Куршевель» — 5 карт, ровно 2, пот-лимит, хай/лоу, лоу «9»,
    // карта стола с руками, круги 2-1-1
    await d.click('Добавить игру')
    await d.waitFor('.own-editor input')
    await d.type('.own-editor input', 'Куршевель')
    for (const label of ['5', 'Ровно 2', 'Пот-лимит']) await ownEditorClick(d, label)
    await d.click('Хай/лоу')
    await ownFieldClick(d, 'Хай/лоу', '9')
    await d.waitText('пяти разным картам не старше девятки')
    await ownFieldClick(d, 'Карта стола с руками', '1')
    await d.waitText('карт стола — от 3 до 5, а не 6')
    await ownFieldClick(d, 'Карты стола по кругам', '2')
    await d.waitText('Как в «Куршевеле»: карта стола открыта до первых торгов.')
    await choicesFit(d, 'Свои игры: квалификатор и карта с руками')
    await d.shot('05k-svoya-igra-kurshevel')
    const savedPre = await d.eval<boolean>(`(() => {
      const form = document.querySelector('.own-editor')
      if (!form) return false
      form.requestSubmit()
      return true
    })()`)
    if (!savedPre) throw new Error('нет редактора своей игры')
    await d.waitText('5 карт, ровно 2 из руки · стол 2-1-1 · 1 карта стола с руками · пот-лимит · хай/лоу 9 · до 9 игроков')
    await d.shot('05l-svoi-igry-kurshevel')
    // Круг без карт (#335): «Холдем с паузой» — круги 3-0-2; во втором круге «0 · без карт», в третьем — «2». Без
    // сохранения — «Отмена»
    await d.click('Добавить игру')
    await d.waitFor('.own-editor input')
    await d.type('.own-editor input', 'Холдем с паузой')
    await ownRoundClick(d, 1, '0')
    await ownRoundClick(d, 2, '2')
    await d.waitText('0 — круг торгов без новых карт')
    await d.waitText('За столом — до 10 игроков')
    const noCards = await d.eval<string>(`(() => {
      const rows = [...document.querySelectorAll('.own-editor .own-round')]
      const on = rows.map((r) => r.querySelector('button[aria-pressed="true"]')?.innerText.split('\\n')[0].trim() ?? '?')
      const zero = rows[1]?.querySelector('button')?.innerText.replace(/\\s+/g, ' ').trim()
      return on.join('-') + ' · ' + zero
    })()`)
    if (noCards !== '3-0-2 · 0 без карт') throw new Error(`круги в редакторе — «${noCards}», а не «3-0-2 · 0 без карт»`)
    await choicesFit(d, 'Свои игры: круг без карт')
    await d.shot('05n-svoya-igra-krug-bez-kart')
    await ownEditorClick(d, 'Отмена')
    await d.waitText('Добавить игру')
    // Готовые игры (#332): «Добавить игру» → «Куршевель» — поля и название заполнены, под рядом описание; без
    // сохранения — «Отмена»
    await d.click('Добавить игру')
    await d.waitFor('.own-editor input')
    await ownFieldClick(d, 'Готовые игры', 'Куршевель')
    await d.waitText('одна карта флопа открыта сразу с руками')
    await d.waitText('За столом — до 9 игроков')
    await choicesFit(d, 'Свои игры: готовые игры')
    await d.shot('05m-svoya-igra-gotovaya')
    await ownEditorClick(d, 'Отмена')
    await d.waitText('Добавить игру')
    // Борды (#337): омаха на пять карт с тремя бордами — мест 7; у омахи-6 на колоде 36 кнопка «5» неактивна. Без
    // сохранения — «Отмена»
    await d.click('Добавить игру')
    await d.waitFor('.own-editor input')
    await d.type('.own-editor input', 'Омаха на три борда')
    for (const label of ['5', 'Ровно 2', 'Пот-лимит']) await ownEditorClick(d, label)
    await ownFieldClick(d, 'Бордов', '3')
    await d.waitText('Каждый банк делится поровну между бордами, у каждого свой победитель')
    await d.waitText('За столом — до 7 игроков')
    await choicesFit(d, 'Свои игры: борды')
    await d.shot('05o-svoya-igra-bordy')
    await ownEditorClick(d, '6')
    await ownEditorClick(d, '36 карт')
    const off = await d.eval<string>(`(() => {
      const field = [...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === 'Бордов')
      return field ? [...field.querySelectorAll('button')].filter((b) => b.disabled).map((b) => b.innerText.trim()).join(',') : '?'
    })()`)
    if (off !== '5') throw new Error(`у омахи-6 на 36 картах неактивны борды «${off}», а не «5»`)
    await ownEditorClick(d, 'Отмена')
    await d.waitText('Добавить игру')
  })
  await screen('Свои игры: кто берёт банк', d.size, () => ownWinEditor(d))
  await screen('Свои игры: какая игра', d.size, () => ownKindEditor(d))
  await screen('Свои игры: дро', d.size, () => ownDrawEditor(d))
  await screen('Свои игры: бадуги', d.size, () => ownBadugiEditor(d))
  await screen('Свои игры: стад', d.size, () => ownStudEditor(d))
  await screen('32 своих игры', d.size, () => ownManyGames(d))
  await screen('Новая комната: своя игра', d.size, async () => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('Настроить…')
    await d.waitText('Новая комната')
    await d.click('На телефонах')
    await d.click('Омаха-6')
    await d.waitText('За столом не больше 7 — из-за „Омаха-6“')
    await choicesFit(d, 'Новая комната: своя игра')
    await d.shot('03h-novaya-komnata-svoya-igra')
    await d.click('Отмена')
    await d.waitText('Сесть за стол')
  })
}

// «Кто берёт банк» (#398, Р-140), «Настройки» открыты: готовая «Холдем 2-7» — ряд готовых игр (05t), группа с подписью
// (05u), колода 36, «Как в шорт-деке» и «Хай/лоу» неактивны с пояснением (05v); включено «Хай/лоу» — неактивна младшая
// (05w); «Омаха лоу» сохранена — строка в списке (05x). Кнопки — choicesFit, подписи — noSideScroll
async function ownWinEditor(d: Device): Promise<void> {
  const off = async (legend: string, want: string) => {
    const got = await d.eval<string>(`[...[...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)}).querySelectorAll('button, input')].filter((b) => b.disabled).map((b) => (b.tagName === 'INPUT' ? b.parentElement : b).innerText.trim()).join(', ')`)
    if (got !== want) throw new Error(`в «${legend}» неактивны «${got}», а не «${want}»`)
  }
  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await ownFieldClick(d, 'Готовые игры', 'Холдем 2-7')
  await d.waitText('Холдем наоборот: банк берёт самая слабая рука.')
  await d.waitText('лучшая — 7-5-4-3-2 разных мастей')
  await choicesFit(d, 'Свои игры: кто берёт банк')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Готовые игры', '05t-gotovye-louboll')
  await ownFieldShot(d, 'Кто берёт банк', '05u-kto-beret-bank')
  await off('Колода', '36 карт')
  await off('Старшинство', 'Как в шорт-деке')
  await off('Хай/лоу', 'Хай/лоу')
  await off('Кто берёт банк', '')
  await ownFieldShot(d, 'Старшинство', '05v-louboll-nelzya')
  await ownFieldClick(d, 'Кто берёт банк', 'Старшая рука')
  await d.click('Хай/лоу')
  await d.waitText('Младшую руку не выбрать: включено «Хай/лоу»')
  await off('Кто берёт банк', 'Младшая, 2-7, Младшая, A-5')
  await choicesFit(d, 'Свои игры: младшая недоступна')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Кто берёт банк', '05w-mladshaya-nelzya')
  await ownFieldClick(d, 'Готовые игры', 'Омаха лоу')
  await d.waitText('лучшая — 5-4-3-2-A. Стриты и флеши не мешают')
  await d.eval(`(document.querySelector('.own-editor').requestSubmit(), true)`)
  await d.waitText('4 карты, ровно 2 из руки · стол 3-1-1 · пот-лимит · лоуболл A-5 · до 10 игроков')
  await noSideScroll(d, '.own-games')
  await d.eval(`(document.querySelector('.own-games').scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot('05x-svoi-igry-louboll', false)
}

// «Какая игра» (#399, Р-142), «Настройки» открыты: готовая «Пять карт» — ряд готовых игр (05y-gotovye) и редактор без
// общих карт — окном (05y-vid-…) и целиком (05y-bez-obshchih): групп стола нет, карт на руках — от пяти; пять торгов со сбросом, который не
// помещается, — строка у группы сброса (05y-sbros); вернули общие карты — стол 3-1-1 и четвёртый круг (05y-s-obshchimi);
// «Пять карт» сохранена — строка в списке (05y-spisok), открывается со своим видом. Кнопки — choicesFit, подписи — noSideScroll
async function ownKindEditor(d: Device): Promise<void> {
  const legends = () =>
    d.eval<string[]>(`[...document.querySelectorAll('.own-editor legend')].map((l) => l.innerText.trim())`)
  const buttons = (legend: string) =>
    d.eval<string>(`[...[...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)}).querySelectorAll('button')].map((b) => (b.getAttribute('aria-pressed') === 'true' ? '+' : '') + b.innerText.trim().replace(/\\s+/g, ' ')).join(', ')`)
  const same = (what: string, got: string, want: string) => {
    if (got !== want) throw new Error(`${what} — «${got}», а не «${want}»`)
  }
  const tableOnly = ['Играть из руки', 'Карта стола с руками', 'Карты стола по кругам', 'Бордов']

  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  same('вид новой игры', await buttons('Какая игра'), '+С общими картами, Без общих карт, Дро (обмен карт), Стад')
  await ownFieldClick(d, 'Готовые игры', 'Пять карт')
  await d.waitText('Общих карт нет: пять карт каждому, две из них видят все. Два круга ставок — и вскрытие')
  await d.waitText('За столом — до 10 игроков')
  same('вид «Пяти карт»', await buttons('Какая игра'), 'С общими картами, +Без общих карт, Дро (обмен карт), Стад')
  same('карт на руках', await buttons('Карт на руках'), '+5, 6, 7')
  same('кругов торгов', await buttons('Кругов торгов'), '+2, 3, 4, 5')
  const extra = (await legends()).filter((l) => tableOnly.includes(l))
  if (extra.length > 0) throw new Error(`без общих карт видны группы: ${extra.join(', ')}`)
  await choicesFit(d, 'Свои игры: без общих карт')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Готовые игры', '05y-gotovye')
  await ownFieldShot(d, 'Карт на руках', '05y-vid-bez-obshchih')
  await d.shot('05y-bez-obshchih')

  await ownFieldClick(d, 'Карт на руках', '7')
  await ownFieldClick(d, 'Кругов торгов', '5')
  await ownFieldClick(d, 'Сбросить карты', 'После четвёртого круга')
  await ownFieldClick(d, 'Сбросить карты', '2')
  await ownFieldClick(d, 'Карт на руках', '6')
  await d.waitText('после сброса на руках останется 4 — на 5 карт не хватит')
  same('круги открытия', await buttons('Открыть свои карты'), '+Нет, 1 первый круг, 2 второй круг, 3 третий круг, 4 четвёртый круг')
  await choicesFit(d, 'Свои игры: пять торгов без общих карт')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Сбросить карты', '05y-sbros')
  await ownFieldClick(d, 'Сбросить карты', 'Нет')

  await ownFieldClick(d, 'Какая игра', 'С общими картами')
  const rounds = () =>
    d.eval<string>(`[...document.querySelectorAll('.own-editor .own-round')].map((r) => r.querySelector('button[aria-pressed="true"]')?.innerText.split('\\n')[0].trim() ?? '?').join('-')`)
  same('стол после возврата', await rounds(), '3-1-1')
  await ownFieldClick(d, 'Карты стола по кругам', '+ круг')
  same('стол с пятыми торгами', await rounds(), '3-1-1-0')
  same('круги сброса', await buttons('Сбросить карты'), '+Нет, После префлопа, После флопа, После тёрна, После ривера')
  const shown = await legends()
  const missing = tableOnly.filter((l) => !shown.includes(l))
  if (missing.length > 0) throw new Error(`с общими картами нет групп: ${missing.join(', ')}`)
  await choicesFit(d, 'Свои игры: с общими картами, пять торгов')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Карт на руках', '05y-vid-s-obshchimi')
  await ownFieldShot(d, 'Карты стола по кругам', '05y-pyatyj-krug')
  await d.shot('05y-s-obshchimi')

  await ownFieldClick(d, 'Готовые игры', 'Пять карт')
  await d.eval(`(document.querySelector('.own-editor').requestSubmit(), true)`)
  await d.waitText('5 карт (2 открытые) · без общих карт · 2 круга торгов · без лимита · до 10 игроков')
  await noSideScroll(d, '.own-games')
  await d.eval(`(document.querySelector('.own-games').scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot('05y-spisok', false)
  await d.eval(`([...document.querySelectorAll('.own-games button')].find((b) => b.innerText.startsWith('Пять карт')).click(), true)`)
  await d.waitFor('.own-editor input')
  same('вид сохранённой игры', await buttons('Какая игра'), 'С общими картами, +Без общих карт, Дро (обмен карт), Стад')
  await ownEditorClick(d, 'Отмена')
  await d.waitText('Добавить игру')
}

// Дро в редакторе (#393, Р-145), «Настройки» открыты: готовая «5-Card Draw» — готовые игры двумя группами
// (05z-gotovye), редактор целиком (05z-dro) — только группы дро; «2-7 Triple Draw» — три обмена (05z-obmenov); вид
// туда и обратно — стол 3-1-1, название цело; сохранена — строка в списке (05z-spisok), открывается со своим видом
async function ownDrawEditor(d: Device): Promise<void> {
  const legends = () =>
    d.eval<string>(`[...document.querySelectorAll('.own-editor legend')].map((l) => l.innerText.trim()).join(', ')`)
  const chosen = (legend: string) =>
    d.eval<string>(`[...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)})?.querySelector('button[aria-pressed="true"]')?.innerText.trim() ?? '—'`)
  const same = (what: string, got: string, want: string) => {
    if (got !== want) throw new Error(`${what} — «${got}», а не «${want}»`)
  }

  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await ownFieldClick(d, 'Готовые игры', '5-Card Draw')
  await d.waitText('Классика: пять карт, один обмен, два круга ставок')
  await d.waitText('Торгов — на один больше, чем обменов')
  await d.waitText('За столом — до 6 игроков')
  same('группы дро', await legends(), 'Готовые игры, Какая игра, Карт на руках, Обменов, Лимит, Кто берёт банк')
  same('вид', await chosen('Какая игра'), 'Дро (обмен карт)')
  same('обменов', await chosen('Обменов'), '1')
  same('лимит', await chosen('Лимит'), 'Без лимита')
  await choicesFit(d, 'Свои игры: дро')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Готовые игры', '05z-gotovye')
  await d.shot('05z-dro')

  await ownFieldClick(d, 'Готовые игры', '2-7 Triple Draw')
  await d.waitText('Три обмена и четыре круга ставок')
  same('обменов', await chosen('Обменов'), '3')
  same('лимит', await chosen('Лимит'), 'Фикс-лимит')
  same('банк', await chosen('Кто берёт банк'), 'Младшая, 2-7')
  await choicesFit(d, 'Свои игры: три обмена')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Обменов', '05z-obmenov')

  await ownFieldClick(d, 'Какая игра', 'С общими картами')
  same(
    'стол после дро',
    await d.eval<string>(`[...document.querySelectorAll('.own-editor .own-round')].map((r) => r.querySelector('button[aria-pressed="true"]')?.innerText.split('\\n')[0].trim() ?? '?').join('-')`),
    '3-1-1',
  )
  same('название после дро', await d.eval<string>(`document.querySelector('.own-editor input').value`), '2-7 Triple Draw')
  same('лимит после дро', await chosen('Лимит'), 'Фикс-лимит')
  await ownFieldClick(d, 'Какая игра', 'Дро (обмен карт)')
  same('обменов снова', await chosen('Обменов'), '1')
  await ownFieldClick(d, 'Обменов', '3')
  await d.eval(`(document.querySelector('.own-editor').requestSubmit(), true)`)
  await d.waitText('5 карт · дро, 3 обмена · фикс-лимит · лоуболл 2-7 · до 6 игроков')
  await noSideScroll(d, '.own-games')
  await d.eval(`(document.querySelector('.own-games').scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot('05z-spisok', false)
  await d.eval(`([...document.querySelectorAll('.own-games button')].find((b) => b.innerText.startsWith('2-7 Triple Draw')).click(), true)`)
  await d.waitFor('.own-editor input')
  same('вид сохранённой', await chosen('Какая игра'), 'Дро (обмен карт)')
  await ownEditorClick(d, 'Отмена')
  await d.waitText('Добавить игру')
}

// Бадуги в редакторе (#401, Р-147), «Настройки» открыты: готовая «Badugi» — ряд готовых игр (05zb-gotovye), редактор
// целиком (05zb-badugi) и «Кто берёт банк» с четырьмя кнопками (05zb-bank); уход с бадуги — пять карт, назад — четыре;
// сменили вид — кнопки «Бадуги» нет, банк берёт старшая рука; «A-5 Triple Draw» (05zb-a5); обе сохранены — строки в
// списке (05zb-spisok)
async function ownBadugiEditor(d: Device): Promise<void> {
  const field = (legend: string) =>
    d.eval<string>(`(() => {
      const f = [...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)})
      const buttons = [...f.querySelectorAll('button')].map((b) => (b.getAttribute('aria-pressed') === 'true' ? '+' : '') + b.innerText.trim())
      return buttons.length > 0 ? buttons.join(', ') : f.querySelector('p').innerText.trim()
    })()`)
  const same = async (legend: string, want: string) => {
    const got = await field(legend)
    if (got !== want) throw new Error(`«${legend}» — «${got}», а не «${want}»`)
  }
  const save = () => d.eval(`(document.querySelector('.own-editor').requestSubmit(), true)`)

  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await same('Кто берёт банк', '+Старшая рука, Младшая, 2-7, Младшая, A-5')
  await ownFieldClick(d, 'Готовые игры', 'Badugi')
  await d.waitText('Соберите четыре карты разных рангов и разных мастей, чем младше — тем лучше. Туз — самая младшая')
  await d.waitText('Бадуги: четыре карты разных рангов и мастей, чем младше — тем лучше, туз младший')
  await d.waitText('За столом — до 8 игроков')
  await same('Карт на руках', '4 карты — все закрытые')
  await same('Обменов', '1, 2, +3')
  await same('Лимит', 'Без лимита, Пот-лимит, +Фикс-лимит')
  await same('Кто берёт банк', 'Старшая рука, Младшая, 2-7, Младшая, A-5, +Бадуги')
  await choicesFit(d, 'Свои игры: бадуги')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Готовые игры', '05zb-gotovye')
  await ownFieldShot(d, 'Кто берёт банк', '05zb-bank')
  await d.shot('05zb-badugi')

  await ownFieldClick(d, 'Кто берёт банк', 'Старшая рука')
  await same('Карт на руках', '5 карт — все закрытые')
  await d.waitText('За столом — до 6 игроков')
  await ownFieldClick(d, 'Кто берёт банк', 'Бадуги')
  await same('Карт на руках', '4 карты — все закрытые')
  await ownFieldClick(d, 'Какая игра', 'Без общих карт')
  await same('Кто берёт банк', '+Старшая рука, Младшая, 2-7, Младшая, A-5')
  await same('Карт на руках', '+5, 6, 7')

  await ownFieldClick(d, 'Готовые игры', 'A-5 Triple Draw')
  await d.waitText('Три обмена, банк берёт младшая рука: лучшая — 5-4-3-2-A, стриты и флеши не мешают')
  await same('Кто берёт банк', 'Старшая рука, Младшая, 2-7, +Младшая, A-5, Бадуги')
  await ownFieldShot(d, 'Готовые игры', '05zb-a5')
  await save()
  await d.waitText('5 карт · дро, 3 обмена · фикс-лимит · лоуболл A-5 · до 6 игроков')
  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await ownFieldClick(d, 'Готовые игры', 'Badugi')
  await save()
  await d.waitText('4 карты · дро, 3 обмена · фикс-лимит · бадуги · до 8 игроков')
  await noSideScroll(d, '.own-games')
  await d.eval(`(document.querySelector('.own-games').scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot('05zb-spisok', false)
}

// npm run shots -- vid-badugi (#401): бадуги в редакторе, карточка «Правила: Badugi» (09v-badugi-pravila) и раздел справки
// (14zb-spravka-badugi)
async function ownBadugiOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Бадуги в редакторе, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Свои игры: бадуги', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await ownBadugiEditor(d)
    })
    await screen('Стол: правила бадуги', size, async () => {
      const text = await rulesTable({ name: 'Badugi', hole: 4, fromHand: 'any', limit: 'fixed', lowball: 'badugi', board: [0, 0, 0], draw: 3 })
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitFor('button.rules-line')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
      await d.waitText('Правила: Badugi')
      await d.waitText('A♠ 2♠ 3♥ 4♦ — три карты 4-3-A')
      await noSideScroll(d, '.rules-pop')
      await d.shot('09v-badugi-pravila', false)
    })
    await screen('Справка: бадуги', size, async () => {
      await d.goto('#/help/own-games')
      await d.waitText('Дро: обмен карт')
      await d.eval(`(() => {
        const line = [...document.querySelectorAll('summary')].find((s) => s.innerText.trim() === 'Бадуги')
        line.click()
        line.scrollIntoView({ block: 'start' })
        return true
      })()`)
      await d.waitText('A♠ 2♠ 3♥ 4♦ — три карты 4-3-A')
      await sleep(300)
      await noSideScroll(d, 'main')
      await d.shot('14zb-spravka-badugi', false)
    })
  }
}

// Стад в редакторе (#396, Р-150), «Настройки» открыты: готовая «7-Card Stud» — ряд всех готовых игр (05zs-gotovye) и
// редактор целиком (05zs-stad) — только группы стада; «Razz» — «Хай/лоу» неактивна (05zs-razz), «Stud хай/лоу» —
// неактивна младшая рука (05zs-hi-lo); «5-Card Stud» — другая раскладка (05zs-pyat); вид туда и обратно — название и
// лимит целы; «Stud хай/лоу» и «7-Card Stud» сохранены — строки в списке (05zs-spisok), открываются стадом
async function ownStudEditor(d: Device): Promise<void> {
  const field = (legend: string) =>
    d.eval<string>(`[...[...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)}).querySelectorAll('button')].map((b) => (b.disabled ? '×' : '') + (b.getAttribute('aria-pressed') === 'true' ? '+' : '') + b.innerText.trim()).join(', ')`)
  const same = async (legend: string, want: string) => {
    const got = await field(legend)
    if (got !== want) throw new Error(`«${legend}» — «${got}», а не «${want}»`)
  }
  const groups = 'Готовые игры, Какая игра, Карт на руках, Лимит, Кто начинает, Кто берёт банк, Хай/лоу'
  const legends = async () => {
    const got = await d.eval<string>(`[...document.querySelectorAll('.own-editor legend')].map((l) => l.innerText.trim()).join(', ')`)
    if (got !== groups) throw new Error(`группы стада — «${got}», а не «${groups}»`)
  }
  const save = () => d.eval(`(document.querySelector('.own-editor').requestSubmit(), true)`)

  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await ownFieldClick(d, 'Готовые игры', '7-Card Stud')
  await d.waitText('Семь карт по одной, четыре из них видят все.')
  await d.waitText('2 закрытые и 1 открытая, затем три открытые и последняя закрытая')
  await d.waitText('За столом — до 7 игроков')
  await legends()
  await same('Какая игра', 'С общими картами, Без общих карт, Дро (обмен карт), +Стад')
  await same('Карт на руках', '+Семь карт, Пять карт')
  await same('Лимит', 'Без лимита, Пот-лимит, +Фикс-лимит')
  await same('Кто берёт банк', '+Старшая рука, Младшая, 2-7, Младшая, A-5')
  await choicesFit(d, 'Свои игры: стад')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Готовые игры', '05zs-gotovye')
  await d.shot('05zs-stad')

  await ownFieldClick(d, 'Готовые игры', 'Razz')
  await d.waitText('Семикарточный стад наоборот')
  await d.waitText('«Хай/лоу» не включить: младшая рука берёт весь банк.')
  await same('Кто берёт банк', 'Старшая рука, Младшая, 2-7, +Младшая, A-5')
  if (!(await d.eval<boolean>(`document.querySelector('.own-editor .check input').disabled`))) throw new Error('у Razz «Хай/лоу» активна')
  await choicesFit(d, 'Свои игры: Razz')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Кто берёт банк', '05zs-razz')

  await ownFieldClick(d, 'Готовые игры', '5-Card Stud')
  await d.waitText('1 закрытая и 1 открытая, затем три открытые')
  await same('Карт на руках', 'Семь карт, +Пять карт')
  await same('Лимит', '+Без лимита, Пот-лимит, Фикс-лимит')
  await legends()
  await ownFieldShot(d, 'Какая игра', '05zs-pyat')

  await ownFieldClick(d, 'Готовые игры', 'Stud хай/лоу')
  await d.waitText('Младшую руку не выбрать: включено «Хай/лоу»')
  await same('Кто берёт банк', '+Старшая рука, ×Младшая, 2-7, ×Младшая, A-5')
  await same('Хай/лоу', 'Без, 7, +8, 9')
  await legends()
  await choicesFit(d, 'Свои игры: Stud хай/лоу')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Хай/лоу', '05zs-hi-lo')

  await ownFieldClick(d, 'Какая игра', 'С общими картами')
  await same('Карт на руках', '2, 3, 4, 5, 6, +7')
  await same('Из них открытых', '+0, 1, 2, 3, 4, 5, 6')
  await same('Лимит', 'Без лимита, Пот-лимит, +Фикс-лимит')
  await ownFieldClick(d, 'Какая игра', 'Стад')
  await same('Карт на руках', '+Семь карт, Пять карт')
  await same('Хай/лоу', 'Без, 7, +8, 9')
  await save()
  await d.waitText('стад, 7 карт · фикс-лимит · хай/лоу · до 7 игроков')
  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await ownFieldClick(d, 'Готовые игры', '7-Card Stud')
  await save()
  await d.waitText('стад, 7 карт · фикс-лимит · до 7 игроков')
  await noSideScroll(d, '.own-games')
  await d.eval(`(document.querySelector('.own-games li:last-child').scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot('05zs-spisok', false)
  await d.eval(`([...document.querySelectorAll('.own-games button')].find((b) => b.innerText.startsWith('7-Card Stud')).click(), true)`)
  await d.waitFor('.own-editor input')
  await same('Какая игра', 'С общими картами, Без общих карт, Дро (обмен карт), +Стад')
  await ownEditorClick(d, 'Отмена')
  await d.waitText('Добавить игру')
}

// npm run shots -- vid-stad (#396): стад в редакторе, форма комнаты со строкой мест (03s-komnata-stad), карточка
// «Правила: 7-Card Stud» (09v-stad-pravila) и раздел справки (14zs-spravka-stad)
async function ownStudKindOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Стад в редакторе, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Свои игры: стад', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await ownStudEditor(d)
    })
    await screen('Новая комната: стад', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.click('Настроить…')
      await d.waitText('Новая комната')
      await d.click('На телефонах')
      await d.click('7-Card Stud')
      await d.waitText('За столом не больше 7 — из-за „7-Card Stud“')
      await d.waitText('В игре без общих карт прогона нет.') // #441: под «Прогнать несколько раз»
      await choicesFit(d, 'Новая комната: стад')
      await noSideScroll(d, 'main')
      await d.shot('03s-komnata-stad')
      await d.click('Отмена')
      await d.waitText('Сесть за стол')
    })
    await screen('Стол: правила стада', size, async () => {
      const text = await rulesTable({ name: '7-Card Stud', hole: 7, up: 4, fromHand: 'any', limit: 'fixed', board: [0, 0, 0, 0], stud: 7 })
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitFor('button.rules-line')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
      await d.waitText('Правила: 7-Card Stud')
      await d.waitText('Блайнды и ход — от кнопки, как в холдеме')
      await noSideScroll(d, '.rules-pop')
      await d.shot('09v-stad-pravila', false)
    })
    await screen('Справка: стад', size, async () => {
      await d.goto('#/help/own-games')
      await d.waitText('Дро: обмен карт')
      await d.eval(`(() => {
        const line = [...document.querySelectorAll('summary')].find((s) => s.innerText.trim() === 'Стад')
        line.click()
        line.scrollIntoView({ block: 'start' })
        return true
      })()`)
      await d.waitText('Второе — порядок казино')
      await sleep(300)
      await noSideScroll(d, 'main')
      await d.shot('14zs-spravka-stad', false)
    })
  }
}

// 32 своих игры (#393, #428): список с неактивной «Добавить игру» — начало (05z-32-igry-nachalo) и конец (05z-32-igry);
// форма комнаты — кнопки всех (03i-komnata-32-igry), с «Миксом» — кто за стол не войдёт (03i-ne-voidut), выбрана
// последняя — входит она, а не другая (03i-vybrana-poslednyaya); подпись «Времени на ход» (03i-vremya-na-hod). Список
// телефона потом — прежний
async function ownManyGames(d: Device): Promise<void> {
  const KEY = 'fishki.poker.ownGames'
  const before = await d.eval<string | null>(`localStorage.getItem('${KEY}')`)
  const form = (
    await runnerImport<Record<string, any>>(join(process.cwd(), 'src/calc/ownGameForm.ts'), { configFile: false, logLevel: 'silent' })
  ).module
  const forms = [
    // Все двадцать готовых и двенадцать своих. Название в 24 знака на 320 px — в две строки, кнопка на 2 px выше прочих;
    // choicesFit сверяет высоту всех строк .amounts разом, поэтому самое длинное здесь — в одну
    ...form.OWN_PRESETS.map((p: { form: Record<string, unknown> }) => p.form),
    ...['Холдем друзей', 'Дачная', 'Новогодняя', 'Пятничная у Бориса', 'Быстрая', 'Ночная', 'Семейная', 'Для троих', 'Без спешки', 'Юбилейная', 'Последний круг'].map(
      (name) => ({ ...form.OWN_GAME_NEW, name }),
    ),
    { ...form.OWN_GAME_NEW, name: 'Пятничная с тремя', hole: 3 },
  ]
  const games = forms.map((f: Record<string, unknown>, i: number) => form.ownGameOf(f, `own-many${i}`))
  if (games.length !== form.OWN_GAMES_SAVED_MAX) throw new Error(`своих игр в сценарии ${games.length}, а не ${form.OWN_GAMES_SAVED_MAX}`)
  await d.eval(`(localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(games))}), true)`)

  await openSettings(d, 'Покер онлайн и стол')
  await d.waitText('Не больше 32 своих игр')
  const off = await d.eval<boolean>(`[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Добавить игру').disabled`)
  if (!off) throw new Error('с 32 играми «Добавить игру» активна')
  const rows = await d.eval<number>(`document.querySelectorAll('.own-games li').length`)
  if (rows !== 32) throw new Error(`в списке игр ${rows}, а не 32`)
  await noSideScroll(d, '.own-games')
  await d.eval(`(document.querySelector('.own-games').closest('section').scrollIntoView({ block: 'start' }), true)`)
  await sleep(300)
  await d.shot('05z-32-igry-nachalo', false)
  await d.eval(`([...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Добавить игру').scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot('05z-32-igry', false)

  const line = () =>
    d.eval<string>(`[...document.querySelectorAll('p.muted')].map((p) => p.innerText.trim()).find((t) => t.startsWith('За стол — ')) ?? '—'`)
  const lineShot = async (file: string) => {
    await d.eval(`([...document.querySelectorAll('p.muted')].find((p) => p.innerText.startsWith('За стол — ')).scrollIntoView({ block: 'center' }), true)`)
    await sleep(300)
    await d.shot(file, false)
  }
  await d.goto('#/poker')
  await d.waitText('Войти по ссылке')
  await d.click('Настроить…')
  await d.waitText('Новая комната')
  await d.click('На телефонах')
  await d.waitText('Пятничная с тремя')
  if ((await line()) !== '—') throw new Error('без «Микса» — строка, кто не войдёт')
  await d.click('Батон предлагает игру перед раздачей')
  await d.waitText('За стол — 8 своих игр из 32. Не войдут: ')
  if (!(await line()).includes('„Пятничная с тремя“')) throw new Error(`последняя игра без выбора вошла: ${await line()}`)
  await choicesFit(d, 'Новая комната: 32 своих игры')
  await noSideScroll(d, 'main')
  await d.shot('03i-komnata-32-igry')
  await lineShot('03i-ne-voidut')
  await d.click('Пятничная с тремя')
  await sleep(200)
  const last = await line()
  if (last.includes('„Пятничная с тремя“') || !last.includes('„Crazy Pineapple“')) throw new Error(`выбрана последняя, а строка — ${last}`)
  await lineShot('03i-vybrana-poslednyaya')
  await d.click('20 с')
  await d.waitText('в стаде с bring-in за того, кто обязан начать, ставится bring-in')
  await choicesFit(d, 'Новая комната: время на ход')
  await noSideScroll(d, 'main')
  await d.eval(`([...document.querySelectorAll('legend')].find((l) => l.innerText.trim() === 'Время на ход').parentElement.scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot('03i-vremya-na-hod', false)
  await d.click('Отмена')
  await d.waitText('Сесть за стол')
  await d.eval(`(${before === null ? `localStorage.removeItem('${KEY}')` : `localStorage.setItem('${KEY}', ${JSON.stringify(before)})`}, true)`)
}

// npm run shots -- vid-dro (#393): дро в редакторе, 32 своих игры (#428) и карточка «Правила: 2-7 Triple Draw»
// (09v-dro-pravila)
async function ownDrawKindOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Дро в редакторе, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Свои игры: дро', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await ownDrawEditor(d)
    })
    await screen('32 своих игры', size, () => ownManyGames(d))
    await screen('Стол: правила дро', size, async () => {
      const text = await rulesTable({ name: '2-7 Triple Draw', hole: 5, fromHand: 'any', limit: 'fixed', lowball: '2-7', board: [0, 0, 0], draw: 3 })
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitFor('button.rules-line')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
      await d.waitText('Правила: 2-7 Triple Draw')
      await d.waitText('Колода кончилась — замешиваются сброшенные раньше')
      await noSideScroll(d, '.rules-pop')
      await d.shot('09v-dro-pravila', false)
    })
  }
}

// npm run shots -- vid (#399): «Какая игра» в редакторе и карточка «Правила: Пять карт» (09v-pyat-kart-pravila)
async function ownKindOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Какая игра, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Свои игры: какая игра', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await ownKindEditor(d)
    })
    await screen('Стол: правила «Пяти карт»', size, async () => {
      const text = await rulesTable({ name: 'Пять карт', hole: 5, up: 2, fromHand: 'any', limit: 'nolimit', board: [0] })
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitFor('.dock.actions')
      await d.waitFor('button.rules-line')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
      await d.waitText('Правила: Пять карт')
      await d.waitText('Рука — лучшие пять из своих карт')
      await noSideScroll(d, '.rules-pop')
      await d.shot('09v-pyat-kart-pravila', false)
    })
  }
}

// Снимок окна: группа редактора своей игры — по середине
async function ownFieldShot(d: Device, legend: string, file: string): Promise<void> {
  await d.eval(`([...document.querySelectorAll('.own-editor legend')].find((l) => l.innerText.trim() === ${JSON.stringify(legend)}).parentElement.scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot(file, false)
}

// Кнопка в редакторе своей игры (#225) по точной надписи
async function ownEditorClick(d: Device, label: string): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const button = [...document.querySelectorAll('.own-editor button')].find((b) => b.innerText.trim() === ${JSON.stringify(label)})
    if (!button || button.disabled) return false
    button.click()
    return true
  })()`)
  if (!done) throw new Error(`нет кнопки «${label}» в редакторе своей игры`)
  await sleep(100)
}

// Кнопка в поле редактора своей игры (#331) — по подписи поля (legend) и надписи: одинаковые «1», «2» есть в разных полях
async function ownFieldClick(d: Device, legend: string, label: string): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const field = [...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)})
    const button = field && [...field.querySelectorAll('button')].find((b) => b.innerText.trim() === ${JSON.stringify(label)})
    if (!button || button.disabled) return false
    button.click()
    return true
  })()`)
  if (!done) throw new Error(`нет кнопки «${label}» в поле «${legend}» редактора своей игры`)
  await sleep(100)
}

// Кнопка в круге стола редактора своей игры (#335) — по номеру круга (с 0) и первой строке надписи: у «0» вторая
// строка — «без карт»
async function ownRoundClick(d: Device, round: number, label: string): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const row = document.querySelectorAll('.own-editor .own-round')[${round}]
    const button = row && [...row.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === ${JSON.stringify(label)})
    if (!button || button.disabled) return false
    button.click()
    return true
  })()`)
  if (!done) throw new Error(`нет кнопки «${label}» в круге ${round + 1} редактора своей игры`)
  await sleep(100)
}

// npm run shots -- svoi (#225): только «Свои игры», форма комнаты со своей игрой и стол с открытыми картами (#226) —
// на 390, 1366 и 1920
async function ownGamesOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Свои игры, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await ownGamesStep(d)
    await openCardsStep(d)
    await hiLoStep(d)
    await lowballStep(d)
    await boardsStep(d)
  }
}

// Борды игры (#337, Р-125) за столом — как открытые карты (openCardsStep): стол собирают правила стола и кладут
// в память «Против ботов»; раздача своей игры с бордами, мой ход. Три борда на шестерых, флоп — снимок (09i);
// пять бордов на девятерых, ривер — самый тесный центр: замер (boardsFit) и снимок (09j)
const BOARDS_TABLES = [
  { boards: 3, players: 6, stage: 'flop', file: '09i-bordy-3' },
  { boards: 5, players: 9, stage: 'river', file: '09j-bordy-5' },
]

async function boardsStep(d: Device): Promise<void> {
  for (const game of BOARDS_TABLES) {
    await screen(`Стол: ${game.boards} борда`, d.size, async () => {
      const text = await boardsTable(game)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/bots')
      await d.reload()
      await d.waitFor('.dock.actions')
      await d.waitFor('.game-boards')
      await sleep(1500) // раздача долетела
      await d.tableShot(game.file)
      await boardsFit(d, game.boards)
    })
  }
}

// Борды за столом (#337): все борды видны, карты борда в один ряд, ни борды, ни банк не наезжают на места, не за
// краем окна и прокрутки вбок нет. На телефоне — ещё на 320 и 360 px, на широком — на своей ширине. Иначе сбой
async function boardsFit(d: Device, boards: number): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const rows = [...document.querySelectorAll('.game-board')].filter((el) => el.offsetParent !== null)
      if (rows.length !== ${boards}) bad.push('бордов на экране ' + rows.length + ', а не ${boards}')
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const seats = [...document.querySelectorAll('.seat')].filter((el) => el.offsetParent !== null)
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      const pot = document.querySelector('.pot-total')
      const parts = [...rows.map((el, k) => ['Б' + (k + 1), el]), ...(pot ? [['банк', pot]] : [])]
      for (const [name, el] of parts) {
        const box = el.getBoundingClientRect()
        if (box.left < 0 || box.right > innerWidth) bad.push(name + ' за краем окна')
        for (const seat of seats) {
          if (hit(box, seat.getBoundingClientRect())) bad.push(name + ' наезжает на место «' + (seat.querySelector('.seat-name') || seat).textContent.trim() + '»')
        }
      }
      rows.forEach((el, k) => {
        const tops = new Set([...el.querySelectorAll('.playing-card')].map((c) => Math.round(c.getBoundingClientRect().top)))
        if (tops.size > 1) bad.push('Б' + (k + 1) + ': карты в ' + tops.size + ' ряда')
      })
      // Моя рука по бордам — целиком внутри своего места
      const now = document.querySelector('.seat .seat-now')
      if (!now) bad.push('нет руки по бордам у своих карт')
      else {
        const a = now.getBoundingClientRect()
        const s = now.closest('.seat').getBoundingClientRect()
        if (now.scrollWidth > now.clientWidth || now.scrollHeight > now.clientHeight + 1 || a.bottom > s.bottom + 0.5) {
          bad.push('рука «' + now.textContent.trim() + '» не помещается в место')
        }
      }
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  борды за столом (${boards}): замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`борды не помещаются:\n${bad.join('\n')}`)
}

// Стол против ботов (BotTable строкой) в мой ход на улице stage: холдем своей игрой с boards бордами, players за
// столом; колода перемешана всякий раз одинаково
async function boardsTable(game: { boards: number; players: number; stage: string }): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const mine = { id: 'own-shots', name: `Холдем на ${game.boards} борда`, hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', boards: game.boards }
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: game.players, cards: 'phones', autoStart: 'off', games: [mine], game: mine.id }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  const names = ['Бот Север', 'Бот Юг', 'Бот Запад', 'Бот Восток', 'Бот Лес', 'Бот Море', 'Бот Гора', 'Бот Река']
  names.slice(0, game.players - 1).forEach((name, i) => send(`bot${i + 1}`, { type: 'sit', name }))
  let seed = game.boards * 7919
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('me', { type: 'start' }, rules.shuffle(rules.deckFor(own.ownGameDef(mine)), bytes))
  // Все уравнивают или чекают, пока на улице stage ход не мой
  for (let i = 0; i < 200 && state.hand && !(state.hand.stage === game.stage && state.hand.seats[state.hand.toAct].id === 'me'); i++) {
    const seat = state.hand.seats[state.hand.toAct]
    send(seat.id, { type: 'act', action: { type: seat.bet < state.hand.currentBet ? 'call' : 'check' } })
  }
  if (state.hand?.stage !== game.stage || state.hand.seats[state.hand.toAct].id !== 'me') throw new Error('не дошёл мой ход')
  state.settings.game = 'holdem'
  delete state.settings.games
  return JSON.stringify({ id: 'shots-boards', table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: [] })
}

// npm run shots -- uzkiy (#467): стол на узком телефоне, 360 × 740 и 320 × 640. Комната, холдем с бордами, ривер, вторая
// раздача (строка «Прошлая …» есть): ждём хода (24a) и свой ход (24b), она же раскрыта; на трёх, четырёх и девяти местах,
// 2–5 бордов — замер narrowFit. Шапка открытого (24a) и закрытого стола (24c) — и с самым широким кодом. Казино на
// четверых: шансы (24d) и победитель (24e).
// npm run shots -- telefon (#474): тот же стол и шапка от 390 px, 390 × 664 — окно Safari с адресной строкой; ещё и стол с
// одним бордом (24f, 24g). Где места на борды не ложились и без правки, стол обязан остаться как был
const NARROW_SIZES: Size[] = [
  { name: '360', width: 360, height: 740 },
  { name: '320', width: 320, height: 640 },
]
const PHONE_SIZES: Size[] = [
  { name: '390', width: 390, height: 844 },
  { name: '430', width: 430, height: 932 },
  { name: '393', width: 393, height: 852 },
  { name: '402', width: 402, height: 874 },
  { name: '390-safari', width: 390, height: 664 },
]
const ONE_BOARD = { boards: 1, players: 3, maxSeats: 9 }
const NARROW_TABLES: { boards: number; players: number; maxSeats: number; shot?: boolean }[] = [
  { boards: 5, players: 3, maxSeats: 9, shot: true },
  { boards: 5, players: 4, maxSeats: 4 },
  { boards: 5, players: 9, maxSeats: 9 },
  { boards: 4, players: 5, maxSeats: 5 },
  { boards: 3, players: 3, maxSeats: 9 },
  { boards: 2, players: 2, maxSeats: 2 },
]

async function narrowOnly(cdp: Cdp, sizes: Size[]): Promise<void> {
  const bad: string[] = []
  for (const size of sizes) {
    console.log(`Стол на телефоне, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    const phone = size.width >= 390
    for (const game of phone ? [ONE_BOARD, ...NARROW_TABLES] : NARROW_TABLES) {
      for (const phase of ['wait', 'turn', 'ended'] as const) {
        const name = `${game.boards} борда, мест ${game.maxSeats}, игроков ${game.players}, ${phase}`
        await screen(`Стол на телефоне: ${name}`, size, async () => {
          await openRoom(d, await narrowTable(game, phase))
          await d.waitFor(game.boards === 1 ? '.felt-center .board' : phase === 'ended' ? '.run-board' : '.game-boards')
          await sleep(1600) // раздача долетела
          if (game.shot) await d.shot(phase === 'wait' ? '24a-bordy-zhdem' : phase === 'turn' ? '24b-bordy-moy-hod' : '24b-bordy-itog', false)
          if (game === ONE_BOARD && phase !== 'ended') await d.shot(phase === 'wait' ? '24f-odin-bord-zhdem' : '24g-odin-bord-moy-hod', false)
          bad.push(...(await narrowFit(d, game.boards)).map((line) => `${size.name}, ${name}: ${line}`))
          await d.eval(`(document.querySelector('.last-line-button').click(), true)`)
          await sleep(300)
          bad.push(...(await narrowFit(d, game.boards)).map((line) => `${size.name}, ${name}, «Прошлая» раскрыта: ${line}`))
        })
      }
    }
    bad.push(...(await headFit(d)).map((line) => `${size.name}, шапка: ${line}`))
    await screen('Стол на телефоне: стол закрыт', size, async () => {
      await openRoom(d, await narrowTable({ boards: 5, players: 3, maxSeats: 9 }, 'wait', true))
      await d.waitText('стол закрыт')
      await sleep(1600)
      await d.shot('24c-stol-zakryt', false)
      bad.push(...(await headFit(d)).map((line) => `${size.name}, шапка закрытого: ${line}`))
    })
    // Казино правили только уже 390 px (#467)
    if (!phone) await screen('Узкий телефон: казино', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.click('В казино')
      await d.waitText('Новая игра — только казино')
      await d.click('Новая игра — только казино')
      await d.waitFor('input[aria-label="Имя гостя"]')
      for (const name of ['Дмитрий', 'Светлана', 'Вячеслав', 'Людмила']) {
        await d.type('input[aria-label="Имя гостя"]', name)
        await sleep(100)
        await d.click('Добавить')
        await sleep(100)
      }
      await d.click('Начать')
      await d.waitText('участников 4')
      await d.click('Раздать')
      await d.waitFor('.odds-item')
      await d.shot('24d-kazino-shansy', false)
      bad.push(...(await casinoLinesFit(d)).map((line) => `${size.width} px, казино: ${line}`))
      await boardsGoing(d)
      await d.waitFor('.win-name')
      await d.shot('24e-kazino-pobeditel', false)
      bad.push(...(await casinoLinesFit(d)).map((line) => `${size.width} px, казино: ${line}`))
    })
  }
  if (bad.length > 0) throw new Error(`стол на телефоне:\n${bad.join('\n')}`)
}

// Ни место, ни подпись позиции, ни фишка дилера не на картах бордов и подписях «Б1»; «10♥» — внутри карты; прокрутки вбок нет;
// в свой ход моё место — над панелью целиком. От 390 px (#474) — ещё и сравнение: сдвиг и предел высоты сняты, как было до
// правки; если тогда ничто ни на что не ложилось, стол обязан стоять там же
async function narrowFit(d: Device, boards: number): Promise<string[]> {
  const r = await d.eval<{ bad: string[]; note: string }>(`(() => {
    const bad = []
    const box = (el) => el.getBoundingClientRect()
    const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
    const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
    if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
    const rows = [...document.querySelectorAll('${boards === 1 ? '.felt-center .board' : '.game-board, .run-board'}')]
    if (rows.length !== ${boards}) bad.push('бордов ' + rows.length + ', а не ${boards}')
    const parts = [...document.querySelectorAll('.spots .seat, .spots .seat-pos, .spots .seat-dealer')]
    const hits = () => rows.flatMap((row, k) =>
      [...row.querySelectorAll('.playing-card, .board-tag')].flatMap((c) =>
        parts.filter((p) => hit(box(c), box(p))).map((p) => p.className.split(' ')[0] + ' «' + p.innerText.split('\\n')[0] + '» на борде ' + (k + 1))))
    // Один борд #474 не трогает: что место лежит на нём, — было и до правки
    if (${boards} > 1) bad.push(...hits())
    let change = ''
    if (innerWidth >= 390) {
      const felt = document.querySelector('.felt-box')
      const center = document.querySelector('.felt-center')
      const area = document.querySelector('.table-scroll')
      const [was, top, scrolled] = [felt.getAttribute('style'), center.style.top, area.scrollTop]
      const all = () => [felt, center, ...document.querySelectorAll('.spots > *')].map((el) => { const b = box(el); return [b.left, b.top, b.width, b.height] })
      const now = all()
      felt.classList.remove('boards-room')
      felt.removeAttribute('style')
      center.style.top = ''
      const before = all()
      // Закрыто было не только картами: банк и строка «Борд 5: …» под бордом — тоже
      const texts = [...center.querySelectorAll('.pot-total, .run-winner')]
      const wrong = hits().length + [...parts, ...document.querySelectorAll('.spots .bet-chip')].filter((p) => texts.some((t) => hit(box(p), box(t)))).length
      const moved = now.some((a, i) => a.some((x, k) => Math.abs(x - before[i][k]) > 0.5))
      if (was !== null) felt.setAttribute('style', was)
      if (was !== null) felt.classList.add('boards-room')
      center.style.top = top
      area.scrollTop = scrolled
      change = moved ? ', стол сдвинут' : ', стол как был'
      if (moved && (wrong === 0 || ${boards} === 1)) bad.push('всё помещалось, а стол изменился')
    }
    if (innerWidth < 390) for (const c of document.querySelectorAll('.game-board .playing-card')) {
      const was = c.textContent
      c.firstChild.nodeValue = '10♥'
      const range = document.createRange()
      range.selectNodeContents(c)
      const w = box(range).width
      if (w > box(c).width) bad.push('«10♥» шире карты: ' + w.toFixed(1) + ' из ' + box(c).width)
      c.firstChild.nodeValue = was
      break
    }
    const me = box(document.querySelector('.seat.me'))
    const area = box(document.querySelector('.table-scroll'))
    if (${boards} > 1 && document.querySelector('.seat.me.to-act') && me.bottom > area.bottom + 0.5) bad.push('моё место под панелью на ' + Math.round(me.bottom - area.bottom) + ' px')
    const felt = document.querySelector('.felt-box')
    const center = document.querySelector('.felt-center')
    return { bad: [...new Set(bad)], note: 'стол ' + Math.round(box(felt).height) + ' px (не ниже ' + felt.style.getPropertyValue('--boards-min') + '), видно ' + Math.round(area.height) + ', центр ' + (center.style.top || 'по стилю') + change }
  })()`)
  if (!r.note.endsWith('как был')) console.log(`  борды ${boards}, ${d.size.name}: ${r.note}`)
  return [...new Set(r.bad)]
}

// npm run shots -- bokom (Р-172): телефон боком — панель хода справа от стола. Комната: один борд на 2, 6 и 9 мест, два, три и
// пять бордов, стад, «Программа вечера» — мой ход, ожидание, конец раздачи (26…, снимки — на 844 × 390 и 740 × 360); против ботов и
// стол на этом телефоне на 10 мест; поворот посреди своего хода и клавиатура в поле суммы. Замер — lowFit
const LOW_SIZES: Size[] = [
  { name: '844', width: 844, height: 390 },
  { name: '740', width: 740, height: 360 },
  { name: '932', width: 932, height: 430 },
  { name: '667', width: 667, height: 375 },
]
// scrolls — стол выше окна разрешён: пять бордов и девять мест, иначе в свой ход видно всё без прокрутки
const LOW_TABLES: { boards: number; players: number; maxSeats: number; shot?: string; scrolls?: boolean }[] = [
  { boards: 1, players: 6, maxSeats: 6, shot: 'odin-bord' },
  { boards: 1, players: 2, maxSeats: 2 },
  { boards: 1, players: 9, maxSeats: 9, shot: 'devyat-mest' },
  { boards: 2, players: 6, maxSeats: 6 },
  { boards: 3, players: 6, maxSeats: 6, shot: 'tri-borda' },
  { boards: 3, players: 9, maxSeats: 9, scrolls: true },
  { boards: 5, players: 9, maxSeats: 9, scrolls: true, shot: 'pyat-bordov' },
]

async function lowOnly(cdp: Cdp): Promise<void> {
  const bad: string[] = []
  for (const size of LOW_SIZES) {
    console.log(`Телефон боком, ${size.width} × ${size.height}`)
    const shots = size === LOW_SIZES[0] || size === LOW_SIZES[1]
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    const widths = new Set<number>()
    const check = async (what: string, turn: boolean, scrolls = false, shot?: string) => {
      const r = await lowFit(d, turn, scrolls)
      widths.add(r.felt)
      console.log(`  ${what}: ${r.note}`)
      bad.push(...r.bad.map((line) => `${size.name}, ${what}: ${line}`))
      if (shots && shot) await d.shot(`26-bokom-${shot}`, false)
    }
    for (const game of LOW_TABLES) {
      for (const phase of ['turn', 'wait', 'ended'] as const) {
        const what = `бордов ${game.boards}, мест ${game.maxSeats}, ${phase}`
        await screen(`Телефон боком: ${what}`, size, async () => {
          await openRoom(d, await narrowTable(game, phase))
          await d.waitFor(game.boards === 1 ? '.felt-center .board' : phase === 'ended' ? '.run-board' : '.game-boards')
          await sleep(1600) // раздача долетела
          await check(what, phase === 'turn', game.scrolls || phase === 'ended', game.shot && `${game.shot}-${phase === 'turn' ? 'moy-hod' : phase === 'wait' ? 'zhdem' : 'itog'}`)
        })
      }
    }
    for (const phase of ['first', 'last', 'ended'] as const) {
      await screen(`Телефон боком: стад, ${phase}`, size, async () => {
        await openRoom(d, (await studTable(7, phase)).table)
        await d.waitFor('.felt-wrap.stud')
        await sleep(1800)
        await check(`стад, ${phase}`, phase !== 'ended', phase === 'ended', `stad-${phase === 'first' ? '3' : phase === 'last' ? '7' : 'vskrytie'}`)
      })
    }
    for (const phase of ['long', 'between'] as const) {
      await screen(`Телефон боком: программа вечера, ${phase}`, size, async () => {
        await openRoom(d, (await programTables(phase)).tables[0])
        await d.waitFor('.program-line')
        await sleep(1800)
        await check(`программа вечера, ${phase}`, phase === 'long', true, `programma-${phase === 'long' ? 'moy-hod' : 'mezhdu'}`)
      })
    }
    if (widths.size > 1) bad.push(`${size.name}: стол меняет ширину вместе с панелью: ${[...widths].join(', ')} px`)
    await screen('Телефон боком: клавиатура и поворот', size, async () => {
      await openRoom(d, await narrowTable(LOW_TABLES[0], 'turn'))
      await d.waitFor('.bet-amount')
      await sleep(1600)
      await d.type('.bet-amount', '137')
      await d.eval(`(document.querySelector('.bet-amount').focus(), true)`)
      const seen = `(() => {
        const el = document.querySelector('.bet-amount')
        const b = el.getBoundingClientRect()
        const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
        return b.top >= 0 && b.bottom <= innerHeight + 0.5 && top === el && el.value === '137' ? '' : Math.round(b.top) + '–' + Math.round(b.bottom) + ' из ' + innerHeight + ', сумма ' + el.value
      })()`
      for (const height of [200, 160]) {
        await d.setWindow(size.width, height)
        const hidden = await d.eval<string>(seen)
        if (hidden) bad.push(`${size.name}, клавиатура, окно ${height} px: поле суммы не видно: ${hidden}`)
        if (shots && height === 160) await d.shot('26-bokom-klaviatura', false)
      }
      await d.setWindow(size.height, size.width) // стоя и обратно
      const upright = await d.eval<string>(seen)
      if (upright) bad.push(`${size.name}, повернули стоя: ${upright}`)
      await d.setWindow()
      const back = await d.eval<string>(seen)
      if (back) bad.push(`${size.name}, повернули обратно: ${back}`)
      await check('повернули и обратно', true)
    })
    await screen('Телефон боком: против ботов', size, async () => {
      const own = await Device.open(cdp, size)
      await botsTable(own, 5)
      const r = await lowFit(own, true, false)
      console.log(`  против ботов: ${r.note}`)
      bad.push(...r.bad.map((line) => `${size.name}, против ботов: ${line}`))
      if (shots) await own.shot('26-bokom-boty', false)
    })
    // «Как сидим» (#315): моё место — обычного размера, у бока
    await screen('Телефон боком: как сидим', size, async () => {
      const own = await Device.open(cdp, size)
      await themeOnly(own)
      await own.goto('#/poker')
      await own.eval(`(localStorage.setItem('fishki.poker.seated', 'on'), true)`)
      for (const game of LOW_TABLES.filter((g) => g.maxSeats === 6)) {
        const table = (await narrowTable(game, 'turn')) as { players: { id: string; seat: number }[] }
        // Я — на месте 0, оно внизу; меняемся с соседом по столбику
        const [me, other] = [table.players.find((p) => p.id === 'me')!, table.players.find((p) => p.seat === 2)!]
        ;[me.seat, other.seat] = [other.seat, me.seat]
        await openRoom(own, table)
        await own.waitFor('.dock.actions')
        await sleep(1600)
        const r = await lowFit(own, true, game.boards > 1)
        console.log(`  как сидим, бордов ${game.boards}: ${r.note}`)
        bad.push(...r.bad.map((line) => `${size.name}, как сидим, бордов ${game.boards}: ${line}`))
        if (shots && game.boards === 1) await own.shot('26-bokom-kak-sidim', false)
      }
    })
    // Четыре и семь карт на руках: моё место не шире просвета между соседями
    for (const hole of [4, 7]) {
      await screen(`Телефон боком: карт на руках ${hole}`, size, async () => {
        const own = await Device.open(cdp, size)
        await themeOnly(own)
        const text = await openCardsTable({ name: `Карт ${hole}`, hole, up: 1 })
        await own.goto('#/poker')
        await own.waitText('Войти по ссылке')
        await own.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
        await own.goto('#/poker/bots')
        await own.reload()
        await own.waitFor('.dock.actions')
        await sleep(1600)
        const r = await lowFit(own, true, false)
        console.log(`  карт на руках ${hole}: ${r.note}`)
        bad.push(...r.bad.map((line) => `${size.name}, карт на руках ${hole}: ${line}`))
        if (shots) await own.shot(`26-bokom-kart-${hole}`, false)
      })
    }
    await screen('Телефон боком: стол на этом телефоне', size, async () => {
      const own = await Device.open(cdp, size)
      await themeOnly(own)
      await localTable(own)
      const r = await lowFit(own, true, true)
      console.log(`  стол на этом телефоне: ${r.note}`)
      bad.push(...r.bad.map((line) => `${size.name}, стол на этом телефоне: ${line}`))
      if (shots) await own.shot('26-bokom-na-telefone', false)
    })
  }
  if (bad.length > 0) throw new Error(`телефон боком:\n${bad.join('\n')}`)
}

// Панель хода — справа от стола и в окне; места не под ней, не друг на друге и не на картах и банке; прокрутки вбок нет;
// turn — главные кнопки видны и нажимаются, моё место на виду; scrolls: false — стол в окне целиком, без прокрутки
async function lowFit(d: Device, turn: boolean, scrolls: boolean): Promise<{ bad: string[]; note: string; felt: number }> {
  return d.eval(`(() => {
    const bad = []
    const box = (el) => el.getBoundingClientRect()
    const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
    const side = document.documentElement.scrollWidth - document.documentElement.clientWidth
    if (side > 0) bad.push('прокрутка вбок на ' + side + ' px')
    const area = document.querySelector('.table-scroll')
    const a = box(area)
    const dock = document.querySelector('.table-dock')
    const p = box(dock)
    const felt = box(document.querySelector('.felt-wrap'))
    if (p.left < a.right - 0.5) bad.push('панель не справа от стола')
    if (p.bottom > innerHeight + 0.5 || p.right > innerWidth + 0.5) bad.push('панель за краем окна')
    if (a.bottom < innerHeight - 1) bad.push('стол не до низа окна: ' + Math.round(a.bottom))
    if (dock.scrollWidth > dock.clientWidth) bad.push('панель листается вбок')
    const name = (el) => el.querySelector('.seat-name').innerText.trim()
    const seats = [...document.querySelectorAll('.seat')]
    const center = [...document.querySelectorAll('.felt-center .playing-card, .felt-center .board-tag, .felt-center .pot-total, .felt-center .run-winner')]
    seats.forEach((s, i) => {
      const b = box(s)
      if (hit(b, p)) bad.push('место ' + name(s) + ' под панелью')
      if (b.left < a.left - 0.5 || b.right > a.right + 0.5) bad.push('место ' + name(s) + ' за краем стола')
      if (b.top < felt.top - 0.5 || b.bottom > felt.bottom + 0.5) bad.push('место ' + name(s) + ' вышло из стола')
      for (const x of seats.slice(i + 1)) if (hit(b, box(x))) bad.push('место ' + name(s) + ' на месте ' + name(x) + ' (' + [b.top, b.bottom, box(x).top, box(x).bottom].map(Math.round).join(' ') + ')')
      for (const part of [s, ...s.querySelectorAll('.seat-pos, .seat-dealer, .seat-timer, .bet-chip')])
        for (const c of center) if (hit(box(part), box(c))) bad.push((part === s ? 'место ' : part.className + ' места ') + name(s) + ' на «' + c.innerText.trim() + '»')
      const mine = s.classList.contains('big') && s.querySelector('.seat-chips')
      if (mine && mine.clientWidth < 40) bad.push('моему стеку осталось ' + mine.clientWidth + ' px')
      for (const c of s.querySelectorAll('.playing-card')) if (c.offsetParent === null) continue
      else if (box(c).left < b.left - 0.5 || box(c).right > b.right + 0.5 || box(c).bottom > b.bottom + 0.5) bad.push('карта вышла из места ' + name(s))
    })
    for (const x of document.querySelectorAll('.dock button, .dock p')) if (x.scrollWidth > x.clientWidth + 1) bad.push('«' + x.innerText.trim() + '» в панели вылезает')
    const over = Math.round(area.querySelector('.table-stage').getBoundingClientRect().height - a.height)
    if (!${scrolls} && over > 0) bad.push('стол выше окна на ' + over + ' px')
    if (${turn}) {
      const main = [...document.querySelectorAll('.action-grid button, .bet-form .dock-row button')]
      if (main.length < 2) bad.push('главных кнопок ' + main.length)
      for (const m of main) {
        const b = box(m)
        const y = [b.top + 3, b.bottom - 3]
        if (b.height < 44 || y.some((at) => !m.contains(document.elementFromPoint(b.left + b.width / 2, at)))) bad.push('кнопка «' + m.innerText.trim() + '» закрыта: ' + Math.round(b.top) + '–' + Math.round(b.bottom))
      }
      const me = document.querySelector('.seat.me')
      if (me && (box(me).bottom > a.bottom + 0.5 || box(me).top < a.top)) bad.push('моё место не на виду')
    }
    return {
      bad: [...new Set(bad)],
      felt: Math.round(felt.width),
      note: 'стол ' + Math.round(felt.width) + ' × ' + Math.round(felt.height) + (over > 0 ? ', листается на ' + over : '') + '; панель ' + Math.round(p.width) + ' × ' + Math.round(p.height) + (dock.scrollHeight > dock.clientHeight ? ' (внутри ' + dock.scrollHeight + ')' : ''),
    }
  })()`)
}

// Шапка стола (#467, #474): код — целиком, и самый широкий; кнопки — не ниже 40 px, ничего не налезает и не за краем
async function headFit(d: Device): Promise<string[]> {
  const r = await d.eval<{ bad: string[]; sizes: string[] }>(`(() => {
    const bad = []
    const sizes = []
    const title = document.querySelector('.bar-title')
    const code = title.lastChild
    const was = code.nodeValue
    for (const text of [was, 'MWMWMW']) {
      code.nodeValue = text
      const range = document.createRange()
      range.selectNode(code)
      const c = range.getBoundingClientRect()
      const link = document.querySelector('.bar-link').getBoundingClientRect()
      const share = document.querySelector('.bar-button').getBoundingClientRect()
      if (title.scrollWidth > title.clientWidth) bad.push('«' + text + '» обрезан: ' + title.scrollWidth + ' из ' + title.clientWidth)
      const t = title.getBoundingClientRect()
      if (c.top < t.top - 2 || c.bottom > t.bottom + 2) bad.push('«' + text + '» ушёл из строки')
      if (c.left < link.right || c.right > share.left) bad.push('«' + text + '» налезает на кнопку')
      sizes.push(text + ': ' + [link.width, t.width, c.width, share.width].map(Math.round).join(' '))
      if (share.right > innerWidth - 4 || link.left < 0) bad.push('«' + text + '»: кнопка за краем: ' + [link.width, c.width, share.width].map(Math.round).join(' + '))
      if (Math.min(link.height, share.height) < 40) bad.push('кнопка ниже 40 px: ' + link.height + ', ' + share.height)
      if (link.height > 60 || share.height > 60) bad.push('кнопка в две строки')
    }
    code.nodeValue = was
    return { bad, sizes }
  })()`)
  console.log(`  шапка, ${d.size.name} (← Покер, заголовок, код, Поделиться): ${r.sizes.join('; ')}`)
  return r.bad
}

// Казино (#467): части строки шансов не друг на друге и внутри стола; имя победителя до восьми букв — целиком
async function casinoLinesFit(d: Device): Promise<string[]> {
  return d.eval<string[]>(`(() => {
    const bad = []
    for (const line of document.querySelectorAll('.casino-odds')) {
      const a = line.getBoundingClientRect()
      const parts = [...line.querySelectorAll('.odds-name, .odds-pct, .odds-more')].map((el) => ({ text: el.innerText, box: el.getBoundingClientRect() }))
      parts.forEach((p, i) => {
        if (p.box.left < a.left - 0.5 || p.box.right > a.right + 0.5) bad.push('«' + p.text + '» вышло со стола')
        if (parts[i + 1] && p.box.right > parts[i + 1].box.left + 0.5) bad.push('«' + p.text + '» на «' + parts[i + 1].text + '»')
      })
    }
    for (const el of document.querySelectorAll('.win-name')) if (el.scrollWidth > el.clientWidth) bad.push('имя «' + el.innerText + '» обрезано')
    for (const el of document.querySelectorAll('.casino-win-line')) if (el.scrollWidth > el.clientWidth) bad.push('строка победителя шире стола')
    return bad
  })()`)
}

// Комната холдема с boards бордами, вторая раздача, вид моего телефона: wait — ривер, ход соседа; turn — ривер, мой ход; ended — доиграна
async function narrowTable(
  game: { boards: number; players: number; maxSeats: number },
  phase: 'wait' | 'turn' | 'ended',
  closed = false,
): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const mine = { id: 'own-uzkiy', name: `2 карты, ${game.boards} бордов`, hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', ...(game.boards > 1 ? { boards: game.boards } : {}) }
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: game.maxSeats, cards: 'phones', autoStart: 'off', publicHud: true, games: [mine], game: mine.id }
  const created = table.createTable('me', 'Борис', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  GUESTS.slice(0, game.players - 1).forEach((name, i) => send(`g${i}`, { type: 'sit', name }))
  if (closed) send('me', { type: 'closeTable', closed: true })
  let seed = 467 + game.boards
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  const deck = () => rules.shuffle(rules.deckFor(own.ownGameDef(mine)), bytes)
  const act = (action: Record<string, unknown>) => send(state.hand.seats[state.hand.toAct].id, { type: 'act', action })
  send('me', { type: 'start' }, deck())
  while (state.hand) act({ type: 'fold' })
  send('me', { type: 'start' }, deck())
  for (let i = 0; i < 100 && state.hand; i++) {
    const { stage, seats, toAct, currentBet } = state.hand
    const isMine = seats[toAct].id === 'me'
    if (stage === 'river' && phase !== 'ended' && isMine === (phase === 'turn')) break
    act({ type: seats[toAct].bet < currentBet ? 'call' : 'check' })
  }
  if ((state.hand === null) !== (phase === 'ended')) throw new Error(`раздача не дошла до «${phase}»`)
  return table.viewFor(state, 'me')
}

// Итог раздачи хай/лоу (#227) без сервера — как у открытых карт (openCardsStep): стол собирают правила стола
// и кладут в память «Против ботов». Омаха хай/лоу на троих, раздача доиграна чеками: хай — «Тройка, короли» у Бота
// Север, лоу 7-4-3-2-A — у Бота Юг; под местами «Прошлой раздачи» — делёж банка. Между раздачами боты не ходят
async function hiLoStep(d: Device): Promise<void> {
  await screen('Стол: хай/лоу', d.size, async () => {
    const text = await hiLoTable()
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
    await d.goto('#/poker/bots')
    await d.reload()
    await d.waitText('лоу — Бот Юг (Лоу 7-4-3-2-A)')
    await sleep(1500) // раздача долетела
    await d.eval(`(document.querySelector('.last-hand')?.scrollIntoView({ block: 'start' }), true)`)
    await d.shot('09g-hi-lo-itog', false)
  })
}

// Итог раздачи с лоуболлом (#390) — так же: холдем 2-7 на троих, доигран чеками, банк — у Бота Север с 8-6-4-3-2. Стол со
// вскрытием (09q) с замером подписей у мест (lowballFit) и «Прошлая раздача» (09r).
// npm run shots -- louboll — он, «Кто берёт банк» в редакторе (ownWinEditor) и правила игры (lowballRules)
async function lowballStep(d: Device): Promise<void> {
  await screen('Стол: лоуболл', d.size, async () => {
    const text = await hiLoTable({
      game: { name: 'Холдем 2-7', hole: 2, fromHand: 'any', limit: 'nolimit', lowball: '2-7' },
      hands: { bot1: ['3c', '6d'], bot2: ['Ah', '5c'], me: ['Kh', 'Ks'] },
      board: ['2d', '8h', '4s', 'Jc', 'Qd'],
    })
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
    await d.goto('#/poker/bots')
    await d.reload()
    await d.waitText('Лоу 8-6-4-3-2')
    await d.waitText('Лоу Q-J-8-4-2')
    await sleep(1500) // раздача долетела
    await d.tableShot('09q-louboll-vskrytie')
    await lowballFit(d)
    await d.eval(`(document.querySelector('.last-hand')?.scrollIntoView({ block: 'start' }), true)`)
    await d.shot('09r-louboll-itog', false)
    await noSideScroll(d, '.last-hand')
  })
}

// Названия рук лоуболла у мест: видны у всех троих, целиком в своём месте и в окне. На телефоне — ещё на 320 и 360 px
async function lowballFit(d: Device): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const marks = [...document.querySelectorAll('.seat .seat-mark')].filter((x) => x.offsetParent !== null && x.innerText.includes('Лоу '))
      if (marks.length !== 3) bad.push('названий рук у мест ' + marks.length + ', а не 3')
      for (const x of marks) {
        const a = x.getBoundingClientRect()
        const s = x.closest('.seat').getBoundingClientRect()
        if (x.scrollWidth > x.clientWidth + 0.5 || a.left < s.left - 0.5 || a.right > s.right + 0.5 || a.bottom > s.bottom + 0.5) bad.push('«' + x.innerText + '» не помещается в место')
        if (a.left < 0 || a.right > innerWidth) bad.push('«' + x.innerText + '» за краем окна')
      }
      // Место с названием в две строки выше — на соседа не наезжает
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      const seats = [...document.querySelectorAll('.seat')].filter((x) => x.offsetParent !== null)
      seats.forEach((x, i) => {
        for (const y of seats.slice(i + 1)) if (hit(x.getBoundingClientRect(), y.getBoundingClientRect())) bad.push('место «' + x.innerText.split('\\n')[0] + '» наезжает на соседа')
      })
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  лоуболл: замер подписей у мест на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`лоуболл не помещается:\n${bad.join('\n')}`)
}

async function lowballOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Лоуболл, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await lowballStep(d)
    await screen('Свои игры: кто берёт банк', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await ownWinEditor(d)
    })
    await screen('Стол: правила лоуболла', size, () => lowballRules(d))
  }
}

// Карточка «Правила: Холдем 2-7» (#398) — как у rulesOnly: стол на этом телефоне со своей игрой, касание строки над столом
async function lowballRules(d: Device): Promise<void> {
  const text = await rulesTable({ name: 'Холдем 2-7', hole: 2, fromHand: 'any', limit: 'nolimit', lowball: '2-7' })
  await d.goto('#/poker')
  await d.waitText('Войти по ссылке')
  await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
  await d.goto('#/poker/local')
  await d.reload()
  await d.waitFor('.dock.actions')
  await d.waitFor('button.rules-line')
  await sleep(1500) // раздача долетела
  await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
  await d.waitText('Правила: Холдем 2-7')
  await d.waitText('Лоуболл 2-7: банк берёт самая слабая рука')
  await noSideScroll(d, '.rules-pop')
  await d.shot('09v-louboll-pravila', false)
}

// Карты итога хай/лоу: у Севера — короли (тройка с королём стола), у Юга — туз и тройка (лоу), у меня — дамы и 5-6
// (лоу хуже)
const HI_LO_DEAL: LowDeal = {
  game: { name: 'Омаха хай/лоу', hole: 4, fromHand: 2, limit: 'pot', hiLo: true },
  hands: { bot1: ['Kh', 'Ks', '9c', 'Th'], bot2: ['Ac', '3d', 'Jc', 'Js'], me: ['5h', '6s', 'Qc', 'Qs'] },
  board: ['Kd', '7h', '2s', '4c', 'Qd'],
}
type LowDeal = { game: Record<string, unknown> & { hole: number }; hands: Record<string, string[]>; board: string[] }

// Стол против ботов (BotTable строкой) между раздачами: прошлая — омаха хай/лоу или лоуболл, карты разложены заранее
async function hiLoTable({ game, hands, board }: LowDeal = HI_LO_DEAL): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const mine = { id: 'own-shots', deck: 52, order: 'standard', board: [3, 1, 1], ...game }
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 4, cards: 'phones', autoStart: 'off', games: [mine], game: mine.id }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  ;['Бот Север', 'Бот Юг'].forEach((name, i) => send(`bot${i + 1}`, { type: 'sit', name }))
  // Порядок сдачи — по кругу от первого после кнопки: кнопку даёт пробный старт
  const def = own.ownGameDef(mine)
  const probe = table.handle(state, 'me', { v: PROTOCOL_VERSION, type: 'start' }, now, rules.deckFor(def))
  if (!probe.ok) throw new Error(probe.error)
  const seats: { id: string }[] = probe.state.hand.seats
  const order = seats.map((_, k) => seats[(probe.state.hand.button + 1 + k) % seats.length].id)
  const top = [...Array.from({ length: game.hole }, (_, k) => order.map((id) => hands[id][k])).flat(), ...board]
  send('me', { type: 'start' }, [...top, ...rules.deckFor(def).filter((c: string) => !top.includes(c))])
  // Доиграть чеками и коллами
  for (let i = 0; i < 40 && state.hand; i++) {
    const seat = state.hand.seats[state.hand.toAct]
    send(seat.id, { type: 'act', action: { type: seat.bet < state.hand.currentBet ? 'call' : 'check' } })
  }
  if (state.hand || !state.lastHand?.record?.hands?.me) throw new Error('раздача хай/лоу или лоуболла не доиграна')
  state.settings.game = 'holdem'
  delete state.settings.games
  return JSON.stringify({ id: 'shots-hilo', table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: [] })
}

// Открытые карты своей игры (#226) за столом. Своя игра идёт только в комнате (сервер), а боты и стол на этом
// телефоне своих игр не знают — поэтому стол собирают сами правила стола (createTable, handle из src/poker через
// runnerImport Vite) и кладут в память «Против ботов»: я и три бота, раздача своей игры, мой ход до флопа.
// Стол ботов читает в настройках только холдем и омаху (parseBotTable) — в настройках холдем, а карты раздачи —
// своей игры. На снимке: у ботов открытые лицом, закрытые рубашкой; у меня открытые — с пометкой «видна всем».
// Против ботов свои карты всегда лицом — «свои закрыты, открытая видна» бывает только в комнате (сервер), её снимок
// без сервера не собрать. Три карты, одна открытая (09e) и семь, две открытые (09f)
const OPEN_TABLES = [
  { name: 'Три с открытой', hole: 3, up: 1, file: '09e-otkrytye-karty' },
  { name: 'Семь, две открытые', hole: 7, up: 2, file: '09f-otkrytye-karty-7' },
]

async function openCardsStep(d: Device): Promise<void> {
  for (const game of OPEN_TABLES) {
    await screen(`Стол: ${game.name}`, d.size, async () => {
      const text = await openCardsTable(game)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/bots')
      await d.reload()
      await d.waitFor('.dock.actions')
      await d.waitFor('.seat.me .playing-card.seen')
      await sleep(1500) // раздача долетела
      await d.tableShot(game.file)
    })
  }
}

// Стол против ботов (BotTable строкой) в мой ход: своя игра с открытыми, колода перемешана всякий раз одинаково
async function openCardsTable(game: { name: string; hole: number; up: number }): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const mine = { id: 'own-shots', name: game.name, hole: game.hole, up: game.up, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 4, cards: 'phones', autoStart: 'off', games: [mine], game: mine.id }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  ;['Бот Север', 'Бот Юг', 'Бот Запад'].forEach((name, i) => send(`bot${i + 1}`, { type: 'sit', name }))
  // Перемешать всякий раз одинаково: свой простой счётчик вместо случайности
  let seed = game.hole * 7919
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('me', { type: 'start' }, rules.shuffle(rules.deckFor(own.ownGameDef(mine)), bytes))
  // До моего хода боты уравнивают или чекают
  for (let i = 0; i < 10 && state.hand && state.hand.seats[state.hand.toAct].id !== 'me'; i++) {
    const seat = state.hand.seats[state.hand.toAct]
    send(seat.id, { type: 'act', action: { type: seat.bet < state.hand.currentBet ? 'call' : 'check' } })
  }
  if (state.hand?.seats[state.hand.toAct].id !== 'me') throw new Error('не дошёл мой ход')
  state.settings.game = 'holdem'
  delete state.settings.games
  return JSON.stringify({ id: 'shots-open', table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: [] })
}

// npm run shots -- pravila (#277): карточка «Правила: …» своей игры с открытой картой и хай/лоу — по касанию строки
// над столом. Боты своих игр не знают (parseBotTable — только холдем и омаха), а стол на этом телефоне читает любые
// настройки: стол собирают правила стола и кладут в память «Стола на этом телефоне», раздача идёт, ход — у игрока.
// Снимок с открытой карточкой: стол и панель хода под ней
async function rulesOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Правила игры, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Стол: правила своей игры', size, async () => {
      const text = await rulesTable()
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitFor('.dock.actions')
      await d.waitFor('button.rules-line')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
      await d.waitText('Правила: Омаха с открытой')
      await d.shot('09h-pravila-igry', false)
    })
  }
}

// npm run shots -- pokazat (#278): карточка «Вы сбросили» с «Показать» у сбросившего после конца раздачи — в комнате.
// Сервера в сценарии нет: стол собирают правила стола (как у открытых карт), а соединение комнаты на странице
// подменено своим — отвечает на вход «welcome» и столом в виде моего телефона (viewFor), на историю — пустой.
// Все, кроме Веры, сбросили (и я) — банк ей без вскрытия; она показала одну карту. Снимки — стол (09i) и карточка
// под ним (09j), на 390 и 1366
async function showOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`«Показать» у сбросившего, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Комната: «Вы сбросили»', size, async () => {
      const table = await showTable()
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`) // смена хеша — та же страница: подменённое соединение на месте
      await d.waitText('Вы сбросили')
      await d.waitText('Показать все')
      await d.shot('09i-pokazat-posle-pasa', false)
      // Карточка — под столом, а прокручивается не страница, а свой блок: прокрутить к ней
      await d.eval(`([...document.querySelectorAll('h2')].find((h) => h.innerText === 'Вы сбросили').closest('section').scrollIntoView({ block: 'center' }), true)`)
      await sleep(500)
      await d.shot('09j-pokazat-kartochka', false)
    })
  }
}

const SHOW_CODE = 'KQ7MZP'

// npm run shots -- zakryt (#313): «Стол закрыт». Ведущий (я) закрыл стол — пометка на «Поделиться» и отметка первой
// в «Настройках стола» (09m); новый по ссылке — «Кто вы?» с предупреждением и отказом входа (09n). Соединение подменено,
// как у «Показать»; у нового — своё: при подключении список входа с closed, на вход — отказ и снова список
async function closedOnly(cdp: Cdp): Promise<void> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const created = table.createTable('me', 'Борис', { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off' }, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('vera', { type: 'sit', name: 'Вера' })
  send('gosha', { type: 'sit', name: 'Гоша' })
  send('me', { type: 'closeTable', closed: true })
  const view = table.viewFor(state, 'me')
  for (const size of SIZES.slice(0, 2)) {
    console.log(`«Стол закрыт», ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Комната: ведущий закрыл стол', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(view)}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`)
      await d.waitText('стол закрыт')
      const opened = await d.eval<boolean>(
        `(() => { const s = [...document.querySelectorAll('summary')].find((x) => x.innerText === 'Настройки стола'); if (!s) return false; s.click(); s.scrollIntoView({ block: 'start' }); return true })()`,
      )
      if (!opened) throw new Error('нет «Настроек стола» у ведущего')
      await d.waitText('Новые по ссылке не садятся')
      await sleep(500)
      await d.shot('09m-stol-zakryt-veduschiy', false)
    })
    await screen('Комната: вход на закрытый стол', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.removeItem('fishki.poker.seats'), true)`)
      await d.eval(`(${fakeLobbySocket.toString()})(${PROTOCOL_VERSION}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`)
      await d.waitText('Кто вы?')
      await d.eval(`(() => { const i = document.querySelector('main input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Дима'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
      await d.click('Сесть за стол')
      await sleep(500)
      await d.shot('09n-stol-zakryt-vhod', false)
    })
  }
}

// npm run shots -- konec (#465): «Закончить игру» без записи. Ведущий (я), сыграны две раздачи: окно с «Записать» и «Не
// сохранять» (23a) — касание сразу после открытия и Esc проверены; второй шаг с числом раздач и суммой (23b); «Стереть» —
// «без записи» и у ведущего (23c), раздач в «Прошлых вечерах» нет. Гость: ведущий стёр — то же и стеки (23d). Соединение
// подменено, как у «Показать»; замер — кнопки (choicesFit) и окно (noSideScroll), на телефоне и на 320 и 360 px
async function finishOnly(cdp: Cdp): Promise<void> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { finishedHand, handFor } = await load('history.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const build = (host: string) => {
    const now = Date.now()
    const names: Record<string, string> = { me: 'Борис', vera: 'Вера', gosha: 'Гоша' }
    const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off' }
    const created = table.createTable(host, names[host], settings, now)
    if (!created.ok) throw new Error(created.error)
    let state = created.state
    const hands: unknown[] = []
    const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
      const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
      if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
      const done = finishedHand(state, r.state)
      if (done) hands.push(handFor(done, 'me'))
      state = r.state
    }
    for (const id of Object.keys(names)) if (id !== host) send(id, { type: 'sit', name: names[id] })
    send('vera', { type: 'rebuy', amount: 500 })
    send(host, { type: 'rebuyAnswer', playerId: 'vera', approve: true })
    let seed = 465
    const bytes = (b: Uint8Array) => {
      for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
      return b
    }
    // Две раздачи: первый ходящий поднимает, остальные сбрасывают
    for (let n = 0; n < 2; n++) {
      send(host, { type: 'start' }, rules.shuffle(rules.deckFor(rules.HOLDEM_GAME), bytes))
      send(state.hand.seats[state.hand.toAct].id, { type: 'act', action: { type: 'raise', to: 30 } })
      while (state.hand) send(state.hand.seats[state.hand.toAct].id, { type: 'act', action: { type: 'fold' } })
    }
    if (hands.length !== 2) throw new Error(`раздач сыграно ${hands.length}, а не две`)
    return { view: table.viewFor(state, 'me'), hands }
  }
  const enter = async (d: Device, room: { view: unknown; hands: unknown[] }) => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
    await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(room.view)}, ${JSON.stringify(room.hands)}), true`)
    await d.goto(`#/poker/${SHOW_CODE}`)
    await d.waitText('История раздач')
    await sleep(700) // копия раздач легла в память браузера
  }
  // Раздач этого стола на телефоне: живые записи и метки удалённых
  const saved = (d: Device) =>
    d.eval<{ live: number; marks: number }>(`new Promise((resolve, reject) => {
      const open = indexedDB.open('magic_fishki')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const all = open.result.transaction('hands').objectStore('hands').getAll()
        all.onsuccess = () => {
          const mine = all.result.filter((h) => h.evening.startsWith('${SHOW_CODE}-'))
          resolve({ live: mine.filter((h) => !h.deleted).length, marks: mine.filter((h) => h.deleted).length })
          open.result.close()
        }
      }
    })`)
  const title = (d: Device) => d.eval<string>(`document.querySelector('.finish-shade h2')?.innerText ?? ''`)
  const erasedText = 'раздачи этого вечера стёрты и на этом телефоне'
  const POP = '.finish-shade .gear-pop'
  for (const size of SIZES.slice(0, 2)) {
    console.log(`«Закончить игру» без записи, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Комната: ведущий заканчивает без записи', size, async () => {
      await enter(d, build('me'))
      if ((await saved(d)).live !== 2) throw new Error('копии двух раздач на телефоне нет')
      // Второе касание двойного — по каждой кнопке окна и мимо: ничего не нажалось
      await d.eval(`(async () => {
        const open = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Закончить игру')
        open.scrollIntoView({ block: 'center' })
        open.click()
        await new Promise((r) => setTimeout(r, 60))
        for (const b of document.querySelectorAll('.finish-buttons button')) b.click()
        document.querySelector('.finish-shade').click()
        return true
      })()`)
      await sleep(700)
      if ((await title(d)) !== 'Закончить игру?') throw new Error('двойное касание нажало кнопку окна')
      await choicesFit(d, 'Закончить игру', '.finish-buttons')
      await noSideScroll(d, POP)
      await d.shot('23a-zakonchit-okno', false)
      await d.eval(`(document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), true)`)
      await sleep(200)
      if (await title(d)) throw new Error('Esc не закрыл окно')
      await d.click('Закончить игру')
      await sleep(700)
      await d.click('Не сохранять')
      await d.waitText('2 раздачи')
      await sleep(700)
      await choicesFit(d, 'Стереть игру', '.finish-buttons')
      await noSideScroll(d, POP)
      await d.shot('23b-zakonchit-steret', false)
      await d.click('Стереть')
      await d.waitText(erasedText)
      if ((await d.eval<string>(`JSON.stringify(window.__finish.map((m) => m.erase))`)) !== '[true]') throw new Error('на сервер ушла не одна просьба стереть')
      if (await d.eval<boolean>(`document.body.innerText.includes('Открыть игру')`)) throw new Error('«Открыть игру» у стёртой игры')
      const left = await saved(d)
      if (left.live !== 0 || left.marks !== 2) throw new Error(`раздач осталось ${left.live}, меток ${left.marks}`)
      await d.shot('23c-bez-zapisi-veduschiy', false)
    })
    // Сервер молчит (#467): 10 секунд — кнопки снова работают, со словами (23i); повторили, и пришёл запоздавший ответ
    const q = await Device.open(cdp, size)
    await themeOnly(q)
    await screen('Комната: сервер не ответил на «Стереть»', size, async () => {
      await enter(q, build('me'))
      await q.eval(`(window.__silent = true)`)
      await q.click('Закончить игру')
      await sleep(700)
      await q.click('Не сохранять')
      await sleep(700)
      await q.click('Стереть')
      await sleep(1000)
      const off = () => q.eval<boolean>(`[...document.querySelectorAll('.finish-buttons button')].find((b) => b.innerText.trim() === 'Стереть').disabled`)
      if (!(await off())) throw new Error('ответа ещё ждём, а «Стереть» работает')
      await q.waitText('Сервер не ответил — попробуйте ещё раз')
      if (await off()) throw new Error('сервер не ответил, а «Стереть» неактивна')
      await choicesFit(q, 'Сервер не ответил', '.finish-buttons')
      await noSideScroll(q, POP)
      await q.shot('23i-server-ne-otvetil', false)
      await q.click('Стереть')
      await sleep(300)
      if ((await q.eval<number>(`window.__finish.length`)) !== 2) throw new Error('повторная просьба не ушла')
      await q.eval(`(window.__erase(), true)`)
      await q.waitText(erasedText)
      if ((await saved(q)).live !== 0) throw new Error('запоздавший ответ раздачи не стёр')
    })
    // Сервер молчал, нажали «Записать», а «Стереть» дошло (#474): игра с раздачами, слова об этом (23j); вернулись к столу
    // по ссылке, когда место забыто, — раздачи на месте
    const w = await Device.open(cdp, size)
    await themeOnly(w)
    await screen('Комната: записали, а «Стереть» дошло', size, async () => {
      await enter(w, build('me'))
      await w.eval(`(window.__silent = true)`)
      await w.click('Закончить игру')
      await sleep(700)
      await w.click('Не сохранять')
      await sleep(700)
      await w.click('Стереть')
      await w.waitText('Сервер не ответил — попробуйте ещё раз')
      await w.click('Назад')
      await sleep(700)
      // «Стёрто» приходит, пока игра ещё ложится
      await w.eval(`([...document.querySelectorAll('.finish-buttons button')].find((b) => b.innerText.trim() === 'Записать').click(), window.__erase(), true)`)
      await w.waitText('раздачи на этом телефоне остались')
      await w.waitText('Открыть игру')
      await sleep(500)
      const left = await saved(w)
      if (left.live !== 2 || left.marks !== 0) throw new Error(`игра записана, а раздач ${left.live}, меток ${left.marks}`)
      await noSideScroll(w, 'main .card')
      await w.shot('23j-zapisali-a-stiranie-doshlo', false)
      await w.goto('#/poker')
      await w.waitText('Войти по ссылке')
      await w.goto(`#/poker/${SHOW_CODE}`)
      await sleep(1500)
      if (await w.eval<boolean>(`!!JSON.parse(localStorage.getItem('fishki.poker.seats') || '{}')['${SHOW_CODE}']`)) throw new Error('место не забыто — проверка не о том')
      await w.eval(`(window.__gone(), true)`)
      await w.waitText('раздачи на этом телефоне остались')
      await sleep(700)
      if ((await saved(w)).live !== 2) throw new Error('вернулись к столу — раздачи стёрлись')
    })
    const g = await Device.open(cdp, size)
    await themeOnly(g)
    await screen('Комната: у гостя раздачи стёрты', size, async () => {
      await enter(g, build('vera'))
      if ((await saved(g)).live !== 2) throw new Error('копии двух раздач на телефоне нет')
      await g.eval(`(window.__erase(), true)`)
      await g.waitText(erasedText)
      const left = await saved(g)
      if (left.live !== 0 || left.marks !== 2) throw new Error(`раздач осталось ${left.live}, меток ${left.marks}`)
      await noSideScroll(g, 'main .card')
      await g.shot('23d-bez-zapisi-gost', false)
    })
  }
}

// npm run shots -- konec-svoi (#466): то же окно на своём устройстве. Боты: 24 раздачи, окно (23e); под открытым окном
// раздача доигрывается и следующая начинается сама — число в окне верное, а после «Не сохранять» раздач на телефоне нет;
// то же — из карточки на «Играть». Казино «только казино»: шапка (23f, ещё и на 320 px), окно с незаписанным раундом
// (23g) — отсчёт стоит, второй шаг (23h), «Стереть», «Как в прошлый раз», «Записать»; игра удалена на другом
// устройстве — заново не создаётся
async function finishOwnOnly(cdp: Cdp): Promise<void> {
  const POP = '.finish-shade .gear-pop'
  const store = <T>(d: Device, name: string, pick: string) =>
    d.eval<T>(`new Promise((resolve, reject) => {
      const open = indexedDB.open('magic_fishki')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const all = open.result.transaction('${name}').objectStore('${name}').getAll()
        all.onsuccess = () => (open.result.close(), resolve((${pick})(all.result)))
      }
    })`)
  const hands = (d: Device) => store<string>(d, 'hands', `(all) => all.filter((h) => !h.deleted).length + ' и меток ' + all.filter((h) => h.deleted).length`)
  const games = (d: Device) => store<string>(d, 'games', `(all) => all.map((g) => (g.deleted ? 'удалена' : g.closed ? 'закрыта' : 'открыта')).sort().join(', ')`)
  const expect = (what: string, got: string, want: string) => {
    if (got !== want) throw new Error(`${what}: ${got}, а не ${want}`)
  }
  const askFinish = async (d: Device, button: string) => {
    await d.click(button)
    await d.waitFor(POP)
    await sleep(700) // защита от второго касания двойного
  }

  const evening = await reportEvening()
  const table = JSON.parse(evening.bots)
  table.table.settings.autoStart = 'fast'
  const bots = JSON.stringify(table)
  const sitDown = async (d: Device) => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(bots)}), true)`)
    await d.goto('#/poker/bots')
    await d.reload()
    await d.waitText('Стол с ботами')
    await sleep(700) // раздачи легли в память браузера
    if (!(await hands(d)).startsWith('24 и')) throw new Error(`раздач на телефоне ${await hands(d)}, а не 24`)
  }
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Против ботов без записи, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Против ботов: закончить без записи', size, async () => {
      await sitDown(d)
      await askFinish(d, 'Закончить игру')
      await d.waitText('Сыграно: 24 раздачи')
      await choicesFit(d, 'Закончить игру с ботами', '.finish-buttons')
      await noSideScroll(d, POP)
      await d.shot('23e-boty-okno', false)
      await d.click('Отмена')
      await d.click('Начать раздачу')
      await myTurn(d)
      await d.click('Пас')
      await askFinish(d, 'Закончить игру')
      await d.waitText('Сыграно: 25 раздач', BOTS_TIMEOUT)
      await d.waitText('раздача 26') // началась сама под окном
      await d.click('Не сохранять')
      await d.waitText('Войти по ссылке')
      await sleep(2500) // запоздалый ход бота записал бы раздачу заново
      expect('раздач на телефоне', await hands(d), '0 и меток 25')
      if (await d.eval<boolean>(`!!localStorage.getItem('fishki.poker.bots')`)) throw new Error('стол с ботами остался в памяти')
    })
    await screen('«Играть»: закончить с ботами без записи', size, async () => {
      await sitDown(d)
      await d.goto('#/poker')
      await d.waitText('Выгрузить все')
      await askFinish(d, 'Закончить')
      await d.waitText('Сыграно: 24 раздачи')
      await d.click('Не сохранять')
      await waitGone(d, 'Выгрузить все')
      await d.waitText('Сесть за стол')
      expect('раздач на телефоне', await hands(d), '0 и меток 25')
    })
  }

  const newGame = async (d: Device) => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('В казино')
    await d.waitText('Новая игра — только казино')
    await d.click('Новая игра — только казино')
    await d.waitFor('input[aria-label="Имя гостя"]')
    for (const name of GUESTS.slice(0, 4)) {
      await d.type('input[aria-label="Имя гостя"]', name)
      await sleep(100)
      await d.click('Добавить')
      await sleep(100)
    }
    await d.click('Начать')
    await d.waitText('участников 4')
  }
  // Казино-стол открыт, те же четверо отмечены
  const sameAsLast = async (d: Device) => {
    await d.click('Как в прошлый раз')
    await d.waitText('карты раздаёт программа')
    await d.waitText('участников 4')
  }
  const countdown = (d: Device) => d.eval<string>(`document.querySelector('.casino-dock p')?.innerText ?? ''`)
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Казино без записи, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Казино: закончить без записи', size, async () => {
      await newGame(d)
      await choicesFit(d, 'шапка казино-стола', '.bar-end')
      await noSideScroll(d, '.bar')
      await d.shot('23f-kazino-shapka', false)
      await d.click('Раздать')
      await sleep(2500)
      await askFinish(d, 'Закончить')
      const before = await countdown(d)
      if (!before.startsWith('Стол 1 через')) throw new Error(`под окном «${before}», а не отсчёт до первого стола`)
      await d.eval(`(document.dispatchEvent(new Event('visibilitychange')), true)`) // вернулись на вкладку при открытом окне
      await sleep(5500)
      expect('отсчёт под окном', await countdown(d), before)
      await d.waitText('он пропадёт в обоих случаях')
      await choicesFit(d, 'Закончить казино', '.finish-buttons')
      await noSideScroll(d, POP)
      await d.shot('23g-kazino-okno', false)
      await d.click('Отмена')
      await d.waitFor('.casino-board.open', 9000) // отсчёт пошёл дальше
      await roundRecorded(d)
      await askFinish(d, 'Закончить')
      await d.click('Не сохранять')
      await d.waitText('1 раунд, 4 участника')
      await sleep(700)
      await choicesFit(d, 'Стереть казино', '.finish-buttons')
      await noSideScroll(d, POP)
      await d.shot('23h-kazino-steret', false)
      await d.click('Стереть')
      await d.waitText('Как в прошлый раз')
      expect('игры', await games(d), 'удалена')
      // Следующая проба — одним касанием; раундов нет — второго шага нет
      await sameAsLast(d)
      expect('игры', await games(d), 'открыта, удалена')
      await askFinish(d, 'Закончить')
      await d.click('Не сохранять')
      await d.waitText('Как в прошлый раз')
      expect('игры', await games(d), 'удалена, удалена')
      await sameAsLast(d)
      await d.click('Раздать')
      await roundRecorded(d)
      await askFinish(d, 'Закончить')
      await d.click('Записать')
      await d.waitText('Открыть снова')
      expect('игры', await games(d), 'закрыта, удалена, удалена')
      // Окно открыто, а игру тем временем удалили на другом устройстве
      await d.goto('#/poker')
      await d.waitText('Как в прошлый раз')
      await sameAsLast(d)
      await askFinish(d, 'Закончить')
      await d.eval(`new Promise((resolve, reject) => {
        const open = indexedDB.open('magic_fishki')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction('games', 'readwrite')
          const all = tx.objectStore('games').getAll()
          all.onsuccess = () => {
            for (const g of all.result) if (!g.deleted && !g.closed) tx.objectStore('games').put({ id: g.id, updatedAt: new Date().toISOString(), deleted: true })
          }
          tx.oncomplete = () => (open.result.close(), resolve(true))
        }
      })`)
      await d.click('Записать')
      await d.waitText('Игра не найдена')
      expect('игры', await games(d), 'закрыта, удалена, удалена, удалена')
    })
  }
  const small: Size = { name: '320', width: 320, height: 640 }
  const s = await Device.open(cdp, small)
  await themeOnly(s)
  await screen('Казино: шапка', small, async () => {
    await newGame(s)
    await noSideScroll(s, '.bar')
    await s.shot('23f-kazino-shapka', false)
  })
}

// npm run shots -- konec-poker (Р-173): под открытым окном «Закончить» в игру «только казино» на другом телефоне добавили
// покер. «Записать» при незаписанном раунде (23i) и «Не сохранять» до раздачи (23j): окно закрывается, под столом — куда
// идти, игра с покером цела, раунд остаётся на столе и записывается; на экране игры есть «Закрыть игру»
async function finishPokerAddedOnly(cdp: Cdp): Promise<void> {
  const sizes: Size[] = [
    { name: '360', width: 360, height: 740 },
    { name: '390', width: 390, height: 844 },
    { name: '1280', width: 1280, height: 800 },
    { name: '1920', width: 1920, height: 1080 },
  ]
  // Игры на телефоне; change — правка открытой игры, как её принесла бы синхронизация
  const games = (d: Device, change: string) =>
    d.eval<string>(`new Promise((resolve, reject) => {
      const open = indexedDB.open('magic_fishki')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const tx = open.result.transaction('games', 'readwrite')
        const all = tx.objectStore('games').getAll()
        const seen = []
        all.onsuccess = () => {
          for (const g of all.result) {
            if (g.deleted) { seen.push('удалена'); continue }
            ;(${change})(g, tx.objectStore('games'))
            seen.push((g.closed ? 'закрыта' : 'открыта') + ', закупов ' + g.entries.length + ', раундов ' + (g.casino ?? []).length)
          }
        }
        tx.oncomplete = () => (open.result.close(), resolve(seen.sort().join('; ')))
      }
    })`)
  const seen = (d: Device) => games(d, '() => {}')
  const addPoker = (d: Device) =>
    games(d, `(g, store) => {
      if (g.mode !== 'casino') return
      g.mode = 'mixed'
      g.entries = [{ id: 'poker-1', playerId: g.players[0].id, kind: 'buyin', chips: 1000, at: new Date().toISOString() }]
      store.put({ ...g, updatedAt: new Date().toISOString() })
    }`)
  const expect = (what: string, got: string, want: string) => {
    if (got !== want) throw new Error(`${what}: ${got}, а не ${want}`)
  }
  const newGame = async (d: Device) => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('В казино')
    await d.waitText('Новая игра — только казино')
    await d.click('Новая игра — только казино')
    await d.waitFor('input[aria-label="Имя гостя"]')
    for (const name of GUESTS.slice(0, 4)) {
      await d.type('input[aria-label="Имя гостя"]', name)
      await sleep(100)
      await d.click('Добавить')
      await sleep(100)
    }
    await d.click('Начать')
    await d.waitText('участников 4')
  }
  // Окно открыто, на другом телефоне добавили покер, кнопка нажата — окна нет, под столом слова
  const pressAfterPoker = async (d: Device, button: string) => {
    await d.click('Закончить')
    await d.waitFor('.finish-shade .gear-pop')
    await sleep(700) // защита от второго касания двойного
    await addPoker(d)
    await d.click(button)
    await waitGone(d, 'Закончить игру?')
    await d.waitText('В игру добавили покер')
    const left = await d.eval<boolean>(`[...document.querySelectorAll('.bar button')].some((b) => b.innerText.trim() === 'Закончить')`)
    if (left) throw new Error('«Закончить» осталась в шапке игры с покером')
    await noSideScroll(d, '.casino-dock')
    await d.setWidth() // замер оставляет 390
  }
  for (const size of sizes) {
    console.log(`Казино: под окном «Закончить» добавили покер, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Казино: добавили покер', size, async () => {
      await newGame(d)
      await pressAfterPoker(d, 'Не сохранять')
      expect('игры', await seen(d), 'открыта, закупов 1, раундов 0')
      await d.shot('23j-kazino-poker-bez-raunda', false)

      await newGame(d)
      await d.click('Раздать')
      await sleep(2500)
      await pressAfterPoker(d, 'Записать')
      await d.waitText('Сначала запишите раунд')
      expect('игры', await seen(d), 'открыта, закупов 1, раундов 0; открыта, закупов 1, раундов 0')
      await d.shot('23i-kazino-poker-raund', false)
      await roundRecorded(d) // отсчёт пошёл дальше, раунд лёг в игру
      expect('игры', await seen(d), 'открыта, закупов 1, раундов 0; открыта, закупов 1, раундов 1')
      await d.click('← Игра')
      await d.waitText('Закрыть игру')
    })
  }
}

// npm run shots -- otoiti (#323): «Отойти» по правилам румов, карточка «Мои фишки» в комнате. Кэш: я (Борис) отметил
// «Отойду перед своим BB» (09s); я пропускал, а раздача прошла — «Поставить BB и играть» и «Ждать свой BB» (09t).
// Турнир: я отошёл — «Вы отошли…» и «Вернуться» (09u). Соединение подменено, как у «Показать»; на 390 и 1366
async function sitOutOnly(cdp: Cdp): Promise<void> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const { DEFAULT_TOURNAMENT } = await load('tournament.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const build = (settings: Record<string, unknown>, steps: (send: (from: string, body: Record<string, unknown>) => void, get: () => any) => void) => {
    const base = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'live', autoStart: 'off' }
    const created = table.createTable('host', 'Аня', { ...base, ...settings }, now)
    if (!created.ok) throw new Error(created.error)
    let state = created.state
    const send = (from: string, body: Record<string, unknown>) => {
      const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now)
      if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
      state = r.state
    }
    send('me', { type: 'sit', name: 'Борис' })
    send('vera', { type: 'sit', name: 'Вера' })
    send('gosha', { type: 'sit', name: 'Гоша' })
    steps(send, () => state)
    return table.viewFor(state, 'me')
  }
  // Раздача до конца: ходящие сбрасывают, банк оставшемуся
  const finish = (send: (from: string, body: Record<string, unknown>) => void, get: () => any) => {
    for (let i = 0; i < 8 && get().hand && get().hand.toAct !== -1; i++) {
      const hand = get().hand
      send(hand.seats[hand.toAct].id, { type: 'act', action: { type: 'fold' } })
    }
    const hand = get().hand
    if (hand) send('host', { type: 'award', winners: hand.pots.map((p: { eligible: string[] }) => [p.eligible[0]]) })
  }
  const cases = [
    {
      file: '09s-otoidu-pered-bb',
      title: 'отметка «перед своим BB»',
      wait: 'Доиграете и встанете сами',
      view: build({}, (send, get) => {
        send('host', { type: 'start' })
        finish(send, get)
        send('me', { type: 'sitOutBB', on: true })
      }),
    },
    {
      file: '09t-vernutsya-bb',
      title: 'вернуться: поставить BB или ждать',
      wait: 'Ждать свой BB',
      view: build({}, (send, get) => {
        send('me', { type: 'sitOut', sittingOut: true })
        send('host', { type: 'start' })
        finish(send, get)
      }),
    },
    {
      file: '09u-turnir-otoshel',
      title: 'турнир: отошёл',
      wait: 'Вы отошли',
      view: build(
        { sb: 10, bb: 20, format: 'tournament', tournament: { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10, antePct: 10 } },
        (send) => {
          send('me', { type: 'sitOut', sittingOut: true })
          send('host', { type: 'start' })
        },
      ),
    },
  ]
  for (const size of SIZES.slice(0, 2)) {
    for (const c of cases) {
      console.log(`«Отойти», ${c.title}, ${size.width} × ${size.height}`)
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Комната: ${c.title}`, size, async () => {
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(c.view)}), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        await d.waitText(c.wait)
        await d.eval(`([...document.querySelectorAll('h2')].find((h) => h.innerText.startsWith('Мои фишки')).closest('section').scrollIntoView({ block: 'center' }), true)`)
        await sleep(500)
        await d.shot(c.file, false)
      })
    }
  }
}

// npm run shots -- sidim (#315): «Стол: я внизу / как сидим». Комната на шестерых, я (Борис) — на месте 4, мой ход
// на префлопе, свои карты открыты; соединение подменено, как у «Показать». Тот же стол в обоих видах — «я внизу» (09o)
// и «как сидим» (09p), на 390 и 1366; на каждом — места не наезжают друг на друга, иначе сбой. Каждый вид — своё
// хранилище: выбор вида читается при первом столе страницы
async function seatedOnly(cdp: Cdp): Promise<void> {
  const view = await seatedTable()
  for (const size of SIZES.slice(0, 2)) {
    for (const [seated, file] of [
      [false, '09o-stol-ya-vnizu'],
      [true, '09p-stol-kak-sidim'],
    ] as const) {
      console.log(`Стол ${seated ? '«как сидим»' : '«я внизу»'}, ${size.width} × ${size.height}`)
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Комната: ${seated ? 'как сидим' : 'я внизу'}`, size, async () => {
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        await d.eval(`(localStorage.setItem('fishki.poker.open', 'on'), localStorage.setItem('fishki.poker.seated', ${seated ? "'on'" : "''"}), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(view)}), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        await d.waitText('Ваш ход')
        await sleep(1800) // полёт карт раздачи
        const hits = await d.eval<string[]>(`(() => {
          const seats = [...document.querySelectorAll('.spots .seat')].map((el) => ({ name: el.querySelector('.seat-name')?.textContent ?? '?', r: el.getBoundingClientRect() }))
          const out = []
          for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) {
            const a = seats[i].r, b = seats[j].r
            if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(seats[i].name + ' и ' + seats[j].name)
          }
          return out
        })()`)
        if (hits.length > 0) throw new Error(`места наезжают: ${hits.join(', ')}`)
        await d.tableShot(file)
      })
    }
  }
}

// npm run shots -- peremeshat (#316): «Перемешать места» — розыгрыш кнопки до первой раздачи. Комната на шестерых,
// я (Борис) — ведущий, после перемешивания — на месте 4; у мест — карты розыгрыша лицом, у старшей (Аня, K♠ старше
// K♥ Димы) — «Баттон»; внизу — «Перемешать места» рядом с «Начать раздачу». «Я внизу» (09q) и «как сидим» (09r),
// на 390 и 1366; карт розыгрыша на столе нет или нет «Баттона» — сбой
async function shuffleOnly(cdp: Cdp): Promise<void> {
  const view = await shuffleTable()
  for (const size of SIZES.slice(0, 2)) {
    for (const [seated, file] of [
      [false, '09q-peremeshat-ya-vnizu'],
      [true, '09r-peremeshat-kak-sidim'],
    ] as const) {
      console.log(`«Перемешать места», ${seated ? '«как сидим»' : '«я внизу»'}, ${size.width} × ${size.height}`)
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Комната: перемешать места, ${seated ? 'как сидим' : 'я внизу'}`, size, async () => {
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        await d.eval(`(localStorage.setItem('fishki.poker.seated', ${seated ? "'on'" : "''"}), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(view)}), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        await d.waitText('Перемешать места')
        await sleep(600)
        const drawn = await d.eval<number>(`document.querySelectorAll('.spots .seat-draw').length`)
        if (drawn !== 5) throw new Error(`карт розыгрыша у мест — ${drawn}, а не 5`)
        await d.waitText('Баттон')
        await d.tableShot(file)
      })
    }
  }
}

// Комната на шестерых с живыми картами до первой раздачи, в виде моего телефона: я (Борис) — ведущий, Вера, Гоша, Дима,
// Аня; ведущий перемешал места колодой, где новая рассадка — Вера, Гоша, Дима, я, Аня, а карты розыгрыша — Q♦, 7♠, K♥,
// 4♣, K♠: старшая — у Ани
async function shuffleTable(): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const { buildDeck, HOLDEM } = await load('cards.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const created = table.createTable('me', 'Борис', { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, autoStart: 'off' }, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  for (const [id, name] of [
    ['vera', 'Вера'],
    ['gosha', 'Гоша'],
    ['dima', 'Дима'],
    ['anya', 'Аня'],
  ]) {
    send(id, { type: 'sit', name })
  }
  // Ключи рассадки по местам до перемешивания (я, Вера, Гоша, Дима, Аня), затем карты розыгрыша по новым местам
  const top = ['Tc', '2c', '5h', '8d', 'Js', 'Qd', '7s', 'Kh', '4c', 'Ks']
  send('me', { type: 'shuffleSeats' }, [...top, ...(buildDeck(HOLDEM) as string[]).filter((c) => !top.includes(c))])
  if (state.seatDraw?.button !== 'anya') throw new Error('старшая карта розыгрыша — не у Ани')
  const mine = (state as { players: { id: string; seat: number }[] }).players.find((p) => p.id === 'me')
  if (!mine || mine.seat === 0) throw new Error('я на месте 1 — разницы видов на снимке не будет')
  return table.viewFor(state, 'me')
}

// Комната на шестерых с картами на телефонах, в виде моего телефона: Аня (ведущая), Вера, Гоша, я (Борис), Дима —
// первая раздача, до моего хода все уравнивают
async function seatedTable(): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const { stackedDeck } = await load('testing.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('vera', { type: 'sit', name: 'Вера' })
  send('gosha', { type: 'sit', name: 'Гоша' })
  send('me', { type: 'sit', name: 'Борис' })
  send('dima', { type: 'sit', name: 'Дима' })
  send('host', { type: 'start' }, stackedDeck([['Ah', 'Kd'], ['9s', '9c'], ['Qh', 'Jh'], ['7c', '2d'], ['5s', '4s']], ['As', '9h', '5d', '3c', 'Jc']))
  for (let i = 0; i < 10 && state.hand; i++) {
    const seat = state.hand.seats[state.hand.toAct]
    if (seat.id === 'me') break
    send(seat.id, { type: 'act', action: { type: state.hand.currentBet > seat.bet ? 'call' : 'check' } })
  }
  const hand = state.hand
  if (!hand || hand.seats[hand.toAct].id !== 'me') throw new Error('мой ход не пришёл')
  const view = table.viewFor(state, 'me')
  const mine = (view as { players: { id: string; seat: number }[] }).players.find((p) => p.id === 'me')
  if (!mine || mine.seat === 0) throw new Error('я на месте 1 — разницы видов на снимке не будет')
  return view
}

// Соединение комнаты для нового на закрытом столе (#313): при подключении — список входа с closed, на вход — отказ
// «Стол закрыт ведущим» и снова список
function fakeLobbySocket(v: number): void {
  const w = window as unknown as Record<string, unknown>
  class FakeSocket {
    static CONNECTING = 0
    static OPEN = 1
    static CLOSING = 2
    static CLOSED = 3
    readyState = 0
    onopen: (() => void) | null = null
    onmessage: ((e: { data: string }) => void) | null = null
    onclose: ((e: { code: number }) => void) | null = null
    constructor() {
      setTimeout(() => {
        this.readyState = 1
        this.onopen?.()
        this.reply({ type: 'lobby', roster: [], seated: [], closed: true })
      }, 50)
    }
    reply(body: Record<string, unknown>) {
      setTimeout(() => this.onmessage?.({ data: JSON.stringify({ v, ...body }) }), 10)
    }
    send(raw: string) {
      if (raw === 'ping') return setTimeout(() => this.onmessage?.({ data: 'pong' }), 10)
      const msg = JSON.parse(raw) as { type: string }
      if (msg.type === 'join') {
        this.reply({ type: 'error', error: 'Стол закрыт ведущим' })
        this.reply({ type: 'lobby', roster: [], seated: [], closed: true })
      }
    }
    close() {
      this.readyState = 3
    }
  }
  w.WebSocket = FakeSocket
}

// npm run shots -- mak (#279): «Прошлая раздача» в комнате с «Мак сам» — у проигравшего на вскрытии «Гоша — сбросил без
// показа», без карт. Соединение подменено, как у «Показать» (fakeRoomSocket); снимок — на 390
async function muckOnly(cdp: Cdp): Promise<void> {
  const size = SIZES[0]
  console.log(`Мак на вскрытии, ${size.width} × ${size.height}`)
  const d = await Device.open(cdp, size)
  await themeOnly(d)
  await screen('Комната: «сбросил без показа»', size, async () => {
    const table = await muckTable()
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
    await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}), true`)
    await d.goto(`#/poker/${SHOW_CODE}`)
    await d.waitText('сбросил без показа')
    // «Прошлая раздача» — под столом, в своём прокручиваемом блоке
    await d.eval(`([...document.querySelectorAll('h2')].find((h) => h.innerText.startsWith('Прошлая раздача')).closest('section').scrollIntoView({ block: 'start' }), true)`)
    await sleep(500)
    await d.shot('09k-mak-sbrosil-bez-pokaza', false)
  })
  // «Мак по выбору» (#286): я решаю — карточка «Показать карты?» внизу экрана; срок паузы — от времени страницы
  await screen('Комната: «Показать карты?»', size, async () => {
    const table = (await muckTable('manual')) as { muckVote: Record<string, unknown> }
    const vote = JSON.stringify(table.muckVote)
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
    await d.eval(`(${fakeRoomSocket.toString()})({ ...${JSON.stringify(table)}, muckVote: { ...${vote}, deadline: Date.now() + 9000 } }), true`)
    await d.goto(`#/poker/${SHOW_CODE}`)
    await d.waitText('Показать карты?')
    await sleep(500)
    await d.shot('09l-mak-po-vyboru', false)
  })
}

// npm run shots -- bomb (#339): бомб-пот. Форма «Новая комната» с галочкой «Бомб-пот» и полями (03p), омаха с 4
// бордами — строка «карт не хватит» под полями (03q); комната (соединение подменено, как у «Показать»): я ведущий,
// между раздачами отмечено «Бомб-пот в следующей раздаче» — строка над столом и нажатая кнопка внизу (09p); раздача
// бомб-пота на двух бордах — плашка над столом (09o). Замер: поля и плашка (bombFit) на 320, 360 и 390 px
async function bombOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Бомб-пот, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Новая комната: бомб-пот', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.click('Настроить…')
      await d.waitText('Новая комната')
      await d.click('На телефонах')
      await d.click('Бомб-пот за этим столом')
      await d.waitText('Взнос, ББ')
      await d.waitText('Все ставят 2 ББ, блайндов и торгов до флопа нет, сразу флоп; банк делится между бордами.')
      await choicesFit(d, 'Новая комната: бомб-пот')
      await bombFit(d, '.bomb-fields')
      await d.shot('03p-komnata-bomb-pot')
      await d.click('Омаха')
      await d.eval(`([...document.querySelectorAll('.bomb-fields button')].find((b) => b.innerText.trim() === '4').click(), true)`)
      await d.waitText('Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе')
      await bombFit(d, '.bomb-fields')
      await d.shot('03q-komnata-bomb-pot-karty')
      await d.click('Отмена')
      await d.waitText('Сесть за стол')
    })
    for (const phase of ['next', 'hand'] as const) {
      await screen(phase === 'hand' ? 'Комната: раздача бомб-пота' : 'Комната: следующая — бомб-пот', size, async () => {
        const table = await bombTable(phase)
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        if (phase === 'hand') {
          await d.waitText('Бомб-пот · все по 2 ББ · 2 борда')
          await d.waitText('Бомб-пот, взнос 20')
          await d.waitFor('.game-boards')
          await sleep(1500) // раздача долетела
          await bombFit(d, '.bomb-badge')
          await d.tableShot('09o-bomb-pot-stol')
        } else {
          await d.waitText('Следующая раздача — бомб-пот')
          await d.waitText('Бомб-пот в следующей раздаче ✓')
          await sleep(500)
          await choicesFit(d, 'Комната: следующая — бомб-пот')
          await bombFit(d, '.bomb-next')
          await d.tableShot('09p-bomb-pot-sleduyuschaya')
        }
      })
    }
  }
}

// npm run shots -- programma (#422): «Программа вечера» за столом комнаты, я — ведущий. Идёт раздача, мой ход (09zu-razdacha)
// и отметка «Пропустить игру ✓» в карточке «Ведущий» (09zu-vedushchiy); между раздачами — кнопки внизу (09zu-mezhdu);
// вскрытие, а игра уже следующая: стад → холдем (09zu-stad-holdem) и холдем → стад (09zu-holdem-stad), затем первая
// раздача стада (09zu-pervaya); восьмой игрок — пропуск между раздачами и та же подпись в раздаче (09zu-propusk,
// 09zu-propusk-razdacha); названия по 24 знака (09zu-dlinnye); турнир (09zu-turnir). Замеры — programFit, studFit, choicesFit, mySeatShown
type ProgramPhase = 'hand' | 'between' | 'studHoldem' | 'holdemStud' | 'skipped' | 'long' | 'tournament'
type ProgramScreen = { phase: ProgramPhase; steps: { file: string; line: string; stud?: number }[] }
const LONG_NAMES = ['Омаха шесть карт хай/лоу', 'Дро от двойки до семёрки'] // по 24 знака — самые длинные
const PROGRAM_SCREENS: ProgramScreen[] = [
  { phase: 'hand', steps: [{ file: '09zu-razdacha', line: 'Сейчас 7-Card Stud · ещё 4 раздачи · дальше Razz', stud: 3 }] },
  { phase: 'between', steps: [{ file: '09zu-mezhdu', line: 'Сейчас 7-Card Stud · ещё 4 раздачи · дальше Razz' }] },
  { phase: 'studHoldem', steps: [{ file: '09zu-stad-holdem', line: 'Новая игра: Холдем, фикс-лимит · последняя раздача · дальше Холдем, без лимита', stud: 7 }] },
  {
    phase: 'holdemStud',
    steps: [
      { file: '09zu-holdem-stad', line: 'Новая игра: 7-Card Stud · круг · дальше Razz' },
      { file: '09zu-pervaya', line: 'Новая игра: 7-Card Stud · ещё 7 раздач · дальше Razz', stud: 3 },
    ],
  },
  {
    phase: 'skipped',
    steps: [
      { file: '09zu-propusk', line: 'Razz и 7-Card Stud пропущены: они до 7 игроков, а за столом 8' },
      { file: '09zu-propusk-razdacha', line: 'Razz и 7-Card Stud пропущены: они до 7 игроков, а за столом 8' },
    ],
  },
  { phase: 'long', steps: [{ file: '09zu-dlinnye', line: `Новая игра: ${LONG_NAMES[1]} · последняя раздача · дальше ${LONG_NAMES[0]}` }] },
  { phase: 'tournament', steps: [{ file: '09zu-turnir', line: 'Сейчас Холдем · ещё 19 мин · дальше Омаха' }] },
]

// Самое низкое и узкое окно — только конец раздачи у ведущего (#451): внизу два ряда кнопок, стол листается сильнее всего
const PROGRAM_LOW: Size = { name: '320', width: 320, height: 640 }

async function programOnly(cdp: Cdp): Promise<void> {
  const bad: string[] = []
  for (const size of [PROGRAM_LOW, ...STUD_SIZES]) {
    console.log(`Программа вечера, ${size.width} × ${size.height}`)
    for (const { phase, steps } of PROGRAM_SCREENS) {
      if (size === PROGRAM_LOW && phase !== 'between') continue
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Программа вечера: ${phase}`, size, async () => {
        const { tables, marked, before } = await programTables(phase)
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), localStorage.setItem('fishki.poker.open', 'on'), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(before ?? tables[0])}), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        if (before) {
          await d.waitText('Сейчас 7-Card Stud · ещё 5 раздач · дальше Razz')
          await sleep(1800)
        }
        for (const [i, step] of steps.entries()) {
          if (i > 0 || before) await d.eval(`(window.__push(${JSON.stringify(tables[i])}), true)`)
          await d.waitText(step.line)
          await sleep(1800) // раздача долетела
          const where = `${step.file}, ${size.width} × ${size.height}, `
          // Раздача кончилась на глазах: моё место видно само — до замеров ниже, они листают стол и меняют окно
          if (before) bad.push(...(await mySeatShown(d, tables[i])).map((line) => where + line))
          bad.push(...(await programFit(d)).map((line) => where + line))
          // 360 × 640 после вскрытия: стол выше видимого и листается — нижние места уходят под край, а не под панель
          const scrolls = size.height === 640 && step.stud === 7
          if (step.stud) bad.push(...(await studFit(d, step.stud)).filter((line) => !scrolls || !line.endsWith('под панелью хода')).map((line) => where + line))
          if (await d.eval<boolean>(`document.querySelector('.table-dock .program-row') !== null`)) await choicesFit(d, step.file, '.table-dock .program-row')
          await d.tableShot(step.file)
        }
        if (!marked) return
        // Отметка пропуска во время раздачи — на кнопке в карточке «Ведущий» и в строке
        await d.eval(`(window.__push(${JSON.stringify(marked)}), true)`)
        await d.waitText('Сейчас 7-Card Stud · сменится после этой раздачи · дальше Razz')
        await d.waitText('Пропустить игру ✓')
        await d.eval(`(document.querySelector('.card.host').scrollIntoView({ block: 'start' }), true)`)
        await choicesFit(d, 'карточка «Ведущий»', '.card.host .program-row')
        await d.shot('09zu-vedushchiy', false)
      })
    }
  }
  if (bad.length > 0) throw new Error(`программа вечера не помещается:\n${bad.join('\n')}`)
}

// Раздача кончилась (#451): моё место целиком между верхом стола и нижними кнопками; докручено — только если без этого не
// помещалось; пролистал сам — следующие столы той же раздачи (table) обратно не дёргают. Потом — как было
async function mySeatShown(d: Device, table: unknown): Promise<string[]> {
  if (d.size.width >= 1024) return [] // широкое окно: стол в окне целиком, места — seatsClearOfDock
  const seat = () =>
    d.eval<{ top: number; bottom: number; from: number; to: number; scroll: number }>(`(() => {
      const area = document.querySelector('.table-scroll')
      const seat = document.querySelector('.seat.me').getBoundingClientRect()
      const box = area.getBoundingClientRect()
      return {
        top: Math.round(seat.top),
        bottom: Math.round(seat.bottom),
        from: Math.round(box.top),
        to: Math.round(Math.min(box.bottom, document.querySelector('.table-dock').getBoundingClientRect().top)),
        scroll: Math.round(area.scrollTop),
      }
    })()`)
  const scrollTo = (top: number) => d.eval(`(document.querySelector('.table-scroll').scrollTop = ${top}, true)`)
  const bad: string[] = []
  const now = await seat()
  console.log(`  моё место после раздачи: ${now.top}–${now.bottom} px, видно ${now.from}–${now.to}, прокрутка ${now.scroll}`)
  if (now.bottom > now.to + 1) bad.push(`моё место под нижними кнопками на ${now.bottom - now.to} px`)
  if (now.top < now.from - 1) bad.push(`моё место ушло за верхний край на ${now.from - now.top} px`)
  if (now.scroll === 0) return bad
  await scrollTo(0)
  if ((await seat()).bottom <= now.to) bad.push('моё место помещалось, а стол прокрутился')
  await d.eval(`(window.__push(${JSON.stringify(table)}), true)`)
  await sleep(1500)
  const after = await seat()
  if (after.scroll !== 0) bad.push(`стол пролистали вверх, а он сам прокрутился на ${after.scroll} px`)
  await scrollTo(now.scroll)
  return bad
}

// npm run shots -- nabor (#423): «Программа вечера» в форме «Новая комната» — HORSE сразу (03t-programma-horse), свой набор с
// подписями, списком «Добавить игру» и названием своей игры одним словом на 24 знака (03t-programma-svoy); своя «Быстрая
// комната» с набором (05ze-bystraya-programma) и «Играть» со строкой под кнопкой (02h-igrat-programma), она же после
// удаления своих игр (02h-igrat-bez-programmy); раздел справки (14zp-spravka-programma). Замеры — choicesFit, noSideScroll
const SET_LONG_NAME = 'Безлимитнаяомахавосьмёрк'
async function programSetOnly(cdp: Cdp): Promise<void> {
  const own = (id: string, name: string, extra: Record<string, unknown>) =>
    ({ id, name, hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', ...extra })
  const games = [own('own-long', SET_LONG_NAME, { hole: 7, fromHand: 2, limit: 'pot' }), own('own-friday', 'Пятничная', { hole: 3 })]
  // Галочка label с текстом: стоит ли и можно ли нажать
  const check = (d: Device, text: string) =>
    d.eval<{ on: boolean; off: boolean }>(`(() => {
      const input = [...document.querySelectorAll('label.check')].find((l) => l.innerText.trim() === ${JSON.stringify(text)}).querySelector('input')
      return { on: input.checked, off: input.disabled }
    })()`)
  // Кнопка строки набора — по подписи для чтения с экрана: «Выше: Razz»
  const row = (d: Device, label: string) => d.eval(`(document.querySelector('[aria-label=${JSON.stringify(label)}]').click(), true)`)
  const fits = async (d: Device, where: string) => {
    await choicesFit(d, where)
    await choicesFit(d, `${where}, строки набора`, '.program-moves')
    await noSideScroll(d, '.program-fields')
  }
  const PROGRAM = 'Программа вечера: игры сменяются сами'
  const MIX = 'Батон предлагает игру перед раздачей'
  for (const size of SIZES) {
    console.log(`Набор «Программы вечера», ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Новая комната: программа вечера', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.ownGames', ${JSON.stringify(JSON.stringify(games))}), true)`)
      await d.click('Настроить…')
      await d.waitText('Новая комната')
      await d.click(MIX)
      if (!(await check(d, PROGRAM)).off) throw new Error('с «Миксом» программа включается')
      await d.waitText('Вместе с «Миксом» нельзя')
      await d.click(MIX)
      await d.click(PROGRAM)
      await d.waitText('Набор: HORSE')
      await d.waitText('Razz, 7-Card Stud, Stud хай/лоу — до 7 игроков: сядет больше — пропустятся')
      if (!(await check(d, MIX)).off) throw new Error('с программой «Микс» включается')
      const poker = () => d.eval<boolean>(`[...document.querySelectorAll('legend')].some((l) => l.innerText.trim() === 'Покер')`)
      if (await poker()) throw new Error('с программой поле «Покер» на экране')
      await fits(d, 'Новая комната: HORSE')
      await d.shot('03t-programma-horse')

      await row(d, 'Ниже: Холдем')
      await d.waitText('Набор: Свой')
      await row(d, 'Убрать: Stud хай/лоу')
      await d.click('Добавить игру')
      await d.waitText('Из готовых наборов')
      await d.click(SET_LONG_NAME)
      await d.click('Пятничная')
      await d.click('Омаха, пот-лимит')
      await d.click('Каждые N минут')
      await d.click('Случайный')
      await d.waitText('без лимита · до 10 игроков · своя игра')
      await d.waitText(`${SET_LONG_NAME} — до 6 игроков: сядет больше — пропустится`)
      await fits(d, 'Новая комната: свой набор')
      await noSideScroll(d, 'main')
      await d.shot('03t-programma-svoy')

      await d.click('HORSE')
      await d.waitText('Набор: HORSE')
      await d.click(PROGRAM)
      await sleep(200)
      if (!(await poker())) throw new Error('программу сняли, а поля «Покер» нет')
      await d.click('Отмена')
      await d.waitText('Сесть за стол')
    })
    await screen('Быстрая комната: программа вечера', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await d.click('Настроить быструю комнату')
      await d.click(PROGRAM)
      await d.waitText('Набор: HORSE')
      for (const name of ['Razz', '7-Card Stud', 'Stud хай/лоу', 'Омаха хай/лоу (фикс)']) await row(d, `Убрать: ${name}`)
      await d.waitText('В программе — от 2 до 10 игр: добавьте ещё')
      await d.click('Добавить игру')
      await d.waitText('Из готовых наборов')
      await d.click(SET_LONG_NAME)
      await d.click('Пятничная')
      await d.click('Свернуть список игр')
      await d.click('Каждые N минут')
      await d.eval(`(document.querySelector('.program-fields').closest('form').requestSubmit(), true)`)
      await d.waitText('Сохранено')
      await d.waitText('Свой набор: 3 игры, каждые 20 мин')
      await fits(d, 'Быстрая комната: свой набор')
      await d.eval(`(document.querySelector('.program-fields').closest('form').scrollIntoView({ block: 'start' }), true)`)
      await d.shot('05ze-bystraya-programma')
      await d.goto('#/poker')
      await d.waitText('Свой набор: 3 игры, каждые 20 мин')
      await noSideScroll(d, 'main')
      await d.shot('02h-igrat-programma', false)
      // Своих игр на телефоне больше нет — в наборе остался холдем
      await d.eval(`(localStorage.removeItem('fishki.poker.ownGames'), true)`)
      await d.reload()
      await d.waitText('Программы вечера не будет: игр в наборе осталось 1, а нужно хотя бы две')
      await noSideScroll(d, 'main')
      await d.shot('02h-igrat-bez-programmy', false)
      await openSettings(d, 'Покер онлайн и стол')
      await d.click('Настроить быструю комнату')
      await d.waitText('Из набора выпали 2 игры — их больше нет в «Своих играх» этого телефона')
    })
    await screen('Справка: программа вечера', size, async () => {
      await d.goto('#/help/program')
      await d.waitText('Почему игра пропущена')
      await noSideScroll(d, 'main')
      await d.shot('14zp-spravka-programma', false)
    })
  }
}

// Строки программы (#422): надписи внутри и в окне, прокрутки вбок нет, строка — не выше двух (с 360 px), стол под ней не
// закрыт, места не под панелью и не друг на друге. На телефоне — ещё на соседних ширинах. Отдаёт список сбоев
async function programFit(d: Device): Promise<string[]> {
  const widths = d.size.width === 390 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const box = (el) => el.getBoundingClientRect()
      const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const line = document.querySelector('.program-line')
      const parts = [...document.querySelectorAll('.program p')]
      for (const x of parts) {
        if (x.scrollWidth > x.clientWidth) bad.push('«' + x.innerText + '» вылезает')
        if (box(x).left < 0 || box(x).right > innerWidth + 0.5) bad.push('«' + x.innerText + '» за краем окна')
      }
      const text = document.createRange()
      text.selectNodeContents(line)
      const rows = new Set([...text.getClientRects()].map((r) => Math.round(r.top))).size
      // Обе игры с названием в 24 знака — до трёх строк
      if (rows > (line.innerText.length > 80 ? 3 : 2) && innerWidth >= 360) bad.push('строка программы в ' + rows + ' строки')
      // Замер — с начала стола; потом — как было: в мой ход экран сам докручивает до моего места
      const scroller = document.querySelector('.table-scroll')
      const top = scroller.scrollTop
      scroller.scrollTop = 0
      const program = box(document.querySelector('.program'))
      if (program.bottom > box(document.querySelector('.felt-box')).top + 0.5) bad.push('строка программы на столе')
      const dock = document.querySelector('.table-dock')
      const seatsNow = () => [...document.querySelectorAll('.seat')].map((el) => ({ box: box(el), name: el.querySelector('.seat-name').innerText.trim() }))
      const area = innerWidth < 1024 ? box(document.querySelector('.table-scroll')) : null
      if (area && box(dock).height > 0 && area.bottom > box(dock).top + 0.5) bad.push('панель закрыла стол')
      for (const s of seatsNow()) if (hit(program, s.box)) bad.push('место ' + s.name + ' на строке программы')
      // Насколько места друг на друге; на низком окне они налезают и без программы — строка не должна делать хуже
      const over = () => {
        const seats = seatsNow()
        let most = 0
        seats.forEach((s, i) => seats.slice(i + 1).forEach((x) => {
          if (hit(s.box, x.box)) most = Math.max(most, Math.min(s.box.bottom, x.box.bottom) - Math.max(s.box.top, x.box.top))
        }))
        return Math.round(most)
      }
      const withLine = over()
      const el = document.querySelector('.program')
      const next = el.nextSibling
      const parent = el.parentElement
      const tall = Math.round(box(document.querySelector('.felt-box')).height)
      el.remove()
      const without = over()
      const was = Math.round(box(document.querySelector('.felt-box')).height)
      parent.insertBefore(el, next)
      scroller.scrollTop = top
      // Докрутили до моего места — строка программы всё равно на виду и чужие места не закрыла
      // (на самом низком окне, до 700 px, она уходит с прокруткой)
      const now = box(el)
      const sticks = area && innerHeight > 700
      if (sticks && now.top < area.top - 0.5) bad.push('строка программы ушла за край')
      for (const s of seatsNow()) if (sticks && Math.min(now.bottom, s.box.bottom) - Math.max(now.top, s.box.top) > 12 && hit(now, s.box)) bad.push('строка программы закрыла место ' + s.name)
      if (withLine > without) bad.push('места друг на друге на ' + withLine + ' px, без программы — ' + without + ' (стол ' + tall + ' и ' + was + ' px)')
      return bad
    })()`)
    bad.push(...r.map((line) => `окно ${width}: ${line}`))
  }
  return bad
}

// Комната с программой вечера, вид моего телефона; я — ведущий. tables — столы по порядку: первый — при входе, следующие
// присылает window.__push; marked — тот же стол с отметкой «Пропустить игру»; before (between) — стол перед последним ходом
// раздачи: с ним вход, а конец раздачи — на глазах (#451)
async function programTables(phase: ProgramPhase): Promise<{ tables: unknown[]; marked?: unknown; before?: unknown }> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { DEFAULT_TOURNAMENT } = await load('tournament.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const razz = { ...BRING_IN_GAME, id: 'own-razz', name: 'Razz', lowball: 'A-5' }
  const long = LONG_NAMES.map((name, i) => ({ id: `own-long${i}`, name, hole: 4, fromHand: 2, deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit' }))
  const stud = { game: BRING_IN_GAME.id }
  const lines = {
    hand: [stud, { game: razz.id }, { game: 'holdem' }],
    between: [stud, { game: razz.id }, { game: 'holdem' }],
    studHoldem: [stud, { game: 'holdem', limit: 'fixed' }, { game: 'holdem' }],
    holdemStud: [{ game: 'holdem' }, stud, { game: razz.id }],
    skipped: [{ game: 'holdem' }, { game: razz.id }, stud, { game: 'omaha' }],
    long: long.map((g) => ({ game: g.id })),
    tournament: [{ game: 'holdem' }, { game: 'omaha' }],
  }[phase]
  const change = { hand: { change: 'hands', every: 5 }, between: { change: 'hands', every: 5 }, holdemStud: { change: 'orbit' }, tournament: { change: 'minutes', every: 20 } }[phase as string] ?? { change: 'hands', every: 1 }
  const people = [['vera', 'Вера'], ['kostya', 'Константин'], ['sasha', 'Александра'], ['gosha', 'Гоша'], ['vlad', 'Владислав'], ['lena', 'Лена'], ['zoya', 'Зоя']]
  const count = phase === 'skipped' ? 7 : 6
  const settings = {
    sb: 5, bb: 10, startingStack: 1000, maxSeats: count + 1, cards: 'phones', autoStart: 'off', publicHud: true,
    games: phase === 'long' ? long : [BRING_IN_GAME, razz],
    program: { games: lines, order: 'list', ...change },
    ...(phase === 'tournament' ? { format: 'tournament', tournament: DEFAULT_TOURNAMENT } : {}),
  }
  const created = table.createTable('me', 'Борис', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  for (const [id, name] of people.slice(0, count)) send(id, { type: 'sit', name })
  let seed = 422
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  const deal = () => send('me', { type: 'start' }, rules.shuffle(rules.deckFor(table.gameFor(state.settings)), bytes))
  // Ход без повышений: стад начинает bring-in
  const act = () => {
    const { log, seats, toAct, currentBet, cards } = state.hand
    const seat = seats[toAct]
    const opens = cards.game.bringIn === true && log.every((e: { type: string }) => e.type === 'ante')
    send(seat.id, { type: 'act', action: { type: opens ? 'bringin' : currentBet > seat.bet ? 'call' : 'check' } })
  }
  const view = () => table.viewFor(state, 'me')
  // Доиграть; отдаёт стол перед последним ходом
  const finish = () => {
    let last = view()
    while (state.hand) {
      last = view()
      act()
    }
    return last
  }
  const myTurn = () => {
    for (let i = 0; i < 20 && state.hand.seats[state.hand.toAct].id !== 'me'; i++) act()
    if (state.hand.seats[state.hand.toAct].id !== 'me') throw new Error('мой ход не настал')
  }
  deal()
  if (phase === 'tournament') {
    myTurn()
    return { tables: [view()] }
  }
  const before = finish()
  if (phase === 'between') return { tables: [view()], before }
  if (phase === 'studHoldem') return { tables: [view()] }
  if (phase === 'holdemStud') send('me', { type: 'programSkip', step: state.program.step, on: true })
  const between = view()
  deal()
  myTurn()
  if (phase === 'hand') {
    const tables = [view()]
    send('me', { type: 'programSkip', step: state.program.step, on: true })
    return { tables, marked: view() }
  }
  return { tables: phase === 'long' ? [view()] : [between, view()] }
}

// npm run shots -- otkryt (#340): шаг выбора карт — своя игра «Холдем с открытием», торги префлопа закрыты, флоп не
// сдан. Комната (соединение подменено, как у «Показать»): я выбираю — свои карты кнопками, одна отмечена, «Готово»
// (09q); я ответил — строка «Выбор отправлен» с отсчётом (09r). Замер полосы (pickFit) на 320, 360 и 390 px
async function pickOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Выбор карт, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    for (const phase of ['mine', 'sent'] as const) {
      await screen(phase === 'mine' ? 'Комната: откройте карту' : 'Комната: выбор отправлен', size, async () => {
        const table = (await pickTable(phase)) as { cardPick: Record<string, unknown> }
        const pick = JSON.stringify(table.cardPick)
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})({ ...${JSON.stringify(table)}, cardPick: { ...${pick}, deadline: Date.now() + 9000 } }), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        if (phase === 'mine') {
          await d.waitText('Откройте 1 карту — коснитесь своей')
          await sleep(1500) // раздача долетела
          await d.eval(`(document.querySelector('.pick-card:not([disabled])').click(), true)`)
          await d.waitFor('.pick-card.on')
          await pickFit(d, '.pick-dock')
          await d.tableShot('09q-vybor-kart')
        } else {
          await d.waitText('Выбор отправлен ·')
          await sleep(1500)
          await pickFit(d, '.table-dock .wait-strip')
          await d.tableShot('09r-vybor-otpravlen')
        }
      })
    }
    // #341: редактор — «Открыть свои карты»: обязательно после круга 1 и по желанию (09s)
    await screen('Свои игры: открыть свои карты', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await d.click('Добавить игру')
      await d.waitFor('.own-editor input')
      await d.type('.own-editor input', 'Холдем с открытием')
      const picked = await d.eval<boolean>(`(() => {
        const field = [...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === 'Открыть свои карты')
        const button = field && [...field.querySelectorAll('button')].find((b) => b.innerText.trim().startsWith('1'))
        if (!button) return false
        button.click()
        return true
      })()`)
      if (!picked) throw new Error('нет кнопки «1» в «Открыть свои карты»')
      await d.waitText('После префлопа каждый открывает 1 карту')
      await d.click('По желанию — в свой ход')
      await sleep(200)
      const checked = await d.eval<boolean>(`[...document.querySelectorAll('.own-editor input[type="checkbox"]')].some((x) => x.checked && x.parentElement.innerText.includes('По желанию'))`)
      if (!checked) throw new Error('галочка «По желанию — в свой ход» не отмечена')
      await choicesFit(d, 'Свои игры: открыть свои карты')
      await d.eval(`([...document.querySelectorAll('.own-editor legend')].find((l) => l.innerText.trim() === 'Открыть свои карты').scrollIntoView({ block: 'center' }), true)`)
      await sleep(300)
      await d.shot('09s-svoya-igra-otkryt')
      await ownEditorClick(d, 'Отмена')
    })
    // #341: стол своей игры с «открыть по желанию» — мой ход, одна карта уже открыта (рамка «видна всем»), над панелью
    // хода «Открыть карту» (09t); касание — мои карты кнопками, открытая неактивна (09u). Замер полосы (pickFit)
    await screen('Комната: открыть карту в свой ход', size, async () => {
      const table = await flipTable()
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`)
      await d.waitText('Открыть карту')
      await sleep(1500) // раздача долетела
      const seen = await d.eval<number>(`document.querySelectorAll('.seat.big .playing-card.seen, .seat.me .playing-card.seen').length`)
      if (seen < 1) throw new Error('открытая карта у меня не помечена')
      await pickFit(d, '.flip-dock')
      await d.tableShot('09t-otkryt-v-svoy-hod')
      await d.eval(`([...document.querySelectorAll('.flip-dock button')].find((b) => b.innerText.trim() === 'Открыть карту').click(), true)`)
      await d.waitText('Какую карту открыть всем?')
      await sleep(300)
      await pickFit(d, '.flip-dock')
      await d.tableShot('09u-kakuyu-otkryt')
    })
  }
}

// npm run shots -- sbros (#388): сброс своей игры — Crazy Pineapple, пауза после флопа. Полоса «Сбросьте 1 карту», одна
// отмечена, «Сбросить» (09z-sbros); то же при ва-банке — в центре стола «Сброс» (09z-sbros-va-bank); я ответил
// (09z-sbros-otpravlen); ответили все — у мест по две карты, идёт тёрн (09z-sbros-posle), правила и «Ход раздачи» со
// сбросом; редактор — «Сбросить карты» и готовые игры (#389, discardEditor). Замер полосы — pickFit
async function discardOnly(cdp: Cdp): Promise<void> {
  const game = { name: 'Crazy Pineapple', discard: { after: 2, count: 1 } }
  const phases = [
    { file: '09z-sbros', allIn: false, answered: [] },
    { file: '09z-sbros-va-bank', allIn: true, answered: [] },
    { file: '09z-sbros-otpravlen', allIn: false, answered: ['me'] },
    { file: '09z-sbros-posle', allIn: false, answered: ['host', 'me', 'gosha'] },
  ]
  for (const size of SIZES) {
    console.log(`Сброс карт, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    for (const p of phases) {
      await screen(`Комната: ${p.file}`, size, async () => {
        const table = (await pausedTable(game, 388, p.allIn, p.answered)) as { cardPick: Record<string, unknown> | null }
        const pick = JSON.stringify(table.cardPick)
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        const live = table.cardPick ? `{ ...${pick}, deadline: Date.now() + 9000 }` : 'null'
        await d.eval(`(${fakeRoomSocket.toString()})({ ...${JSON.stringify(table)}, cardPick: ${live} }), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        if (!table.cardPick) {
          await d.waitText('Тёрн')
          await sleep(1500)
          const counts = await d.eval<number[]>(`[...document.querySelectorAll('.seat')].map((s) => s.querySelectorAll('.playing-card').length)`)
          if (counts.some((n) => n !== 2)) throw new Error(`после сброса у мест карт: ${counts.join(', ')}, а должно быть по 2`)
        } else if (p.answered.length > 0) {
          await d.waitText('Выбор отправлен ·')
          await sleep(1500)
          await pickFit(d, '.table-dock .wait-strip')
        } else {
          await d.waitText('Сбросьте 1 карту — коснитесь лишней')
          await sleep(1500) // раздача долетела
          if (p.allIn) {
            await d.waitText('Сброс ·')
            if (await d.eval<boolean>(`document.body.innerText.includes('Торги закрыты')`)) throw new Error('при сбросе — «Торги закрыты»')
          }
          await d.eval(`(document.querySelector('.pick-card:not([disabled])').click(), true)`)
          await d.waitFor('.pick-card.on')
          await pickFit(d, '.pick-dock')
        }
        await d.tableShot(p.file)
        if (table.cardPick) return
        // #389: правила игры — той же строкой, что в редакторе (09z-sbros-pravila); «Ход раздачи» — свой сброс без карты
        // («всегда открыты» выключено, #427), чужие числом (09z-sbros-hod)
        await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
        await d.waitText('После торгов на флопе каждый сбрасывает 1 карту закрытой')
        await noSideScroll(d, '.rules-pop')
        await d.shot('09z-sbros-pravila', false)
        await d.click('Закрыть')
        await d.eval(`(document.querySelector('button.pot-total').click(), true)`)
        await d.waitText('После флопа сбросили: ')
        const line = await d.eval<string>(`document.querySelector('.log-pop').innerText.split('\\n').find((x) => x.startsWith('После флопа сбросили')) ?? ''`)
        if (!line.includes('вы 1 карту') || !line.includes('Аня 1 карту') || !line.includes('Гоша 1 карту')) throw new Error(`строка сброса — «${line}»`)
        await noSideScroll(d, '.log-pop')
        await d.shot('09z-sbros-hod', false)
      })
    }
    await screen('Свои игры: сбросить карты', size, () => discardEditor(d))
  }
}

// npm run shots -- dro (#400): обмен своей игры — шесть мест, меняют по очереди. Мой черёд: «Не менять», две отмечены —
// «Сменить 2 карты» (09x-obmen-moy), второе касание ничего не шлёт; чужой черёд — «Александра меняет карты», у ответивших
// «сменил 2» и «не менял» (09x-obmen-chuzhoy); ва-банк — «Обмен 2 из 3» (09x-obmen-va-bank); торги после обмена
// (09x-obmen-posle) и «Ход раздачи» (09x-obmen-hod), он же без «Мои карты всегда открыты» — свой обмен без карт
// (09x-obmen-hod-zakryt, #427); раздача из истории (09x-obmen-istoriya). Банк круга до первого хода (09x-obmen-novyy-krug),
// слова кругов в «Отборе» — одна игра (09x-obmen-otbor) и вместе с холдемом (09x-otbor-raznye-igry), #441. Знак «стол ждёт
// вас» (#442) — в мой черёд один, и после выхода и перезагрузки не повторяется (#460), в чужой — ни одного. Замер — pickFit, noBoardFit, места (drawSeatsFit) и кнопки «Отбора» (choicesFit)
async function drawOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Обмен карт, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    const open = async (phase: DrawPhase, faceUp = true) => {
      const { table, hands } = await drawTable(phase)
      const live = table.cardPick ? `{ ...${JSON.stringify(table.cardPick)}, deadline: Date.now() + 25000 }` : 'null'
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), localStorage.setItem('fishki.poker.open', '${faceUp ? 'on' : ''}'), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})({ ...${JSON.stringify(table)}, cardPick: ${live} }, ${JSON.stringify(hands)}), true`)
      await d.eval(`(window.__buzz = 0, navigator.vibrate = () => { window.__buzz++; return true }, true)`)
      await d.goto(`#/poker/${SHOW_CODE}`)
    }
    // Знак «стол ждёт вас» (#442) — по вибрации: сколько раз за это время, пока отсчёт идёт и экран перерисовывается
    const signaled = async (want: number) => {
      const got = await d.eval<number>('window.__buzz')
      if (got !== want) throw new Error(`знаков «стол ждёт вас» — ${got}, а не ${want}`)
    }
    const fits = async (dock: string) => {
      await pickFit(d, dock)
      await noBoardFit(d, 0)
      await drawSeatsFit(d)
    }
    await screen('Комната: ваш обмен', size, async () => {
      await open('mine')
      await d.waitText('Ваш обмен · ')
      await sleep(1500) // раздача долетела
      await d.waitText('Не менять')
      await fits('.pick-dock')
      for (const i of [3, 4]) await d.eval(`(document.querySelectorAll('.pick-card')[${i}].click(), true)`)
      await d.waitText('Сменить 2 карты')
      await fits('.pick-dock')
      await d.tableShot('09x-obmen-moy')
      const r = await d.eval<{ sent: { cards: number[]; draw: number }[]; off: boolean }>(`(async () => {
        const button = document.querySelector('.pick-dock .big.primary')
        button.click()
        button.click()
        await new Promise((resolve) => setTimeout(resolve, 300))
        document.querySelector('.pick-dock .big.primary').click()
        return { sent: window.__picks, off: document.querySelector('.pick-dock .big.primary').disabled }
      })()`)
      if (r.sent.length !== 1 || r.sent[0].cards.join() !== '3,4' || r.sent[0].draw !== 1 || !r.off) throw new Error(`ответ обмена ушёл не один раз или не тот: ${JSON.stringify(r)}`)
      await signaled(1)
      // Вышел из комнаты и вернулся, а ждут того же (#460) — знака больше нет
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.goto(`#/poker/${SHOW_CODE}`)
      await d.waitText('Ваш обмен · ')
      await sleep(500)
      await signaled(1)
      // И перезагрузка: соединение и вибрация подменяются заново
      await d.reload()
      await open('mine')
      await d.waitText('Ваш обмен · ')
      await sleep(500)
      await signaled(0)
    })
    await screen('Комната: чужой обмен', size, async () => {
      await open('other')
      await d.waitText('Александра меняет карты · ')
      await sleep(1500)
      const seats = await d.eval<{ turn: string[]; marks: string[] }>(`({
        turn: [...document.querySelectorAll('.seat.to-act .seat-name')].map((x) => x.innerText.trim()),
        marks: [...document.querySelectorAll('.seat-mark.whole')].map((x) => x.innerText.trim()).sort(),
      })`)
      if (seats.turn.join() !== 'Александра' || seats.marks.join() !== 'не менял,сменил 1,сменил 2') throw new Error(`места при обмене: ${JSON.stringify(seats)}`)
      await fits('.table-dock .wait-strip')
      await signaled(0)
      await d.tableShot('09x-obmen-chuzhoy')
    })
    await screen('Комната: обмен при ва-банке', size, async () => {
      await open('allIn')
      await d.waitText('Обмен 2 из 3')
      await d.waitText('Ваш обмен · ')
      await sleep(1500)
      if (await d.eval<boolean>(`document.body.innerText.includes('Торги закрыты')`)) throw new Error('при обмене — «Торги закрыты»')
      await fits('.pick-dock')
      await d.tableShot('09x-obmen-va-bank')
    })
    await screen('Комната: после обмена', size, async () => {
      await open('after')
      await d.waitText('После 1-го обмена')
      await sleep(1500)
      await noBoardFit(d, 0)
      await drawSeatsFit(d)
      await d.tableShot('09x-obmen-posle')
      await d.eval(`(document.querySelector('button.pot-total').click(), true)`)
      await d.waitFor('.log-pop')
      const line = await d.eval<string>(`document.querySelector('.log-pop').innerText.split('\\n').find((x) => x.startsWith('Обмен: ')) ?? ''`)
      if (!line.includes('Вера 2') || !/вы 1 \(.+ → .+\)/.test(line) || !line.includes('Гоша не менял')) throw new Error(`строка обмена — «${line}»`)
      await noSideScroll(d, '.log-pop')
      await d.shot('09x-obmen-hod', false)
    })
    await screen('Комната: ход раздачи с обменом, мои карты закрыты', size, async () => {
      await open('after', false)
      await d.waitText('После 1-го обмена')
      await sleep(1500)
      await d.eval(`(document.querySelector('button.pot-total').click(), true)`)
      await d.waitFor('.log-pop')
      const line = await d.eval<string>(`document.querySelector('.log-pop').innerText.split('\\n').find((x) => x.startsWith('Обмен: ')) ?? ''`)
      if (!/вы 1(,|$)/.test(line) || /[→♠♥♦♣]/.test(line)) throw new Error(`строка обмена при закрытых картах — «${line}»`)
      await noSideScroll(d, '.log-pop')
      await d.shot('09x-obmen-hod-zakryt', false)
    })
    await screen('История: раздача с обменом', size, async () => {
      await open('ended')
      await d.waitText('Прошлая раздача')
      await d.click('История раздач')
      await d.waitFor('.history-hand')
      await d.eval(`(document.querySelector('.history-hand').click(), true)`)
      await d.waitText('После 1-го обмена')
      await d.waitText('Моя рука')
      await noSideScroll(d, '.history-street')
      await d.click('Текстом')
      await d.waitText('*** FIRST DRAW ***')
      await d.eval(`(document.querySelector('.history-hand-head').scrollIntoView({ block: 'start' }), true)`)
      await sleep(300)
      await d.shot('09x-obmen-istoriya', false)
    })
    // #441: банк нового круга до первого хода; прогона над столом нет, хотя у стола он «до двух»; слова кругов в «Отборе»
    await screen('Комната: круг после обмена только открылся', size, async () => {
      await openRoom(d, (await drawTable('fresh')).table)
      await d.waitText('После 1-го обмена')
      await sleep(1500)
      if (await d.eval<boolean>(`document.body.innerText.includes('прогон до')`)) throw new Error('над столом дро — «прогон до …»')
      await freshRoundPot(d, 'После 1-го обмена', '60', '6 ББ', '09x-obmen-novyy-krug')
    })
    const ended = await drawTable('ended')
    await screen('История: «Отбор» в дро', size, async () => {
      await openRoom(d, ended.table, ended.hands)
      await streetWords(d, ['До обмена', 'После 1-го обмена', 'После 2-го обмена', 'После 3-го обмена'], null, '09x-obmen-otbor')
    })
    await screen('История: «Отбор», дро и холдем вместе', size, async () => {
      const holdem = (await handLogTable('end')).hand
      await openRoom(d, ended.table, [...ended.hands, { ...holdem, number: 2 }])
      await streetWords(d, ['Префлоп', 'Флоп', 'Тёрн', 'Ривер'], 'В дро и стаде — круг с тем же номером', '09x-otbor-raznye-igry')
    })
  }
}

type DrawPhase = 'mine' | 'other' | 'allIn' | 'after' | 'ended' | 'fresh'

// Комната своей игры «Тройной обмен» (три обмена), шестеро, вид моего телефона; кнопка — Аня, меняют по кругу с Веры, я —
// второй. mine — мой черёд первого обмена; other — черёд Александры; allIn — все ва-банк, мой черёд второго обмена;
// after — торги после первого обмена, мой ход; fresh (#441) — они же, ходов ещё нет; ended — доиграна до вскрытия (hands —
// история раздач моего телефона). У стола — «прогнать до двух раз»: в дро он не действует
async function drawTable(phase: DrawPhase): Promise<{ table: Record<string, unknown>; hands: unknown[] }> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const history = await load('history.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const game = { id: 'own-draw', name: 'Тройной обмен', hole: 5, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0], limit: 'nolimit', draw: 3 }
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off', maxRuns: 2, games: [game], game: game.id }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  let hand: unknown = null
  let seed = 400
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  const deck = () => rules.shuffle(rules.deckFor(own.ownGameDef(game)), bytes)
  const send = (from: string, body: Record<string, unknown>) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck())
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    hand = history.finishedHand(state, r.state) ?? hand
    state = r.state
  }
  const people = [['vera', 'Вера'], ['me', 'Борис'], ['gosha', 'Гоша'], ['sasha', 'Александра'], ['egor', 'Егор']]
  for (const [id, name] of people) send(id, { type: 'sit', name })
  send('host', { type: 'start' })
  const swaps: Record<string, number[]> = { vera: [3, 4], me: [4], gosha: [], sasha: [0, 1, 2], egor: [2], host: [] }
  const done = (): boolean => {
    const turn = state.cardPick?.turn
    if (phase === 'mine') return turn === 'me'
    if (phase === 'other') return turn === 'sasha'
    if (phase === 'allIn') return turn === 'me' && state.cardPick.draw === 2
    if (phase === 'fresh') return state.hand?.stage === 'flop'
    if (phase === 'after') return state.hand?.stage === 'flop' && state.hand.seats[state.hand.toAct]?.id === 'me'
    return state.hand === null
  }
  for (let i = 0; i < 80 && !done(); i++) {
    const pick = state.cardPick
    if (pick) {
      send(pick.turn, { type: 'pickCards', cards: swaps[pick.turn], draw: pick.draw })
      continue
    }
    const seat = state.hand.seats[state.hand.toAct]
    const first = phase === 'allIn' && state.hand.log.length === 0
    send(seat.id, { type: 'act', action: { type: first ? 'allin' : state.hand.currentBet > seat.bet ? 'call' : 'check' } })
  }
  if (!done()) throw new Error(`раздача с обменом не дошла до «${phase}»`)
  return { table: table.viewFor(state, 'me'), hands: hand ? [history.handFor(hand, 'me')] : [] }
}

// npm run shots -- badugi (#394): бадуги на восемь мест в комнате — сразу после раздачи, у моих карт подпись руки
// (09y-badugi-stol); вскрытие, банк — у трёх карт (09y-badugi-vskrytie): в ряду взявшего ровно три карты; «Прошлая
// раздача» (09y-badugi-itog). Замер — drawSeatsFit, noBoardFit и badugiRowFit
async function badugiOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Бадуги, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    const open = async (ended: boolean) => {
      const table = await badugiTable(ended)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), localStorage.setItem('fishki.poker.open', 'on'), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`)
    }
    await screen('Комната: бадуги, восемь мест', size, async () => {
      await open(false)
      await d.waitFor('.dock.actions')
      await d.waitText('До обмена')
      await d.waitText('Две карты 5-A')
      await sleep(1500) // раздача долетела
      await noBoardFit(d, 0)
      await drawSeatsFit(d)
      await d.tableShot('09y-badugi-stol')
    })
    await screen('Комната: бадуги, вскрытие', size, async () => {
      await open(true)
      await d.waitText('Прошлая раздача')
      await sleep(1500)
      await noBoardFit(d, 0)
      await drawSeatsFit(d)
      await badugiRowFit(d)
      await d.tableShot('09y-badugi-vskrytie')
      await d.eval(`(document.querySelector('.last-hand')?.scrollIntoView({ block: 'start' }), true)`)
      await sleep(300)
      await noSideScroll(d, '.last-hand')
      await d.shot('09y-badugi-itog', false)
    })
  }
}

// Ряд карт взявшего у места (#394): ровно три карты набора, обычной ширины, вплотную и по центру места. На телефоне — ещё
// на 320 и 360 px. Иначе сбой
async function badugiRowFit(d: Device): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const rows = [...document.querySelectorAll('.seat .best-row')]
      if (rows.length !== 1) return ['рядов победителя ' + rows.length + ', а не 1']
      const cards = [...rows[0].querySelectorAll('.playing-card')].map((x) => x.getBoundingClientRect())
      if (cards.length !== 3) bad.push('карт в ряду ' + cards.length + ', а не 3')
      if (cards.some((c) => c.width > c.height)) bad.push('карты растянуты')
      if (cards.slice(1).some((c, i) => c.left - cards[i].right > 3)) bad.push('между картами пустые места')
      const seat = rows[0].closest('.seat').getBoundingClientRect()
      const off = (cards[0].left + cards[cards.length - 1].right - seat.left - seat.right) / 2
      if (Math.abs(off) > 2) bad.push('ряд не по центру места: ' + off + ' px')
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  ряд карт набора: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`ряд карт набора:\n${bad.join('\n')}`)
}

// Комната бадуги (три обмена) на восьмерых, вид моего телефона, карты разложены заранее: до первого обмена, мой ход;
// ended — доиграна без обменов: банк у Александры с тремя картами 7-4-2, у остальных наборы слабее
async function badugiTable(ended: boolean): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const game = { id: 'own-badugi', name: 'Badugi', hole: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0], limit: 'nolimit', lowball: 'badugi', draw: 3 }
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 8, cards: 'phones', autoStart: 'off', games: [game], game: game.id }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  const people = [['vera', 'Вера'], ['me', 'Борис'], ['gosha', 'Гоша'], ['sasha', 'Александра'], ['egor', 'Егор'], ['lena', 'Лена'], ['misha', 'Миша']]
  for (const [id, name] of people) send(id, { type: 'sit', name })
  // Сдают по кругу с Веры: кнопка — Аня
  const hands = ['Ks Js 9s 6s', '5h 9h Kh Ac', 'Qd Qc Jd Td', '2s 4h 7d 7h', '8c 8d 9c 9d', 'Kc Kd Qh Th', '3s 4s 5s Jc', 'As Ts 8s Qs'].map((x) => x.split(' '))
  const top = [0, 1, 2, 3].flatMap((k) => hands.map((h) => h[k]))
  const deck = rules.deckFor(own.ownGameDef(game))
  send('host', { type: 'start' }, [...top, ...deck.filter((c: string) => !top.includes(c))])
  const done = () => (ended ? state.hand === null : state.hand.seats[state.hand.toAct]?.id === 'me')
  for (let i = 0; i < 120 && !done(); i++) {
    const pick = state.cardPick
    if (pick) {
      send(pick.turn, { type: 'pickCards', cards: [], draw: pick.draw })
      continue
    }
    const seat = state.hand.seats[state.hand.toAct]
    send(seat.id, { type: 'act', action: { type: state.hand.currentBet > seat.bet ? 'call' : 'check' } })
  }
  if (!done()) throw new Error('раздача бадуги не дошла до нужного места')
  if (ended && (state.lastHand.payouts.sasha !== 80 || state.lastHand.record.hands.sasha !== 'Три карты 7-4-2')) {
    throw new Error(`банк бадуги не у Александры: ${JSON.stringify([state.lastHand.payouts, state.lastHand.record.hands])}`)
  }
  return table.viewFor(state, 'me')
}

// Места за столом при обмене (#400): каждое целиком в окне, не наезжает на соседа и строку над столом, «сменил 2» —
// целиком внутри своего места и не под ставкой, прокрутки вбок нет. На телефоне — ещё на 320 и 360 px. Иначе сбой
async function drawSeatsFit(d: Device): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const seats = [...document.querySelectorAll('.seat')].map((el) => ({ el, box: el.getBoundingClientRect(), name: el.querySelector('.seat-name').innerText.trim() }))
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      seats.forEach((s, i) => {
        if (s.box.left < -0.5 || s.box.right > innerWidth + 0.5 || s.box.top < 0) bad.push('место ' + s.name + ' за краем окна')
        for (const x of seats.slice(i + 1)) if (hit(s.box, x.box)) bad.push('место ' + s.name + ' наезжает на ' + x.name)
        for (const m of s.el.querySelectorAll('.seat-mark')) {
          const b = m.getBoundingClientRect()
          if (m.scrollWidth > m.clientWidth + 0.5 || b.bottom > s.box.bottom + 0.5) bad.push('«' + m.innerText.trim() + '» у места ' + s.name + ' не помещается')
        }
        const mark = s.el.querySelector('.seat-mark.whole')
        const chip = s.el.querySelector('.bet-chip')
        if (mark && chip) {
          const range = document.createRange()
          range.selectNodeContents(mark)
          if (hit(range.getBoundingClientRect(), chip.getBoundingClientRect())) bad.push('ставка закрыла «' + mark.innerText.trim() + '» у места ' + s.name)
        }
        const info = document.createRange()
        info.selectNodeContents(document.querySelector('.table-info'))
        for (const el of [s.el, s.el.querySelector('.seat-pos')]) {
          if (el && [...info.getClientRects()].some((line) => hit(line, el.getBoundingClientRect()))) bad.push('место ' + s.name + ' закрыло строку над столом')
        }
      })
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  места при обмене: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`места при обмене не помещаются:\n${bad.join('\n')}`)
}

// «Сбросить карты» в редакторе (#389): ряд готовых игр с Crazy Pineapple (05p), группа со сбросом (05q), он же не
// помещается — строка ошибки, «Сохранить» неактивна (05r), «Открыть свои карты» при сбросе недоступно (05s)
async function discardEditor(d: Device): Promise<void> {
  const show = (legend: string, file: string) => ownFieldShot(d, legend, file)
  const disabled = (legend: string) =>
    d.eval<string>(`[...[...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)}).querySelectorAll('button, input')].filter((b) => b.disabled).length + ''`)
  await openSettings(d, 'Покер онлайн и стол')
  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await ownFieldClick(d, 'Готовые игры', 'Crazy Pineapple')
  await d.waitText('лишнюю сбрасывают, когда уже видели флоп')
  await d.waitText('После торгов на флопе каждый сбрасывает 1 карту закрытой — у каждого 10 секунд.')
  await choicesFit(d, 'Свои игры: сбросить карты')
  await show('Готовые игры', '05p-gotovye-igry')
  await show('Сбросить карты', '05q-sbrosit-karty')
  if ((await disabled('Открыть свои карты')) !== '4') throw new Error('при сбросе «Открыть свои карты» доступно')
  await show('Открыть свои карты', '05s-otkryt-nelzya')
  await ownFieldClick(d, 'Карт на руках', '2')
  await d.waitText('после сброса на руках — не меньше 2 карт, а останется 1')
  const saving = await d.eval<boolean>(`[...document.querySelectorAll('.own-editor button')].find((b) => b.innerText.trim() === 'Сохранить').disabled`)
  if (!saving) throw new Error('сброс не помещается, а «Сохранить» активна')
  await choicesFit(d, 'Свои игры: сброс не помещается')
  await show('Сбросить карты', '05r-sbros-ne-pomeshchaetsya')
  await ownFieldClick(d, 'Сбросить карты', 'Нет')
  if ((await disabled('Сбросить карты')) !== '3') throw new Error('на двух картах сброс можно включить')
  await ownEditorClick(d, 'Отмена')
}

// Блок what (карточка поверх стола) целиком в окне, текст не вылезает, прокрутки вбок нет; на телефоне — ещё на 320
// и 360 px. Иначе сбой
async function noSideScroll(d: Device, what: string): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width) // и 390 после 360: само окно не вернётся
    const r = await d.eval<string[]>(`(() => {
      const el = document.querySelector(${JSON.stringify(what)})
      if (!el) return ['нет на экране']
      const bad = []
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const box = el.getBoundingClientRect()
      if (box.left < -0.5 || box.right > innerWidth + 0.5) bad.push('за краем окна')
      for (const x of [el, ...el.querySelectorAll('li, p, button')]) if (x.scrollWidth > x.clientWidth + 0.5) bad.push('«' + x.innerText.trim() + '» вылезает')
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  if (bad.length > 0) throw new Error(`${what} не помещается:\n${bad.join('\n')}`)
}

// Комната своей игры с «открыть по желанию» (#341), вид моего телефона: префлоп, мой ход, первую карту я уже открыл
async function flipTable(): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const game = { id: 'own-flip', name: 'Холдем с открытием', hole: 3, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'pot', flipAny: true }
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off', games: [game], game: game.id }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('me', { type: 'sit', name: 'Борис' })
  send('gosha', { type: 'sit', name: 'Гоша' })
  let seed = 341
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('host', { type: 'start' }, rules.shuffle(rules.deckFor(own.ownGameDef(game)), bytes))
  for (let i = 0; i < 6 && state.hand && state.hand.seats[state.hand.toAct]?.id !== 'me'; i++) {
    const seat = state.hand.seats[state.hand.toAct]
    send(seat.id, { type: 'act', action: { type: state.hand.currentBet > seat.bet ? 'call' : 'check' } })
  }
  if (state.hand?.seats[state.hand.toAct]?.id !== 'me') throw new Error('мой ход не настал')
  send('me', { type: 'show', cards: [0] })
  return table.viewFor(state, 'me')
}

// Полоса выбора карт (#340) на экране: видна, целиком в окне, надписи не вылезают, кнопки — от 44 px и карты одного
// ряда — одной высоты, прокрутки вбок нет, на места не наезжает. На телефоне — ещё на 320 и 360 px. Иначе сбой
async function pickFit(d: Device, what: string): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const el = document.querySelector(${JSON.stringify(what)})
      if (!el || el.offsetParent === null) return ['нет на экране ${what}']
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const box = el.getBoundingClientRect()
      if (box.left < 0 || box.right > innerWidth + 0.5 || box.bottom > innerHeight + 0.5) bad.push('${what} за краем окна')
      const parts = [el, ...el.querySelectorAll('p, button')].filter((x) => x.offsetParent !== null)
      for (const x of parts) {
        const text = (x.innerText || '').trim().replace(/\\s+/g, ' ')
        if (x.scrollWidth > x.clientWidth + 0.5) bad.push('«' + text + '» вылезает: ' + x.scrollWidth + ' из ' + x.clientWidth + ' px')
        const b = x.getBoundingClientRect()
        if (x.tagName === 'BUTTON' && b.height < 44) bad.push('«' + text + '» ниже 44 px: ' + Math.round(b.height))
        if (b.left < box.left - 0.5 || b.right > box.right + 0.5) bad.push('«' + text + '» вышла из полосы')
      }
      const heights = [...el.querySelectorAll('.pick-card')].map((x) => Math.round(x.getBoundingClientRect().height))
      if (heights.length > 1 && Math.max(...heights) !== Math.min(...heights)) bad.push('карты разной высоты: ' + heights.join(', '))
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      for (const seat of document.querySelectorAll('.seat')) {
        if (seat.offsetParent !== null && hit(box, seat.getBoundingClientRect())) bad.push('${what} наезжает на место ' + seat.innerText.split('\\n')[0])
      }
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  выбор карт (${what}): замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`полоса выбора карт не помещается:\n${bad.join('\n')}`)
}

// Комната своей игры «Холдем с открытием» (открыть 1 после префлопа), карты на телефонах, вид моего телефона: префлоп
// уравняли все — идёт пауза выбора. mine — я ещё выбираю; sent — я ответил (вторую карту), ждём остальных
async function pickTable(phase: 'mine' | 'sent'): Promise<unknown> {
  const game = { name: 'Холдем с открытием', limit: 'pot', reveal: { after: 1, count: 1 } }
  return pausedTable(game, 340, false, phase === 'sent' ? ['me'] : [])
}

// Комната своей игры на три карты в паузе выбора, вид моего телефона: до паузы все уравнивают (allIn — все ва-банк на
// префлопе); answered — кто уже ответил, второй картой: ответили все — раздача пошла дальше
async function pausedTable(rules3: Record<string, unknown>, from: number, allIn: boolean, answered: string[]): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const game = { id: 'own-pick', hole: 3, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'nolimit', ...rules3 }
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off', games: [game], game: game.id }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('me', { type: 'sit', name: 'Борис' })
  send('gosha', { type: 'sit', name: 'Гоша' })
  let seed = from
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('host', { type: 'start' }, rules.shuffle(rules.deckFor(own.ownGameDef(game)), bytes))
  for (let i = 0; i < 9 && state.hand && state.hand.toAct !== -1; i++) {
    const seat = state.hand.seats[state.hand.toAct]
    const call = state.hand.currentBet > seat.bet ? 'call' : 'check'
    send(seat.id, { type: 'act', action: { type: allIn && i === 0 ? 'allin' : call } })
  }
  if (!state.cardPick?.players.includes('me')) throw new Error('паузы выбора карт нет')
  for (const id of answered) send(id, { type: 'pickCards', cards: [1] })
  return table.viewFor(state, 'me')
}

// Бомб-пот (#339) на экране: блок what виден, целиком в окне, надписи и поля не вылезают, поля и кнопки — от 44 px,
// прокрутки вбок нет; за столом блок не наезжает на места и борды. На телефоне — ещё на 320 и 360 px. Иначе сбой
async function bombFit(d: Device, what: string): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const el = document.querySelector(${JSON.stringify(what)})
      if (!el || el.offsetParent === null) return ['нет на экране ${what}']
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const box = el.getBoundingClientRect()
      if (box.left < 0 || box.right > innerWidth + 0.5) bad.push('${what} за краем окна')
      const parts = [el, ...el.querySelectorAll('label, p, button, input, legend')].filter((x) => x.offsetParent !== null)
      for (const x of parts) {
        const text = (x.innerText || x.value || '').trim().replace(/\\s+/g, ' ')
        if (x.scrollWidth > x.clientWidth + 0.5) bad.push('«' + text + '» вылезает: ' + x.scrollWidth + ' из ' + x.clientWidth + ' px')
        const b = x.getBoundingClientRect()
        if ((x.tagName === 'BUTTON' || (x.tagName === 'INPUT' && x.type !== 'checkbox')) && b.height < 44) bad.push('«' + text + '» ниже 44 px: ' + Math.round(b.height))
      }
      // Поля одного ряда — на одной линии, даже когда подпись соседа в две строки
      const tops = [...el.querySelectorAll('.draft-grid input')].map((x) => Math.round(x.getBoundingClientRect().top))
      if (tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 1) bad.push('поля ряда на разной высоте: ' + tops.join(', ') + ' px')
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      for (const other of document.querySelectorAll('.seat, .game-board, .felt-box')) {
        if (other.offsetParent !== null && hit(box, other.getBoundingClientRect())) bad.push('${what} наезжает на ' + other.className.split(' ')[0])
      }
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  бомб-пот (${what}): замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`бомб-пот не помещается:\n${bad.join('\n')}`)
}

// Комната кэша с картами на телефонах и бомб-потом (2 ББ, каждые 3, 2 борда), я — ведущий, вид моего телефона.
// next — между раздачами, до первой: отмечено «в следующей раздаче»; hand — идёт раздача бомб-пота, флоп на двух бордах
async function bombTable(phase: 'next' | 'hand'): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off', bombPot: { bb: 2, every: 3, boards: 2 } }
  const created = table.createTable('me', 'Борис', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('vera', { type: 'sit', name: 'Вера' })
  send('gosha', { type: 'sit', name: 'Гоша' })
  send('anya', { type: 'sit', name: 'Аня' })
  send('me', { type: 'bombNext', on: true })
  if (phase === 'hand') {
    let seed = 339
    const bytes = (b: Uint8Array) => {
      for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
      return b
    }
    send('me', { type: 'start' }, rules.shuffle(rules.deckFor(rules.HOLDEM_GAME), bytes))
    if (state.hand?.bomb !== 20 || state.hand.stage !== 'flop') throw new Error('раздача бомб-пота не началась с флопа')
  }
  return table.viewFor(state, 'me')
}

// Комната с картами на телефонах после вскрытия, в виде моего телефона: кнопка — Аня, Аня спасовала на ривере.
// «Мак сам»: я (Борис) ставлю на ривере и открываю первым — пара тузов; Гоша уравнял с дамами — хуже, сброс без показа.
// «Мак по выбору» (#286): наоборот — ставит и открывает Гоша, я с дамами решаю: показать или сбросить
async function muckTable(mode: 'auto' | 'manual' = 'auto'): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const { stackedDeck } = await load('testing.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off', muck: mode }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('me', { type: 'sit', name: 'Борис' })
  send('gosha', { type: 'sit', name: 'Гоша' })
  const [better, worse] = mode === 'auto' ? ['me', 'gosha'] : ['gosha', 'me']
  const hole: Record<string, string[]> = { [better]: ['Ah', 'Kd'], [worse]: ['Qs', 'Qc'], host: ['7c', '2d'] }
  send('host', { type: 'start' }, stackedDeck([hole.me, hole.gosha, hole.host], ['As', '9h', '5d', '3c', 'Jh']))
  // Карты — по игрокам, кто бы ни был на кнопке: колода с тем же столом, руки — на место
  state.hand.cards.hole = { ...hole }
  // До ривера — колл и чеки; на ривере сильнейший ставит, другой уравнивает, Аня пасует
  for (let i = 0; i < 20 && state.hand; i++) {
    const hand = state.hand
    const seat = hand.seats[hand.toAct]
    const facing = hand.currentBet > seat.bet
    const river = hand.stage === 'river'
    const action =
      river && seat.id === better && !facing
        ? { type: 'raise', to: 40 }
        : river && seat.id === 'host' && facing
          ? { type: 'fold' }
          : { type: facing ? 'call' : 'check' }
    send(seat.id, { type: 'act', action })
  }
  if (state.hand || !state.lastHand?.record?.mucked?.includes(worse)) throw new Error('вскрытие с маком не доиграно')
  if (mode === 'manual' && !state.muckVote?.players.includes('me')) throw new Error('паузы «Мак по выбору» нет')
  return table.viewFor(state, 'me')
}

// Соединение комнаты на странице вместо WebSocket: открывается сразу, на «join» — «welcome» и стол, на «history» —
// hands (по умолчанию пусто). Ответы на паузе выбора карт (pickCards) копятся в window.__picks: на них стол молчит.
// window.__push(стол) — прислать следующий вид стола (#422). Конец комнаты (#465): на «finish» с erase и на
// window.__erase() — ответ истории и сразу «ended» с отметкой, как у сервера; присланные «finish» — в window.__finish.
// window.__silent (#467) — на «finish» молчать; window.__gone() (#474) — комнаты нет, вечер стёрт
function fakeRoomSocket(table: unknown, hands: unknown[] = []): void {
  const w = window as unknown as Record<string, unknown>
  const picks: unknown[] = []
  w.__picks = picks
  let push: ((next: unknown) => void) | null = null
  w.__push = (next: unknown) => push?.(next)
  const finishes: unknown[] = []
  w.__finish = finishes
  const startedAt = (table as { chipLog: { at: number }[] }).chipLog[0].at
  class FakeSocket {
    static CONNECTING = 0
    static OPEN = 1
    static CLOSING = 2
    static CLOSED = 3
    readyState = 0
    onopen: (() => void) | null = null
    onmessage: ((e: { data: string }) => void) | null = null
    onclose: ((e: { code: number }) => void) | null = null
    constructor() {
      setTimeout(() => {
        this.readyState = 1
        this.onopen?.()
        // Комнаты уже нет, осталась отметка «стёрто» (#474) — как у сервера вернувшемуся без места
        w.__gone = () => this.onmessage?.({ data: JSON.stringify({ v: 0, type: 'ended', table: null, reason: 'Ведущий закончил игру без записи', erased: startedAt }) })
      }, 50)
    }
    send(raw: string) {
      if (raw === 'ping') return setTimeout(() => this.onmessage?.({ data: 'pong' }), 10)
      const msg = JSON.parse(raw) as { v: number; type: string }
      const reply = (body: Record<string, unknown>) => setTimeout(() => this.onmessage?.({ data: JSON.stringify({ v: msg.v, ...body }) }), 10)
      if (msg.type === 'join') {
        reply({ type: 'welcome', playerId: 'me', token: 'shots' })
        reply({ type: 'state', table, now: Date.now() })
        push = (next) => reply({ type: 'state', table: next, now: Date.now() })
      }
      const erase = () => {
        reply({ type: 'history', hands })
        reply({ type: 'ended', table, reason: 'Ведущий закончил игру без записи', erased: startedAt })
      }
      if (msg.type === 'join') w.__erase = erase
      if (msg.type === 'join') w.__end = (reason: string) => reply({ type: 'ended', table, reason })
      if (msg.type === 'finish') {
        finishes.push(msg)
        if ((msg as { erase?: boolean }).erase && !w.__silent) erase()
      }
      if (msg.type === 'history') reply({ type: 'history', hands })
      if (msg.type === 'pickCards') picks.push(msg)
    }
    close() {
      this.readyState = 3
    }
  }
  w.WebSocket = FakeSocket
}

// Комната с картами на телефонах после раздачи без вскрытия, в виде моего телефона: я сбросил
async function showTable(): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('me', { type: 'sit', name: 'Борис' })
  send('vera', { type: 'sit', name: 'Вера' })
  send('gosha', { type: 'sit', name: 'Гоша' })
  let seed = 278
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('host', { type: 'start' }, rules.shuffle(rules.deckFor(rules.HOLDEM_GAME), bytes))
  // Кнопка — Аня: ходят Вера (после большого блайнда), Гоша, Аня, Борис — Вера поднимает, остальные сбрасывают
  for (let i = 0; i < 8 && state.hand; i++) {
    const seat = state.hand.seats[state.hand.toAct]
    send(seat.id, { type: 'act', action: seat.id === 'vera' ? { type: 'raise', to: 30 } : { type: 'fold' } })
  }
  if (state.hand || !state.lastHand?.record) throw new Error('раздача без вскрытия не доиграна')
  const winner = state.lastHand.pots[0].winners[0]
  if (winner === 'me') throw new Error('банк взял я — карточки «Вы сбросили» не будет')
  send(winner, { type: 'show', cards: [0] })
  return table.viewFor(state, 'me')
}

// Стол на этом телефоне (LocalTable строкой): своя игра — 4 карты, 1 открытая, ровно 2 из руки, пот-лимит, хай/лоу
// (или game); четверо, раздача началась
const RULES_GAME = { name: 'Омаха с открытой', hole: 4, up: 1, fromHand: 2, limit: 'pot', hiLo: true }

async function rulesTable(game: Record<string, unknown> = RULES_GAME): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const mine = { id: 'own-shots', deck: 52, order: 'standard', board: [3, 1, 1], ...game }
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off', games: [mine], game: mine.id }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  ;['Борис', 'Вера', 'Гоша'].forEach((name, i) => send(`p${i + 1}`, { type: 'sit', name }))
  let seed = 277
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('host', { type: 'start' }, rules.shuffle(rules.deckFor(own.ownGameDef(mine)), bytes))
  return JSON.stringify({ id: 'shots-rules', table: state, gameId: null, history: [] })
}

// npm run shots -- fiks (#333): фикс-лимит своей игры. Редактор — «Лимит» «Фикс-лимит» и пример под рядом (05n);
// стол на этом телефоне (читает любые настройки, как у «Правил») — своя игра «Холдем фикс», ход до флопа: кнопка
// «Рейз до 20» без ползунка и строка «ещё 3 повышения» (09k); тот же стол после 20, 30, 40 — потолок, рейза нет (09l);
// карточка «Правила:» со строкой фикс-лимита (09m). #334 — фикс-лимит встроенного холдема: форма «Новая комната»
// с «Фикс-лимитом» и подписью (03n), стол — строка «Холдем, фикс-лимит» и карточка «Правила: Холдем» (09n).
// Кнопки выбора и панель — с замером (choicesFit, tableShot)
async function fixedOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Фикс-лимит, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Свои игры: фикс-лимит', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await d.click('Добавить игру')
      await d.waitFor('.own-editor input')
      await d.type('.own-editor input', 'Холдем фикс')
      await ownFieldClick(d, 'Лимит', 'Фикс-лимит')
      await d.waitText('Блайнды 5/10: ставки по 10 на первых кругах')
      await choicesFit(d, 'Свои игры: фикс-лимит')
      await d.eval(`([...document.querySelectorAll('.own-editor legend')].find((l) => l.innerText.trim() === 'Лимит').scrollIntoView({ block: 'center' }), true)`)
      await sleep(300)
      await d.shot('05n-svoya-igra-fiks')
      await ownEditorClick(d, 'Отмена')
    })
    for (const capped of [false, true]) {
      await screen(`Стол: фикс-лимит${capped ? ', потолок' : ''}`, size, async () => {
        const text = await fixedTable(capped)
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
        await d.goto('#/poker/local')
        await d.reload()
        await d.waitFor('.dock.actions')
        await d.waitText(capped ? 'Потолок: повышать больше нельзя' : 'Фикс-лимит: ещё 3 повышения')
        if (!capped) await d.waitText('Рейз до 20')
        const slider = await d.eval<boolean>(`!!document.querySelector('.dock.actions input[type="range"], .dock.actions .bet-amount')`)
        if (slider) throw new Error('фикс-лимит: на панели ползунок или поле суммы')
        await sleep(1500) // раздача долетела
        await d.tableShot(capped ? '09l-fiks-potolok' : '09k-fiks-limit')
        if (capped) return
        await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
        await d.waitText('Правила: Холдем фикс')
        await d.waitText('Фикс-лимит: ставка и рейз — ровно 10 на первых кругах и 20 на последних')
        await d.shot('09m-fiks-pravila', false)
      })
    }
    // #334: фикс-лимит у встроенного холдема — форма «Новая комната» (03n) и строка над столом с карточкой правил (09n)
    await screen('Новая комната: холдем фикс-лимит', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.click('Настроить…')
      await d.waitText('Новая комната')
      await d.click('На телефонах')
      await d.click('Фикс-лимит')
      await d.waitText('Две карты на руках, фикс-лимит: ставка — BB на первых кругах, 2 BB на последних.')
      await choicesFit(d, 'Новая комната: холдем фикс-лимит')
      await d.eval(`([...document.querySelectorAll('legend')].find((l) => l.innerText.trim() === 'Покер').scrollIntoView({ block: 'start' }), true)`)
      await sleep(300)
      await d.shot('03n-komnata-holdem-fiks')
      await d.click('Отмена')
      await d.waitText('Сесть за стол')
    })
    await screen('Стол: холдем фикс-лимит', size, async () => {
      const text = await fixedTable(false, true)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitFor('.dock.actions')
      await d.waitText('Холдем, фикс-лимит')
      await d.waitText('Рейз до 20')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
      await d.waitText('Правила: Холдем')
      await d.waitText('Фикс-лимит: ставка и рейз — ровно 10 на первых кругах и 20 на последних')
      await d.shot('09n-holdem-fiks-pravila', false)
    })
  }
}

// Стол на этом телефоне со своей игрой «Холдем фикс» (2 карты, любые, 3-1-1, фикс-лимит), блайнды 5/10, четверо,
// раздача идёт, ход до флопа. capped — трое по очереди подняли до 20, 30 и 40: у четвёртого потолок.
// builtIn (#334) — встроенный холдем с фикс-лимитом стола (limit 'fixed'), без своих игр
async function fixedTable(capped: boolean, builtIn = false): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const mine = { id: 'own-fix', name: 'Холдем фикс', hole: 2, fromHand: 'any', deck: 52, order: 'standard', board: [3, 1, 1], limit: 'fixed' }
  const now = Date.now()
  const base = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off' }
  const settings = builtIn ? { ...base, game: 'holdem', limit: 'fixed' } : { ...base, games: [mine], game: mine.id }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  ;['Борис', 'Вера', 'Гоша'].forEach((name, i) => send(`p${i + 1}`, { type: 'sit', name }))
  let seed = 333
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('host', { type: 'start' }, rules.shuffle(rules.deckFor(builtIn ? rules.HOLDEM_GAME : own.ownGameDef(mine)), bytes))
  if (capped) {
    for (const to of [20, 30, 40]) send(state.hand.seats[state.hand.toAct].id, { type: 'act', action: { type: 'raise', to } })
  }
  return JSON.stringify({ id: 'shots-fixed', table: state, gameId: null, history: [] })
}

// npm run shots -- chto: «Что нового» (#261) — на телефоне и ноутбуке. Свежая установка окна не видит (проверка);
// прочитанное «0» — как у телефона, обновившегося через несколько записей: окно поверх «Игр» со всеми записями (14),
// «Понятно» — после перезагрузки окна нет (проверка); «Настройки» → «Что нового» — тот же список целиком (14b)
async function whatsNewOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Что нового, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    const popped = () => d.eval<boolean>(`!!document.querySelector('[role="dialog"][aria-label="Что нового"]')`)
    await screen('Что нового', size, async () => {
      await themeOnly(d)
      await d.goto('#/')
      await d.waitFor('main h1')
      await sleep(1000) // база посчитана — свежая установка отмечена прочитанной
      if (await popped()) throw new Error('у свежей установки всплыло «Что нового»')
      await d.eval(`(localStorage.setItem('fishki.whatsNew.seen', '0'), true)`)
      await d.reload()
      await d.waitFor('[role="dialog"][aria-label="Что нового"]')
      await d.shot('14-chto-novogo', false)
      await d.click('Понятно')
      await d.reload()
      await d.waitFor('main h1')
      await sleep(1000)
      if (await popped()) throw new Error('«Что нового» всплыло снова после «Понятно»')
    })
    await screen('Настройки: что нового', size, async () => {
      await openSettings(d)
      await d.click('Что нового')
      await d.waitFor('[role="dialog"][aria-label="Что нового"]')
      await d.shot('14b-chto-novogo-nastroyki', false)
      await d.click('Готово')
    })
  }
}

// Замер «Часов турнира» (#425): страница без прокрутки вбок, кнопки — от 44 px, надписи внутри и не за краем окна;
// на экране часов — ещё и без прокрутки вниз, строки крупного — внутри своего места и не друг на друге. На телефоне —
// ещё на 320, 360 и 768 px
async function clockFits(d: Device, where: string): Promise<void> {
  const widths = d.size.width < 600 ? CHOICE_WIDTHS : [d.size.width]
  const bad: string[] = []
  await d.eval('document.fonts.ready.then(() => true)')
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width)
    const lines = await d.eval<string[]>(`(() => {
      const bad = []
      const page = document.documentElement
      if (page.scrollWidth > page.clientWidth) bad.push('прокрутка вбок: ' + (page.scrollWidth - page.clientWidth) + ' px')
      for (const b of document.querySelectorAll('button, a.button-link')) {
        if (b.offsetParent === null) continue
        const label = b.innerText.trim().replace(/\\s+/g, ' ')
        const box = b.getBoundingClientRect()
        if (b.scrollWidth > b.clientWidth) bad.push('«' + label + '» вылезает: ' + b.scrollWidth + ' из ' + b.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push('«' + label + '» за краем окна')
        if (box.height < 44) bad.push('«' + label + '» ниже 44 px: ' + Math.round(box.height))
      }
      // Игроки и деньги (#426): имена, суммы и поля — внутри своего места и окна
      for (const el of document.querySelectorAll('.clock-who, .clock-net, .clock-prize, .clock-winner, .clock-pop-line, .clock-people .check')) {
        if (el.offsetParent === null) continue
        const label = '«' + el.innerText.trim().replace(/\\s+/g, ' ') + '»'
        const box = el.getBoundingClientRect()
        if (el.scrollWidth > el.clientWidth + 1) bad.push(label + ' вылезает: ' + el.scrollWidth + ' из ' + el.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push(label + ' за краем окна')
        if (el.matches('.clock-who') && box.height > 130) bad.push(label + ' столбиком: места на имя ' + Math.round(box.width) + ' px')
      }
      for (const el of document.querySelectorAll('.clock-results input')) {
        if (el.scrollWidth > el.clientWidth) bad.push('приз ' + el.value + ' не виден целиком: ' + el.scrollWidth + ' из ' + el.clientWidth + ' px')
      }
      for (const row of document.querySelectorAll('.clock-player, .clock-results li')) {
        const parts = [...row.children].map((el) => el.getBoundingClientRect())
        parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push('части строки налезают: «' + row.innerText.replace(/\\s+/g, ' ') + '»')
        }))
      }
      const face = document.querySelector('.clock-face')
      if (!face) return bad
      if (page.scrollHeight > innerHeight) bad.push('прокрутка вниз: ' + (page.scrollHeight - innerHeight) + ' px')
      const room = face.getBoundingClientRect()
      let above = room.top - 1
      for (const line of face.querySelectorAll('.clock-lines p')) {
        const range = document.createRange()
        range.selectNodeContents(line)
        const text = range.getBoundingClientRect()
        const box = line.getBoundingClientRect()
        const name = '«' + line.innerText.trim().replace(/\\s+/g, ' ') + '»'
        if (text.left < room.left - 1 || text.right > room.right + 1) bad.push(name + ' шире места: ' + Math.round(text.width) + ' из ' + Math.round(room.width) + ' px')
        if (box.top < above - 1) bad.push(name + ' налезает на строку выше: ' + Math.round(above - box.top) + ' px')
        if (box.bottom > room.bottom + 1) bad.push(name + ' ниже своего места: ' + Math.round(box.bottom - room.bottom) + ' px')
        above = box.bottom
      }
      return bad
    })()`)
    bad.push(...lines.map((line) => `${width} px: ${line}`))
  }
  if (widths.length > 1) await d.setWidth()
  console.log(`  часы турнира, ${where}: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`часы турнира (${where}):\n${bad.join('\n')}`)
}

// Расписание с крупными числами: блайнды в шесть знаков и анте. Начала шагов, мин: 0, 20, 40, 50
const CLOCK_STEPS = [
  { kind: 'level', sb: 75000, bb: 150000, ante: 0, minutes: 20 },
  { kind: 'level', sb: 100000, bb: 200000, ante: 25000, minutes: 20 },
  { kind: 'break', minutes: 10 },
  { kind: 'level', sb: 150000, bb: 300000, ante: 50000, minutes: 20 },
]

// Часы, идущие столько минут, — прямо в память браузера, и страница заново: как вернулся человек. Касание — по
// заголовку: открывает звук (без него на экране подпись)
async function putClock(d: Device, minutes: number, options: { paused?: boolean; touch?: boolean; game?: object; ended?: boolean } = {}): Promise<void> {
  await d.eval(`(() => {
    const now = Date.now()
    localStorage.setItem('fishki.poker.clock', JSON.stringify({
      v: 1, steps: ${JSON.stringify(CLOCK_STEPS)}, startedAt: now - ${minutes * 60_000}, pausedAt: ${options.paused ? 'now' : 'null'},
      pausedMs: 0, shiftMs: 0, endedAt: ${options.ended ? 'now' : 'null'}, signaled: null, game: ${JSON.stringify(options.game)},
    }))
    return true
  })()`)
  await d.goto('#/poker/clock')
  await d.reload()
  if (options.ended) return d.waitText('Игра окончена')
  await d.waitFor('.clock-time')
  if (options.touch === false) return
  await d.touch(d.size.width / 2, 30)
  await sleep(300)
  const caption = await d.eval<boolean>(`document.body.innerText.includes('включится звук')`)
  if (caption) throw new Error('коснулись экрана, а подпись о звуке осталась')
}

const CLOCK_SIZES: Size[] = [SIZES[0], { name: '844', width: 844, height: 390 }, SIZES[1], SIZES[2]]

// npm run shots -- chasy (#425): «Часы турнира». Настройка руками человека: введённое на месте после ухода, правка
// строки, «Пересчитать?»; «Начать» — часы идут; дальше — часы с блайндами в шесть знаков в нужной минуте. Проверки:
// перезагрузка часов не сбивает, «Что нового» поверх не всплывает, в «Последней игре» часов нет
async function clockOnly(cdp: Cdp): Promise<void> {
  for (const size of CLOCK_SIZES) {
    console.log(`Часы турнира, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    // Телефон, который не умеет держать экран, — по отметке в памяти
    await d.beforeLoad(`try { if (localStorage.getItem('shots.noWake')) Object.defineProperty(navigator, 'wakeLock', { value: undefined }) } catch {}`)
    await screen('Часы: настройка', size, async () => {
      await themeOnly(d)
      await d.goto('#/poker')
      await d.waitText('Поставить часы')
      await d.shot('20-igrat')
      await clockFits(d, 'карточки «Играть»')
      await d.click('Поставить часы')
      await d.waitText('Конец примерно в')
      await d.type('.clock-fields input', '4')
      await d.goto('#/poker')
      await d.waitText('Поставить часы')
      await d.click('Поставить часы')
      await d.waitText('Конец примерно в')
      const hours = await d.eval<string>(`document.querySelector('.clock-fields input').value`)
      if (hours !== '4') throw new Error(`вышли и вернулись — часов ${hours}, а вводили 4`)
      await d.shot('20a-chasy-nastroyka')
      await clockFits(d, 'настройка')
    })
    await screen('Часы: правка расписания', size, async () => {
      await d.eval(`(document.querySelectorAll('.step-row')[1].click(), true)`)
      await d.waitFor('.step-open')
      await clockFits(d, 'правка строки')
      await d.type('.step-open .field:last-child input', '1')
      await d.click('Сохранить')
      await sleep(200)
      await d.type('.clock-fields input', '5')
      await d.waitText('Пересчитать? Правки пропадут')
      await d.eval(`(document.querySelectorAll('.step-row')[2].click(), true)`)
      await d.waitFor('.step-open')
      await d.shot('20b-chasy-pravka')
      await clockFits(d, 'вопрос «Пересчитать?»')
      await d.click('Оставить правки')
    })
    await screen('Часы: начало', size, async () => {
      await d.click('Начать')
      await d.waitFor('.clock-time')
      await d.waitText('Уровень 1')
      await d.reload()
      await d.waitText('Уровень 1')
      await d.waitText('Коснитесь экрана — включится звук')
    })
    for (const [minutes, name, wait, paused] of [
      [25, '20c-chasy-uroven', 'Уровень 2', false],
      [39.4, '20d-chasy-poslednyaya-minuta', 'Последняя минута', false],
      [43, '20e-chasy-pereryv', 'Перерыв', false],
      [25, '20f-chasy-pauza', 'Пауза', true],
      [65, '20g-chasy-posledniy-uroven', 'Последний уровень', false],
    ] as const) {
      await screen(`Часы: ${wait}`, size, async () => {
        await putClock(d, minutes, { paused })
        await d.waitText(wait)
        await clockFits(d, wait)
        await d.shot(name, false)
      })
    }
    await screen('Часы: подписи', size, async () => {
      await d.eval(`(localStorage.setItem('shots.noWake', '1'), localStorage.setItem('fishki.whatsNew.seen', '0'), true)`)
      await putClock(d, 25, { touch: false })
      await d.waitText('Коснитесь экрана — включится звук')
      await d.waitText('отключите автоблокировку')
      await sleep(1000)
      if (await d.eval<boolean>(`!!document.querySelector('[role="dialog"]')`)) throw new Error('поверх часов всплыло окно')
      await d.shot('20h-chasy-podpisi', false)
      await clockFits(d, 'подписи')
      await d.eval(`(localStorage.removeItem('shots.noWake'), localStorage.setItem('fishki.whatsNew.seen', '999'), true)`)
    })
    await screen('Часы: ⚙ и расписание', size, async () => {
      await putClock(d, 25)
      await d.click('⚙')
      await d.waitText('Следующий')
      await d.shot('20i-chasy-knopki', false)
      await clockFits(d, '«⚙»')
      await d.click('Расписание')
      await d.waitText('Прошедшее заперто')
      await d.shot('20j-chasy-raspisanie')
      await clockFits(d, 'расписание')
      await d.click('← Часы')
      await d.waitFor('.clock-time')
    })
    await screen('Часы: карточка и итог', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Удалить часы')
      if (await d.eval<boolean>(`document.body.innerText.includes('Последняя игра')`)) throw new Error('часы попали в «Последнюю игру»')
      await d.shot('20k-igrat-chasy-idut')
      await d.click('Продолжить')
      await d.waitFor('.clock-time')
      await d.eval('(window.confirm = () => true, true)')
      await d.click('⚙')
      await d.click('Закончить')
      await d.waitText('Дошли до уровня 2')
      await d.shot('20l-chasy-itog')
      await d.click('Удалить часы')
      await d.waitText('Поставить часы')
    })
  }
}

const VIDEO_SIZES: Size[] = [{ name: '360', width: 360, height: 740 }, SIZES[0], { name: '740', width: 740, height: 360 }, SIZES[1], SIZES[2]]

type VideoState = { chips: number; played: number; hand: { deck: string[]; bet: number; held: boolean[]; drawn: boolean } | null }

// Замер «Видеопокера» (#458): прокрутки вбок нет, а на своей ширине — и вниз; надписи, карты и числа таблицы — внутри своего
// места и окна, кнопки — от 44 px, части экрана не налезают. На телефоне стоя — ещё на 320, 360, 390 и 768 px
async function videoFits(d: Device, where: string): Promise<void> {
  const widths = d.size.width < 600 ? CHOICE_WIDTHS : [d.size.width]
  const bad: string[] = []
  await d.eval('document.fonts.ready.then(() => true)')
  for (const width of [...widths, d.size.width]) {
    await d.setWidth(width)
    const lines = await d.eval<string[]>(`(() => {
      const bad = []
      const page = document.documentElement
      if (page.scrollWidth > page.clientWidth) bad.push('прокрутка вбок: ' + (page.scrollWidth - page.clientWidth) + ' px')
      if (innerWidth === ${d.size.width} && page.scrollHeight > innerHeight) bad.push('прокрутка вниз: ' + (page.scrollHeight - innerHeight) + ' px')
      const seen = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.offsetParent !== null)
      for (const el of seen('.video-screen :is(button, a, th, td, p, h1, .playing-card, .video-held)')) {
        const label = '«' + (el.innerText.trim() || el.className).replace(/\\s+/g, ' ') + '»'
        const box = el.getBoundingClientRect()
        if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') bad.push(label + ' вылезает: ' + el.scrollWidth + ' из ' + el.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push(label + ' за краем окна')
        if (el.matches('button, a') && box.height < 44) bad.push(label + ' ниже 44 px: ' + Math.round(box.height))
      }
      const heights = seen('.video-bet button').map((b) => Math.round(b.getBoundingClientRect().height))
      if (Math.max(...heights) !== Math.min(...heights)) bad.push('ставки разной высоты: ' + heights.join(', '))
      const cards = seen('.video-card').map((c) => c.getBoundingClientRect())
      if (cards.length !== 5 || cards.some((c) => Math.abs(c.top - cards[0].top) > 1)) bad.push('карты не в один ряд')
      const parts = seen('.video-account, .video-side > p, .video-pays, .video-line, .video-cards, .video-bet, .video-play > p:not(.video-line), .video-dock')
      const boxes = parts.map((el) => el.getBoundingClientRect())
      // Прокрутка вниз на чужой ширине бывает — панель тогда поверх, как и задумано
      if (page.scrollHeight <= innerHeight) boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b, k) => {
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push('налезают: ' + parts[i].className + ' и ' + parts[i + 1 + k].className)
      }))
      return bad
    })()`)
    bad.push(...lines.map((line) => `${width} px: ${line}`))
  }
  console.log(`  видеопокер, ${where}: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`видеопокер (${where}):\n${bad.join('\n')}`)
}

// Счёт видеопокера — прямо в память браузера, и страница заново: как вернулся человек
async function putVideo(d: Device, state: object): Promise<void> {
  const full = { v: 1, chips: 195, bet: 5, loans: 0, played: 11, best: 'fullHouse', hand: null, ...state }
  await d.eval(`(localStorage.setItem('fishki.poker.video', ${JSON.stringify(JSON.stringify(full))}), true)`)
  await d.goto('#/poker/video')
  await d.reload()
  await d.waitFor('.video-card')
}

const videoState = (d: Device) => d.eval<VideoState>(`JSON.parse(localStorage.getItem('fishki.poker.video'))`)

async function videoIs(d: Device, what: string, ok: (s: VideoState) => boolean): Promise<void> {
  const s = await videoState(d)
  if (!ok(s)) throw new Error(`${what}: ${JSON.stringify(s)}`)
}

// Две пары уже на руках: валеты и двойки; остальное — на замену
const PAIRS = ['Js', 'Jh', '2d', '2c', '9s', '3h', '5h', '6c', '8d', 'Td']

// Что выделено (#460): столбец таблицы, нажатая ставка и в выигравшей строке — её имя и число в этом столбце
async function videoPaysAre(d: Device, what: string, column: string, bet: string, won: string | null): Promise<void> {
  const got = await d.eval<(string | null)[]>(`(() => {
    const text = (selector) => [...document.querySelectorAll(selector)].map((x) => x.innerText.trim()).join(' ') || null
    return [text('.video-pays thead .on'), text('.video-bet [aria-pressed="true"]'), text('.video-pays .won > :is(th, .on)')]
  })()`)
  if (JSON.stringify(got) !== JSON.stringify([column, bet, won])) throw new Error(`${what}: выделено ${JSON.stringify(got)}, а должно ${JSON.stringify([column, bet, won])}`)
}

// npm run shots -- video (#458): «Видеопокер». Карточка на «Играть»; до раздачи; двойное касание «Раздать» — раздача одна;
// отмеченные карты, перезагрузка — те же; клавиши 1–5 и Enter, второй Enter подряд не в счёт; выигрыш — выделена сыгранная
// ставка, пока не тронули другую (#460); пустой счёт и «Взять ещё 200»; «Уменьшить движение» — без анимации. Телефон стоя и лёжа, ноутбук, монитор, с замером
async function videoOnly(cdp: Cdp): Promise<void> {
  // Четыре червы и пика; на замену — червовый валет
  const deck = ['Ah', '9h', '6h', '2h', 'Ks', 'Jh', '3c', '4d', '8s', 'Tc']
  const four = [true, true, true, true, false]
  const main = '.video-dock button'
  for (const size of VIDEO_SIZES) {
    console.log(`Видеопокер, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Видеопокер: до раздачи', size, async () => {
      await themeOnly(d)
      await d.goto('#/poker')
      await d.waitText('Один против таблицы выплат')
      if (size.height > 700) await d.shot('22-igrat-videopoker')
      await d.eval(`(document.querySelector('a[href="#/poker/video"]').click(), true)`)
      await d.waitFor('.video-pays')
      await d.shot('22a-video-do-razdachi', false)
      await videoFits(d, 'до раздачи')
    })
    await screen('Видеопокер: двойное касание', size, async () => {
      await d.eval(`(() => { const b = document.querySelector('${main}'); b.click(); b.click(); return true })()`)
      await sleep(150)
      await d.eval(`(document.querySelector('${main}').click(), true)`)
      await videoIs(d, 'двойное касание «Раздать» — не одна раздача', (s) => s.chips === 195 && s.played === 0 && s.hand?.drawn === false)
      const anim = await d.eval<string>(`getComputedStyle(document.querySelector('.video-card .playing-card')).animationName`)
      if (anim !== 'card-turn') throw new Error('карты не переворачиваются: ' + anim)
    })
    await screen('Видеопокер: карты отмечены', size, async () => {
      await putVideo(d, { hand: { deck, bet: 5, held: [true, true, true, false, false], drawn: false } })
      await d.touch(...(await center(d, '.video-card:nth-child(4)'))) // касанием — последняя из четырёх
      await d.waitText('Сменить 1 карту')
      await d.shot('22b-video-otmecheny', false)
      await videoFits(d, 'карты отмечены')
      const before = JSON.stringify(await videoState(d))
      await d.reload()
      await d.waitText('Сменить 1 карту')
      const pressed = await d.eval<string>(`[...document.querySelectorAll('.video-card')].map((c) => c.getAttribute('aria-pressed')).join()`)
      if (pressed !== four.join() || JSON.stringify(await videoState(d)) !== before) throw new Error('после перезагрузки раздача другая: ' + pressed)
    })
    await screen('Видеопокер: клавиши и выигрыш', size, async () => {
      await d.key('5')
      await d.waitText('Ничего не менять')
      await d.touch(...(await center(d, '.video-card:nth-child(5)'))) // фокус — на карте, Enter всё равно меняет
      await d.waitText('Сменить 1 карту')
      await d.key('Enter')
      await d.key('Enter')
      await videoIs(d, 'Enter — не один обмен', (s) => s.hand?.drawn === true && s.chips === 225 && s.played === 12)
      await d.waitText('Флеш — выигрыш 30')
      if (!(await d.eval<boolean>(`document.querySelector('.video-pays .won th')?.innerText === 'Флеш'`))) throw new Error('строка «Флеш» не выделена')
      await videoFits(d, 'выигрыш')
      await d.touch(...(await center(d, '.video-bet button:nth-of-type(2)')))
      await d.key('Enter')
      await videoIs(d, 'ставка 2 и Enter — раздача', (s) => s.hand?.drawn === false && s.hand.bet === 2 && s.chips === 223)
    })
    // #460: выбрано 5, а фишек было 3 — сыграно по 3; рядом с выигрышем — выплаченное, пока ставку не тронули
    await screen('Видеопокер: выигрыш сыгранной ставкой', size, async () => {
      await putVideo(d, { chips: 0, hand: { deck: PAIRS, bet: 3, held: [true, true, true, true, true], drawn: false } })
      await videoPaysAre(d, 'раздача идёт', '3', '3', null)
      await d.click('Ничего не менять')
      await d.waitText('Две пары — выигрыш 6')
      await videoIs(d, 'счёт после выигрыша', (s) => s.chips === 6)
      await videoPaysAre(d, 'после выигрыша', '3', '5', 'Две пары 6')
      await d.shot('22c-video-vyigrysh', false)
      await videoFits(d, 'выигрыш сыгранной ставкой')
      await d.touch(...(await center(d, '.video-bet button:nth-of-type(5)'))) // уже выбранная
      await sleep(100)
      await videoPaysAre(d, 'коснулись выбранной ставки', '5', '5', null)
      await d.waitText('Две пары — выигрыш 6')
      await d.reload()
      await d.waitFor('.video-card')
      await videoPaysAre(d, 'после перезагрузки', '3', '5', 'Две пары 6')
      await d.touch(...(await center(d, '.video-bet button:nth-of-type(2)')))
      await sleep(100)
      await videoPaysAre(d, 'коснулись другой ставки', '2', '2', null)
      await d.click('Раздать')
      await d.waitText('Сменить 5 карт')
      await videoPaysAre(d, 'новая раздача', '2', '2', null)
    })
    await screen('Видеопокер: пустой счёт', size, async () => {
      await putVideo(d, { chips: 0, loans: 1, played: 40, hand: { deck, bet: 5, held: [true, false, true, false, true], drawn: true } })
      await d.waitText('Нет выплаты')
      await d.shot('22d-video-pustoy-schet', false)
      await videoFits(d, 'пустой счёт')
      await d.reduceMotion(true)
      await d.click('Взять ещё 200')
      await d.waitText('брали ещё: 2')
      await sleep(500)
      await d.click('Раздать')
      await d.waitText('Сменить 5 карт')
      const anim = await d.eval<string>(`getComputedStyle(document.querySelector('.video-card .playing-card')).animationName`)
      if (anim !== 'none') throw new Error('«Уменьшить движение», а карты переворачиваются')
      await d.reduceMotion(false)
      await d.goto('#/poker')
      await d.waitText('Счёт 195 · раздач 40')
      if (size.height > 700) await d.shot('22e-igrat-schet')
      await d.goto('#/help/video')
      await d.waitText('один обмен, выигрыш')
      if (size.height > 700) await d.shot('22f-spravka-videopoker')
    })
  }
  for (const other of ['club', 'day'] as const) {
    const d = await Device.open(cdp, SIZES[0], `${other}-`)
    await screen(`Видеопокер: ${other}`, SIZES[0], async () => {
      await openSettings(d)
      await pickTheme(d, other)
      await putVideo(d, { chips: 6, played: 12, hand: { deck: PAIRS, bet: 3, held: [true, true, true, true, true], drawn: true } })
      await d.shot('22c-video-vyigrysh', false)
    })
  }
}

// Середина элемента — для настоящего касания
async function center(d: Device, selector: string): Promise<[number, number]> {
  return d.eval<[number, number]>(`(() => {
    const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect()
    return [r.left + r.width / 2, r.top + r.height / 2]
  })()`)
}

// Полный стол часов (#426): двадцать игроков, длинные имена, крупные суммы; вылетели left…20, у двоих ребаи, аддон
const CROWD_NAMES = ['Константин Константинопольский', 'Анна-Мария Преображенская', 'Тот самый Гриша со второго этажа']
function crowd(left: number): object {
  const players = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, name: CROWD_NAMES[i] ?? `Игрок ${i + 1}` }))
  const at = Date.now() - 600_000
  const event = (kind: string, i: number, n: number) => ({ id: `${kind}${i}-${n}`, playerId: `p${i}`, kind, at: at + n * 1000 })
  const events = [event('out', 1, 1), event('rebuy', 1, 2), event('out', 1, 3), event('rebuy', 1, 4), event('addon', 0, 5), event('addon', 1, 6)]
  for (let i = 19; i >= left; i--) events.push(event('out', i, 30 - i))
  return {
    id: 'shots-crowd', players, events, buyIn: 25000, stack: 1000000, rebuyLevels: 3, addon: { price: 25000, chips: 1500000 }, prizes: [40, 25, 15, 12, 8],
  }
}

// Записанные игры: сколько их и записи последней
const SAVED_GAMES = `new Promise((resolve, reject) => {
  const req = indexedDB.open('magic_fishki')
  req.onerror = () => reject(req.error)
  req.onsuccess = () => {
    const db = req.result
    const all = db.transaction('games').objectStore('games').getAll()
    all.onsuccess = () => (db.close(), resolve(all.result.map((g) => ({
      name: g.name, closed: !!g.closed, places: g.players.map((p) => p.name + ' ' + p.place).sort(), entries: g.entries.map((e) => g.players.find((p) => p.id === e.playerId).name + ' ' + e.kind + ' ' + e.chips).sort(),
    }))))
  }
})`

// «Итог» игры из турнира (#461): want — имена с местами сверху вниз. Замер: прокрутки вбок нет, имя, место и числа —
// внутри своей ячейки и окна, число — в одну строку; на телефоне — ещё на 320, 360 и 768 px
async function placesFit(d: Device, where: string, want: string[]): Promise<void> {
  const widths = d.size.width < 600 ? CHOICE_WIDTHS : [d.size.width]
  const bad: string[] = []
  await d.eval('document.fonts.ready.then(() => true)')
  const names = await d.eval<string[]>(`[...document.querySelectorAll('.placed-name')].map((el) => el.innerText.replace(/\\s+/g, ' ').trim())`)
  if (names.join() !== want.join()) throw new Error(`«Итог» (${where}) не в том порядке: ${names.join(' | ')}`)
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width)
    const lines = await d.eval<string[]>(`(() => {
      const bad = []
      const page = document.documentElement
      if (page.scrollWidth > page.clientWidth) bad.push('прокрутка вбок: ' + (page.scrollWidth - page.clientWidth) + ' px')
      for (const cell of document.querySelectorAll('.placed-name, .placed-place, .placed-nums .num, .summary .transfers li > *, .player-head > *')) {
        const card = cell.closest('.card').getBoundingClientRect()
        const label = '«' + cell.innerText.trim().replace(/\\s+/g, ' ') + '»'
        const range = document.createRange()
        range.selectNodeContents(cell)
        const text = range.getBoundingClientRect()
        const box = cell.getBoundingClientRect()
        if (text.right > box.right + 1 || text.left < box.left - 1) bad.push(label + ' вылезает из ячейки')
        if (text.right > card.right || text.left < card.left) bad.push(label + ' за краем карточки')
        if (cell.matches('.num, .placed-place') && text.height > 32) bad.push(label + ' в две строки')
      }
      for (const nums of document.querySelectorAll('.placed-nums')) {
        const tops = [...nums.children].map((el) => Math.round(el.getBoundingClientRect().bottom))
        if (Math.max(...tops) - Math.min(...tops) > 2) bad.push('числа не в одной строке: «' + nums.innerText.replace(/\\s+/g, ' ') + '»')
      }
      return bad
    })()`)
    bad.push(...lines.map((line) => `${width} px: ${line}`))
  }
  if (widths.length > 1) await d.setWidth()
  console.log(`  «Итог» с местами, ${where}: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`«Итог» с местами (${where}):\n${bad.join('\n')}`)
}

// Кнопка строки игрока — по подписи для чтения с экрана: «Вылетел: Боря». times — столько касаний подряд, без паузы
async function tapPlayer(d: Device, label: string, times = 1): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const el = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']')
    for (let i = 0; el && i < ${times}; i++) el.click()
    return !!el
  })()`)
  if (!done) throw new Error(`нет кнопки «${label}»`)
  await sleep(200)
}

// Поле по началу подписи
async function fillField(d: Device, label: string, text: string): Promise<void> {
  await d.eval(`(document.querySelector('[data-shots]')?.removeAttribute('data-shots'),
    [...document.querySelectorAll('label.field')].find((l) => l.innerText.startsWith(${JSON.stringify(label)}))?.querySelector('input').setAttribute('data-shots', ''), true)`)
  await d.type('[data-shots]', text)
}

// npm run shots -- chasy-igroki (#426): «Часы турнира» с игроками и деньгами. Вечер целиком руками человека: блок
// настройки, вылет (второе касание подряд не в счёт), ребай, «Вернуть», опоздавший, победитель, правка приза, запись
// двойным касанием — игра одна, деньги верные, часы стёрты. Дальше — двадцать игроков с длинными именами: часы, «Игроки»,
// таблица; «Исправить условия», «Убрать лишнего» и сброс призов руками (#439); блок у идущих часов; пауза во всех
// гаммах — время не бледнее 3 : 1
async function clockGameOnly(cdp: Cdp): Promise<void> {
  for (const size of CLOCK_SIZES) {
    console.log(`Часы с игроками, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await d.beforeLoad(`window.confirm = (text) => (window.__asked = text, true)`)
    await screen('Часы: игроки и деньги', size, async () => {
      await themeOnly(d)
      await d.goto('#/poker/clock')
      await d.waitText('Конец примерно в')
      await d.click('Игроки и деньги')
      for (const name of ['Аня', 'Боря', CROWD_NAMES[0]]) {
        await d.type('input[aria-label="Имя гостя"]', name)
        await sleep(100)
        await d.click('Добавить')
        await sleep(100)
      }
      await d.waitText('Играют: 3')
      await fillField(d, 'Бай-ин', '100')
      await d.click('Ребай')
      await d.click('Аддон')
      await sleep(200)
      await d.click('Свои')
      await sleep(200)
      await d.click('+ место')
      await sleep(200)
      await d.shot('21-chasy-igroki-nastroyka')
      await clockFits(d, 'игроки и деньги')
      const blocked = await d.eval<boolean>(`[...document.querySelectorAll('button')].find((b) => b.innerText === 'Начать').disabled`)
      if (!blocked) throw new Error('сумма процентов не 100, а «Начать» доступна')
      await d.click('По числу игроков')
      await d.reload()
      await d.waitText('Играют: 3')
      await d.click('Начать')
      await d.waitText('Играют 3 из 3')
      await d.waitText('Ребаи — до конца уровня 4')
    })
    await screen('Часы: вылеты и ребай', size, async () => {
      await d.click('Игроки')
      await d.waitFor('.clock-players')
      await tapPlayer(d, 'Вылетел: Боря', 2)
      await d.eval(`(document.querySelector('button[aria-label="Вернуть: Боря"]')?.click(), true)`)
      await d.waitText('3 место')
      await sleep(600)
      await tapPlayer(d, 'Ребай: Боря')
      await tapPlayer(d, 'Аддон: Аня')
      await sleep(600)
      await tapPlayer(d, 'Вылетел: Аня')
      await sleep(600)
      await tapPlayer(d, 'Вернуть: Аня')
      await sleep(600)
      await tapPlayer(d, 'Вылетел: Боря')
      await d.click('Добавить опоздавшего')
      await d.waitText('Опоздавший')
      await d.type('.clock-late input', 'Вика')
      await sleep(100)
      await clockFits(d, 'опоздавший')
      await d.click('Добавить')
      await sleep(200)
      await tapPlayer(d, 'Вылетел: Вика')
      await d.shot('21a-chasy-igroki', false)
      await clockFits(d, '«Игроки»')
      await d.reload()
      await d.waitText('Играют 2 из 4')
      await d.click('Игроки')
      await d.waitFor('.clock-players')
      await tapPlayer(d, `Вылетел: ${CROWD_NAMES[0]}`)
      await d.click('Готово')
    })
    await screen('Часы: победитель и запись', size, async () => {
      await d.waitText('Победитель — Аня')
      await d.shot('21b-chasy-pobeditel', false)
      await clockFits(d, 'победитель')
      await d.click('Записать вечер')
      await d.waitText('Места и призы')
      await d.waitText('Призы сходятся с фондом')
      await d.type('.clock-results li:nth-child(2) input', '50')
      await d.waitText('Лишние 50')
      const blocked = await d.eval<boolean>(`[...document.querySelectorAll('button')].find((b) => b.innerText === 'Записать вечер').disabled`)
      if (!blocked) throw new Error('призы не сошлись с фондом, а записать можно')
      await d.shot('21c-chasy-mesta')
      await clockFits(d, 'места и призы')
      await d.type('.clock-results li:nth-child(1) input', '550')
      await d.waitText('Призы сходятся с фондом')
      await d.eval(`(() => {
        const b = [...document.querySelectorAll('button')].find((e) => e.innerText === 'Записать вечер')
        b.click()
        b.click()
        return true
      })()`)
      await d.waitText('Вечер записан')
      await d.shot('21d-chasy-zapisano')
      const games = await d.eval<{ name: string; closed: boolean; places: string[]; entries: string[] }[]>(SAVED_GAMES)
      const long = CROWD_NAMES[0]
      const places = ['Аня 1', 'Боря 4', 'Вика 3', `${long} 2`]
      if (games[0]?.places.join() !== places.join()) throw new Error(`места записаны не те: ${JSON.stringify(games)}`)
      const want = ['Аня buyin 100', 'Аня cashout 550', 'Аня rebuy 100', 'Боря buyin 100', 'Боря rebuy 100', 'Вика buyin 100', `${long} buyin 100`, `${long} cashout 50`]
      if (games.length !== 1 || !games[0].closed || !games[0].name.startsWith('Турнир ') || games[0].entries.join() !== want.join()) {
        throw new Error(`записано не то: ${JSON.stringify(games)}`)
      }
      if (await d.eval<boolean>(`localStorage.getItem('fishki.poker.clock') !== null`)) throw new Error('вечер записан, а часы остались')
      await d.click('Открыть игру')
      await d.waitText('Турнир ')
      await sleep(500)
      await d.shot('21e-igra-iz-chasov')
      await placesFit(d, 'четверо', ['Аня 1-е место', `${long} 2-е место`, 'Вика 3-е место', 'Боря 4-е место'])
      // С казино — по «итого», место у имени остаётся
      await d.click('Открыть снова')
      await d.click('Добавить казино')
      await d.click('Добавить раунд')
      await d.type('textarea.round', 'Боря +5000\nВика -5000')
      await sleep(100)
      await d.click('Добавить раунд')
      await d.waitText('Казино сходится')
      await placesFit(d, 'с казино', ['Боря 4-е место', 'Аня 1-е место', `${long} 2-е место`, 'Вика 3-е место'])
      await d.eval(`(document.querySelector('.summary').scrollIntoView({ block: 'center' }), true)`)
      await d.shot('21v-igra-mesta-i-kazino', false)
    })
    // #461: длинные имена и крупные суммы — «Итог» с местами на узком телефоне
    await screen('Часы: игра двадцати с местами', size, async () => {
      await putClock(d, 65, { game: crowd(1), ended: true })
      await d.click('Записать вечер')
      await d.waitText('Вечер записан')
      await d.click('Открыть игру')
      await d.waitFor('.placed-totals')
      await sleep(500)
      await placesFit(d, 'двадцать', Array.from({ length: 20 }, (_, i) => `${CROWD_NAMES[i] ?? `Игрок ${i + 1}`} ${i + 1}-е место`))
      if (d.size.width < 600) await d.setWidth(320)
      await d.shot('21u-igra-dvadtsati', false)
      if (d.size.width < 600) await d.setWidth()
    })
    await screen('Часы: двадцать игроков', size, async () => {
      for (const [minutes, name, wait, paused] of [
        [25, '21f-chasy-dvadtsat', 'Играют 6 из 20', false],
        [25, '21g-chasy-dvadtsat-pauza', 'Пауза', true],
        [39.4, '21h-chasy-dvadtsat-minuta', 'Последняя минута', false],
        [43, '', 'Перерыв', false],
        [65, '', 'Последний уровень', false],
      ] as const) {
        await putClock(d, minutes, { paused, game: crowd(6) })
        await d.waitText(wait)
        await clockFits(d, `двадцать игроков, ${wait}`)
        if (name) await d.shot(name, false)
      }
      await d.click('Игроки')
      await d.waitFor('.clock-players')
      await d.shot('21i-chasy-spisok-dvadtsat', false)
      await clockFits(d, 'двадцать игроков, список')
      await putClock(d, 65, { game: crowd(1) })
      await d.waitText('Победитель — Константин')
      await clockFits(d, 'победитель с длинным именем')
    })
    // #439: ошиблись до «Начать» — бай-ин исправлен на ходу, время и события на месте; лишний убран
    await screen('Часы: исправить условия', size, async () => {
      const kept = () => d.eval<string>(`(() => {
        const { game, signaled, ...clock } = JSON.parse(localStorage.getItem('fishki.poker.clock'))
        return JSON.stringify([clock, game.events])
      })()`)
      const saveOff = () => d.eval<boolean>(`[...document.querySelectorAll('button')].find((b) => b.innerText === 'Сохранить условия').disabled`)
      await putClock(d, 25, { game: crowd(6) })
      const before = await kept()
      await d.click('⚙')
      await d.waitText('Исправить условия')
      await clockFits(d, '«⚙» с игроками')
      await d.click('Исправить условия')
      await d.waitText('Сохранить условия')
      await d.click('Аддон')
      await d.waitText('Аддон уже брали: Константин')
      if (!(await saveOff())) throw new Error('аддон брали, а выключить его можно')
      await d.shot('21n-chasy-usloviya-oshibka')
      await clockFits(d, 'условия, ошибка')
      await d.click('Аддон')
      await fillField(d, 'Бай-ин', '30000')
      await sleep(200)
      await d.shot('21o-chasy-usloviya')
      await clockFits(d, 'условия')
      await d.click('Сохранить условия')
      await d.waitFor('.clock-time')
      const facts = await d.eval<string>(`document.querySelector('.clock-facts').innerText.replace(/\\s/g, ' ')`)
      if (!facts.includes('Фонд 710 000 ₽')) throw new Error(`бай-ин исправлен, а на часах: ${facts}`)
      if ((await kept()) !== before) throw new Error('исправили бай-ин — сбились время или события')
      await d.shot('21p-chasy-usloviya-ispravleny', false)
      await clockFits(d, 'условия исправлены')
      await d.click('Игроки')
      await d.waitFor('.clock-players')
      await d.click('Убрать лишнего')
      await d.waitText('Кто не играет?')
      await d.eval(`(document.querySelector('.clock-late').scrollIntoView({ block: 'end' }), true)`)
      await d.shot('21q-chasy-lishniy', false)
      await clockFits(d, 'убрать лишнего')
      await tapPlayer(d, `Убрать из игры: ${CROWD_NAMES[2]}`)
      await d.click('Готово')
      await d.waitText('Играют 5 из 19')
    })
    await screen('Часы: призы руками', size, async () => {
      await putClock(d, 65, { game: crowd(3), ended: true })
      await d.type('.clock-results li:nth-child(1) input', '5')
      await d.waitText('вернёт их к процентам')
      await d.shot('21r-chasy-prizy-rukami')
      await clockFits(d, 'призы руками')
      await d.click('Поправить вылеты и ребаи')
      await d.waitFor('.clock-players')
      await d.shot('21s-chasy-prizy-v-igrokah', false)
      await clockFits(d, 'призы руками, «Игроки»')
      const listTop = () => d.eval<number>(`document.querySelector('.clock-players').getBoundingClientRect().top`)
      const top = await listTop()
      await tapPlayer(d, `Вылетел: ${CROWD_NAMES[2]}`)
      await d.waitText('Призы снова по процентам')
      if (Math.abs((await listTop()) - top) > 1) throw new Error('призы сброшены — строки «Игроков» уехали из-под пальца')
      await d.click('Готово')
      await d.waitText('Призы снова по процентам')
      await d.waitText('Призы сходятся с фондом')
      await d.shot('21t-chasy-prizy-sbrosheny')
      await clockFits(d, 'призы сброшены')
    })
    await screen('Часы: конец, когда играют несколько', size, async () => {
      await putClock(d, 65, { game: crowd(3), ended: true })
      await d.waitText('расставьте их стрелками')
      await tapPlayer(d, `${CROWD_NAMES[1]} — выше`)
      await d.click('Поделить поровну')
      await d.waitText('Призы по процентам')
      const first = await d.eval<string>(`document.querySelector('.clock-results .clock-who strong').innerText`)
      if (first !== CROWD_NAMES[1]) throw new Error(`на первом месте ${first}`)
      await d.shot('21j-chasy-konets-dvadtsat')
      await clockFits(d, 'места двадцати')
      await d.click('Удалить часы')
      await d.waitText('Поставить часы')
      const asked = await d.eval<string>('window.__asked')
      if (!asked.includes('не запишется')) throw new Error(`вопрос перед удалением: ${asked}`)
    })
    await screen('Часы: без денег', size, async () => {
      await putClock(d, 25, { game: { ...crowd(3), buyIn: 0, addon: null, events: [] }, ended: true })
      await d.waitText('Места')
      if (await d.eval<boolean>(`document.body.innerText.includes('Записать вечер')`)) throw new Error('денег не было, а записать предлагают')
      await clockFits(d, 'места без денег')
    })
    await screen('Часы: игроки на ходу', size, async () => {
      await putClock(d, 25)
      await d.click('⚙')
      await d.click('Игроки и деньги')
      await d.waitText('Добавить к часам')
      for (const name of ['Аня', 'Боря']) {
        await d.type('input[aria-label="Имя гостя"]', name)
        await sleep(100)
        await d.click('Добавить')
        await sleep(100)
      }
      await d.shot('21k-chasy-igroki-na-hodu')
      await clockFits(d, 'игроки на ходу')
      await d.click('Добавить к часам')
      await d.waitText('Играют 2 из 2')
    })
    await screen('Часы: пауза в гаммах', size, async () => {
      for (const theme of ['night', 'club', 'day'] as const) {
        for (const minutes of [25, 39.4, 43]) {
          await putClock(d, minutes, { paused: true })
          await d.eval(`(document.documentElement.dataset.theme = ${JSON.stringify(theme)}, true)`)
          await sleep(100)
          const lows = await d.eval<Low[]>(`(${contrastProbe.toString()})()`)
          const pale = lows.find((low) => low.where.includes('clock-time'))
          if (pale) throw new Error(`пауза, ${theme}, ${minutes} мин: время ${pale.ratio.toFixed(2)} : 1`)
          if (theme === 'day' && minutes !== 43) await d.shot(minutes === 25 ? '21l-pauza-den' : '21m-pauza-den-minuta', false)
        }
      }
    })
  }
}

// Подставной Воркер отзывов (#363): до скриптов страницы fetch на его адрес не идёт в сеть — отвечает кодом из
// window.__feedback.status (сначала 201) через 0,3 с, считает вызовы и хранит последнее тело; остальные адреса —
// настоящим fetch
const FAKE_FEEDBACK = `(() => {
  const real = window.fetch.bind(window)
  window.__feedback = { status: 201, calls: 0, body: null }
  window.fetch = async (input, init = {}) => {
    const url = String(input instanceof Request ? input.url : input)
    if (!url.startsWith('https://otzyv.goigolden88.workers.dev/')) return real(input, init)
    const f = window.__feedback
    f.calls++
    f.body = JSON.parse(init.body)
    await new Promise((resolve) => setTimeout(resolve, 300))
    const answer = f.status === 201 ? { ok: true } : { error: 'Отзывы пока не настроены' }
    return new Response(JSON.stringify(answer), { status: f.status, headers: { 'Content-Type': 'application/json' } })
  }
})()`

const FEEDBACK_DIALOG = '[role="dialog"][aria-label="Сообщить об ошибке или идее"]'

// Вписать текст в поле отзыва (textarea): как type, но своим сеттером
async function typeFeedback(d: Device, text: string): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const el = document.querySelector('textarea.feedback-text')
    if (!el) return false
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, ${JSON.stringify(text)})
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })()`)
  if (!done) throw new Error('нет поля текста отзыва')
}

// Окно отзыва листается внутри (.gear-body): показать на снимке нужное место окна
async function scrollFeedback(d: Device, selector: string, block: 'center' | 'end'): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const el = document.querySelector(${JSON.stringify(`${FEEDBACK_DIALOG} ${selector}`)})
    if (!el) return false
    el.scrollIntoView({ block: ${JSON.stringify(block)} })
    return true
  })()`)
  if (!done) throw new Error(`в окне отзыва нет ${selector}`)
}

// Открыть окно отзыва кнопкой внизу экрана
async function openFeedback(d: Device): Promise<void> {
  await d.click('Сообщить об ошибке или идее')
  await d.waitFor(FEEDBACK_DIALOG)
}

// npm run shots -- otzyv (#363): «Сообщить об ошибке или идее» — на телефоне и ноутбуке, Воркер подменён на странице.
// «Настройки» → окно: три кнопки вида («Пожелание» нажата), «0 / 2000», заметка, «Что приложится» свёрнуто; раскрыто —
// версия, сборка, settings, ширина, гамма (19); ряд вида — замер (choicesFit); ответ 503 — «Не получилось…», текст на
// месте, и после «Закрыть» и открытия снова (19b); ответ 201, «Отправить» дважды — «Спасибо, отправлено», поле
// пустое, вызов один, тело — fishki, «Ошибка», ловушка пустая; «Справка» → кнопка внизу (19c) → отправка, screen — help
async function feedbackOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Отзыв, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await d.beforeLoad(FAKE_FEEDBACK)
    const textValue = () => d.eval<string>(`document.querySelector('textarea.feedback-text')?.value ?? ''`)
    await screen('Отзыв из «Настроек»', size, async () => {
      await themeOnly(d)
      await openSettings(d)
      const tail = await d.eval<string[]>(
        `[...document.querySelector('main.screen').children].slice(-3).map((e) => e.innerText.trim().split(':')[0])`,
      )
      if (tail.join(' / ') !== 'Версия / Что нового / Сообщить об ошибке или идее') throw new Error(`низ «Настроек»: ${tail.join(' / ')}`)
      await openFeedback(d)
      const form = await d.eval<{ kinds: string[]; pressed: string[]; text: string; metaOpen: boolean; trap: string }>(`(() => {
        const pop = document.querySelector(${JSON.stringify(FEEDBACK_DIALOG)})
        const kinds = [...pop.querySelectorAll('.amounts > button[aria-pressed]')]
        const trap = pop.querySelector('input.feedback-trap')
        const box = trap ? trap.getBoundingClientRect() : null
        return {
          kinds: kinds.map((b) => b.innerText.trim()),
          pressed: kinds.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.innerText.trim()),
          text: pop.innerText,
          metaOpen: pop.querySelector('details.feedback-meta').open,
          trap: !trap ? 'нет' : trap.tabIndex !== -1 || trap.getAttribute('aria-hidden') !== 'true' || trap.value !== '' || box.width > 1 || box.height > 1 || getComputedStyle(trap).opacity !== '0' ? 'видна или доступна' : 'ок',
        }
      })()`)
      if (form.kinds.join(' / ') !== 'Ошибка / Пожелание / Идея') throw new Error(`кнопки вида: ${form.kinds.join(' / ')}`)
      if (form.pressed.join() !== 'Пожелание') throw new Error(`нажата: ${form.pressed.join() || 'ни одна'}`)
      for (const need of ['0 / 2000', 'Отзыв увидит только разработчик', 'Как вас подписать (по желанию)', 'Что приложится', 'Закрыть']) {
        if (!form.text.includes(need)) throw new Error(`в окне нет «${need}»`)
      }
      if (form.metaOpen) throw new Error('«Что приложится» раскрыто сразу')
      if (form.trap !== 'ок') throw new Error(`ловушка: ${form.trap}`)
      await d.eval(`(document.querySelector('details.feedback-meta').open = true, true)`)
      const meta = await d.eval<string>(`document.querySelector('details.feedback-meta').innerText`)
      for (const need of ['Версия', 'протокол', 'Сборка', 'settings', String(size.width), runTheme, 'Браузер']) {
        if (!meta.includes(need)) throw new Error(`в «Что приложится» нет «${need}»:\n${meta}`)
      }
      if ((await d.eval<number>('window.__feedback.calls')) !== 0) throw new Error('запрос ушёл без «Отправить»')
      await scrollFeedback(d, 'details.feedback-meta', 'end')
      await d.shot('19-otzyv', false)
      await choicesFit(d, 'вид отзыва')
    })
    await screen('Отзыв: нет связи', size, async () => {
      const text = 'Итог не сходится после докупа у Бори'
      await d.click('Ошибка')
      await typeFeedback(d, text)
      await d.eval('(window.__feedback.status = 503, true)')
      await d.click('Отправить')
      await d.waitText('Не получилось — попробуйте позже')
      if ((await textValue()) !== text) throw new Error('текст стёрся после 503')
      await d.click('Закрыть')
      await sleep(300)
      if (await d.eval<boolean>(`!!document.querySelector(${JSON.stringify(FEEDBACK_DIALOG)})`)) throw new Error('окно не закрылось')
      await openFeedback(d)
      if ((await textValue()) !== text) throw new Error('текст пропал после закрытия и открытия окна')
      await scrollFeedback(d, '.feedback .warn', 'center')
      await d.shot('19b-otzyv-net-svyazi', false)
    })
    await screen('Отзыв: отправлено', size, async () => {
      await d.eval('(window.__feedback.status = 201, window.__feedback.calls = 0, true)')
      // Двойное касание: два нажатия подряд, без ожидания перерисовки
      await d.eval(`(() => {
        const b = [...document.querySelectorAll('button')].find((e) => e.innerText.trim() === 'Отправить')
        b.click()
        b.click()
        return true
      })()`)
      await d.waitText('Спасибо, отправлено')
      const sent = await d.eval<{ calls: number; body: { app: string; kind: string; trap: string; meta?: { screen?: string } } }>('window.__feedback')
      if (sent.calls !== 1) throw new Error(`вызовов fetch: ${sent.calls}, нужен один`)
      if (sent.body.app !== 'fishki' || sent.body.kind !== 'bug' || sent.body.trap !== '' || sent.body.meta?.screen !== 'settings') {
        throw new Error(`тело: ${JSON.stringify(sent.body)}`)
      }
      if ((await textValue()) !== '') throw new Error('поле текста не очистилось после 201')
      await d.click('Закрыть')
    })
    await screen('Отзыв из «Справки»', size, async () => {
      await d.goto('#/help')
      await d.waitFor('.help-chips')
      await d.waitText('Нашли ошибку или есть идея')
      await d.shot('19c-otzyv-spravka')
      await openFeedback(d)
      await typeFeedback(d, 'Хочу тёмное сукно у казино')
      await d.click('Отправить')
      await d.waitText('Спасибо, отправлено')
      const screenName = await d.eval<string>('window.__feedback.body?.meta?.screen ?? ""')
      if (screenName !== 'help') throw new Error(`в теле screen — «${screenName}», нужен help`)
      await d.click('Закрыть')
    })
  }
}

// npm run shots -- bezstola (#391): игра без общих карт — пятый круг, мой ход: в центре подпись круга и банк, места борда
// нет (09w-bez-stola), «Ход раздачи» — круги по номерам (09w-bez-stola-hod), вскрытие (09w-bez-stola-vskrytie) и прошлая
// раздача без строки борда (09w-bez-stola-proshlaya); игра со столом на пятом круге (09w-pyatyj-krug) и её ход
// (09w-pyatyj-krug-hod). Комнату собирают правила стола, как у сброса
const NO_BOARD_TABLES = [
  { file: '09w-bez-stola', game: { name: 'Без стола', hole: 5, board: [0, 0, 0, 0] }, cards: 0, first: 'Первый круг' },
  { file: '09w-pyatyj-krug', game: { name: 'Пять кругов', hole: 2, board: [3, 1, 0, 1] }, cards: 5, first: 'Префлоп' },
]

async function noBoardOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Без общих карт и пятый круг, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    const open = async (table: unknown) => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), localStorage.setItem('fishki.poker.open', 'on'), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`)
    }
    for (const t of NO_BOARD_TABLES) {
      await screen(`Комната: ${t.file}`, size, async () => {
        await open(await fifthTable(t.game, false))
        await d.waitFor('.dock.actions')
        await d.waitText('Пятый круг')
        await sleep(1500) // раздача долетела
        await noBoardFit(d, t.cards)
        await d.tableShot(t.file)
        await d.eval(`(document.querySelector('button.pot-total').click(), true)`)
        await d.waitFor('.log-pop')
        await d.waitText(t.first)
        await noSideScroll(d, '.log-pop')
        await sleep(300)
        await d.shot(`${t.file}-hod`, false)
      })
    }
    await screen('Комната: без общих карт, вскрытие', size, async () => {
      await open(await fifthTable(NO_BOARD_TABLES[0].game, true))
      await d.waitText('Прошлая раздача')
      await sleep(1500)
      await noBoardFit(d, 0)
      await d.tableShot('09w-bez-stola-vskrytie')
      await d.eval(`(document.querySelector('.last-hand')?.scrollIntoView({ block: 'start' }), true)`)
      const rows = await d.eval<number>(`document.querySelectorAll('.last-hand > .card-row').length`)
      if (rows > 0) throw new Error('в прошлой раздаче — строка борда, а общих карт не было')
      await sleep(300)
      await d.shot('09w-bez-stola-proshlaya', false)
    })
  }
}

// Центр стола (#391): общих карт ровно cards — нет ни одной, нет и места борда; подпись круга и банк не наезжают на
// места, не за краем окна, прокрутки вбок нет. На телефоне — ещё на 320 и 360 px. Иначе сбой
async function noBoardFit(d: Device, cards: number): Promise<void> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const center = document.querySelector('.felt-center')
      const shown = center.querySelectorAll('.playing-card').length
      if (shown !== ${cards}) bad.push('общих карт ' + shown + ', а не ${cards}')
      const boards = center.querySelectorAll('.board, .game-boards').length
      if (${cards} === 0 && boards > 0) bad.push('место борда не пустое')
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      for (const x of [center.querySelector('.muted'), center.querySelector('.pot-total')]) {
        if (!x) continue
        const range = document.createRange()
        range.selectNodeContents(x)
        const box = range.getBoundingClientRect()
        const text = x.innerText.trim()
        if (box.left < 0 || box.right > innerWidth) bad.push('«' + text + '» за краем окна')
        for (const seat of document.querySelectorAll('.seat')) {
          if (seat.offsetParent !== null && hit(box, seat.getBoundingClientRect())) bad.push('«' + text + '» наезжает на место ' + seat.innerText.split('\\n')[0])
        }
      }
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  центр стола (общих карт ${cards}): замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`центр стола не помещается:\n${bad.join('\n')}`)
}

// Комната своей игры из пяти торгов, вид моего телефона: пятый круг, мой ход; ended — доиграна до вскрытия. На втором
// круге Аня ставит 20, все уравнивают — в «Ходе раздачи» не одни чеки
async function fifthTable(rules5: Record<string, unknown>, ended: boolean): Promise<unknown> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const game = { id: 'own-fifth', fromHand: 'any', deck: 52, order: 'standard', limit: 'nolimit', ...rules5 }
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 6, cards: 'phones', autoStart: 'off', games: [game], game: game.id }
  const created = table.createTable('host', 'Аня', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  ;[['me', 'Борис'], ['gosha', 'Гоша'], ['dasha', 'Даша']].forEach(([id, name]) => send(id, { type: 'sit', name }))
  let seed = 391
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('host', { type: 'start' }, rules.shuffle(rules.deckFor(own.ownGameDef(game)), bytes))
  const mine = () => state.hand?.stage === 'fifth' && state.hand.seats[state.hand.toAct]?.id === 'me'
  for (let i = 0; i < 60 && state.hand && (ended || !mine()); i++) {
    const seat = state.hand.seats[state.hand.toAct]
    const bet = seat.id === 'host' && state.hand.stage === 'flop' && state.hand.currentBet === 0
    send(seat.id, { type: 'act', action: bet ? { type: 'raise', to: 20 } : { type: state.hand.currentBet > seat.bet ? 'call' : 'check' } })
  }
  if (ended ? state.hand !== null : !mine()) throw new Error('раздача не дошла до пятого круга')
  return table.viewFor(state, 'me')
}

// npm run shots -- stad (#395): стад на семь мест в комнате, вторая раздача (HUD у мест уже есть), ставка на улице, у
// Александры ва-банк. Семь карт: первая улица (09z-stad-3), последняя, мой ход (09z-stad-7), она же «как сидим»
// (09z-stad-7-sidim), вскрытие всех семерых (09z-stad-vskrytie); пять карт: последняя улица (09z-stad5-5) и вскрытие
// (09z-stad5-vskrytie). Замер — studFit. На телефоне — ещё окно 360 × 640, самое тесное. Банк улицы до первого хода
// (09z-stad-novaya-ulitsa) и улицы в «Отборе» (09z-stad-otbor), #441
const STUD_SIZES: Size[] = [{ name: '360', width: 360, height: 640 }, ...SIZES]
type StudPhase = 'first' | 'second' | 'last' | 'ended'
const STUD_SCREENS: { file: string; cards: 5 | 7; phase: StudPhase; text: string; seated?: true }[] = [
  { file: '09z-stad-3', cards: 7, phase: 'first', text: '3-я улица' },
  { file: '09z-stad-7', cards: 7, phase: 'last', text: '7-я улица' },
  { file: '09z-stad-7-sidim', cards: 7, phase: 'last', text: '7-я улица', seated: true },
  { file: '09z-stad-vskrytie', cards: 7, phase: 'ended', text: 'Прошлая' },
  { file: '09z-stad5-5', cards: 5, phase: 'last', text: '5-я улица' },
  { file: '09z-stad5-vskrytie', cards: 5, phase: 'ended', text: 'Прошлая' },
]

async function studOnly(cdp: Cdp): Promise<void> {
  const bad: string[] = []
  for (const size of STUD_SIZES) {
    console.log(`Стад, ${size.width} × ${size.height}`)
    for (const s of STUD_SCREENS) {
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Комната: ${s.file}`, size, async () => {
        const { table } = await studTable(s.cards, s.phase)
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        await d.eval(`(localStorage.setItem('fishki.poker.open', 'on'), localStorage.setItem('fishki.poker.seated', ${s.seated ? "'on'" : "''"}), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        await d.waitText(s.text)
        await d.waitFor('.felt-wrap.stud')
        await sleep(1800) // раздача долетела
        const total = s.phase === 'first' ? 3 : s.cards
        bad.push(...(await studFit(d, total)).map((line) => `${s.file}, ${size.width} × ${size.height}, ${line}`))
        await d.tableShot(s.file)
      })
    }
  }
  if (bad.length > 0) throw new Error(`стол стада не помещается:\n${bad.join('\n')}`)
  // #441: банк новой улицы до первого хода; прогона над столом нет, хотя у стола он «до двух»; слова улиц в «Отборе»
  for (const size of SIZES) {
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Комната: 4-я улица только открылась', size, async () => {
      await openRoom(d, (await studTable(7, 'second')).table)
      await d.waitText('4-я улица')
      await sleep(1800)
      if (await d.eval<boolean>(`document.body.innerText.includes('прогон до')`)) throw new Error('над столом стада — «прогон до …»')
      await freshRoundPot(d, '4-я улица', '70', '7 ББ', '09z-stad-novaya-ulitsa')
    })
    await screen('История: «Отбор» в стаде', size, async () => {
      const { table, hands } = await studTable(7, 'ended')
      await openRoom(d, table, hands)
      await streetWords(d, ['3-я улица', '4-я улица', '5-я улица', '6-я улица', '7-я улица'], null, '09z-stad-otbor')
    })
  }
}

// Стол стада (#395): у каждого из семи мест ровно total карт в порядке сдачи; места не наезжают друг на друга, на надписи
// центра, панель хода и строки над столом, не за краем окна; карты — внутри места, не друг на друге; открытая — не уже
// карты омахи у места на этой ширине, ранг и масть — внутри карты; ставка открытых карт не закрывает; прокрутки вбок нет.
// На телефоне — ещё на соседних ширинах. Отдаёт список сбоев — их печатает studOnly, после снимков
async function studFit(d: Device, total: number): Promise<string[]> {
  const widths = d.size.width === 390 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width) // и своя, последняя: иначе снимок остался бы на соседней ширине
    const r = await d.eval<{ bad: string[]; note: string }>(`(() => {
      const bad = []
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const hit = (a, b, by = 0.5) => a.left < b.right - by && b.left < a.right - by && a.top < b.bottom - by && b.top < a.bottom - by
      const box = (el) => el.getBoundingClientRect()
      // Строки текста, а не блоки: у блока во всю ширину надпись короче
      const textBoxes = (el) => {
        const out = []
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        for (let n = el.nodeType === 3 ? el : walk.nextNode(); n; n = walk.nextNode()) {
          const range = document.createRange()
          range.selectNodeContents(n)
          out.push(...[...range.getClientRects()].filter((r) => r.width > 0))
        }
        return out
      }
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const seatW = parseFloat(getComputedStyle(document.querySelector('.spots')).left) * 2
      const omaha = Math.min(innerWidth < 1024 ? rem : 1.45 * rem, (seatW - 0.85 * rem) / 4)
      const seats = [...document.querySelectorAll('.seat')].map((el) => ({ el, box: box(el), name: el.querySelector('.seat-name').innerText.trim() }))
      if (seats.length !== 7) bad.push('мест ' + seats.length + ', а не 7')
      const center = document.querySelector('.felt-center')
      const dock = document.querySelector('.table-dock')
      let least = Infinity
      seats.forEach((s, i) => {
        if (s.box.left < -0.5 || s.box.right > innerWidth + 0.5 || s.box.top < 0) bad.push('место ' + s.name + ' за краем окна')
        for (const x of seats.slice(i + 1)) if (hit(s.box, x.box)) bad.push('место ' + s.name + ' наезжает на ' + x.name + ' (' + [s.box.top, s.box.bottom, x.box.top, x.box.bottom].map(Math.round).join(' ') + ')')
        if (textBoxes(center).some((t) => hit(t, s.box))) bad.push('место ' + s.name + ' закрыло надпись центра')
        if (dock && box(dock).height > 0 && hit(box(dock), s.box)) bad.push('место ' + s.name + ' под панелью хода')
        for (const line of document.querySelectorAll('.last-line, .table-info, .program')) if (textBoxes(line).some((t) => hit(t, s.box))) bad.push('место ' + s.name + ' закрыло строку над столом')
        const cards = [...s.el.querySelectorAll('.playing-card')]
        if (cards.length !== ${total}) bad.push('у места ' + s.name + ' карт ' + cards.length + ', а не ${total}')
        const chip = s.el.querySelector('.bet-chip')
        if (chip && textBoxes(center).some((t) => hit(t, box(chip), 1))) bad.push('ставка у места ' + s.name + ' закрыла надпись центра')
        cards.forEach((c, k) => {
          const b = box(c)
          if (b.left < s.box.left || b.right > s.box.right || b.bottom > s.box.bottom) bad.push('карта ' + (k + 1) + ' у места ' + s.name + ' вышла из места')
          for (const other of cards.slice(k + 1)) if (hit(b, box(other))) bad.push('карты места ' + s.name + ' друг на друге')
          if (c.classList.contains('back')) return
          least = Math.min(least, b.width)
          if (b.width < omaha - 0.3) bad.push('открытая карта ' + c.innerText.trim() + ' у места ' + s.name + ' — ' + b.width.toFixed(1) + ' px, у омахи ' + omaha.toFixed(1))
          // Подпись «карта видна всем» — для чтения с экрана, глазу не видна
          const text = [...c.childNodes].filter((n) => n.nodeType === 3 || !n.matches('.visually-hidden')).flatMap(textBoxes)
          const wide = Math.max(...text.map((t) => t.right)) - Math.min(...text.map((t) => t.left))
          if (wide > b.width + 1.5) bad.push('«' + c.innerText.trim().split('\\n')[0] + '» у места ' + s.name + ' шире карты: ' + wide.toFixed(1) + ' из ' + b.width.toFixed(1))
          if (chip && hit(b, box(chip), 1)) bad.push('ставка у места ' + s.name + ' закрыла карту')
        })
      })
      const spots = box(document.querySelector('.spots'))
      return { bad, note: 'слой мест ' + Math.round(spots.width) + ' × ' + Math.round(spots.height) + ', открытая карта от ' + least.toFixed(1) + ' px (омаха ' + omaha.toFixed(1) + ')' }
    })()`)
    console.log(`  стад, ${width} × ${d.size.height}: ${r.note}`)
    bad.push(...r.bad.map((line) => `окно ${width}: ${line}`))
  }
  return bad
}

// Комната стада на семерых, вид моего телефона, вторая раздача: первую все сбросили. first — первая улица, мой ход; last —
// последняя, после ставки, мой ход (Александра — ва-банк с прошлой улицы); ended — вскрытие всех семерых. folds (#402) —
// Вера ставит на второй улице, Гоша на ней пасует, Владислав — на третьей. hands — история раздач моего телефона
async function studTable(cards: 5 | 7, phase: StudPhase, folds = false): Promise<{ table: unknown; hands: unknown[] }> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const history = await load('history.ts')
  let hand: unknown = null
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const game = { id: 'own-stud', name: `Стад ${cards}`, hole: cards, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: cards === 7 ? [0, 0, 0, 0] : [0, 0, 0], limit: 'nolimit', stud: cards }
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 7, cards: 'phones', autoStart: 'off', maxRuns: 2, publicHud: true, games: [game], game: game.id }
  const created = table.createTable('me', 'Борис', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    hand =history.finishedHand(state, r.state) ?? hand
    state = r.state
  }
  const people = [['vera', 'Вера'], ['kostya', 'Константин'], ['sasha', 'Александра'], ['gosha', 'Гоша'], ['vlad', 'Владислав'], ['lena', 'Лена']]
  for (const [id, name] of people) send(id, { type: 'sit', name })
  send('me', { type: 'setStack', playerId: 'sasha', chips: 40 })
  let seed = 395
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  const deck = () => rules.shuffle(rules.deckFor(own.ownGameDef(game)), bytes)
  const act = (action: Record<string, unknown>) => send(state.hand.seats[state.hand.toAct].id, { type: 'act', action })
  send('me', { type: 'start' }, deck())
  while (state.hand) act({ type: 'fold' })
  send('me', { type: 'start' }, deck())
  const rounds = state.hand.cards.game.rounds.map((r: { street: string }) => r.street)
  const mine = () => state.hand?.seats[state.hand.toAct]?.id === 'me'
  // second (#441) — вторая улица только открылась, ходов на ней нет
  const done = () => (phase === 'ended' ? state.hand === null : phase === 'second' ? state.hand?.stage === rounds[1] : mine() && state.hand.stage === (phase === 'first' ? rounds[0] : rounds.at(-1)))
  for (let i = 0; i < 120 && state.hand && !done(); i++) {
    const { stage, currentBet, seats, toAct } = state.hand
    const seat = seats[toAct]
    const late = rounds.indexOf(stage) === rounds.length - 2
    if (folds && ((seat.id === 'gosha' && stage === rounds[1]) || (seat.id === 'vlad' && stage === rounds[2]))) act({ type: 'fold' })
    else if (folds && seat.id === 'vera' && stage === rounds[1] && currentBet === 0) act({ type: 'raise', to: 20 })
    else if (seat.id === 'sasha' && late) act({ type: 'allin' })
    else if (seat.id === 'kostya' && stage === rounds.at(-1) && currentBet === 0) act({ type: 'raise', to: 120 })
    else act({ type: currentBet > seat.bet ? 'call' : 'check' })
  }
  if (!done()) throw new Error(`раздача стада не дошла до «${phase}»`)
  return { table: table.viewFor(state, 'me'), hands: hand ? [history.handFor(hand, 'me')] : [] }
}

// npm run shots -- bringin (#403): стад с bring-in. Редактор — «Кто начинает» включено (05zt-vklyuchen, целиком —
// 05zt-redaktor), у Razz (05zt-razz) и недоступно без фикс-лимита (05zt-nedostupen), строка в списке; комната на семерых: я обязан начать —
// «Bring-in 5» и «Ставка 10» (09zt-plata), 7 фишек (09zt-7), 3 фишки (09zt-3); сосед после bring-in (09zt-sosed); платит
// кнопка, идёт отсчёт (09zt-knopka), и верхнее место, до которого ход дошёл снова, со ставкой (09zt-snova); «Мои фишки» пропускающего (09zt-fishki); раздача в истории
// (09zt-istoriya); правила (09zt-pravila) и справка (14zt-spravka). Замеры — studFit, bringInFit, choicesFit
type BringInPhase = 'full' | 'seven' | 'three' | 'neighbour' | 'button' | 'again' | 'out' | 'ended'
const BRING_IN_GAME = { id: 'own-bringin', name: '7-Card Stud', hole: 7, up: 4, fromHand: 'any', deck: 52, order: 'standard', board: [0, 0, 0, 0], limit: 'fixed', stud: 7, bringIn: true }
const BRING_IN_SCREENS: { file: string; phase: BringInPhase; buttons: string[] }[] = [
  { file: '09zt-plata', phase: 'full', buttons: ['Bring-in 5', 'Ставка 10'] },
  { file: '09zt-7', phase: 'seven', buttons: ['Bring-in 5', 'Олл-ин 7'] },
  { file: '09zt-3', phase: 'three', buttons: ['Bring-in 3 — олл-ин'] },
  { file: '09zt-sosed', phase: 'neighbour', buttons: ['Пас', 'Колл 5', 'Ставка 10'] },
  { file: '09zt-knopka', phase: 'button', buttons: [] },
  { file: '09zt-snova', phase: 'again', buttons: [] },
]

async function bringInOnly(cdp: Cdp): Promise<void> {
  const bad: string[] = []
  for (const size of STUD_SIZES) {
    console.log(`Bring-in, ${size.width} × ${size.height}`)
    const open = async (d: Device, phase: BringInPhase) => {
      const { table, hands } = await bringInTable(phase)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), localStorage.setItem('fishki.poker.open', 'on'), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}, ${JSON.stringify(hands)}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`)
      await d.waitText('7-Card Stud, фикс-лимит · Анте 2 · bring-in 5 · ставки 10/20')
    }
    for (const s of BRING_IN_SCREENS) {
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Комната: ${s.file}`, size, async () => {
        await open(d, s.phase)
        await d.waitFor('.felt-wrap.stud')
        await sleep(1800) // раздача долетела
        bad.push(...(await studFit(d, 3)).map((line) => `${s.file}, ${size.width} × ${size.height}, ${line}`))
        bad.push(...(await bringInFit(d, s.buttons)).map((line) => `${s.file}, ${size.width} × ${size.height}, ${line}`))
        await d.tableShot(s.file)
      })
    }
    if (size.height === 640) continue // самое тесное окно — только стол
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Комната: «Мои фишки» без BB', size, async () => {
      await open(d, 'out')
      await d.waitText('Вернуться в раздачи')
      const text = await d.eval<string>(`document.querySelector('.table-below').innerText`)
      for (const word of ['Отойду перед своим BB', 'Страддл', 'Ждать свой BB', 'Блайнды']) if (text.includes(word)) throw new Error(`под столом — «${word}»`)
      await d.eval(`([...document.querySelectorAll('h2')].find((h) => h.innerText.trim() === 'Мои фишки').scrollIntoView({ block: 'center' }), true)`)
      await noSideScroll(d, '.table-below')
      await d.shot('09zt-fishki', false)
    })
    await screen('История: раздача с bring-in', size, async () => {
      await open(d, 'ended')
      await d.waitText('Прошлая раздача')
      await d.click('История раздач')
      await d.waitFor('.history-hand')
      await d.eval(`(document.querySelector('.history-hand').click(), true)`)
      await d.waitFor('.history-hand-head')
      await d.waitText('7-Card Stud, фикс-лимит · анте 2, bring-in 5')
      await d.waitText('Лена: bring-in 5')
      await d.waitText('Борис: ставка 10')
      await noSideScroll(d, '.card:has(> .history-hand-head)')
      await d.eval(`(document.querySelector('.history-hand-head').scrollIntoView({ block: 'start' }), true)`)
      await d.shot('09zt-istoriya', false)
      await d.click('Текстом')
      await d.waitText('Лена: brings in for 5')
      await d.waitText('Борис: completes to 10')
    })
    await screen('Правила: bring-in', size, async () => {
      const text = await rulesTable(BRING_IN_GAME)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitFor('button.rules-line')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.rules-line').click(), true)`)
      await d.waitText('Младшая открытая карта обязана начать: bring-in 5 или сразу полная ставка 10.')
      await noSideScroll(d, '.rules-pop')
      await d.shot('09zt-pravila', false)
    })
    await screen('Свои игры: кто начинает', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await bringInEditor(d)
    })
    await screen('Справка: bring-in', size, async () => {
      await d.goto('#/help/own-games')
      await d.waitText('Дро: обмен карт')
      await d.eval(`(() => {
        const line = [...document.querySelectorAll('summary')].find((s) => s.innerText.trim() === 'Стад как в казино: bring-in')
        line.click()
        line.scrollIntoView({ block: 'start' })
        return true
      })()`)
      await d.waitText('Bring-in (бринг-ин) — обязательная первая ставка')
      await noSideScroll(d, 'main')
      await d.shot('14zt-spravka', false)
    })
  }
  if (bad.length > 0) throw new Error(`стол с bring-in не помещается:\n${bad.join('\n')}`)
}

// «Кто начинает» в редакторе: без фикс-лимита — неактивна с пояснением; включена — другой лимит неактивен, строка в списке
async function bringInEditor(d: Device): Promise<void> {
  const same = async (legend: string, want: string) => {
    const got = await d.eval<string>(`[...[...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)}).querySelectorAll('button')].map((b) => (b.disabled ? '×' : '') + (b.getAttribute('aria-pressed') === 'true' ? '+' : '') + b.innerText.trim()).join(' / ')`)
    if (got !== want) throw new Error(`«${legend}» — «${got}», а не «${want}»`)
  }
  await d.click('Добавить игру')
  await d.waitFor('.own-editor input')
  await ownFieldClick(d, 'Готовые игры', '5-Card Stud')
  await same('Кто начинает', '+От кнопки, с блайндами / ×Bring-in, как в казино')
  await d.waitText('«Bring-in, как в казино» — только с фикс-лимитом')
  await choicesFit(d, 'Кто начинает: недоступно')
  await ownFieldShot(d, 'Кто начинает', '05zt-nedostupen')

  // Razz (#428): в лоуболле начинает старшая карта — кнопка та же, карту называет подпись
  await ownFieldClick(d, 'Готовые игры', 'Razz')
  await ownFieldClick(d, 'Кто начинает', 'Bring-in, как в казино')
  await d.waitText('старшая открытая карта обязана начать')
  await d.waitText('Другой лимит не выбрать: в «Кто начинает» — bring-in')
  await choicesFit(d, 'Кто начинает: Razz')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Кто начинает', '05zt-razz')

  await ownFieldClick(d, 'Готовые игры', '7-Card Stud')
  await same('Кто начинает', '+От кнопки, с блайндами / Bring-in, как в казино')
  await ownFieldClick(d, 'Кто начинает', 'Bring-in, как в казино')
  await d.waitText('младшая открытая карта обязана начать')
  await same('Кто начинает', 'От кнопки, с блайндами / +Bring-in, как в казино')
  await same('Лимит', '×Без лимита / ×Пот-лимит / +Фикс-лимит')
  await choicesFit(d, 'Кто начинает: bring-in')
  await noSideScroll(d, '.own-editor')
  await ownFieldShot(d, 'Кто начинает', '05zt-vklyuchen')
  await d.shot('05zt-redaktor')
  await d.eval(`(document.querySelector('.own-editor').requestSubmit(), true)`)
  await d.waitText('стад, 7 карт · bring-in · фикс-лимит · до 7 игроков')
}

// Метка «bring-in» — одна, целиком в окне, не на кнопке «D», отсчёте, картах и соседних местах; кнопки хода — ровно buttons
// (не мой ход — пусто), надписи внутри, от 44 px, в одном ряду одной высоты. На телефоне — ещё на соседних ширинах
async function bringInFit(d: Device, buttons: string[]): Promise<string[]> {
  const bad: string[] = []
  const widths = d.size.width === 390 ? [320, 360, 390] : [d.size.width]
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const box = (el) => el.getBoundingClientRect()
      const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
      const marks = [...document.querySelectorAll('.seat-pos')]
      if (marks.map((m) => m.innerText.trim()).join() !== 'bring-in') bad.push('подписи у мест — «' + marks.map((m) => m.innerText.trim()).join() + '»')
      for (const m of marks) {
        const seat = m.closest('.seat')
        const b = box(m)
        if (b.left < 0 || b.right > innerWidth || b.top < 0) bad.push('метка за краем окна')
        for (const s of ['.seat-dealer', '.seat-timer', '.playing-card', '.bet-chip']) for (const el of seat.querySelectorAll(s)) if (hit(b, box(el))) bad.push('метка на ' + s)
        for (const other of document.querySelectorAll('.seat')) if (other !== seat && hit(b, box(other))) bad.push('метка на месте ' + other.querySelector('.seat-name').innerText)
        const timer = seat.querySelector('.seat-timer')
        if (timer) {
          if (box(timer).left < 0) bad.push('отсчёт за краем окна')
          for (const chip of seat.querySelectorAll('.bet-chip, .seat-dealer')) if (hit(box(timer), box(chip))) bad.push('отсчёт на ' + chip.className)
          // У моего большого места отсчёт — где у любой игры; у соседей его сдвигает метка
          if (!seat.classList.contains('big')) for (const other of document.querySelectorAll('.seat')) if (other !== seat && hit(box(timer), box(other))) bad.push('отсчёт на месте ' + other.querySelector('.seat-name').innerText)
        }
      }
      const all = [...document.querySelectorAll('.table-dock .action-grid button')].filter((b) => b.offsetParent !== null)
      const labels = all.map((b) => b.innerText.trim().replace(/\\s+/g, ' ')).join(' / ')
      if (labels !== ${JSON.stringify(buttons.join(' / '))}) bad.push('кнопки хода — «' + labels + '»')
      for (const b of all) {
        if (b.scrollWidth > b.clientWidth) bad.push('«' + b.innerText + '» вылезает')
        if (box(b).height < 44) bad.push('«' + b.innerText + '» ниже 44 px')
        for (const o of all) if (Math.abs(box(o).top - box(b).top) < 1 && Math.abs(box(o).height - box(b).height) > 1) bad.push('ряд кнопок разной высоты')
      }
      return bad
    })()`)
    bad.push(...r.map((line) => `окно ${width}: ${line}`))
  }
  return bad
}

// Комната стада с bring-in на семерых, вид моего телефона. Кто платит, решает открытая карта — колода подбирается: я, моя
// соседка справа (следующий ход — мой) или игрок на кнопке
async function bringInTable(phase: BringInPhase): Promise<{ table: unknown; hands: unknown[] }> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const own = await load('ownGame.ts')
  const history = await load('history.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 7, cards: 'phones', autoStart: 'off', publicHud: true, turnSeconds: 30, straddle: 'optional', games: [BRING_IN_GAME], game: BRING_IN_GAME.id }
  const created = table.createTable('me', 'Борис', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  let hand: unknown = null
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    hand = history.finishedHand(state, r.state) ?? hand
    state = r.state
  }
  const people = [['vera', 'Вера'], ['kostya', 'Константин'], ['sasha', 'Александра'], ['gosha', 'Гоша'], ['vlad', 'Владислав'], ['lena', 'Лена']]
  for (const [id, name] of people) send(id, { type: 'sit', name })
  if (phase === 'seven' || phase === 'three') send('me', { type: 'setStack', playerId: 'me', chips: phase === 'seven' ? 9 : 5 })
  let seed = 403
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  const act = (action: Record<string, unknown>) => send(state.hand.seats[state.hand.toAct].id, { type: 'act', action })
  const wanted = (h: { toAct: number; button: number; seats: { id: string }[] }) => {
    const id = h.seats[h.toAct].id
    if (phase === 'button') return h.toAct === h.button && id !== 'me'
    if (phase === 'again') return id === 'gosha'
    return id === (phase === 'neighbour' || phase === 'ended' ? 'lena' : 'me')
  }
  const deal = () => {
    for (let i = 0; i < 500; i++) {
      const deck = rules.shuffle(rules.deckFor(own.ownGameDef(BRING_IN_GAME)), bytes)
      const r = table.handle(state, 'me', { v: PROTOCOL_VERSION, type: 'start' }, now, deck)
      if (!r.ok) throw new Error(r.error)
      if (!wanted(r.state.hand)) continue
      state = r.state
      return
    }
    throw new Error('колода с нужной младшей картой не нашлась')
  }
  if (phase === 'button') {
    // Кнопка — не у меня: первая раздача может начаться с меня
    send('me', { type: 'start' }, rules.shuffle(rules.deckFor(own.ownGameDef(BRING_IN_GAME)), bytes))
    act({ type: 'bringin' })
    while (state.hand) act({ type: 'fold' })
  }
  deal()
  if (phase === 'neighbour') act({ type: 'bringin' })
  if (phase === 'again') {
    act({ type: 'bringin' })
    act({ type: 'raise', to: 10 })
    while (state.hand.seats[state.hand.toAct].id !== 'gosha') act({ type: 'call' })
  }
  if (phase === 'ended') {
    act({ type: 'bringin' })
    act({ type: 'raise', to: 10 })
    act({ type: 'raise', to: 20 })
    while (state.hand) act({ type: state.hand.currentBet > state.hand.seats[state.hand.toAct].bet ? 'call' : 'check' })
  }
  if (phase === 'out') {
    act({ type: 'bringin' })
    while (state.hand) act({ type: 'fold' })
    send('me', { type: 'sitOut', sittingOut: true })
  }
  return { table: table.viewFor(state, 'me'), hands: hand ? [history.handFor(hand, 'me')] : [] }
}

// npm run shots -- stad-ulitsy (#402): карты стада по улицам, семеро, Гоша и Владислав спасовали по дороге. «Ход раздачи»
// на последней улице, мой ход: начало (09z-stad-hod) и конец (09z-stad-hod-konec); раздача из истории после вскрытия: с
// начала (09z-stad-istoriya), с первой улицы (09z-stad-istoriya-ulitsy), «Текстом» (09z-stad-tekst). Замер — studDealtFit.
// «Мои карты всегда открыты» выключено (#427): мои закрытые рубашкой (09z-stad-hod-zakryt) и под пальцем
// (09z-stad-hod-palec); замер — peekFit, а переносы строк — те же, что с открытыми (dealtLefts)
async function studStreetsOnly(cdp: Cdp): Promise<void> {
  const counts = [7, 7, 6, 5, 5] // скольким сдали на каждой улице
  for (const size of SIZES) {
    console.log(`Стад по улицам, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    const open = async (phase: StudPhase, faceUp = true) => {
      const { table, hands } = await studTable(7, phase, true)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), localStorage.setItem('fishki.poker.open', '${faceUp ? 'on' : ''}'), true)`)
      await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}, ${JSON.stringify(hands)}), true`)
      await d.goto(`#/poker/${SHOW_CODE}`)
    }
    let lefts = ''
    await screen('Комната: ход раздачи стада', size, async () => {
      await open('last')
      await d.waitText('7-я улица')
      await sleep(1800) // раздача долетела
      await d.eval(`(document.querySelector('button.pot-total').click(), true)`)
      await d.waitFor('.log-pop .street-dealt')
      await studDealtFit(d, '.log-pop', counts)
      if (await d.eval<boolean>(`document.querySelector('.log-pop .street-peek') !== null`)) throw new Error('«всегда открыты», а мои карты в «Ходе раздачи» ждут пальца')
      lefts = await dealtLefts(d)
      await d.shot('09z-stad-hod-konec', false)
      await d.eval(`(document.querySelector('.log-body').scrollTop = 0, true)`)
      await d.shot('09z-stad-hod', false)
    })
    await screen('Комната: ход раздачи стада, мои карты закрыты', size, async () => {
      await open('last', false)
      await d.waitText('7-я улица')
      await sleep(1800)
      await d.eval(`(document.querySelector('button.pot-total').click(), true)`)
      await d.waitFor('.log-pop .street-peek')
      await studDealtFit(d, '.log-pop', counts)
      await peekFit(d, [2, 1])
      const now = await dealtLefts(d)
      if (now !== lefts) throw new Error(`строки карт переносятся иначе, чем с открытыми:\n${lefts}\n${now}`)
      await d.eval(`(document.querySelector('.log-body').scrollTop = 0, true)`)
      await d.shot('09z-stad-hod-zakryt', false)
      await d.eval(`(document.querySelector('.log-pop .street-peek').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), true)`)
      await d.shot('09z-stad-hod-palec', false)
      await d.eval(`(document.querySelector('.log-pop .street-peek').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), true)`)
    })
    await screen('История: раздача стада', size, async () => {
      await open('ended')
      await d.waitText('Прошлая раздача')
      await d.click('История раздач')
      await d.waitFor('.history-hand')
      await d.eval(`(document.querySelector('.history-hand').click(), true)`)
      await d.waitFor('.history-hand-head')
      await studDealtFit(d, '.card:has(> .history-hand-head)', counts)
      const top = async (what: string) => {
        await d.eval(`(document.querySelector('${what}').scrollIntoView({ block: 'start' }), true)`)
        await sleep(300)
      }
      await top('.history-hand-head')
      await d.shot('09z-stad-istoriya', false)
      await top('.history-hand-head ~ .history-street')
      await d.shot('09z-stad-istoriya-ulitsy', false)
      await d.click('Текстом')
      await d.waitText('*** 3rd STREET ***')
      await d.waitText('folded on the 4th Street')
      await noSideScroll(d, '.card:has(> .history-hand-head)')
      await top('.hand-text')
      await d.shot('09z-stad-tekst', false)
    })
  }
}

// Мои закрытые карты стада в «Ходе раздачи» (#427): backs — сколько рубашек у меня на каждой улице, где они есть. Строка под
// палец — от 44 px; держат одну — лицом только она, отпустили или ушли с экрана — рубашкой; ни строки, ни карты не сдвигаются
async function peekFit(d: Device, backs: number[]): Promise<void> {
  const bad: string[] = []
  const widths = d.size.width === 390 ? [320, 360, 390] : [d.size.width]
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width)
    const r = await d.eval<string[]>(`(async () => {
      const bad = []
      const pop = document.querySelector('.log-pop')
      const rows = [...pop.querySelectorAll('.street-peek')]
      const closed = () => rows.map((x) => x.querySelectorAll('.playing-card.back').length).join()
      const places = () => [...pop.querySelectorAll('.street-dealt li, .street-dealt .playing-card, .log-moves li')].map((x) => {
        const b = x.getBoundingClientRect()
        return [b.left, b.top, b.width, b.height].map(Math.round).join(' ')
      }).join('; ')
      const wait = () => new Promise((resolve) => setTimeout(resolve, 100))
      const start = places()
      const all = '${backs.join()}'
      if (closed() !== all) bad.push('рубашек у меня по улицам ' + closed() + ', а не ' + all)
      for (const [i, row] of rows.entries()) {
        const fire = (type) => row.dispatchEvent(new PointerEvent(type, { bubbles: true }))
        const height = row.getBoundingClientRect().height
        if (height < 44) bad.push('строка под палец — ' + height + ' px')
        const held = all.split(',').map((n, k) => (k === i ? '0' : n)).join()
        fire('pointerdown')
        await wait()
        if (closed() !== held) bad.push('под пальцем рубашек ' + closed() + ', а не ' + held)
        if (places() !== start) bad.push('под пальцем строки или карты сдвинулись')
        fire('pointerup')
        await wait()
        if (closed() !== all) bad.push('отпустили — карты не закрылись')
        fire('pointerdown')
        await wait()
        document.dispatchEvent(new Event('visibilitychange'))
        await wait()
        if (closed() !== all) bad.push('ушли с экрана — карты не закрылись')
        fire('pointerup')
      }
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  console.log(`  мои карты под пальцем: ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`«Ход раздачи», мои закрытые карты:\n${bad.join('\n')}`)
}

// Где по ширине стоит каждый игрок в строках карт улиц «Хода раздачи» (#427): одинаково — и переносы те же
async function dealtLefts(d: Device): Promise<string> {
  const out: string[] = []
  const widths = d.size.width === 390 ? [320, 360, 390] : [d.size.width]
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width)
    const lefts = await d.eval<string>(`[...document.querySelectorAll('.log-pop .street-dealt')].map((ul) => [...ul.children].map((li) => Math.round(li.getBoundingClientRect().left)).join(' ')).join(' | ')`)
    out.push(`${width} px: ${lefts}`)
  }
  return out.join('\n')
}

// Карты по улицам стада (#402) в блоке what: улиц и игроков на них — как в counts; имя и карты игрока — внутри его строки и
// друг на друга не наезжают, строка — не за краем блока, прокрутки вбок нет. На телефоне — ещё на соседних ширинах
async function studDealtFit(d: Device, what: string, counts: number[]): Promise<void> {
  const bad: string[] = []
  const widths = d.size.width === 390 ? [320, 360, 390] : [d.size.width]
  for (const width of widths) {
    if (widths.length > 1) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (scroll > 0) bad.push('прокрутка вбок на ' + scroll + ' px')
      const el = document.querySelector(${JSON.stringify(what)})
      const lists = [...el.querySelectorAll('.street-dealt')].filter((x) => x.offsetParent !== null)
      const counts = lists.map((x) => x.children.length).join()
      if (counts !== '${counts.join()}') bad.push('игроков по улицам ' + counts + ', а не ${counts.join()}')
      const edge = el.getBoundingClientRect()
      for (const li of lists.flatMap((x) => [...x.children])) {
        const box = li.getBoundingClientRect()
        const name = li.querySelector('.street-dealt-name')
        const text = document.createRange()
        text.selectNodeContents(name)
        const right = Math.max(...[...text.getClientRects()].map((x) => x.right))
        const cards = li.querySelector('.card-row').getBoundingClientRect()
        if (box.left < edge.left || box.right > edge.right + 0.5) bad.push('строка «' + name.innerText + '» за краем')
        if (cards.right > box.right + 0.5) bad.push('карты «' + name.innerText + '» вышли из строки')
        if (right > cards.left + 0.5) bad.push('имя «' + name.innerText + '» под картами')
        if (text.getClientRects().length > 1) bad.push('имя «' + name.innerText + '» в две строки')
      }
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  console.log(`  карты по улицам, ${what}: ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`карты по улицам не помещаются:\n${bad.join('\n')}`)
}

// Войти в комнату SHOW_CODE готовым столом table (вид моего телефона) с историей hands — соединение подменено
async function openRoom(d: Device, table: unknown, hands: unknown[] = []): Promise<void> {
  await d.goto('#/poker')
  await d.waitText('Войти по ссылке')
  await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), localStorage.setItem('fishki.poker.open', 'on'), true)`)
  await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(table)}, ${JSON.stringify(hands)}), true`)
  await d.goto(`#/poker/${SHOW_CODE}`)
}

// Круг только что открылся, ходов на нём нет (#441): касание банка — последняя улица «Хода раздачи» — label, и банк на ней
// верен сразу: pot — в фишках, bb — «в ББ». Снимок — в фишках
async function freshRoundPot(d: Device, label: string, pot: string, bb: string, file: string): Promise<void> {
  await d.eval(`(document.querySelector('button.pot-total').click(), true)`)
  await d.waitFor('.log-pop .history-street')
  const head = () => d.eval<string>(`[...document.querySelectorAll('.log-pop .history-street')].at(-1).querySelector('.run-row').innerText.replace(/\\s+/g, ' ')`)
  const check = async (want: string) => {
    const text = await head()
    if (!text.startsWith(label) || !text.endsWith(`банк ${want}`)) throw new Error(`новый круг — «${text}», а не «${label} … банк ${want}»`)
  }
  await check(pot)
  await noSideScroll(d, '.log-pop')
  await d.shot(file, false)
  await d.click('в ББ')
  await check(bb)
  await d.click('в фишках')
}

// «Отбор» истории в комнате (#441): слова кругов в «Дошла до улицы» — words, строка под ними — note или её нет; кнопки — в
// размер (choicesFit, и на 320 px)
async function streetWords(d: Device, words: string[], note: string | null, file: string): Promise<void> {
  await d.waitText('Прошлая раздача')
  await d.click('История раздач')
  await d.waitFor('.history-hand')
  await d.click('Отбор')
  await d.waitText('Дошла до улицы')
  const r = await d.eval<{ words: string[]; note: string | null }>(`(() => {
    const row = [...document.querySelectorAll('.history-pick-body fieldset')].find((f) => f.querySelector('legend').innerText.trim() === 'Дошла до улицы')
    return { words: [...row.querySelectorAll('button')].map((b) => b.innerText.trim()), note: row.querySelector('p')?.innerText ?? null }
  })()`)
  if (r.words.join() !== ['Все', ...words].join() || r.note !== note) throw new Error(`«Дошла до улицы»: ${JSON.stringify(r)}`)
  await choicesFit(d, `«Отбор»: ${words[0]}`, '.history-pick-body .amounts')
  await noSideScroll(d, '.history-pick-body')
  await d.eval(`([...document.querySelectorAll('.history-pick-body legend')].find((x) => x.innerText.trim() === 'Дошла до улицы').parentElement.scrollIntoView({ block: 'center' }), true)`)
  await sleep(300)
  await d.shot(file, false)
}

// npm run shots -- hod: «Ход раздачи» по касанию банка (#258) — стол против ботов на тёрне, мой ход: префлоп, флоп
// и тёрн с ходами; на телефоне и ноутбуке. Стол собирают правила стола (как openCardsTable), колода — всякий раз одна.
// Ещё (#441) — комната, флоп только открылся: банк круга до первого хода (15b-hod-novyy-krug)
async function handLogOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Ход раздачи, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов, ход раздачи', size, async () => {
      await themeOnly(d)
      const { text } = await handLogTable()
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/bots')
      await d.reload()
      await d.waitFor('.dock.actions')
      await sleep(1500) // раздача долетела
      await d.eval(`(document.querySelector('button.pot-total')?.click(), true)`)
      await d.waitFor('.log-pop')
      await d.waitText('Тёрн')
      await sleep(300)
      await d.shot('15a-hod-razdachi', false)
      // Esc закрывает, стол на месте
      await d.eval(`(document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), true)`)
      await waitGone(d, 'Ход раздачи 1')
    })
    await screen('Комната: ход раздачи, флоп только открылся', size, async () => {
      await openRoom(d, (await handLogTable('flop')).view)
      await d.waitText('Флоп')
      await sleep(1500) // карты долетели
      await freshRoundPot(d, 'Флоп', '120', '12 ББ', '15b-hod-novyy-krug')
    })
  }
}

// npm run shots -- kuler: кулер (#262) — стол против ботов на ривере, мой ход: у меня флеш, у Бота Север фулл-хаус,
// он ставит 400. Касание «Колл 400» — раздача кончилась на глазах, у обоих мест «Кулер!» (снимок 16); на телефоне
// и ноутбуке. Стол собирают правила стола (как handLogTable), карты разложены заранее
async function coolerOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Кулер, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов, кулер', size, async () => {
      await themeOnly(d)
      const text = await coolerTable()
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/bots')
      await d.reload()
      await d.waitFor('.dock.actions')
      await sleep(1500) // раздача долетела
      await d.click('Колл 400')
      await d.waitFor('.seat-cooler', 3000)
      const marked = await d.eval<number>("document.querySelectorAll('.seat.cooler').length")
      if (marked !== 2) throw new Error(`«Кулер!» у ${marked} мест, а не у двух`)
      // #295: и крупно в центре стола
      await d.waitFor('.felt-wrap > .hand-burst.big', 1000)
      await sleep(400) // надпись выросла
      await d.tableShot('16-kuler')
      await waitGone(d, 'Кулер!') // ~4 с — и надписи нет
    })
    // #295: роял-флеш на ривере на вскрытии — крупно в центре стола «Роял-флеш · у вас» (16c); кулера нет
    await screen('Против ботов, роял-флеш', size, async () => {
      const text = await coolerTable({ me: ['Ah', 'Kh'], bot1: ['9d', '9s'] }, ['Qh', 'Jh', 'Th', '7d', '2c'])
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/bots')
      await d.reload()
      await d.waitFor('.dock.actions')
      await sleep(1500) // раздача долетела
      await d.click('Колл 400')
      await d.waitFor('.felt-wrap > .hand-burst.big', 3000)
      const burst = await d.eval<string>("document.querySelector('.felt-wrap > .hand-burst.big').innerText")
      if (!burst.includes('Роял-флеш') || !burst.includes('у вас')) throw new Error(`в центре стола «${burst}», а не роял-флеш`)
      if (await d.eval<boolean>("document.querySelector('.seat.cooler') !== null")) throw new Error('кулер, а его быть не должно')
      await sleep(500) // надпись выросла
      await d.tableShot('16c-royal-flesh')
      // ~3 с — и надписи нет
      for (let i = 0; i < 30 && (await d.eval<boolean>("document.querySelector('.hand-burst') !== null")); i++) await sleep(200)
      if (await d.eval<boolean>("document.querySelector('.hand-burst') !== null")) throw new Error('«Роял-флеш» не пропал')
    })
  }
}

// npm run shots -- dokrutka: «Докрутить борд» (#297) — стол против ботов на флопе, Бот Север ставит 100, мой ход.
// «Пас» — банк его без вскрытия, под столом в «Прошлой раздаче» — «Докрутить» (18a); касание — на столе тёрн и ривер
// с подписью «докрутка» (18), под столом — подпись вместо кнопки (18b); на телефоне и ноутбуке
async function runoutOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Докрутка, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов, докрутка', size, async () => {
      await themeOnly(d)
      const text = await runoutTable()
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/bots')
      await d.reload()
      await d.waitFor('.dock.actions')
      await sleep(1500) // раздача долетела
      await d.click('Пас')
      await d.waitText('Докрутить')
      if (await d.eval<boolean>("document.querySelector('.runout-cards') !== null")) throw new Error('докрутка на столе до касания')
      await d.eval(`(document.querySelector('.last-hand')?.scrollIntoView({ block: 'center' }), true)`)
      await d.shot('18a-dokrutit-knopka', false)
      await d.click('Докрутить')
      await d.eval(`(document.querySelector('.table-stage')?.scrollIntoView({ block: 'start' }), true)`)
      await d.waitFor('.runout-cards', 2000)
      const shown = await d.eval<number>("document.querySelectorAll('.runout-cards .playing-card').length")
      if (shown !== 2) throw new Error(`в докрутке ${shown} карт, а не две (тёрн и ривер)`)
      await d.waitText('докрутка')
      await d.tableShot('18-dokrutka')
      // Под столом «Прошлая раздача»: вместо кнопки — подпись
      await d.waitText('Докрутка — на столе')
      await d.eval(`(document.querySelector('.last-hand')?.scrollIntoView({ block: 'center' }), true)`)
      await d.shot('18b-dokrutka-itog', false)
    })
  }
}

// Стол против ботов (BotTable строкой) на флопе в мой ход: я и Бот Север, до флопа — колл и чек, на флопе он ставит 100
async function runoutTable(): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 4, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('bot1', { type: 'sit', name: 'Бот Север' })
  // Кнопка — у меня: сдают с Бота Север, по карте по кругу. У меня 9♣8♣, у него A♦K♦; флоп Q♥7♣2♠, докрутка — T♣ J♥ (мой стрит)
  const top = ['Ad', '9c', 'Kd', '8c', 'Qh', '7c', '2s', 'Tc', 'Jh']
  send('me', { type: 'start' }, [...top, ...rules.deckFor(rules.HOLDEM_GAME).filter((c: string) => !top.includes(c))])
  for (let i = 0; i < 20 && state.hand; i++) {
    const hand = state.hand
    const seat = hand.seats[hand.toAct]
    if (hand.stage === 'flop' && seat.id === 'me' && hand.currentBet > 0) break
    const facing = seat.bet < hand.currentBet
    const opens = seat.id === 'bot1' && hand.stage === 'flop' && hand.currentBet === 0
    send(seat.id, { type: 'act', action: opens ? { type: 'raise', to: 100 } : { type: facing ? 'call' : 'check' } })
  }
  if (state.hand?.stage !== 'flop' || state.hand.seats[state.hand.toAct].id !== 'me') throw new Error('не дошёл мой ход на флопе')
  return JSON.stringify({ id: 'shots-dokrutka', table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: [] })
}

// npm run shots -- proshlaya: итог прошлой раздачи строкой над столом (#384, Р-136) — стол против ботов, раздача 1
// кончилась вскрытием (у меня две пары). Между раздачами — строка над столом, под столом — карточка; затем раздача 2,
// мой ход: строка «Прошлая 1 · Вы +150 · Две пары…» свёрнутой (20) и раскрытой касанием (20a). Замер (lastLineFit)
// на телефоне — на 320, 360 и 390 px, на широком — на своей ширине: стол не сдвинулся при смене раздачи
async function lastLineOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Прошлая раздача строкой, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов, «Прошлая …» над столом', size, async () => {
      await themeOnly(d)
      const open = async (phase: 'between' | 'next') => {
        const text = await lastLineTable(phase)
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(text)}), true)`)
        await d.goto('#/poker/bots')
        await d.reload()
        await d.waitFor('.last-line-button')
      }
      await open('between')
      await d.waitText('Прошлая раздача 1')
      const before = await lastLineFit(d, 'между раздачами', false)
      await open('next')
      await d.waitFor('.dock.actions')
      await sleep(1500) // раздача долетела
      if (await d.eval<boolean>("document.querySelector('.card.last-hand:not(.last-line-card)') !== null")) {
        throw new Error('карточка «Прошлая раздача» под столом в ходе раздачи')
      }
      const during = await lastLineFit(d, 'в раздаче', false)
      const moved = during.map((top, i) => `${top - before[i]}`).filter((x) => Math.abs(Number(x)) > 1)
      if (moved.length > 0) throw new Error(`стол под строкой сдвинулся при смене раздачи: ${moved.join(', ')} px`)
      await d.shot('20-proshlaya', false)
      await d.click('Прошлая 1')
      await d.waitFor('.last-line-card')
      await d.waitText('Две пары, короли и валеты')
      const opened = await lastLineFit(d, 'раскрыта', true)
      if (opened.some((top, i) => Math.abs(top - during[i]) > 1)) throw new Error('стол сдвинулся, когда строку раскрыли')
      await d.shot('20a-proshlaya-raskryta', false)
      // Ещё касание — свёрнута
      await d.click('Прошлая 1')
      await sleep(400)
      if (await d.eval<boolean>("document.querySelector('.last-line-card') !== null")) throw new Error('второе касание не свернуло строку')
    })
  }
}

// Замер строки «Прошлая …» (#384): прокрутки вбок нет; кнопка-строка — от 44 px, в окне, текст в одну линию, над
// столом, не налезает на него; раскрытая карточка — поверх стола, в окне, не ниже места стола и не на панели хода.
// Возвращает на каждой ширине, сколько от верха строки до стола: между раздачами, в раздаче и с раскрытой — одно,
// стол под строкой не прыгает
async function lastLineFit(d: Device, where: string, expanded: boolean): Promise<number[]> {
  const widths = d.size.width < 600 ? [320, 360, 390] : [d.size.width]
  const bad: string[] = []
  const tops: number[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<{ top: number; bad: string[] }>(`(() => {
      const bad = []
      const doc = document.documentElement
      if (doc.scrollWidth - doc.clientWidth > 0) bad.push('прокрутка вбок: ' + (doc.scrollWidth - doc.clientWidth) + ' px')
      const button = document.querySelector('.last-line-button')
      const text = document.querySelector('.last-line-text')
      const felt = document.querySelector('.felt-box')
      if (!button || button.offsetParent === null || !text || !felt) return { top: 0, bad: ['нет строки или стола'] }
      const b = button.getBoundingClientRect()
      const label = text.textContent.trim()
      if (b.height < 44) bad.push('«' + label + '» ниже 44 px: ' + Math.round(b.height))
      if (b.left < -0.5 || b.right > innerWidth + 0.5) bad.push('«' + label + '» за краем окна')
      const line = parseFloat(getComputedStyle(text).lineHeight) || 20
      if (text.getBoundingClientRect().height > line * 1.5) bad.push('«' + label + '» не в одну линию')
      const f = felt.getBoundingClientRect()
      const card = document.querySelector('.last-line-card')
      const c = card ? card.getBoundingClientRect() : null
      if (${expanded} && !c) bad.push('карточка не раскрылась')
      if (!${expanded} && c) bad.push('карточка раскрыта')
      if (b.bottom > f.top + 0.5) bad.push('строка налезает на стол: ' + Math.round(b.bottom - f.top) + ' px')
      // Раскрытая — поверх стола: в окне, не ниже места стола и не на панели хода (на широком она поверх угла стола)
      const stage = document.querySelector('.table-stage').getBoundingClientRect()
      const dock = document.querySelector('.table-dock')?.getBoundingClientRect()
      if (c && (c.left < -0.5 || c.right > innerWidth + 0.5)) bad.push('карточка за краем окна')
      if (c && c.bottom > stage.bottom + 0.5) bad.push('карточка ниже места стола: ' + Math.round(c.bottom - stage.bottom) + ' px')
      if (c && dock && dock.width > 0 && c.left < dock.right && dock.left < c.right && c.top < dock.bottom && dock.top < c.bottom) {
        bad.push('карточка на панели хода')
      }
      if (c && card.scrollHeight > card.clientHeight + 1 && getComputedStyle(card).overflowY !== 'auto') bad.push('карточка обрезана')
      if (f.height < 120) bad.push('стол сжат: ' + Math.round(f.height) + ' px')
      // От верха строки до стола: строка блайндов над ней (TableInfo) между раздачами и в раздаче бывает разной высоты
      return { top: Math.round(f.top - b.top), bad }
    })()`)
    tops.push(r.top)
    bad.push(...r.bad.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  «Прошлая …», ${where}: замер на ${widths.join(', ')} px, от строки до стола ${tops.join(', ')} px`)
  if (bad.length > 0) throw new Error(`строка «Прошлая …» (${where}):\n${bad.join('\n')}`)
  return tops
}

// Стол против ботов (BotTable строкой): я, Бот Север, Бот Юг. Раздача 1 — вскрытие: у меня K♠J♥ (две пары, короли и
// валеты), у Севера дамы, у Юга 7♥3♦; Север ставит на флопе 40, все уравнивают, дальше чеки. between — после неё;
// next — раздача 2 начата, Север и Юг уравняли, мой ход на большом блайнде
async function lastLineTable(phase: 'between' | 'next'): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 4, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  const deck = (top: string[]) => [...top, ...rules.deckFor(rules.HOLDEM_GAME).filter((c: string) => !top.includes(c))]
  ;['Бот Север', 'Бот Юг'].forEach((name, i) => send(`bot${i + 1}`, { type: 'sit', name }))
  // Кнопка — у меня, сдают с Севера по кругу: Север, Юг, я; затем флоп, тёрн, ривер
  send('me', { type: 'start' }, deck(['Qd', '7h', 'Ks', 'Qc', '3d', 'Jh', 'Kd', '9s', '4c', 'Jc', '2h']))
  for (let i = 0; i < 30 && state.hand; i++) {
    const hand = state.hand
    const seat = hand.seats[hand.toAct]
    const opens = seat.id === 'bot1' && hand.stage === 'flop' && hand.currentBet === 0
    send(seat.id, { type: 'act', action: opens ? { type: 'raise', to: 40 } : { type: seat.bet < hand.currentBet ? 'call' : 'check' } })
  }
  if (state.hand || !state.lastHand?.record?.hands?.me) throw new Error('раздача 1 не дошла до вскрытия')
  if (phase === 'next') {
    // Раздача 2: кнопка — у Севера, сдают с Юга: Юг, я, Север
    send('me', { type: 'start' }, deck(['8d', 'Ah', '5c', '6s', 'Ac', 'Td']))
    for (let i = 0; i < 5 && state.hand && state.hand.seats[state.hand.toAct].id !== 'me'; i++) {
      send(state.hand.seats[state.hand.toAct].id, { type: 'act', action: { type: 'call' } })
    }
    if (state.hand?.number !== 2 || state.hand.seats[state.hand.toAct].id !== 'me') throw new Error('не дошёл мой ход в раздаче 2')
  }
  return JSON.stringify({ id: 'shots-proshlaya', table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: [] })
}

// npm run shots -- tezki: двое с одинаковым именем в казино (#469) — игра «только казино», двое Саш и Дина (второй Саша —
// переименованный в базе гость: руками тёзку не добавить). Раунд со стола: у каждого в игре — его доля из «Итога раунда».
// Затем «Добавить раунд»: просто «Саша» — кнопка неактивна и слова, как назвать (04l); с номерами — раунд добавлен,
// переводов два: 40 и 10 (04m). Замер — noSideScroll
async function namesakesOnly(cdp: Cdp): Promise<void> {
  // Последняя игра базы: участники и доли раундов; rename — переименовать третьего участника
  const lastGame = (rename = '') => `new Promise((resolve, reject) => {
    const open = indexedDB.open('magic_fishki')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const store = open.result.transaction('games', 'readwrite').objectStore('games')
      const all = store.getAll()
      all.onsuccess = () => {
        const game = all.result.at(-1)
        const rename = ${JSON.stringify(rename)}
        if (rename) {
          game.players[2].name = rename
          store.put(game)
        }
        store.transaction.oncomplete = () => {
          open.result.close()
          resolve(game.players.map((p) => (game.casino ?? []).flatMap((r) => r.amounts).filter((a) => a.playerId === p.id).reduce((s, a) => s + a.kopecks, 0)))
        }
      }
    }
  })`
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Казино, тёзки, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Казино, тёзки: раунд со стола', size, async () => {
      await themeOnly(d)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.click('В казино')
      await d.waitText('Новая игра — только казино')
      await d.click('Новая игра — только казино')
      await d.waitFor('input[aria-label="Имя гостя"]')
      for (const name of ['Саша', 'Дина', 'Гость']) {
        await d.type('input[aria-label="Имя гостя"]', name)
        await sleep(100)
        await d.click('Добавить')
        await sleep(100)
      }
      await d.click('Начать')
      await d.waitText('участников 3')
      await d.eval(lastGame('Саша'))
      await d.reload()
      await d.waitText('участников 3')
      await d.click('Раздать')
      await roundRecorded(d)
      const shown = await d.eval<number[]>(`[...document.querySelectorAll('.summary .totals.three tbody tr')].map((tr) =>
        Math.round(Number(tr.lastElementChild.innerText.replace(/[^0-9,−-]/g, '').replace('−', '-').replace(',', '.')) * 100))`)
      const written = await d.eval<number[]>(lastGame())
      if (shown.length !== 3 || shown.join() !== written.join()) throw new Error(`на столе ${shown.join()}, а в игре ${written.join()}`)
      console.log(`  раунд со стола, копеек: ${written.join(', ')} — как в «Итоге раунда»`)
    })
    await screen('Казино, тёзки: раунд строкой', size, async () => {
      await d.click('В игру')
      await d.waitText('Добавить раунд')
      // Раунд со стола убран: дальше — числа задачи (все при своих — его и нет)
      if (await d.eval<boolean>(`document.querySelector('button[aria-label="Удалить раунд"]') !== null`)) {
        await d.eval(`(document.querySelector('button[aria-label="Удалить раунд"]').click(), true)`)
        await sleep(200)
        await d.click('Точно удалить раунд?')
      }
      await d.waitText('Раундов нет')
      await d.click('Добавить раунд')
      await d.type('textarea.round', 'Дина +50\nСаша -50')
      await d.waitText('неясно, чьи это деньги')
      const ready = () =>
        d.eval<boolean>(`!([...document.querySelectorAll('.casino form button')].find((b) => b.innerText.trim() === 'Добавить раунд').disabled)`)
      if (await ready()) throw new Error('просто «Саша» у двоих, а раунд можно добавить')
      await noSideScroll(d, '.casino')
      await d.shot('04l-kazino-tezki-neyasno')
      await d.type('textarea.round', 'Дина +50\nСаша (1) -40\nСаша (2) -10')
      await sleep(200)
      if (!(await ready())) throw new Error('с номерами раунд не добавить')
      await noSideScroll(d, '.casino')
      await d.click('Добавить раунд')
      await d.waitText('Казино сходится')
      const written = await d.eval<number[]>(lastGame())
      if (written.join() !== '-4000,5000,-1000') throw new Error(`записано ${written.join()}`)
      const pays = await d.eval<string[]>(`[...document.querySelectorAll('.summary .transfers li')].map((li) => li.innerText.replace(/\\s+/g, ' ').trim())`)
      if (pays.join() !== 'Саша → Дина 40 ₽,Саша → Дина 10 ₽') throw new Error(`переводы: ${pays.join()}`)
      await noSideScroll(d, '.casino')
      await d.shot('04m-kazino-tezki-itog')
    })
  }
}

// npm run shots -- ruki: особые руки в казино (#296) — новая игра «только казино» с четырьмя гостями, холдем,
// колода разложена заранее: у Ани тузы, у Бори туз-король пик, у Вики короли, на первом столе — роял-флеш Бори.
// Сразу после раздачи — надписи у трёх мест (04h), открылся первый стол — крупно «Роял-флеш · Боря» на нём (04i)
async function casinoHandsOnly(cdp: Cdp): Promise<void> {
  const { buildDeck, HOLDEM } = (
    await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker/cards.ts'), { configFile: false, logLevel: 'silent' })
  ).module
  const players = GUESTS.slice(0, 4)
  const hands = [
    ['Ah', 'Ad'],
    ['As', 'Ks'],
    ['Kh', 'Kc'],
    ['7d', '2c'],
  ]
  const board = ['Qs', 'Js', 'Ts', '4h', '2d']
  // Сдача казино: по одной карте по кругу, затем столы по пять подряд; остальное — как лежит
  const top = [...hands.map((h) => h[0]), ...hands.map((h) => h[1]), ...board]
  const deck: string[] = buildDeck(HOLDEM)
  const want = [...top, ...deck.filter((c) => !top.includes(c))]
  // Байты для shuffle: Фишер — Йейтс из колоды варианта в want — j на шаг, четыре байта старшим вперёд
  const out = [...deck]
  const bytes: number[] = []
  for (let i = out.length - 1; i > 0; i--) {
    const j = out.indexOf(want[i])
    ;[out[i], out[j]] = [out[j], out[i]]
    bytes.push(0, 0, 0, j)
  }
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Казино, особые руки, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Казино, особые руки', size, async () => {
      await themeOnly(d)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.click('В казино')
      await d.waitText('Новая игра — только казино')
      await d.click('Новая игра — только казино')
      await d.waitFor('input[aria-label="Имя гостя"]')
      for (const name of players) {
        await d.type('input[aria-label="Имя гостя"]', name)
        await sleep(100)
        await d.click('Добавить')
        await sleep(100)
      }
      await d.click('Начать')
      await d.waitText('карты раздаёт программа, всё в открытую')
      await d.waitText(`участников ${players.length}`)
      // Колода раздачи — разложенная: shuffle берёт случайные числа по четыре байта
      await d.eval(`(() => {
        const q = ${JSON.stringify(bytes)}
        const orig = crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues = (b) => {
          if (!(b instanceof Uint8Array) || b.length !== 4 || q.length < 4) return orig(b)
          b.set(q.splice(0, 4))
          if (q.length === 0) crypto.getRandomValues = orig
          return b
        }
        return true
      })()`)
      await d.click('Раздать')
      await d.waitFor('.casino-seat .hand-burst', 4000)
      // Места на широком окне — по кругу (нижний ряд справа налево): сверяются пары «имя — надпись»
      const marks = await d.eval<string[]>(`[...document.querySelectorAll('.casino-seat')]
        .filter((el) => el.querySelector('.hand-burst'))
        .map((el) => el.querySelector('.seat-name').textContent + ': ' + el.querySelector('.hand-burst').textContent.replace(/\\u00ad/g, '').trim())
        .sort()`)
      const expected = [`${players[0]}: Карманные тузы`, `${players[1]}: Туз-король одной масти`, `${players[2]}: Карманные короли`]
      if (marks.join(', ') !== expected.join(', ')) throw new Error(`у мест «${marks.join(', ')}», а не ${expected.join(', ')}`)
      await sleep(200) // надписи выросли
      await d.shot('04h-kazino-preflop', false)
      await d.click('Открыть сейчас')
      await d.waitFor('.casino-board .hand-burst.big', 4000)
      const burst = await d.eval<string>("document.querySelector('.casino-board .hand-burst.big').innerText")
      if (!burst.includes('Роял-флеш') || !burst.includes('Боря')) throw new Error(`на столе «${burst}», а не роял-флеш Бори`)
      await sleep(500) // надпись выросла
      await d.shot('04i-kazino-royal-flesh', false)
      // ~3 с — и надписи нет
      for (let i = 0; i < 30 && (await d.eval<boolean>("document.querySelector('.hand-burst') !== null")); i++) await sleep(200)
      if (await d.eval<boolean>("document.querySelector('.hand-burst') !== null")) throw new Error('«Роял-флеш» не пропал')
    })
  }
}

// Стол против ботов (BotTable строкой) на ривере в мой ход: я и Бот Север, до флопа он повышает до 300 (30 ББ),
// я уравниваю; флоп и тёрн — чеки; на ривере он ставит 400. Сначала у меня флеш (Qh Jh), у него фулл-хаус (Kd Ks)
async function coolerTable(
  hands: Record<string, string[]> = { me: ['Qh', 'Jh'], bot1: ['Kd', 'Ks'] },
  board: string[] = ['Ah', 'Kh', '7h', '7d', '2c'],
): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 4, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  send('bot1', { type: 'sit', name: 'Бот Север' })
  // Порядок сдачи — по кругу от первого после кнопки: кнопку даёт пробный старт
  const probe = table.handle(state, 'me', { v: PROTOCOL_VERSION, type: 'start' }, now, rules.deckFor(rules.HOLDEM_GAME))
  if (!probe.ok) throw new Error(probe.error)
  const seats: { id: string }[] = probe.state.hand.seats
  const order = seats.map((_, k) => seats[(probe.state.hand.button + 1 + k) % seats.length].id)
  const top = [...[0, 1].flatMap((k) => order.map((id) => hands[id][k])), ...board]
  send('me', { type: 'start' }, [...top, ...rules.deckFor(rules.HOLDEM_GAME).filter((c: string) => !top.includes(c))])
  for (let i = 0; i < 20 && state.hand; i++) {
    const hand = state.hand
    const seat = hand.seats[hand.toAct]
    if (hand.stage === 'river' && seat.id === 'me' && hand.currentBet > 0) break
    const facing = seat.bet < hand.currentBet
    const opens = seat.id === 'bot1' && ((hand.stage === 'preflop' && hand.currentBet <= 10) || (hand.stage === 'river' && hand.currentBet === 0))
    const action = opens ? { type: 'raise', to: hand.stage === 'preflop' ? 300 : 400 } : { type: facing ? 'call' : 'check' }
    send(seat.id, { type: 'act', action })
  }
  if (state.hand?.stage !== 'river' || state.hand.seats[state.hand.toAct].id !== 'me') throw new Error('не дошёл мой ход на ривере')
  return JSON.stringify({ id: 'shots-kuler', table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: [] })
}

// npm run shots -- otchet: отчёт сессии (#263) — подставной вечер против ботов (reportEvening, 24 раздачи): его раздачи —
// в хранилище раздач, стол — в память устройства. «Прошлые вечера» → вечер: «Отчёт сессии» под «Итогом вечера» (17);
// за столом с ботами — кнопка «Отчёт сессии» рядом с «История раздач» (17b); на телефоне и ноутбуке
async function reportOnly(cdp: Cdp): Promise<void> {
  const { bots, records } = await reportEvening()
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Отчёт сессии, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Отчёт сессии', size, async () => {
      await themeOnly(d)
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await sleep(1000) // приложение открыло хранилище и отметило «Что нового» прочитанным
      await d.eval(`new Promise((resolve, reject) => {
        const req = indexedDB.open('magic_fishki')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          if (!db.objectStoreNames.contains('hands')) return reject(new Error('нет хранилища раздач'))
          const tx = db.transaction('hands', 'readwrite')
          for (const r of ${JSON.stringify(records)}) tx.objectStore('hands').put(r)
          tx.oncomplete = () => (db.close(), resolve(true))
          tx.onerror = () => reject(tx.error)
        }
      })`)
      await d.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(bots)}), true)`)
      await d.reload()
      await d.waitText('Прошлые вечера')
      const opened = await d.eval<boolean>(`(() => {
        const el = [...document.querySelectorAll('button.history-item')].find((b) => b.innerText.includes('Против ботов'))
        if (!el) return false
        el.click()
        return true
      })()`)
      if (!opened) throw new Error('нет вечера «Против ботов» в «Прошлых вечерах»')
      await d.waitFor('.session-chart')
      await d.waitText('Премиум:')
      await sleep(800) // карточка доехала до начала
      await d.shot('17-otchet-sessii')
    })
    await screen('Против ботов: отчёт сессии', size, async () => {
      await d.goto('#/poker/bots')
      await d.reload()
      await d.waitText('Стол с ботами')
      await d.click('Отчёт сессии')
      await d.waitFor('.session-chart')
      await d.waitText('Премиум:')
      await sleep(800) // прокрутка к карточке
      // Премиум и график — над панелью внизу экрана
      await d.eval(`(document.querySelector('.session-chart').scrollIntoView({ block: 'center' }), true)`)
      await sleep(400)
      await d.shot('17b-otchet-u-botov', false)
    })
  }
}

// Вечер против ботов на 24 раздачи по правилам стола: я, Бот Север и Бот Юг; колоды — тасовкой с семенем,
// в трёх раздачах у меня премиум (AA, KK, AKs) — до флопа я повышаю до 50. На флопе один по очереди ставит,
// остальные уравнивают (в каждой пятой Бот Юг сбрасывает), тёрн и ривер — чеки; в каждой седьмой я сбрасываю до флопа.
// bots — стол с ботами (BotTable строкой) с этой историей; records — раздачи вечера, как их пишет телефон (со своими картами)
async function reportEvening(): Promise<{ bots: string; records: unknown[] }> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('src/poker/table.ts')
  const rules = await load('src/poker/game.ts')
  const history = await load('src/poker/history.ts')
  const evenings = await load('src/calc/evenings.ts')
  const { PROTOCOL_VERSION } = await load('src/poker/protocol.ts')
  let now = Date.now() - 3 * 3600_000
  const settings = { sb: 5, bb: 10, startingStack: 5000, maxSeats: 4, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    return r.state
  }
  ;['Бот Север', 'Бот Юг'].forEach((name, i) => (state = send(`bot${i + 1}`, { type: 'sit', name })))
  let seed = 263
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  const premium: Record<number, string[]> = { 4: ['Ah', 'Ad'], 11: ['Ks', 'Kh'], 18: ['Ah', 'Kh'] }
  const ids = ['me', 'bot1', 'bot2']
  let past: any[] = []
  const mine = new Map<number, string[]>()
  for (let n = 1; n <= 24; n++) {
    now += 90_000
    let deck: string[] = rules.shuffle(rules.deckFor(rules.HOLDEM_GAME), bytes)
    const want = premium[n]
    if (want) {
      // Порядок сдачи — по кругу от первого после кнопки: кнопку даёт пробный старт; мои карты — в обоих кругах
      const probe = send('me', { type: 'start' }, rules.deckFor(rules.HOLDEM_GAME))
      const seats: { id: string }[] = probe.hand.seats
      const i = seats.findIndex((_, k) => seats[(probe.hand.button + 1 + k) % seats.length].id === 'me')
      deck = deck.filter((c) => !want.includes(c))
      deck.splice(i, 0, want[0])
      deck.splice(seats.length + i, 0, want[1])
    }
    state = send('me', { type: 'start' }, deck)
    mine.set(state.hand.number, state.hand.cards.hole.me)
    const bettor = ids[n % 3]
    for (let k = 0; k < 60 && state.hand; k++) {
      const hand = state.hand
      const seat = hand.seats[hand.toAct]
      const facing = seat.bet < hand.currentBet
      let action: Record<string, unknown> = { type: facing ? 'call' : 'check' }
      if (hand.stage === 'preflop' && seat.id === 'me' && want && hand.currentBet <= 10) action = { type: 'raise', to: 50 }
      else if (hand.stage === 'preflop' && seat.id === 'me' && facing && n % 7 === 3) action = { type: 'fold' }
      else if (hand.stage === 'flop' && hand.currentBet === 0 && seat.id === bettor) action = { type: 'raise', to: 20 * (1 + (n % 4)) }
      else if (hand.stage === 'flop' && facing && seat.id === 'bot2' && n % 5 === 0) action = { type: 'fold' }
      const before = state
      state = send(seat.id, { type: 'act', action })
      past = history.keepHand(past, history.finishedHand(before, state))
    }
    if (state.hand) throw new Error(`раздача ${n} не кончилась`)
  }
  const id = 'shots-otchet'
  const bots = JSON.stringify({ id, table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: past })
  const records = evenings.savedHands(evenings.botsEvening(id, state, 'me'), past.map((h) => history.handFor(h, 'me')), mine)
  return { bots, records }
}

// Стол против ботов (BotTable строкой) на тёрне в мой ход: до флопа бот повышает до 30, остальные уравнивают;
// на флопе первый бот ставит 40, остальные уравнивают; на тёрне первый бот чекает, следующий ставит 60.
// stop: flop (#441) — флоп только открылся, ходов на нём нет; end — раздача доиграна, hand — её запись в истории.
// text — стол против ботов, view — он же видом моего телефона, для комнаты
async function handLogTable(stop: 'turn' | 'flop' | 'end' = 'turn'): Promise<{ text: string; view: unknown; hand: Record<string, unknown> | null }> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const rules = await load('game.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const history = await load('history.ts')
  const settings = { sb: 5, bb: 10, startingStack: 1000, maxSeats: 4, cards: 'phones', autoStart: 'off' }
  const created = table.createTable('me', 'Вы', settings, now)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  let last: unknown = null
  const send = (from: string, body: Record<string, unknown>, deck?: string[]) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now, deck)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    last = history.finishedHand(state, r.state) ?? last
    state = r.state
  }
  ;['Бот Север', 'Бот Юг', 'Бот Запад'].forEach((name, i) => send(`bot${i + 1}`, { type: 'sit', name }))
  let seed = 258
  const bytes = (b: Uint8Array) => {
    for (let i = 0; i < b.length; i++) b[i] = (seed = (seed * 1103515245 + 12345) >>> 0) >>> 24
    return b
  }
  send('me', { type: 'start' }, rules.shuffle(rules.deckFor(rules.HOLDEM_GAME), bytes))
  const bets: Record<string, number> = { preflop: 30, flop: 40, turn: 60 }
  for (let i = 0; i < 40 && state.hand; i++) {
    const hand = state.hand
    const seat = hand.seats[hand.toAct]
    const onStreet = hand.log.filter((e: { street: string; type: string }) => e.street === hand.stage && e.type !== 'ante')
    if (stop === 'flop' && hand.stage === 'flop') break
    if (stop === 'turn' && hand.stage === 'turn' && seat.id === 'me' && onStreet.length > 0) break
    const facing = seat.bet < hand.currentBet
    // Бот открывает торги улицы (на тёрне — вторым: первый чекает); на ривере — чеки
    const opens = seat.id !== 'me' && bets[hand.stage] !== undefined && hand.currentBet <= (hand.stage === 'preflop' ? 10 : 0) && (hand.stage !== 'turn' || onStreet.length > 0)
    const action = opens ? { type: 'raise', to: bets[hand.stage] } : { type: facing ? 'call' : 'check' }
    send(seat.id, { type: 'act', action })
  }
  if (stop === 'turn' && (state.hand?.stage !== 'turn' || state.hand.seats[state.hand.toAct].id !== 'me')) throw new Error('не дошёл мой ход на тёрне')
  if (stop === 'flop' ? state.hand?.stage !== 'flop' : stop === 'end' && !last) throw new Error(`раздача не дошла до «${stop}»`)
  const text = JSON.stringify({ id: 'shots-hod', table: state, meId: 'me', level: 'amateur', open: false, showStyles: true, autoFinish: false, hudAll: false, history: [] })
  return { text, view: table.viewFor(state, 'me'), hand: last ? history.handFor(last, 'me') : null }
}

// Кнопка «Запаса времени» (#223): те же надписи «30 с», «60 с» есть и у «Времени на ход» — ищем в своём ряду
async function pickTimeBank(d: Device, label: string): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const set = [...document.querySelectorAll('fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === 'Запас времени')
    const button = set && [...set.querySelectorAll('button')].find((b) => b.innerText.trim() === ${JSON.stringify(label)})
    if (!button) return false
    button.click()
    return true
  })()`)
  if (!done) throw new Error(`нет кнопки запаса «${label}»`)
}

// npm run shots -- zapas (#223): «Быстрая комната» в «Настройках» со временем на ход и запасом — сохранить;
// «Играть» с её подписью и форма «Новая комната» с запасом; на телефоне и ноутбуке
async function timeBankOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Запас времени, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Быстрая комната', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await d.waitText('Настроить быструю комнату')
      await d.fontsLoaded()
      await d.click('Настроить быструю комнату')
      await d.waitText('Время на ход')
      await d.click('20 с')
      await pickTimeBank(d, '30 с')
      await d.waitText('30 с на вечер')
      await choicesFit(d, 'Быстрая комната')
      // «Сохранить» на «Настройках» не одна — отправить форму, где «Запас времени»
      const saved = await d.eval<boolean>(`(() => {
        const set = [...document.querySelectorAll('fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === 'Запас времени')
        const form = set?.closest('form')
        if (!form) return false
        form.requestSubmit()
        return true
      })()`)
      if (!saved) throw new Error('нет формы «Быстрой комнаты»')
      await d.waitText('запас 30 с')
      await d.shot('05b-bystraya-komnata-zapas')
    })
    await playStep(d)
    await roomFormStep(d)
  }
}

// Форма «Против ботов» с «Играть»: замер кнопок выбора (#238) и снимок; форма остаётся открытой
async function botsFormStep(d: Device): Promise<void> {
  await d.click('Сесть за стол')
  await d.waitText('Карты ботов открыты')
  await d.waitText('После паса — сразу доигрывать')
  await choicesFit(d, 'Против ботов')
  await d.shot('03a-protiv-botov-forma')
}

// npm run shots -- vybor (#238): только ряды кнопок выбора — «Вид стола», «Новая комната» и «Против ботов»,
// на телефоне и ноутбуке, с замером
async function choicesOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Кнопки выбора, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Вид стола', size, async () => {
      await openSettings(d, 'Покер онлайн и стол')
      await d.waitText('Выбрать вид стола')
      await d.fontsLoaded()
      await d.click('Выбрать вид стола')
      await d.waitText('Колода')
      await choicesFit(d, 'Вид стола')
      await d.waitText('или стол ждёт вашего выбора') // подпись «Звук „Ваш ход“» (#442)
      await d.shot('08-vid-stola')
    })
    await playStep(d)
    await roomFormStep(d)
    await screen('Против ботов', size, () => botsFormStep(d))
  }
}

// Казино (на телефоне — ещё на шестерых) и справка — в конце сценария
async function casinoAndHelpSteps(d: Device): Promise<void> {
  const size = d.size
  await screen('Казино', size, async () => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('В казино')
    await d.waitText('Новая игра — только казино')
    await d.click('Демо: игра идёт')
    await d.waitText('карты раздаёт программа, всё в открытую')
    await d.click('Раздать')
    await boardsGoing(d)
    await d.shot('04-kazino')
  })
  const casino = await d.eval<string>('location.hash') // раунд этого казино — для снимков в другом лице карт

  // Казино на шестерых (Р-67, #193) — только телефон: места одним рядом сверху, всё без прокрутки.
  // Новая игра «только казино» из шести гостей; снимок — первый экран, как его видно на телефоне
  if (size.width < 600) {
    await screen('Казино на шестерых', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      await d.click('В казино')
      await d.waitText('Новая игра — только казино')
      await d.click('Новая игра — только казино')
      await d.waitFor('input[aria-label="Имя гостя"]')
      for (const name of GUESTS.slice(0, 6)) {
        await d.type('input[aria-label="Имя гостя"]', name)
        await sleep(100)
        await d.click('Добавить')
        await sleep(100)
      }
      await d.click('Начать')
      await d.waitText('карты раздаёт программа, всё в открытую')
      await d.waitText('участников 6')
      await d.click('Раздать')
      await boardsGoing(d)
      await d.shot('04c-kazino-6', false)
    })
  }

  // Лицо карт (#219): касание в «Виде стола» — образец колоды в этом лице; затем тот же раунд казино в нём —
  // рука места, стол, строка победителя, подсветка и приглушение; остальные столы ещё рубашкой.
  // Перед следующими экранами — снова «Крупное»
  const faces = [
    ['Классическое', '08b-vid-stola-klassicheskoe', '04d-kazino-klassicheskoe'],
    ['Цветное', '08c-vid-stola-cvetnoe', '04e-kazino-cvetnoe'],
  ] as const
  for (const [face, look, shot] of faces) {
    await screen(`Лицо карт «${face}»`, size, async () => {
      await pickFace(d, face)
      await d.waitFor('.deck-sample .playing-card.face-' + (face === 'Цветное' ? 'color' : 'classic'))
      await d.shot(look)
      await d.goto(casino)
      await d.waitFor('.casino-board.open .playing-card.face-' + (face === 'Цветное' ? 'color' : 'classic'))
      await sleep(600) // переворот карт стола
      await d.shot(shot)
    })
  }
  await screen('Лицо карт «Крупное»', size, async () => {
    await pickFace(d, 'Крупное')
    await d.waitFor('.deck-sample .playing-card:not(.face-classic):not(.face-color)')
  })

  await ownBackStep(d)
  await casinoLastStep(d, casino)

  await screen('Справка', size, () => helpStep(d))
}

// «Весь вечер» и «Как в прошлый раз» (#376, Р-134). Казино «Демо: игра идёт» (casino): его незаписанный раунд —
// открыть все столы и записать; «Ещё раунд» — новая раздача (она же «прошлый раз»), открыть, записать, «Весь вечер»;
// замер ряда выбора. Затем «Играть»: на «Казино» — строка и «Как в прошлый раз» (замер кнопок карточек), касание —
// казино-стол той же игры с готовой «Раздать»
async function casinoLastStep(d: Device, casino: string): Promise<void> {
  const size = d.size
  await screen('Казино: весь вечер', size, async () => {
    await d.goto(casino)
    await d.waitText('карты раздаёт программа, всё в открытую')
    await roundRecorded(d)
    await d.click('Ещё раунд')
    await roundRecorded(d)
    await d.click('Весь вечер')
    await d.waitText('Раундов: ')
    await d.waitFor('.summary-scope button[aria-pressed="true"]')
    await choicesFit(d, 'Итог раунда, «Весь вечер»')
    await d.shot('04j-kazino-ves-vecher')
  })
  await screen('Играть: как в прошлый раз', size, async () => {
    await d.goto('#/poker')
    await d.waitText('Как в прошлый раз')
    await d.waitText('участников ')
    await choicesFit(d, 'кнопки карточек «Играть»', '.mode-buttons')
    await d.shot('02-igrat-kazino-proshlyj')
    await d.click('Как в прошлый раз')
    await d.waitText('карты раздаёт программа, всё в открытую')
    await d.waitFor('.casino-dock button.primary:not([disabled])')
    await d.shot('04k-kazino-kak-v-proshlyj')
  })
}

// Раунд казино до конца: столы — «Открыть стол N» / «Открыть сейчас», открыты все — «Записать раунд»;
// конец — «Ещё раунд» на экране (записан или все при своих)
async function roundRecorded(d: Device): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < TIMEOUT * 3) {
    const state = await d.eval<string>(`(() => {
      const buttons = [...document.querySelectorAll('.casino-dock button')].filter((b) => !b.disabled && b.offsetParent !== null)
      const text = (b) => b.innerText.trim()
      if (buttons.some((b) => text(b) === 'Ещё раунд')) return 'готово'
      const next =
        buttons.find((b) => text(b) === 'Записать раунд') ||
        buttons.find((b) => text(b).startsWith('Открыть стол')) ||
        buttons.find((b) => text(b) === 'Открыть сейчас')
      if (next) next.click()
      return next ? text(next) : 'ждём'
    })()`)
    if (state === 'готово') {
      await sleep(400)
      return
    }
    await sleep(state === 'ждём' ? 300 : 700)
  }
  throw new Error('раунд казино не дошёл до «Ещё раунд»')
}

// Раздел справки для снимка: чип группы, строка раздела, его id и имя снимка
type HelpShot = { group: string; title: string; id: string; shot: string }
const HELP_GAME: HelpShot = { group: 'Учёт вечера', title: 'Игра', id: 'game', shot: '06-spravka' }
// #370: последний переведённый раздел — «Свои игры» (подразделы по полям редактора)
const HELP_OWN: HelpShot = { group: 'Покер: игры', title: 'Свои игры', id: 'own-games', shot: '06-spravka-svoi-igry' }

// Справка (Р-131): касание чипа группы (сначала «Учёт вечера»), затем строки раздела («Игра») — раздел открыт (что
// это, шаги, «Пример»), первая строка подробностей раскрыта; снимок страницы целиком. Перед снимком — замер helpFits
async function helpStep(d: Device, at: HelpShot = HELP_GAME): Promise<void> {
  await d.goto('#/help')
  await d.waitFor('.help-chips a[aria-current]')
  await d.click(at.group)
  await d.waitFor('.help-row[aria-current]')
  await d.click(at.title)
  await d.waitFor(`a.help-row[href="#/help/${at.id}"][aria-current]`)
  await d.waitText('Пример')
  const opened = await d.eval<string>(`(() => {
    const more = document.querySelector('.help-section details.help-more')
    if (!more) return ''
    more.open = true
    return more.querySelector('summary').innerText.trim()
  })()`)
  if (!opened) throw new Error(`в разделе «${at.title}» нет подробностей`)
  console.log(`  раздел «${at.title}», раскрыта строка «${opened}»`)
  await helpFits(d)
  await d.shot(at.shot)
}

// Замер справки (Р-131): шесть чипов, открыт один; чипы, строки разделов и строки подробностей — надпись внутри,
// не за краем окна, от 44 px; карточка раздела не шире себя; прокрутки вбок нет. На телефоне — на 320, 360, 390
// и 768 px, на широком — на своей ширине; иначе сбой с текстом и шириной окна
async function helpFits(d: Device): Promise<void> {
  const widths = d.size.width < 600 ? CHOICE_WIDTHS : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const chips = [...document.querySelectorAll('.help-chip')]
      if (chips.length !== 6) bad.push('чипов ' + chips.length + ', нужно 6')
      if (chips.filter((c) => c.hasAttribute('aria-current')).length !== 1) bad.push('открыт не один чип')
      const items = [...document.querySelectorAll('.help-chip, .help-row, .help-more > summary')].filter((el) => el.offsetParent !== null)
      for (const el of items) {
        const label = el.innerText.trim().replace(/\\s+/g, ' ')
        const box = el.getBoundingClientRect()
        if (el.scrollWidth > el.clientWidth) bad.push('«' + label + '» вылезает: ' + el.scrollWidth + ' из ' + el.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push('«' + label + '» за краем окна')
        if (box.height < 44) bad.push('«' + label + '» ниже 44 px: ' + Math.round(box.height))
      }
      const card = document.querySelector('.help-section')
      if (!card) bad.push('нет открытого раздела')
      else if (card.scrollWidth > card.clientWidth) bad.push('раздел шире карточки: ' + card.scrollWidth + ' из ' + card.clientWidth + ' px')
      const side = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (side > 0) bad.push('прокрутка вбок: ' + side + ' px')
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  справка: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`справка не по содержимому:\n${bad.join('\n')}`)
}

// npm run shots -- help (или spravka): только справка (Р-131), раздел «Свои игры» (#370), телефон и широкое окно,
// в трёх гаммах
async function helpOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    for (const theme of ['night', 'club', 'day'] as const) {
      console.log(`Справка, ${theme}, ${size.width} × ${size.height}`)
      const d = await Device.open(cdp, size, theme === 'night' ? '' : `${theme}-`)
      if (theme !== 'night') {
        await openSettings(d)
        await pickTheme(d, theme)
      }
      await screen('Справка', size, () => helpStep(d, HELP_OWN))
    }
  }
}

// Имена у мест казино на телефоне (#254): новая игра «только казино» из четырёх гостей с именами 8–12 букв, холдем
// и омаха, на 360 и 390 px; снимок — первый экран. Замер: у каждого имени — шрифт, ширина текста и места; имя
// с многоточием (текст шире места) — сбой. npm run shots -- imena — только этот шаг
const LONG_GUESTS = ['Константин', 'Александра', 'Владислав', 'Станислава'] // выдуманные гости
const NAME_SIZES: Size[] = [
  { name: '360', width: 360, height: 780 },
  { name: '390', width: 390, height: 844 },
]

async function namesOnly(cdp: Cdp): Promise<void> {
  for (const size of NAME_SIZES) {
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    for (const [kind, file] of [
      ['Холдем', '04f-kazino-imena-holdem'],
      ['Омаха', '04g-kazino-imena-omaha'],
    ] as const) {
      await screen(`Казино: имена, ${kind}`, size, async () => {
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.click('В казино')
        await d.waitText('Новая игра — только казино')
        await d.click('Новая игра — только казино')
        await d.waitFor('input[aria-label="Имя гостя"]')
        for (const name of LONG_GUESTS) {
          await d.type('input[aria-label="Имя гостя"]', name)
          await sleep(100)
          await d.click('Добавить')
          await sleep(100)
        }
        await d.click('Начать')
        await d.waitText('карты раздаёт программа, всё в открытую')
        await d.waitText(`участников ${LONG_GUESTS.length}`)
        // Вариант — в свёрнутых настройках: раскрыть, выбрать, свернуть
        await d.eval(`(document.querySelector('.casino-fold').click(), true)`)
        await d.waitText('Вариант')
        await d.click(kind)
        await sleep(100)
        await d.eval(`(document.querySelector('.casino-fold[aria-expanded="true"]')?.click(), true)`)
        await sleep(100)
        await d.click('Раздать')
        await boardsGoing(d)
        await d.fontsLoaded()
        await d.shot(file, false)
        await namesFit(d)
      })
    }
  }
}

// Имена у мест казино (#254): шрифт, ширина текста (в долях шрифта) и места; текст шире места — сбой
async function namesFit(d: Device): Promise<void> {
  const r = await d.eval<{ name: string; font: number; text: number; box: number; em: number }[]>(`(() => {
    return [...document.querySelectorAll('.casino-seat .seat-name')].map((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const text = range.getBoundingClientRect().width
      const font = parseFloat(getComputedStyle(el).fontSize)
      const r2 = (x) => Math.round(x * 100) / 100
      return { name: el.textContent, font: r2(font), text: r2(text), box: r2(el.getBoundingClientRect().width), em: r2(text / font) }
    })
  })()`)
  for (const s of r) console.log(`  имя «${s.name}»: шрифт ${s.font} px, текст ${s.text} px (${s.em} em), место ${s.box} px`)
  const cut = r.filter((s) => s.text > s.box + 0.01)
  if (cut.length > 0) throw new Error(`имена с многоточием: ${cut.map((s) => s.name).join(', ')}`)
}

// Своя рубашка (#220): «Вид стола» → картинка в поле выбора файла (фишка-иконка, PNG 512 px) → выбрана «Своя»
// с образцом; затем новое казино до «Раздать» — места и столы её рубашкой. Потом «Удалить свою рубашку», и дальше
// сценарий идёт со встроенной. npm run shots -- rubashka — только этот шаг
async function ownBackStep(d: Device): Promise<void> {
  const size = d.size
  await screen('Своя рубашка', size, async () => {
    await openSettings(d, 'Покер онлайн и стол')
    await d.waitText('Выбрать вид стола')
    await d.click('Выбрать вид стола')
    await d.waitText('Своя картинка…')
    await d.setFile('input[type="file"]', ownBackPicture)
    await d.waitText('Удалить свою рубашку')
    await d.waitFor('button[aria-pressed="true"] .look-back.back-own')
    const saved = await d.eval<string>(`localStorage.getItem('fishki.poker.ownBack') || ''`)
    const kb = (Math.round((saved.length * 3) / 4 / 100) / 10).toString().replace('.', ',')
    console.log(`  своя рубашка: ${saved.slice(5, saved.indexOf(';'))}, ${saved.length} знаков (≈ ${kb} КБ)`)
    await choicesFit(d, 'Вид стола, своя рубашка')
    await d.shot('08d-vid-stola-svoya-rubashka')

    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('В казино')
    await d.waitText('Новая игра — только казино')
    await d.click('Новая игра — только казино')
    await d.waitFor('input[aria-label="Имя гостя"]')
    for (const name of GUESTS.slice(0, 4)) {
      await d.type('input[aria-label="Имя гостя"]', name)
      await sleep(100)
      await d.click('Добавить')
      await sleep(100)
    }
    await d.click('Начать')
    await d.waitText('карты раздаёт программа, всё в открытую')
    await d.waitFor('.back-own .playing-card.back')
    await d.shot('04f-kazino-svoya-rubashka')

    await openSettings(d, 'Покер онлайн и стол')
    await d.waitText('Выбрать вид стола')
    await d.click('Выбрать вид стола')
    await d.waitText('Удалить свою рубашку')
    await d.click('Удалить свою рубашку')
    await waitGone(d, 'Удалить свою рубашку')
  })
}

async function ownBackOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES) {
    console.log(`Своя рубашка, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await ownBackStep(d)
  }
}

// «Настройки» → «Вид стола» → «Лицо карт»: выбрать касанием
async function pickFace(d: Device, face: string): Promise<void> {
  await openSettings(d, 'Покер онлайн и стол')
  await d.waitText('Выбрать вид стола')
  await d.click('Выбрать вид стола')
  await d.waitText('Лицо карт')
  await d.click(face)
}

// Стол на одном телефоне на 10 гостей (выдуманные имена): раздача началась, ход — у первого, панель хода с ползунком
async function localTable(d: Device): Promise<void> {
  await d.goto('#/poker')
  await d.waitText('Войти по ссылке')
  await d.click('Открыть стол')
  await d.waitText('Ведущий ходит за каждого')
  for (const name of GUESTS) {
    await d.type('input[aria-label="Имя гостя"]', name)
    await sleep(100)
    await d.click('Добавить')
    await sleep(100)
  }
  await d.waitText(`За столом: ${GUESTS.length}`)
  await d.click('Начать')
  await d.waitText('Удалить стол')
  await d.click('Начать раздачу')
  await d.waitFor('.dock.actions')
  await sleep(1500) // раздача долетела
}

// Страддл (#222, #377): стол на этом телефоне на 4 гостей — форма со страддлом «По желанию» и отмеченным «Рестраддлом»
// (#378; 09c, ряд из трёх кнопок — замер choicesFit; перед «Начать» галочка снята), затем ведущий отмечает «Страддл в мою раздачу UTG» у всех в карточках игроков: первая раздача (09d)
// — у UTG 2 ББ, над столом «· страддл …», ход — у следующего после него; все пас, банк — ему; вторая (09e) — страддл
// у следующего UTG. Своё хранилище; npm run shots -- straddl — только он, на всех трёх размерах
async function straddleStep(cdp: Cdp, size: Size): Promise<void> {
  console.log(`Страддл, ${size.width} × ${size.height}`)
  await screen('Страддл', size, async () => {
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('Открыть стол')
    await d.waitText('Ведущий ходит за каждого')
    for (const name of GUESTS.slice(0, 4)) {
      await d.type('input[aria-label="Имя гостя"]', name)
      await sleep(100)
      await d.click('Добавить')
      await sleep(100)
    }
    await d.waitText('За столом: 4')
    await d.click('По желанию')
    await d.waitText('Кто хочет — отмечает')
    await choicesFit(d, 'Страддл: нет, обязательный, по желанию')
    // Рестраддл (#378): галочка под выбором страддла — на снимке формы отмечена; раздачи этого шага — без неё
    await d.click('Рестраддл')
    await waitChecked(d, 'Рестраддл', true)
    await d.eval(`([...document.querySelectorAll('button[aria-pressed]')].find((b) => b.innerText.trim() === 'По желанию')?.scrollIntoView({ block: 'center' }), true)`)
    await d.shot('09c-straddl-forma', false)
    await d.click('Рестраддл')
    await waitChecked(d, 'Рестраддл', false)
    await d.click('Начать')
    await d.waitText('Удалить стол')
    // Ведущий — в карточке каждого игрока «Страддл в мою раздачу UTG»
    for (const name of GUESTS.slice(0, 4)) {
      const opened = await d.eval<boolean>(`(() => {
        const b = [...document.querySelectorAll('.player-toggle')].find((x) => x.innerText.trim().startsWith(${JSON.stringify(name)}))
        if (!b) return false
        if (b.getAttribute('aria-expanded') !== 'true') b.click()
        return true
      })()`)
      if (!opened) throw new Error(`нет карточки игрока «${name}»`)
      await sleep(200)
      await d.click('Страддл в мою раздачу UTG')
      await d.waitText('где игрок UTG')
    }
    const pressed = await d.eval<number>(`[...document.querySelectorAll('button[aria-pressed="true"]')].filter((b) => b.innerText.trim() === 'Страддл в мою раздачу UTG').length`)
    if (pressed !== 1) throw new Error(`в открытой карточке нажатых «Страддл в мою раздачу UTG» — ${pressed}, а не одна`)
    await d.click('Начать раздачу')
    await d.waitFor('.dock.actions')
    await d.waitText('· страддл')
    await sleep(1500) // раздача долетела
    await d.tableShot('09d-straddl-razdacha')
    // Все пас — банк страддлу; между раздачами у «по желанию» над столом страддла нет; вторая раздача — страддл
    // у следующего UTG (его отметка ждала)
    for (let i = 0; i < 6 && (await d.eval<boolean>(`!!document.querySelector('.dock.actions')`)); i++) {
      await d.click('Пас')
      await sleep(300)
    }
    await d.waitText('Раздать банки')
    await d.click('Раздать банки')
    await d.waitText('Начать раздачу')
    await waitGone(d, '· страддл')
    await d.click('Начать раздачу')
    await d.waitFor('.dock.actions')
    await d.waitText('· страддл')
    await sleep(1500) // раздача долетела
    await d.tableShot('09e-straddl-po-zhelaniyu')
  })
}

// Галочка с подписью label (начало текста) отмечена (on) или снята — ждать, пока так
async function waitChecked(d: Device, label: string, on: boolean): Promise<void> {
  for (let i = 0; i < 25; i++) {
    const checked = await d.eval<boolean | null>(`(() => {
      const l = [...document.querySelectorAll('label')].find((x) => x.innerText.trim().startsWith(${JSON.stringify(label)}))
      const box = l && l.querySelector('input[type="checkbox"]')
      return box ? box.checked : null
    })()`)
    if (checked === null) throw new Error(`нет галочки «${label}»`)
    if (checked === on) return
    await sleep(200)
  }
  throw new Error(`галочка «${label}» не ${on ? 'отметилась' : 'снялась'}`)
}

// Рестраддл (#378): стол на этом телефоне на 6 гостей, страддл «По желанию» с «Рестраддлом», ведущий отмечает всех —
// первая раздача (09f): цепочка до кнопки 20 → 40 → 80 → 160, над столом — вся. Замер строки над столом: не шире
// своего блока и окна, не больше двух строк. npm run shots -- straddl — вместе со страддлом
async function restraddleStep(cdp: Cdp, size: Size): Promise<void> {
  console.log(`Рестраддл, ${size.width} × ${size.height}`)
  await screen('Рестраддл', size, async () => {
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('Открыть стол')
    await d.waitText('Ведущий ходит за каждого')
    const guests = GUESTS.slice(0, 6)
    for (const name of guests) {
      await d.type('input[aria-label="Имя гостя"]', name)
      await sleep(100)
      await d.click('Добавить')
      await sleep(100)
    }
    await d.waitText('За столом: 6')
    await d.click('По желанию')
    await d.waitText('Кто хочет — отмечает')
    await d.click('Рестраддл')
    await waitChecked(d, 'Рестраддл', true)
    await d.click('Начать')
    await d.waitText('Удалить стол')
    for (const name of guests) {
      const opened = await d.eval<boolean>(`(() => {
        const b = [...document.querySelectorAll('.player-toggle')].find((x) => x.innerText.trim().startsWith(${JSON.stringify(name)}))
        if (!b) return false
        if (b.getAttribute('aria-expanded') !== 'true') b.click()
        return true
      })()`)
      if (!opened) throw new Error(`нет карточки игрока «${name}»`)
      await sleep(200)
      await d.click('Страддл в мою раздачу UTG')
      await d.waitText('если перед игроком страддл')
    }
    await d.click('Начать раздачу')
    await d.waitFor('.dock.actions')
    await d.waitText('· страддл')
    await sleep(1500) // раздача долетела
    const line = await d.eval<{ text: string; lines: number; wide: boolean; out: boolean; page: number }>(`(() => {
      const el = document.querySelector('.table-info')
      const box = el.getBoundingClientRect()
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 1.2 * parseFloat(getComputedStyle(el).fontSize)
      const pad = parseFloat(getComputedStyle(el).paddingTop) + parseFloat(getComputedStyle(el).paddingBottom)
      return {
        text: el.innerText.trim(),
        lines: Math.round((box.height - pad) / lh),
        wide: el.scrollWidth > el.clientWidth,
        out: box.left < -0.5 || box.right > innerWidth + 0.5,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })()`)
    console.log(`  строка над столом: «${line.text}» — строк ${line.lines}`)
    if ((line.text.match(/→/g) ?? []).length !== 3) throw new Error(`над столом не цепочка из четырёх звеньев: «${line.text}»`)
    if (line.wide || line.out) throw new Error(`строка над столом вылезает: «${line.text}»`)
    if (line.lines > 2) throw new Error(`строка над столом — ${line.lines} строки: «${line.text}»`)
    if (line.page > 0) throw new Error(`прокрутка вбок: ${line.page} px`)
    await d.tableShot('09f-restraddl')
  })
}

// Поздняя регистрация турнира (#312): на столе на этом телефоне — галочка в форме «Турнир», затем идущий турнир:
// под столом «Регистрация — до конца уровня 1», внизу — «Посадить игрока»
async function lateRegStep(cdp: Cdp, size: Size): Promise<void> {
  console.log(`Поздняя регистрация, ${size.width} × ${size.height}`)
  await screen('Поздняя регистрация', size, async () => {
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('Открыть стол')
    await d.waitText('Ведущий ходит за каждого')
    for (const name of GUESTS.slice(0, 2)) {
      await d.type('input[aria-label="Имя гостя"]', name)
      await sleep(100)
      await d.click('Добавить')
      await sleep(100)
    }
    await d.waitText('За столом: 2')
    await d.click('Турнир')
    await d.waitText('Поздняя регистрация')
    await d.click('Поздняя регистрация')
    await d.waitText('До конца уровня (1–')
    await d.shot('09m-pozdnyaya-forma')
    await d.click('Начать')
    await d.waitText('Удалить стол')
    await d.click('Начать турнир')
    await d.waitText('Регистрация — до конца уровня 1')
    await d.waitText('Посадить игрока')
    // Карточка турнира — под столом: прокрутить к ней, снимок — экран телефона
    await d.eval<boolean>(`(() => { document.querySelector('section.tournament')?.scrollIntoView({ block: 'start' }); return true })()`)
    await d.shot('09n-pozdnyaya-stol', false)
  })
}

// npm run shots -- pereryv (#357): перерыв по расписанию турнира. На телефоне — форма «Турнир» стола на этом телефоне
// с галочкой «Перерыв по расписанию» и полями (09o). Стол на этом телефоне в перерыве: ждать 10 минут игры сценарию
// нельзя — стол собирают правила стола (как у «Правил»): турнир начат 31 минуту назад, каждые 30 минут — перерыв на 5,
// срок подошёл минуту назад (breakTick). Снимки — стол с «Продолжить» и «+5 минут» внизу (09p) и карточка турнира
// с «Перерыв до …» и полосой (09q), на 390 и 1366; замер — ряд «Продолжить» / «+5 минут» в одну строку
async function breakOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Перерыв по расписанию, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await screen('Перерыв по расписанию', size, async () => {
      await d.goto('#/poker')
      await d.waitText('Войти по ссылке')
      if (size.width < 600) {
        await d.click('Открыть стол')
        await d.waitText('Ведущий ходит за каждого')
        for (const name of GUESTS.slice(0, 2)) {
          await d.type('input[aria-label="Имя гостя"]', name)
          await sleep(100)
          await d.click('Добавить')
          await sleep(100)
        }
        await d.waitText('За столом: 2')
        await d.click('Турнир')
        await d.waitText('Перерыв по расписанию')
        await d.click('Перерыв по расписанию')
        await d.waitText('Каждые, мин игры')
        await d.eval<boolean>(`(() => { [...document.querySelectorAll('label.check')].find((l) => l.innerText.startsWith('Перерыв по расписанию'))?.scrollIntoView({ block: 'center' }); return true })()`)
        await d.shot('09o-pereryv-forma', false)
      }
      const text = await breakTable()
      await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
      await d.goto('#/poker/local')
      await d.reload()
      await d.waitText('Перерыв до')
      await d.waitText('+5 минут')
      await breakDockFits(d)
      await d.tableShot('09p-pereryv-stol')
      await d.eval<boolean>(`(() => { document.querySelector('section.tournament')?.scrollIntoView({ block: 'start' }); return true })()`)
      await d.shot('09q-pereryv-karta', false)
    })
  }
}

// Ряд ведущего «Продолжить» / «+5 минут» (#357): обе кнопки в одну строку, надписи внутри, не за краем окна,
// от 44 px и одной высоты, прокрутки вбок нет. На телефоне — на 320, 360 и 390 px; иначе сбой с шириной окна
async function breakDockFits(d: Device): Promise<void> {
  const widths = d.size.width < 600 ? CHOICE_WIDTHS.filter((w) => w < 600) : [d.size.width]
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const row = [...document.querySelectorAll('.dock-row')].find((el) => el.innerText.includes('+5 минут'))
      if (!row) return ['нет ряда с «+5 минут»']
      const all = [...row.children].filter((b) => b.tagName === 'BUTTON' && b.offsetParent !== null)
      const labels = all.map((b) => b.innerText.trim())
      if (!labels.includes('Продолжить') || !labels.includes('+5 минут')) bad.push('в ряду: ' + labels.join(' / '))
      const boxes = all.map((b) => b.getBoundingClientRect())
      all.forEach((b, i) => {
        const box = boxes[i]
        if (b.scrollWidth > b.clientWidth) bad.push('«' + labels[i] + '» вылезает: ' + b.scrollWidth + ' из ' + b.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push('«' + labels[i] + '» за краем окна')
        if (box.height < 44) bad.push('«' + labels[i] + '» ниже 44 px: ' + Math.round(box.height))
      })
      if (boxes.length > 1 && Math.max(...boxes.map((b) => b.top)) - Math.min(...boxes.map((b) => b.top)) > 1) bad.push('кнопки не в одну строку')
      if (boxes.length > 1 && Math.max(...boxes.map((b) => b.height)) - Math.min(...boxes.map((b) => b.height)) > 1) bad.push('кнопки разной высоты')
      const side = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (side > 0) bad.push('прокрутка вбок: ' + side + ' px')
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  ряд «Продолжить» / «+5 минут»: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`ряд перерыва не по содержимому:\n${bad.join('\n')}`)
}

// npm run shots -- addon (#358): аддон турнира на 390 px. Форма «Турнир» стола на этом телефоне с галочкой «Аддон»
// и полями (09r); стол на этом телефоне в перерыв по расписанию (тот же, что у «Перерыва», с аддоном 500 ₽ за 2 000
// фишек; одна «Аддон» уже нажата) — строки игроков с «Аддон: Имя — +2 000» (09s) и карточка турнира с «Аддон — сейчас,
// пока перерыв» (09t); замер кнопок аддона — на 320, 360 и 390 px
async function addonOnly(cdp: Cdp): Promise<void> {
  const size = SIZES[0]
  console.log(`Аддон, ${size.width} × ${size.height}`)
  const d = await Device.open(cdp, size)
  await themeOnly(d)
  await screen('Аддон', size, async () => {
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.click('Открыть стол')
    await d.waitText('Ведущий ходит за каждого')
    for (const name of GUESTS.slice(0, 2)) {
      await d.type('input[aria-label="Имя гостя"]', name)
      await sleep(100)
      await d.click('Добавить')
      await sleep(100)
    }
    await d.waitText('За столом: 2')
    await d.click('Турнир')
    await d.waitText('Аддон — разовая докупка в перерыв')
    await d.click('Аддон — разовая докупка в перерыв')
    await d.waitText('Фишек за аддон')
    await d.eval<boolean>(`(() => { [...document.querySelectorAll('label.check')].find((l) => l.innerText.startsWith('Аддон'))?.scrollIntoView({ block: 'center' }); return true })()`)
    await d.shot('09r-addon-forma', false)
    const text = await breakTable({ addon: { price: 500, chips: 2000 } }, ['p1'])
    await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(text)}), true)`)
    await d.goto('#/poker/local')
    await d.reload()
    await d.waitText('Аддон — сейчас, пока перерыв')
    await d.waitText('Аддон: Аня')
    await addonFits(d)
    await d.eval<boolean>(`(() => { [...document.querySelectorAll('button.rebuy')].find((b) => b.innerText.startsWith('Аддон:'))?.closest('ul')?.scrollIntoView({ block: 'center' }); return true })()`)
    await d.shot('09s-addon-stol', false)
    await d.eval<boolean>(`(() => { document.querySelector('section.tournament')?.scrollIntoView({ block: 'start' }); return true })()`)
    await d.shot('09t-addon-karta', false)
  })
}

// Кнопки «Аддон: Имя — +…» (#358) в строках игроков: надпись внутри, не за краем окна, от 44 px, прокрутки вбок нет;
// на 320, 360 и 390 px — иначе сбой с шириной окна
async function addonFits(d: Device): Promise<void> {
  const widths = CHOICE_WIDTHS.filter((w) => w < 600)
  const bad: string[] = []
  for (const width of widths) {
    if (width !== d.size.width) await d.setWidth(width)
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const all = [...document.querySelectorAll('button')].filter((b) => b.innerText.startsWith('Аддон:') && b.offsetParent !== null)
      if (all.length === 0) return ['нет кнопок «Аддон: …»']
      for (const b of all) {
        const box = b.getBoundingClientRect()
        const label = b.innerText.trim()
        if (b.scrollWidth > b.clientWidth) bad.push('«' + label + '» вылезает: ' + b.scrollWidth + ' из ' + b.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push('«' + label + '» за краем окна')
        if (box.height < 44) bad.push('«' + label + '» ниже 44 px: ' + Math.round(box.height))
      }
      const side = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (side > 0) bad.push('прокрутка вбок: ' + side + ' px')
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  if (widths[widths.length - 1] !== d.size.width) await d.setWidth()
  console.log(`  кнопки «Аддон: …»: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`кнопки аддона не по содержимому:\n${bad.join('\n')}`)
}

// npm run shots -- sdelka (#360): сделка турнира. Турнир четверых без ребая и поздней регистрации, призы 40/30/20/10,
// бай-ин 500 ₽: в первой раздаче Гоша пошёл олл-ин, Вера уравняла и взяла банк — Гоша выбыл четвёртым (приз 200 ₽),
// трое делят 1 800 ₽. Комната (я — Борис; соединение подменено, как у «Отойти»), на 390 и 1366: Аня предложила
// сделку — полоса с «Согласен» / «Нет» у меня (09v), замер полосы на 320, 360 и 390; все согласились — карточка
// турнира «Турнир окончен — сделка» (09w). Стол на этом телефоне, на 390: «Сделка за всех» — подтверждение с суммами
// (09x), «Сделка» — «Места и призы» с «· сделка» (09y)
async function dealOnly(cdp: Cdp): Promise<void> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const { DEFAULT_TOURNAMENT } = await load('tournament.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const now = Date.now()
  const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 15, prizes: [40, 30, 20, 10] }
  const build = (settings: Record<string, unknown>, steps: (send: (from: string, body: Record<string, unknown>) => void) => void) => {
    const base = { sb: 10, bb: 20, startingStack: 1000, maxSeats: 6, felt: 'green', format: 'tournament', tournament }
    const created = table.createTable('host', 'Аня', { ...base, ...settings }, now)
    if (!created.ok) throw new Error(created.error)
    let state = created.state
    const send = (from: string, body: Record<string, unknown>) => {
      const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now)
      if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
      state = r.state
    }
    send('me', { type: 'sit', name: 'Борис' })
    send('vera', { type: 'sit', name: 'Вера' })
    send('gosha', { type: 'sit', name: 'Гоша' })
    send('host', { type: 'start' })
    for (let i = 0; i < 12 && state.hand && state.hand.toAct !== -1; i++) {
      const hand = state.hand
      const seat = hand.seats[hand.toAct]
      const facing = seat.bet < hand.currentBet
      const action = seat.id === 'gosha' ? { type: 'allin' } : seat.id === 'vera' ? { type: facing ? 'call' : 'check' } : { type: facing ? 'fold' : 'check' }
      send(seat.id, { type: 'act', action })
    }
    const hand = state.hand
    if (hand) {
      send('host', {
        type: 'award',
        winners: hand.pots.map((p: { eligible: string[] }) => [p.eligible.includes('vera') ? 'vera' : p.eligible[0]]),
      })
    }
    if (!state.tournament?.out.some((b: { playerId: string }) => b.playerId === 'gosha')) throw new Error('Гоша не выбыл')
    steps(send)
    return state
  }
  const room = { cards: 'live', autoStart: 'off' }
  const cases = [
    {
      file: '09v-sdelka-golos',
      title: 'голосование за сделку',
      wait: 'Согласен',
      view: table.viewFor(
        build(room, (send) => send('host', { type: 'dealPropose' })),
        'me',
      ),
    },
    {
      file: '09w-sdelka-itog',
      title: 'итог со сделкой',
      wait: 'Турнир окончен — сделка',
      view: table.viewFor(
        build(room, (send) => {
          send('host', { type: 'dealPropose' })
          send('me', { type: 'dealVote', yes: true })
          send('vera', { type: 'dealVote', yes: true })
        }),
        'me',
      ),
    },
  ]
  for (const size of SIZES.slice(0, 2)) {
    for (const c of cases) {
      console.log(`Сделка, ${c.title}, ${size.width} × ${size.height}`)
      const d = await Device.open(cdp, size)
      await themeOnly(d)
      await screen(`Комната: ${c.title}`, size, async () => {
        await d.goto('#/poker')
        await d.waitText('Войти по ссылке')
        await d.eval(`(localStorage.setItem('fishki.poker.seats', ${JSON.stringify(JSON.stringify({ [SHOW_CODE]: { playerId: 'me', token: 'shots' } }))}), true)`)
        await d.eval(`(${fakeRoomSocket.toString()})(${JSON.stringify(c.view)}), true`)
        await d.goto(`#/poker/${SHOW_CODE}`)
        await d.waitText(c.wait)
        if (c.file === '09v-sdelka-golos') {
          if (size.width < 600) await dealDockFits(d)
        } else {
          await d.eval<boolean>(`(() => { document.querySelector('section.tournament')?.scrollIntoView({ block: 'start' }); return true })()`)
        }
        await d.shot(c.file, false)
      })
    }
  }
  const size = SIZES[0]
  console.log(`Сделка за всех, ${size.width} × ${size.height}`)
  const d = await Device.open(cdp, size)
  await themeOnly(d)
  await screen('Сделка за всех', size, async () => {
    const local = JSON.stringify({ id: 'shots-deal', table: build({}, () => undefined), gameId: null, history: [] })
    await d.goto('#/poker')
    await d.waitText('Войти по ссылке')
    await d.eval(`(localStorage.setItem('fishki.poker.local', ${JSON.stringify(local)}), true)`)
    await d.goto('#/poker/local')
    await d.reload()
    await d.waitText('Сделка за всех')
    await d.click('Сделка за всех')
    await d.waitText('Турнир закончится сейчас')
    await d.eval<boolean>(`(() => { document.querySelector('.deal-ask')?.scrollIntoView({ block: 'center' }); return true })()`)
    await d.shot('09x-sdelka-za-vseh', false)
    await d.click('Сделка')
    await d.waitText('Места и призы')
    await d.eval<boolean>(`(() => { [...document.querySelectorAll('h2')].find((h) => h.innerText === 'Места и призы')?.scrollIntoView({ block: 'start' }); return true })()`)
    await d.shot('09y-sdelka-mesta', false)
  })
}

// Полоса сделки (#360) у участника: «Согласен», «Нет» — одним рядом одной высоты от 44 px, надписи внутри, не за
// краем окна; строки «… предлагает сделку · N с» и «по … каждому из k» на 390 px — каждая в одну строку; прокрутки
// вбок нет. На 320, 360 и 390 px
async function dealDockFits(d: Device): Promise<void> {
  const widths = CHOICE_WIDTHS.filter((w) => w < 600)
  const bad: string[] = []
  for (const width of widths) {
    await d.setWidth(width) // каждый раз: окно своего размера после 360 само на 390 не вернётся
    const r = await d.eval<string[]>(`(() => {
      const bad = []
      const dock = document.querySelector('.deal-dock')
      if (!dock || dock.offsetParent === null) return ['нет полосы сделки']
      for (const title of dock.querySelectorAll('.dock-title, .deal-each')) {
        const lines = Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight))
        if (${width} < 390 || lines <= 1) continue
        title.style.whiteSpace = 'nowrap'
        const need = title.scrollWidth
        title.style.whiteSpace = ''
        bad.push('строка «' + title.innerText + '» — в ' + lines + ' строки: нужно ' + need + ' px, есть ' + title.clientWidth)
      }
      const all = [...dock.querySelectorAll('button')].filter((b) => b.offsetParent !== null)
      if (all.length < 2) bad.push('нет кнопок «Согласен» / «Нет»')
      const tops = new Set(all.map((b) => Math.round(b.getBoundingClientRect().top)))
      const heights = new Set(all.map((b) => Math.round(b.getBoundingClientRect().height)))
      if (tops.size > 1) bad.push('кнопки — не одним рядом')
      if (heights.size > 1) bad.push('кнопки разной высоты: ' + [...heights].join(', '))
      for (const b of all) {
        const box = b.getBoundingClientRect()
        const label = b.innerText.trim()
        if (b.scrollWidth > b.clientWidth) bad.push('«' + label + '» вылезает: ' + b.scrollWidth + ' из ' + b.clientWidth + ' px')
        if (box.right > innerWidth + 0.5 || box.left < -0.5) bad.push('«' + label + '» за краем окна')
        if (box.height < 44) bad.push('«' + label + '» ниже 44 px: ' + Math.round(box.height))
      }
      const side = document.documentElement.scrollWidth - document.documentElement.clientWidth
      if (side > 0) bad.push('прокрутка вбок: ' + side + ' px')
      return bad
    })()`)
    bad.push(...r.map((line) => `${width} px: ${line}`))
  }
  await d.setWidth()
  console.log(`  полоса сделки: замер на ${widths.join(', ')} px`)
  if (bad.length > 0) throw new Error(`полоса сделки не по содержимому:\n${bad.join('\n')}`)
}

// Стол на этом телефоне (LocalTable строкой) в перерыве по расписанию: турнир троих начат 31 минуту назад, уровень —
// 10 минут, каждые 30 минут игры — перерыв на 5; раздача 1 сыграна, перерыв начался минуту назад.
// extra — ещё настройки турнира (аддон, #358); addons — кто уже взял аддон в этот перерыв
async function breakTable(extra: Record<string, unknown> = {}, addons: string[] = []): Promise<string> {
  const load = async (file: string) =>
    (await runnerImport<Record<string, any>>(join(process.cwd(), 'src/poker', file), { configFile: false, logLevel: 'silent' })).module
  const table = await load('table.ts')
  const { DEFAULT_TOURNAMENT } = await load('tournament.ts')
  const { PROTOCOL_VERSION } = await load('protocol.ts')
  const MIN = 60_000
  const t0 = Date.now() - 31 * MIN
  const tournament = { ...DEFAULT_TOURNAMENT, buyIn: 500, levelMinutes: 10, breaks: { every: 30, minutes: 5 }, ...extra }
  const settings = { sb: 10, bb: 20, startingStack: 1000, maxSeats: 6, felt: 'green', format: 'tournament', tournament }
  const created = table.createTable('host', 'Аня', settings, t0)
  if (!created.ok) throw new Error(created.error)
  let state = created.state
  const send = (from: string, body: Record<string, unknown>, now: number) => {
    const r = table.handle(state, from, { v: PROTOCOL_VERSION, ...body }, now)
    if (!r.ok) throw new Error(`${from} ${String(body.type)}: ${r.error}`)
    state = r.state
  }
  ;['Борис', 'Вера'].forEach((name, i) => send(`p${i + 1}`, { type: 'sit', name }, t0))
  send('host', { type: 'start' }, t0)
  for (let i = 0; i < 5 && state.hand && state.hand.toAct !== -1; i++) {
    send(state.hand.seats[state.hand.toAct].id, { type: 'act', action: { type: 'fold' } }, t0 + MIN)
  }
  if (state.hand) send('host', { type: 'award', winners: state.hand.pots.map((p: { eligible: string[] }) => [p.eligible[0]]) }, t0 + MIN)
  const paused = table.breakTick(state, t0 + 30 * MIN)
  if (!paused?.tournament?.breakUntil) throw new Error('перерыв по расписанию не начался')
  state = paused
  for (const id of addons) send(id, { type: 'tournamentAddon' }, t0 + 30 * MIN)
  return JSON.stringify({ id: 'shots-break', table: state, gameId: null, history: [] })
}

// История раздач (#239): стол с ботами на «Перерыве» после раздачи, где я сбросил, — список за столом
// (строка: мои карты, позиция, итог, борд), затем тот же вечер в «Прошлых вечерах»: итог вечера (#242) и список,
// раздача, где я сбросил (сверху — последняя), и она же «Текстом»; в конце — карточка «Прошлые вечера» в «Настройках»
async function historyStep(d: Device): Promise<void> {
  await screen('История раздач', d.size, async () => {
    await d.click('История раздач')
    await d.waitFor('.history-hand .history-pos')
    await d.shot('03g-istoriya-razdach', false)
  })
  // Вечер «Против ботов» в «Прошлых вечерах»: открыть; hand — и последнюю раздачу (сверху)
  async function openEvening(hand: boolean): Promise<void> {
    await d.goto('#/poker')
    await d.waitText('Прошлые вечера')
    const opened = await d.eval<boolean>(`(() => {
      const el = [...document.querySelectorAll('button.history-item')].find((b) => b.innerText.includes('Против ботов'))
      if (!el) return false
      el.click()
      return true
    })()`)
    if (!opened) throw new Error('нет вечера «Против ботов» в «Прошлых вечерах»')
    await d.waitFor('.history-hand .history-pos')
    if (!hand) return
    await d.eval(`document.querySelector('.history-hand').click()`)
    await d.waitText('Вам сдано')
    await d.waitText('Ваш итог за раздачу')
  }
  await screen('Прошлые вечера: раздача', d.size, async () => {
    await d.goto('#/poker')
    await d.waitText('Прошлые вечера')
    await d.shot('03h0-proshlye-vechera') // #242: строка вечера — с моим итогом
    await openEvening(false)
    await d.shot('03h-proshlye-vechera-spisok')
    // #294: «Отбор» раскрыт, сортировка «Старые» — над списком «Найдено N из M» и «Сбросить»; затем свёрнут
    await d.click('Отбор')
    await d.waitText('Сортировка')
    await d.click('Старые')
    await d.waitText('Найдено')
    await d.waitText('Префлоп')
    await choicesFit(d, '«Отбор»', '.history-pick-body .amounts')
    await d.shot('03h1-istoriya-otbor')
    await d.click('Отбор')
    await d.eval(`document.querySelector('.history-hand').click()`)
    await d.waitText('Вам сдано')
    await d.waitText('Ваш итог за раздачу')
    await d.shot('03i-razdacha-pas')
    // #221: «В калькулятор» — тренажёр с моими картами, бордом и сторонами соперников
    await d.click('В калькулятор')
    await d.waitText('Добавить сторону')
    await d.waitFor('.trainer-side .card-slots .playing-card')
    await waitGone(d, 'Считаем…')
    await d.shot('03i2-razdacha-v-kalkulyator')
    await openEvening(true)
    await d.click('Текстом')
    await d.waitText('*** HOLE CARDS ***')
    await d.shot('03j-razdacha-tekstom')
  })
  // #242: «Итог вечера» над списком раздач — в 03h; здесь — удаление пачкой в «Настройках», «Копия данных»
  await screen('Настройки: прошлые вечера', d.size, async () => {
    await openSettings(d, 'Копия данных')
    await d.waitText('Удалить вечера против ботов (')
    await d.eval(`(() => {
      const b = [...document.querySelectorAll('button')].find((e) => e.innerText.startsWith('Удалить вечера против ботов'))
      b.closest('.card').scrollIntoView({ block: 'center' })
      return true
    })()`)
    await d.shot('03k-nastroyki-proshlye-vechera', false)
  })
}

// npm run shots -- history: только история раздач (#239) — стол с ботами до паса и «Доиграть сразу», на телефоне и ноутбуке
async function historyOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`История раздач, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов', size, async () => {
      await botsTable(d, 3)
      await foldUntilPlayOn(d)
      await d.click('Доиграть сразу')
      await d.waitText('Новая раздача через')
      await d.click('Перерыв')
      await d.waitText('Продолжить')
    })
    await historyStep(d)
  }
}

// npm run shots -- hud: карточка HUD за столом с ботами — «Боты читают: …» (#240) и десять чисел (#241),
// на телефоне и ноутбуке.
// После первой раздачи у всех одна раздача: бот — «как подписан», я — «как среднего игрока»; затем в памяти
// стола у первого бота раздач 45 («первое чтение»), у второго — 120 («твёрдое»), страница перезагружается
async function hudOnly(cdp: Cdp): Promise<void> {
  // Строка HUD места seat; hands — у кого столько раздач («… · 45»)
  const openHud = async (d: Device, seat: string, hands?: number) => {
    const done = await d.eval<boolean>(`(() => {
      const all = [...document.querySelectorAll(${JSON.stringify(`${seat} button.seat-hud`)})]
      const el = ${hands === undefined ? 'all[0]' : `all.find((b) => b.innerText.trim().endsWith(' ${hands}'))`}
      if (!el) return false
      el.click()
      return true
    })()`)
    if (!done) throw new Error(`нет строки HUD у места ${seat}${hands === undefined ? '' : ` с ${hands} раздачами`}`)
    await d.waitText('Боты читают')
  }
  const closeHud = (d: Device) => d.eval(`(document.querySelector('.hud-pop button')?.click(), true)`)
  for (const size of SIZES.slice(0, 2)) {
    console.log(`HUD за столом с ботами, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов, HUD', size, async () => {
      await botsTable(d, 3)
      await foldUntilPlayOn(d)
      await d.click('Доиграть сразу')
      await d.waitText('Новая раздача через')
      await d.click('Перерыв')
      await d.waitText('Продолжить')
      await openHud(d, '.seat:not(.me)')
      await d.shot('11a-hud-bot-kak-podpisan')
      await closeHud(d)
      await openHud(d, '.seat.me')
      await d.shot('11b-hud-ya-kak-srednego')
      await closeHud(d)
      await d.eval(`(() => {
        const bt = JSON.parse(localStorage.getItem('fishki.poker.bots'))
        const bots = bt.table.players.filter((p) => p.id !== bt.meId)
        bt.table.hud[bots[0].id].hands = 45
        // Второму — и числа #241: 3-бет 10 %, фолд на 3-бет 60 %, WTSD 28 %, W$SD 57 %, bb/100 +12,5
        Object.assign(bt.table.hud[bots[1].id], {
          hands: 120, threeBetChances: 40, threeBets: 4, foldTo3BetChances: 10, foldsTo3Bet: 6,
          flops: 50, showdowns: 14, showdownWins: 8, netHands: 120, net: 1500,
        })
        localStorage.setItem('fishki.poker.bots', JSON.stringify(bt))
        return true
      })()`)
      await d.reload()
      await d.waitText('Продолжить')
      await sleep(1500)
      for (const [hands, label, file] of [
        [45, 'первое чтение', '11c-hud-pervoe-chtenie'],
        [120, 'твёрдое', '11d-hud-tvyordoe'],
      ] as const) {
        await openHud(d, '.seat:not(.me)', hands)
        await d.waitText(`Боты читают: ${label}`)
        await d.shot(file)
        await closeHud(d)
      }
    })
  }
}

// npm run shots -- gear: «⚙ Стол» за столом с ботами (#243) — в мой ход, посреди раздачи, на телефоне и ноутбуке,
// в «Ночи» и «Дне»: верх карточки («Мой вид стола») и она же, пролистанная к «Этот стол»
async function gearOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    for (const theme of ['night', 'day'] as const) {
      console.log(`«⚙ Стол», ${theme}, ${size.width} × ${size.height}`)
      const d = await Device.open(cdp, size, theme === 'night' ? '' : `${theme}-`)
      if (theme !== 'night') {
        await openSettings(d)
        await pickTheme(d, theme)
      }
      await screen('Против ботов, ⚙ Стол', size, async () => {
        await botsTable(d, 3)
        await d.click('⚙ Стол')
        await d.waitText('Этот стол')
        await d.waitText('Меняется между раздачами')
        await d.shot('13a-gear-stol', false)
        await d.eval(`(() => {
          const h = [...document.querySelectorAll('.gear-pop h3')].find((e) => e.innerText.trim() === 'Этот стол')
          h.scrollIntoView({ block: 'start' })
          return true
        })()`)
        await d.shot('13b-gear-etot-stol', false)
        // «Готово» закрывает, стол на месте
        await d.click('Готово')
        await waitGone(d, 'Этот стол')
      })
    }
  }
}

// Аватарки у мест (#298): у каждого места — одна, не выше строки имени (иначе места выросли бы и карты сдвинулись)
async function avatarsFit(d: Device, shown: boolean): Promise<void> {
  const r = await d.eval<{ seats: number; avatars: number; bad: string[] }>(`(() => {
    const seats = [...document.querySelectorAll('.spots .seat:not(.free)')]
    const bad = []
    let avatars = 0
    for (const s of seats) {
      const a = s.querySelectorAll('.seat-avatar')
      avatars += a.length
      const name = s.querySelector('.seat-name')
      if (a.length === 1 && name && a[0].getBoundingClientRect().height > name.getBoundingClientRect().height + 0.5) {
        bad.push(name.textContent.trim() + ': аватарка ' + Math.round(a[0].getBoundingClientRect().height) + ' px, имя ' + Math.round(name.getBoundingClientRect().height) + ' px')
      }
    }
    return { seats: seats.length, avatars, bad }
  })()`)
  const want = shown ? r.seats : 0
  console.log(`  аватарки: ${r.avatars} у ${r.seats} мест`)
  if (r.seats === 0 || r.avatars !== want) throw new Error(`аватарок ${r.avatars}, а нужно ${want} (мест ${r.seats})`)
  if (r.bad.length > 0) throw new Error(`аватарка выше строки имени: ${r.bad.join('; ')}`)
}

// npm run shots -- avatarki: аватарки за столом (#298). Телефон, «Ночь»: «Аватарка» в «Моём виде стола» со своей
// картинкой (14b), затем стол с ботами — у меня своя, у ботов — по умолчанию (14a); «Клуб» и «День» — тот же стол
// с рисунками по умолчанию; ноутбук — стол (14a) и он же после «⚙ Стол» → «Аватарки: не показывать» (14c)
async function avatarsOnly(cdp: Cdp): Promise<void> {
  const phone = SIZES[0]
  for (const theme of ['night', 'club', 'day'] as const) {
    console.log(`Аватарки, ${theme}, ${phone.width} × ${phone.height}`)
    const d = await Device.open(cdp, phone, theme === 'night' ? '' : `${theme}-`)
    if (theme !== 'night') {
      await openSettings(d)
      await pickTheme(d, theme)
    }
    if (theme === 'night') {
      await screen('Мой вид стола, аватарка', phone, async () => {
        await openSettings(d, 'Покер онлайн и стол')
        await d.waitText('Выбрать вид стола')
        await d.click('Выбрать вид стола')
        await d.waitText('Аватарка')
        await d.setFile('input[aria-label="Картинка для своей аватарки"]', ownBackPicture)
        await d.waitText('Удалить свою аватарку')
        await d.waitFor('button[aria-pressed="true"] img.look-avatar')
        const saved = await d.eval<string>(`localStorage.getItem('fishki.poker.avatar') || ''`)
        console.log(`  своя аватарка: ${saved.slice(5, saved.indexOf(';'))}, ${saved.length} знаков`)
        await choicesFit(d, 'Мой вид стола, аватарка')
        await d.eval(`(() => {
          const l = [...document.querySelectorAll('legend')].find((e) => e.innerText.trim() === 'Аватарка')
          l.closest('fieldset').scrollIntoView({ block: 'start' })
          return true
        })()`)
        await d.shot('14b-avatarka-vybor', false)
      })
    }
    await screen('Против ботов, аватарки', phone, async () => {
      await botsTable(d, 5)
      await d.waitFor('.seat .seat-avatar')
      await avatarsFit(d, true)
      await d.tableShot('14a-avatarki-stol')
    })
  }
  const wide = SIZES[1]
  console.log(`Аватарки, ${wide.width} × ${wide.height}`)
  const d = await Device.open(cdp, wide)
  await screen('Против ботов, аватарки', wide, async () => {
    await botsTable(d, 5)
    await d.waitFor('.seat .seat-avatar')
    await avatarsFit(d, true)
    await d.tableShot('14a-avatarki-stol')
    await d.click('⚙ Стол')
    await d.waitText('Не показывать')
    await d.click('Не показывать')
    await d.click('Готово')
    await waitGone(d, 'Этот стол')
    await avatarsFit(d, false)
    await d.tableShot('14c-avatarki-vyklyucheny')
  })
}

// npm run shots -- smotret: наблюдение за столом с ботами (#244), на телефоне и ноутбуке: в мой ход «⚙ Стол» →
// «Отойти и смотреть» (карточка — уже с «Вернуться за стол»), «Готово»; свою раздачу — «Пас», следующая — без меня
async function watchOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Наблюдение за столом с ботами, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов, наблюдение', size, async () => {
      await botsTable(d, 3)
      await d.click('⚙ Стол')
      await d.waitText('Этот стол')
      await d.click('Отойти и смотреть')
      await d.waitText('Вернуться за стол')
      await d.eval(`(() => {
        const b = [...document.querySelectorAll('.gear-pop button')].find((e) => e.innerText.trim() === 'Вернуться за стол')
        b.scrollIntoView({ block: 'center' })
        return true
      })()`)
      await d.shot('14a-nablyudenie-gear', false)
      await d.click('Готово')
      await waitGone(d, 'Этот стол')
      await watchUntilBotsPlay(d)
      await d.waitText('Вы смотрите: раздачи идут без вас')
      await d.shot('14b-nablyudenie-stol')
      // Под столом — карточка «Стол с ботами» со строкой «Вы смотрите»
      await d.eval(`(() => {
        const h = [...document.querySelectorAll('h2')].find((e) => e.innerText.trim() === 'Стол с ботами')
        h.scrollIntoView({ block: 'center' })
        return true
      })()`)
      await d.shot('14c-nablyudenie-kartochka', false)
    })
  }
}

// npm run shots -- zaranee: ход заранее за столом с ботами (#299), на телефоне и ноутбуке — пока ходят боты,
// внизу «Ждём хода» и флажки, «Колл любой» отмечен
async function preActionsOnly(cdp: Cdp): Promise<void> {
  for (const size of SIZES.slice(0, 2)) {
    console.log(`Ход заранее за столом с ботами, ${size.width} × ${size.height}`)
    const d = await Device.open(cdp, size)
    await screen('Против ботов, ход заранее', size, async () => {
      await botsTable(d, 3)
      await markPreAction(d, 'Колл любой')
      await d.tableShot('15a-zaranee-boty')
    })
  }
}

// Свой ход — «Чек» или «Колл», пока внизу не появятся флажки хода заранее (ходит бот, я в раздаче); тогда — отметить label
async function markPreAction(d: Device, label: string): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < BOTS_TIMEOUT) {
    const state = await d.eval<string>(`(() => {
      const flag = [...document.querySelectorAll('.dock.pre-actions button')].find((b) => b.innerText.trim() === ${JSON.stringify(label)})
      if (flag) {
        flag.click()
        return 'marked'
      }
      const move = [...document.querySelectorAll('.dock.actions button')].find((b) => /^(Чек|Колл)/.test(b.innerText.trim()) && !b.disabled)
      if (move) move.click()
      const start = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Начать раздачу' && !b.disabled)
      if (start) start.click()
      return 'wait'
    })()`)
    if (state === 'marked') return d.waitText(`✓ ${label}`, 2000)
    await sleep(200)
  }
  throw new Error(`за ${BOTS_TIMEOUT / 1000} с не появились флажки хода заранее — нет «${label}»`)
}

// Наблюдение: своя раздача — «Пас» в свой ход, пока внизу не «Вы смотрите · Ждём хода» — раздача без меня
async function watchUntilBotsPlay(d: Device): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < BOTS_TIMEOUT) {
    const state = await d.eval<string>(`(() => {
      if (document.body.innerText.includes('Вы смотрите · Ждём хода')) return 'watch'
      const fold = [...document.querySelectorAll('.dock.actions button')].find((b) => b.innerText.trim() === 'Пас' && !b.disabled)
      if (fold) {
        fold.click()
        return 'fold'
      }
      return 'wait'
    })()`)
    if (state === 'watch') return
    await sleep(300)
  }
  throw new Error(`за ${BOTS_TIMEOUT / 1000} с не пошла раздача без меня — нет «Вы смотрите · Ждём хода»`)
}

// Против ботов с bots ботами (1…5) — с чистого хранилища: форма, «Начать», мой ход
async function botsTable(d: Device, bots: number): Promise<void> {
  await themeOnly(d)
  await d.goto('#/poker')
  await d.waitText('Сесть за стол')
  await d.click('Сесть за стол')
  await d.waitText('Карты ботов открыты')
  await d.click(String(bots))
  await d.click('Начать')
  await d.waitText(`Ботов: ${bots}`)
  await myTurn(d)
}

// «Панель ставок» и «Размер стола» (Р-63) — как их пишут «Настройки», в память устройства; стол читает их
// при открытии — страница перезагружается, ход остаётся
async function tableFit(d: Device, dock: 'medium' | 'large', size: number): Promise<void> {
  await d.eval(`(() => {
    localStorage.setItem('fishki.poker.dockSize', ${JSON.stringify(dock)})
    localStorage.setItem('fishki.poker.tableSize', ${JSON.stringify(String(size))})
    return true
  })()`)
  await d.reload()
  await d.waitFor('.dock.actions')
  await sleep(1500) // стол отрисован, без полёта карт
}

// Места и панель на широком окне (#210) — только 1366 и 1920: в свой ход (ползунок) на 2 места (1 бот),
// 6 (5 ботов) и 10 (стол на телефоне), на 6 и 10 — ещё «Панель ставок: Крупная» при «Размере стола» 100 и 70 %.
// Каждый стол — своё хранилище; на каждом снимке — проверка, что ни одно место не под панелью
async function wideTableStep(cdp: Cdp, size: Size): Promise<void> {
  if (size.width < 1024) return
  console.log(`Места и панель, ${size.width} × ${size.height}`)
  await screen('Против ботов, 2 места', size, async () => {
    const d = await Device.open(cdp, size)
    await botsTable(d, 1)
    await d.tableShot('10a-stol-2-mesta')
  })
  await screen('Против ботов, 6 мест', size, async () => {
    const d = await Device.open(cdp, size)
    await botsTable(d, 5)
    await d.tableShot('10b-stol-6-mest')
    await tableFit(d, 'large', 100)
    await d.tableShot('10c-stol-6-mest-krupnaya-100')
    await tableFit(d, 'large', 70)
    await d.tableShot('10d-stol-6-mest-krupnaya-70')
  })
  await screen('Стол на этом телефоне, 10 мест', size, async () => {
    const d = await Device.open(cdp, size)
    await themeOnly(d)
    await localTable(d)
    await d.tableShot('10e-stol-10-mest')
    await tableFit(d, 'large', 100)
    await d.tableShot('10f-stol-10-mest-krupnaya-100')
    await tableFit(d, 'large', 70)
    await d.tableShot('10g-stol-10-mest-krupnaya-70')
  })
}

// Против ботов: ждать моей очереди — панель хода внизу. Между раздачами — «Начать раздачу»,
// если следующая не началась сама; очередь пришла — ещё раз проверить после анимации раздачи
async function myTurn(d: Device): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < BOTS_TIMEOUT) {
    const state = await d.eval<string>(`(() => {
      if (document.querySelector('.dock.actions')) return 'turn'
      const start = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Начать раздачу' && !b.disabled)
      if (start) {
        start.click()
        return 'dealt'
      }
      return 'wait'
    })()`)
    if (state === 'turn') {
      await sleep(1200)
      if (await d.eval<boolean>(`!!document.querySelector('.dock.actions')`)) return
    }
    await sleep(200)
  }
  throw new Error(`за ${BOTS_TIMEOUT / 1000} с не дошла очередь хода — панели хода нет`)
}

// Против ботов: в свой ход — «Пас», пока после него раздача не пойдёт дальше между ботами («Доиграть сразу»);
// остался один бот — раздача кончилась, ждать следующей очереди
async function foldUntilPlayOn(d: Device): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < BOTS_TIMEOUT) {
    await myTurn(d)
    await d.click('Пас')
    await sleep(300)
    if (await d.eval<boolean>(`[...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Доиграть сразу')`)) return
  }
  throw new Error(`за ${BOTS_TIMEOUT / 1000} с после паса раздача ни разу не пошла дальше — нет «Доиграть сразу»`)
}

// Ждать, пока текст пропадёт с экрана
async function waitGone(d: Device, text: string): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < TIMEOUT) {
    if (!(await d.eval<boolean>(`document.body.innerText.includes(${JSON.stringify(text)})`))) return
    await sleep(200)
  }
  throw new Error(`«${text}» не пропало с экрана`)
}

// Коснуться своего имени у места за столом (Р-64): суммы ББ ↔ фишки
async function tapMyName(d: Device): Promise<void> {
  const done = await d.eval<boolean>(`(() => {
    const el = document.querySelector('.seat.me button.seat-name')
    if (!el) return false
    el.click()
    return true
  })()`)
  if (!done) throw new Error('нет своего места за столом')
}

// Казино: после раздачи — открыть первый стол (кнопкой или «Открыть сейчас», если столы открываются сами)
// и дождаться, пока он откроется целиком; остальные — ещё рубашкой
async function boardsGoing(d: Device): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < TIMEOUT) {
    const opened = await d.eval<number>(`(() => {
      const n = document.querySelectorAll('.casino-board.open').length
      if (n > 0) return n
      const buttons = [...document.querySelectorAll('.casino-dock button')].filter((b) => !b.disabled)
      const open = buttons.find((b) => b.innerText.trim() === 'Открыть стол 1') || buttons.find((b) => b.innerText.trim() === 'Открыть сейчас')
      if (open) open.click()
      return 0
    })()`)
    if (opened > 0) {
      await sleep(600)
      return
    }
    await sleep(300)
  }
  throw new Error('после «Раздать» не открылся ни один стол')
}

// SHOTS_THEME: пусто — «Ночь» и ключевые экраны «Клуба» и «Дня»; club или day — весь сценарий в ней
function shotsTheme(): Theme {
  const raw = process.env.SHOTS_THEME ?? ''
  if (raw === '') return 'night'
  if (raw === 'night' || raw === 'club' || raw === 'day') return raw
  throw new Error(`SHOTS_THEME=${raw}: гамма — night, club или day`)
}

async function main(): Promise<void> {
  const theme = shotsTheme()
  runTheme = theme
  await rm(OUT, { recursive: true, force: true })
  await mkdir(OUT, { recursive: true })
  console.log('Сборка сайта…')
  await build({ logLevel: 'warn' })

  const site = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'warn' })
  const profile = await mkdtemp(join(tmpdir(), 'fishki-shots-'))
  // Картинка для своей рубашки (#220) — фишка-иконка приложения, во временный файл; удаляется с профилем
  const picture = await mkdtemp(join(tmpdir(), 'fishki-picture-'))
  ownBackPicture = join(picture, 'svoya-rubashka.png')
  await writeFile(ownBackPicture, chipIcon({ size: 512 }))
  let chrome: ChildProcess | null = null
  let cdp: Cdp | null = null
  try {
    const launched = await launchChrome(profile)
    chrome = launched.process
    cdp = await Cdp.connect(launched.url)
    const onlyTable = process.argv.includes('table') // npm run shots -- table: только места и панель (#210)
    const uchet = process.argv.includes('uchet') // npm run shots -- uchet: без столов покера (#211)
    const onlyTrainer = process.argv.includes('trainer') // npm run shots -- trainer: «Играть» и «Тренажёр» (#213)
    const onlyChoices = process.argv.includes('vybor') // npm run shots -- vybor: ряды кнопок выбора (#238)
    const onlyHistory = process.argv.includes('history') // npm run shots -- history: история раздач (#239)
    const onlyHud = process.argv.includes('hud') // npm run shots -- hud: «Боты читают» в карточке HUD (#240)
    const onlyTimeBank = process.argv.includes('zapas') // npm run shots -- zapas: запас времени в формах (#223)
    const onlyGear = process.argv.includes('gear') // npm run shots -- gear: «⚙ Стол» за столом с ботами (#243)
    const onlyNames = process.argv.includes('imena') // npm run shots -- imena: имена у мест казино на телефоне (#254)
    const onlyWatch = process.argv.includes('smotret') // npm run shots -- smotret: наблюдение за столом с ботами (#244)
    const onlyOwnBack = process.argv.includes('rubashka') // npm run shots -- rubashka: своя рубашка картинкой (#220)
    const onlyStraddle = process.argv.includes('straddl') // npm run shots -- straddl: страддл на столе на телефоне (#222)
    const onlyOwnGames = process.argv.includes('svoi') // npm run shots -- svoi: свои игры (#225)
    const onlyHandLog = process.argv.includes('hod') // npm run shots -- hod: «Ход раздачи» по касанию банка (#258)
    const onlyWhatsNew = process.argv.includes('chto') // npm run shots -- chto: «Что нового» (#261)
    const onlyCooler = process.argv.includes('kuler') // npm run shots -- kuler: кулер за столом с ботами (#262)
    const onlyReport = process.argv.includes('otchet') // npm run shots -- otchet: отчёт сессии (#263)
    const onlyRules = process.argv.includes('pravila') // npm run shots -- pravila: правила игры за столом (#277)
    const onlyShow = process.argv.includes('pokazat') // npm run shots -- pokazat: «Показать» у сбросившего (#278)
    // npm run shots -- mak: «сбросил без показа» на вскрытии (#279) и «Показать карты?» «Мака по выбору» (#286)
    const onlyMuck = process.argv.includes('mak')
    const onlyHelp = process.argv.includes('help') || process.argv.includes('spravka') // npm run shots -- help: справка (Р-131)
    const onlySync = process.argv.includes('sinhr') // npm run shots -- sinhr: «Синхронизация» в «Настройках» (#265)
    const onlyPre = process.argv.includes('zaranee') // npm run shots -- zaranee: ход заранее за столом с ботами (#299)
    const onlyHands = process.argv.includes('ruki') // npm run shots -- ruki: особые руки в казино (#296)
    const onlyNamesakes = process.argv.includes('tezki') // npm run shots -- tezki: двое с одинаковым именем в казино (#469)
    const onlyRunout = process.argv.includes('dokrutka') // npm run shots -- dokrutka: «Докрутить борд» (#297)
    const onlyAvatars = process.argv.includes('avatarki') // npm run shots -- avatarki: аватарки за столом (#298)
    const onlyLateReg = process.argv.includes('pozdnyaya') // npm run shots -- pozdnyaya: поздняя регистрация турнира (#312)
    const onlyClosed = process.argv.includes('zakryt') // npm run shots -- zakryt: «Стол закрыт» (#313)
    const onlyFinish = process.argv.includes('konec') // npm run shots -- konec: «Закончить игру» без записи (#465)
    const onlyFinishPoker = process.argv.includes('konec-poker') // npm run shots -- konec-poker: под окном добавили покер (Р-173)
    const onlyFinishOwn = process.argv.includes('konec-svoi') // npm run shots -- konec-svoi: то же у ботов и казино (#466)
    const onlySeated = process.argv.includes('sidim') // npm run shots -- sidim: «Стол: я внизу / как сидим» (#315)
    const onlyShuffle = process.argv.includes('peremeshat') // npm run shots -- peremeshat: «Перемешать места» (#316)
    const onlySitOut = process.argv.includes('otoiti') // npm run shots -- otoiti: «Отойти» по правилам румов (#323)
    const onlyYears = process.argv.includes('gody') // npm run shots -- gody: «Игроки» по годам (#328)
    const onlyFixed = process.argv.includes('fiks') // npm run shots -- fiks: фикс-лимит своей игры (#333)
    const onlyBomb = process.argv.includes('bomb') // npm run shots -- bomb: бомб-пот (#339)
    const onlyPick = process.argv.includes('otkryt') // npm run shots -- otkryt: выбор карт для открытия (#340)
    const onlyDiscard = process.argv.includes('sbros') // npm run shots -- sbros: сброс карт своей игры (#388)
    const onlyDraw = process.argv.includes('dro') // npm run shots -- dro: обмен карт своей игры (#400)
    const onlyBadugi = process.argv.includes('badugi') // npm run shots -- badugi: бадуги на восемь мест и вскрытие (#394)
    const onlyBreak = process.argv.includes('pereryv') // npm run shots -- pereryv: перерыв по расписанию турнира (#357)
    const onlyAddon = process.argv.includes('addon') // npm run shots -- addon: аддон турнира (#358)
    const onlyDeal = process.argv.includes('sdelka') // npm run shots -- sdelka: сделка турнира (#360)
    const onlyFeedback = process.argv.includes('otzyv') // npm run shots -- otzyv: «Сообщить об ошибке или идее» (#363)
    const onlyLastLine = process.argv.includes('proshlaya') // npm run shots -- proshlaya: «Прошлая …» над столом (#384)
    const onlyLowball = process.argv.includes('louboll') // npm run shots -- louboll: лоуболл — вскрытие (#390), редактор и правила (#398)
    const onlyNoBoard = process.argv.includes('bezstola') // npm run shots -- bezstola: без общих карт и пятый круг (#391)
    const onlyKind = process.argv.includes('vid') // npm run shots -- vid: «Какая игра» в редакторе и правила «Пяти карт» (#399)
    const onlyDrawKind = process.argv.includes('vid-dro') // npm run shots -- vid-dro: дро в редакторе, 32 своих игры (#393, #428)
    const onlyBadugiKind = process.argv.includes('vid-badugi') // npm run shots -- vid-badugi: бадуги в редакторе, правила, справка (#401)
    const onlyStudKind = process.argv.includes('vid-stad') // npm run shots -- vid-stad: стад в редакторе, форма комнаты, правила, справка (#396)
    const onlyStud = process.argv.includes('stad')// npm run shots -- stad: стад на семь мест (#395)
    const onlyStudStreets = process.argv.includes('stad-ulitsy') // npm run shots -- stad-ulitsy: карты стада по улицам (#402)
    const onlyBringIn = process.argv.includes('bringin') // npm run shots -- bringin: стад с bring-in (#403)
    const onlyProgram = process.argv.includes('programma') // npm run shots -- programma: «Программа вечера» за столом (#422)
    const onlyProgramSet = process.argv.includes('nabor') // npm run shots -- nabor: «Программа вечера» в форме комнаты (#423)
    const onlyClock = process.argv.includes('chasy') // npm run shots -- chasy: «Часы турнира» (#425)
    const onlyClockGame = process.argv.includes('chasy-igroki') // npm run shots -- chasy-igroki: часы с игроками и деньгами (#426)
    const onlyRegulars = process.argv.includes('postoyannye') // npm run shots -- postoyannye: «Постоянные игроки» (#453)
    const onlyFound = process.argv.includes('naiti') // npm run shots -- naiti: «Найти в играх» (#454)
    const onlyVideo = process.argv.includes('video') // npm run shots -- video: «Видеопокер» (#458)
    const onlyNarrow = process.argv.includes('uzkiy') // npm run shots -- uzkiy: стол и казино на узком телефоне (#467)
    const onlyPhone = process.argv.includes('telefon') // npm run shots -- telefon: пять бордов и шапка от 390 px (#474)
    const onlyStroke = process.argv.includes('mazok') // npm run shots -- mazok: мазок по сетке диапазона (#470)
    const onlyTotals = process.argv.includes('itog') // npm run shots -- itog: «Комната закрыта» со всеми, кто играл (#470)
    const onlyLow = process.argv.includes('bokom') // npm run shots -- bokom: стол на телефоне боком (Р-172)
    const part =
      onlyLow ||
      onlyStroke ||
      onlyTotals ||
      onlyNarrow ||
      onlyPhone ||
      onlyVideo ||
      onlyFound ||
      onlyRegulars ||
      onlyClockGame ||
      onlyClock ||
      onlyProgramSet ||
      onlyProgram ||
      onlyBringIn ||
      onlyStudStreets ||
      onlyStud ||
      onlyStudKind ||
      onlyBadugiKind ||
      onlyDrawKind ||
      onlyKind ||
      onlyNoBoard ||
      onlyLowball ||
      onlyLastLine ||
      onlyFeedback ||
      onlyDeal ||
      onlyAddon ||
      onlyBreak ||
      onlyPick ||
      onlyDiscard ||
      onlyDraw ||
      onlyBadugi ||
      onlyBomb ||
      onlyFixed ||
      onlyYears ||
      onlySitOut ||
      onlyShuffle ||
      onlySeated ||
      onlyClosed ||
      onlyFinish ||
      onlyFinishOwn ||
      onlyFinishPoker ||
      onlyLateReg ||
      onlyAvatars ||
      onlyRunout ||
      onlyHands ||
      onlyNamesakes ||
      onlyPre ||
      onlySync ||
      onlyHelp ||
      onlyShow ||
      onlyMuck ||
      onlyRules ||
      onlyReport ||
      onlyCooler ||
      onlyWhatsNew ||
      onlyHandLog ||
      onlyTrainer ||
      onlyChoices ||
      onlyHistory ||
      onlyHud ||
      onlyTimeBank ||
      onlyGear ||
      onlyNames ||
      onlyWatch ||
      onlyOwnBack ||
      onlyStraddle ||
      onlyOwnGames
    if (onlyLow) await lowOnly(cdp)
    if (onlyNarrow) await narrowOnly(cdp, NARROW_SIZES)
    if (onlyPhone) await narrowOnly(cdp, PHONE_SIZES)
    if (onlyStroke) await strokeOnly(cdp)
    if (onlyTotals) await closedTotalsOnly(cdp)
    if (onlyVideo) await videoOnly(cdp)
    if (onlyProgram) await programOnly(cdp)
    if (onlyProgramSet) await programSetOnly(cdp)
    if (onlyClock) await clockOnly(cdp)
    if (onlyClockGame) await clockGameOnly(cdp)
    if (onlyStud) await studOnly(cdp)
    if (onlyStudKind) await ownStudKindOnly(cdp)
    if (onlyStudStreets) await studStreetsOnly(cdp)
    if (onlyBringIn) await bringInOnly(cdp)
    if (onlyKind) await ownKindOnly(cdp)
    if (onlyDrawKind) await ownDrawKindOnly(cdp)
    if (onlyBadugiKind) await ownBadugiOnly(cdp)
    if (onlyNoBoard) await noBoardOnly(cdp)
    if (onlyLowball) await lowballOnly(cdp)
    if (onlyLastLine) await lastLineOnly(cdp)
    if (onlyFeedback) await feedbackOnly(cdp)
    if (onlyDeal) await dealOnly(cdp)
    if (onlyAddon) await addonOnly(cdp)
    if (onlyBreak) await breakOnly(cdp)
    if (onlyPick) await pickOnly(cdp)
    if (onlyDiscard) await discardOnly(cdp)
    if (onlyDraw) await drawOnly(cdp)
    if (onlyBadugi) await badugiOnly(cdp)
    if (onlyBomb) await bombOnly(cdp)
    if (onlyFixed) await fixedOnly(cdp)
    if (onlyRegulars) await regularsOnly(cdp)
    if (onlyFound) await foundOnly(cdp)
    if (onlyYears) await playersYearsOnly(cdp)
    if (onlySitOut) await sitOutOnly(cdp)
    if (onlyShuffle) await shuffleOnly(cdp)
    if (onlySeated) await seatedOnly(cdp)
    if (onlyClosed) await closedOnly(cdp)
    if (onlyFinish) await finishOnly(cdp)
    if (onlyFinishOwn) await finishOwnOnly(cdp)
    if (onlyFinishPoker) await finishPokerAddedOnly(cdp)
    if (onlyLateReg) for (const size of SIZES) await lateRegStep(cdp, size)
    if (onlyAvatars) await avatarsOnly(cdp)
    if (onlyRunout) await runoutOnly(cdp)
    if (onlyHands) await casinoHandsOnly(cdp)
    if (onlyNamesakes) await namesakesOnly(cdp)
    if (onlyPre) await preActionsOnly(cdp)
    if (onlySync) await syncOnly(cdp)
    if (onlyHelp) await helpOnly(cdp)
    if (onlyOwnGames) await ownGamesOnly(cdp)
    if (onlyRules) await rulesOnly(cdp)
    if (onlyShow) await showOnly(cdp)
    if (onlyMuck) await muckOnly(cdp)
    if (onlyHandLog) await handLogOnly(cdp)
    if (onlyWhatsNew) await whatsNewOnly(cdp)
    if (onlyCooler) await coolerOnly(cdp)
    if (onlyReport) await reportOnly(cdp)
    if (onlyStraddle) for (const size of SIZES) await straddleStep(cdp, size)
    if (onlyStraddle) for (const size of SIZES) await restraddleStep(cdp, size)
    if (onlyOwnBack) await ownBackOnly(cdp)
    if (onlyNames) await namesOnly(cdp)
    if (onlyTimeBank) await timeBankOnly(cdp)
    if (onlyHud) await hudOnly(cdp)
    if (onlyGear) await gearOnly(cdp)
    if (onlyWatch) await watchOnly(cdp)
    if (onlyTrainer) await trainerOnly(cdp)
    if (onlyChoices) await choicesOnly(cdp)
    if (onlyHistory) await historyOnly(cdp)
    if (!onlyTable && !part) for (const size of SIZES) await scenario(cdp, size, theme, uchet)
    if (!onlyTable && !part) await namesOnly(cdp)
    if (!onlyTable && !uchet && !part) for (const size of SIZES) await straddleStep(cdp, size)
    if (!onlyTable && !uchet && !part) for (const size of SIZES) await restraddleStep(cdp, size)
    if (!onlyTable && !uchet && !part) for (const size of SIZES) await lateRegStep(cdp, size)
    if (!uchet && !part) for (const size of SIZES) await wideTableStep(cdp, size)
    if (!onlyTable && !uchet && !part) await gearOnly(cdp)
    if (!onlyTable && !uchet && !part) await watchOnly(cdp)
    if (!onlyTable && !uchet && !part) await preActionsOnly(cdp)
    if (!onlyTable && !uchet && !part) await handLogOnly(cdp)
    if (!onlyTable && !uchet && !part) await coolerOnly(cdp)
    if (!onlyTable && !uchet && !part) await runoutOnly(cdp)
    if (!onlyTable && !uchet && !part) await lastLineOnly(cdp)
    if (!onlyTable && !uchet && !part) await avatarsOnly(cdp)
    if (!onlyTable && !part) await casinoHandsOnly(cdp)
    if (!onlyTable && !part) await namesakesOnly(cdp)
    if (!onlyTable && !uchet && !part) await reportOnly(cdp)
    if (!onlyTable && !uchet && !part) await showOnly(cdp)
    if (!onlyTable && !uchet && !part) await muckOnly(cdp)
    if (!onlyTable && !uchet && !part) await closedOnly(cdp)
    if (!onlyTable && !uchet && !part) await narrowOnly(cdp, [...NARROW_SIZES, ...PHONE_SIZES])
    if (!onlyTable && !uchet && !part) await lowOnly(cdp)
    if (!onlyTable && !uchet && !part) await strokeOnly(cdp)
    if (!onlyTable && !uchet && !part) await closedTotalsOnly(cdp)
    if (!onlyTable && !uchet && !part) await finishOnly(cdp)
    if (!onlyTable && !uchet && !part) await finishOwnOnly(cdp)
    if (!onlyTable && !uchet && !part) await seatedOnly(cdp)
    if (!onlyTable && !uchet && !part) await shuffleOnly(cdp)
    if (!onlyTable && !uchet && !part) await sitOutOnly(cdp)
    if (!onlyTable && !part) await whatsNewOnly(cdp)
    if (!onlyTable && !part) await syncOnly(cdp)
    if (!onlyTable && !part) await feedbackOnly(cdp)
    if (!onlyTable && !part) await playersYearsOnly(cdp)
    if (!onlyTable && !part) await regularsOnly(cdp)
    if (!onlyTable && !part) await foundOnly(cdp)
    if (!onlyTable && !uchet && !part) await videoOnly(cdp)
    if (!onlyTable && !uchet && !part) await fixedOnly(cdp)
    if (!onlyTable && !uchet && !part) await bombOnly(cdp)
    if (!onlyTable && !uchet && !part) await pickOnly(cdp)
    if (!onlyTable && !uchet && !part) await discardOnly(cdp)
    if (!onlyTable && !uchet && !part) await drawOnly(cdp)
    if (!onlyTable && !uchet && !part) await badugiOnly(cdp)
    if (!onlyTable && !uchet && !part) await noBoardOnly(cdp)
    if (!onlyTable && !uchet && !part) await studOnly(cdp)
    if (!onlyTable && !uchet && !part) await studStreetsOnly(cdp)
    if (!onlyTable && !uchet && !part) await bringInOnly(cdp)
    if (!onlyTable && !uchet && !part) await programOnly(cdp)
    if (!onlyTable && !uchet && !part) await programSetOnly(cdp)
    if (!onlyTable && !uchet && !part) await breakOnly(cdp)
    if (!onlyTable && !uchet && !part) await addonOnly(cdp)
    if (!onlyTable && !uchet && !part) await dealOnly(cdp)
    if (!process.env.SHOTS_THEME && !onlyTable && !uchet && !part) {
      for (const other of ['club', 'day'] as const) for (const size of SIZES) await themeScenario(cdp, size, other)
    }
    console.log('Готово: снимки в', OUT)
  } finally {
    if (cdp) {
      await cdp.send('Browser.close').catch(() => undefined)
      cdp.close()
    }
    chrome?.kill('SIGKILL')
    await site.close()
    await rm(profile, { recursive: true, force: true }).catch(() => undefined)
    await rm(picture, { recursive: true, force: true }).catch(() => undefined)
  }
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  },
)
