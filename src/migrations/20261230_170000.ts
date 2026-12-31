import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TABLE iftar_bookings ADD COLUMN contact_accepted_at timestamptz,
      ADD COLUMN confirmation_sent_at timestamptz;
  `)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    ALTER TABLE iftar_bookings DROP COLUMN contact_accepted_at, DROP COLUMN confirmation_sent_at;
  `)
}
