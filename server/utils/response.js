/**
 * Consistent success envelope:
 *   { success: true, message?, data, meta? }
 * Errors use { success: false, error: { code, message, details? } } (see errorHandler).
 */
const sendSuccess = (res, data = null, { status = 200, message, meta } = {}) => {
    const body = { success: true };

    if (message) body.message = message;
    body.data = data;
    if (meta) body.meta = meta;

    return res.status(status).json(body);
};

module.exports = { sendSuccess };
