import type { CollectionConfig } from 'payload'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'source', 'status', 'confirmedAt'],
  },
  access: {
    create: () => false,
    read: ({ req: { user } }) => Boolean(user), // Sadece adminler okuyabilir
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: 'confirmedAt', type: 'date', admin: { readOnly: true } },
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      label: 'E-Mail-Adresse',
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'unsubscribed',
      options: [
        { label: 'Aktiv', value: 'active' },
        { label: 'Abgemeldet', value: 'unsubscribed' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'source',
      type: 'text',
      defaultValue: 'Homepage Newsletter Section',
      label: 'Quelle / Formular',
      admin: {
        position: 'sidebar',
      },
    },
  ],
}
