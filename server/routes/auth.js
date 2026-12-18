const r = require("express").Router();
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const { model, Schema } = require("mongoose");
const User = require("../models/User");
const validate = require("../middleware/validate");
const E = require("../utils/ApiError");
const { sendSuccess: ok } = require("../utils/response");

const schema = new Schema({ user: { type: Schema.Types.ObjectId, index: true }, hash: { type: String, unique: true },
  family: { type: String, index: true }, expiresAt: { type: Date, expires: 0 }, revokedAt: { type: Date, default: null } });
const Token = model("RefreshToken", schema);

const DAYS7 = 7 * 864e5;
const cookie = { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/api/auth" };
const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
const read = (req) => /(?:^|;\s*)rt=([a-f0-9]{64})/.exec(req.headers.cookie || "")?.[1];
const secret = () => {
  const s = process.env.JWT_ACCESS_SECRET;
  if (!s || s.length < 32) throw new Error("JWT_ACCESS_SECRET must be 32+ characters");
  return s;
};

async function session(res, user, status, family = crypto.randomUUID()) {
  const raw = crypto.randomBytes(32).toString("hex");
  await Token.create({ user: user._id, hash: hash(raw), family, expiresAt: new Date(Date.now() + DAYS7) });
  res.cookie("rt", raw, { ...cookie, maxAge: DAYS7 });
  ok(res, { user, token: jwt.sign({ sub: user.id, fam: family }, secret(), { expiresIn: "15m" }) }, { status });
}

// Checking the token family makes logout and password change take effect at once.
async function requireAuth(req, res, next) {
  try {
    const p = jwt.verify(req.headers.authorization?.replace("Bearer ", ""), secret(), { algorithms: ["HS256"] });
    if (!(await Token.exists({ family: p.fam, revokedAt: null }))) throw new Error("revoked");
    req.userId = p.sub;
    next();
  } catch { next(E.unauthorized()); }
}

const email = z.email().toLowerCase();
const password = z.string().min(8).max(72);
const body = (shape) => validate({ body: z.object(shape) });

r.post("/register", body({ name: z.string().trim().min(2).max(80), email, password }), async (req, res) =>
  session(res, await User.create(req.body), 201));
r.post("/login", body({ email, password }), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+password");
  if (!user || !(await user.comparePassword(req.body.password))) throw E.unauthorized("Invalid email or password");
  await session(res, user);
});
r.post("/refresh", async (req, res) => {
  const raw = read(req);
  if (!raw) throw E.unauthorized();
  const h = hash(raw);
  const old = await Token.findOneAndUpdate({ hash: h, revokedAt: null, expiresAt: { $gt: new Date() } }, { revokedAt: new Date() });
  if (!old) {
    const reused = await Token.findOne({ hash: h });
    if (reused) await Token.deleteMany({ family: reused.family });
    throw E.unauthorized("Session expired, please log in again");
  }
  const user = await User.findById(old.user);
  if (!user) throw E.unauthorized();
  await session(res, user, 200, old.family);
});
r.post("/logout", async (req, res) => {
  const raw = read(req);
  const found = raw && (await Token.findOne({ hash: hash(raw) }));
  if (found) await Token.deleteMany({ family: found.family });
  res.clearCookie("rt", cookie);
  ok(res);
});
r.post("/password", requireAuth, body({ current: password, password }), async (req, res) => {
  const user = await User.findById(req.userId).select("+password");
  if (!(await user.comparePassword(req.body.current))) throw E.badRequest("Current password is incorrect");
  user.password = req.body.password;
  await user.save();
  await Token.deleteMany({ user: user._id });
  await session(res, user);
});
module.exports = { router: r, requireAuth };
