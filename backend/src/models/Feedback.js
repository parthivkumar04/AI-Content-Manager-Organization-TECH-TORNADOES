import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true 
  },
  email: { 
    type: String, 
    required: true, 
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
  },
  rating: { 
    type: Number, 
    required: true,
    min: 1,
    max: 5
  },
  category: { 
    type: String, 
    required: true,
    enum: ['Bug Report', 'Feature Request', 'General Feedback', 'Complaint', 'Praise']
  },
  message: { 
    type: String, 
    required: true,
    minlength: 10
  },
  status: {
    type: String,
    enum: ['new', 'reviewed'],
    default: 'new'
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

export default mongoose.model("Feedback", feedbackSchema);
