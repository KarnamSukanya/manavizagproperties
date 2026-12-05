import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { handler, json, readJson } from "@/lib/server/api";
import { createListing } from "@/lib/server/listing";
import { rateLimit } from "@/lib/server/rate-limit";
import { listingInputSchema } from "@/lib/validation/listing";

const body = z.object({ data: listingInputSchema, action: z.enum(["draft", "submit"]) });

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  rateLimit(`listing-create:${user.id}`, 20, 3600_000);
  const { data, action } = await readJson(req, body);
  const result = await createListing(user, data, action);
  return json(result, 201);
});
