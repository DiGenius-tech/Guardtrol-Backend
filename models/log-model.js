const { default: mongoose } = require("mongoose");

const logSchema = mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  message: { type: String, default: "Action Logged" },
  beat: { type: mongoose.Schema.Types.ObjectId, ref: "Beat" },
  guard: { type: mongoose.Schema.Types.ObjectId, ref: "Guard" },
  clockInstance: { type: mongoose.Schema.Types.ObjectId, ref: "ClockLog" },
  type: { type: String },
  happendAt: { type: Date, default: Date.now() },
});

logSchema.set("timestamps", true);

const Log = mongoose.model("log", logSchema);

module.exports = Log;
