import { useState, useEffect, useRef } from 'react';
import '../styles/LogViewer.css';

/**
 * LogViewer Component
 * Displays console logs on the page for debugging
 */
const LogViewer = () => {
    const [logs, setLogs] = useState([]);
    const [isVisible, setIsVisible] = useState(true);
    const [filter, setFilter] = useState('all');
    const [autoScroll, setAutoScroll] = useState(true);
    const logContainerRef = useRef(null);

    useEffect(() => {
        // Intercept console methods
        const originalLog = console.log;
        const originalError = console.error;
        const originalWarn = console.warn;

        const addLog = (type, args) => {
            const timestamp = new Date().toLocaleTimeString();
            const message = args.map(arg => {
                if (typeof arg === 'object') {
                    try {
                        return JSON.stringify(arg, null, 2);
                    } catch (e) {
                        return String(arg);
                    }
                }
                return String(arg);
            }).join(' ');

            setLogs(prevLogs => [...prevLogs.slice(-99), { type, message, timestamp }]);
        };

        console.log = (...args) => {
            originalLog.apply(console, args);
            // Only capture Admin-related logs
            if (args.some(arg => String(arg).includes('[Admin'))) {
                addLog('log', args);
            }
        };

        console.error = (...args) => {
            originalError.apply(console, args);
            if (args.some(arg => String(arg).includes('[Admin'))) {
                addLog('error', args);
            }
        };

        console.warn = (...args) => {
            originalWarn.apply(console, args);
            if (args.some(arg => String(arg).includes('[Admin'))) {
                addLog('warn', args);
            }
        };

        // Cleanup
        return () => {
            console.log = originalLog;
            console.error = originalError;
            console.warn = originalWarn;
        };
    }, []);

    useEffect(() => {
        if (autoScroll && logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [logs, autoScroll]);

    const clearLogs = () => {
        setLogs([]);
    };

    const filteredLogs = logs.filter(log => {
        if (filter === 'all') {return true;}
        return log.type === filter;
    });

    const getLogIcon = (type) => {
        switch (type) {
            case 'error': return '❌';
            case 'warn': return '⚠️';
            default: return '📝';
        }
    };

    if (!isVisible) {
        return (
            <button
                className="log-viewer-toggle collapsed"
                onClick={() => setIsVisible(true)}
                title="Show Logs"
            >
                📋 Show Logs ({logs.length})
            </button>
        );
    }

    return (
        <div className="log-viewer">
            <div className="log-viewer-header">
                <h3>📋 Console Logs</h3>
                <div className="log-viewer-controls">
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="log-filter"
                    >
                        <option value="all">All ({logs.length})</option>
                        <option value="log">Info ({logs.filter(l => l.type === 'log').length})</option>
                        <option value="warn">Warnings ({logs.filter(l => l.type === 'warn').length})</option>
                        <option value="error">Errors ({logs.filter(l => l.type === 'error').length})</option>
                    </select>

                    <label className="log-checkbox">
                        <input
                            type="checkbox"
                            checked={autoScroll}
                            onChange={(e) => setAutoScroll(e.target.checked)}
                        />
                        Auto-scroll
                    </label>

                    <button onClick={clearLogs} className="log-btn log-btn-clear">
                        🗑️ Clear
                    </button>

                    <button
                        onClick={() => setIsVisible(false)}
                        className="log-btn log-btn-minimize"
                        title="Minimize"
                    >
                        ➖
                    </button>
                </div>
            </div>

            <div className="log-viewer-content" ref={logContainerRef}>
                {filteredLogs.length === 0 ? (
                    <div className="log-empty">
                        No logs yet. Logs will appear here as you interact with the Admin Console.
                    </div>
                ) : (
                    filteredLogs.map((log, index) => (
                        <div key={index} className={`log-entry log-${log.type}`}>
                            <span className="log-icon">{getLogIcon(log.type)}</span>
                            <span className="log-timestamp">{log.timestamp}</span>
                            <span className="log-message">{log.message}</span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default LogViewer;
