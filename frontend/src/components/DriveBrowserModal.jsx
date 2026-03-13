import React, { useEffect, useState } from 'react';

export default function DriveBrowserModal({ sourceId, onClose, onSaveSelection }) {
  const [path, setPath] = useState([{ id: 'root', name: 'My Drive' }]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Note: current folder derived from path[-1], not separately used

  const fetchFolder = async (folderId = 'root') => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`http://localhost:5050/api/cloud/sources/${sourceId}/files?folderId=${encodeURIComponent(folderId)}`);
      const data = await res.json();
      if (!res.ok) {throw new Error(data?.message || 'Failed to list files');}
      setItems((data.files || []).filter(f => f.trashed !== true));
    } catch (e) {
      console.error('Drive list error:', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sourceId) {
      fetchFolder('root');
    }
  }, [sourceId]);

  const enterFolder = (folder) => {
    setPath(prev => [...prev, { id: folder.id, name: folder.name }]);
    fetchFolder(folder.id);
  };

  const goTo = (idx) => {
    const newPath = path.slice(0, idx + 1);
    setPath(newPath);
    fetchFolder(newPath[newPath.length - 1].id);
  };

  const selectFolder = async (folder) => {
    if (confirm(`Select "${folder.name}" as your source folder?`)) {
      // Close modal immediately to prevent flickering
      onClose();

      // Count files recursively in the background
      try {
        const res = await fetch(`http://localhost:5050/api/cloud/sources/${sourceId}/files/all?folderId=${encodeURIComponent(folder.id)}&limit=100`);
        const data = await res.json();

        if (res.ok) {
          // Count all files (already filtered by backend)
          const fileCount = (data.files || []).length;

          onSaveSelection(sourceId, folder.id, folder.name, fileCount);
        } else {
          throw new Error(data?.message || 'Failed to count files');
        }
      } catch (e) {
        console.error('Error counting files:', e);
        // Still save selection even if counting fails
        onSaveSelection(sourceId, folder.id, folder.name, 0);
      }
    }
  };

  return (
    <div
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, pointerEvents: 'none' }}
      onClick={onClose}
    >
      <div
        style={{ width: '800px', maxHeight: '80vh', background: '#fff', borderRadius: 8, overflow: 'hidden', display: 'flex', flexDirection: 'column', pointerEvents: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: 12, borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <b>Select a Folder from Google Drive</b>
            <div style={{ fontSize: 12, marginTop: 4 }}>
              {path.map((p, i) => (
                <span key={p.id} style={{ cursor: 'pointer', color: '#1976d2' }} onClick={() => goTo(i)}>
                  {i > 0 ? ' / ' : ''}{p.name}
                </span>
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{ border: 'none', background: '#eee', padding: '6px 10px', borderRadius: 4, cursor: 'pointer' }}>Close</button>
        </div>

        <div style={{ padding: 12, overflow: 'auto', flex: 1 }}>
          {loading && <p>Loading…</p>}
          {error && <p style={{ color: 'red' }}>{error}</p>}
          {!loading && !error && (
            <div>
              <p style={{ marginBottom: 12, fontSize: 13, color: '#666' }}>Click on a folder to navigate, or click "Select this folder" to add it as a source.</p>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #eee' }}>
                    <th style={{ padding: 8 }}>Name</th>
                    <th style={{ padding: 8 }}>Type</th>
                    <th style={{ padding: 8 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.filter(item => item.mimeType === 'application/vnd.google-apps.folder').map(item => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f3f3f3' }}>
                      <td style={{ padding: 8 }}>
                        <span style={{ color: '#1976d2', cursor: 'pointer' }} onClick={() => enterFolder(item)}>📁 {item.name}</span>
                      </td>
                      <td style={{ padding: 8 }}>Folder</td>
                      <td style={{ padding: 8 }}>
                        <button
                          onClick={() => selectFolder(item)}
                          style={{ background: '#4285f4', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  ))}
                  {items.filter(item => item.mimeType === 'application/vnd.google-apps.folder').length === 0 && (
                    <tr><td colSpan="3" style={{ padding: 16, textAlign: 'center', color: '#999' }}>No folders in this location</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ padding: 12, borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 12, color: '#666' }}>Navigate to the folder you want to add</div>
          <button onClick={onClose} style={{ background: '#ccc', color: '#333', border: 'none', padding: '8px 12px', borderRadius: 4, cursor: 'pointer' }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
