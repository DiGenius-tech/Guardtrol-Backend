const express = require("express");

const FaqController = require("../controllers/Faq-Controller");
const Auth = require("../middleware/auth");
const faqRouter = express.Router();
faqRouter.use(Auth);

faqRouter.get("/", FaqController.fetchFaqs);
module.exports = faqRouter;
