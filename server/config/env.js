const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config({ quiet: true });

const originList = z
    .string()
    .default("http://localhost:5173")
    .transform((value) => value.split(",").map((item) => item.trim()).filter(Boolean))
    .refine(
        (list) =>
            list.length > 0 &&
            list.every((item) => {
                try {
                    return new URL(item).origin === item;
                } catch {
                    return false;
                }
            }),
        "must be a comma-separated list of origins such as http://localhost:5173 (no path, no trailing slash)"
    );

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    // Required everywhere except the automated test run (which supplies its own database).
    MONGO_URI: z.string().min(1).optional(),
    CLIENT_URL: originList,
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(300),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional()
});

/**
 * Validate a raw environment object. Error messages name the offending variables
 * but never echo their values, so secrets cannot leak into logs.
 */
const parseEnv = (raw) => {
    const result = envSchema.safeParse(raw);

    if (!result.success) {
        const lines = result.error.issues.map((issue) => ` - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
        throw new Error(`Invalid environment configuration:\n${lines.join("\n")}`);
    }

    const parsed = result.data;

    if (parsed.NODE_ENV !== "test" && !parsed.MONGO_URI) {
        throw new Error("Invalid environment configuration:\n - MONGO_URI: is required");
    }

    return Object.freeze(parsed);
};

let env;
try {
    env = parseEnv(process.env);
} catch (error) {
    console.error(error.message);
    process.exit(1);
}

module.exports = { env, parseEnv };
