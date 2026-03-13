import { useState, useEffect } from 'react';
import '../styles/QuickStats.css';

/**
 * QuickStats Component
 * Displays quick statistics about the system
 */
const QuickStats = () => {
    const [stats, setStats] = useState({
        totalEvents: 0,
        uniqueUsers: 0,
        activeConnections: 0,
        systemUptime: '0h'
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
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

            const response = await fetch(`${API_URL}/admin/stats`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch stats');
            }

            const result = await response.json();

            if (result.success && result.data) {
                setStats({
                    totalEvents: result.data.totalEvents || 0,
                    uniqueUsers: result.data.uniqueUsers || 0,
                    activeUsers: result.data.activeUsers || 0,
                    systemUptime: result.data.systemUptime || 'N/A'
                });
            }

            setLoading(false);
        } catch (error) {
            console.error('[Quick Stats] Error fetching stats:', error);
            setLoading(false);

            // Fall back to zeros on error
            setStats({
                totalEvents: 0,
                uniqueUsers: 0,
                activeUsers: 0,
                systemUptime: 'N/A'
            });
        }
    };

    if (loading) {
        return (
            <div className="quick-stats">
                <h2>Quick Stats</h2>
                <div className="stats-loading">Loading stats...</div>
            </div>
        );
    }

    return (
        <div className="quick-stats">
            <h2>Quick Stats</h2>
            <div className="stats-list">
                <div className="stat-item">
                    <div className="stat-label">Total events:</div>
                    <div className="stat-value">{stats.totalEvents}</div>
                </div>
                <div className="stat-item">
                    <div className="stat-label">Unique users:</div>
                    <div className="stat-value">{stats.uniqueUsers}</div>
                </div>
                {stats.activeConnections !== undefined && (
                    <div className="stat-item">
                        <div className="stat-label">Active connections:</div>
                        <div className="stat-value">{stats.activeConnections}</div>
                    </div>
                )}
                {stats.systemUptime && (
                    <div className="stat-item">
                        <div className="stat-label">System uptime:</div>
                        <div className="stat-value">{stats.systemUptime}</div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default QuickStats;
