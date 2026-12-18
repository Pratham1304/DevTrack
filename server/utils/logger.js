const pino = require("pino");
const { env } = require("../config/env");

const defaultLevel = { test: "silent", production: "info", development: "debug" }[env.NODE_ENV];

const logger = pino({
    level: env.LOG_LEVEL || defaultLevel,
    redact: {
        paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            'res.headers["set-cookie"]',
            "*.password",
            "*.currentPassword",
            "*.newPassword",
            "*.refreshToken",
            "*.token"
        ],
        censor: "[REDACTED]"
    },
    // pino-pretty is a dev dependency; it is only used while developing locally.
    transport:
        env.NODE_ENV === "development"
            ? { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:HH:MM:ss" } }
            : undefined
});

module.exports = logger;
