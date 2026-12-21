// Сцены ролика по порядку (docs/ролик/сценарий.md). Каждая сцена сама ставит свои телефоны (и комнату на
// сервере съёмки) и возвращает планы для монтажа; сцены не зависят друг от друга — любую можно переснять
// отдельно (npm run promo -- <имя>). В кадре — только выдуманные имена и суммы.
import { sleep, type Cdp } from './chrome.ts'
import { END_BEATS, endCard, TITLE_BEATS, titleCard } from './cards.ts'
import { botsEvening } from './evening.ts'
import { BEAT, Clip, PASSWORD, Phone, SERVER, type Shot } from './phone.ts'

export type Studio = { cdp: Cdp; work: string }
type Scene = { name: string; about: string; shoot: (studio: Studio) => Promise<Shot[]> }

// ─── Комната на сервере съёмки ───────────────────────────────────────────────

type Room = { code: string; phones: Phone[] }

// Телефон игрока: «мои карты всегда открыты» — в кадре видно, у кого что
async function phoneOf(s: Studio, name: string): Promise<Phone> {
  const phone = await Phone.open(s.cdp, name)
  await phone.goto('#/')
  await phone.eval(`(localStorage.setItem('fishki.poker.open', 'on'), localStorage.setItem('fishki.poker.password', ${JSON.stringify(PASSWORD)}), true)`)
  return phone
}

// Комната за кадром: первый — ведущий, остальные входят по ссылке; setup — что отметить в форме до «Создать комнату»
async function openRoom(s: Studio, names: string[], setup?: (host: Phone) => Promise<void>): Promise<Room> {
  const phones: Phone[] = []
  for (const name of names) phones.push(await phoneOf(s, name))
  const host = phones[0]
  await host.goto('#/poker')
  await host.press('Настроить…')
  await host.fill(await host.field('Ваше имя'), names[0])
  if (setup) await setup(host)
  await host.press('Создать комнату')
  await host.waitText('Между раздачами')
  const code = (await host.eval<string>('location.hash')).split('/')[2].slice(0, 6)
  for (const guest of phones.slice(1)) await join(guest, code)
  await host.waitText(names[names.length - 1], '.table, body')
  await sleep(400)
  return { code, phones }
}

async function join(guest: Phone, code: string): Promise<void> {
  await guest.goto(`#/poker/${code}`)
  await guest.fill(await guest.field('Ваше имя'), guest.name)
  await guest.press('Сесть за стол')
  await guest.waitText('Между раздачами')
}

// Заказать колоды следующих раздач комнаты: верх колоды — карты по кругу от малого блайнда, затем стол
async function stack(room: Room, ...decks: string[][]): Promise<void> {
  const r = await fetch(`${SERVER}/promo/decks/${room.code}`, { method: 'POST', body: JSON.stringify({ decks }) })
  if (!r.ok) throw new Error('Сервер съёмки не принял колоду: ' + r.status)
}

const DOCK = '.table-dock' // панель хода внизу стола
const FELT = '.felt' // сукно: его середина — банк и карты стола

// Ход за столом: кнопка панели хода по началу надписи («Колл», «Чек», «Пас», «Рейз до», «Ставка»)
async function move(phone: Phone, label: string, shown = true): Promise<void> {
  await phone.waitText('Ваш ход')
  // «Ставка N» / «Рейз до N» / «Олл-ин N» — одна кнопка формы ставки; «Пас», «Чек», «Колл» — ряд под ней
  const raise = label === 'Ставка' || label === 'Рейз' || label === 'Олл-ин'
  const target = raise ? { css: '.bet-form .dock-row button.primary' } : label
  const within = raise ? DOCK : '.action-grid'
  if (shown) await phone.tap(target, within, true)
  else await phone.press(target, within)
}

// Размер ставки кнопкой над ползунком («½ банка», «Банк», «Олл-ин»)
async function size(phone: Phone, label: string, shown = true): Promise<void> {
  await phone.waitText('Ваш ход')
  if (shown) await phone.tap(label, '.quick-row', true)
  else await phone.press(label, '.quick-row')
}

// ─── Сцены ───────────────────────────────────────────────────────────────────

const TRIO = ['Аня', 'Боря', 'Вика']

// Крючок: три телефона, олл-ин на флопе — тёрн, ривер и вскрытие: роял-флеш
async function hook(s: Studio): Promise<Shot[]> {
  const room = await openRoom(s, TRIO)
  const [anya, borya, vika] = room.phones
  // Боря — малый блайнд, Вика — большой, Аня — на кнопке. Боря: A♥ K♥, Вика: Q♠ Q♦, Аня: 9♣ 9♦;
  // стол Q♥ J♥ 9♠ · 2♣ · 10♥ — роял-флеш Бори против двух сетов
  await stack(room, ['Ah', 'Qs', '9c', 'Kh', 'Qd', '9d', 'Qh', 'Jh', '9s', '2c', 'Th'])
  await anya.press('Начать раздачу')
  await move(anya, 'Рейз', false)
  await move(borya, 'Колл', false)
  await move(vika, 'Колл', false)
  await size(borya, 'Банк', false)
  await move(borya, 'Ставка', false)
  await size(vika, 'Олл-ин', false)
  await move(vika, 'Олл-ин', false)
  await move(anya, 'Колл', false)
  await borya.waitText('Ваш ход')
  await sleep(600)
  const caption = 'Вечер покера —|у каждого свой телефон'
  return Clip.shoot(s.work, 'hook', room.phones, async (clip) => {
    clip.shot({ name: 'крючок: колл', caption, mood: 'intro', inset: { phone: 1, on: DOCK, dy: -60 }, beats: 3 })
    await clip.hold(450)
    await move(borya, 'Колл')
    clip.shot({ name: 'крючок: роял-флеш', caption, mood: 'intro', inset: { phone: 1, on: FELT }, accent: 'hit', flash: true, beats: 5, still: '1-komnata-vskrytie' })
    await clip.hold(2300)
  })
}

// Живая игра: комната, вход по ссылке, раздача на трёх телефонах от первой ставки до вскрытия
async function live(s: Studio): Promise<Shot[]> {
  const shots: Shot[] = []
  const anya = await phoneOf(s, 'Аня')
  const borya = await phoneOf(s, 'Боря')
  const vika = await phoneOf(s, 'Вика')
  await anya.goto('#/poker')
  await anya.waitText('Комната по ссылке')
  // Аня создаёт комнату
  shots.push(
    ...(await Clip.shoot(s.work, 'live-room', [anya], async (clip) => {
      clip.shot({ name: 'комната: создать', caption: 'Комната — за пару касаний', accent: 'whoosh', beats: 5 })
      await clip.hold(350)
      await anya.tap('Настроить…')
      await anya.type(await anya.field('Ваше имя'), 'Аня')
      await anya.tap('Создать комнату')
      await anya.waitText('Между раздачами')
      await clip.hold(900)
    })),
  )
  const room: Room = { code: (await anya.eval<string>('location.hash')).split('/')[2].slice(0, 6), phones: [anya, borya, vika] }
  // Боря входит по ссылке
  await borya.goto(`#/poker/${room.code}`)
  await borya.waitText('Кто вы?')
  shots.push(
    ...(await Clip.shoot(s.work, 'live-join', [anya, borya], async (clip) => {
      clip.shot({ name: 'комната: вход по ссылке', caption: 'Друзья заходят по ссылке', beats: 4 })
      await clip.hold(300)
      await borya.type(await borya.field('Ваше имя'), 'Боря')
      await borya.tap('Сесть за стол')
      await anya.waitText('Боря')
      await clip.hold(900)
    })),
  )
  await join(vika, room.code)
  await anya.waitText('Вика')
  // Раздача: Боря — малый блайнд (7♦ 2♣), Вика — большой (A♦ J♦), Аня — на кнопке (K♠ Q♠);
  // стол J♠ 8♠ 3♦ · K♦ · 5♦ — флеш Вики на ривере против пары королей Ани
  await stack(room, ['7d', 'Ad', 'Ks', '2c', 'Jd', 'Qs', 'Js', '8s', '3d', 'Kd', '5d'])
  await sleep(500)
  shots.push(
    ...(await Clip.shoot(s.work, 'live-hand', room.phones, async (clip) => {
      clip.shot({ name: 'раздача: начать', caption: 'У каждого — свои карты', inset: { phone: 0, on: DOCK }, beats: 2 })
      await clip.hold(350)
      await anya.tap('Начать раздачу', DOCK, true)
      clip.shot({ name: 'раздача: карты', caption: 'У каждого — свои карты', inset: { phone: 0, on: FELT, dy: 90 }, accent: 'chip', beats: 3, still: '2-komnata-razdacha' })
      await clip.hold(1500)
      clip.shot({ name: 'ставка: рейз', show: [0], caption: 'Ставки — как за столом', zoom: { x: 195, y: 640, scale: 1.25 }, beats: 3 })
      await clip.hold(300)
      await size(anya, '3 ББ')
      await clip.hold(250)
      await move(anya, 'Рейз')
      await clip.hold(500)
      await clip.cut(async () => {
        await move(borya, 'Пас', false)
        await vika.waitText('Ваш ход')
        await sleep(500)
      })
      clip.shot({ name: 'ставка: колл', show: [2], labels: ['Вика'], caption: 'Ставки — как за столом', accent: 'chip', beats: 2 })
      await clip.hold(350)
      await move(vika, 'Колл')
      await vika.waitText('Флоп')
      await clip.hold(1100)
      clip.shot({ name: 'флоп, тёрн, ривер', caption: 'Флоп, тёрн, ривер', inset: { phone: 0, on: FELT }, beats: 4 })
      await move(vika, 'Чек', false)
      await size(anya, '½ банка', false)
      await move(anya, 'Ставка', false)
      await move(vika, 'Колл', false)
      await vika.waitText('Тёрн')
      await clip.hold(900)
      await move(vika, 'Чек', false)
      await size(anya, '½ банка', false)
      await move(anya, 'Ставка', false)
      await move(vika, 'Колл', false)
      await vika.waitText('Ривер')
      await clip.hold(1100)
      clip.shot({ name: 'ривер: олл-ин', show: [2], labels: ['Вика'], caption: 'Олл-ин!', zoom: { x: 195, y: 640, scale: 1.25 }, beats: 3 })
      await clip.hold(300)
      await size(vika, 'Олл-ин')
      await clip.hold(250)
      await move(vika, 'Олл-ин')
      await anya.waitText('Ваш ход')
      await clip.hold(300)
      clip.shot({ name: 'ривер: колл', caption: 'Олл-ин!', inset: { phone: 0, on: DOCK, dy: -60 }, beats: 2 })
      await clip.hold(300)
      await move(anya, 'Колл')
      clip.shot({ name: 'вскрытие', caption: 'Банк делит программа', inset: { phone: 2, on: FELT, dy: 60 }, accent: 'hit', flash: true, beats: 4 })
      await clip.hold(2600)
      clip.shot({ name: 'прошлая раздача', show: [0], caption: 'Каждая раздача — в истории', beats: 3 })
      await clip.hold(300)
      await anya.tap({ css: '.last-line-button' })
      await clip.hold(1600)
    })),
  )
  return shots
}

// Сдвинуть часы сервера съёмки (уровни турнира); телефоны узнают новое время со следующим сообщением стола
async function clock(shift: number): Promise<void> {
  await fetch(`${SERVER}/promo/clock`, { method: 'POST', body: JSON.stringify({ shift }) })
}

// Чей ход — у того телефона панель «Ваш ход»
async function turnOf(phones: Phone[]): Promise<Phone | null> {
  for (const p of phones) if (await p.eval<boolean>(`!!document.querySelector('.dock.actions')`)) return p
  return null
}

// Ва-банк за кадром: всё в центр, а если ставить больше нечем — колл
async function shove(p: Phone): Promise<void> {
  await p.waitText('Ваш ход')
  if (await p.has('Олл-ин', '.quick-row')) {
    await p.press('Олл-ин', '.quick-row')
    await sleep(80)
    await p.press({ css: '.bet-form .dock-row button.primary' }, DOCK)
  } else await p.press('Колл', '.action-grid')
}

// Доиграть раздачу за кадром: названные идут ва-банк (или уравнивают), остальные пасуют
async function allIn(phones: Phone[], names: string[]): Promise<void> {
  const started = Date.now()
  while (Date.now() - started < 30_000) {
    if (!(await phones[0].eval<boolean>(`document.querySelector('.table-info')?.innerText.includes('Между раздачами') === false`))) return
    const p = await turnOf(phones)
    if (!p) {
      await sleep(150)
      continue
    }
    if (!names.includes(p.name)) await p.press('Пас', '.action-grid')
    else await shove(p)
    await sleep(350)
  }
  throw new Error('раздача ва-банк не доиграна')
}

// Турнир в комнате: форма, уровни по часам, вылет, итог с местами
async function tournament(s: Studio): Promise<Shot[]> {
  const shots: Shot[] = []
  const names = ['Аня', 'Боря', 'Вика', 'Гоша']
  const phones: Phone[] = []
  for (const name of names) phones.push(await phoneOf(s, name))
  const [anya, borya, vika, gosha] = phones
  await clock(0)
  await anya.goto('#/poker')
  await anya.press('Настроить…')
  await anya.fill(await anya.field('Ваше имя'), 'Аня')
  await anya.jump({ css: '.players-pick, fieldset', top: 300 })
  shots.push(
    ...(await Clip.shoot(s.work, 'tour-form', [anya], async (clip) => {
      clip.shot({ name: 'турнир: форма', caption: 'Турнир: уровни,|ребаи, призы', accent: 'whoosh', beats: 4 })
      await clip.hold(300)
      await anya.tap('Турнир')
      await clip.hold(500)
      await anya.scroll(330, 900)
      await clip.hold(900)
    })),
  )
  await anya.press('Создать комнату')
  await anya.waitText('Между раздачами')
  const room: Room = { code: (await anya.eval<string>('location.hash')).split('/')[2].slice(0, 6), phones }
  for (const guest of phones.slice(1)) await join(guest, room.code)
  await anya.waitText('Гоша')
  // Раздача 1: Аня — кнопка, Боря — малый блайнд (A♠ A♣), Вика — большой, Гоша — первым (K♣ Q♣) идёт ва-банк
  await stack(room, ['As', '7d', 'Kc', '4h', 'Ac', '2s', 'Qc', '9d', 'Jh', '8s', '3d', '5h', '2c'])
  await anya.press('Начать турнир')
  await gosha.waitText('Ваш ход')
  const card = { css: 'section.tournament', top: 250 }
  await anya.jump(card)
  shots.push(
    ...(await Clip.shoot(s.work, 'tour-levels', [anya, borya, gosha], async (clip) => {
      const caption = 'Блайнды растут по таймеру'
      const zoom = { x: 195, y: 330, scale: 1.3, hold: true }
      clip.shot({ name: 'турнир: уровень 1', show: [0], caption, zoom, beats: 2 })
      await clip.hold(1300)
      await clip.cut(async () => {
        await clock(15.4 * 60_000)
        await shove(gosha)
        await anya.waitText('Уровень 2')
        await anya.jump(card)
      })
      clip.shot({ name: 'турнир: уровень 2', show: [0], caption, zoom, accent: 'tick', beats: 2 })
      await clip.hold(1300)
      await clip.cut(async () => {
        await clock(30.5 * 60_000)
        await move(anya, 'Пас', false)
        await anya.waitText('Уровень 3')
        await anya.jump(card)
        await borya.waitText('Ваш ход')
      })
      clip.shot({ name: 'турнир: уровень 3', show: [0], caption, zoom, accent: 'tick', beats: 2 })
      await clip.hold(1300)
      clip.shot({ name: 'турнир: вылет', show: [1, 2], caption: 'Ва-банк — и кто-то вылетает', accent: 'chip', beats: 4 })
      await clip.hold(300)
      await move(borya, 'Колл')
      await clip.cut(async () => {
        if (await turnOf([vika])) await move(vika, 'Пас', false)
      })
      await clip.hold(3200)
    })),
  )
  // Раздача 2 (втроём, кнопка у Бори): Вика 7♣ 2♦, Аня A♥ A♦, Боря K♠ K♦ — все ва-банк, Вика вылетает
  await stack(room, ['7c', 'Ah', 'Ks', '2d', 'Ad', 'Kd', '3s', '8h', 'Jc', '5d', '9c'])
  await anya.press('Начать раздачу')
  await allIn(phones, ['Аня', 'Боря', 'Вика'])
  await sleep(2500)
  // Раздача 3 (один на один): Боря Q♣ J♦ против A♠ A♣ Ани — турнир окончен
  await stack(room, ['Qc', 'As', 'Jd', 'Ac', '2h', '7s', '9d', '4c', 'Kh'])
  await anya.press('Начать раздачу')
  await allIn(phones, ['Аня', 'Боря'])
  await sleep(2500)
  await anya.jump({ css: await anya.mark('Места и призы'), top: 250 })
  shots.push(
    ...(await Clip.shoot(s.work, 'tour-end', [anya], async (clip) => {
      clip.shot({ name: 'турнир: итог', caption: 'Места и призы — в итоге', zoom: { x: 195, y: 340, scale: 1.25 }, beats: 3, still: '3-turnir' })
      await clip.hold(2200)
    })),
  )
  return shots
}

// Телефон одного игрока — без комнаты: боты, казино, свои игры, тренажёр
async function solo(s: Studio, name = 'Телефон'): Promise<Phone> {
  const phone = await Phone.open(s.cdp, name)
  await phone.goto('#/poker')
  await phone.waitText('Комната по ссылке')
  return phone
}

// Против ботов: форма, раздача, вскрытие
async function bots(s: Studio): Promise<Shot[]> {
  const phone = await solo(s)
  await phone.jump({ css: await phone.mark('Против ботов'), top: 330 })
  return Clip.shoot(s.work, 'bots', [phone], async (clip) => {
    clip.shot({ name: 'боты: форма', caption: 'Некого позвать? Есть боты', accent: 'whoosh', beats: 4 })
    await clip.hold(300)
    await phone.tap('Сесть за стол')
    await phone.waitText('Карты ботов открыты')
    await phone.tap('4')
    await phone.tap('Сильный')
    await phone.tap('Карты ботов открыты')
    await phone.tap('Начать')
    await phone.waitText('Ботов: 4')
    await clip.hold(500)
    // Я на кнопке, сдача — от малого блайнда: Север K♠ Q♠, Юг K♦ J♦, Запад 8♣ 3♣, Восток 6♥ 5♥, я — A♠ A♥;
    // стол K♥ 7♣ 2♦ · 9♠ · 4♣ — у двух ботов старшая пара, у меня тузы
    await phone.stack(['Ks', 'Kd', '8c', '6h', 'As', 'Qs', 'Jd', '3c', '5h', 'Ah', 'Kh', '7c', '2d', '9s', '4c'])
    clip.shot({ name: 'боты: раздача', caption: 'Без сети, хоть в метро', accent: 'chip', beats: 3 })
    await phone.tap('Начать раздачу', DOCK, true)
    await phone.waitText('Ваш ход')
    await clip.hold(400)
    await move(phone, 'Колл')
    clip.shot({ name: 'боты: торги', caption: 'Без сети, хоть в метро', beats: 4 })
    const started = Date.now()
    while (Date.now() - started < 40_000) {
      const text = await phone.text()
      if (text.includes('Между раздачами') || /Вы \+/.test(text)) break
      if (await phone.has({ css: '.dock.actions' })) {
        if (!(await phone.text()).includes('Префлоп') && (await phone.has('½ банка', '.quick-row'))) {
          await phone.press('½ банка', '.quick-row')
          await sleep(120)
          await phone.tap({ css: '.bet-form .dock-row button.primary' }, DOCK, true)
        } else if (await phone.has('Чек', '.action-grid')) await phone.tap('Чек', '.action-grid', true)
        else await phone.tap('Колл', '.action-grid', true)
      }
      await sleep(200)
    }
    clip.shot({ name: 'боты: вскрытие', caption: 'Без сети, хоть в метро', accent: 'hit', flash: true, beats: 3, still: '4-boty' })
    await clip.hold(2000)
  })
}

// Казино: одна рука у каждого — и пять столов сразу
async function casino(s: Studio): Promise<Shot[]> {
  const phone = await solo(s)
  await phone.press('В казино')
  await phone.press('Новая игра — только казино')
  for (const name of ['Аня', 'Боря', 'Вика', 'Гоша']) {
    await phone.fill('input[aria-label="Имя гостя"]', name)
    await sleep(100)
    await phone.press('Добавить')
    await sleep(100)
  }
  await phone.press('Начать')
  await phone.waitText('карты раздаёт программа')
  await sleep(500)
  const caption = 'Казино: рука одна —|столов пять'
  return Clip.shoot(s.work, 'casino', [phone], async (clip) => {
    clip.shot({ name: 'казино: раздать', caption, gold: true, accent: 'hit', flash: true, mood: 'special', beats: 3 })
    await clip.hold(500)
    await phone.tap('Раздать')
    await phone.waitText('Открыть сейчас')
    await clip.hold(900)
    clip.shot({ name: 'казино: столы', caption, gold: true, mood: 'special', zoom: { x: 195, y: 440, scale: 1.3 }, beats: 6, still: '5-kazino' })
    for (let i = 0; i < 5; i++) {
      await phone.press('Открыть сейчас')
      await clip.hold(i === 4 ? 1500 : 1150)
    }
    await phone.waitFor('Записать раунд')
    clip.shot({ name: 'казино: итог', caption: 'Итог раунда — сразу в учёт', gold: true, mood: 'special', accent: 'chip', beats: 3 })
    await phone.tap('Записать раунд')
    await phone.waitText('Раунд записан')
    await phone.scroll({ css: await phone.mark('Итог раунда'), top: 150 }, 700)
    await clip.hold(1300)
  })
}

// Кнопка в поле редактора своей игры — по подписи поля (legend) и надписи
async function own(phone: Phone, legend: string, label: string): Promise<void> {
  const mark = 'own-' + Math.random().toString(36).slice(2, 8)
  await phone.until(`«${label}» в поле «${legend}»`, () =>
    phone.eval<boolean>(`(() => {
      const field = [...document.querySelectorAll('.own-editor fieldset')].find((f) => f.querySelector('legend')?.innerText.trim() === ${JSON.stringify(legend)})
      const button = field && [...field.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === ${JSON.stringify(label)})
      if (!button) return false
      button.setAttribute('data-own', ${JSON.stringify(mark)})
      return true
    })()`),
  )
  await phone.tap({ css: `[data-own="${mark}"]` })
}

// Раздел «Настроек» развернуть за кадром
async function settingsGroup(phone: Phone, group: string): Promise<void> {
  await phone.goto('#/settings')
  await phone.waitFor({ css: 'button.group-toggle' })
  await phone.eval(`(() => {
    const b = [...document.querySelectorAll('button.group-toggle')].find((e) => e.textContent.replace(/[▸▾]/g, '').trim() === ${JSON.stringify(group)})
    if (b.getAttribute('aria-expanded') !== 'true') b.click()
    return true
  })()`)
  await sleep(300)
}

// Свои игры: собрать правила в «Настройках» и сыграть их в комнате
async function ownGame(s: Studio): Promise<Shot[]> {
  const shots: Shot[] = []
  const anya = await phoneOf(s, 'Аня')
  const borya = await phoneOf(s, 'Боря')
  await settingsGroup(anya, 'Покер онлайн и стол')
  await anya.waitText('Своих игр нет')
  await anya.jump({ css: await anya.mark('Своих игр нет'), top: 330 })
  const caption = 'Свои правила —|за минуту'
  shots.push(
    ...(await Clip.shoot(s.work, 'own-editor', [anya], async (clip) => {
      clip.shot({ name: 'свои игры: редактор', caption, gold: true, accent: 'hit', flash: true, mood: 'special', beats: 10, still: '6-svoya-igra' })
      await clip.hold(400)
      await anya.tap('Добавить игру')
      await anya.type('.own-editor input', 'Дачная омаха')
      await own(anya, 'Карт на руках', '5')
      await own(anya, 'Играть из руки', 'Ровно 2')
      await own(anya, 'Бордов', '2')
      await own(anya, 'Лимит', 'Пот-лимит')
      await clip.hold(300)
      await anya.tap('Сохранить', '.own-editor')
      await anya.waitText('5 карт')
      await anya.scroll({ css: '.own-games', top: 420 }, 600)
      await clip.hold(900)
    })),
  )
  // Комната со своей игрой
  await anya.goto('#/poker')
  await anya.press('Настроить…')
  await anya.fill(await anya.field('Ваше имя'), 'Аня')
  await anya.jump({ css: await anya.mark('Дачная омаха'), top: 420 })
  shots.push(
    ...(await Clip.shoot(s.work, 'own-form', [anya], async (clip) => {
      clip.shot({ name: 'свои игры: в комнату', caption: '…и сразу за стол', gold: true, mood: 'special', beats: 2 })
      await clip.hold(350)
      await anya.tap('Дачная омаха')
      await clip.hold(1300)
    })),
  )
  await anya.press('Создать комнату')
  await anya.waitText('Между раздачами')
  const code = (await anya.eval<string>('location.hash')).split('/')[2].slice(0, 6)
  await join(borya, code)
  await anya.waitText('Боря')
  await sleep(400)
  shots.push(
    ...(await Clip.shoot(s.work, 'own-table', [anya, borya], async (clip) => {
      clip.shot({ name: 'свои игры: раздача', caption: '…и сразу за стол', gold: true, mood: 'special', accent: 'chip', beats: 4 })
      await clip.hold(300)
      await anya.tap('Начать раздачу', DOCK, true)
      const phones = [anya, borya]
      const started = Date.now()
      while (Date.now() - started < 20_000) {
        if (await anya.eval<boolean>(`document.querySelector('.table-info').innerText.includes('· Флоп')`)) break
        const p = await turnOf(phones)
        if (p) await p.tap((await p.has('Чек', '.action-grid')) ? 'Чек' : 'Колл', '.action-grid', true)
        await sleep(250)
      }
      await clip.hold(1800)
    })),
  )
  return shots
}

// Положить вечер против ботов (evening.ts) в память телефона: раздачи — в хранилище, стол — в localStorage
async function putEvening(phone: Phone, bots: string, records: unknown[]): Promise<void> {
  await phone.eval(`new Promise((resolve, reject) => {
    const req = indexedDB.open('magic_fishki')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction('hands', 'readwrite')
      for (const r of ${JSON.stringify(records)}) tx.objectStore('hands').put(r)
      tx.oncomplete = () => (db.close(), resolve(true))
      tx.onerror = () => reject(tx.error)
    }
  })`)
  await phone.eval(`(localStorage.setItem('fishki.poker.bots', ${JSON.stringify(bots)}), true)`)
}

// Тренажёр и графики: шансы руки против диапазона, чарты префлопа, отчёт вечера
async function charts(s: Studio): Promise<Shot[]> {
  const shots: Shot[] = []
  const phone = await solo(s)
  await phone.goto('#/poker/trainer')
  await phone.waitText('Добавить сторону')
  await phone.press('Диапазон')
  await phone.fill('.range-text', '77+, A9s+, KQs, AJo+, AKs:0.5, JTs:0.75, 65s:0.25')
  await phone.waitText('% рук')
  const pick = async (cards: string[]) => {
    for (const card of cards) {
      await phone.waitFor({ css: `.deck [data-card="${card}"]` })
      await phone.eval(`(document.querySelector('.deck [data-card="${card}"]').click(), true)`)
      await sleep(100)
    }
  }
  await phone.press('Выбрать карты')
  await pick(['Jd', 'Td'])
  await phone.press('Выбрать борд')
  await pick(['Qs', '9h'])
  shots.push(
    ...(await Clip.shoot(s.work, 'charts-odds', [phone], async (clip) => {
      clip.shot({ name: 'тренажёр: шансы', caption: 'Тренажёр: шансы|руки и диапазона', gold: true, accent: 'hit', flash: true, mood: 'special', beats: 4 })
      await clip.hold(400)
      await phone.tap({ css: '.deck [data-card="2c"]' })
      await phone.eval(`(document.querySelector('.trainer-board .card-slots').click(), true)`)
      await phone.waitText('победа')
      await phone.waitGone('Считаем…')
      await phone.scroll(300, 600)
      await clip.hold(1300)
    })),
  )
  shots.push(
    ...(await Clip.shoot(s.work, 'charts-grid', [phone], async (clip) => {
      clip.shot({ name: 'чарты: сетка', caption: 'Чарты: что делать|с каждой рукой', gold: true, mood: 'special', beats: 6, still: '7-charty' })
      await clip.hold(250)
      await phone.tap('Чарты')
      await phone.waitText('Моя позиция')
      await phone.tap('BTN')
      await phone.eval(`(() => {
        const b = [...document.querySelectorAll('.chart-group-title button.group-toggle')].find((e) => e.querySelector('.grow').textContent.trim() === 'Я открылся — против 3-бета')
        if (b.getAttribute('aria-expanded') !== 'true') b.click()
        return true
      })()`)
      await sleep(300)
      await phone.eval(`(() => { const b = [...document.querySelectorAll('.chart-sits button')].find((e) => e.offsetParent !== null && e.innerText.replace(/\\s+/g, ' ').trim() === 'BB 14'); b.setAttribute('data-promo', 'sit'); return true })()`)
      await phone.tap({ css: '[data-promo="sit"]' })
      await phone.waitText('BTN: Я открылся, 3-бет от BB')
      await phone.scroll({ css: '.chart-grid, .chart', top: 150 }, 600)
      await clip.hold(500)
      await phone.tap({ css: '.chart-cell[aria-label^="AKs:"]' }, undefined, true)
      await clip.hold(1300)
    })),
  )
  // Отчёт сессии: вечер против ботов на 24 раздачи — правилами стола, за кадром
  const { bots, records } = await botsEvening()
  await phone.goto('#/poker')
  await sleep(800)
  await putEvening(phone, bots, records)
  await phone.goto('#/poker/bots')
  await phone.reload()
  await phone.waitText('Стол с ботами')
  await phone.press('Отчёт сессии')
  await phone.waitFor({ css: '.session-chart' })
  await phone.waitText('Премиум:')
  await sleep(800)
  await phone.jump({ css: '.session-chart', top: 430 })
  shots.push(
    ...(await Clip.shoot(s.work, 'charts-report', [phone], async (clip) => {
      clip.shot({ name: 'отчёт сессии', caption: 'Отчёт вечера: график стека', gold: true, mood: 'special', zoom: { x: 195, y: 480, scale: 1.2 }, beats: 3, still: '8-otchet' })
      await clip.hold(2000)
    })),
  )
  return shots
}

// Демо-игры учёта (выдуманные, из «Настроек») — за кадром
async function demo(phone: Phone): Promise<void> {
  await settingsGroup(phone, 'Демо-данные')
  await phone.press('Добавить демо-данные')
  await phone.waitText('Добавлено демо-игр')
}

// Учёт вечера: закупы и выходы → итог каждого → кто кому переводит
async function evening(s: Studio): Promise<Shot[]> {
  const phone = await solo(s)
  await demo(phone)
  await phone.goto('#/')
  await phone.waitText('Демо: пятница')
  return Clip.shoot(s.work, 'evening', [phone], async (clip) => {
    clip.shot({ name: 'учёт: игра', caption: 'Учёт вечера:|закупы и выходы', accent: 'whoosh', beats: 3 })
    await clip.hold(350)
    await phone.tap('Демо: пятница')
    await phone.waitText('закрыта')
    await clip.hold(900)
    clip.shot({ name: 'учёт: переводы', caption: 'Кто кому сколько —|считает само', beats: 4 })
    await phone.scroll(420, 900)
    await clip.hold(1400)
  })
}

// «Ещё есть»: быстрый монтаж — по секунде на экран
async function more(s: Studio): Promise<Shot[]> {
  const shots: Shot[] = []
  const quick = async (name: string, caption: string, phones: Phone[], act: (clip: Clip) => Promise<void>, beats = 2) => {
    shots.push(
      ...(await Clip.shoot(s.work, 'more-' + name, phones, async (clip) => {
        clip.shot({ name: 'ещё: ' + name, caption, mood: 'fast', accent: 'tick', beats })
        await act(clip)
      })),
    )
  }
  // Омаха против ботов
  const omaha = await solo(s)
  await omaha.press('Сесть за стол')
  await omaha.waitText('Карты ботов открыты')
  await omaha.press('Омаха')
  await omaha.press('Начать')
  await omaha.waitText('Ботов:')
  await quick('омаха', 'Омаха и шорт-дек', [omaha], async (clip) => {
    await omaha.tap('Начать раздачу', DOCK, true)
    await clip.hold(1700)
  })
  // Форма комнаты: страддл и бомб-пот, время на ход
  const form = await phoneOf(s, 'Аня')
  await form.goto('#/poker')
  await form.press('Настроить…')
  await form.jump({ css: await form.mark('Страддл: UTG ставит 2 ББ вслепую'), top: 330 })
  await quick('страддл', 'Страддл и бомб-пот', [form], async (clip) => {
    await clip.hold(200)
    await form.tap('По желанию')
    await form.tap('Бомб-пот за этим столом')
    await clip.hold(700)
  })
  await form.jump({ css: await form.mark('Время на ход'), top: 300 })
  await quick('таймер', 'Таймер хода, автораздача', [form], async (clip) => {
    await clip.hold(200)
    await form.tap('30 с')
    await form.tap('Быстро')
    await clip.hold(700)
  })
  // Стол на одном телефоне
  const local = await solo(s)
  await local.press('Открыть стол')
  await local.waitText('Ведущий ходит за каждого')
  for (const name of ['Аня', 'Боря', 'Вика', 'Гоша', 'Даша', 'Егор']) {
    await local.fill('input[aria-label="Имя гостя"]', name)
    await sleep(100)
    await local.press('Добавить')
    await sleep(100)
  }
  await local.press('Начать')
  await local.waitText('Удалить стол')
  await local.jump('top')
  await quick('один телефон', 'Один телефон на всех', [local], async (clip) => {
    await local.tap('Начать раздачу', DOCK, true)
    await clip.hold(1700)
  })
  // История раздач и темы — телефон с вечером против ботов
  const theme = await solo(s)
  await demo(theme)
  await theme.goto('#/settings')
  await theme.waitText('Оформление')
  await quick('темы', 'Темы, сукно, рубашки', [theme], async (clip) => {
    await clip.hold(250)
    await theme.tap('Клуб')
    await clip.hold(350)
    await theme.tap('День')
    await clip.hold(500)
  }, 3)
  await theme.press('Ночь')
  // История раздач — у стола с вечером против ботов
  const { bots: table, records } = await botsEvening()
  await theme.goto('#/poker')
  await sleep(600)
  await putEvening(theme, table, records)
  await theme.goto('#/poker/bots')
  await theme.reload()
  await theme.waitText('Стол с ботами')
  await theme.press('История раздач')
  await sleep(700)
  await quick('история', 'История всех раздач', [theme], async (clip) => {
    await clip.hold(400)
    await theme.scroll(260, 700)
    await clip.hold(300)
  })
  await theme.goto('#/help')
  await sleep(600)
  await quick('справка', 'Справка — внутри', [theme], async (clip) => {
    await clip.hold(400)
    await theme.scroll(380, 700)
    await clip.hold(300)
  })
  return shots
}

const card = (name: string, html: string, beats: number, extra: Partial<Shot> = {}): Shot => ({ name, take: null, from: 0, to: 0, card: html, length: beats * BEAT, ...extra })

export const SCENES: Scene[] = [
  { name: 'hook', about: 'крючок: вскрытие на трёх телефонах', shoot: hook },
  { name: 'title', about: 'заставка: название', shoot: async () => [card('название', titleCard(), TITLE_BEATS, { mood: 'intro', accent: 'whoosh' })] },
  { name: 'live', about: 'живая игра: комната, вход по ссылке, раздача до вскрытия', shoot: live },
  { name: 'evening', about: 'учёт вечера: итог и переводы', shoot: evening },
  { name: 'tournament', about: 'турнир: форма, уровни по часам, вылет, итог', shoot: tournament },
  { name: 'bots', about: 'против ботов: форма, раздача, вскрытие', shoot: bots },
  { name: 'casino', about: 'казино: одна рука — пять столов', shoot: casino },
  { name: 'own', about: 'свои игры: собрать правила и сыграть', shoot: ownGame },
  { name: 'charts', about: 'тренажёр, чарты и отчёт вечера', shoot: charts },
  { name: 'more', about: '«ещё есть»: быстрый монтаж', shoot: more },
  { name: 'end', about: 'финал: название и адрес', shoot: async () => [card('финал', endCard(), END_BEATS, { mood: 'end', accent: 'hit', flash: true })] },
]
