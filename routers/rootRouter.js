const { Router } = require("express");
const { cardRouter } = require("./card-route");
const { settingsRouter } = require("./settings-route");
const { authRouter } = require("./auth-route");
const subscriptionRouter = require("./subscriptionRoutes");
const shiftRouter = require("./shiftRouter");
const pointRouter = require("./pointRoutes");
const patrolRouter = require("./patrolRoutes");
const InvoiceRouter = require("./invoiceRoutes");
const {
  sendWhatsAppMessageWeekEnd,
  sendWhatsAppMessageWeekStart,
} = require("../cron-jobs/notifications-service");
const { sendMonthlyReportEmail } = require("../services/monthly");
const { ClockIn } = require("../controllers/mobileController");
const { clockInAndClockOutRouter } = require("./clock-in-and-out-router");
const PatrolController = require("../controllers/patrolController");

const { logRouter } = require("./log-router");
const userRoutes = require("../routers/user-routes");
const PanicRoutes = require("./panicRoutes");
const modificationsRouter = require("./modificationsRouter");
const ticketRouter = require("./ticketRouter");
const faqRouter = require("./faqRouter");
const faqCategoriesRouter = require("./faqCategoriesRouter");
const ticketCategoriesRouter = require("./ticketCategoriesRouter");
const ticketResponse = require("./ticketResponseRouter");
const rolesRouter = require("./rolesRouter");
const othersRouter = require("./othersRoutes");
const User = require("../models/user-model");
const Role = require("../models/roleModel");
const reportRouter = require("./reportRouter");
const reportController = require("../controllers/reportController");
const { webHookRouter } = require("./webhook-router");
const rootRouter = Router();

rootRouter.get("/", (req, res, next) => {
  res.send(`Guardtol api running and connected to ${process.env.MONGO_URL}`);
});

rootRouter.use("/modifications", modificationsRouter);
// rootRouter.use("/others", othersRouter);
rootRouter.use("/users", userRoutes);
rootRouter.use("/clock-in-and-out", clockInAndClockOutRouter);
rootRouter.use("/settings", settingsRouter);
rootRouter.use("/subscriptions", subscriptionRouter);
rootRouter.use("/tickets", ticketRouter);
rootRouter.use("/faqs", faqRouter);
rootRouter.use("/faqs-categories", faqCategoriesRouter);
rootRouter.use("/ticket-categories", ticketCategoriesRouter);
rootRouter.use("/ticket-responses", ticketResponse);
rootRouter.use("/shifts", shiftRouter);
rootRouter.use("/roles", rolesRouter);
rootRouter.use("/logs", logRouter);
rootRouter.use("/patrols", patrolRouter);
rootRouter.use("/reports", reportRouter);
rootRouter.use("/invoices", InvoiceRouter);
rootRouter.use("/panic", PanicRoutes);
rootRouter.use("/webhook", webHookRouter);
rootRouter.use("/auth", authRouter);
rootRouter.use("/points", pointRouter);
rootRouter.use("/card", cardRouter);

module.exports = { rootRouter };
