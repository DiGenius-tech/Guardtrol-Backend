const { default: mongoose } = require("mongoose");
const mongooseUniqueValidator = require("mongoose-unique-validator");

const BeatSchema = mongoose.Schema({
  name: { required: true, type: String },
  address: { type: String, default: "" },
  description: { required: true, type: String },
  lastseen: { required: false, type: Date },
  isactive: { type: Boolean, enum: [true, false], default: false },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  guards: [{ type: mongoose.Schema.Types.ObjectId, ref: "Guard" }],
  beat: { type: mongoose.Schema.Types.ObjectId, ref: "Beat" },
  hasupdate: { type: Boolean, required: true, default: false },
  bypassRequest: { type: Boolean, required: true, default: false },
  beatTrigger: { type: Boolean, required: true, default: false },
});

BeatSchema.plugin(mongooseUniqueValidator);
module.exports = mongoose.model("Beat", BeatSchema);
