import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    CREATE TABLE ramadan_days (
      id serial PRIMARY KEY, title varchar NOT NULL, published boolean DEFAULT false,
      publish_at timestamptz NOT NULL, day numeric NOT NULL CHECK(day BETWEEN 1 AND 30 AND day=trunc(day)),
      verse varchar NOT NULL, hadith varchar NOT NULL, article jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE ramadan_events (
      id serial PRIMARY KEY, title varchar NOT NULL, published boolean DEFAULT false,
      start timestamptz NOT NULL, location varchar NOT NULL, description varchar,
      capacity numeric CHECK(capacity BETWEEN 1 AND 10000 AND capacity=trunc(capacity)), closed boolean DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE ramadan_gallery (
      id serial PRIMARY KEY, title varchar NOT NULL, published boolean DEFAULT false,
      event_id integer NOT NULL REFERENCES ramadan_events, file_id integer NOT NULL REFERENCES media,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE iftar_bookings (
      id serial PRIMARY KEY, event_id integer NOT NULL REFERENCES ramadan_events,
      code varchar NOT NULL UNIQUE, portions numeric NOT NULL CHECK(portions BETWEEN 1 AND 10 AND portions=trunc(portions)),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX iftar_bookings_event_idx ON iftar_bookings(event_id);
    ALTER TABLE subscribers ADD COLUMN confirmed_at timestamptz;
    ALTER TABLE payload_locked_documents_rels
      ADD COLUMN ramadan_days_id integer REFERENCES ramadan_days ON DELETE CASCADE,
      ADD COLUMN ramadan_events_id integer REFERENCES ramadan_events ON DELETE CASCADE,
      ADD COLUMN ramadan_gallery_id integer REFERENCES ramadan_gallery ON DELETE CASCADE,
      ADD COLUMN iftar_bookings_id integer REFERENCES iftar_bookings ON DELETE CASCADE;
  `)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    ALTER TABLE payload_locked_documents_rels DROP COLUMN ramadan_days_id, DROP COLUMN ramadan_events_id,
      DROP COLUMN ramadan_gallery_id, DROP COLUMN iftar_bookings_id;
    ALTER TABLE subscribers DROP COLUMN confirmed_at;
    DROP TABLE iftar_bookings, ramadan_gallery, ramadan_events, ramadan_days;
  `)
}
