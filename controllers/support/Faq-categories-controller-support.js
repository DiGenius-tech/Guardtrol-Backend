const FaqCategoriesModel = require("../../models/faqCategoriesModel");

exports.createFaqCategory = async (req, res) => {
  try {
    const { title } = req.body;
    const faqcategories = await FaqCategoriesModel.create({
      title: title,
    });

    return res.json({ status: "success", data: faqcategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
exports.updateFaqCategory = async (req, res) => {
  try {
    const { faqCategoryId } = req.params;
    const { title } = req.body;

    await FaqCategoriesModel.findByIdAndUpdate(faqCategoryId, {
      title: title,
    });
    const faqcategories = await FaqCategoriesModel.find();

    return res.json({ status: "success", data: faqcategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchFaqCategory = async (req, res) => {
  try {
    const faqcategories = await FaqCategoriesModel.find();

    return res.json({ status: "success", data: faqcategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.deleteFaqCategory = async (req, res) => {
  try {
    const { faqCategoryId } = req.params;
    await FaqCategoriesModel.findByIdAndDelete(faqCategoryId);
    const faqCategories = await FaqCategoriesModel.find();

    return res.json({ status: "success", data: faqCategories });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
