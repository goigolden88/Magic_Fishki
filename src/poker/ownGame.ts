// Свои игры (#224, Р-85): игра описывается данными — сколько карт на руках, сколько из руки играть,
// колода и старшинство, карты стола по кругам, лимит. Описание превращается в GameDef (ownGameDef):
// дальше стол сдаёт и считает руки так же, как у встроенных. Только карты на телефонах.
// Проверка описания (ownGameError) — общая для телефона и сервера комнат: сервер ей не доверяет вслепую
import { BADUGI_HOLE, HOLDEM, SHORT_DECK, type Lowball, type Variant } from './cards'
import type { GameDef, GameId, GameRound, Limit } from './game'
import { ALL_STREETS, type Street } from './hand'

// id своей игры — с приставкой: так он не спутается со встроенной (holdem, omaha, shortdeck)
export const OWN_PREFIX = 'own-'
export type OwnGameId = `${typeof OWN_PREFIX}${string}`

// Игра стола: встроенная или своя
export type TableGameId = GameId | OwnGameId

export type OwnGame = {
  id: OwnGameId
  name: string // своё название, до OWN_NAME_MAX знаков
  hole: number // карт на руках, OWN_HOLE_MIN…OWN_HOLE_MAX
  // Из них открытых (#226): видят все за столом; 0…hole − 1 (хотя бы одна закрытая). Нет поля — 0: так пишется и 0,
  // чтобы описание без открытых читали телефоны и копии до #226
  up?: number
  fromHand: 'any' | number // «любые» из руки и стола или «ровно N» из руки (N от 1 до меньшего из hole и 5)
  deck: 52 | 36
  order: OwnOrder // старшинство комбинаций
  // Карт стола по кругам после раздачи рук: 1–4 круга, в каждом 0–3, всего (с картой с руками) 3–5. 0 (#335, Р-124) —
  // круг торгов без новых карт; приложение до него такое описание не пропускает — отсюда новые протокол и копия.
  // Четвёртый круг (#391, пятые торги) и игра без общих карт (#391) — все круги 0: рука — лучшие пять из своих, поэтому
  // карт на руках не меньше пяти (и после сброса), «любые из руки», борд один; тоже новые протокол и копия
  board: number[]
  limit: Limit
  // Хай/лоу (#227): банк пополам старшей руке и лоу «восьмёрка или лучше»; только с колодой 52. Нет поля — без
  // хай/лоу: так пишется и «нет», чтобы описание без хай/лоу читали телефоны и копии до #227
  hiLo?: boolean
  // Квалификатор лоу (#331, Р-121) — только вместе с hiLo: true. 7 или 9 — лоу из карт не старше; null — «без»:
  // порога нет, лишь пять разных рангов. Нет поля — 8: так пишется и 8, чтобы описание читали копии до #331
  lowMax?: OwnLowMax
  // Карт стола, сдаваемых вместе с руками (#331, «Куршевель»): открыты до первых торгов; 0…OWN_PRE_BOARD_MAX.
  // Нет поля — 0: так пишется и 0, чтобы описание читали копии до #331
  preBoard?: number
  // Борды (#336, Р-125): 2…OWN_BOARDS_MAX — каждый круг стола кладёт свои карты на каждый борд, каждый банк делится
  // между бордами поровну. Нет поля — один борд: так пишется и 1, чтобы описание читали копии до #336
  boards?: number
  // Открыть свои закрытые (#340, Р-127): после круга торгов after (1…число кругов − 1) каждый, кто в раздаче,
  // открывает count своих закрытых (1…закрытых на руках) — какие, выбирает сам за паузу выбора. Нет поля — открытия
  // нет; приложение до него описание с полем выбросило бы из копии — отсюда новые протокол и копия
  reveal?: OwnReveal
  // Открыть по желанию (#341, Р-127): в свой ход до действия — любые свои закрытые, всем и необратимо; в чужой ход
  // нельзя. Нет поля — нельзя; приложение до него описание с полем выбросило бы из копии — отсюда новые протокол и копия
  flipAny?: true
  // Сброс (#388, как в Pineapple): после круга торгов after (1…число кругов − 1) каждый, кто в раздаче, сбрасывает
  // закрытыми count своих закрытых — какие, выбирает сам за паузу выбора. Не вместе с reveal и flipAny: номера карт
  // после сброса сдвигаются. Нет поля — сброса нет; приложение до него описание с полем выбросило бы из копии —
  // отсюда новые протокол и копия
  discard?: OwnDiscard
  // Лоуболл (#390, Р-139): весь банк — младшей руке по шкале 2-7 или A-5, без порога; не вместе с хай/лоу, колодой 36 и
  // старшинством шорт-дека. Нет поля — старшая рука: так она и пишется; приложение до него описание с полем выбросило бы
  // из копии — отсюда новые протокол и копия. badugi (#394, Р-146) — банк берёт набор карт разных рангов и мастей
  // (evaluateBadugi): только вместе с обменом, на руках ровно BADUGI_HOLE; по той же причине — новые протокол и копия
  lowball?: Lowball
  // Обмен (дро, #392, Р-143): число обменов, 1…OWN_DRAWS_MAX — по одному после каждого круга торгов, кроме последнего; в
  // board — столько же нулей. Каждый по очереди меняет от 0 до всех своих карт. Только 5 закрытых карт (у бадуги — 4) из
  // колоды 52 без общих карт (drawError), за столом — до DRAW_SEATS_MAX (у бадуги — до BADUGI_SEATS_MAX). Нет поля — обмена нет; приложение до него описание с полем
  // выбросило бы из копии — отсюда новые протокол и копия
  draw?: OwnDraws
  // Стад (#395, Р-148): пять или семь карт, свои приходят между торгами по готовой раскладке STUD_DEALS. Остальные поля ей
  // отвечают (studError): hole — столько же, up — 4, в board — нули по числу кругов после раздачи рук. За столом — до
  // STUD_SEATS_MAX. Нет поля — все свои сразу; приложение до него описание с полем выбросило бы из копии — отсюда новые
  // протокол и копия
  stud?: OwnStud
  // Порядок стада как в казино (#397, Р-151): блайндов нет, все ставят анте, первую ставку обязана сделать младшая открытая
  // карта (bring-in), дальше первой говорит лучшая открытая рука. Только у стада и только с фикс-лимитом. Нет поля — «от
  // кнопки», с блайндами; приложение до него описание с полем выбросило бы из копии — отсюда новые протокол и копия
  bringIn?: true
}

export type OwnDraws = 1 | 2 | 3
export type OwnStud = 5 | 7

// Раскладка стада: что каждому сдаётся перед каждыми торгами — закрытых и открытых. Руками не настраивается
export const STUD_DEALS: Record<OwnStud, { down: number; up: number }[]> = {
  5: [{ down: 1, up: 1 }, { down: 0, up: 1 }, { down: 0, up: 1 }, { down: 0, up: 1 }],
  7: [{ down: 2, up: 1 }, { down: 0, up: 1 }, { down: 0, up: 1 }, { down: 0, up: 1 }, { down: 1, up: 0 }],
}

export type OwnReveal = { after: number; count: number }
export type OwnDiscard = { after: number; count: number }

// Квалификатор лоу в описании: 7, 9 или «без» (null); 8 — без поля
export type OwnLowMax = 7 | 9 | null

// Старшинство: обычное или как в шорт-деке (флеш старше фулл-хауса, тройка старше стрита, Р-52)
export type OwnOrder = 'standard' | 'shortdeck'

export const OWN_NAME_MAX = 24
export const OWN_HOLE_MIN = 2
export const OWN_HOLE_MAX = 7
export const OWN_ROUNDS_MAX = 4
// Карт в круге стола: 0 — круг торгов без новых карт (#335, Р-124)
export const OWN_ROUND_MIN = 0
export const OWN_ROUND_MAX = 3
// Общих карт — от 3 до 5 или ни одной (#391)
export const OWN_BOARD_MIN = 3
export const OWN_BOARD_MAX = 5
// Карт стола с руками (#331) — не больше
export const OWN_PRE_BOARD_MAX = 1
// Бордов (#336) — не больше
export const OWN_BOARDS_MAX = 5
// Своих игр за столом — не больше
export const OWN_GAMES_MAX = 8
// Мест за столом — не больше, сколько бы карт ни хватало
export const SEATS_MAX = 10
// Обменов в дро (#392) — не больше; карт на руках — ровно столько; мест за столом — не больше, хотя карт хватило бы на
// десятерых: вне рук всегда остаётся 22 карты — на обмен всех пяти хватает любому
export const OWN_DRAWS_MAX = 3
export const DRAW_HOLE = 5
export const DRAW_SEATS_MAX = 6
// Бадуги (#394): мест больше — на руках не больше 32 карт, вне рук остаётся 20: на обмен всех четырёх хватает любому
export const BADUGI_SEATS_MAX = 8
// Стада (#395): семерым по семь карт нужно 49 из 52 — общей карты на последней улице не бывает; у пятикарточного карт
// хватило бы и на большее, но стол на семь мест по решению (Р-128)
export const STUD_SEATS_MAX = 7
// Открытых карт у стада — всегда столько, у обоих видов
export const STUD_UP = 4

const FIELDS = ['id', 'name', 'hole', 'up', 'fromHand', 'deck', 'order', 'board', 'limit', 'hiLo', 'lowMax', 'preBoard', 'boards', 'reveal', 'flipAny', 'discard', 'lowball', 'draw', 'stud', 'bringIn']
const REVEAL_FIELDS = ['after', 'count'] // и у сброса (#388)
// После сброса (#388) на руках — не меньше стольких карт, а вместе с картами стола — на пятёрку
export const OWN_KEPT_MIN = 2
const FIVE = 5

export const HI_LO_DECK_ERROR = 'Хай/лоу — только с колодой 52: в 36 картах лоу не собрать'
// Круги стола по порядку — имена кругов торгов после раздачи рук
const BOARD_STREETS: Street[] = ALL_STREETS.slice(1)

export function isOwnGameId(id: unknown): id is OwnGameId {
  return typeof id === 'string' && id.startsWith(OWN_PREFIX)
}

// Почему описание не годится; годится — null. Строка — для человека: её показывает и сервер (отказ 400)
export function ownGameError(x: unknown): string | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return 'Своя игра — не описание игры'
  const g = x as Record<string, unknown>
  const extra = Object.keys(g).find((k) => !FIELDS.includes(k))
  if (extra !== undefined) return `В описании своей игры лишнее поле «${extra}»`
  if (typeof g.id !== 'string' || !/^own-[A-Za-z0-9_-]{1,40}$/.test(g.id)) return 'Своя игра без верного id'
  if (typeof g.name !== 'string' || g.name.trim() === '') return 'У своей игры нет названия'
  if ([...g.name].length > OWN_NAME_MAX) return `Название своей игры — не длиннее ${OWN_NAME_MAX} знаков`
  const name = `„${g.name}“`
  if (!isInt(g.hole) || g.hole < OWN_HOLE_MIN || g.hole > OWN_HOLE_MAX) {
    return `${name}: карт на руках — от ${OWN_HOLE_MIN} до ${OWN_HOLE_MAX}`
  }
  if (g.up !== undefined && (!isInt(g.up) || g.up < 0 || g.up >= g.hole)) {
    return `${name}: открытых карт — от 0 до ${g.hole - 1}, хотя бы одна закрытая`
  }
  if (g.deck !== 52 && g.deck !== 36) return `${name}: колода — 52 или 36 карт`
  if (g.order !== 'standard' && g.order !== 'shortdeck') return `${name}: старшинство — обычное или как в шорт-деке`
  if (g.limit !== 'nolimit' && g.limit !== 'pot' && g.limit !== 'fixed') {
    return `${name}: лимит — без лимита, пот-лимит или фикс-лимит`
  }
  if (g.hiLo !== undefined && typeof g.hiLo !== 'boolean') return `${name}: хай/лоу — да или нет`
  if (g.hiLo === true && g.deck !== 52) return HI_LO_DECK_ERROR
  if (g.lowMax !== undefined) {
    if (g.hiLo !== true) return `${name}: квалификатор лоу — только у хай/лоу`
    if (g.lowMax !== 7 && g.lowMax !== 9 && g.lowMax !== null) return `${name}: квалификатор лоу — без, 7, 8 или 9 (8 — когда не задан)`
  }
  if (g.lowball !== undefined) {
    if (g.lowball !== '2-7' && g.lowball !== 'A-5' && g.lowball !== 'badugi') {
      return `${name}: лоуболл — 2-7, A-5 или бадуги (старшая рука — когда не задан)`
    }
    const what = g.lowball === 'badugi' ? 'бадуги' : 'лоуболл'
    if (g.hiLo === true) return `${name}: ${what} — не вместе с хай/лоу: весь банк берёт одна рука`
    if (g.deck !== 52) return `${name}: ${what} — только с колодой 52`
    if (g.order !== 'standard') return `${name}: ${what} — не вместе со старшинством как в шорт-деке`
    if (g.lowball === 'badugi' && g.draw === undefined) return `${name}: бадуги — только с обменом карт, от 1 до ${OWN_DRAWS_MAX} обменов`
  }
  if (g.preBoard !== undefined && (!isInt(g.preBoard) || g.preBoard < 0 || g.preBoard > OWN_PRE_BOARD_MAX)) {
    return `${name}: карт стола с руками — от 0 до ${OWN_PRE_BOARD_MAX}`
  }
  if (g.boards !== undefined && (!isInt(g.boards) || g.boards < 2 || g.boards > OWN_BOARDS_MAX)) {
    return `${name}: бордов — от 2 до ${OWN_BOARDS_MAX} (1 — когда не задано)`
  }
  if (!Array.isArray(g.board) || g.board.length < 1 || g.board.length > OWN_ROUNDS_MAX) {
    return `${name}: кругов карт стола — от 1 до ${OWN_ROUNDS_MAX}`
  }
  if (!g.board.every((n) => isInt(n) && n >= OWN_ROUND_MIN && n <= OWN_ROUND_MAX)) {
    return `${name}: в круге стола — от ${OWN_ROUND_MIN} до ${OWN_ROUND_MAX} карт`
  }
  // Стад (#395) — раньше остального, и обмена: раскладка готовая, строка — о ней
  if (g.stud !== undefined) {
    const error = studError(g as OwnGame)
    if (error) return `${name}: ${error}`
  }
  // Bring-in (#397): только true — «от кнопки» пишется без поля
  if (g.bringIn !== undefined) {
    if (g.bringIn !== true) return `${name}: bring-in — да или без поля`
    if (g.stud === undefined) return `${name}: bring-in — только у стада: его ставит младшая открытая карта`
    if (g.limit !== 'fixed') return `${name}: bring-in — только с фикс-лимитом`
  }
  // Обмен (#392) — раньше остального: его границы уже, и строка — о нём
  if (g.draw !== undefined) {
    const error = drawError(g as OwnGame)
    if (error) return `${name}: ${error}`
  }
  // Всего карт стола — с картой, сданной с руками (#331)
  const board = boardTotal(g as Pick<OwnGame, 'board' | 'preBoard'>)
  if (board !== 0 && (board < OWN_BOARD_MIN || board > OWN_BOARD_MAX)) {
    return `${name}: карт стола — от ${OWN_BOARD_MIN} до ${OWN_BOARD_MAX}, а не ${board}`
  }
  // Без общих карт (#391): рука — из своих. Сброс — ниже, общей проверкой: после него своих тоже не меньше пяти.
  // Бадуги (#394) — рука из одной–четырёх карт: число карт на руках уже проверил drawError
  if (board === 0) {
    if (g.hole < FIVE && g.lowball !== 'badugi') return `${name}: без карт стола рука — из своих: карт на руках — не меньше ${FIVE}, а не ${g.hole}`
    if (g.fromHand !== 'any') return `${name}: без карт стола рука — любые из своих, «ровно N из руки» не бывает`
    if (g.boards !== undefined) return `${name}: без карт стола бордов нет — несколько не выбрать`
  }
  if (g.fromHand !== 'any') {
    const most = Math.min(g.hole, 5)
    if (!isInt(g.fromHand) || g.fromHand < 1 || g.fromHand > 5) return `${name}: из руки — любые или ровно от 1 до ${most}`
    if (g.fromHand > g.hole) return `${name}: из руки ровно ${g.fromHand}, а карт на руках ${g.hole}`
    // bestHand берёт со стола ровно 5 − N
    if (board < 5 - g.fromHand) return `${name}: из руки ровно ${g.fromHand} — нужно карт стола ${5 - g.fromHand}, а их ${board}`
  }
  if (g.reveal !== undefined) {
    const error = revealError(g.reveal, g.board.length + 1, g.hole - (isInt(g.up) ? g.up : 0))
    if (error) return `${name}: ${error}`
  }
  // Открыть по желанию (#341): только true — «нельзя» пишется без поля
  if (g.flipAny !== undefined && g.flipAny !== true) return `${name}: открыть по желанию — да или без поля`
  const own = g as OwnGame
  if (g.discard !== undefined) {
    const error = discardError(own)
    if (error) return `${name}: ${error}`
  }
  // Карты стола — на каждый борд (#336): за стол должны сесть хотя бы двое
  if (seatsFor(own) < 2) return `${name}: на 2 игроков с ${boardsOfOwn(own)} бордами карт не хватит`
  return null
}

// Открытие (#340): после круга торгов 1…rounds − 1 (после последнего открывать незачем — вскрытие), открыть
// 1…closed закрытых. Годится — null
function revealError(r: unknown, rounds: number, closed: number): string | null {
  if (typeof r !== 'object' || r === null || Array.isArray(r)) return 'открыть свои — после какого круга и сколько карт'
  const x = r as Record<string, unknown>
  if (Object.keys(x).some((k) => !REVEAL_FIELDS.includes(k))) return 'открыть свои — после какого круга и сколько карт'
  if (!isInt(x.after) || x.after < 1 || x.after > rounds - 1) return `открыть свои — после круга торгов от 1 до ${rounds - 1}`
  if (!isInt(x.count) || x.count < 1 || x.count > closed) return `открыть свои — от 1 до ${closed} закрытых карт`
  return null
}

// Сброс (#388): после круга торгов 1…rounds − 1, от одной карты и только закрытые; оставшихся должно хватить на игру.
// Остальные поля описания уже проверены. Годится — null
function discardError(g: OwnGame): string | null {
  const d: unknown = g.discard
  if (typeof d !== 'object' || d === null || Array.isArray(d)) return 'сброс — после какого круга и сколько карт'
  const x = d as Record<string, unknown>
  if (Object.keys(x).some((k) => !REVEAL_FIELDS.includes(k))) return 'сброс — после какого круга и сколько карт'
  if (g.reveal !== undefined) return 'сброс — не вместе с «открыть свои»'
  if (g.flipAny !== undefined) return 'сброс — не вместе с «открыть по желанию»'
  const rounds = g.board.length + 1
  if (!isInt(x.after) || x.after < 1 || x.after > rounds - 1) return `сброс — после круга торгов от 1 до ${rounds - 1}`
  if (!isInt(x.count) || x.count < 1) return 'сброс — хотя бы одна карта'
  const closed = g.hole - upOf(g)
  if (x.count > closed) return `сбросить можно только закрытые карты — не больше ${closed}`
  const left = g.hole - x.count
  if (g.fromHand !== 'any' && left < g.fromHand) return `из руки ровно ${g.fromHand}, а после сброса на руках останется ${left}`
  const board = boardTotal(g)
  if (board === 0 && left < FIVE) return `без карт стола рука — из своих, а после сброса на руках останется ${left} — на ${FIVE} карт не хватит`
  if (left + board < FIVE) return `после сброса на руках ${left} и на столе ${board} — на руку из ${FIVE} карт не хватит`
  if (left < OWN_KEPT_MIN) return `после сброса на руках — не меньше ${OWN_KEPT_MIN} карт, а останется ${left}`
  return null
}

// Обмен (дро, #392): сколько раз и с чем не сочетается. Поля до карт стола уже проверены по отдельности; reveal, discard
// и flipAny — ещё нет, но вместе с обменом их не бывает вовсе. Годится — null
function drawError(g: OwnGame): string | null {
  const n: unknown = g.draw
  if (!isInt(n) || n < 1 || n > OWN_DRAWS_MAX) return `обменов — от 1 до ${OWN_DRAWS_MAX} (без обмена — когда не задано)`
  if (g.lowball === 'badugi') {
    if (g.hole !== BADUGI_HOLE) return `бадуги — только с ${BADUGI_HOLE} картами на руках, а не ${g.hole}`
  } else if (g.hole !== DRAW_HOLE) return `обмен — только с ${DRAW_HOLE} картами на руках, а не ${g.hole}`
  if (upOf(g) > 0) return 'обмен — только когда все карты закрытые, без открытых'
  if (g.deck !== 52) return 'обмен — только с колодой 52'
  if (g.fromHand !== 'any') return 'обмен — рука из любых своих карт, «ровно N из руки» не бывает'
  if (g.hiLo === true) return 'обмен — не вместе с хай/лоу'
  if (preBoardOf(g) > 0) return 'обмен — не вместе с картой стола с руками'
  if (g.boards !== undefined) return 'обмен — не вместе с несколькими бордами'
  if (g.discard !== undefined) return 'обмен — не вместе со сбросом'
  if (g.reveal !== undefined) return 'обмен — не вместе с «открыть свои»'
  if (g.flipAny !== undefined) return 'обмен — не вместе с «открыть по желанию»'
  if (g.board.some((c) => c !== 0)) return 'обмен — только без общих карт'
  if (g.board.length !== n) return `обменов ${n} — кругов торгов должно быть ${n + 1}, а их ${g.board.length + 1}`
  return null
}

// Стад (#395): вид и поля, которые обязаны ему отвечать; с чем не сочетается. Поля до карт стола уже проверены по
// отдельности; reveal, discard, flipAny и draw — ещё нет, но вместе со стадом их не бывает вовсе. Годится — null
function studError(g: OwnGame): string | null {
  const n: unknown = g.stud
  if (n !== 5 && n !== 7) return 'стад — на 5 или на 7 карт (не стад — когда не задано)'
  if (g.hole !== n) return `стад на ${n} карт — и на руках ${n}, а не ${g.hole}`
  if (upOf(g) !== STUD_UP) return `стад — открытых карт всегда ${STUD_UP}, а не ${upOf(g)}`
  if (g.deck !== 52) return 'стад — только с колодой 52'
  if (g.fromHand !== 'any') return 'стад — рука из любых своих карт, «ровно N из руки» не бывает'
  if (g.lowball === 'badugi') return 'стад — не вместе с бадуги'
  if (preBoardOf(g) > 0) return 'стад — не вместе с картой стола с руками'
  if (g.boards !== undefined) return 'стад — не вместе с несколькими бордами'
  if (g.discard !== undefined) return 'стад — не вместе со сбросом'
  if (g.draw !== undefined) return 'стад — не вместе с обменом карт'
  if (g.reveal !== undefined) return 'стад — не вместе с «открыть свои»'
  if (g.flipAny !== undefined) return 'стад — не вместе с «открыть по желанию»'
  if (g.board.some((c) => c !== 0)) return 'стад — только без общих карт'
  const rounds = STUD_DEALS[n].length
  if (g.board.length + 1 !== rounds) return `стад на ${n} карт — кругов торгов должно быть ${rounds}, а их ${g.board.length + 1}`
  return null
}

// Сколько бордов у описания (#336): нет поля — один
export function boardsOfOwn(game: Pick<OwnGame, 'boards'>): number {
  return game.boards ?? 1
}

// Сколько из карт на руках открытых: нет поля — 0
export function upOf(game: Pick<OwnGame, 'up'>): number {
  return game.up ?? 0
}

// Сколько карт стола сдаётся с руками (#331): нет поля — 0
export function preBoardOf(game: Pick<OwnGame, 'preBoard'>): number {
  return game.preBoard ?? 0
}

// Всего карт стола: с руками и по кругам
export function boardTotal(game: Pick<OwnGame, 'board' | 'preBoard'>): number {
  return preBoardOf(game) + game.board.reduce((a, b) => a + b, 0)
}

// Описание (уже проверенное ownGameError) — в GameDef: раздача рук (сначала закрытые по кругу, затем открытые —
// dealRound), с ними карты стола «с руками» (#331) — в том же круге preflop, после рук; затем круги стола.
// Квалификатор лоу — в варианте (lowMax), только если задан: без поля — 8, как у описаний до #331. Лоуболл (#390) — там же
export function ownGameDef(game: OwnGame): GameDef {
  const variant: Variant = {
    deck: game.deck,
    fromHand: game.fromHand,
    order: game.order === 'shortdeck' ? SHORT_DECK.order : HOLDEM.order,
    ...(game.hiLo && game.lowMax !== undefined ? { lowMax: game.lowMax } : {}),
    ...(game.lowball ? { lowball: game.lowball } : {}),
  }
  const up = upOf(game)
  const pre = preBoardOf(game)
  // Открытие (#340): шаг flip — в начале круга после круга торгов reveal.after, до его карт стола
  const reveal = game.reveal
  // Сброс (#388): шаг discard — там же, первым в круге после discard.after
  const discard = game.discard
  const rounds: GameRound[] = game.stud ? studRounds(game.stud) : [
    { street: 'preflop', deal: [{ kind: 'hole', down: game.hole - up, up }, ...(pre > 0 ? [{ kind: 'board' as const, count: pre }] : [])] },
    ...game.board.map((count, i) => ({
      street: BOARD_STREETS[i],
      deal: [
        // Обмен (#392) — в каждом круге, кроме первого: после прошлых торгов, до новых
        ...(game.draw !== undefined ? [{ kind: 'draw' as const, count: game.hole }] : []),
        ...(discard?.after === i + 1 ? [{ kind: 'discard' as const, count: discard.count }] : []),
        ...(reveal?.after === i + 1 ? [{ kind: 'flip' as const, count: reveal.count }] : []),
        { kind: 'board' as const, count },
      ],
    })),
  ]
  const boards = boardsOfOwn(game)
  return {
    id: game.id,
    name: game.name,
    variant,
    rounds,
    ...(game.hiLo ? { hiLo: true as const } : {}),
    ...(boards > 1 ? { boards } : {}),
    ...(game.flipAny ? { flipAny: true as const } : {}),
    ...(game.bringIn ? { bringIn: true as const } : {}),
  }
}

// Круги стада (#395): в каждом — свой шаг hole по раскладке вида, карты на стол не кладутся вовсе
function studRounds(stud: OwnStud): GameRound[] {
  return STUD_DEALS[stud].map((cards, i) => ({ street: ALL_STREETS[i], deal: [{ kind: 'hole', ...cards }] }))
}

// Сколько мест за столом своей игры:игроки × карты на руках + карты стола × борды (#336) ≤ колода, но не больше
// SEATS_MAX. Со сбросом (#388) — по картам до него: сброшенные в колоду не возвращаются. С обменом (#392) — не больше
// DRAW_SEATS_MAX, у бадуги (#394) — BADUGI_SEATS_MAX, у стада (#395) — STUD_SEATS_MAX
export function seatsFor(game: OwnGame): number {
  return Math.min(seatsCap(game), Math.floor((game.deck - boardTotal(game) * boardsOfOwn(game)) / game.hole))
}

function seatsCap(game: OwnGame): number {
  if (game.stud !== undefined) return STUD_SEATS_MAX
  if (game.draw !== undefined) return game.lowball === 'badugi' ? BADUGI_SEATS_MAX : DRAW_SEATS_MAX
  return SEATS_MAX
}

// Свои игры стола: список до OWN_GAMES_MAX верных описаний без повторов id, и каждой хватает карт на maxSeats. null —
// места не проверяются: за столом «Программа вечера» (#421), она неподходящую игру пропускает (programError)
export function ownGamesError(games: unknown, maxSeats: number | null): string | null {
  if (!Array.isArray(games)) return 'Свои игры — списком'
  if (games.length > OWN_GAMES_MAX) return `Своих игр за столом — не больше ${OWN_GAMES_MAX}`
  const ids = new Set<unknown>()
  for (const g of games) {
    const error = ownGameError(g)
    if (error) return error
    const own = g as OwnGame
    if (ids.has(own.id)) return `Своя игра „${own.name}“ — дважды`
    ids.add(own.id)
    const seats = seatsFor(own)
    // У обмена (#392) и стада (#395) предел — не от нехватки карт
    const short = own.draw === undefined && own.stud === undefined
    if (maxSeats !== null && maxSeats > seats) return `„${own.name}“: за столом не больше ${seats}${short ? ' — карт на всех не хватит' : ''}`
  }
  return null
}

// Свои игры из памяти телефона или копии (#224): верные описания без повторов id, по порядку; битые — мимо,
// не список — пусто
export function parseOwnGames(raw: unknown): OwnGame[] {
  if (!Array.isArray(raw)) return []
  const out: OwnGame[] = []
  for (const g of raw) {
    if (ownGameError(g) === null && !out.some((o) => o.id === (g as OwnGame).id)) out.push(g as OwnGame)
  }
  return out
}

function isInt(x: unknown): x is number {
  return typeof x === 'number' && Number.isInteger(x)
}
