// shiftService.js

const { ObjectId } = require("mongodb");
const Shift = require("../models/ShiftModel");
const Log = require("../models/log-model");
const User = require("../models/user-model");
// Import necessary dependencies

// Function to create a new shift
const createShift = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { name, start, end } = req.body;
  try {
    const shift = new Shift({
      user: userData.organization,
      name,
      start,
      end,
    });

    await Log.create({
      user: userData.organization,
      message: `New shift: ${shift.name} was created`,
      type: "Shift Action",
    });

    await shift.save();
    res.status(200).json(shift);
  } catch (error) {
    console.error("Error creating shift:", error);
    throw error;
  }
};

const getShiftsForUser = async (req, res, next) => {
  // Function to retrieve shifts for a user

  try {
    const userid = req?.userData?.userId;
    const userData = await User.findById(userid);
    const shifts = await Shift.find({ user: userData.organization });
    res.status(200).json(shifts);
  } catch (error) {
    console.error("Error fetching shifts:", error);
    throw error;
  }
};

const DeleteShift = async (req, res, next) => {
  const { shiftId } = req.params;
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  try {
    const shift = await Shift.findByIdAndDelete(shiftId);

    await Log.create({
      user: userData.organization,
      message: `Shift: ${shift.name} was deleted`,
      type: "Shift Action",
    });

    res
      .status(201)
      .json({ mesage: "Shift Deleted Successfully", status: true });
  } catch (err) {
    console.log(err);
    const error = new HttpError("Error Deleting Shift " + err, 401);
    return next(error);
  }
};

const UpdateShift = async (req, res, next) => {
  const { shiftId } = req.params;
  const { name, start, end } = req.body;
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  try {
    await Shift.findByIdAndUpdate(shiftId, { name, start, end });

    await Log.create({
      user: userData.organization,
      message: `Shift: ${name} was updated`,
      type: "Shift Action",
    });
    res
      .status(201)
      .json({ mesage: "Shift Updated Successfully", status: true });
  } catch (err) {
    console.log(err);
    const error = new HttpError("Error Deleting Shift " + err, 401);
    return next(error);
  }
};

module.exports = {
  getShiftsForUser,
  createShift,
  DeleteShift,
  UpdateShift,
};
