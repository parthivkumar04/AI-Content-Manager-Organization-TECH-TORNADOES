const AUDIT_KEY = "auditLog";

function getCurrentUsername() {
  try {
    const name = localStorage.getItem("authUser");
    return name || "guest";
  } catch {
    return "guest";
  }
}

export function getAudit() {
  try {
    const raw = localStorage.getItem(AUDIT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) {return [];}
    return list;
  } catch {
    return [];
  }
}

export function logAudit(eventType, data = {}) {
  const entry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: eventType,
    user: getCurrentUsername(),
    at: new Date().toISOString(),
    data,
  };

  const list = getAudit();
  list.push(entry);
  // Optional: cap to last 500 entries
  const trimmed = list.slice(-500);
  localStorage.setItem(AUDIT_KEY, JSON.stringify(trimmed));
  window.dispatchEvent(new Event("auditLogChanged"));
  
  // Also send to backend activity logger
  sendToBackend(eventType, data).catch(err => {
    console.warn('[Audit] Failed to send to backend:', err.message);
  });
  
  return entry;
}

async function sendToBackend(eventType, data) {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) {return;} // Skip if not authenticated
    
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
    
    // Create a user-friendly message based on event type
    let message = '';
    switch (eventType) {
      case 'source_added':
        message = `Added source "${data.name}" (${data.filesCount || 0} files)`;
        break;
      case 'source_deleted':
        message = `Deleted source "${data.name}"`;
        break;
      case 'login':
        message = `User ${data.username} logged in`;
        break;
      case 'logout':
        message = `User ${data.username} logged out`;
        break;
      case 'file_uploaded':
        message = `Uploaded file "${data.filename}"`;
        break;
      case 'file_deleted':
        message = `Deleted file "${data.filename}"`;
        break;
      default:
        message = `${eventType}: ${JSON.stringify(data)}`;
    }
    
    await fetch(`${API_URL}/activities/log`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        type: eventType,
        message: message,
        metadata: data
      })
    });
  } catch (error) {
    // Silently fail - we don't want to break the UI if backend is down
    console.debug('[Audit] Backend logging failed:', error);
  }
}
