const request = require("supertest");
const mongoose = require("mongoose");
const { z } = require("zod");
const ApiError = require("../../utils/ApiError");
const { buildApp } = require("../helpers/miniApp");

const app = buildApp((a) => {
    a.get("/api-error", () => {
        throw ApiError.forbidden("Nope");
    });
    a.get("/conflict", () => {
        throw ApiError.conflict("Already there", [{ field: "email", message: "taken" }]);
    });
    a.get("/zod", () => {
        z.object({ email: z.email() }).parse({ email: "bad" });
    });
    a.get("/async-reject", async () => {
        await Promise.reject(ApiError.notFound("Missing thing"));
    });
    a.get("/mongoose-validation", async () => {
        const schema = new mongoose.Schema({ name: { type: String, required: true } });
        const Model = mongoose.models.ErrTmp || mongoose.model("ErrTmp", schema);
        await new Model({}).validate();
    });
    a.get("/cast", () => {
        throw new mongoose.Error.CastError("ObjectId", "abc", "_id");
    });
    a.get("/duplicate", () => {
        throw Object.assign(new Error("E11000 duplicate key ... secret-index-name"), {
            code: 11000,
            keyPattern: { email: 1 }
        });
    });
    a.get("/boom", () => {
        throw new Error("database password is hunter2");
    });
});

describe("errorHandler", () => {
    beforeEach(() => {
        // The mini app has no request logger, so the handler falls back to console.error.
        vi.spyOn(console, "error").mockImplementation(() => {});
    });
    afterEach(() => vi.restoreAllMocks());

    it("renders ApiError with status, code and message", async () => {
        const res = await request(app).get("/api-error");
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, error: { code: "FORBIDDEN", message: "Nope" } });
    });

    it("includes details on ApiError", async () => {
        const res = await request(app).get("/conflict");
        expect(res.status).toBe(409);
        expect(res.body.error.details).toEqual([{ field: "email", message: "taken" }]);
    });

    it("maps ZodError to a 400 validation error with field details", async () => {
        const res = await request(app).get("/zod");
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
        expect(res.body.error.details[0].field).toBe("email");
    });

    it("handles rejected promises from async handlers (Express 5)", async () => {
        const res = await request(app).get("/async-reject");
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("maps Mongoose validation errors to 400", async () => {
        const res = await request(app).get("/mongoose-validation");
        expect(res.status).toBe(400);
        expect(res.body.error.details[0].field).toBe("name");
    });

    it("maps CastError to 400 INVALID_ID", async () => {
        const res = await request(app).get("/cast");
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("INVALID_ID");
    });

    it("maps duplicate-key errors to 409 without leaking index details", async () => {
        const res = await request(app).get("/duplicate");
        expect(res.status).toBe(409);
        expect(res.body.error.details).toEqual([{ field: "email", message: "must be unique" }]);
        expect(JSON.stringify(res.body)).not.toContain("secret-index-name");
    });

    it("returns a generic 500 and does not leak internal messages", async () => {
        const res = await request(app).get("/boom");
        expect(res.status).toBe(500);
        expect(res.body.error.code).toBe("INTERNAL_ERROR");
        expect(JSON.stringify(res.body)).not.toContain("hunter2");
        expect(res.body.error.stack).toBeUndefined();
    });

    it("rejects malformed JSON with 400 INVALID_JSON", async () => {
        const res = await request(app).post("/anything").set("Content-Type", "application/json").send("{bad json");
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("INVALID_JSON");
    });
});
