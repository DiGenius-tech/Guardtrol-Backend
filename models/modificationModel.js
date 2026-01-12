const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const modificationSchema = new Schema(
  {
    type: { type: String, required: true },
    guard: { type: Schema.Types.ObjectId, ref: "Guard" },
    beat: { type: Schema.Types.ObjectId, ref: "Guard" },
    previousState: { type: Object, required: true },
    reminder: { type: String, default: "not-sent" },
    newState: { type: Object, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "reverted", "no-response"],
      default: "pending",
    },
    expiresAt: { type: Date, default: Date.now() },
    organization: { type: Schema.Types.ObjectId, ref: "User", required: true },
    beat: { type: Schema.Types.ObjectId, ref: "Beat", required: true },
    performer: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Modification", modificationSchema);
