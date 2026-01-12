const TicketCategoryModel = require("../../models/ticketCategoriesModel");

exports.createTickets = async (req, res) => {
  try {
    const { title } = req.body;
    const ticketCategories = await TicketCategoryModel.create({
      title: title,
    });

    return res.json({ status: "success", data: ticketCategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.updateTicket = async (req, res) => {
  try {
    const { ticketCategoryId } = req.params;
    const { title } = req.body;

    await TicketCategoryModel.findByIdAndUpdate(ticketCategoryId, {
      title: title,
    });
    const faqcategories = await TicketCategoryModel.find();

    return res.json({ status: "success", data: faqcategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchTicketCategories = async (req, res) => {
  try {
    const faqcategories = await TicketCategoryModel.find();

    return res.json({ status: "success", data: faqcategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.deleteTicketCategory = async (req, res) => {
  try {
    const { faqCategoryId } = req.params;
    await TicketCategories.findByIdAndDelete(faqCategoryId);
    const faqCategories = await TicketCategoryModel.find();

    return res.json({ status: "success", data: faqCategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
