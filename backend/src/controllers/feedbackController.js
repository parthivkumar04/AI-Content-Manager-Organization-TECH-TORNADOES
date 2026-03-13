import Feedback from "../models/Feedback.js";

// Submit new feedback
export const submitFeedback = async (req, res) => {
  try {
    const { name, email, rating, category, message } = req.body;

    // Validation
    if (!name || !email || !rating || !category || !message) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (message.length < 10) {
      return res.status(400).json({ message: "Message must be at least 10 characters" });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const feedback = new Feedback({
      name,
      email,
      rating,
      category,
      message
    });

    await feedback.save();

    return res.status(201).json({
      message: "Feedback submitted successfully",
      feedback
    });
  } catch (err) {
    console.error("Error submitting feedback:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Get all feedback with optional filters
export const getAllFeedback = async (req, res) => {
  try {
    const { category, rating, startDate, endDate, search, sortBy = 'createdAt', order = 'desc' } = req.query;

    // Build query
    const query = {};

    if (category) {
      query.category = category;
    }

    if (rating) {
      query.rating = parseInt(rating);
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } }
      ];
    }

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = order === 'asc' ? 1 : -1;

    const feedback = await Feedback.find(query).sort(sortOptions);

    return res.json({
      count: feedback.length,
      feedback
    });
  } catch (err) {
    console.error("Error fetching feedback:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Get feedback statistics
export const getFeedbackStats = async (req, res) => {
  try {
    const totalCount = await Feedback.countDocuments();
    
    // Calculate average rating
    const ratingAgg = await Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" }
        }
      }
    ]);

    const avgRating = ratingAgg.length > 0 ? ratingAgg[0].avgRating : 0;

    // Category breakdown
    const categoryBreakdown = await Feedback.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      }
    ]);

    // Rating distribution
    const ratingDistribution = await Feedback.aggregate([
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    return res.json({
      totalCount,
      avgRating: avgRating.toFixed(2),
      categoryBreakdown,
      ratingDistribution
    });
  } catch (err) {
    console.error("Error fetching stats:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Delete feedback
export const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;

    const feedback = await Feedback.findByIdAndDelete(id);

    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found" });
    }

    return res.json({ message: "Feedback deleted successfully" });
  } catch (err) {
    console.error("Error deleting feedback:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Update feedback status
export const updateFeedbackStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['new', 'reviewed'].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const feedback = await Feedback.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found" });
    }

    return res.json({
      message: "Status updated successfully",
      feedback
    });
  } catch (err) {
    console.error("Error updating status:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
