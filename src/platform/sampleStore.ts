import type { capture } from "./camera";

export type Sample = Awaited<ReturnType<typeof capture>> & {
  orientation: string;
  savedAt: string;
};

// Disposable diagnostic slot isolated from the future roll database.
export async function sampleStore(operation: "read" | "delete" | Sample) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("rolla-camera-test", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("samples");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<Sample | undefined>((resolve, reject) => {
      const tx = db.transaction(
        "samples",
        operation === "read" ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("samples");
      let result: Sample | undefined;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      if (operation === "read") {
        const request = store.get("last");
        request.onsuccess = () => {
          result = request.result;
        };
      } else if (operation === "delete") store.delete("last");
      else {
        store.add(operation, "last");
        result = operation;
      }
    });
  } finally {
    db.close();
  }
}
