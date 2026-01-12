const { Timestamp } = require("mongodb");
const { default: mongoose } = require("mongoose");

const invoiceSchema = mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  description: { type: String },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
  title: { type: String },
  maxbeats: { type: String },
  extraguards: { type: String },
  amount: { type: String },
  status: { type: String },
  total: { type: String },
  transactionid: { type: String },
  invoiceNumber: { type: String },
  trxref: { type: String },
  paymentgateway: { type: String },
  paymentLog: { type: Object },
});

invoiceSchema.set("timestamps", true);

invoiceSchema.index({ expiresat: 1 });

const Invoice = mongoose.model("Invoice", invoiceSchema);
module.exports = Invoice;
