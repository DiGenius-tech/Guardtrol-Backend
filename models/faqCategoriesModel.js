const { default: mongoose } = require("mongoose");

const faqCategorySchema = new mongoose.Schema({
  title: {
    type: String,
  },
});

faqCategorySchema.set("timestamps", true);

const faqCategory = mongoose.model("FaqCategory", faqCategorySchema);
module.exports = faqCategory;
