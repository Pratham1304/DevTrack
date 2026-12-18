/**
 * Operational error with an HTTP status and a stable machine-readable code.
 * Throw these from services and controllers; the error middleware renders them.
 */
class ApiError extends Error {
    constructor(statusCode, code, message, details) {
        super(message);
        this.name = "ApiError";
        this.statusCode = statusCode;
        this.code = code;
        if (details !== undefined) this.details = details;
        Error.captureStackTrace?.(this, ApiError);
    }

    static badRequest(message = "Bad request", details) {
        return new ApiError(400, "BAD_REQUEST", message, details);
    }

    static validation(details, message = "Validation failed") {
        return new ApiError(400, "VALIDATION_ERROR", message, details);
    }

    static unauthorized(message = "Authentication required") {
        return new ApiError(401, "UNAUTHORIZED", message);
    }

    static forbidden(message = "You do not have permission to perform this action") {
        return new ApiError(403, "FORBIDDEN", message);
    }

    static notFound(message = "Resource not found") {
        return new ApiError(404, "NOT_FOUND", message);
    }

    static conflict(message = "Resource already exists", details) {
        return new ApiError(409, "CONFLICT", message, details);
    }
}

module.exports = ApiError;
