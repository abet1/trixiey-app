import { z } from "zod";

const environment = z.object({
  BLOOM_DATA_MODE: z.literal("sheets").optional(),
  APP_ORIGIN: z.string().refine((value) => {
    const url = URL.parse(value);
    if (!url || !["http:", "https:"].includes(url.protocol)) return false;
    return value === url.origin || value === url.origin + "/";
  }).optional(),
});

export function parseEnvironment(input: Record<string, string | undefined>) {
  const result = environment.safeParse(input);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error("Invalid environment settings for " + fields.join(", "));
  }
  return result.data;
}
