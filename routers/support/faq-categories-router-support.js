const express = require("express");

const FaqCategoriesController_Support = require("../../controllers/support/Faq-categories-controller-support");
const SupportAuth = require("../../middleware/support/support-auth");

const faqCategoriesRouter_Support = express.Router();

faqCategoriesRouter_Support.use(SupportAuth);

faqCategoriesRouter_Support.post(
  "/",
  FaqCategoriesController_Support.createFaqCategory
);
faqCategoriesRouter_Support.delete(
  "/:faqCategoryId",
  FaqCategoriesController_Support.deleteFaqCategory
);
faqCategoriesRouter_Support.put(
  "/:faqCategoryId",
  FaqCategoriesController_Support.updateFaqCategory
);

faqCategoriesRouter_Support.get(
  "/",
  FaqCategoriesController_Support.fetchFaqCategory
);
module.exports = faqCategoriesRouter_Support;
