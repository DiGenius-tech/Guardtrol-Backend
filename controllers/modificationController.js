const Modification = require("../models/modificationModel");
const Guard = require("../models/GuardModel");
const Beat = require("../models/BeatModel");
const HttpError = require("../models/error-model");
const User = require("../models/user-model");
const { setBeatHasUpdate } = require("./mobileController");

const getPendingModifications = async (req, res, next) => {
  let modifications;
  const userid = req?.userData?.userId;
  const organizationId = req?.params?.organizationId;
  const userData = await User.findById(userid);
  try {
    modifications = await Modification.find({
      status: "pending",
      organization: organizationId,
    })
      .populate("guard")
      .populate("organization")
      .populate("performer");
  } catch (error) {
    return next(
      new HttpError(
        "Fetching pending modifications failed, please try again later.",
        500
      )
    );
  }

  res.status(200).json(modifications);
};

const getAllPendingModifications = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const organizationId = req?.params?.organizationId;
  let modifications;
  try {
    modifications = await Modification.find({
      status: "pending",
      organization: organizationId,
    })
      .populate("guard")
      .populate("organization")
      .populate("performer");
  } catch (error) {
    return next(
      new HttpError(
        "Fetching pending modifications failed, please try again later.",
        500
      )
    );
  }

  res.status(200).json(modifications);
};

const getAllModifications = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const organizationId = req?.params?.organizationId;
  const { type } = req.query;

  const matchConditions = {
    organization: organizationId,
  };

  if (type) {
    if (type === "beat") {
      matchConditions.beat = { $ne: null };
    } else if (type === "guard") {
      matchConditions.guard = { $ne: null };
    }
  }

  let modifications;
  try {
    modifications = await Modification.find(matchConditions)
      .sort({ createdAt: -1 })
      .populate("guard")
      .populate("organization")
      .populate("performer")
      .populate("beat");
  } catch (error) {
    return next(
      new HttpError(
        "Fetching pending modifications failed, please try again later.",
        500
      )
    );
  }

  res.status(200).json(modifications);
};

const approveModification = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const modificationId = req.params.id;

  let modification;
  try {
    modification = await Modification.findById(modificationId)
      .populate("guard")
      .populate("beat");
  } catch (error) {
    return next(new HttpError("Could not find the modification.", 500));
  }

  if (!modification) {
    return next(new HttpError("Modification not found.", 404));
  }

  modification.status = "approved";

  try {
    await modification.save();
  } catch (error) {
    return next(
      new HttpError("Could not approve modification, please try again.", 500)
    );
  }

  res.status(200).json({ message: "Modification approved.", modification });
};

const revertModification = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const modificationId = req.params.id;

  let modification;
  try {
    modification = await Modification.findById(modificationId)
      .populate("guard")
      .populate("beat");
  } catch (error) {
    return next(new HttpError("Could not find the modification.", 500));
  }

  if (!modification) {
    return next(new HttpError("Modification not found.", 404));
  }

  modification.status = "reverted";

  try {
    if (modification.type.includes("Beat")) {
      const beat = await Beat.findById(modification.beat._id);

      for (const key in modification.newState) {
        if (
          modification.previousState[key] !== undefined &&
          modification.previousState[key] !== null
        ) {
          beat[key] = modification.previousState[key];
          await setBeatHasUpdate(beat._id, true);
        } else {
          await Beat.updateOne({ _id: beat._id }, { $unset: { [key]: 1 } });
        }
      }

      await beat.save();
      await modification.save();
    }
    if (modification.type.includes("Guard")) {
      const guard = await Guard.findById(modification.guard._id);

      await Beat.updateMany({ guards: guard._id }, { hasupdate: true });

      for (const key in modification.newState) {
        if (
          modification.previousState[key] !== undefined &&
          modification.previousState[key] !== null
        ) {
          guard[key] = modification.previousState[key];
        } else {
          await Guard.updateOne({ _id: guard._id }, { $unset: { [key]: 1 } });
        }
      }

      await guard.save();
      await modification.save();
    }
  } catch (error) {
    console.log(error);
    return next(
      new HttpError("Could not revert modification, please try again.", 500)
    );
  }

  res.status(200).json({ message: "Modification reverted.", modification });
};

module.exports = {
  getPendingModifications,
  approveModification,
  revertModification,
  getAllPendingModifications,
  getAllModifications,
};
