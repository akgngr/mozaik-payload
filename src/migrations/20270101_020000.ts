import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`ALTER TABLE ramadan_events ADD COLUMN thank_you_message varchar`)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`ALTER TABLE ramadan_events DROP COLUMN thank_you_message`)
}
