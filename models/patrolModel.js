const { ObjectId } = require("mongodb");
const { default: mongoose } = require("mongoose");

const patrolSchema = mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  name: { type: String, required: true, default: "" },
  time: { type: String, required: true, default: "" },
  description: { type: String, required: true, default: "" },
  frequency: { type: String, required: true, default: "30" },
  points: [{ type: ObjectId, ref: "Point" }],
  beat: { type: ObjectId, ref: "Beat" },
  guards: [{ type: ObjectId, ref: "Guard" }],
  timetocompletepatrol: { type: String, required: true, default: "30" }
});
patrolSchema.set("timestamps", true);

patrolSchema.index({ expiresat: 1 });

const Patrol = mongoose.model("Patrol", patrolSchema);
module.exports = Patrol;
