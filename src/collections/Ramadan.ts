import type { Access, CollectionConfig, Field } from 'payload'

const staff: Access = ({ req }) => !!req.user
const admin = { group: 'Ramadan', useAsTitle: 'title' }
const title: Field = { name: 'title', type: 'text', required: true }
const published: Field = { name: 'published', type: 'checkbox', defaultValue: false }
const access = { read: staff, create: staff, update: staff, delete: staff }

export const Ramadan: CollectionConfig[] = [
  {
    slug: 'ramadan-reflections',
    lockDocuments: false,
    labels: { singular: 'Vers und Hadith', plural: 'Koranverse und Hadithe' },
    admin: {
      ...admin,
      pagination: { defaultLimit: 50 },
      defaultColumns: ['day', 'title', 'verse', 'sura', 'hadith', 'book'],
    },
    defaultSort: 'day',
    access: { read: staff, update: staff, create: () => false, delete: () => false },
    fields: [
      {
        name: 'day',
        type: 'number',
        label: 'Ramadantag',
        required: true,
        unique: true,
        admin: { readOnly: true },
        access: { update: () => false },
      },
      title,
      { name: 'verse', label: 'Koranvers', type: 'textarea', required: true },
      { name: 'sura', label: 'Sure und Vers', type: 'text', required: true },
      { name: 'hadith', label: 'Hadith', type: 'textarea', required: true },
      { name: 'book', label: 'Hadith-Quelle', type: 'text', required: true },
    ],
  },
  {
    slug: 'ramadan-days',
    lockDocuments: false,
    labels: { singular: 'Tagesimpuls', plural: 'Tagesimpulse (Archiv)' },
    admin: { ...admin, defaultColumns: ['title', 'day', 'publishAt', 'published'] },
    access,
    fields: [
      title,
      published,
      {
        name: 'publishAt',
        label: 'Sichtbar ab',
        type: 'date',
        required: true,
        admin: {
          date: {
            pickerAppearance: 'dayAndTime',
            displayFormat: 'dd.MM.yyyy HH:mm',
            timeFormat: 'HH:mm',
          },
        },
      },
      {
        name: 'day',
        label: 'Ramadantag',
        type: 'number',
        min: 1,
        max: 29,
        required: true,
        validate: (v: unknown) => Number.isInteger(v) || 'Ganze Zahl erforderlich',
      },
      { name: 'verse', label: 'Koranvers mit Quellenangabe', type: 'textarea', required: true },
      { name: 'hadith', label: 'Hadith mit Quellenangabe', type: 'textarea', required: true },
      { name: 'article', label: 'Artikel', type: 'richText', required: true },
    ],
  },
  {
    slug: 'ramadan-events',
    lockDocuments: false,
    labels: { singular: 'Termin', plural: 'Ramadan-Termine' },
    admin: { ...admin, defaultColumns: ['title', 'start', 'capacity', 'closed', 'published'] },
    access,
    fields: [
      title,
      published,
      {
        name: 'start',
        label: 'Beginn',
        type: 'date',
        required: true,
        admin: {
          date: {
            pickerAppearance: 'dayAndTime',
            displayFormat: 'dd.MM.yyyy HH:mm',
            timeFormat: 'HH:mm',
          },
        },
      },
      { name: 'location', label: 'Ort', type: 'text', required: true },
      { name: 'description', label: 'Beschreibung', type: 'textarea' },
      {
        name: 'thankYouMessage',
        label: 'Dankesnachricht nach der Anmeldung',
        type: 'textarea',
        maxLength: 1500,
        admin: {
          description:
            'Erste Zeile als Überschrift, weitere Zeilen als Text. Leer lassen für „Vielen Dank!“. Teilnehmerzahl und E-Mail-Status folgen automatisch.',
        },
      },
      {
        name: 'notifyOnBooking',
        label: 'Bei neuer Anmeldung per E-Mail benachrichtigen',
        type: 'checkbox',
        defaultValue: false,
        admin: {
          description:
            'Bei jeder neuen bestätigten Anmeldung erhält die Kontaktadresse der Website eine Nachricht. Auch beim Nachrücken von der Warteliste.',
        },
      },
      {
        name: 'capacity',
        label: 'Iftar-Portionen (sonst leer lassen)',
        type: 'number',
        min: 1,
        max: 10000,
        validate: (value: unknown) => value == null || Number.isInteger(value) || 'Nur ganze Portionen',
      },
      {
        name: 'waitlist',
        label: 'Warteliste und automatische Benachrichtigung bei freien Plätzen',
        type: 'checkbox',
        defaultValue: false,
      },
      {
        name: 'ramadanStart',
        type: 'date',
        label: 'Erster Ramadantag (für die 29 Impulse)',
        admin: { date: { pickerAppearance: 'dayOnly' } },
      },
      {
        name: 'changeUntil',
        type: 'date',
        label: 'Änderungen und Stornierungen bis (leer = Beginn)',
        admin: {
          date: {
            pickerAppearance: 'dayAndTime',
            displayFormat: 'dd.MM.yyyy HH:mm',
            timeFormat: 'HH:mm',
          },
        },
      },
      { name: 'closed', label: 'Anmeldung schließen', type: 'checkbox', defaultValue: false },
    ],
  },
  {
    slug: 'ramadan-gallery',
    lockDocuments: false,
    labels: { singular: 'Aufnahme', plural: 'Fotos und Videos' },
    admin,
    access,
    fields: [
      title,
      published,
      { name: 'event', type: 'relationship', relationTo: 'ramadan-events', required: true },
      {
        name: 'file',
        label: 'Nur zur Veröffentlichung freigegebene Medien hochladen',
        type: 'upload',
        relationTo: 'media',
        required: true,
      },
    ],
  },
  {
    slug: 'iftar-bookings',
    lockDocuments: false,
    labels: { singular: 'Anmeldung', plural: 'Iftar-Anmeldungen' },
    admin: {
      group: 'Ramadan',
      useAsTitle: 'code',
      components: { beforeList: ['/components/IftarReports#IftarReports'] },
      defaultColumns: [
        'event',
        'state',
        'firstName',
        'lastName',
        'email',
        'phone',
        'portions',
        'code',
        'contactAcceptedAt',
        'confirmationSentAt',
      ],
    },
    access: { read: staff, delete: staff, create: () => false, update: () => false },
    fields: [
      { name: 'event', type: 'relationship', relationTo: 'ramadan-events', required: true, index: true },
      { name: 'state', type: 'text', label: 'Status', defaultValue: 'confirmed' },
      { name: 'details', type: 'json', label: 'Gruppendaten' },
      { name: 'firstName', label: 'Vorname', type: 'text' },
      { name: 'lastName', label: 'Nachname', type: 'text' },
      { name: 'email', label: 'E-Mail', type: 'email' },
      { name: 'phone', label: 'Telefon', type: 'text' },
      {
        name: 'contactAcceptedAt',
        label: 'Iftar-Kommunikation akzeptiert am',
        type: 'date',
        admin: { readOnly: true },
      },
      {
        name: 'confirmationSentAt',
        label: 'Bestätigung versendet am',
        type: 'date',
        admin: { readOnly: true },
      },
      { name: 'code', type: 'text', unique: true, required: true },
      { name: 'portions', label: 'Portionen', type: 'number', required: true },
    ],
  },
]
