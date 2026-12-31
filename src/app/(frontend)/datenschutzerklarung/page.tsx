import { PageHero } from '@/components/PageHero'
import { Container } from '@/components/Container'
import { association } from '@/lib/legal'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Datenschutzerklärung',
  alternates: { canonical: '/datenschutzerklarung' },
}

export default async function Privacy() {
  const org = await association()
  return (
    <>
      <PageHero title="Datenschutzerklärung" />
      <Container className="py-12">
        <article className="prose prose-lg mx-auto break-words">
          <h2>Verantwortlicher</h2>
          <p>
            {org.organisation}, {org.addressLine1}, {org.addressLine2}. Telefon {org.phone}, E-Mail{' '}
            <a href={'mailto:' + org.email}>{org.email}</a>. Die Vertretungsberechtigten finden Sie im{' '}
            <a href="/impressum">Impressum</a>.
          </p>
          <h2>Website und Sicherheit</h2>
          <p>
            Unser Hosting verarbeitet IP-Adresse, Zeitpunkt, angeforderte Seite, Browser und Statuscode
            zur Auslieferung und Fehlerabwehr (Art. 6 Abs. 1 lit. f DSGVO). Protokolle benötigen wir nur
            bis zur Klärung von Störungen oder Sicherheitsvorfällen. Technisch notwendige Sitzungsdaten
            für die Verwaltung dienen der Anmeldung (§ 25 Abs. 2 Nr. 2 TDDDG). Schriften liefern wir
            lokal aus.
          </p>
          <h2>Kontakt und Mitgliedschaft</h2>
          <p>
            Bei Anfragen verarbeiten wir Namen, E-Mail, Betreff und Nachricht über unseren Maildienst
            (SMTP oder Mailjet). Eine Kopie senden wir auf Wunsch. Wir nutzen die Angaben zur Antwort und
            zur Bearbeitung von Mitgliedsanfragen (Art. 6 Abs. 1 lit. b oder f DSGVO) bis zum Abschluss
            der Anfrage, bei Mitgliedschaft für deren Dauer und gegebenenfalls für gesetzliche
            Aufbewahrungsfristen. Bitte senden Sie keine Bank- oder Gesundheitsdaten über das
            Kontaktformular.
          </p>
          <h2>Spenden</h2>
          <p>
            Eine Überweisung erfolgt über Ihre Bank. Bei einem PayPal-Link verlassen Sie die Website erst
            durch Anklicken. Der Zahlungsdienst verarbeitet Daten nach seinen eigenen Bedingungen. Wir
            nutzen Zahlungsangaben für Zuordnung und Bescheinigung sowie zur Erfüllung steuerlicher
            Pflichten (Art. 6 Abs. 1 lit. b und c DSGVO). Buchungsbelege bewahren wir für die gesetzliche
            Frist auf.
          </p>
          <h2>Schutz vor automatisierten Anmeldungen</h2>
          <p>Im letzten Schritt der Iftar-Anmeldung und der Warteliste setzen wir Cloudflare Turnstile zur Abwehr von Spam ein (Art. 6 Abs. 1 lit. f DSGVO). Cloudflare verarbeitet dabei insbesondere IP-Adresse, Browserdaten und technische Signale zur Prüfung. Eine Verarbeitung in den USA ist möglich. Weitere Informationen finden Sie in der <a href="https://www.cloudflare.com/privacypolicy/">Datenschutzerklärung von Cloudflare</a>.</p>
          <h2>Iftar und Aufnahmen</h2>
          <p>
            Zur Organisation speichern wir Namen, E-Mail, Einladungskontakt, Gruppengröße, Namen der Begleitpersonen, Alter der Kinder, Verpflegungswunsch, Termin, Buchungscode und Zeitpunkte der Anmeldung und des Versands. Telefonnummer, Anschrift, Wünsche und Mitteilung sind freiwillig. Für die Buchung und deren Verwaltung nutzen wir Art. 6 Abs. 1 lit. b DSGVO. Bitte melden Sie andere Personen nur mit deren Erlaubnis an. Sie erhalten über SMTP oder Mailjet eine Bestätigung und Erinnerungen drei Tage und einen Tag vor dem Iftar. Der persönliche Link ermöglicht die Verwaltung bis zur angegebenen Frist. Teilen Sie ihn nicht. Auf der Warteliste benachrichtigen wir Sie bei Verfügbarkeit. Es erfolgt keine Newsletter-Anmeldung. Die Daten sind für das Organisationsteam zugänglich und werden nach Abwicklung der Veranstaltung gelöscht. Die Frage nach Allergien oder Unverträglichkeiten ist mit Ja oder Nein zu beantworten. Bei Ja sind die betroffenen Lebensmittel anzugeben. Diese Angaben verarbeiten wir nur für die Essensplanung mit ausdrücklicher Einwilligung (Art. 6 Abs. 1 lit. a und Art. 9 Abs. 2 lit. a DSGVO). Widerruf ist jederzeit über die angegebene Kontaktadresse möglich. Für
            identifizierbare Fotos und Videos holen wir vor der Veröffentlichung eine Einwilligung ein
            (Art. 6 Abs. 1 lit. a DSGVO). Ohne Einwilligung ist keine Online-Anmeldung möglich. Sie können diese jederzeit widerrufen. Aufnahmen sind weltweit
            abrufbar und können von Dritten kopiert werden.
          </p>
          <h2>Newsletter</h2>
          <p>
            Sofern angeboten, versenden wir Vereinsnachrichten nur nach Einwilligung und Bestätigung per
            E-Mail (Art. 6 Abs. 1 lit. a DSGVO). Der Link gilt 24 Stunden. Wir speichern Adresse, Quelle
            und Bestätigungszeit. Sie können sich im Newsletterbereich oder per E-Mail abmelden. Danach
            bleibt nur der für Sperrung und Nachweis erforderliche Datensatz, solange dieser zur
            Vermeidung weiterer Zusendungen oder Abwehr von Ansprüchen erforderlich ist (Art. 6 Abs. 1
            lit. f DSGVO).
          </p>
          <h2>Google Maps und lokale Speicherung</h2>
          <p>
            Erst nach Freigabe übermitteln wir IP-Adresse und Browserdaten an Google Ireland Limited,
            Gordon House, Barrow Street, Dublin 4, Irland. Google kann Cookies setzen und Daten auch in
            den USA verarbeiten. Grundlage sind Ihre Einwilligungen gemäß § 25 Abs. 1 TDDDG und Art. 6
            Abs. 1 lit. a DSGVO. Eine Übermittlung an zertifizierte US-Empfänger kann auf dem EU-US Data
            Privacy Framework beruhen.{' '}
            <a href="https://policies.google.com/privacy?hl=de">Datenschutz bei Google</a>. Die Freigabe
            wird lokal für 180 Tage gespeichert. Über „Cookie-Einstellungen“ im Seitenfuß können Sie sie
            jederzeit zurücknehmen.
          </p>
          <h2>Ihre Rechte</h2>
          <p>
            Sie haben im gesetzlichen Umfang Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung
            und Datenübertragbarkeit. Einwilligungen sind jederzeit für die Zukunft widerrufbar. Gegen
            eine Verarbeitung auf Grundlage berechtigter Interessen können Sie aus Gründen Ihrer
            besonderen Situation Widerspruch einlegen, gegen Direktwerbung jederzeit. Kontaktieren Sie
            uns dazu unter der oben genannten Adresse. Sie können sich bei einer Datenschutzaufsicht
            beschweren, etwa beim{' '}
            <a href="https://datenschutz.hessen.de/">
              Hessischen Beauftragten für Datenschutz und Informationsfreiheit
            </a>
            .
          </p>
        </article>
      </Container>
    </>
  )
}
