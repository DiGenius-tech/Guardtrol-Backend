const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ClockLogSchema = new Schema({
  guard: { type: Schema.Types.ObjectId, ref: "Guard", required: true },
  beat: { type: Schema.Types.ObjectId, ref: "Beat", required: true },
  type: { type: String, enum: ["clock in", "clock out"], required: true },
  bypass: { type: Boolean, default: false },
  message: { type: String },
  clockoutreason: { type: String },
  audio: { type: String },
  happendAt: { type: Date, default: Date.now() },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

ClockLogSchema.set("timestamps", true);
module.exports = mongoose.model("ClockLog", ClockLogSchema);
