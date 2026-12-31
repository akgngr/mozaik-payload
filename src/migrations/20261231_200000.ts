import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
 ALTER TABLE ramadan_events ADD COLUMN waitlist boolean DEFAULT false,
 ADD COLUMN change_until timestamptz, ADD COLUMN ramadan_start date;
 ALTER TABLE iftar_bookings ADD COLUMN state varchar DEFAULT 'confirmed' NOT NULL,
 ADD COLUMN details jsonb, ADD COLUMN manage_key uuid UNIQUE DEFAULT gen_random_uuid(),
 ADD COLUMN revision integer NOT NULL DEFAULT 1,
 ADD COLUMN three_sent timestamptz, ADD COLUMN one_sent timestamptz,
 ADD COLUMN vacancy_sent timestamptz, ADD COLUMN mail_after timestamptz;
 CREATE INDEX iftar_event_state ON iftar_bookings(event_id,state);
 `)
}
export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
 ALTER TABLE ramadan_events DROP COLUMN waitlist,DROP COLUMN change_until,DROP COLUMN ramadan_start;
 ALTER TABLE iftar_bookings DROP COLUMN state,DROP COLUMN details,DROP COLUMN manage_key,DROP COLUMN revision,
 DROP COLUMN three_sent,DROP COLUMN one_sent,DROP COLUMN vacancy_sent,DROP COLUMN mail_after;
 `)
}
