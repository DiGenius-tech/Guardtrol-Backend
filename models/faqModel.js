const { default: mongoose } = require("mongoose");

const faqSchema = new mongoose.Schema({
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "FaqCategory",
  },
  question: {
    type: String,
  },
  answer: {
    type: String,
  },
});

faqSchema.set("timestamps", true);

const faq = mongoose.model("Faq", faqSchema);
module.exports = faq;
