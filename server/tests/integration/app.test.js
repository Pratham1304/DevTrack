const request = require("supertest");
const app = require("../../app");

describe("app foundation", () => {
    it("GET /api/health returns the success envelope", async () => {
        const res = await request(app).get("/api/health");

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.message).toBe("DevTrack API is running!");
        expect(res.body.data.status).toBe("ok");
        expect(["connected", "disconnected"]).toContain(res.body.data.database);
    });

    it("returns a 404 error envelope for unknown routes", async () => {
        const res = await request(app).get("/api/does-not-exist");

        expect(res.status).toBe(404);
        expect(res.body).toEqual({
            success: false,
            error: { code: "NOT_FOUND", message: "Route GET /api/does-not-exist not found" }
        });
    });

    it("sets security headers and hides X-Powered-By", async () => {
        const res = await request(app).get("/api/health");

        expect(res.headers["x-powered-by"]).toBeUndefined();
        expect(res.headers["x-content-type-options"]).toBe("nosniff");
        expect(res.headers["strict-transport-security"]).toBeDefined();
        expect(res.headers["x-frame-options"]).toBeDefined();
    });

    it("echoes a request id and ignores unsafe incoming ids", async () => {
        const generated = await request(app).get("/api/health");
        expect(generated.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);

        const safe = await request(app).get("/api/health").set("X-Request-Id", "trace-123");
        expect(safe.headers["x-request-id"]).toBe("trace-123");

        const unsafe = await request(app).get("/api/health").set("X-Request-Id", "bad id with spaces!");
        expect(unsafe.headers["x-request-id"]).not.toBe("bad id with spaces!");
    });

    it("allows the configured CORS origin with credentials", async () => {
        const res = await request(app).get("/api/health").set("Origin", "http://localhost:5173");

        expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
        expect(res.headers["access-control-allow-credentials"]).toBe("true");
    });

    it("sends no CORS headers to other origins", async () => {
        const res = await request(app).get("/api/health").set("Origin", "https://evil.example.com");

        expect(res.status).toBe(200);
        expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    });

    it("rejects malformed JSON bodies with 400", async () => {
        const res = await request(app).post("/api/health").set("Content-Type", "application/json").send("{oops");

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("INVALID_JSON");
    });

    it("rejects bodies over the 1mb limit with 413", async () => {
        const res = await request(app)
            .post("/api/anything")
            .set("Content-Type", "application/json")
            .send(JSON.stringify({ blob: "x".repeat(1024 * 1024 + 10) }));

        expect(res.status).toBe(413);
        expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    });
});
