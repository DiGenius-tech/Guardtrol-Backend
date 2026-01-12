const FaqModel = require("../../models/faqModel");

exports.createFaq = async (req, res) => {
  try {
    const { category, question, answer } = req.body;
    const faq = await FaqModel.create({
      category,
      answer,
      question,
    });

    return res.json({ status: "success", data: faq });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
exports.updateFaq = async (req, res) => {
  try {
    const { faqId } = req.params;
    const { category, question, answer } = req.body;

    const faq = await FaqModel.findByIdAndUpdate(faqId, {
      category,
      answer,
      question,
    });
    const faqs = await FaqModel.find();
    return res.json({ status: "success", data: faqs });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

// exports.fetchFaqs = async (req, res) => {
//   try {
//     const { organization, page = 1, limit = 10 } = req.query;
//     const matchConditions = {};

//     if (organization) {
//       matchConditions.user = organization;
//     }
//     let faqs;
//     faqs = await FaqModel.find()
//       .sort({ createdAt: -1 })
//       .skip((page - 1) * limit)
//       .limit(Number(limit));

//     const totalFaqs = await FaqModel.countDocuments(matchConditions);

//     return res.json({
//       data: faqs,
//       total: totalFaqs,
//       page: Number(page),
//       limit: Number(limit),
//     });
//   } catch (error) {
//     res.status(500).json({ status: "error", error: error.message });
//   }
// };

exports.fetchFaqs = async (req, res) => {
  try {
    const { organization, page = 1, limit = 10 } = req.query;
    const matchConditions = {};

    if (organization) {
      matchConditions.user = organization;
    }

    const faqs = await FaqModel.find(matchConditions)
      .populate("category", "title")
      .sort({ createdAt: -1 });

    const totalFaqs = await FaqModel.countDocuments(matchConditions);

    let all = [];
    const groupedFaqs = faqs.reduce((acc, faq) => {
      const category = faq.category.title;
      if (!acc[category]) {
        acc[category] = { category: faq.category, faqs: [] };
      }
      acc[category].faqs.push({
        _id: faq._id,
        question: faq.question,
        category: faq.category._id,
        answer: faq.answer,
      });
      return acc;
    }, {});

    Object.values(groupedFaqs).forEach((v) => all.push(v));

    return res.json({
      data: all,
      total: totalFaqs,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.deleteFaqs = async (req, res) => {
  try {
    const { faqId } = req.params;
    await FaqModel.findByIdAndDelete(faqId);
    const faqs = await FaqModel.find();

    return res.json({ status: "success", data: faqs });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
