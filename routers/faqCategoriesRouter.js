const express = require("express");

const FaqCategoriesController = require("../controllers/Faq-Categories-Controller");
const Auth = require("../middleware/auth");
const faqCategoriesRouter = express.Router();
faqCategoriesRouter.use(Auth);

faqCategoriesRouter.get("/", FaqCategoriesController.fetchFaqCategory);
module.exports = faqCategoriesRouter;
