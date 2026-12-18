const express = require("express");
const errorHandler = require("../../middleware/errorHandler");

// Builds a throwaway Express app so middleware can be tested in isolation.
const buildApp = (setup) => {
    const app = express();
    app.use(express.json());
    setup(app);
    app.use(errorHandler);
    return app;
};

module.exports = { buildApp };
