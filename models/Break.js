const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const breakSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    minutes: {
      type: Number,
      required: true,
    },
    beat: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: "Beat",
    },
    user: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Break", breakSchema);