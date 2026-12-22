import {
  BOMB_BOARDS_CHOICES,
  bombPotForm,
  bombPotNote,
  bombPotOf,
  bombPotShown,
  bombSettingsError,
  roomBombPot,
  type BombPotForm,
} from '../calc/bombPot'
import { parseChips } from '../calc/format'
import type { Look } from '../calc/pokerLook'
import { timeBankOf, turnSecondsOf } from '../calc/pokerTimer'
import { ownGameLine } from '../calc/ownGameForm'
import {
  choiceLimit,
  GAME_CHOICES,
  gameHasBoards,
  RUNS_BOARDS_NOTE,
  gameNote,
  limitChoices,
  MAX_RUNS_CHOICES,
  MIX_SHARE_CHOICES,
  MUCK_CHOICES,
  ownLeftOutNote,
  ownSeatsNote,
  pickLimit,
  roomGameChoice,
  roomOwnGames,
  roomSettings,
  type GameChoice,
  type QuickRoom,
  type RoomChoice,
} from '../calc/quickRoom'
import type { OwnGame } from '../poker/ownGame'
import { formSettings, tournamentFormOf, type TournamentForm } from '../calc/tournamentForm'
import type { CardsMode } from '../poker/game'
import { MIX_SHARE_DEFAULT, MIX_VOTE_MS, type MixShare } from '../poker/mix'
import { RUN_VOTE_MS, type MaxRuns } from '../poker/runs'
import { BOMB_BB_MAX, BOMB_BB_MIN, MUCK_VOTE_MS, type MuckMode } from '../poker/table'
import { HudFields } from './Hud'
import { LookFields } from './LookFields'
import { TimerFields, timerForm, type TimerForm } from './TimerFields'
import { FormatFields } from './Tournament'

// Поля стола «Новой комнаты» (#127) — одни у формы и у своей «Быстрой комнаты» в «Настройках» (Р-62):
// всё, кроме игроков, «Вы за столом» и пароля. Числа — строками, как их набрал ведущий
export type RoomForm = {
  sb: string
  bb: string
  stack: string
  cards: CardsMode
  variant: GameChoice
  timer: TimerForm
  look: Look
  format: TournamentForm
  publicHud: boolean
  liveHand: boolean // ход раздачи по касанию банка (#258)
  mix: MixShare | null
  maxRuns: MaxRuns
  muck: MuckMode | null // вскрытие (#279): null — все открывают
  bombPot: BombPotForm // бомб-пот (#339): только кэш с картами на телефонах
}

// Форма из уже разобранного выбора; stack — строкой (пусто — пока не прочитан закуп по умолчанию).
// own — свои игры телефона (#225): выбранной своей там нет или карты живые — холдем
export function roomFormOf(room: QuickRoom, stack: string, players: number, own: OwnGame[]): RoomForm {
  return {
    sb: String(room.sb),
    bb: String(room.bb),
    stack,
    cards: room.cards,
    variant: roomGameChoice(room.cards, room.variant, own),
    timer: timerForm(room.turnSeconds, room.autoStart, room.timeBank ?? null),
    look: room.look,
    format: tournamentFormOf(room.format, players),
    publicHud: room.publicHud,
    liveHand: room.liveHand !== false,
    mix: room.mix ?? null,
    maxRuns: room.maxRuns ?? 1,
    muck: room.muck ?? null,
    bombPot: bombPotForm(room.bombPot),
  }
}

// Разбор формы — как у «Создать комнату»; что-то не годится — null (подсказки показывают поля).
// Своей игры уже нет на телефоне (own) — холдем (#225). Бомб-пот (#339): поле не годится или стол откажет
// (карт не хватит) — тоже null
export function roomChoiceOf(form: RoomForm, own: OwnGame[]): RoomChoice | null {
  const choice = choiceOf(form, own)
  return choice && roomBombError(form, own) === null ? choice : null
}

// Строка под полями бомб-пота (#339): поле не годится или стол откажет — та же строка, что скажет стол
// («Бомб-пот: не больше 3 бордов — карт не хватит на 9 игроков в омахе»); полей нет или всё годится — null
export function roomBombError(form: RoomForm, own: OwnGame[]): string | null {
  const bomb = roomBombPot(form.bombPot, form.cards, form.format.format)
  if (!bomb.ok) return bomb.error
  const choice = choiceOf(form, own)
  return choice ? bombSettingsError(roomSettings(choice, own)) : null
}

function choiceOf(form: RoomForm, own: OwnGame[]): RoomChoice | null {
  const sb = parseChips(form.sb)
  const bb = parseChips(form.bb)
  const stack = parseChips(form.stack)
  const turn = turnSecondsOf(form.timer.choice, form.timer.text)
  const game = formSettings(form.format)
  const bomb = roomBombPot(form.bombPot, form.cards, form.format.format)
  if (sb === null || bb === null || sb > bb || stack === null || !turn.ok || !game.ok) return null
  return {
    sb,
    bb,
    startingStack: stack,
    cards: form.cards,
    variant: roomGameChoice(form.cards, form.variant, own),
    turnSeconds: turn.seconds,
    timeBank: timeBankOf(turn.seconds, form.timer.bank),
    autoStart: form.timer.autoStart,
    look: form.look,
    format: game.settings,
    publicHud: form.publicHud,
    ...(form.liveHand ? {} : { liveHand: false }),
    mix: form.mix,
    maxRuns: form.maxRuns,
    ...(form.muck ? { muck: form.muck } : {}),
    ...(bomb.ok && bomb.bombPot ? { bombPot: bomb.bombPot } : {}),
  }
}

// players — сколько играют: призы турнира по умолчанию — по ним; own — свои игры телефона (#225)
export function RoomFields(props: { form: RoomForm; players: number; own: OwnGame[]; onChange: (form: RoomForm) => void }) {
  const { form, players, own, onChange } = props
  const set = (change: Partial<RoomForm>) => onChange({ ...form, ...change })
  const game = formSettings(form.format)
  const cards = form.cards
  const variant = roomGameChoice(cards, form.variant, own)
  // #225: мест меньше обычного — из-за какой своей игры; #393: своих игр больше, чем берёт стол, — кто не войдёт
  const table = { cards, variant, mix: form.mix }
  const seatsNote = ownSeatsNote(roomOwnGames(table, own))
  const leftOutNote = ownLeftOutNote(table, own)
  return (
    <>
      <TableFields
        sb={[form.sb, (sb) => set({ sb })]}
        bb={[form.bb, (bb) => set({ bb })]}
        stack={[form.stack, (stack) => set({ stack })]}
        tournament={form.format.format === 'tournament'}
      />
      {/* #78: кэш с анте или турнир; призы по умолчанию — по отмеченным, гостей до входа не видно */}
      <FormatFields form={form.format} players={players} stack={form.stack} onChange={(format) => set({ format })} />
      {!game.ok && <p className="warn">{game.error}</p>}

      {/* Р-23: стол на одном телефоне — только живые, выбора там нет */}
      <fieldset className="players-pick">
        <legend className="muted">Карты</legend>
        <div className="row">
          {CARDS_MODES.map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              className={cards === mode ? 'big primary grow' : 'big grow'}
              aria-pressed={cards === mode}
              onClick={() => set({ cards: mode, variant: roomGameChoice(mode, form.variant, own) })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="muted">
          {cards === 'live'
            ? 'Настоящая колода на столе; банк после торгов отдаёт ведущий.'
            : 'Программа тасует и раздаёт: у каждого свои карты на своём телефоне, банк раздаётся сам.'}
        </p>
      </fieldset>

      {/* #225: свои игры — только с картами на телефонах */}
      <GameFields
        choice={variant}
        phones={cards === 'phones'}
        own={cards === 'phones' ? own : undefined}
        onChange={(variant) => set({ variant })}
      />
      {/* #166: «Микс» — только карты на телефонах */}
      {cards === 'phones' && <MixFields mix={form.mix} onChange={(mix) => set({ mix })} />}
      {leftOutNote && <p className="muted">{leftOutNote}</p>}
      {seatsNote && <p className="muted">{seatsNote}</p>}
      {/* #167: «Прогнать несколько раз» — только карты на телефонах, кэш и турнир */}
      {cards === 'phones' && (
        <RunsFields
          max={form.maxRuns}
          boards={gameHasBoards(variant.game, own)}
          onChange={(maxRuns) => set({ maxRuns })}
        />
      )}
      {/* #279: «Вскрытие» — только карты на телефонах */}
      {cards === 'phones' && <MuckFields muck={form.muck} onChange={(muck) => set({ muck })} />}
      {/* #339: бомб-пот — только кэш с картами на телефонах; турнир или живые — полей нет, в настройки не идёт */}
      {bombPotShown(cards, form.format.format) && (
        <BombPotFields form={form.bombPot} error={roomBombError(form, own)} onChange={(bombPot) => set({ bombPot })} />
      )}

      {/* #75: стол на одном телефоне — без таймера и раздачи «сама»; запас времени (#223) — тоже только здесь */}
      <TimerFields form={form.timer} onChange={(timer) => set({ timer })} />

      <LookFields look={form.look} backs onChange={(l) => set({ look: { ...form.look, ...l } })} />
      {/* Р-59: вид стола — для всех за этим столом; свой на этом телефоне — «Вид стола» в «Настройках» */}
      <p className="muted">
        {cards === 'live' ? 'Карты живые — рубашка на экране не видна. ' : ''}Вид этого стола у всех за ним; свой — в
        «Настройках», «Вид стола».
      </p>

      {/* #79: стол на одном телефоне — HUD видят все, выбора там нет */}
      <HudFields all={form.publicHud} onChange={(publicHud) => set({ publicHud })} />
      <LiveHandField on={form.liveHand} onChange={(liveHand) => set({ liveHand })} />
    </>
  )
}

// «Вскрытие» (#279): все открывают, «Мак сам» — проигравший, кого не обязывают показывать, сбрасывает карты без показа,
// или «Мак по выбору» (#286) — он же решает сам кнопками. Выбор кнопками. Только карты на телефонах; у комнаты
// при создании и в «Настройках стола» ведущего. muck — null: все открывают
export function MuckFields({ muck, onChange }: { muck: MuckMode | null; onChange: (m: MuckMode | null) => void }) {
  return (
    <fieldset className="players-pick">
      <legend className="muted">Вскрытие</legend>
      <div className="row">
        {MUCK_CHOICES.map(([mode, label]) => (
          <button
            key={label}
            type="button"
            className={muck === mode ? 'big primary grow' : 'big grow'}
            aria-pressed={muck === mode}
            onClick={() => onChange(mode)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="muted">
        {muck === 'auto'
          ? 'Первым открывает последний, кто ставил или повышал; дальше по часовой. Чья рука хуже уже открытой, тот сбрасывает карты без показа — сам. Взявший банк открыт всегда; олл-ин без торговли — открываются все.'
          : muck === 'manual'
            ? `Первым открывает последний, кто ставил или повышал; дальше по часовой. Чья рука хуже уже открытой, тот сам решает кнопками — показать или сбросить, ${MUCK_VOTE_MS / 1000} секунд; не решил — карты открываются. Взявший банк открыт всегда; олл-ин без торговли — открываются все.`
            : 'На вскрытии все, кто дошёл, открывают карты.'}
      </p>
    </fieldset>
  )
}

// «Бомб-пот» (#339, Р-126): галочка, под ней взнос в ББ, «сам каждые N раздач» (0 — только по кнопке ведущего)
// и борды кнопками; подпись — что это такое. error — строка поля или стола (карт не хватит). У комнаты при создании
// и в «Настройках стола» ведущего; только кэш с картами на телефонах
export function BombPotFields(props: { form: BombPotForm; error: string | null; disabled?: boolean; onChange: (f: BombPotForm) => void }) {
  const { form, error, disabled, onChange } = props
  const set = (change: Partial<BombPotForm>) => onChange({ ...form, ...change })
  const parsed = bombPotOf(form)
  return (
    <fieldset className="players-pick bomb-fields">
      <legend className="muted">Бомб-пот</legend>
      <label className="check">
        <input type="checkbox" checked={form.on} disabled={disabled} onChange={(e) => set({ on: e.target.checked })} />
        Бомб-пот за этим столом
      </label>
      {form.on && (
        <>
          <div className="draft-grid">
            <label className="field">
              Взнос, ББ
              <input inputMode="numeric" pattern="[0-9 ]*" disabled={disabled} value={form.bb} onChange={(e) => set({ bb: e.target.value })} />
            </label>
            <label className="field">
              Сам каждые N раздач
              <input
                inputMode="numeric"
                pattern="[0-9 ]*"
                disabled={disabled}
                value={form.every}
                onChange={(e) => set({ every: e.target.value })}
              />
            </label>
          </div>
          <p className="muted">
            Взнос — от {BOMB_BB_MIN} до {BOMB_BB_MAX} ББ; 0 раздач — только по кнопке ведущего.
          </p>
          <p className="muted">Бордов</p>
          <div className="row">
            {BOMB_BOARDS_CHOICES.map((n) => (
              <button
                key={n}
                type="button"
                className={form.boards === n ? 'big primary grow' : 'big grow'}
                aria-pressed={form.boards === n}
                disabled={disabled}
                onClick={() => set({ boards: n })}
              >
                {n}
              </button>
            ))}
          </div>
          {parsed.ok && parsed.bombPot && <p className="muted">{bombPotNote(parsed.bombPot)}</p>}
          {error && <p className="warn">{error}</p>}
        </>
      )}
    </fieldset>
  )
}

// «Ход раздачи по касанию банка» (#258): галочка стола — у комнаты при создании и в «Настройках стола» ведущего,
// у стола с ботами — в «⚙ Стол», у стола на одном телефоне — при создании. Выкл скрывает только панель
export function LiveHandField(props: { on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  const { on, onChange, disabled } = props
  return (
    <fieldset className="players-pick">
      <legend className="muted">Ход раздачи</legend>
      <label className="check">
        <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        Ход раздачи по касанию банка
      </label>
      <p className="muted">
        {on
          ? 'Касание банка за столом — кто что сделал по улицам в этой раздаче. Подсказка для удобства, не тайна: те же ходы — в истории раздач.'
          : 'Касание банка панель не открывает. Ходы всё равно записываются — в истории раздач и для HUD.'}
      </p>
    </fieldset>
  )
}

const CARDS_MODES: [CardsMode, string][] = [
  ['live', 'Живые'],
  ['phones', 'На телефонах'],
]

// «Покер» — игра (GAME_CHOICES) и лимит холдема и омахи (#80, #334, limitChoices); «Игра» в форме уже есть — кэш
// или турнир (#78). own (#225) — свои игры телефона после трёх встроенных; нет поля — своих игр здесь не бывает
// (стол на этом телефоне, живые карты)
export function GameFields(props: { choice: GameChoice; phones: boolean; own?: OwnGame[]; onChange: (c: GameChoice) => void }) {
  const { choice, phones, own, onChange } = props
  const limits = limitChoices(choice.game)
  const chosenLimit = choiceLimit(choice)
  const mine = own?.find((g) => g.id === choice.game)
  return (
    <fieldset className="players-pick">
      <legend className="muted">Покер</legend>
      <div className="amounts">
        {GAME_CHOICES.map(([game, label]) => (
          <button
            key={game}
            type="button"
            className={choice.game === game ? 'big primary' : 'big'}
            aria-pressed={choice.game === game}
            onClick={() => onChange({ ...choice, game })}
          >
            {label}
          </button>
        ))}
        {own?.map((g) => (
          <button
            key={g.id}
            type="button"
            className={choice.game === g.id ? 'big primary' : 'big'}
            aria-pressed={choice.game === g.id}
            onClick={() => onChange({ ...choice, game: g.id })}
          >
            {g.name}
          </button>
        ))}
      </div>
      {own?.length === 0 && <p className="muted">Свои игры — «Настройки» → «Свои игры»</p>}
      {mine && <p className="muted">{ownGameLine(mine)}</p>}
      {limits.length > 0 && (
        <>
          <p className="muted">Лимит</p>
          <div className="row">
            {limits.map(([limit, label]) => (
              <button
                key={limit}
                type="button"
                className={chosenLimit === limit ? 'big primary grow' : 'big grow'}
                aria-pressed={chosenLimit === limit}
                onClick={() => onChange(pickLimit(choice, limit))}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {!mine && <p className="muted">{gameNote(choice, phones)}</p>}
    </fieldset>
  )
}

// «Микс» (#166, Р-57): батон предлагает игру перед раздачей, остальные голосуют; смена — если «против»
// не больше выбранной доли. mix — доля или null (выкл)
function MixFields({ mix, onChange }: { mix: MixShare | null; onChange: (m: MixShare | null) => void }) {
  return (
    <fieldset className="players-pick">
      <legend className="muted">Микс</legend>
      <label className="check">
        <input type="checkbox" checked={mix !== null} onChange={(e) => onChange(e.target.checked ? MIX_SHARE_DEFAULT : null)} />
        Батон предлагает игру перед раздачей
      </label>
      {mix !== null && (
        <>
          <p className="muted">Сменить игру, если против не больше …</p>
          <div className="row">
            {MIX_SHARE_CHOICES.map(([share, label]) => (
              <button
                key={share}
                type="button"
                className={mix === share ? 'big primary grow' : 'big grow'}
                aria-pressed={mix === share}
                onClick={() => onChange(share)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="muted">
            Остальные голосуют «За» или «Против» {MIX_VOTE_MS / 1000} секунд, не ответил — «За». Новая игра держится, пока
            следующий батон не предложит другую.
          </p>
        </>
      )}
    </fieldset>
  )
}

// «Прогнать несколько раз» (#167, Р-58): нет / до двух / до трёх; в кэше и в турнире. boards — выбрана своя игра
// с несколькими бордами (#337): подпись, что в ней прогона нет (в «Миксе» другие игры прогоняются)
function RunsFields({ max, boards, onChange }: { max: MaxRuns; boards: boolean; onChange: (m: MaxRuns) => void }) {
  return (
    <fieldset className="players-pick">
      <legend className="muted">Прогнать несколько раз</legend>
      <div className="row">
        {MAX_RUNS_CHOICES.map(([runs, label]) => (
          <button
            key={runs}
            type="button"
            className={max === runs ? 'big primary grow' : 'big grow'}
            aria-pressed={max === runs}
            onClick={() => onChange(runs)}
          >
            {label}
          </button>
        ))}
      </div>
      {max > 1 && (
        <p className="muted">
          Все в олл-ине до ривера — каждый выбирает, сколько раз раздать оставшиеся карты, {RUN_VOTE_MS / 1000} секунд; не
          ответил — один раз. Раздают наименьшее из выбранного, каждый банк делится по бордам.
        </p>
      )}
      {boards && <p className="muted">{RUNS_BOARDS_NOTE}</p>}
    </fieldset>
  )
}

type Field = [string, (text: string) => void]

// Блайнды и стартовый стек — одни у комнаты и у стола на телефоне; в турнире блайнды — стартовые
export function TableFields({ sb, bb, stack, tournament }: { sb: Field; bb: Field; stack: Field; tournament: boolean }) {
  const sbN = parseChips(sb[0])
  const bbN = parseChips(bb[0])
  const blindsOk = sbN !== null && bbN !== null && sbN <= bbN
  return (
    <>
      <div className="draft-grid">
        <label className="field">
          {tournament ? 'Малый блайнд, старт' : 'Малый блайнд'}
          <input inputMode="numeric" pattern="[0-9 ]*" value={sb[0]} onChange={(e) => sb[1](e.target.value)} />
        </label>
        <label className="field">
          {tournament ? 'Большой блайнд, старт' : 'Большой блайнд'}
          <input inputMode="numeric" pattern="[0-9 ]*" value={bb[0]} onChange={(e) => bb[1](e.target.value)} />
        </label>
        <label className="field rebuys">
          Стартовый стек, фишек
          <input inputMode="numeric" pattern="[0-9 ]*" value={stack[0]} onChange={(e) => stack[1](e.target.value)} />
        </label>
      </div>
      {!blindsOk && <p className="warn">Блайнды — целые числа больше нуля, малый не больше большого</p>}
      {parseChips(stack[0]) === null && <p className="warn">Стек — целое число фишек больше нуля</p>}
    </>
  )
}
