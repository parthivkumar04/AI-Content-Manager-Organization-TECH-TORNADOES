import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/drive.readonly"];

/* ============================================================
   1) Base OAuth2 Client
============================================================ */
export function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    "http://localhost:5050/api/cloud/google/callback";

  if (!clientId || !clientSecret) {
    throw new Error(
      "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment"
    );
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/* ============================================================
   2) OAuth2 convenience wrappers
============================================================ */

// Generate Google OAuth URL
export function getAuthUrl() {
  const oauth2Client = getOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
  });
}

// Exchange temporary code for tokens
export async function getTokensFromCode(code) {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);
  return tokens;
}

/* ============================================================
   3) Token refresh wrapper (MOST IMPORTANT FIX)
============================================================ */

export async function getClientWithRefresh(accessToken, refreshToken) {
  const oauth2Client = getOAuth2Client();

  // Set both — access may be expired, refresh is long-lived
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  try {
    // This automatically refreshes tokens
    const result = await oauth2Client.getAccessToken();
    const newToken =
      result?.token || (typeof result === "string" ? result : null);

    // Apply refreshed token
    if (newToken) {
      oauth2Client.setCredentials({
        access_token: newToken,
        refresh_token: refreshToken,
      });
      return { client: oauth2Client, refreshedToken: newToken };
    }
  } catch (err) {
    console.warn("⚠️ Token refresh failed:", err.message);
  }

  // return old token if refresh fails
  return { client: oauth2Client, refreshedToken: null };
}

/* ============================================================
   4) Helpers: Stream utilities
============================================================ */
function streamToString(stream) {
  return new Promise((resolve, reject) => {
    let data = "";
    stream.on("data", (chunk) => (data += chunk));
    stream.on("end", () => resolve(data));
    stream.on("error", reject);
  });
}

function streamToBuffer(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on("data", (c) => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

/* ============================================================
   5) List files (with pagination fix)
============================================================ */

export async function listDriveFiles(accessToken, refreshToken, folderId="root") {
  const { client } = await getClientWithRefresh(accessToken, refreshToken);
  const drive = google.drive({ version: "v3", auth: client });

  const files = [];
  let pageToken = undefined;

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed=false`,
      fields:
        "nextPageToken, files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink)",
      pageSize: 1000,
      pageToken,
    });

    files.push(...(res.data.files || []));
    pageToken = res.data.nextPageToken;
  } while (pageToken);

  return files;
}

/* ============================================================
   6) Read file content (text or binary)
============================================================ */

export async function getFileContent(accessToken, refreshToken, fileId) {
  const { client } = await getClientWithRefresh(accessToken, refreshToken);
  const drive = google.drive({ version: "v3", auth: client });

  // Fetch metadata first
  const meta = await drive.files.get({
    fileId,
    fields: "id, name, mimeType",
  });

  const mime = meta.data.mimeType || "";

  // For Google Docs — use export
  if (mime.startsWith("application/vnd.google-apps.")) {
    let exportMime = "text/plain";

    if (mime === "application/vnd.google-apps.spreadsheet") {
      exportMime = "text/csv";
    }

    const exportRes = await drive.files.export(
      { fileId, mimeType: exportMime },
      { responseType: "stream" }
    );

    return await streamToString(exportRes.data);
  }

  // Regular files (PDF, TXT, MD, etc.)
  const response = await drive.files.get(
    { fileId, alt: "media" },
    { responseType: "stream" }
  );

  const buff = await streamToBuffer(response.data);

  // Try to convert to string if text
  if (
    mime.startsWith("text/") ||
    /json|csv|xml|markdown|md|text|plain/i.test(mime)
  ) {
    return buff.toString("utf8");
  }

  return buff; // return binary for non-text
}

/* ============================================================
   7) File metadata
============================================================ */

export async function getFileMetadata(accessToken, refreshToken, fileId) {
  const { client } = await getClientWithRefresh(accessToken, refreshToken);
  const drive = google.drive({ version: "v3", auth: client });

  const res = await drive.files.get({
    fileId,
    fields:
      "id,name,mimeType,size,createdTime,modifiedTime,webViewLink,parents",
  });

  return res.data;
}

/* ============================================================
   8) Recursive folder listing (with pagination)
============================================================ */

export async function getAllFilesRecursive(
  accessToken,
  refreshToken,
  folderId = "root",
  maxFiles = null
) {
  const { client } = await getClientWithRefresh(accessToken, refreshToken);
  const drive = google.drive({ version: "v3", auth: client });

  const allFiles = [];
  let shouldStop = false;

  async function listFolder(id) {
    if (shouldStop) {return;}
    
    let pageToken = undefined;

    do {
      if (shouldStop) {break;}
      
      const res = await drive.files.list({
        q: `'${id}' in parents and trashed=false`,
        fields:
          "nextPageToken, files(id,name,mimeType,size,createdTime,modifiedTime,webViewLink)",
        pageSize: maxFiles ? Math.min(100, maxFiles - allFiles.length) : 1000,
        pageToken,
      });

      const files = res.data.files || [];
      for (const f of files) {
        if (shouldStop) {break;}
        
        if (f.mimeType === "application/vnd.google-apps.folder") {
          await listFolder(f.id);
        } else {
          allFiles.push(f);
          if (maxFiles && allFiles.length >= maxFiles) {
            shouldStop = true;
            break;
          }
        }
      }

      pageToken = res.data.nextPageToken;
    } while (pageToken && !shouldStop);
  }

  await listFolder(folderId);
  return allFiles;
}

/* ============================================================
   9) Count files recursively
============================================================ */

export async function countFilesInFolder(
  accessToken,
  refreshToken,
  folderId = "root"
) {
  const files = await getAllFilesRecursive(
    accessToken,
    refreshToken,
    folderId
  );
  return files.length;
}
