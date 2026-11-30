import type { Session } from "@gameStore/auth";
import type { Database } from "@gameStore/db";

export type Context = {
  session: Session | null;
  db: Database;
};
