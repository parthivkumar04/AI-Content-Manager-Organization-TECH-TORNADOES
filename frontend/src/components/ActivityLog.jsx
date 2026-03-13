import { useState, useEffect } from 'react';
import '../styles/ActivityLog.css';

/**
 * ActivityLog Component
 * Displays recent system activities and user actions
 */
const ActivityLog = () => {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Fetch activities from API or use mock data
        fetchActivities();
    }, []);

    const fetchActivities = async () => {
        try {
            const token = localStorage.getItem('authToken');

            // Get API URL with environment compatibility
            const getViteEnv = () => {
                try {
                    // eslint-disable-next-line no-eval
                    return eval('import.meta.env');
                } catch {
                    return null;
                }
            };

            const API_URL =
                (typeof globalThis !== "undefined" && globalThis.__TEST_API_URL__) ||
                (getViteEnv()?.VITE_API_URL) ||
                (typeof process !== "undefined" && process.env?.VITE_API_URL) ||
                "http://localhost:5050/api";

            const response = await fetch(`${API_URL}/admin/activities?limit=20`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch activities');
            }

            const result = await response.json();

            if (result.success && result.data) {
                // Transform the data to match our component's format
                const transformedActivities = result.data.map(activity => ({
                    id: activity._id,
                    type: activity.type,
                    message: activity.message,
                    timestamp: new Date(activity.timestamp),
                    user: activity.user
                }));

                setActivities(transformedActivities);
            }

            setLoading(false);
        } catch (error) {
            console.error('[Activity Log] Error fetching activities:', error);
            setLoading(false);

            // Fall back to empty array on error
            setActivities([]);
        }
    };

    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');

        return `${day}/${month}/${year}, ${hours}:${minutes}:${seconds} am`;
    };

    const getActivityIcon = (type) => {
        switch (type) {
            case 'source_added':
                return '📁';
            case 'source_deleted':
                return '🗑️';
            case 'user_login':
                return '🔓';
            case 'user_logout':
                return '🔒';
            case 'file_uploaded':
                return '📤';
            case 'file_deleted':
                return '🗑️';
            case 'settings_changed':
                return '⚙️';
            default:
                return '📝';
        }
    };

    if (loading) {
        return (
            <div className="activity-log">
                <h2>Activity</h2>
                <div className="activity-loading">Loading activities...</div>
            </div>
        );
    }

    return (
        <div className="activity-log">
            <h2>Activity</h2>
            <div className="activity-list">
                {activities.length === 0 ? (
                    <div className="activity-empty">No recent activities</div>
                ) : (
                    activities.map((activity) => (
                        <div key={activity.id} className="activity-item">
                            <div className="activity-icon">{getActivityIcon(activity.type)}</div>
                            <div className="activity-content">
                                <div className="activity-message">{activity.message}</div>
                                <div className="activity-meta">
                                    {formatTimestamp(activity.timestamp)} — by {activity.user}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ActivityLog;
