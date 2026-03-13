import React, { useState, useEffect } from "react";
import { getAllFeedback, getFeedbackStats, deleteFeedback, updateFeedbackStatus } from "../api/feedbackApi";
import "../styles/FeedbackDashboard.css";

export default function FeedbackDashboard() {
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: "",
    rating: "",
    search: "",
    sortBy: "createdAt",
    order: "desc"
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [feedbackData, statsData] = await Promise.all([
        getAllFeedback(filters),
        getFeedbackStats()
      ]);
      setFeedback(feedbackData.feedback);
      setStats(statsData);
    } catch (error) {
      console.error("Error loading feedback:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this feedback?")) {
      return;
    }

    try {
      await deleteFeedback(id);
      loadData();
    } catch (error) {
      alert("Failed to delete feedback");
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateFeedbackStatus(id, status);
      loadData();
    } catch (error) {
      alert("Failed to update status");
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="stars-display">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={star <= rating ? "star-filled" : "star-empty"}>
            ★
          </span>
        ))}
      </div>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="feedback-dashboard">
      <h1>📊 Feedback Dashboard</h1>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Feedback</h3>
            <p className="stat-value">{stats.totalCount}</p>
          </div>
          <div className="stat-card">
            <h3>Average Rating</h3>
            <p className="stat-value">{stats.avgRating} ⭐</p>
          </div>
          <div className="stat-card">
            <h3>Categories</h3>
            <div className="category-breakdown">
              {stats.categoryBreakdown.map((cat) => (
                <div key={cat._id} className="category-item">
                  <span>{cat._id}</span>
                  <span className="badge">{cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="filters-section">
        <input
          type="text"
          placeholder="🔍 Search by name, email, or message..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          className="search-input"
        />

        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="filter-select"
        >
          <option value="">All Categories</option>
          <option value="Bug Report">Bug Report</option>
          <option value="Feature Request">Feature Request</option>
          <option value="General Feedback">General Feedback</option>
          <option value="Complaint">Complaint</option>
          <option value="Praise">Praise</option>
        </select>

        <select
          value={filters.rating}
          onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
          className="filter-select"
        >
          <option value="">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>

        <select
          value={filters.sortBy}
          onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
          className="filter-select"
        >
          <option value="createdAt">Sort by Date</option>
          <option value="rating">Sort by Rating</option>
          <option value="name">Sort by Name</option>
        </select>

        <select
          value={filters.order}
          onChange={(e) => setFilters({ ...filters, order: e.target.value })}
          className="filter-select"
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Loading feedback...</div>
      ) : feedback.length === 0 ? (
        <div className="no-feedback">No feedback found</div>
      ) : (
        <div className="feedback-grid">
          {feedback.map((item) => (
            <div key={item._id} className={`feedback-card ${item.status}`}>
              <div className="feedback-header">
                <div>
                  <h3>{item.name}</h3>
                  <p className="email">{item.email}</p>
                </div>
                <span className={`category-badge ${item.category.replace(/\s+/g, '-').toLowerCase()}`}>
                  {item.category}
                </span>
              </div>

              <div className="feedback-rating">
                {renderStars(item.rating)}
                <span className="rating-number">({item.rating}/5)</span>
              </div>

              <p className="feedback-message">{item.message}</p>

              <div className="feedback-footer">
                <span className="date">{formatDate(item.createdAt)}</span>
                <div className="actions">
                  <select
                    value={item.status}
                    onChange={(e) => handleStatusChange(item._id, e.target.value)}
                    className="status-select"
                  >
                    <option value="new">New</option>
                    <option value="reviewed">Reviewed</option>
                  </select>
                  <button
                    onClick={() => handleDelete(item._id)}
                    className="delete-btn"
                    title="Delete feedback"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
