import { FeedbackButton } from './Feedback'
import { HELP_VALUES, helpGroups, helpHref, helpSectionById, isGuide, type HelpSection } from './helpText'

// Адрес в тексте раздела — ссылкой; подпись — читаемая, без %20
const URL_PART = /(https:\/\/\S+)/

function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_PART).map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer">
            {decodeURI(part)}
          </a>
        ) : (
          part
        ),
      )}
    </>
  )
}

// Открытый раздел (Р-131): что это, шаги нумерованным списком, «Пример», подробности — свёрнутыми строками.
// Раздел прежнего вида (#245) — абзацами, как раньше
function Section({ section }: { section: HelpSection }) {
  if (!isGuide(section)) {
    return (
      <article className="card help-section">
        <h2>{section.title}</h2>
        {section.text.map((p, i) => (
          <p key={i}>
            <Linked text={p} />
          </p>
        ))}
      </article>
    )
  }
  return (
    <article className="card help-section">
      <h2>{section.title}</h2>
      <p className="help-about">{section.about}</p>
      <ol className="help-steps">
        {section.steps.map((s, i) => (
          <li key={i}>
            <Linked text={s} />
          </li>
        ))}
      </ol>
      <div className="help-example">
        <h3>Пример</h3>
        <p>{section.example}</p>
      </div>
      {section.more.map((m) => (
        <details key={m.title} className="help-more">
          <summary>{m.title}</summary>
          {m.text.map((p, i) => (
            <p key={i}>
              <Linked text={p} />
            </p>
          ))}
        </details>
      ))}
    </article>
  )
}

// Справка (Р-131, как у ТоргСина): чипы шести групп, под ними — разделы открытой группы строками, ниже — открытый
// раздел. Адрес #/help/<id> открывает раздел; без него и с неизвестным — первый раздел первой группы
export function HelpScreen({ id }: { id: string | null }) {
  const groups = helpGroups(HELP_VALUES)
  const { group, section } = helpSectionById(groups, id)
  return (
    <main className="screen">
      <header className="bar">
        <a className="bar-link" href="#/">
          ← Игры
        </a>
      </header>
      <h1>Справка</h1>

      <nav className="help-chips" aria-label="Группы справки">
        {groups.map((g) => (
          <a key={g.title} className="help-chip" href={helpHref(g.sections[0].id)} aria-current={g === group ? 'true' : undefined}>
            {g.title}
          </a>
        ))}
      </nav>

      <nav className="help-list" aria-label={`Разделы: ${group.title}`}>
        {group.sections.map((s) => (
          <a key={s.id} className="help-row" href={helpHref(s.id)} aria-current={s === section ? 'page' : undefined}>
            {s.title}
          </a>
        ))}
      </nav>

      <Section key={section.id} section={section} />

      {/* #363, Р-132: отзыв разработчику — то же окно, что внизу «Настроек» */}
      <p className="feedback-lead">Нашли ошибку или есть идея — напишите, отзыв увидит только разработчик.</p>
      <FeedbackButton screen="help" />
    </main>
  )
}
