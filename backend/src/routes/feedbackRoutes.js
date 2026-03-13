import express from "express";
import {
  submitFeedback,
  getAllFeedback,
  getFeedbackStats,
  deleteFeedback,
  updateFeedbackStatus
} from "../controllers/feedbackController.js";
import { authenticate } from "../middleware/auth.js";
import { permit } from "../middleware/roles.js";

const router = express.Router();

// Public route - submit feedback
router.post("/", submitFeedback);

// Protected routes - admin only
router.get("/", authenticate, permit("admin"), getAllFeedback);
router.get("/stats", authenticate, permit("admin"), getFeedbackStats);
router.delete("/:id", authenticate, permit("admin"), deleteFeedback);
router.patch("/:id/status", authenticate, permit("admin"), updateFeedbackStatus);

export default router;
