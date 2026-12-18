const { parseEnv } = require("../../config/env");

describe("parseEnv", () => {
    it("applies defaults and splits CLIENT_URL into a list", () => {
        const env = parseEnv({ NODE_ENV: "development", MONGO_URI: "mongodb://x/db" });

        expect(env.PORT).toBe(5000);
        expect(env.CLIENT_URL).toEqual(["http://localhost:5173"]);
        expect(env.BCRYPT_ROUNDS).toBe(12);
        expect(Object.isFrozen(env)).toBe(true);
    });

    it("accepts multiple origins", () => {
        const env = parseEnv({ NODE_ENV: "test", CLIENT_URL: "https://a.example.com, https://b.example.com" });
        expect(env.CLIENT_URL).toEqual(["https://a.example.com", "https://b.example.com"]);
    });

    it("requires MONGO_URI outside of test", () => {
        expect(() => parseEnv({ NODE_ENV: "production" })).toThrow(/MONGO_URI/);
    });

    it("does not require MONGO_URI in test", () => {
        expect(() => parseEnv({ NODE_ENV: "test" })).not.toThrow();
    });

    it("rejects invalid values and names the variable", () => {
        expect(() => parseEnv({ NODE_ENV: "test", PORT: "99999" })).toThrow(/PORT/);
        expect(() => parseEnv({ NODE_ENV: "test", CLIENT_URL: "http://x.com/path/" })).toThrow(/CLIENT_URL/);
        expect(() => parseEnv({ NODE_ENV: "test", BCRYPT_ROUNDS: "2" })).toThrow(/BCRYPT_ROUNDS/);
    });

    it("never echoes configuration values in error messages", () => {
        const secret = "mongodb+srv://admin:SuperSecret123@cluster.example.net/db";
        try {
            parseEnv({ NODE_ENV: "production", MONGO_URI: secret, PORT: "nope" });
        } catch (error) {
            expect(error.message).not.toContain("SuperSecret123");
            expect(error.message).toContain("PORT");
            return;
        }
        throw new Error("expected parseEnv to throw");
    });
});
