/**
 * @jest-environment jsdom
 */


// Provide a lightweight mock for the 'idb' package used by the module under test.
// This in-memory mock implements just enough of the idb API used in `fsStorage`.
jest.mock("idb", () => {
  // single in-memory store per DB name
  const dbStores = new Map();

  function ensureStore(dbName) {
    if (!dbStores.has(dbName)) dbStores.set(dbName, new Map());
    return dbStores.get(dbName);
  }

  return {
    openDB: async (dbName, version, { upgrade } = {}) => {
      const store = ensureStore(dbName);

      // Very small fake DB object
      return {
        put: async (_storeName, value, key) => {
          store.set(key, value);
        },
        delete: async (_storeName, key) => {
          store.delete(key);
        },
        transaction: (_storeName, _mode) => {
          const keys = Array.from(store.keys());
          let idx = 0;

          return {
            objectStore: () => ({
              openCursor: async () => {
                if (idx >= keys.length) return null;
                const key = keys[idx++];
                return {
                  key,
                  value: store.get(key),
                  continue: async () => {
                    if (idx >= keys.length) return null;
                    const nextKey = keys[idx++];
                    return { key: nextKey, value: store.get(nextKey), continue: async () => null };
                  },
                };
              },
            }),
            done: Promise.resolve(),
          };
        },
      };
    },
  };
});

import {
  saveFolderHandle,
  getAllFolderHandles,
  deleteFolderHandle,
} from "../utils/fsStorage";

describe("fsStorage utilities", () => {
  beforeEach(() => {
    // clear the mocked idb store by re-importing the module (simple approach)
    // localStorage used by fsStorage should be cleared between tests
    localStorage.clear();
  });

  test("saveFolderHandle and getAllFolderHandles work", async () => {
    const mockHandle = { name: "MockFolder" };
    await saveFolderHandle("id1", mockHandle);

    const result = await getAllFolderHandles();
    expect(result[0].id).toBe("id1");
    expect(result[0].handle.name).toBe("MockFolder");
  });

  test("deleteFolderHandle removes an entry", async () => {
    const mockHandle = { name: "TempFolder" };
    await saveFolderHandle("temp", mockHandle);
    await deleteFolderHandle("temp");

    const result = await getAllFolderHandles();
    expect(result.find((h) => h.id === "temp")).toBeUndefined();
  });
});
