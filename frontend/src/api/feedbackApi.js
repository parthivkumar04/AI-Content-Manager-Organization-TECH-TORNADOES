import api from "./apiClient.jsx";

// Submit feedback (public)
export const submitFeedback = async (feedbackData) => {
  const response = await api.post("/api/feedback", feedbackData);
  return response.data;
};

// Get all feedback (admin only)
export const getAllFeedback = async (filters = {}) => {
  const params = new URLSearchParams();
  
  if (filters.category) {params.append('category', filters.category);}
  if (filters.rating) {params.append('rating', filters.rating);}
  if (filters.startDate) {params.append('startDate', filters.startDate);}
  if (filters.endDate) {params.append('endDate', filters.endDate);}
  if (filters.search) {params.append('search', filters.search);}
  if (filters.sortBy) {params.append('sortBy', filters.sortBy);}
  if (filters.order) {params.append('order', filters.order);}

  const response = await api.get(`/api/feedback?${params.toString()}`);
  return response.data;
};

// Get feedback statistics (admin only)
export const getFeedbackStats = async () => {
  const response = await api.get("/api/feedback/stats");
  return response.data;
};

// Delete feedback (admin only)
export const deleteFeedback = async (id) => {
  const response = await api.delete(`/api/feedback/${id}`);
  return response.data;
};

// Update feedback status (admin only)
export const updateFeedbackStatus = async (id, status) => {
  const response = await api.patch(`/api/feedback/${id}/status`, { status });
  return response.data;
};
