const { Router } = require("express");

const authController_Support = require("../../controllers/support/auth-controller-support");
const { validateToken } = require("../../middleware/support/support-auth");

const authRouter_SUPPORT = Router();

authRouter_SUPPORT.post("/login", authController_Support.SignIn);

authRouter_SUPPORT.post(
  "/authorise-client-console-access",
  authController_Support.SignIn
);

authRouter_SUPPORT.post(
  "/generate-client-console-access",
  authController_Support.GenerateClientAuthToken
);

module.exports = { authRouter_SUPPORT };
