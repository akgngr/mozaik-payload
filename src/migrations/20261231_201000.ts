import { type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

// Payload auth expects this column even when password reset is not used.
export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='users'::regclass
        AND attname='reset_password_requested_at' AND NOT attisdropped) THEN
        BEGIN
          ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_requested_at timestamptz;
        EXCEPTION WHEN insufficient_privilege THEN
          RAISE WARNING 'users owner must add reset_password_requested_at timestamptz for Payload login';
        END;
      END IF;
    END $$;
  `)
}

// Existing installations may already have the column and reset history.
export async function down() {}
