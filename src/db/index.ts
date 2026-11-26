import { drizzle } from "drizzle-orm/netlify-db";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDb>;

function createDb() {
  return drizzle({ schema });
}

let cachedDb: Database | undefined;

export function getDb(): Database {
  if (!cachedDb) {
    cachedDb = createDb();
  }
  return cachedDb;
}
