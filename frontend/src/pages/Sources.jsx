import React, { useState, useEffect } from "react";
import {
  saveFolderHandle,
  getAllFolderHandles,
  deleteFolderHandle,
} from "../utils/fsStorage";
import AddSourceModal from "../components/AddSourceModal";
import { logAudit } from "../utils/audit";
import DriveBrowserModal from "../components/DriveBrowserModal";

export default function Sources() {
  const [localSources, setLocalSources] = useState([]);
  const [cloudSources, setCloudSources] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(false);
  const [isConnectingCloud, setIsConnectingCloud] = useState(false);
  const [showDriveModal, setShowDriveModal] = useState(null);
  const [popupMessage, setPopupMessage] = useState('');
  const [syncingId, setSyncingId] = useState(null);

  // ✅ Identify current logged-in user (unified)
  const userObj = JSON.parse(localStorage.getItem("user") || "{}");
  const currentUser = userObj.username || localStorage.getItem("authUser") || "guest";
  // Support both login responses that may store id under `id`, `_id`, or `user_id`
  const userId = userObj._id || userObj.id || userObj.user_id;

  // ✅ Load saved folders for current user
  useEffect(() => {
    const load = async () => {
      const saved =
        JSON.parse(localStorage.getItem(`localSources_${currentUser}`)) || [];

      const handles = await getAllFolderHandles(); // returns handles for current user
      const merged = saved.map((src) => {
        const found = handles.find((h) => h.id === src.id);
        return {
          ...src,
          handle: found ? found.handle : null,
          connected: !!found,
        };
      });

      setLocalSources(merged);
    };
    load();
  }, [currentUser, refreshTrigger]);

  // ✅ Add folder for this specific user
  const handleSelectFolder = async (folderHandle) => {
    try {
      const id = folderHandle.name + "_" + Date.now();
      const files = [];

      for await (const entry of folderHandle.values()) {
        if (entry.kind === "file" && !entry.name.startsWith(".DS_Store")) {
          files.push(entry.name);
        }
      }

      const newSource = {
        id,
        name: folderHandle.name,
        files,
        connected: true,
      };

      const updated = [...localSources, newSource];
      setLocalSources(updated);

      // ✅ Save in per-user storage
      localStorage.setItem(
        `localSources_${currentUser}`,
        JSON.stringify(updated)
      );

      await saveFolderHandle(id, folderHandle);
      window.dispatchEvent(new Event("localSourcesChanged"));
      logAudit("source_added", { id, name: folderHandle.name, filesCount: files.length });
      setShowAddModal(false);
    } catch (err) {
      console.error("Error selecting folder:", err);
      setShowAddModal(false);
    }
  };

  // ✅ Delete folder only for this user
  const removeLocalSource = async (id) => {
    const updated = localSources.filter((s) => s.id !== id);
    setLocalSources(updated);
    localStorage.setItem(
      `localSources_${currentUser}`,
      JSON.stringify(updated)
    );
    await deleteFolderHandle(id);
    window.dispatchEvent(new Event("localSourcesChanged"));
    const removed = localSources.find((s) => s.id === id);
    logAudit("source_deleted", { id, name: removed?.name });
    setConfirmDeleteId(null);
  };

  // ✅ Try reconnecting a disconnected folder
  const reconnectFolder = async (src) => {
    try {
      const handle = await window.showDirectoryPicker();
      if (handle.name !== src.name) {
        alert("Selected folder name doesn't match. Please pick the same folder.");
        return;
      }

      await saveFolderHandle(src.id, handle);
      setPopupMessage(`✅ Reconnected ${src.name}`);
      setRefreshTrigger((prev) => !prev);
    } catch (err) {
      if (err.name !== "AbortError") {console.error("Reconnect failed:", err);}
    }
  };

  // ✅ Connect to Google Drive
  const connectGoogleDrive = async () => {
    try {
      setIsConnectingCloud(true);
      const response = await fetch('http://localhost:5050/api/cloud/google/auth-url');
      const { authUrl } = await response.json();
      
      // Open OAuth popup
      window.location.href = authUrl;
    } catch (error) {
      console.error('Error connecting to Google Drive:', error);
      alert('Failed to connect to Google Drive: ' + error.message);
      setIsConnectingCloud(false);
    }
  };

  // ✅ Load cloud sources for current user
  useEffect(() => {
    const loadCloudSources = async () => {
      if (!userId) {return;}
      try {
        const response = await fetch(`http://localhost:5050/api/cloud/sources/${userId}`);
        const { sources } = await response.json();
        setCloudSources(sources || []);
      } catch (error) {
        console.error('Error loading cloud sources:', error);
      }
    };
    loadCloudSources();
  }, [userId, refreshTrigger]);

  // ✅ Run incremental (snapshot) sync for a cloud source
  const syncCloudSource = async (source) => {
    try {
      setSyncingId(source._id);
      const res = await fetch(`http://localhost:5050/api/cloud/sources/${source._id}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recursive: true, limit: 2000 })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Sync failed');
      }
      const c = data.counts || { inserted: 0, updated: 0, deleted: 0 };
      setPopupMessage(`✅ Sync complete: +${c.inserted} new, ✏️ ${c.updated} updated, 🗑️ ${c.deleted} deleted`);
      setRefreshTrigger((prev) => !prev);
    } catch (err) {
      console.error('Sync error:', err);
      alert('Failed to sync: ' + err.message);
    } finally {
      setSyncingId(null);
    }
  };

  // ✅ Handle OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const googleAuth = params.get('google_auth');
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (googleAuth === 'success' && accessToken) {
      // Save cloud source
      fetch('http://localhost:5050/api/cloud/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          provider: 'google_drive',
          name: 'Google Drive',
          accessToken,
          refreshToken,
        }),
      })
        .then(() => {
          alert('✅ Google Drive connected successfully!');
          setRefreshTrigger((prev) => !prev);
          // Clean URL
          window.history.replaceState({}, document.title, '/sources');
        })
        .catch((error) => {
          console.error('Error saving cloud source:', error);
          alert('Failed to save Google Drive connection');
        });
    } else if (googleAuth === 'error') {
      alert('Failed to connect to Google Drive');
      window.history.replaceState({}, document.title, '/sources');
    }
  }, [userId]);

  return (
    <div>
      <h2>Sources</h2>
      <p>
        Manage your local and cloud data sources here.
        <br />
        <small>
          (Current user: <b>{currentUser}</b>)
        </small>
      </p>

      {/* Local Sources */}
      <div
        className="card"
        style={{ marginBottom: "20px", padding: "20px", borderRadius: "8px" }}
      >
        <h3>Local Source</h3>
        <p>Add folders from your computer as data sources.</p>

        <button
          onClick={() => setShowAddModal(true)}
          style={{
            background: "#007bff",
            color: "white",
            border: "none",
            padding: "10px 16px",
            borderRadius: "6px",
            cursor: "pointer",
            marginTop: "8px",
          }}
        >
          + Add Local Source
        </button>

        {showAddModal && (
          <AddSourceModal
            onSelectFolder={handleSelectFolder}
            onClose={() => setShowAddModal(false)}
          />
        )}

        {localSources.length > 0 && (
          <ul style={{ marginTop: "15px", listStyle: "none", padding: 0 }}>
            {localSources.map((src) => {
              const fileCount = Array.isArray(src.files)
                ? src.files.filter((f) => !f.startsWith(".DS_Store")).length
                : 0;

              return (
                <li
                  key={src.id}
                  style={{
                    marginBottom: "10px",
                    background: "#f8f8f8",
                    padding: "10px",
                    borderRadius: "6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    📁 <b>{src.name}</b>{" "}
                    {src.connected ? (
                      <span style={{ color: "green" }}>(connected)</span>
                    ) : (
                      <span style={{ color: "red" }}>(disconnected)</span>
                    )}
                    {"  "}
                    ({fileCount} files)
                  </div>

                  <div style={{ display: "flex", gap: "10px" }}>
                    {!src.connected && (
                      <button
                        onClick={() => reconnectFolder(src)}
                        style={{
                          background: "#ffc107",
                          color: "black",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer",
                          padding: "5px 10px",
                        }}
                      >
                        Reconnect
                      </button>
                    )}
                    <button
                      onClick={() => setConfirmDeleteId(src.id)}
                      style={{
                        background: "red",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        padding: "5px 10px",
                      }}
                    >
                      Delete
                    </button>
                  </div>

                  {/* Confirm delete modal */}
                  {confirmDeleteId === src.id && (
                    <div
                      style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: "rgba(0,0,0,0.6)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 9999,
                      }}
                    >
                      <div
                        style={{
                          background: "#fff",
                          padding: "20px",
                          borderRadius: "8px",
                          textAlign: "center",
                          width: "300px",
                        }}
                      >
                        <p>
                          Are you sure you want to delete <b>{src.name}</b>?
                        </p>
                        <div style={{ marginTop: "10px" }}>
                          <button
                            onClick={() => removeLocalSource(src.id)}
                            style={{
                              background: "red",
                              color: "white",
                              border: "none",
                              borderRadius: "4px",
                              padding: "6px 12px",
                              cursor: "pointer",
                            }}
                          >
                            Yes, Delete
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            style={{
                              marginLeft: "10px",
                              background: "#ccc",
                              border: "none",
                              borderRadius: "4px",
                              padding: "6px 12px",
                              cursor: "pointer",
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Cloud Sources */}
      <div className="card" style={{ padding: "20px", borderRadius: "8px" }}>
        <h3>Cloud Sources</h3>
        <p>Connect to Google Drive to access your cloud files.</p>

        <button
          onClick={connectGoogleDrive}
          disabled={isConnectingCloud}
          style={{
            background: isConnectingCloud ? "#ccc" : "#007bff",
            color: "white",
            border: "none",
            padding: "10px 16px",
            borderRadius: "6px",
            cursor: isConnectingCloud ? "not-allowed" : "pointer",
            marginTop: "8px",
          }}
        >
          {isConnectingCloud ? "Connecting..." : "+ Connect Google Drive"}
        </button>

        {cloudSources.length > 0 && (
          <ul style={{ marginTop: "15px", listStyle: "none", padding: 0 }}>
            {cloudSources.map((src) => (
              <li
                key={src._id}
                style={{
                  marginBottom: "10px",
                  background: "#f0f8ff",
                  padding: "10px",
                  borderRadius: "6px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  ☁️ <b>{src.folderName || 'Google Drive'}</b>{" "}
                  <span style={{ color: "blue" }}>({src.provider})</span>
                  {"  "}
                  ({src.fileCount || 0} files)
                  {src.lastSyncAt && (
                    <span style={{ marginLeft: 8, color: '#555' }}>
                      • Last sync: {new Date(src.lastSyncAt).toLocaleString()}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={() => syncCloudSource(src)}
                    disabled={syncingId === src._id}
                    style={{
                      background: syncingId === src._id ? "#ccc" : "#6c63ff",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      cursor: syncingId === src._id ? "not-allowed" : "pointer",
                      padding: "5px 10px",
                    }}
                  >
                    {syncingId === src._id ? 'Syncing…' : 'Sync Now'}
                  </button>
                  <button
                    onClick={() => setShowDriveModal(src._id)}
                    style={{
                      background: "#28a745",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      padding: "5px 10px",
                    }}
                  >
                    Browse
                  </button>
                  <button
                    onClick={async () => {
                      if (window.confirm(`Delete cloud source "${src.folderName || 'Google Drive'}"?`)) {
                        try {
                          await fetch(`http://localhost:5050/api/cloud/sources/${src._id}`, {
                            method: 'DELETE',
                          });
                          setPopupMessage(`✅ Deleted ${src.folderName || 'Google Drive'}`);
                          setRefreshTrigger((prev) => !prev);
                          window.dispatchEvent(new Event('cloudSourcesChanged'));
                        } catch (error) {
                          console.error('Error deleting cloud source:', error);
                          alert('Failed to delete cloud source');
                        }
                      }
                    }}
                    style={{
                      background: "red",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      padding: "5px 10px",
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Drive Browser Modal */}
        {showDriveModal && (
          <DriveBrowserModal
            sourceId={showDriveModal}
            onClose={() => setShowDriveModal(null)}
            onSaveSelection={async (sourceId, folderId, folderName, fileCount) => {
              try {
                const res = await fetch(`http://localhost:5050/api/cloud/sources/${sourceId}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ folderId, folderName, fileCount }),
                });

                if (!res.ok) {
                  const err = await res.json().catch(() => ({}));
                  alert(`Failed to update folder: ${err.message || res.statusText}`);
                  return;
                }

                const data = await res.json();
                if (data.success) {
                  setPopupMessage(`✅ Selected folder: ${folderName}`);
                  setRefreshTrigger((prev) => !prev);
                  window.dispatchEvent(new Event('cloudSourcesChanged'));
                  setShowDriveModal(null);
                } else {
                  alert('Update failed: ' + (data.message || 'Unknown error'));
                }
              } catch (error) {
                console.error('Folder selection error:', error);
                alert('Network error: ' + error.message);
              }
            }}
          />
        )}
      </div>

      {/* Join Cloud Source placeholder */}
      <div
        className="card"
        style={{ padding: "20px", marginTop: "20px", borderRadius: "8px" }}
      >
        <h3>Join Cloud Source</h3>
        <p>
          Join an existing shared workspace using an invite link (feature coming
          soon).
        </p>
        <button
          disabled
          style={{
            background: "#ccc",
            color: "white",
            border: "none",
            padding: "10px 16px",
            borderRadius: "6px",
            cursor: "not-allowed",
          }}
        >
          Join Cloud Source
        </button>
      </div>

      {/* Popup message */}
      {popupMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            background: '#4caf50',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '6px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            zIndex: 10000,
          }}
          onClick={() => setPopupMessage('')}
        >
          {popupMessage}
        </div>
      )}
    </div>
  );
}
