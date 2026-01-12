const { v4: uuidv4 } = require("uuid");
const { default: mongoose, model } = require("mongoose");
const mongooseUniqueValidator = require("mongoose-unique-validator");

const generate6DigitCode = () => {
  return Math.floor(Math.random() * 900000) + 100000;
};

const userSchema = mongoose.Schema({
  name: { required: true, type: String },
  password: { type: String },
  roles: [{ type: mongoose.Schema.Types.ObjectId, ref: "Role" }],
  isOwner: { required: true, type: Boolean, default: false },
  email: { unique: true, required: true, type: String },
  address: { type: String },
  status: {
    type: String,
    required: true,
    default: "enabled",
    enum: ["enabled", "disabled"],
  },
  subAccount: { type: Boolean, default: false },
  emailverified: {
    type: Boolean,
    required: true,
    default: false,
    enum: [true, false],
  },
  privacyPolicyAccepted: { type: Boolean, default: false },
  termsOfUseAccepted: { type: Boolean, default: false },
  dataPrivacyAccepted: { type: Boolean, default: false },
  temporarycode: { type: Number, default: null }, // 6 digit number between 100000 and 999999
  role: { type: String },
  phone: { type: String, required: false },
  whatsappNumber: { type: String, required: false },
  notificationFrequency: { type: String, default: "weekly" },
  image: { type: String, required: false, default: "uploads/images/user.svg" },
  resetToken: { type: String, default: null }, // Reset token for password reset
  resetTokenExpiration: { type: Date, default: null },
  clientid: { type: String, required: true, default: uuidv4() },
  onboardingcomplete: { type: Boolean, enum: [true, false], default: false },
  currency: { type: String, default: 'NGN' },
  countryCode: { type: String, default: '+234' },
  subscriptions: [
    { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
  ],
  beats: [{ type: mongoose.Schema.Types.ObjectId, ref: "Beat" }],
  assignedBeats: [{ type: mongoose.Schema.Types.ObjectId, ref: "Beat" }],
  users: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  guards: [{ type: mongoose.Schema.Types.ObjectId, ref: "Guard" }],
  organization: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // Array of organizations
});

userSchema.set("timestamps", true);

const User = mongoose.model("User", userSchema);
module.exports = User;
