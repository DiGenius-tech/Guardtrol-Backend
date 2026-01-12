const { default: mongoose } = require("mongoose");

const chargeAuthorizationSchema = mongoose.Schema({
  type: {
    type: String,
    enum: ["flutterwave", "paystack"],
  },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  authorization: { type: Object },
});

chargeAuthorizationSchema.set("timestamps", true);

chargeAuthorizationSchema.index({ expiresat: 1 });

const ChargeAuthorization = mongoose.model(
  "ChargeAuthorization",
  chargeAuthorizationSchema
);
module.exports = ChargeAuthorization;
