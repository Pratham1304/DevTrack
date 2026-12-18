import { MongoMemoryServer } from "mongodb-memory-server";

let mongod;

// One in-memory MongoDB for the whole run. Each test file uses its own database
// name (see helpers/db.js) so files stay isolated. Set MONGOMS_SYSTEM_BINARY to
// use a locally installed mongod instead of downloading one.
export async function setup() {
    mongod = await MongoMemoryServer.create();
    process.env.TEST_MONGO_URI = mongod.getUri();
}

export async function teardown() {
    await mongod?.stop();
}
