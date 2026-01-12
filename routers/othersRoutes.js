const express = require("express");
const {
  cleanupDatabase,
  toggleNotifications,
  modifyModels,
  modifyaddHappendAt,
  changePassword,
  modifyPatrolModels,
  fixUndefinedLogs,
  fixGuards,
  fixInvoices,
} = require("../controllers/othersController");

const router = express.Router();

router.get("/modify-models", modifyModels);
router.get("/toggle-notifications", toggleNotifications);
router.get("/modify-happendat", modifyaddHappendAt);
router.get("/modify-patrol", modifyPatrolModels);
router.get("/fix-undefined-logs", fixUndefinedLogs);
router.get("/fix-guards", fixGuards);
router.get("/fix-invoicing", fixInvoices);
router.get("/change-password", changePassword);

module.exports = router;
