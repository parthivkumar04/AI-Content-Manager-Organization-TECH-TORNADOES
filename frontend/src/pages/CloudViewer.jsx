import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

export default function CloudViewer() {
  const { id } = useParams(); // id = cloud source _id
  const [folder, setFolder] = useState(null);
  const [files, setFiles] = useState([]);
  const [preview, setPreview] = useState(null);
  const [showFullText, setShowFullText] = useState(false);

  useEffect(() => {
    const load = async () => {
      // Get cloud source info
      const userObj = JSON.parse(localStorage.getItem("user") || "{}");
      const userId = userObj._id || userObj.id || userObj.user_id;
      const response = await fetch(`http://localhost:5050/api/cloud/sources/${userId}`);
      const { sources } = await response.json();
      const found = (sources || []).find((s) => s._id === id);
      if (!found) {return;}
      setFolder(found);
      // Get all files from this folder
      const filesRes = await fetch(`http://localhost:5050/api/cloud/sources/${id}/files/all?folderId=${encodeURIComponent(found.folderId)}`);
      const { files } = await filesRes.json();
      setFiles(files || []);
    };
    load();
  }, [id]);

  const openFile = async (file) => {
    try {
    // Get file extension
    const ext = (file.name && file.name.includes("."))
      ? file.name.split(".").pop().toLowerCase()
      : "";

    let contentView = null;
    let textContent = null;

    // ✅ Image preview (for image mimeTypes)
    if (file.mimeType?.startsWith('image/')) {
      try {
        const res = await fetch(`http://localhost:5050/api/cloud/files/${folder._id}/${file.id}/content`);
        if (!res.ok) {throw new Error('Failed to load image');}
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        contentView = (
          <div style={{ display: "flex", justifyContent: "center" }}>
            <img
              src={blobUrl}
              alt={file.name}
              style={{ maxWidth: "80%", borderRadius: "8px" }}
              onError={() => alert('Failed to load image')}
            />
          </div>
        );
      } catch (err) {
        contentView = <p style={{ color: 'red' }}>Failed to load image: {err.message}</p>;
      }
    }

    // ✅ PDF preview
    else if (file.mimeType === 'application/pdf' || ext === "pdf") {
      try {
        const res = await fetch(`http://localhost:5050/api/cloud/files/${folder._id}/${file.id}/content`);
        if (!res.ok) {throw new Error('Failed to load PDF');}
        const blob = await res.blob();
        const pdfBlob = new Blob([blob], { type: "application/pdf" });
        const pdfUrl = URL.createObjectURL(pdfBlob);
        contentView = (
          <iframe
            src={pdfUrl}
            title={file.name}
            style={{
              width: "100%",
              height: "85vh",
              border: "none",
              borderRadius: "6px",
            }}
          />
        );
      } catch (err) {
        contentView = <p style={{ color: 'red' }}>Failed to load PDF: {err.message}</p>;
      }
    }

    // ✅ Text-like files preview (including Google Docs types)
    else if (
      file.mimeType?.includes('text') ||
      file.mimeType?.includes('document') ||
      ['txt', 'csv', 'json', 'md'].includes(ext)
    ) {
      try {
        const res = await fetch(`http://localhost:5050/api/cloud/files/${folder._id}/${file.id}/content`);
        if (!res.ok) {throw new Error('Failed to load content');}
        textContent = await res.text();
        contentView = (
          <div
            style={{
              background: "#fff",
              padding: "20px",
              fontFamily: "monospace",
              borderRadius: "6px",
              whiteSpace: "pre-wrap",
              overflowY: "auto",
              maxHeight: "80vh",
            }}
          >
            {textContent || "No content available."}
          </div>
        );
      } catch (err) {
        contentView = <p style={{ color: 'red' }}>Failed to load text: {err.message}</p>;
      }
    } else {
      contentView = <p>Preview not supported for this file type ({file.mimeType}).</p>;
    }

    const sizeKB = file.size ? (file.size / 1024).toFixed(2) : 'Unknown';
    const created = file.createdTime ? new Date(file.createdTime).toLocaleString() : 'Unknown';

    // ✅ Preview modal with metadata panel (matching LocalViewer)
    setPreview(
      <div
        style={{
          display: "flex",
          gap: "20px",
          alignItems: "flex-start",
          maxHeight: "90vh",
        }}
      >
        <div style={{ flex: 3, overflowY: "auto" }}>{contentView}</div>

        <div
          style={{
            flex: 1,
            background: "#f8f8f8",
            padding: "15px",
            borderRadius: "6px",
            overflowY: "auto",
            maxHeight: "85vh",
          }}
        >
          <h3 style={{ marginBottom: "0.5rem" }}>Metadata</h3>
          <p><b>Name:</b> {file.name}</p>
          <p><b>Type:</b> {file.mimeType}</p>
          <p><b>Size:</b> {sizeKB} KB</p>
          <p><b>Created:</b> {created}</p>
          <p><b>Source:</b> ☁️ {folder.folderName || folder.name}</p>

          {/* ✅ Extracted text section */}
          {textContent && (
            <div style={{ marginTop: "1rem" }}>
              <h4 style={{ fontWeight: 600, marginBottom: "0.5rem" }}>Extracted Text</h4>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                maxHeight: showFullText ? "400px" : "200px",
                overflowY: "auto",
                background: "#fff",
                padding: "10px",
                borderRadius: "6px",
                border: "1px solid #ddd",
                fontFamily: "inherit",
                fontSize: "0.9rem",
              }}
            >
              {textContent}
            </pre>
            {textContent && textContent.length > 300 && (
              <button
                onClick={() => setShowFullText((prev) => !prev)}
                style={{
                  marginTop: "8px",
                  background: "none",
                  border: "none",
                  color: "#007bff",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                }}
              >
                {showFullText ? "Show less ▲" : "View full text ▼"}
              </button>
            )}
          </div>
          )}

          {/* ✅ Action buttons */}
          <div style={{ marginTop: "1rem", display: "flex", gap: "10px", flexDirection: "column" }}>
            <button
              onClick={async () => {
                try {
                  const metaRes = await fetch(`http://localhost:5050/api/cloud/files/${folder._id}/${file.id}/metadata`);
                  const { metadata } = await metaRes.json();
                  const blob = new Blob([JSON.stringify(metadata, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${file.name}_metadata.json`;
                  a.click();
                } catch (err) {
                  alert('Failed to export metadata: ' + err.message);
                }
              }}
              style={{
                background: "#28a745",
                color: "white",
                border: "none",
                padding: "8px 12px",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Export Metadata
            </button>
            <button
              onClick={async () => {
                try {
                  const metaRes = await fetch(`http://localhost:5050/api/cloud/files/${folder._id}/${file.id}/metadata`);
                  const { metadata } = await metaRes.json();
                  if (metadata.webViewLink) {
                    navigator.clipboard.writeText(metadata.webViewLink);
                    alert('✅ Share link copied to clipboard!');
                  } else {
                    alert('No share link available for this file');
                  }
                } catch (err) {
                  alert('Failed to get share link: ' + err.message);
                }
              }}
              style={{
                background: "#007bff",
                color: "white",
                border: "none",
                padding: "8px 12px",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Copy Share Link
            </button>
          </div>
        </div>
      </div>
    );
    } catch (error) {
      console.error('Error opening file:', error);
      alert('Failed to open file: ' + error.message);
    }
  };

  if (!folder) {return <p>Folder not found.</p>;}

  return (
    <div>
      <h2>☁️ {folder.folderName || folder.name}</h2>
      <p>Provider: {folder.provider}</p>
      <div className="grid">
        {files.map((file) => (
          <div
            key={file.id}
            className="card"
            onClick={() => openFile(file)}
            style={{ cursor: "pointer" }}
          >
            <p>{file.name}</p>
          </div>
        ))}
      </div>

      {/* ✅ Preview modal (matching LocalViewer) */}
      {preview && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
          onClick={() => setPreview(null)}
        >
          <div
            style={{
              background: "#fff",
              padding: "20px",
              borderRadius: "8px",
              maxWidth: "95%",
              maxHeight: "95%",
              overflow: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {preview}
          </div>
        </div>
      )}
    </div>
  );
}
