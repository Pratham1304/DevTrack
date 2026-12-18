const request = require("supertest");
const { createRateLimiter } = require("../../middleware/rateLimiter");
const { buildApp } = require("../helpers/miniApp");

describe("createRateLimiter", () => {
    it("returns 429 in the standard error envelope once the limit is exceeded", async () => {
        const app = buildApp((a) => {
            a.use(createRateLimiter({ windowMs: 60000, limit: 2, message: "Slow down" }));
            a.get("/ping", (req, res) => res.json({ ok: true }));
        });

        expect((await request(app).get("/ping")).status).toBe(200);
        expect((await request(app).get("/ping")).status).toBe(200);

        const blocked = await request(app).get("/ping");
        expect(blocked.status).toBe(429);
        expect(blocked.body).toEqual({ success: false, error: { code: "RATE_LIMITED", message: "Slow down" } });
        expect(blocked.headers["ratelimit"] || blocked.headers["ratelimit-limit"]).toBeDefined();
    });
});
