const ApiError = require("../utils/ApiError");

const MAX_DEPTH = 20;
const POLLUTION_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Remove keys that could be interpreted as MongoDB operators ("$where", "$gt"),
 * dotted paths ("a.b"), or prototype-pollution vectors. Returns a new value.
 */
const clean = (value, depth = 0) => {
    if (depth > MAX_DEPTH) {
        throw ApiError.badRequest("Request data is nested too deeply");
    }

    if (Array.isArray(value)) {
        return value.map((item) => clean(item, depth + 1));
    }

    if (value && typeof value === "object") {
        const out = {};
        for (const [key, inner] of Object.entries(value)) {
            if (key.startsWith("$") || key.includes(".") || POLLUTION_KEYS.has(key)) continue;
            out[key] = clean(inner, depth + 1);
        }
        return out;
    }

    return value;
};

/**
 * Express 5 compatible. req.query is a prototype getter that re-parses on every
 * access, so mutating it has no effect; instead the sanitized object is defined
 * as an own property on the request.
 */
const sanitize = (req, res, next) => {
    try {
        if (req.body && typeof req.body === "object") {
            req.body = clean(req.body);
        }

        Object.defineProperty(req, "query", {
            value: clean(req.query),
            writable: true,
            configurable: true,
            enumerable: true
        });

        next();
    } catch (error) {
        next(error);
    }
};

sanitize.clean = clean;

module.exports = sanitize;
