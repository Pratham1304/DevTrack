const app = require("./app");
const { env } = require("./config/env");
const connectDB = require("./config/db");
const { disconnectDB } = require("./config/db");
const logger = require("./utils/logger");

// Start server after database connection
const startServer = async () => {
    await connectDB();

    const server = app.listen(env.PORT, () => {
        logger.info(`Server running on port ${env.PORT} (${env.NODE_ENV})`);
    });

    const shutdown = (signal) => {
        logger.info(`${signal} received, shutting down`);
        server.close(async () => {
            await disconnectDB();
            process.exit(0);
        });
        // Force exit if connections do not drain in time.
        setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("unhandledRejection", (reason) => logger.error({ err: reason }, "Unhandled promise rejection"));
};

startServer();
