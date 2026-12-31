export async function sendMailjetEmail({
  apiKey,
  apiSecret,
  fromAddress,
  fromName,
  to,
  replyTo,
  replyToName,
  subject,
  disableTracking,
  html,
  text,
}: {
  apiKey: string
  apiSecret: string
  fromAddress: string
  fromName: string
  to: string
  replyTo: string
  replyToName: string
  subject: string
  disableTracking?: boolean
  html?: string
  text: string
}): Promise<Record<string, string | number>> {
  const response = await fetch('https://api.mailjet.com/v3.1/send', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: fromAddress, Name: fromName },
          To: [{ Email: to }],
          ReplyTo: { Email: replyTo, Name: replyToName },
          Subject: subject,
          TextPart: text,
          HTMLPart: html,
          ...(disableTracking ? { TrackClicks: 'disabled', TrackOpens: 'disabled' } : {}),
        },
      ],
    }),
  })
  const result: unknown = await response.json()

  if (!response.ok) {
    throw new MailjetApiError(
      `Mailjet Email API returned HTTP ${response.status}`,
      response.status,
      JSON.stringify(result),
    )
  }

  const messages =
    typeof result === 'object' && result !== null && 'Messages' in result ? result.Messages : undefined
  const firstMessage = Array.isArray(messages) ? messages[0] : undefined

  if (typeof firstMessage !== 'object' || firstMessage === null) {
    throw new MailjetApiError('Mailjet Email API returned an unexpected response', response.status)
  }

  const status = 'Status' in firstMessage ? firstMessage.Status : undefined
  if (status !== 'success') {
    const errors = 'Errors' in firstMessage ? firstMessage.Errors : undefined
    throw new MailjetApiError(
      `Mailjet rejected the email: ${JSON.stringify(errors ?? firstMessage)}`,
      response.status,
    )
  }

  const recipients = 'To' in firstMessage ? firstMessage.To : undefined
  const recipient = Array.isArray(recipients) ? recipients[0] : undefined
  const details: Record<string, string | number> = { status: 'success' }

  if (typeof recipient === 'object' && recipient !== null) {
    if ('MessageUUID' in recipient && typeof recipient.MessageUUID === 'string') {
      details.messageUUID = recipient.MessageUUID
    }
    if ('MessageID' in recipient && typeof recipient.MessageID === 'number') {
      details.messageID = recipient.MessageID
    }
    if ('MessageHref' in recipient && typeof recipient.MessageHref === 'string') {
      details.messageHref = recipient.MessageHref
    }
  }

  return details
}

class MailjetApiError extends Error {
  constructor(message: string, responseCode: number, response?: string) {
    super(message)
    this.name = 'MailjetApiError'
    Object.assign(this, {
      code: 'MAILJET_API_ERROR',
      responseCode,
      ...(response && { response }),
    })
  }
}
