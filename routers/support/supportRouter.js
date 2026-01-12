const { Router } = require("express");
const OrganizationRoutes = require("./organization-routes-support");
const { authRouter_SUPPORT } = require("./auth-route-support");
const OrganizationRoutes_SUPPORT = require("./organization-routes-support");
const SubscriptionsRoutes_SUPPORT = require("./subscription-routes-support");
const beatRouter_SUPPORT = require("./beat-routes-support");
const guardRouter_SUPPORT = require("./guard-routes-support");
const patrolRouter_Support = require("./patrol-routes-support");
const ticketsRouter_Support = require("./ticket-router-support");
const ticketsResponseRouter_Support = require("./ticket-response-router-support");
const ticketsCategoriesRouter_Support = require("./ticket-categories-router-support");
const pointRouter_Support = require("./point-routes-support");
const supportUsersRouter_Support = require("./support-user-routes-support");
const faqCategoriesRouter_Support = require("./faq-categories-router-support");
const faqRouter_Support = require("./faq-router-support");

const rootRouter_SUPPORT = Router();

rootRouter_SUPPORT.get("/", (req, res, next) => {
  res.send("Guardtol-support api running");
});

rootRouter_SUPPORT.use("/organizations", OrganizationRoutes_SUPPORT);
rootRouter_SUPPORT.use("/subscriptions", SubscriptionsRoutes_SUPPORT);
rootRouter_SUPPORT.use("/beats", beatRouter_SUPPORT);
rootRouter_SUPPORT.use("/guards", guardRouter_SUPPORT);
rootRouter_SUPPORT.use("/patrols", patrolRouter_Support);
rootRouter_SUPPORT.use("/points", pointRouter_Support);
rootRouter_SUPPORT.use("/support-users", supportUsersRouter_Support);
rootRouter_SUPPORT.use("/faqs", faqRouter_Support);
rootRouter_SUPPORT.use("/faq-categories", faqCategoriesRouter_Support);
rootRouter_SUPPORT.use("/points", pointRouter_Support);
rootRouter_SUPPORT.use("/auth", authRouter_SUPPORT);
rootRouter_SUPPORT.use("/tickets", ticketsRouter_Support);
rootRouter_SUPPORT.use("/ticket-categories", ticketsCategoriesRouter_Support);
rootRouter_SUPPORT.use("/ticket-responses", ticketsResponseRouter_Support);

module.exports = { rootRouter_SUPPORT };
