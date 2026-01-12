const express = require("express");

const FaqController_Support = require("../../controllers/support/Faq-controller-support");

const SupportAuth = require("../../middleware/support/support-auth");

const faqRouter_Support = express.Router();
faqRouter_Support.use(SupportAuth);

faqRouter_Support.post("/", FaqController_Support.createFaq);
faqRouter_Support.delete("/:faqId", FaqController_Support.deleteFaqs);
faqRouter_Support.put("/:faqId", FaqController_Support.updateFaq);

faqRouter_Support.get("/", FaqController_Support.fetchFaqs);

module.exports = faqRouter_Support;
