const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const BreakLogSchema = new Schema({
  guard: { type: Schema.Types.ObjectId, ref: "Guard", required: true },
  beat: { type: Schema.Types.ObjectId, ref: "Beat", required: true },
  type: { type: String, enum: ["on break", "off break"], required: true },
  break: { type: Schema.Types.ObjectId, ref: "Break", required: false },
  happendAt: { type: Date, default: Date.now() },
  message: { type: String },
  duration: { type: String },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

BreakLogSchema.set("timestamps", true);
module.exports = mongoose.model("BreakLog", BreakLogSchema);
