const { rateLimit } = require("express-rate-limit");
const ApiError = require("../utils/ApiError");
const { env } = require("../config/env");

const createRateLimiter = ({
    windowMs,
    limit,
    message = "Too many requests, please try again later.",
    skip
}) =>
    rateLimit({
        windowMs,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        skip,
        handler: (req, res, next) => next(new ApiError(429, "RATE_LIMITED", message))
    });

// Broad per-IP limit for the whole API. Stricter limiters (login, register) are
// added with the auth routes using createRateLimiter.
const apiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: env.RATE_LIMIT_MAX,
    skip: () => env.NODE_ENV === "test"
});

module.exports = { createRateLimiter, apiLimiter };
