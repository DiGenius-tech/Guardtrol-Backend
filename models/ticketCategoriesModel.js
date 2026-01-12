const { default: mongoose } = require("mongoose");

const ticketCategoriesSchema = new mongoose.Schema({
  title: {
    type: String,
  },
});
ticketCategoriesSchema.set("timestamps", true);

const ticketCategories = mongoose.model(
  "TicketCategories",
  ticketCategoriesSchema
);
module.exports = ticketCategories;
