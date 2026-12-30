import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  // Existing tickets were anonymous.
  await db.execute(sql`
    ALTER TABLE iftar_bookings ADD COLUMN first_name varchar(80),
      ADD COLUMN last_name varchar(80), ADD COLUMN email varchar(254), ADD COLUMN phone varchar(32);
  `)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    ALTER TABLE iftar_bookings DROP COLUMN first_name, DROP COLUMN last_name,
      DROP COLUMN email, DROP COLUMN phone;
  `)
}
