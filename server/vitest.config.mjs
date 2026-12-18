import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        // Backend is CommonJS; test files use require() and the injected globals.
        globals: true,
        environment: "node",
        include: ["tests/**/*.test.js"],
        globalSetup: ["./tests/helpers/globalSetup.mjs"],
        env: {
            NODE_ENV: "test",
            BCRYPT_ROUNDS: "4",
            CLIENT_URL: "http://localhost:5173"
        },
        testTimeout: 20000,
        hookTimeout: 60000
    }
});
