const request = require("supertest");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const app = require("../../app");
const User = require("../../models/User");
const { connectTestDb, clearTestDb, disconnectTestDb } = require("../helpers/db");

const valid = { name: "Ada Lovelace", email: "Ada@Example.com", password: "CorrectHorse1" };

beforeAll(async () => {
    await connectTestDb();
    await User.init(); // ensure the unique index exists before duplicate tests
});
afterEach(clearTestDb);
afterAll(disconnectTestDb);

describe("User model", () => {
    it("hashes the password on save and never stores plaintext", async () => {
        await User.create(valid);

        const raw = await mongoose.connection.collection("users").findOne({});
        expect(raw.password).not.toBe(valid.password);
        expect(raw.password).toMatch(/^\$2[aby]\$/);
        expect(await bcrypt.compare(valid.password, raw.password)).toBe(true);
    });

    it("normalizes email to lowercase and trims the name", async () => {
        const user = await User.create({ ...valid, name: "  Ada  " });
        expect(user.email).toBe("ada@example.com");
        expect(user.name).toBe("Ada");
    });

    it("excludes the password from queries by default", async () => {
        await User.create(valid);
        const found = await User.findOne({ email: "ada@example.com" });
        expect(found.password).toBeUndefined();
    });

    it("comparePassword accepts the right password and rejects wrong ones", async () => {
        await User.create(valid);
        const user = await User.findOne({ email: "ada@example.com" }).select("+password");

        expect(await user.comparePassword(valid.password)).toBe(true);
        expect(await user.comparePassword("WrongPassword1")).toBe(false);
        expect(await user.comparePassword(undefined)).toBe(false);
        expect(await user.comparePassword({ $ne: "" })).toBe(false);
    });

    it("does not re-hash an unchanged password when other fields are saved", async () => {
        await User.create(valid);
        const user = await User.findOne({ email: "ada@example.com" }).select("+password");
        const before = user.password;

        user.name = "Ada L.";
        await user.save();

        const after = await User.findOne({ email: "ada@example.com" }).select("+password");
        expect(after.password).toBe(before);
    });

    it("serializes without password or __v and exposes id", async () => {
        const user = await User.create(valid);
        const json = user.toJSON();

        expect(json.password).toBeUndefined();
        expect(json.__v).toBeUndefined();
        expect(json._id).toBeUndefined();
        expect(json.id).toBe(user._id.toString());
    });

    it("enforces password length and email format", async () => {
        await expect(User.create({ ...valid, password: "short" })).rejects.toThrow(/at least 8/);
        await expect(User.create({ ...valid, password: "x".repeat(73) })).rejects.toThrow(/at most 72/);
        await expect(User.create({ ...valid, email: "not-an-email" })).rejects.toThrow(/Email is invalid/);
        await expect(User.create({ email: valid.email, password: valid.password })).rejects.toThrow(/Name is required/);
    });

    it("enforces unique email at the database level (case-insensitive via lowercase)", async () => {
        await User.create(valid);
        await expect(User.create({ ...valid, email: "ADA@example.com" })).rejects.toMatchObject({ code: 11000 });
    });
});

describe("health endpoint with a live database", () => {
    it("reports the database as connected", async () => {
        const res = await request(app).get("/api/health");
        expect(res.body.data.database).toBe("connected");
    });
});
