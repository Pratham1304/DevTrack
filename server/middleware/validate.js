const ApiError = require("../utils/ApiError");

/**
 * validate({ params, query, body }) - each value is a Zod schema.
 *
 * Parsed (coerced, defaulted, stripped) values are exposed as req.validated.{params,query,body}.
 * Controllers should read req.validated.query rather than req.query: in Express 5
 * req.query is a getter and cannot be replaced by middleware.
 */
const validate = (schemas) => (req, res, next) => {
    const validated = {};
    const issues = [];

    for (const location of ["params", "query", "body"]) {
        const schema = schemas[location];
        if (!schema) continue;

        const result = schema.safeParse(req[location] ?? {});

        if (result.success) {
            validated[location] = result.data;
        } else {
            for (const issue of result.error.issues) {
                issues.push({ location, field: issue.path.join("."), message: issue.message });
            }
        }
    }

    if (issues.length) {
        return next(ApiError.validation(issues));
    }

    req.validated = validated;
    if (validated.body) req.body = validated.body;
    if (validated.params) req.params = validated.params;

    return next();
};

module.exports = validate;
