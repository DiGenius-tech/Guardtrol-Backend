const { v4: uuidv4 } = require("uuid");
const { default: mongoose, model } = require("mongoose");
const mongooseUniqueValidator = require("mongoose-unique-validator");

const generate6DigitCode = () => {
  return Math.floor(Math.random() * 900000) + 100000;
};

const supportSchema = mongoose.Schema({
  name: { required: true, type: String },
  password: { type: String },
  email: { unique: true, required: true, type: String },
  address: { type: String },
  emailverified: {
    type: Boolean,
    required: true,
    default: false,
    enum: [true, false],
  },
  temporarycode: { type: Number, default: null },
  role: { type: String },
  phone: { type: String, required: false },
  whatsappNumber: { type: String, required: false },
  image: { type: String, required: false, default: "uploads/images/user.svg" },
  resetToken: { type: String, default: null }, // Reset token for password reset
  resetTokenExpiration: { type: Date, default: null },
});

supportSchema.set("timestamps", true);

const Support = mongoose.model("Support", supportSchema);
module.exports = Support;
