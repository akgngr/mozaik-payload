'use client'
import { useState, useRef, useEffect } from 'react'
import type { Details, Guest } from '@/lib/iftar'
import { IftarCaptcha } from './IftarCaptcha'
import styles from './iftar.module.css'
// Submit on touch release before the soft keyboard can move the button.
// Cancel the synthesized click so a tap cannot advance twice.
function bindNext(button: HTMLButtonElement | null) {
  if (!button) return
  let start: Touch | undefined
  function begin(e: TouchEvent) {
    start = e.touches.length === 1 ? e.touches[0] : undefined
  }
  function finish(e: TouchEvent) {
    const end = e.changedTouches[0]
    if (!start || !end || !e.cancelable || e.touches.length || start.identifier !== end.identifier)
      return
    if (Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 12) return
    if (
      !button ||
      button.disabled ||
      !button.contains(document.elementFromPoint(end.clientX, end.clientY))
    )
      return
    e.preventDefault()
    button.form?.requestSubmit(button)
  }
  button.addEventListener('touchstart', begin, { passive: true })
  button.addEventListener('touchend', finish, { passive: false })
  return () => {
    button.removeEventListener('touchstart', begin)
    button.removeEventListener('touchend', finish)
  }
}

function formatText(field: HTMLInputElement | HTMLTextAreaElement, words = false) {
  const value = field.value
  const start = field.selectionStart
  const end = field.selectionEnd
  const formatted = value
    .toLocaleLowerCase('de-DE')
    .replace(/i\u0307/g, 'i')
    .replace(words ? /(^|[\s’'-])(\p{L})/gu : /(^|[.!?]\s+)([^\p{L}]*)(\p{L})/gu, (part) =>
      part.toLocaleUpperCase('de-DE'),
    )
  if (formatted !== value && start !== null && end !== null) {
    field.value = formatted
    field.setSelectionRange(start, end)
  }
  return formatted
}

type EventInfo = {
  id: number
  title: string
  location: string
  start: string
  description: string | null
  free: number
  closed: boolean
  waitlist: boolean
}
type Saved = EventInfo & {
  firstName: string
  lastName: string
  email: string
  phone: string | null
  portions: string
  state: string
  details: Details | null
  revision: number
  change_until: string | null
}
const blank: Details = {
  address: '',
  source: '',
  guests: [],
  food: '',
  allergy: '',
  health: false,
  allergens: '',
  wish: '',
  note: '',
  photo: false,
}
const eventTitle = (title: string) => (/^erstetag$/i.test(title.trim()) ? 'Dialog-Iftar 2027' : title)
const date = (v: string) =>
  new Date(v).toLocaleString('de-DE', {
    timeZone: 'Europe/Berlin',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  })
async function post(body: object) {
  const response = await fetch('/api/iftar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { ok: response.ok, status: response.status, data: await response.json().catch(() => ({})) }
}
export function IftarForm({ events, siteKey }: { events: EventInfo[]; siteKey?: string }) {
  const [index, select] = useState(0)
  return (
    <>
      {events.length > 1 && (
        <label className="mb-5 block font-bold">
          Iftar-Termin auswählen
          <select
            className="mt-2 block w-full rounded-xl border bg-white p-3"
            value={index}
            onChange={(e) => select(Number(e.target.value))}
          >
            {events.map((event, j) => (
              <option key={event.id} value={j}>
                {date(event.start)} · {eventTitle(event.title)}
              </option>
            ))}
          </select>
        </label>
      )}
      <Wizard siteKey={siteKey} key={events[index].id} event={events[index]} />
    </>
  )
}
export function Manage() {
  const [record, set] = useState<Saved>()
  const [error, fail] = useState(false)
  const key = useRef('')
  useEffect(() => {
    key.current ||= location.hash.slice(1)
    history.replaceState(null, '', location.pathname)
    post({ action: 'view', key: key.current })
      .then((r) => (r.ok ? set(r.data) : fail(true)))
      .catch(() => fail(true))
  }, [])
  return record ? (
    <Wizard event={record} saved={record} token={key.current} />
  ) : (
    <p>
      {error
        ? 'Dieser Link ist nicht mehr gültig. Bitte öffnen Sie den Link aus Ihrer E-Mail erneut.'
        : 'Anmeldung wird geladen …'}
    </p>
  )
}
function Wizard({
  event,
  saved,
  token,
  startEditing,
  siteKey,
}: {
  siteKey?: string
  event: EventInfo
  saved?: Saved
  token?: string
  startEditing?: boolean
}) {
  const [confirmation, setConfirmation] = useState<{ key: string; revision: number; until: string }>()
  const [editing, setEditing] = useState<Saved>()
  const [captcha, setCaptcha] = useState('')
  const [attempt, retry] = useState(0)
  const credit = saved?.state === 'confirmed' ? Number(saved.portions) : 0
  const [free, setFree] = useState(event.free + credit)
  const [waiting, wait] = useState(!saved && !free)
  const [mode, setMode] = useState(
    startEditing ? 'new' : saved ? 'manage' : !free || event.closed ? 'closed' : 'new',
  )
  useEffect(() => {
    if (mode !== 'declined') return
    const timer = window.setTimeout(() => {
      window.location.replace('/ramadan')
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [mode])
  const [i, step] = useState(0)
  const [name, setName] = useState(saved ? saved.firstName + ' ' + saved.lastName : '')
  const [email, setEmail] = useState(saved?.email || '')
  const [phone, setPhone] = useState(saved?.phone || '')
  const [d, update] = useState<Details>(
    saved?.details ?? {
      ...blank,
      guests: Array.from({ length: Math.max(0, Number(saved?.portions || 1) - 1) }, () => ({
        name: '',
        age: null,
      })),
    },
  )
  const patch = (p: Partial<Details>) => update({ ...d, ...p })
  const [accepted, accept] = useState(false)
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [notice, notify] = useState('')
  const code = useRef('')
  const heading = useRef<HTMLHeadingElement>(null)
  const guests = d.guests
  const count = guests.length + 1
  const limit = waiting ? 10 : Math.min(10, event.closed ? credit : free)
  const deadline =
    saved?.change_until && Date.parse(saved.change_until) < Date.parse(event.start)
      ? saved.change_until
      : event.start
  const canChange = Date.parse(deadline) > Date.now()
  const titles = [
    'Herzlich willkommen!',
    'Wie erreichen wir Sie per E-Mail?',
    'Telefon und Adresse',
    'Wer hat Sie eingeladen?',
    'Wer begleitet Sie?',
    'Ist alles richtig?',
    'Gibt es unter den angemeldeten Personen jemanden, der sich vegan ernährt?',
    'Haben Sie oder Ihre Begleitpersonen Lebensmittelallergien oder Unverträglichkeiten?',
    'Fotos und Videos',
  ]
  const adultCount = guests.filter((g) => g.age === null).length
  function go(index: number, m = mode) {
    fail('')
    step(index)
    setMode(m)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
    })
  }
  function setGuest(index: number, change: Partial<Guest>) {
    patch({ guests: guests.map((g, j) => (j === index ? { ...g, ...change } : g)) })
  }
  async function save(cancel = false) {
    if (busy || (!cancel && !accepted) || (siteKey && !captcha)) return
    lock(true)
    fail('')
    try {
      code.current ||= crypto.randomUUID()
      const [firstName, ...rest] = name.trim().split(/\s+/)
      const contact = {
        firstName,
        lastName: rest.join(' '),
        phone,
        email,
        accepted,
        details: { ...d, photo: !cancel },
      }
      const r = await post({
        action: cancel ? 'cancel' : saved ? 'update' : waiting ? 'wait' : 'book',
        id: event.id,
        captcha,
        code: code.current,
        key: token,
        revision: saved?.revision,
        contact,
        portions: count,
      })
      if (!r.ok) {
        if (r.data.reason === 'captcha')
          return fail(
            r.status === 503
              ? 'Sicherheitsprüfung derzeit nicht verfügbar. Bitte später erneut versuchen.'
              : 'Bitte wiederholen Sie die Sicherheitsprüfung.',
          )
        if (r.status === 403)
          return fail(
            'Zugriff verweigert (403). Bitte öffnen Sie https://mosaik-russelsheim.de/ramadan direkt im Browser.',
          )
        if (r.data.reason === 'duplicate')
          return fail(
            'Diese E-Mail-Adresse ist bereits angemeldet. Bitte nutzen Sie Ihren persönlichen Link.',
          )
        if (r.data.reason === 'stale' || r.status === 404)
          return fail('Bitte öffnen Sie den Link erneut. Die Anmeldung oder Frist hat sich geändert.')
        if (r.status === 409) {
          setFree(r.data.remaining)
          if (!saved && !r.data.remaining) {
            wait(true)
            go(0, 'closed')
            return
          }
          if (waiting && r.data.remaining >= count) wait(false)
          go(4)
          return fail('Die Verfügbarkeit hat sich geändert. Bitte prüfen Sie Ihre Gruppe.')
        }
        return fail(
          r.status === 400
            ? 'Bitte prüfen Sie Ihre Angaben und Einwilligungen.'
            : 'Keine Bestätigung. Bitte erneut versuchen. (' +
                [r.status, r.data.ref].filter(Boolean).join(' · ') +
                ')',
        )
      }
      const key = r.data.editKey || token
      if (key && r.data.state === 'confirmed') {
        setConfirmation({ key, revision: r.data.revision, until: r.data.changeUntil || event.start })
      }
      setConfirmed(r.data.state === 'confirmed')
      const status = cancel
        ? 'Ihre Anmeldung wurde storniert.'
        : r.data.state === 'waiting'
          ? 'Sie stehen auf der Warteliste. Es ist noch kein Platz reserviert.'
          : ''
      const warning =
        !cancel && !r.data.sent
          ? 'Der E-Mail-Versand konnte noch nicht bestätigt werden. Bitte melden Sie sich nicht erneut an.'
          : ''
      notify([status, warning].filter(Boolean).join(' '))
      go(0, 'done')
    } catch {
      fail('Bitte versuchen Sie es erneut.')
    } finally {
      if (siteKey) {
        setCaptcha('')
        retry((n) => n + 1)
      }
      lock(false)
    }
  }
  const options = (value: string, set: (v: string) => void) => (
    <div className={styles.pair}>
      {['ja', 'nein'].map((v) => (
        <label key={v}>
          <input
            type="radio"
            name={'choice' + i}
            required
            disabled={busy}
            checked={value === v}
            onChange={() => set(v)}
          />
          {v === 'ja' ? 'Ja' : 'Nein'}
        </label>
      ))}
    </div>
  )
  const summary = (
    <>
      <div className={styles.row}>
        <span>{name} (Sie)</span>
        <b>Erwachsen</b>
      </div>
      {guests.map((g, j) => (
        <div className={styles.row} key={j}>
          <span>{g.name || 'Begleitperson'}</span>
          <b>{g.age === null ? 'Erwachsen' : g.age === 0 ? 'Unter 1 Jahr' : g.age + ' Jahre'}</b>
        </div>
      ))}
      <p className={styles.note}>
        Insgesamt · {count} {count === 1 ? 'Person' : 'Personen'}
      </p>
    </>
  )
  async function editConfirmed() {
    if (!confirmation || busy) return
    lock(true)
    fail('')
    try {
      const r = await post({ action: 'view', key: confirmation.key })
      if (!r.ok || r.data.revision !== confirmation.revision)
        return fail('Bitte öffnen Sie den aktuellen Link aus Ihrer E-Mail.')
      setEditing(r.data)
    } catch {
      fail('Bitte versuchen Sie es erneut.')
    } finally {
      lock(false)
    }
  }
  if (editing && confirmation) {
    return <Wizard event={editing} saved={editing} token={confirmation.key} startEditing />
  }
  const title =
    mode === 'declined'
      ? 'Ihre Anmeldung wurde abgebrochen.'
      : mode === 'done'
        ? confirmed
          ? 'Ihre Anmeldung war erfolgreich!'
          : 'Vielen Dank!'
        : mode === 'manage'
          ? 'Anmeldung verwalten'
          : mode === 'cancel'
            ? 'Anmeldung wirklich stornieren?'
            : mode === 'closed'
              ? event.closed && free > 0
                ? 'Anmeldung geschlossen'
                : 'Alle Plätze sind vergeben.'
              : titles[i]
  return (
    <article className={styles.card}>
      <aside>
        <div>
          <small>ABEND DER BEGEGNUNG</small>
          <h2>{eventTitle(event.title)}</h2>
          <em>Vielfalt an einem Tisch</em>
          <p>
            {date(event.start)} Uhr
            <br />
            {event.location}
          </p>
          {event.description && <p className="whitespace-pre-line">{event.description}</p>}
        </div>
      </aside>
      <section>
        <div className="flex justify-between gap-2 text-sm">
          <span>
            {waiting
              ? 'Warteliste'
              : mode !== 'new'
                ? 'Meine Anmeldung'
                : i === 6
                  ? 'Verpflegung'
                  : i === 7
                    ? 'Allergien · Pflichtfeld'
                    : i === 8
                      ? 'Einwilligung'
                      : i === 3
                        ? 'Einladung'
                        : i >= 4
                          ? 'Teilnehmende'
                          : 'Persönliche Angaben'}
          </span>
          {mode === 'new' && (
            <span>
              Schritt {i + 1} von {titles.length}
            </span>
          )}
        </div>
        <div className="mt-2 h-1 rounded bg-[#e4ece9]">
          <div
            className="h-full rounded bg-[#086c57]"
            style={{ width: (mode === 'new' ? ((i + 1) / titles.length) * 100 : 100) + '%' }}
          />
        </div>
        <h2 className="break-words" ref={heading} tabIndex={-1}>
          {title}
        </h2>
        {mode === 'closed' && (
          <>
            <p>Vielen Dank für Ihr Interesse an unserem Iftarabend!</p>
            {free === 0 && <p>Durch Absagen können wieder Plätze frei werden.</p>}
            <p className="font-bold text-red-800">
              Bitte kontaktieren Sie die Person, die Sie eingeladen hat.
            </p>
            {free === 0 && (
              <>
                <p>Wir würden uns freuen, Sie an diesem Abend doch noch begrüßen zu dürfen.</p>
                <p>
                  <strong>Ihr Mosaik-Team</strong>
                </p>
              </>
            )}
            {event.waitlist && !event.closed && (
              <>
                <button
                  onClick={() => {
                    wait(true)
                    go(0, 'new')
                  }}
                >
                  Auf die Warteliste
                </button>
              </>
            )}
          </>
        )}
        {mode === 'declined' && (
          <div role="status">
            <p>Sie gelangen in wenigen Sekunden zurück zur Anmeldung.</p>
            {saved && <p>Ihre bestehende Anmeldung bleibt unverändert.</p>}
          </div>
        )}
        {mode === 'done' && confirmed && (
          <div role="status">
            <p>Vielen Dank für Ihre Anmeldung!</p>
            <p className={styles.note}>Anzahl der angemeldeten Personen: {count}</p>
            <p>
              Wir freuen uns darauf, Sie bei unserem Iftarabend begrüßen zu dürfen und gemeinsam einen
              schönen Abend zu verbringen.
            </p>
            <p>
              Bis einschließlich 31.01.2027 können Sie über Ihren persönlichen Link die Teilnehmerzahl
              ändern oder Ihre Anmeldung stornieren.
            </p>
            <p>
              Herzliche Grüße
              <br />
              Ihr Mosaik-Team
            </p>
          </div>
        )}
        {mode === 'done' && notice && <p role="status">{notice}</p>}
        {mode === 'done' &&
          confirmation &&
          Date.parse(confirmation.until) > Date.now() &&
          Date.parse(event.start) > Date.now() && (
            <button type="button" disabled={busy} onClick={editConfirmed}>
              Angaben ändern
            </button>
          )}
        {mode === 'manage' && (
          <>
            {summary}
            <p>{email}</p>
            <p>Änderungen bis {date(deadline)} Uhr.</p>
            {canChange ? (
              <div className="grid gap-3">
                {saved?.state === 'waiting' && <p>Warteliste · {free} Plätze frei</p>}
                {limit > 0 && (
                  <button onClick={() => go(0, 'new')}>
                    {credit ? 'Angaben oder Teilnehmerzahl ändern' : 'Jetzt verbindlich anmelden'}
                  </button>
                )}
                <button type="button" className={styles.secondary} onClick={() => go(0, 'cancel')}>
                  Anmeldung stornieren
                </button>
              </div>
            ) : (
              <p>Bitte wenden Sie sich an die Person, die Sie eingeladen hat.</p>
            )}
          </>
        )}
        {mode === 'cancel' && (
          <>
            <p>Dies gilt für Ihre gesamte Gruppe ({count} Personen).</p>
            <nav>
              <button disabled={busy} className={styles.secondary} onClick={() => go(0, 'manage')}>
                Zurück
              </button>
              <button disabled={busy} onClick={() => save(true)}>
                Ja, stornieren
              </button>
            </nav>
          </>
        )}
        {mode === 'new' && (
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault()
              if (i === 0 && !/^\S+\s+.+/u.test(name.trim()))
                return fail('Bitte geben Sie Vor- und Nachnamen ein.')
              if (i === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
                return fail('Bitte prüfen Sie Ihre E-Mail-Adresse.')
              if (i === 2 && phone && !/^\d{6,15}$/.test(phone.replace(/\D/g, '')))
                return fail('Bitte prüfen Sie Ihre Nummer.')
              if (i === 3 && !d.source.trim())
                return fail('Bitte nennen Sie die einladende Person oder die Quelle.')
              if (i === 4 && count > limit)
                return fail('Für Ihre Gruppe sind leider nicht genügend Plätze frei.')
              if (i === 4 && guests.some((g) => !g.name.trim() || g.age === -1))
                return fail('Bitte prüfen Sie Name und Alter.')
              if (i < 8) go(i + 1)
            }}
          >
            <div key={i}>
              {i === 0 && (
                <>
                  <p>Wie dürfen wir Sie ansprechen?</p>
                  <p className={styles.note}>
                    Pro Gruppe genügt eine Anmeldung. Wenn Sie bereits mitangemeldet wurden, müssen Sie
                    sich nicht erneut anmelden.
                  </p>
                  <label>
                    Vor- und Nachname
                    <input
                      required
                      maxLength={80}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(formatText(e.target, true))}
                    />
                  </label>
                </>
              )}
              {i === 1 && (
                <label>
                  E-Mail-Adresse
                  <input
                    required
                    readOnly={!!saved}
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value.trim())}
                  />
                </label>
              )}
              {i === 2 && (
                <>
                  <label>
                    Mobilnummer (optional)
                    <input
                      type="tel"
                      autoComplete="tel"
                      maxLength={32}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </label>
                  <label>
                    Straße, Hausnummer, PLZ und Ort (optional)
                    <input
                      maxLength={500}
                      value={d.address}
                      onChange={(e) => patch({ address: formatText(e.target, true) })}
                    />
                  </label>
                </>
              )}
              {i === 3 && (
                <>
                  <p>Gerne können Sie auch angeben, wo Sie von unserem Iftarabend erfahren haben.</p>
                  <label>
                    Name der Person oder andere Quelle
                    <input
                      maxLength={150}
                      required
                      value={d.source}
                      onChange={(e) => patch({ source: formatText(e.target, true) })}
                    />
                  </label>
                </>
              )}
              {i === 4 && (
                <>
                  <p>Sie selbst sind bereits mitgezählt.</p>
                  {limit <= 5 && <p className={styles.warn}>Verfügbar für Ihre Gruppe · {limit}</p>}
                  {['Weitere Erwachsene', 'Kinder und Jugendliche'].map((label, j) => {
                    const list = guests.filter((g) => (j ? g.age !== null : g.age === null))
                    return (
                      <div key={label} className={styles.row}>
                        <span>
                          {label}
                          <small className="block">{j ? 'Unter 18 Jahren' : 'Ab 18 Jahren'}</small>
                        </span>
                        <div className={styles.counter}>
                          <button
                            type="button"
                            aria-label={label + ' reduzieren'}
                            disabled={!list.length}
                            onClick={() => patch({ guests: guests.filter((g) => g !== list.at(-1)) })}
                          >
                            −
                          </button>
                          <b>{list.length}</b>
                          <button
                            type="button"
                            aria-label={label + ' hinzufügen'}
                            disabled={count >= limit}
                            onClick={() =>
                              patch({
                                guests: [...guests, { name: '', age: j ? -1 : null }].sort(
                                  (a, b) => Number(a.age !== null) - Number(b.age !== null),
                                ),
                              })
                            }
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )
                  })}
                  <p className={styles.note} aria-live="polite">
                    Insgesamt · {count} von maximal {limit}
                  </p>
                </>
              )}
              {i === 4 &&
                guests.map((guest, index) => {
                  const child = guest.age !== null
                  const label = child
                    ? 'Kind ' + (index - adultCount + 1)
                    : 'Begleitperson ' + (index + 1)
                  return (
                    <fieldset key={label} className="mt-5 min-w-0 border-t border-[#bfceca]">
                      <legend className="pr-3 font-semibold text-[#086c57]">{label}</legend>
                      <label>
                        {child ? 'Vorname des Kindes' : 'Vor- und Nachname'}
                        <input
                          required
                          autoComplete="off"
                          maxLength={80}
                          value={guest.name}
                          onChange={(e) => setGuest(index, { name: formatText(e.target, true) })}
                        />
                      </label>
                      {child && (
                        <label>
                          Alter am Veranstaltungstag
                          <select
                            required
                            value={guest.age === -1 ? '' : (guest.age ?? '')}
                            onChange={(e) =>
                              setGuest(index, {
                                age: e.target.value === '' ? -1 : Number(e.target.value),
                              })
                            }
                          >
                            <option value="">Alter auswählen</option>
                            {Array.from({ length: 18 }, (_, a) => (
                              <option key={a} value={a}>
                                {a ? a + ' Jahre' : 'Unter 1 Jahr'}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </fieldset>
                  )
                })}
              {i === 5 && summary}
              {i === 6 && (
                <>
                  {options(d.food, (food) => patch({ food }))}
                  {d.food === 'ja' && (
                    <p className={styles.note}>
                      Vielen Dank für den Hinweis! Wir planen eine vegane Option ein.
                    </p>
                  )}
                </>
              )}
              {i === 7 && (
                <>
                  {options(d.allergy, (allergy) => patch({ allergy, allergens: '', health: false }))}
                  {d.allergy === 'ja' && (
                    <>
                      <label>
                        Welche Lebensmittel sind betroffen?
                        <textarea
                          required
                          maxLength={500}
                          value={d.allergens}
                          onChange={(e) => patch({ allergens: formatText(e.target) })}
                        />
                      </label>
                      <p className={styles.warn}>
                        <strong className="block">Ihre Gesundheit liegt uns am Herzen!</strong>
                        Vielen Dank für Ihren Hinweis. Da wir eine vollständig allergenfreie Zubereitung
                        nicht garantieren können, bitten wir Sie, sich vor dem Verzehr
                        eigenverantwortlich über die enthaltenen Allergene zu informieren.
                      </p>
                      <label>
                        <input
                          type="checkbox"
                          required
                          checked={d.health}
                          onChange={(e) => patch({ health: e.target.checked })}
                        />{' '}
                        Ich willige ausdrücklich in die Verarbeitung dieser Angaben für die Essensplanung
                        ein und habe die Zustimmung der Betroffenen bzw. Sorgeberechtigten. Jederzeit
                        widerrufbar.
                      </label>
                    </>
                  )}
                  <label>
                    Wünsche und Mitteilungen (optional)
                    <textarea
                      maxLength={1002}
                      placeholder="Zum Beispiel ein Kinderhochstuhl oder Unterstützung vor Ort"
                      value={[d.wish, d.note].filter(Boolean).join('\n\n')}
                      onChange={(e) => patch({ wish: formatText(e.target), note: '' })}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      required
                      checked={accepted}
                      onChange={(e) => accept(e.target.checked)}
                    />{' '}
                    Ich stimme der Kontaktaufnahme per E-Mail für diese Anmeldung, Informationen und
                    Erinnerungen zum Iftar zu. Kein Newsletter.
                  </label>
                  <a href="/datenschutzerklarung" target="_blank" rel="noopener" className="underline">
                    Datenschutz
                  </a>
                </>
              )}
              {i === 8 && (
                <>
                  {siteKey && <IftarCaptcha key={attempt} siteKey={siteKey} onToken={setCaptcha} />}
                  <p>
                    Sind Sie und alle angemeldeten Personen damit einverstanden, dass Mosaik Dialog und
                    Kultur e. V. Fotos und Videos von Ihnen beim Iftarabend aufnimmt und auf seinen
                    Social-Media-Kanälen veröffentlicht?
                  </p>
                  <p>
                    Bitte stimmen Sie nur mit dem Einverständnis aller Beteiligten zu, bei Kindern auch
                    mit dem der Sorgeberechtigten.
                  </p>
                  <div className={styles.pair}>
                    <button
                      type="button"
                      disabled={busy || !accepted || (!!siteKey && !captcha)}
                      onClick={() => void save()}
                    >
                      {busy ? 'Bitte warten …' : 'Ja'}
                    </button>
                    <button
                      type="button"
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() => go(0, 'declined')}
                    >
                      Nein
                    </button>
                  </div>
                </>
              )}
            </div>
            <nav
              onMouseDown={(e) => {
                // Keep the keyboard and layout stable until the click submits the form.
                if (e.button === 0 && document.activeElement?.matches('input, textarea')) {
                  e.preventDefault()
                }
              }}
            >
              {(i > 0 || saved) && (
                <button
                  disabled={busy}
                  type="button"
                  className={styles.secondary}
                  onClick={() => (i ? go(i - 1) : go(0, 'manage'))}
                >
                  {!i ? 'Abbrechen' : i === 5 ? 'Ändern' : 'Zurück'}
                </button>
              )}
              {i !== 8 && (
                <button ref={bindNext} type="submit" disabled={busy}>
                  Weiter
                </button>
              )}
            </nav>
            {i === 8 && (
              <button type="button" className={styles.secondary} disabled={busy} onClick={() => go(0)}>
                Angaben ändern
              </button>
            )}
          </form>
        )}
        <div className="mt-3 text-red-800" role="alert">
          {error}
        </div>
      </section>
    </article>
  )
}
