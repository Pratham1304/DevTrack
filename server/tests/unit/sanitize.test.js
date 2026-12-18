const request = require("supertest");
const sanitize = require("../../middleware/sanitize");
const { buildApp } = require("../helpers/miniApp");

const app = buildApp((a) => {
    a.use(sanitize);
    a.post("/echo", (req, res) => res.json({ body: req.body, query: req.query }));
});

describe("sanitize", () => {
    it("removes operator keys, dotted keys and prototype-pollution keys from the body", async () => {
        const res = await request(app)
            .post("/echo")
            .set("Content-Type", "application/json")
            .send('{"email":{"$gt":""},"name":"ok","a.b":1,"nested":{"$where":"x","keep":true},"__proto__":{"polluted":true},"list":[{"$ne":1,"x":2}]}');

        expect(res.body.body).toEqual({ email: {}, name: "ok", nested: { keep: true }, list: [{ x: 2 }] });
        expect({}.polluted).toBeUndefined();
    });

    it("sanitizes req.query (Express 5 getter) so the cleaned value is what handlers read", async () => {
        const res = await request(app).post("/echo?$where=1&status=open&a.b=2");
        expect(res.body.query).toEqual({ status: "open" });
    });

    it("leaves ordinary values untouched", () => {
        const input = { a: 1, b: "two", c: [true, null], d: { e: "f" } };
        expect(sanitize.clean(input)).toEqual(input);
    });

    it("rejects excessively nested payloads", async () => {
        let deep = "1";
        for (let i = 0; i < 40; i++) deep = `{"a":${deep}}`;

        const res = await request(app).post("/echo").set("Content-Type", "application/json").send(deep);
        expect(res.status).toBe(400);
    });
});
