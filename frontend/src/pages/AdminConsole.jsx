import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { adminAPI } from '../api/admin';
import { ROLES } from '../utils/permissions';
import TokenDiagnostics from '../components/TokenDiagnostics';
import LogViewer from '../components/LogViewer';
import ActivityLog from '../components/ActivityLog';
import QuickStats from '../components/QuickStats';
import '../styles/AdminConsole.css';

const AdminConsole = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [overview, setOverview] = useState(null);
  const [connectors, setConnectors] = useState([]);
  const [models, setModels] = useState([]);
  const [indexes, setIndexes] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchHealthData = useCallback(async () => {
    console.log('[Admin Console] 🔄 Starting health data fetch...');
    try {
      setError(null);
      console.log('[Admin Console] 📡 Fetching all health endpoints in parallel...');

      const [overviewData, connectorsData, modelsData, indexesData] = await Promise.all([
        adminAPI.getHealthOverview(),
        adminAPI.getConnectorHealth(),
        adminAPI.getModelHealth(),
        adminAPI.getIndexHealth()
      ]);

      console.log('[Admin Console] ✅ All health data fetched successfully');
      console.log('[Admin Console] 📊 Overview:', overviewData.data);
      console.log('[Admin Console] 🔌 Connectors:', connectorsData.data?.length || 0);
      console.log('[Admin Console] 🤖 Models:', modelsData.data?.length || 0);
      console.log('[Admin Console] 📇 Indexes:', indexesData.data?.length || 0);

      setOverview(overviewData.data);
      setConnectors(connectorsData.data);
      setModels(modelsData.data);
      setIndexes(indexesData.data);
      setLastUpdated(new Date());

      console.log('[Admin Console] 💾 State updated successfully');
    } catch (err) {
      console.error('[Admin Console] ❌ Error fetching health data:', err);
      console.error('[Admin Console] Error name:', err.name);
      console.error('[Admin Console] Error message:', err.message);
      console.error('[Admin Console] Error response:', err.response?.data);
      console.error('[Admin Console] Error status:', err.response?.status);
      console.error('[Admin Console] Full error object:', err);

      // Show detailed error message
      const errorMsg = err.response?.data?.message || 'Failed to fetch health data';
      const hint = err.response?.data?.hint;
      const current = err.response?.data?.current;
      const required = err.response?.data?.required;

      let fullError = errorMsg;
      if (current && required) {
        fullError += ` (Your role: ${current}, Required: ${required.join(' or ')})`;
      }
      if (hint) {
        fullError += ` - ${hint}`;
      }

      console.error('[Admin Console] 🚨 Displaying error to user:', fullError);
      setError(fullError);
    } finally {
      setLoading(false);
      console.log('[Admin Console] ⏹️ Fetch complete, loading state set to false');
    }
  }, []);

  useEffect(() => {
    // Only fetch if user is admin
    if (user?.role === ROLES.ADMIN) {
      console.log('[Admin Console] 🚀 Component mounted, fetching initial health data...');
      fetchHealthData();
    }
  }, [fetchHealthData, user]);

  useEffect(() => {
    if (!autoRefresh) {
      console.log('[Admin Console] ⏸️ Auto-refresh disabled');
      return;
    }

    console.log('[Admin Console] ⏰ Auto-refresh enabled (30s interval)');
    const interval = setInterval(() => {
      console.log('[Admin Console] 🔄 Auto-refresh triggered');
      fetchHealthData();
    }, 30000); // Refresh every 30 seconds

    return () => {
      console.log('[Admin Console] 🛑 Auto-refresh interval cleared');
      clearInterval(interval);
    };
  }, [autoRefresh, fetchHealthData]);

  const handleRefresh = async () => {
    console.log('[Admin Console] 🔄 Manual refresh triggered');
    setLoading(true);
    try {
      console.log('[Admin Console] 📡 Calling refresh health endpoint...');
      await adminAPI.refreshHealth();
      console.log('[Admin Console] ✅ Refresh successful, fetching updated data...');
      await fetchHealthData();
    } catch (err) {
      console.error('[Admin Console] ❌ Refresh failed:', err);
      setError('Failed to refresh health data');
    }
  };

  const handleTestConnector = async (connectorId) => {
    console.log('[Admin Console] 🧪 Testing connector:', connectorId);
    try {
      const result = await adminAPI.testConnector(connectorId);
      console.log('[Admin Console] ✅ Test result:', result);
      alert(result.message);
      console.log('[Admin Console] 🔄 Refreshing health data after test...');
      await fetchHealthData();
    } catch (err) {
      console.error('[Admin Console] ❌ Test failed:', err);
      const errorMsg = 'Failed to test connector: ' + (err.response?.data?.message || err.message);
      console.error('[Admin Console] Error message:', errorMsg);
      alert(errorMsg);
    }
  };

  const handleRestartConnector = async (connectorId) => {
    console.log('[Admin Console] 🔄 Restart requested for connector:', connectorId);
    if (!confirm('Are you sure you want to restart this connector?')) {
      console.log('[Admin Console] ⏹️ Restart cancelled by user');
      return;
    }

    console.log('[Admin Console] ✅ Restart confirmed, proceeding...');
    try {
      const result = await adminAPI.restartConnector(connectorId);
      console.log('[Admin Console] ✅ Restart result:', result);
      alert(result.message);
      console.log('[Admin Console] 🔄 Refreshing health data after restart...');
      await fetchHealthData();
    } catch (err) {
      console.error('[Admin Console] ❌ Restart failed:', err);
      const errorMsg = 'Failed to restart connector: ' + (err.response?.data?.message || err.message);
      console.error('[Admin Console] Error message:', errorMsg);
      alert(errorMsg);
    }
  };

  const handleReloadModel = async (modelId) => {
    console.log('[Admin Console] 🔄 Reload requested for model:', modelId);
    if (!confirm('Are you sure you want to reload this model?')) {
      console.log('[Admin Console] ⏹️ Reload cancelled by user');
      return;
    }

    console.log('[Admin Console] ✅ Reload confirmed, proceeding...');
    try {
      const result = await adminAPI.reloadModel(modelId);
      console.log('[Admin Console] ✅ Reload result:', result);
      alert(result.message);
      console.log('[Admin Console] 🔄 Refreshing health data after reload...');
      await fetchHealthData();
    } catch (err) {
      console.error('[Admin Console] ❌ Reload failed:', err);
      const errorMsg = 'Failed to reload model: ' + (err.response?.data?.message || err.message);
      console.error('[Admin Console] Error message:', errorMsg);
      alert(errorMsg);
    }
  };

  const handleRebuildIndex = async (indexId) => {
    console.log('[Admin Console] 🔄 Rebuild requested for index:', indexId);
    if (!confirm('Are you sure you want to rebuild this index? This may take some time.')) {
      console.log('[Admin Console] ⏹️ Rebuild cancelled by user');
      return;
    }

    console.log('[Admin Console] ✅ Rebuild confirmed, proceeding...');
    try {
      const result = await adminAPI.rebuildIndex(indexId);
      console.log('[Admin Console] ✅ Rebuild result:', result);
      alert(result.message);
      console.log('[Admin Console] 🔄 Refreshing health data after rebuild...');
      await fetchHealthData();
    } catch (err) {
      console.error('[Admin Console] ❌ Rebuild failed:', err);
      const errorMsg = 'Failed to rebuild index: ' + (err.response?.data?.message || err.message);
      console.error('[Admin Console] Error message:', errorMsg);
      alert(errorMsg);
    }
  };

  if (user?.role !== ROLES.ADMIN) {
    console.warn('[Admin Console] 🚫 Access denied - User role:', user?.role, 'Required:', ROLES.ADMIN);
    return (
      <div className="admin-console">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You do not have permission to access the Admin Console.</p>
          <p>Only administrators can view this page.</p>
          <p style={{ marginTop: '20px', fontSize: '14px', color: '#666' }}>
            Current role: <strong>{user?.role || 'unknown'}</strong>
          </p>
          <p style={{ fontSize: '14px', color: '#666' }}>
            If your role was recently updated, please log out and log in again.
          </p>
        </div>
        <TokenDiagnostics />
      </div>
    );
  }

  if (loading && !overview) {
    console.log('[Admin Console] ⏳ Loading initial data...');
    return (
      <div className="admin-console">
        <div className="loading">Loading system health data...</div>
      </div>
    );
  }

  console.log('[Admin Console] 🎨 Rendering admin console with data');
  console.log('[Admin Console] Current state:', {
    loading,
    error,
    hasOverview: !!overview,
    connectorsCount: connectors.length,
    modelsCount: models.length,
    indexesCount: indexes.length,
    autoRefresh,
    lastUpdated
  });

  return (
    <div className="admin-console">
      <div className="admin-header">
        <h1>Admin Console - System Health</h1>
        <div className="admin-controls">
          <label className="auto-refresh-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (30s)
          </label>
          <button onClick={handleRefresh} disabled={loading} className="btn-refresh">
            {loading ? 'Refreshing...' : 'Refresh Now'}
          </button>
          {lastUpdated && (
            <span className="last-updated">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Activity Log and Quick Stats Section */}
      <div className="admin-dashboard-grid">
        <ActivityLog />
        <QuickStats />
      </div>

      <TokenDiagnostics />

      {overview && (
        <>
          {/* System Overview */}
          <div className="health-overview">
            <HealthCard
              title="System Status"
              status={overview.status}
              score={overview.healthScore}
              timestamp={overview.timestamp}
            />
            <HealthCard
              title="Connectors"
              status={overview.summary.connectors.error > 0 ? 'critical' :
                overview.summary.connectors.inactive > 0 ? 'warning' : 'healthy'}
              count={`${overview.summary.connectors.active}/${overview.summary.connectors.total}`}
              subtitle="Active"
            />
            <HealthCard
              title="Models"
              status={overview.summary.models.failed > 0 ? 'critical' : 'healthy'}
              count={`${overview.summary.models.loaded}/${overview.summary.models.total}`}
              subtitle="Loaded"
            />
            <HealthCard
              title="Indexes"
              status={overview.summary.indexes.needsAttention > 0 ? 'warning' : 'healthy'}
              count={`${overview.summary.indexes.healthy}/${overview.summary.indexes.total}`}
              subtitle="Healthy"
            />
          </div>

          {/* Connectors Section */}
          <section className="health-section">
            <h2>Connectors</h2>
            <ConnectorList
              connectors={connectors}
              onTest={handleTestConnector}
              onRestart={handleRestartConnector}
            />
          </section>

          {/* Models Section */}
          <section className="health-section">
            <h2>AI/ML Models</h2>
            <ModelList
              models={models}
              onReload={handleReloadModel}
            />
          </section>

          {/* Indexes Section */}
          <section className="health-section">
            <h2>Database Indexes</h2>
            <IndexList
              indexes={indexes}
              onRebuild={handleRebuildIndex}
            />
          </section>
        </>
      )}
    </div>
  );
};

// Health Card Component
const HealthCard = ({ title, status, score, count, subtitle, timestamp }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': return 'green';
      case 'warning': return 'orange';
      case 'critical': return 'red';
      default: return 'gray';
    }
  };

  return (
    <div className={`health-card status-${status}`}>
      <div className="card-header">
        <h3>{title}</h3>
        <span className={`status-badge ${getStatusColor(status)}`}>
          {status}
        </span>
      </div>
      <div className="card-body">
        {score !== undefined && (
          <div className="health-score">{score}%</div>
        )}
        {count !== undefined && (
          <div className="health-count">
            <span className="count-value">{count}</span>
            {subtitle && <span className="count-subtitle">{subtitle}</span>}
          </div>
        )}
        {timestamp && (
          <div className="card-timestamp">
            {new Date(timestamp).toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
};

// Connector List Component
const ConnectorList = ({ connectors, onTest, onRestart }) => {
  if (connectors.length === 0) {
    return <p className="empty-state">No connectors found</p>;
  }

  return (
    <div className="connector-list">
      {connectors.map((connector) => (
        <div key={connector.id} className={`connector-item status-${connector.status}`}>
          <div className="connector-info">
            <h4>{connector.name}</h4>
            <span className="connector-type">{connector.type}</span>
            <span className={`status-badge ${connector.status}`}>
              {connector.status}
            </span>
          </div>
          <div className="connector-details">
            {connector.lastConnection && (
              <p>Last connection: {new Date(connector.lastConnection).toLocaleString()}</p>
            )}
            {connector.errorMessage && (
              <p className="error-message">Error: {connector.errorMessage}</p>
            )}
          </div>
          <div className="connector-actions">
            <button onClick={() => onTest(connector.id)} className="btn-test">
              Test
            </button>
            <button onClick={() => onRestart(connector.id)} className="btn-restart">
              Restart
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

// Model List Component
const ModelList = ({ models, onReload }) => {
  if (models.length === 0) {
    return <p className="empty-state">No models found</p>;
  }

  return (
    <div className="model-list">
      {models.map((model) => (
        <div key={model.id} className={`model-item status-${model.status}`}>
          <div className="model-info">
            <h4>{model.name}</h4>
            {model.version && <span className="model-version">v{model.version}</span>}
            <span className={`status-badge ${model.status}`}>
              {model.status}
            </span>
          </div>
          <div className="model-details">
            {model.memoryUsage > 0 && (
              <p>Memory: {(model.memoryUsage / 1024 / 1024).toFixed(2)} MB</p>
            )}
            {model.avgResponseTime > 0 && (
              <p>Avg Response: {model.avgResponseTime}ms</p>
            )}
            {model.lastInference && (
              <p>Last inference: {new Date(model.lastInference).toLocaleString()}</p>
            )}
          </div>
          <div className="model-actions">
            <button onClick={() => onReload(model.id)} className="btn-reload">
              Reload
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

// Index List Component
const IndexList = ({ indexes, onRebuild }) => {
  if (indexes.length === 0) {
    return <p className="empty-state">No indexes found</p>;
  }

  return (
    <div className="index-list">
      {indexes.map((index) => (
        <div key={index.id} className={`index-item status-${index.status}`}>
          <div className="index-info">
            <h4>{index.name}</h4>
            <span className="index-collection">{index.collection}</span>
            <span className={`status-badge ${index.status}`}>
              {index.status}
            </span>
          </div>
          <div className="index-details">
            {index.fragmentationPercent > 0 && (
              <p>Fragmentation: {index.fragmentationPercent}%</p>
            )}
            {index.usageCount > 0 && (
              <p>Usage count: {index.usageCount}</p>
            )}
            {index.lastRebuild && (
              <p>Last rebuild: {new Date(index.lastRebuild).toLocaleString()}</p>
            )}
          </div>
          <div className="index-actions">
            <button onClick={() => onRebuild(index.id)} className="btn-rebuild">
              Rebuild
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AdminConsole;
