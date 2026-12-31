type Ticket = {
  first_name: string
  title: string
  location: string
  start: Date
  change_until: Date | null
  description: string | null
  state: string
  portions: number | string
  code: string
  manage_key: string
  kind: string
}

function escape(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function iftarMessage(t: Ticket, origin: string, site: string) {
  const waiting = t.state === 'waiting'
  const vacancy = t.kind === 'vacancy_sent'
  const subject = vacancy
    ? 'Beim Iftar sind Plätze frei'
    : waiting
      ? 'Sie stehen auf der Warteliste'
      : t.kind === 'three_sent'
        ? 'In drei Tagen ist unser Iftarabend'
        : t.kind === 'one_sent'
          ? 'Bis morgen beim Iftarabend!'
          : 'Ihre Anmeldung zum Iftar ist bestätigt'
  const count = t.portions + (Number(t.portions) === 1 ? ' Person' : ' Personen')
  const greeting = t.first_name ? 'Guten Tag ' + t.first_name + ',' : 'Guten Tag,'
  const intro = vacancy
    ? 'Für Ihre Gruppe sind gerade Plätze frei. Bitte schließen Sie die Anmeldung über den persönlichen Link ab. Bis dahin sind die Plätze nicht reserviert.'
    : waiting
      ? 'Wir haben Ihre Gruppe auf die Warteliste gesetzt. Es sind noch keine Plätze reserviert. Wir melden uns, sobald genügend Plätze frei werden.'
      : 'Wir freuen uns auf einen gemeinsamen Abend mit Ihnen!'
  const timeZone = 'Europe/Berlin'
  const date = (d: Date) => d.toLocaleDateString('de-DE', { dateStyle: 'full', timeZone })
  const time = (d: Date) => d.toLocaleTimeString('de-DE', { timeStyle: 'short', timeZone }) + ' Uhr'
  const deadline = t.change_until && t.change_until < t.start ? t.change_until : t.start
  const open = deadline.getTime() > Date.now()
  const action = !open
    ? 'Anmeldung ansehen'
    : vacancy
      ? 'Verfügbarkeit prüfen'
      : waiting
        ? 'Warteliste verwalten'
        : 'Anmeldung verwalten'
  const info = !open
    ? 'Die Änderungsfrist ist abgelaufen. Bei Fragen wenden Sie sich bitte an die Person, die Sie eingeladen hat.'
    : (waiting
        ? 'Sie können Ihren Wartelisteneintrag bis '
        : 'Sie können die Personenzahl ändern oder Ihre Anmeldung stornieren – bis ') +
      date(deadline) +
      ', ' +
      time(deadline) +
      (waiting ? ' zurückziehen.' : '.')
  const url = origin + '/ramadan/anmeldung#' + t.manage_key
  const rows = [
    ['Datum', date(t.start)],
    ['Beginn', time(t.start) + ' (Ortszeit)'],
    ['Ort', t.location],
    ['Gruppe', count],
  ]
  const description = t.description?.trim() || ''
  const privacy = 'Bitte geben Sie Ihren persönlichen Link nicht weiter.'
  const code = 'Buchungscode · ' + t.code
  const text = [
    subject,
    greeting + '\n' + intro,
    [t.title, ...rows.map((row) => row.join(' · '))].join('\n'),
    description,
    action + '\n' + url,
    info + '\n' + privacy,
    code,
    'Herzliche Grüße\n' + site,
  ]
    .filter(Boolean)
    .join('\n\n')
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f8f5ed;color:#153e42;font:16px/1.5 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:18px 8px">
<table role="presentation" width="100%" align="center" cellspacing="0" cellpadding="0" style="max-width:580px;table-layout:fixed;background:white;border-radius:16px;overflow-wrap:anywhere">
<tr><td style="padding:24px;background:#103e45;color:white;border-radius:16px 16px 0 0">
<div style="color:#f5ce89;font-size:12px;font-weight:bold;letter-spacing:2px">MOSAIK · RÜSSELSHEIM</div>
<h1 style="font:normal 28px/1.2 Georgia,serif;margin:12px 0 0">${escape(subject)}</h1></td></tr>
<tr><td style="padding:22px">
<p style="margin:0 0 18px">${escape(greeting)}<br>${escape(intro)}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf6f2;border-radius:12px;table-layout:fixed">
<colgroup><col width="30%"><col width="70%"></colgroup><tr><td colspan="2" style="padding:15px 14px 9px;font-size:19px;font-weight:bold">${escape(t.title)}</td></tr>
${rows.map(([key, value]) => `<tr><td width="30%" valign="top" style="padding:4px 0 7px 14px;color:#496261">${key}</td><td style="padding:4px 12px 7px 0">${escape(value)}</td></tr>`).join('')}
</table>
${description ? '<p>' + escape(description).replaceAll('\n', '<br>') + '</p>' : ''}
<p style="margin:22px 0 12px"><a href="${escape(url)}" style="display:inline-block;padding:13px 20px;background:#086c57;color:white;font-weight:bold;text-decoration:none;border-radius:9px">${action}</a></p>
<p style="font-size:14px;color:#496261">${info}<br>${privacy}</p>
<p style="margin:22px 0 0">Herzliche Grüße<br><strong>${escape(site)}</strong></p>
</td></tr>
<tr><td style="padding:14px 22px;border-top:1px solid #e8e4da;color:#516766;font-size:12px;word-break:break-all">${escape(code)}</td></tr>
</table></td></tr></table></body></html>`
  return { subject, text, html }
}
