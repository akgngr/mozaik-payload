import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TABLE ramadan_events ADD COLUMN notify_on_booking boolean NOT NULL DEFAULT false;
    ALTER TABLE iftar_bookings ADD COLUMN admin_mail_after timestamptz;
    CREATE INDEX iftar_admin_queue ON iftar_bookings(admin_mail_after) WHERE admin_mail_after IS NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    ALTER TABLE iftar_bookings DROP COLUMN admin_mail_after;
    ALTER TABLE ramadan_events DROP COLUMN notify_on_booking;
  `)
}
