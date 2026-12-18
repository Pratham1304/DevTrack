const crypto = require("crypto");
const mongoose = require("mongoose");

// Connects to the shared in-memory server using a database unique to the calling test file.
const connectTestDb = async () => {
    const base = process.env.TEST_MONGO_URI;
    if (!base) throw new Error("TEST_MONGO_URI is not set - was the vitest globalSetup skipped?");

    const dbName = `devtrack_test_${crypto.randomBytes(6).toString("hex")}`;
    await mongoose.connect(base, { dbName });
};

const clearTestDb = async () => {
    const { collections } = mongoose.connection;
    await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
};

const disconnectTestDb = async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
};

module.exports = { connectTestDb, clearTestDb, disconnectTestDb };
