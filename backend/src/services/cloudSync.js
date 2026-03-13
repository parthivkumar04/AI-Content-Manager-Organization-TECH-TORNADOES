import CloudSource from '../models/CloudSource.js';
import CloudFile from '../models/CloudFile.js';
import { getAllFilesRecursive } from './googleDrive.js';

function pickComparableFields(file) {
    return {
        name: file.name,
        mimeType: file.mimeType,
        size: Number(file.size || 0),
        modifiedTime: new Date(file.modifiedTime || file.createdTime || Date.now()).toISOString(),
        md5Checksum: file.md5Checksum || null,
        webViewLink: file.webViewLink || null,
    };
}

export async function snapshotSync(sourceId, options = {}) {
    const { limit = 2000, recursive = true, driveListFn } = options;

    const source = await CloudSource.findById(sourceId);
    if (!source) {throw new Error('Source not found');}

    const provider = source.provider || 'google_drive';

    // 1) List files from provider (allow injected override for testing)
    let files = [];
    if (driveListFn) {
        files = await driveListFn({ source, limit, recursive });
    } else if (provider === 'google_drive') {
        files = await getAllFilesRecursive(
            source.accessToken,
            source.refreshToken,
            source.folderId || 'root',
            limit
        );
    } else {
        throw new Error(`Unsupported provider: ${provider}`);
    }

    // Map current snapshot by fileId
    const currentById = new Map();
    for (const f of files) {
        // Skip folders in snapshot collection
        if (f.mimeType === 'application/vnd.google-apps.folder') {continue;}
        currentById.set(f.id, f);
    }

    // 2) Load existing snapshot
    const existing = await CloudFile.find({ sourceId: source._id });
    const existingById = new Map(existing.map((e) => [e.fileId, e]));

    const toInsert = [];
    const toUpdate = [];
    const now = new Date();

    // 3) Detect new and updated
    for (const [id, file] of currentById.entries()) {
        const meta = pickComparableFields(file);
        const existingDoc = existingById.get(id);

        if (!existingDoc) {
            toInsert.push({
                sourceId: source._id,
                provider,
                fileId: id,
                name: meta.name,
                mimeType: meta.mimeType,
                size: meta.size,
                modifiedTime: new Date(meta.modifiedTime),
                md5Checksum: meta.md5Checksum,
                webViewLink: meta.webViewLink,
                parents: file.parents || [],
                deleted: false,
            });
            continue;
        }

        // If any comparable field changed, update
        const changed = (
            existingDoc.name !== meta.name ||
            existingDoc.mimeType !== meta.mimeType ||
            Number(existingDoc.size || 0) !== meta.size ||
            new Date(existingDoc.modifiedTime).toISOString() !== meta.modifiedTime ||
            (existingDoc.md5Checksum || null) !== meta.md5Checksum ||
            (existingDoc.webViewLink || null) !== meta.webViewLink ||
            existingDoc.deleted === true
        );

        if (changed) {
            toUpdate.push({
                id: existingDoc._id, update: {
                    name: meta.name,
                    mimeType: meta.mimeType,
                    size: meta.size,
                    modifiedTime: new Date(meta.modifiedTime),
                    md5Checksum: meta.md5Checksum,
                    webViewLink: meta.webViewLink,
                    parents: file.parents || existingDoc.parents || [],
                    deleted: false,
                    deletedAt: undefined,
                }
            });
        }
    }

    // 4) Detect deleted (present in DB, not in current set)
    const toMarkDeleted = [];
    for (const doc of existing) {
        if (!currentById.has(doc.fileId) && doc.deleted !== true) {
            toMarkDeleted.push(doc._id);
        }
    }

    // 5) Apply changes
    let inserted = 0;
    let updated = 0;
    let deleted = 0;

    if (toInsert.length) {
        const res = await CloudFile.insertMany(toInsert, { ordered: false });
        inserted = res.length;
    }

    for (const u of toUpdate) {
        const res = await CloudFile.findByIdAndUpdate(u.id, u.update, { new: true });
        if (res) {updated += 1;}
    }

    if (toMarkDeleted.length) {
        const res = await CloudFile.updateMany({ _id: { $in: toMarkDeleted } }, { deleted: true, deletedAt: now });
        deleted = res.modifiedCount || 0;
    }

    // 6) Update source
    source.lastSyncAt = now;
    await source.save();

    return {
        success: true,
        sourceId: String(source._id),
        counts: { inserted, updated, deleted },
        totals: {
            current: currentById.size,
            existing: existing.length,
            stored: await CloudFile.countDocuments({ sourceId: source._id }),
        },
        lastSyncAt: now,
    };
}
