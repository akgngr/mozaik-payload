import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS ramadan_days (
      id serial PRIMARY KEY, title varchar NOT NULL, published boolean DEFAULT false,
      publish_at timestamptz NOT NULL, day numeric NOT NULL CHECK(day BETWEEN 1 AND 30 AND day=trunc(day)),
      verse varchar NOT NULL, hadith varchar NOT NULL, article jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS ramadan_events (
      id serial PRIMARY KEY, title varchar NOT NULL, published boolean DEFAULT false,
      start timestamptz NOT NULL, location varchar NOT NULL, description varchar,
      capacity numeric CHECK(capacity BETWEEN 1 AND 10000 AND capacity=trunc(capacity)), closed boolean DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS ramadan_gallery (
      id serial PRIMARY KEY, title varchar NOT NULL, published boolean DEFAULT false,
      event_id integer NOT NULL REFERENCES ramadan_events, file_id integer NOT NULL REFERENCES media,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS iftar_bookings (
      id serial PRIMARY KEY, event_id integer NOT NULL REFERENCES ramadan_events,
      code varchar NOT NULL UNIQUE, portions numeric NOT NULL CHECK(portions BETWEEN 1 AND 10 AND portions=trunc(portions)),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS iftar_bookings_event_idx ON iftar_bookings(event_id);
  `)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    DROP TABLE iftar_bookings, ramadan_gallery, ramadan_events, ramadan_days;
  `)
}
