import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { impulses } from '../lib/impulses'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    CREATE TABLE ramadan_reflections (
      id serial PRIMARY KEY, day numeric NOT NULL UNIQUE CHECK(day BETWEEN 1 AND 29 AND day=trunc(day)),
      title varchar NOT NULL, sura varchar NOT NULL, verse varchar NOT NULL,
      book varchar NOT NULL, hadith varchar NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
  `)
  for (const [i, [title, sura, verse, book, hadith]] of impulses.entries()) {
    await db.execute(sql`INSERT INTO ramadan_reflections(day,title,sura,verse,book,hadith)
      VALUES (${i + 1},${title},${sura},${verse},${book},${hadith})`)
  }
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`DROP TABLE ramadan_reflections`)
}
