import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional()
);

const EnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  ADMIN_API_KEY: z.string().min(16),
  WHATSAPP_AUTH_DIR: z.string().default(".baileys_auth"),
  WHATSAPP_AUTO_CONNECT: z.coerce.boolean().default(false),
  WHATSAPP_DELIVERY_MODE: z.enum(["mock", "baileys"]).default("mock"),
  WHATSAPP_VERIFY_TOKEN: optionalString
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const env = parsed.data;
export type Env = z.infer<typeof EnvSchema>;
