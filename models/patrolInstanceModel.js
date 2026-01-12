const { ObjectId } = require("mongodb");
const { default: mongoose } = require("mongoose");

const patrolInstanceSchema = mongoose.Schema({
  key: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  status: { type: String, required: true, default: "pending" },
  starttime: { type: Date, required: true, default: Date.now() },
  endtime: { type: Date, default: null },
  patrol: { type: ObjectId, ref: "Patrol" },
  beat: { type: ObjectId, ref: "Beat" },
  guard: { type: ObjectId, ref: "Guard", required: true },
  abandonedby: { type: ObjectId, ref: "Guard" },
  interrupted: { type: Boolean, required: false, default: false },
  description: {
    type: [String],
    required: false,
    default: []
  }
});
patrolInstanceSchema.set("timestamps", true);

patrolInstanceSchema.index({ expiresat: 1 });

const PatrolInstance = mongoose.model("PatrolInstance", patrolInstanceSchema);
module.exports = PatrolInstance;
