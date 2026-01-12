const { default: mongoose } = require("mongoose");

const pointSchema = mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  name: { type: String, required: true, default: "" },
  beat: { type: mongoose.Schema.Types.ObjectId, ref: "Beat" },
  image: { type: String, default: "" },
  description: { type: String, required: true, default: "" },
  coordinates: { type: Object, required: true },
  accuracy: { type: String, required: true },
  enclosed: { type: String, required: true },
});
pointSchema.set("timestamps", true);

pointSchema.index({ expiresat: 1 });

const Point = mongoose.model("Point", pointSchema);
module.exports = Point;
