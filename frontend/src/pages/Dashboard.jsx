import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteFolderHandle } from "../utils/fsStorage";
import { logAudit } from "../utils/audit";

export default function Dashboard({ user }) {
  const [localSources, setLocalSources] = useState([]);
  const [cloudSources, setCloudSources] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [sharedSpaces] = useState([]); // placeholder for backend

  /* ======================================================================
     LOAD LOCAL FOLDERS (Local Spaces)
  ====================================================================== */
  useEffect(() => {
    // Use SAME logic as Sources page to get current user
    const userObj = JSON.parse(localStorage.getItem("user") || "{}");
    const currentUser = userObj.username || localStorage.getItem("authUser") || "guest";

    const load = () => {
      try {
        const saved =
          JSON.parse(localStorage.getItem(`localSources_${currentUser}`)) || [];
        setLocalSources(saved);
      } catch (e) {
        console.warn("Local sources corrupted:", e);
        setLocalSources([]);
      }
    };

    load();

    // Listen for changes
    const handleChange = () => load();
    window.addEventListener("localSourcesChanged", handleChange);

    return () => {
      window.removeEventListener("localSourcesChanged", handleChange);
    };
  }, []);

  /* ======================================================================
     LOAD CLOUD FOLDERS FROM BACKEND
  ====================================================================== */
  useEffect(() => {
    const loadCloudSources = async () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        const userId = storedUser?._id || storedUser?.id || storedUser?.user_id;

        if (!userId) {return;}

        const response = await fetch(
          `http://localhost:5050/api/cloud/sources/${userId}`
        );

        if (!response.ok) {throw new Error("Failed to fetch cloud sources");}

        const data = await response.json();
        setCloudSources(data.sources || []);
      } catch (err) {
        console.error("Error loading cloud sources:", err);
        setCloudSources([]);
      }
    };

    loadCloudSources();
  }, []);

  /* ======================================================================
     DELETE LOCAL FOLDER
  ====================================================================== */
  const removeLocalSource = async (id) => {
    // Use SAME logic as Sources page
    const userObj = JSON.parse(localStorage.getItem("user") || "{}");
    const currentUser = userObj.username || localStorage.getItem("authUser") || "guest";

    const updated = localSources.filter((s) => s.id !== id);
    const removed = localSources.find((s) => s.id === id);

    setLocalSources(updated);
    localStorage.setItem(`localSources_${currentUser}`, JSON.stringify(updated));

    try {
      await deleteFolderHandle(id);
    } catch {
      console.warn("Could not delete folder handle:", id);
    }

    window.dispatchEvent(new Event("localSourcesChanged"));
    logAudit("source_deleted", { id, name: removed?.name });
  };

  const username =
    user?.username ||
    JSON.parse(localStorage.getItem("user") || "null")?.username ||
    "User";

  /* ======================================================================
     JSX RENDER
  ====================================================================== */
  return (
    <div>
      <h1>Dashboard</h1>
      <p>Welcome, {username}!</p>

      {/* ========================== SHARED SPACES (Placeholder) ========================== */}
      <section style={{ marginTop: "20px" }}>
        <h2>Shared Spaces (Cloud)</h2>
        <p>No shared spaces yet — backend will add this feature.</p>
      </section>

      {/* =============================== CLOUD SOURCES ================================ */}
      <section style={{ marginTop: "30px" }}>
        <h2>Cloud Folders</h2>

        {cloudSources.length === 0 ? (
          <p>No cloud folders yet. Add a Google Drive folder in “Sources”.</p>
        ) : (
          <div className="grid">
            {cloudSources.map((source) => (
              <div key={source._id} className="card">
                <h3>☁️ {source.folderName || "Google Drive"}</h3>
                <p>Provider: {source.provider}</p>
                <p>
                  Files:{" "}
                  <b>
                    {source.fileCount !== undefined ? source.fileCount : "—"}
                  </b>
                </p>

                <div style={{ display: "flex", gap: "10px" }}>
                  <Link to={`/cloud/${source._id}`}>
                    <button>Open</button>
                  </Link>

                  <button
                    onClick={async () => {
                      if (
                        !window.confirm(
                          `Delete cloud folder "${source.folderName}"?`
                        )
                      )
                        {return;}

                      try {
                        await fetch(
                          `http://localhost:5050/api/cloud/sources/${source._id}`,
                          { method: "DELETE" }
                        );
                        setCloudSources(
                          cloudSources.filter((s) => s._id !== source._id)
                        );
                      } catch (err) {
                        console.error("Error deleting cloud source:", err);
                        alert("Failed to delete cloud folder.");
                      }
                    }}
                    style={{
                      background: "red",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =============================== LOCAL SOURCES ================================ */}
      <section style={{ marginTop: "30px" }}>
        <h2>Local Spaces</h2>

        {localSources.length === 0 ? (
          <p>No local folders yet. Add one in “Sources.”</p>
        ) : (
          <div className="grid">
            {localSources.map((source) => {
              const visibleCount = Array.isArray(source.files)
                ? source.files.filter((f) => !f.startsWith(".DS_Store")).length
                : 0;

              return (
                <div key={source.id} className="card">
                  <h3>{source.name}</h3>
                  <p>Files: {visibleCount}</p>

                  <div style={{ display: "flex", gap: "10px" }}>
                    <Link to={`/local/${source.id}`}>
                      <button>Open</button>
                    </Link>

                    <button
                      onClick={() => setConfirmDeleteId(source.id)}
                      style={{
                        background: "red",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </div>

                  {/* Confirm delete modal */}
                  {confirmDeleteId === source.id && (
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
                          Delete <b>{source.name}</b>?
                        </p>

                        <div style={{ marginTop: "10px" }}>
                          <button
                            onClick={async () => {
                              await removeLocalSource(source.id);
                              setConfirmDeleteId(null);
                            }}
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
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
