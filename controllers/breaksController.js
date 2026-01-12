// This file would be placed in your backend API controllers folder

const Break = require('../models/Break');
const mongoose = require('mongoose');

/**
 * Get all breaks for a specific beat
 */
exports.getBreaks = async (req, res) => {
  try {
    const { beatId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    
    // Validate beat ID
    if (!mongoose.Types.ObjectId.isValid(beatId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid beat ID format'
      });
    }
    
    // Count total documents for pagination
    const totalBreaks = await Break.countDocuments({ beat: beatId });
    const totalPages = Math.ceil(totalBreaks / limit);
    
    // Fetch breaks with pagination
    const breaks = await Break.find({ beat: beatId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'name email')
      .exec();

    res.json({
      success: true,
      breaks,
      totalPages,
      currentPage: parseInt(page)
    });
  } catch (error) {
    console.error('Error fetching breaks:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error while fetching breaks' 
    });
  }
};

/**
 * Create a new break
 */
exports.createBreak = async (req, res) => {
  try {
    const { name, minutes, beat } = req.body;
    
    // Basic validation
    if (!name || !minutes || !beat) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, minutes, and beat ID'
      });
    }
    
    // Create new break
    const newBreak = new Break({
      name,
      minutes,
      beat,
      user: req.user.id // Assuming user ID is in the request from auth middleware
    });
    
    await newBreak.save();
    
    res.status(201).json({
      success: true,
      break: newBreak
    });
  } catch (error) {
    console.error('Error creating break:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error while creating break' 
    });
  }
};

/**
 * Delete a break
 */
exports.deleteBreak = async (req, res) => {
  try {
    const { breakId } = req.params;
    
    // Validate break ID
    if (!mongoose.Types.ObjectId.isValid(breakId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid break ID format'
      });
    }
    
    // Find and delete the break
    const breakToDelete = await Break.findById(breakId);
    
    if (!breakToDelete) {
      return res.status(404).json({
        success: false,
        message: 'Break not found'
      });
    }
    
    // Check if the user is authorized to delete this break
    // This depends on your authorization rules - modify as needed
    
    await Break.findByIdAndDelete(breakId);
    
    res.json({
      success: true,
      _id: breakId,
      message: 'Break deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting break:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error while deleting break' 
    });
  }
};