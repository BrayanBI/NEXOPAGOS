import { getMonthlyContribution } from "@/lib/settings";
import Portal from "./portal";

export const dynamic = "force-dynamic";

export default async function Page() {
  const demo = !process.env.DATABASE_URL;
  const initialContribution = demo ? 8000 : await getMonthlyContribution();
  return (
    <Portal
      demo={demo}
      storagePending={process.env.NODE_ENV === "production" && demo}
      initialContribution={initialContribution}
    />
  );
}
