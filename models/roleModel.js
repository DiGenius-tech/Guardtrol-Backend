const { default: mongoose } = require("mongoose");

const roleSchema = mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  assignedBeats: [{ type: mongoose.Schema.Types.ObjectId, ref: "Beat" }],
  name: { type: String, required: true },
});

roleSchema.set("timestamps", true);
roleSchema.index({ expiresat: 1 });

const Role = mongoose.model("Role", roleSchema);
module.exports = Role;
