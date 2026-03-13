import React, { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { getAllFolderHandles } from "../utils/fsStorage";

// --- HELPER FUNCTIONS ---

/** Triggers a browser download for the original file. */
const downloadFile = (file) => {
  const blobUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
};

/** Triggers a browser download for the file's extracted metadata. */
const downloadMetadata = (metadata, fileName) => {
  const dataStr = JSON.stringify(metadata, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  const baseName = fileName.includes(".")
    ? fileName.split(".").slice(0, -1).join(".")
    : fileName;
  link.download = `${baseName}_metadata.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
};

/** Helper to copy text to clipboard. */
const copyToClipboard = (text, onComplete) => {
  navigator.clipboard.writeText(text).then(
    () => {
      if (onComplete) {onComplete(true);}
    },
    (err) => {
      console.error("Failed to copy: ", err);
      if (onComplete) {onComplete(false);}
    }
  );
};

/** Uploads the file to backend (port 5050 assumed). */
const uploadFileForLink = async (file) => {
  const formData = new FormData();
  formData.append("sharedFile", file);
  formData.append("originalName", file.name);

  try {
    const response = await fetch("http://localhost:5050/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Upload failed with status ${response.status}`);
    }

    const data = await response.json();
    return `http://localhost:5050/api/share/${data.linkId}`;
  } catch (error) {
    console.error("Failed to create share link:", error);
    return null;
  }
};
// --- END HELPER FUNCTIONS ---

export default function LocalViewer() {
  const { id } = useParams();
  const [folder, setFolder] = useState(null);
  const [files, setFiles] = useState([]);

  const [previewData, setPreviewData] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewContent, setPreviewContent] = useState(null);

  const [showFullText, setShowFullText] = useState(false);
  const [showExportOptions, setShowExportOptions] = useState(false);

  // --- NEW STATES FOR LINK SHARING ---
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const [copiedShareLinkText, setCopiedShareLinkText] = useState("Copy Link");

  const dropdownRef = useRef(null);
  const shareButtonRef = useRef(null);

  // --- Handle outside click for dropdown ---
  useEffect(() => {
    if (!showExportOptions) {return;}
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        shareButtonRef.current &&
        !shareButtonRef.current.contains(event.target)
      ) {
        setShowExportOptions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showExportOptions]);

  // --- Load Folder & Files ---
  useEffect(() => {
    const load = async () => {
      const currentUser = localStorage.getItem("authUser") || "guest";
      const sources =
        JSON.parse(localStorage.getItem(`localSources_${currentUser}`)) || [];
      const found = sources.find((f) => f.id === id);
      if (!found) {return;}
      const handles = await getAllFolderHandles();
      const match = handles.find((h) => h.id === id);
      const handle = match?.handle;
      if (!handle) {return setFolder(found);}

      const fileList = [];
      for await (const entry of handle.values()) {
        if (entry.kind === "file" && !entry.name.startsWith(".DS_Store")) {
          fileList.push(entry);
        }
      }
      setFolder(found);
      setFiles(fileList);
    };
    load();
  }, [id]);

  // --- Open file & preview ---
  const openFile = async (entry) => {
    setShowExportOptions(false);
    setShowFullText(false);
    setPreviewData(null);
    setPreviewFile(null);
    setPreviewContent(null);
    setShareLink("");
    setIsCreatingLink(false);

    let data = null;
    try {
      const mod = await import("../utils/fileProcessor");
      if (mod && mod.extractFileData) {
        data = await mod.extractFileData(entry);
      }
    } catch (e) {
      console.warn("Dynamic import of fileProcessor failed:", e);
    }

    if (!data) {
      try {
        const file = await entry.getFile();
        const fileName = file.name || entry.name || "unknown";
        const ext = fileName.includes(".")
          ? fileName.split(".").pop().toLowerCase()
          : "";
        const type =
          file.type || (ext === "pdf" ? "application/pdf" : "unknown");
        const sizeKB = (file.size / 1024).toFixed(2);
        const created = file.lastModified
          ? new Date(file.lastModified).toLocaleString()
          : "Unknown";

        let text = "";
        if (type.includes("text") || ["txt", "csv", "json", "md"].includes(ext)) {
          try {
            text = await file.text();
          } catch {
            text = "";
          }
        }

        const visibleText =
          text && text.length > 500 ? text.slice(0, 500) + "..." : text;

        data = {
          name: fileName,
          type,
          sizeKB,
          created,
          language,
          textSnippet: visibleText,
          fullText: text,
          meta: {
            name: fileName,
            type,
            size: file.size,
            lastModified: file.lastModified,
          },
        };
      } catch (e) {
        console.error("Fallback file extraction failed", e);
        return;
      }
    }

    const file = await entry.getFile();
    const ext = file.name.includes(".")
      ? file.name.split(".").pop().toLowerCase()
      : "";
    const blobUrl = URL.createObjectURL(file);
    let contentView = null;

    if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) {
      contentView = (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <img
            src={blobUrl}
            alt={file.name}
            style={{ maxWidth: "80%", borderRadius: "8px" }}
          />
        </div>
      );
    } else if (ext === "pdf") {
      const pdfBlob = new Blob([await file.arrayBuffer()], {
        type: "application/pdf",
      });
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
    } else if (["txt", "csv", "json", "md"].includes(ext)) {
      const textFilePreviewStyle = {
        background: "#fdfdfd",
        border: "1px solid #eee",
        borderRadius: "8px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
        padding: "24px",
        fontFamily: "monospace",
        whiteSpace: "pre-wrap",
        overflowY: "auto",
        maxHeight: "80vh",
        minHeight: "40vh",
      };

      contentView = (
        <div style={{ padding: "10px" }}>
          <div style={textFilePreviewStyle}>
            {data.fullText || "No text extracted."}
          </div>
        </div>
      );
    } else {
      contentView = <p>Preview not supported for this file type.</p>;
    }

    setPreviewData(data);
    setPreviewFile(file);
    setPreviewContent(contentView);
  };

  const closeModal = () => {
    setPreviewData(null);
    setPreviewFile(null);
    setPreviewContent(null);
    setShowExportOptions(false);
    setShowFullText(false);
    setShareLink("");
  };

  const handleCreateShareLink = async () => {
    if (!previewFile) {return;}
    setIsCreatingLink(true);
    setShareLink("");
    setCopiedShareLinkText("Copy Link");

    const link = await uploadFileForLink(previewFile);
    setShareLink(link ? link : "Error: Could not create link.");
    setIsCreatingLink(false);
  };

  if (!folder) {return <p>Folder not found.</p>;}

  return (
    <div>
      <h2>{folder.name}</h2>
      <div className="grid">
        {files.map((entry, i) => (
          <div
            key={i}
            className="card"
            onClick={() => openFile(entry)}
            style={{ cursor: "pointer" }}
          >
            <p>{entry.name}</p>
          </div>
        ))}
      </div>

      {previewData && (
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
          onClick={closeModal}
        >
          <div
            style={{
              background: "#fff",
              padding: 20,
              borderRadius: 8,
              maxWidth: "95%",
              maxHeight: "95%",
              overflow: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                gap: 20,
                alignItems: "flex-start",
                maxHeight: "90vh",
              }}
            >
              <div style={{ flex: 3, overflowY: "auto" }}>
                {previewContent || <p>Loading content...</p>}
              </div>

              <div
                style={{
                  flex: 1,
                  background: "#f8f8f8",
                  padding: 15,
                  borderRadius: 6,
                  overflowY: "auto",
                  maxHeight: "85vh",
                  minWidth: "250px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "0.5rem",
                    borderBottom: "1px solid #ddd",
                    paddingBottom: "10px",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <h3 style={{ margin: 0 }}>Metadata</h3>

                  {/* --- SHARE / EXPORT OPTIONS --- */}
                  <div style={{ position: "relative" }}>
                    <button
                      ref={shareButtonRef}
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowExportOptions(!showExportOptions);
                        setShareLink("");
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: "5px",
                        borderRadius: "50%",
                        cursor: "pointer",
                        fontSize: "1.2rem",
                        color: "#555",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "30px",
                        height: "30px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                        backgroundColor: "#fff",
                      }}
                      title="Share/Export Options"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="feather feather-share"
                      >
                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
                        <polyline points="16 6 12 2 8 6"></polyline>
                        <line x1="12" y1="2" x2="12" y2="15"></line>
                      </svg>
                    </button>

                    {showExportOptions && (
                      <div
                        ref={dropdownRef}
                        style={{
                          position: "absolute",
                          top: "100%",
                          right: 0,
                          backgroundColor: "#fff",
                          border: "1px solid #eee",
                          borderRadius: "6px",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                          padding: "10px",
                          zIndex: 10,
                          minWidth: "160px",
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => {
                            downloadMetadata(previewData, previewFile.name);
                            setShowExportOptions(false);
                          }}
                          style={{
                            background: "#007bff",
                            border: "none",
                            padding: "8px 12px",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "0.9rem",
                            fontWeight: "500",
                            color: "#fff",
                            textAlign: "left",
                          }}
                        >
                          Export Metadata
                        </button>
                        <button
                          onClick={() => {
                            downloadFile(previewFile);
                            setShowExportOptions(false);
                          }}
                          style={{
                            background: "#28a745",
                            border: "none",
                            padding: "8px 12px",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "0.9rem",
                            fontWeight: "500",
                            color: "#fff",
                            textAlign: "left",
                          }}
                        >
                          Download File
                        </button>

                        <hr
                          style={{
                            border: "none",
                            borderTop: "1px solid #eee",
                            margin: "4px 0",
                          }}
                        />

                        {/* --- CREATE SHARE LINK --- */}
                        <button
                          onClick={handleCreateShareLink}
                          disabled={isCreatingLink}
                          style={{
                            background: "#17a2b8",
                            border: "none",
                            padding: "8px 12px",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "0.9rem",
                            fontWeight: "500",
                            color: "#fff",
                            textAlign: "left",
                            opacity: isCreatingLink ? 0.7 : 1,
                          }}
                        >
                          {isCreatingLink
                            ? "Creating Link..."
                            : "Create Share Link"}
                        </button>

                        {/* Display generated link */}
                        {shareLink && !shareLink.startsWith("Error:") && (
                          <div
                            style={{
                              display: "flex",
                              gap: "5px",
                              marginTop: "5px",
                            }}
                          >
                            <input
                              type="text"
                              readOnly
                              value={shareLink}
                              style={{
                                flex: 1,
                                fontSize: "0.8rem",
                                padding: "4px",
                                border: "1px solid #ccc",
                                borderRadius: "4px",
                              }}
                              onFocus={(e) => e.target.select()}
                            />
                            <button
                              onClick={() =>
                                copyToClipboard(shareLink, (success) => {
                                  if (success) {
                                    setCopiedShareLinkText("Copied!");
                                    setTimeout(
                                      () =>
                                        setCopiedShareLinkText("Copy Link"),
                                      2000
                                    );
                                  }
                                })
                              }
                              style={{
                                fontSize: "0.8rem",
                                padding: "4px 8px",
                              }}
                            >
                              {copiedShareLinkText}
                            </button>
                          </div>
                        )}
                        {shareLink &&
                          shareLink.startsWith("Error:") && (
                            <p
                              style={{
                                fontSize: "0.8rem",
                                color: "red",
                                margin: "5px 0 0 0",
                              }}
                            >
                              {shareLink}
                            </p>
                          )}
                      </div>
                    )}
                  </div>
                </div>

                {/* --- METADATA DETAILS --- */}
                <p>
                  <b>Name:</b> {previewData.name}
                </p>
                <p>
                  <b>Type:</b> {previewData.type}
                </p>
                <p>
                  <b>Size:</b> {previewData.sizeKB} KB
                </p>
                <p>
                  <b>Created:</b> {previewData.created}
                </p>
                <p>
                  <b>Language:</b> {previewData.language || "Unknown"}
                </p>

                {/* --- EXTRACTED TEXT SECTION --- */}
                <div style={{ marginTop: "1rem" }}>
                  <h4 style={{ fontWeight: 600, marginBottom: "0.5rem" }}>
                    Extracted Text
                  </h4>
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
                    {previewData.textSnippet || "No text extracted."}
                  </pre>
                  {previewData.textSnippet &&
                    previewData.textSnippet.length > 300 && (
                      <button
                        onClick={() =>
                          setShowFullText((prev) => !prev)
                        }
                        style={{
                          marginTop: 8,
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
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
