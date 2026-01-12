const { Router } = require("express");

const {
  Change_Password__USER__Put,
  ValidateClientAuthToken,
} = require("../controllers/authController");

const authRouter = Router();
const auth = require("../middleware/auth");

authRouter.post(
  "/authorise-client-console-access/:support_token",
  ValidateClientAuthToken
);

authRouter.use(auth);
authRouter.put("/update-password", Change_Password__USER__Put);

module.exports = { authRouter };
