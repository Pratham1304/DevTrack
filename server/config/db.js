const mongoose = require("mongoose");
const { env } = require("./env");
const logger = require("../utils/logger");

// Drop unknown fields from query filters instead of passing them through to MongoDB.
mongoose.set("strictQuery", true);

const connectDB = async (uri = env.MONGO_URI) => {
    try {
        const connection = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

        logger.info(`MongoDB Connected: ${connection.connection.host}`);
        return connection;
    } catch (error) {
        logger.error(`MongoDB Connection Error: ${error.message}`);
        process.exit(1);
    }
};

const disconnectDB = async () => {
    await mongoose.disconnect();
};

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
