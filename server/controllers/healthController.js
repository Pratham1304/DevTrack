const mongoose = require("mongoose");
const { sendSuccess } = require("../utils/response");

// Liveness check. Always 200 while the process is up; `database` reports the
// current MongoDB connection state so operators can see degraded status.
const getHealth = (req, res) => {
    const database = mongoose.connection.readyState === 1 ? "connected" : "disconnected";

    return sendSuccess(res, { status: "ok", database }, { message: "DevTrack API is running!" });
};

module.exports = { getHealth };
