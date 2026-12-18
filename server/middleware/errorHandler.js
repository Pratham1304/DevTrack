const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const { env } = require("../config/env");

const zodDetails = (issues, location) =>
    issues.map((issue) => ({
        ...(location ? { location } : {}),
        field: issue.path.join("."),
        message: issue.message
    }));

/**
 * Translate any thrown value into the standard error envelope.
 * Unknown errors become a generic 500: internal messages and stacks never reach
 * the client in production.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    let status = 500;
    let code = "INTERNAL_ERROR";
    let message = "Something went wrong. Please try again later.";
    let details;

    if (err instanceof ApiError) {
        ({ statusCode: status, code, message, details } = err);
    } else if (err?.name === "ZodError" && Array.isArray(err.issues)) {
        status = 400;
        code = "VALIDATION_ERROR";
        message = "Validation failed";
        details = zodDetails(err.issues);
    } else if (err instanceof mongoose.Error.ValidationError) {
        status = 400;
        code = "VALIDATION_ERROR";
        message = "Validation failed";
        details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    } else if (err instanceof mongoose.Error.CastError) {
        status = 400;
        code = "INVALID_ID";
        message = `Invalid value for "${err.path}"`;
    } else if (err?.code === 11000) {
        status = 409;
        code = "CONFLICT";
        const fields = Object.keys(err.keyPattern || {});
        message = "A record with the same unique value already exists";
        details = fields.length ? fields.map((field) => ({ field, message: "must be unique" })) : undefined;
    } else if (err?.type === "entity.parse.failed") {
        status = 400;
        code = "INVALID_JSON";
        message = "Request body contains invalid JSON";
    } else if (err?.type === "entity.too.large") {
        status = 413;
        code = "PAYLOAD_TOO_LARGE";
        message = "Request body is too large";
    }

    if (status >= 500) {
        (req.log || console).error({ err }, "Unhandled error");
    }

    if (res.headersSent) {
        return next(err);
    }

    const error = { code, message };
    if (details !== undefined) error.details = details;
    if (env.NODE_ENV === "development" && status >= 500) error.stack = err?.stack;

    return res.status(status).json({ success: false, error });
};

module.exports = errorHandler;
