const { Router } = require("express");
const WebhookController = require("../controllers/webhookController");
const crypto = require("crypto");

const webHookRouter = Router();
const secret = process.env.PAYSTACK_SECRET_KEY;

const verifyPaystackSignature = (req, res, next) => {
  try {
    console.log("------------------------------------------");
    console.log("Running paystack webhook ");
    console.log("------------------------------------------");
    const hash = crypto
      .createHmac("sha512", secret)
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (hash == req.headers["x-paystack-signature"]) {
      next(); // Signature is valid, proceed to the webhook logic
    } else {
      return res.status(401).json({ message: "Invalid signature" });
    }
  } catch (error) {
    console.log(error);
  } finally {
    console.log("------------------------------------------");
    console.log("Ran paystack webhook ");
    console.log("------------------------------------------");
  }
};

const verifyFlutterwaveSignature = (req, res, next) => {
  try {
    const secretHash = process.env.FLUTTERWAVE_ENCRYPTION_KEY; // Set this in your environment variables
    const signature = req.headers["verif-hash"];

    if (!signature || signature !== secretHash) {
      return res.status(401).json({ message: "No signature header found" });
    }

    console.log(secretHash);
    console.log(req);
    next();
  } catch (error) {
    console.log(error);
  }
};
webHookRouter.post(
  "/paystack",
  verifyPaystackSignature,
  WebhookController.HandlePaystackWebHook
);

webHookRouter.post(
  "/flutterwave",
  verifyFlutterwaveSignature,
  WebhookController.HandleFlutterWebHook
);

module.exports = { webHookRouter };
