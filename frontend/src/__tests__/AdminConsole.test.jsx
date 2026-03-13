import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AdminConsole from '../pages/AdminConsole';
import { AuthProvider } from '../contexts/AuthContext';
import { adminAPI } from '../api/admin';
import { ROLES } from '../utils/permissions';

// Mock the admin API
jest.mock('../api/admin', () => ({
  adminAPI: {
    getHealthOverview: jest.fn(),
    getConnectorHealth: jest.fn(),
    getModelHealth: jest.fn(),
    getIndexHealth: jest.fn(),
    testConnector: jest.fn(),
    restartConnector: jest.fn(),
    reloadModel: jest.fn(),
    rebuildIndex: jest.fn(),
    refreshHealth: jest.fn()
  }
}));

// Mock data
const mockHealthOverview = {
  success: true,
  data: {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    healthScore: 95,
    summary: {
      connectors: { total: 2, active: 2, inactive: 0, error: 0 },
      models: { total: 2, loaded: 2, failed: 0 },
      indexes: { total: 5, healthy: 5, needsAttention: 0 }
    }
  }
};

const mockConnectors = {
  success: true,
  data: [
    {
      id: 'mongodb',
      name: 'MongoDB Database',
      type: 'database',
      status: 'active',
      lastConnection: new Date().toISOString()
    },
    {
      id: 'gdrive-123',
      name: 'Google Drive - Test',
      type: 'cloud_storage',
      status: 'active',
      lastConnection: new Date().toISOString()
    }
  ]
};

const mockModels = {
  success: true,
  data: [
    {
      id: 'xenova-embeddings',
      name: 'Xenova Embeddings',
      version: '2.17.2',
      status: 'loaded',
      memoryUsage: 1024000,
      avgResponseTime: 150,
      lastInference: new Date().toISOString()
    },
    {
      id: 'groq-classification',
      name: 'Groq AI Classification',
      version: '0.35.0',
      status: 'loaded',
      lastInference: new Date().toISOString()
    }
  ]
};

const mockIndexes = {
  success: true,
  data: [
    {
      id: 'users-email_1',
      name: 'email_1',
      collection: 'users',
      fragmentationPercent: 5,
      usageCount: 1000,
      status: 'healthy'
    },
    {
      id: 'embeddings-userId_1',
      name: 'userId_1',
      collection: 'embeddings',
      fragmentationPercent: 15,
      usageCount: 5000,
      status: 'needs_attention'
    }
  ]
};

// Mock the AuthContext
jest.mock('../contexts/AuthContext', () => {
  const actual = jest.requireActual('../contexts/AuthContext');
  return {
    ...actual,
    useAuth: jest.fn()
  };
});

// Helper to render with auth context
const renderWithAuth = (component, user = null) => {
  const { useAuth } = require('../contexts/AuthContext');
  useAuth.mockReturnValue({
    user,
    isAuthenticated: !!user,
    loading: false,
    login: jest.fn(),
    logout: jest.fn(),
    updateUser: jest.fn()
  });

  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('AdminConsole Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default mock responses
    adminAPI.getHealthOverview.mockResolvedValue(mockHealthOverview);
    adminAPI.getConnectorHealth.mockResolvedValue(mockConnectors);
    adminAPI.getModelHealth.mockResolvedValue(mockModels);
    adminAPI.getIndexHealth.mockResolvedValue(mockIndexes);
  });

  describe('RBAC Protection', () => {
    it('should show access denied for non-admin users', () => {
      const powerUser = { id: '1', username: 'poweruser', role: ROLES.POWER_USER };
      renderWithAuth(<AdminConsole />, powerUser);

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText(/only administrators can view this page/i)).toBeInTheDocument();
    });

    it('should show access denied for viewer users', () => {
      const viewer = { id: '2', username: 'viewer', role: ROLES.VIEWER };
      renderWithAuth(<AdminConsole />, viewer);

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });

    it('should allow admin users to access the console', async () => {
      const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('Admin Console - System Health')).toBeInTheDocument();
      });
    });

    it('should not call API for non-admin users', async () => {
      const powerUser = { id: '1', username: 'poweruser', role: ROLES.POWER_USER };
      renderWithAuth(<AdminConsole />, powerUser);

      // Wait a bit to ensure no API calls are made
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(adminAPI.getHealthOverview).not.toHaveBeenCalled();
      expect(adminAPI.getConnectorHealth).not.toHaveBeenCalled();
    });
  });

  describe('Health Data Display', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should display loading state initially', () => {
      renderWithAuth(<AdminConsole />, admin);
      expect(screen.getByText(/loading system health data/i)).toBeInTheDocument();
    });

    it('should fetch and display health overview', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(adminAPI.getHealthOverview).toHaveBeenCalled();
        expect(adminAPI.getConnectorHealth).toHaveBeenCalled();
        expect(adminAPI.getModelHealth).toHaveBeenCalled();
        expect(adminAPI.getIndexHealth).toHaveBeenCalled();
      });

      expect(screen.getByText('System Status')).toBeInTheDocument();
      expect(screen.getByText('95%')).toBeInTheDocument();
    });

    it('should display connector health cards', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        // Check for the section heading (h2) specifically
        const sections = screen.getAllByRole('heading', { level: 2 });
        const connectorsSection = sections.find(h => h.textContent === 'Connectors');
        expect(connectorsSection).toBeInTheDocument();

        const counts = screen.getAllByText('2/2');
        expect(counts.length).toBeGreaterThan(0);
      });
    });

    it('should display model health cards', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('Models')).toBeInTheDocument();
        const counts = screen.getAllByText('2/2');
        expect(counts.length).toBeGreaterThan(0);
      });
    });

    it('should display index health cards', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('Indexes')).toBeInTheDocument();
        expect(screen.getByText('5/5')).toBeInTheDocument();
      });
    });
  });

  describe('Connector List', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should display all connectors', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('MongoDB Database')).toBeInTheDocument();
        expect(screen.getByText('Google Drive - Test')).toBeInTheDocument();
      });
    });

    it('should show connector status badges', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        const statusBadges = screen.getAllByText('active');
        expect(statusBadges.length).toBeGreaterThan(0);
      });
    });

    it('should display test and restart buttons for connectors', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        const testButtons = screen.getAllByText('Test');
        const restartButtons = screen.getAllByText('Restart');
        expect(testButtons.length).toBeGreaterThan(0);
        expect(restartButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Model List', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should display all models', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('Xenova Embeddings')).toBeInTheDocument();
        expect(screen.getByText('Groq AI Classification')).toBeInTheDocument();
      });
    });

    it('should show model versions', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('v2.17.2')).toBeInTheDocument();
        expect(screen.getByText('v0.35.0')).toBeInTheDocument();
      });
    });

    it('should display reload buttons for models', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        const reloadButtons = screen.getAllByText('Reload');
        expect(reloadButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Index List', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should display all indexes', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('email_1')).toBeInTheDocument();
        expect(screen.getByText('userId_1')).toBeInTheDocument();
      });
    });

    it('should show index collections', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('users')).toBeInTheDocument();
        expect(screen.getByText('embeddings')).toBeInTheDocument();
      });
    });

    it('should display rebuild buttons for indexes', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        const rebuildButtons = screen.getAllByText('Rebuild');
        expect(rebuildButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Actions', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should handle manual refresh', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText('Refresh Now')).toBeInTheDocument();
      });

      const refreshButton = screen.getByText('Refresh Now');
      fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(adminAPI.refreshHealth).toHaveBeenCalled();
      });
    });

    it('should handle connector test', async () => {
      adminAPI.testConnector.mockResolvedValue({
        success: true,
        message: 'Connection successful'
      });

      // Mock window.alert
      window.alert = jest.fn();

      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getAllByText('Test').length).toBeGreaterThan(0);
      });

      const testButtons = screen.getAllByText('Test');
      fireEvent.click(testButtons[0]);

      await waitFor(() => {
        expect(adminAPI.testConnector).toHaveBeenCalled();
      });
    });

    it('should handle model reload', async () => {
      adminAPI.reloadModel.mockResolvedValue({
        success: true,
        message: 'Model reloaded'
      });

      // Mock window.confirm and alert
      window.confirm = jest.fn(() => true);
      window.alert = jest.fn();

      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getAllByText('Reload').length).toBeGreaterThan(0);
      });

      const reloadButtons = screen.getAllByText('Reload');
      fireEvent.click(reloadButtons[0]);

      await waitFor(() => {
        expect(adminAPI.reloadModel).toHaveBeenCalled();
      });
    });

    it('should handle index rebuild', async () => {
      adminAPI.rebuildIndex.mockResolvedValue({
        success: true,
        message: 'Index rebuilt'
      });

      // Mock window.confirm and alert
      window.confirm = jest.fn(() => true);
      window.alert = jest.fn();

      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getAllByText('Rebuild').length).toBeGreaterThan(0);
      });

      const rebuildButtons = screen.getAllByText('Rebuild');
      fireEvent.click(rebuildButtons[0]);

      await waitFor(() => {
        expect(adminAPI.rebuildIndex).toHaveBeenCalled();
      });
    });
  });

  describe('Auto-refresh', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should have auto-refresh toggle', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText(/auto-refresh/i)).toBeInTheDocument();
      });
    });

    it('should toggle auto-refresh', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        const checkbox = screen.getByRole('checkbox');
        expect(checkbox).toBeChecked();
      });

      const checkbox = screen.getByRole('checkbox');
      fireEvent.click(checkbox);

      expect(checkbox).not.toBeChecked();
    });
  });

  describe('Error Handling', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should display error message on API failure', async () => {
      adminAPI.getHealthOverview.mockRejectedValue({
        response: { data: { message: 'API Error' } }
      });

      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText(/API Error/i)).toBeInTheDocument();
      });
    });

    it('should handle test connector failure', async () => {
      adminAPI.testConnector.mockRejectedValue({
        response: { data: { message: 'Test failed' } }
      });

      window.alert = jest.fn();

      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getAllByText('Test').length).toBeGreaterThan(0);
      });

      const testButtons = screen.getAllByText('Test');
      fireEvent.click(testButtons[0]);

      await waitFor(() => {
        expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('Failed to test connector'));
      });
    });
  });

  describe('Loading States', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should show loading text while fetching data', () => {
      renderWithAuth(<AdminConsole />, admin);
      expect(screen.getByText(/loading system health data/i)).toBeInTheDocument();
    });

    it('should hide loading state after data loads', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.queryByText(/loading system health data/i)).not.toBeInTheDocument();
      });
    });

    it('should disable refresh button while loading', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        const refreshButton = screen.getByText('Refresh Now');
        expect(refreshButton).not.toBeDisabled();
      });

      const refreshButton = screen.getByText('Refresh Now');
      fireEvent.click(refreshButton);

      // Button should be disabled during refresh
      expect(screen.getByText('Refreshing...')).toBeInTheDocument();
    });
  });

  describe('Last Updated Timestamp', () => {
    const admin = { id: '3', username: 'admin', role: ROLES.ADMIN };

    it('should display last updated timestamp', async () => {
      renderWithAuth(<AdminConsole />, admin);

      await waitFor(() => {
        expect(screen.getByText(/last updated:/i)).toBeInTheDocument();
      });
    });
  });
});
