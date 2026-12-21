import { CONTRIBUTION_SETTING_KEY, DEFAULT_CONTRIBUTION, parseContribution } from "./config";
import { initialize } from "./db";

export async function getMonthlyContribution(): Promise<number> {
  if (!process.env.DATABASE_URL) {
    return DEFAULT_CONTRIBUTION;
  }
  try {
    const sql = await initialize();
    const [row] = await sql`SELECT value FROM app_settings WHERE key = ${CONTRIBUTION_SETTING_KEY}`;
    return parseContribution(row?.value) ?? DEFAULT_CONTRIBUTION;
  } catch {
    return DEFAULT_CONTRIBUTION;
  }
}

export async function setMonthlyContribution(amount: number): Promise<number> {
  const valid = parseContribution(amount);
  if (valid === null) {
    throw new Error("Monto inválido.");
  }
  const sql = await initialize();
  await sql`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (${CONTRIBUTION_SETTING_KEY}, ${String(valid)}, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
  `;
  return valid;
}
