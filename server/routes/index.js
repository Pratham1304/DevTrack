const express = require("express");
const { getHealth } = require("../controllers/healthController");

const router = express.Router();

router.get("/health", getHealth);

// Feature routers are mounted here as they are built, e.g.:
// router.use("/auth", require("./authRoutes"));

router.use(require("./core"));

module.exports = router;
