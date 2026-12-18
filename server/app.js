const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pinoHttp = require("pino-http");

const { env } = require("./config/env");
const logger = require("./utils/logger");
const sanitize = require("./middleware/sanitize");
const { apiLimiter } = require("./middleware/rateLimiter");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const routes = require("./routes");

const app = express();

// Required for correct client IPs (rate limiting) behind nginx / a platform proxy.
app.set("trust proxy", env.TRUST_PROXY);

app.use(helmet());

app.use(
    cors({
        // Disallowed origins simply receive no CORS headers, so browsers block them.
        origin: (origin, callback) => callback(null, !origin || env.CLIENT_URL.includes(origin)),
        credentials: true
    })
);

app.use(
    pinoHttp({
        logger,
        genReqId: (req, res) => {
            const incoming = req.headers["x-request-id"];
            const id = typeof incoming === "string" && /^[\w-]{1,64}$/.test(incoming) ? incoming : crypto.randomUUID();
            res.setHeader("X-Request-Id", id);
            return id;
        },
        // Log only what is needed to trace a request; full header dumps are noisy and risky.
        serializers: {
            req: (req) => ({ id: req.id, method: req.method, url: req.url }),
            res: (res) => ({ statusCode: res.statusCode })
        },
        autoLogging: { ignore: (req) => req.url === "/api/health" },
        customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info")
    })
);

app.use(express.json({ limit: "1mb" }));
app.use(sanitize);
app.use("/api", apiLimiter);

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
