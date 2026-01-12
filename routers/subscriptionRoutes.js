const express = require("express");

const SubscriptionController = require("../controllers/subscriptionController");
const Auth = require("../middleware/auth");
const subscriptionRouter = express.Router();

subscriptionRouter.post(
  "/onboarding/create/:userid",
  SubscriptionController.OnboardUser
);
subscriptionRouter.post(
  "/verify-payment",
  SubscriptionController.verifyPayment
);
subscriptionRouter.use(Auth);

subscriptionRouter.post(
  "/:organizationId",
  SubscriptionController.createSubscription
);
subscriptionRouter.patch(
  "/:organizationId",
  SubscriptionController.updateSubscription
);

subscriptionRouter.get(
  "/:organizationId",
  SubscriptionController.getSubscriptionsForUser
);

subscriptionRouter.get(
  "/user/active/:organizationId",
  SubscriptionController.getCurrentSubscriptionForUser
);

subscriptionRouter.get("/flutterwave", SubscriptionController.verifyPayment);

subscriptionRouter.get("/paystack", SubscriptionController.verifyPayment);
subscriptionRouter.post(
  "/renew/:organizationId",
  SubscriptionController.renewSubscription
);

module.exports = subscriptionRouter;
