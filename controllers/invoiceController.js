const Invoice = require("../models/InvoiceModel");
const User = require("../models/user-model");
const mailer = require("../Emails/EmailController");
const { formatNumberWithCommas } = require("../Utils/Functions");
const { subscribe } = require("../routers/subscriptionRoutes");

const createInvoice = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { description, subscription } = req.body;
  try {
    const invoice = new Invoice({
      user: userData.organization,
      description,
      subscription,
    });

    await invoice.save();

    res.status(200).json(invoice);
  } catch (error) {
    console.error("Error creating invoice:", error);
    throw error;
  }
};

const updateInvoice = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { _id: invoiceId, description, subscription } = req.body;
  try {
    await Invoice.findByIdAndUpdate(invoiceId, {
      description,
      subscription,
    });

    const invoice = await Invoice.findById(invoiceId);

    res.status(200).json(invoice);
  } catch (error) {
    console.error("Error creating invoice:", error);
    throw error;
  }
};

const getInvoicesForUser = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, organization } = req.query;

    const organizationData = await User.findById(organization);
    const invoices = await Invoice.find({
      user: organizationData._id,
    })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(+limit)
      .populate("user")
      .populate("subscription");

    const total = await Invoice.countDocuments({
      user: organizationData._id,
    });

    res.status(200).json({
      invoices,
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    throw error;
  }
};

const deleteInvoice = async (req, res, next) => {
  try {
    const { invoiceId } = req.params;
    await Invoice.findByIdAndDelete(invoiceId);
    res.status(200).json({ status: true });
  } catch (error) {
    console.error("Error deleting invoices:", error);
    throw error;
  }
};

module.exports = {
  createInvoice,
  deleteInvoice,
  getInvoicesForUser,
  updateInvoice,
};
