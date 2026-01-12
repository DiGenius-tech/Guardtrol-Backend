const TicketCategoryModel = require("../models/ticketCategoriesModel");

exports.fetchTicketCategories = async (req, res) => {
  try {
    const faqcategories = await TicketCategoryModel.find();

    return res.json(faqcategories);
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
