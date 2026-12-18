const request = require("supertest");
const { z } = require("zod");
const validate = require("../../middleware/validate");
const { buildApp } = require("../helpers/miniApp");

const app = buildApp((a) => {
    a.post(
        "/items/:id",
        validate({
            params: z.object({ id: z.string().regex(/^[a-f0-9]{24}$/, "Invalid id") }),
            query: z.object({ page: z.coerce.number().int().min(1).default(1) }),
            body: z.object({ title: z.string().trim().min(3), priority: z.enum(["low", "high"]).default("low") })
        }),
        (req, res) => res.json({ validated: req.validated, body: req.body })
    );
});

const id = "a".repeat(24);

describe("validate middleware", () => {
    it("passes parsed, coerced and defaulted values through", async () => {
        const res = await request(app).post(`/items/${id}?page=3`).send({ title: "  Hello  ", extra: "stripped" });

        expect(res.status).toBe(200);
        expect(res.body.validated.query).toEqual({ page: 3 });
        expect(res.body.body).toEqual({ title: "Hello", priority: "low" });
    });

    it("applies defaults for omitted query values", async () => {
        const res = await request(app).post(`/items/${id}`).send({ title: "Hello" });
        expect(res.body.validated.query.page).toBe(1);
    });

    it("returns 400 with every failing field and its location", async () => {
        const res = await request(app).post("/items/not-an-id?page=0").send({ title: "x" });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");

        const locations = res.body.error.details.map((d) => `${d.location}.${d.field}`).sort();
        expect(locations).toEqual(["body.title", "params.id", "query.page"]);
    });
});
