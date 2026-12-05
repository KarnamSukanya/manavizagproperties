import { eq, like } from "drizzle-orm";
import * as t from "../src/lib/db/schema";
import { openDatabase, run } from "./_shared";

/** Delete every sample listing and the sample accounts before going live. Reference data is kept. */
run(async () => {
  const h = openDatabase();
  const removed = await h.db.delete(t.properties).where(eq(t.properties.isSample, true)).returning({ id: t.properties.id });
  const users = await h.db.delete(t.users).where(like(t.users.email, "%@sample.manavizag.local")).returning({ id: t.users.id });
  console.log(`[db] removed ${removed.length} sample listings and ${users.length} sample accounts`);
  await h.close();
});
