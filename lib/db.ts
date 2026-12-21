import postgres from "postgres";

let db: ReturnType<typeof postgres> | undefined;
let ready: Promise<ReturnType<typeof postgres>> | undefined;

export function database() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Base de datos sin configurar");
  }
  return (db ??= postgres(process.env.DATABASE_URL, { max: 1, prepare: false }));
}

export async function initialize() {
  if (!ready) {
    ready = (async () => {
      const sql = database();
      await sql`
        CREATE TABLE IF NOT EXISTS payment_reports (
          id uuid PRIMARY KEY,
          name text NOT NULL,
          period text NOT NULL,
          receipt text NOT NULL,
          filename text NOT NULL,
          mime text NOT NULL,
          status text NOT NULL DEFAULT 'pending',
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`
        ALTER TABLE payment_reports
        ADD COLUMN IF NOT EXISTS device_key text,
        ADD COLUMN IF NOT EXISTS months integer NOT NULL DEFAULT 1,
        ADD COLUMN IF NOT EXISTS unit_amount integer
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS app_settings (
          key text PRIMARY KEY,
          value text NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY`;
      // Normaliza nombres históricos si existieran en la base de datos.
      await sql`
        UPDATE payment_reports
        SET name = CASE name
          WHEN 'Laura' THEN 'Lala'
          WHEN 'Francy' THEN 'Franchesco'
          ELSE name
        END
        WHERE name IN ('Laura', 'Francy')
      `;
      return sql;
    })().catch((e) => {
      ready = undefined;
      throw e;
    });
  }
  return ready;
}
