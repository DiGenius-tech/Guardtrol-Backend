const { Router } = require("express");
const auth = require("../middleware/auth");
const { GetClockLogs } = require("../controllers/clockInAndClockOutController");

const clockInAndClockOutRouter = Router();
clockInAndClockOutRouter.use(auth);

clockInAndClockOutRouter.get("/", GetClockLogs);

module.exports = { clockInAndClockOutRouter };
