const { Router } = require("express");

const { fetchLog } = require("../controllers/logController");
const auth = require("../middleware/auth");
const logController = require("../controllers/logController");

const logRouter = Router();

logRouter.use(auth);
logRouter.get("/:organizationId", logController.fetchTimelineLogs);

module.exports = { logRouter };
