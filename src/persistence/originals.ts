export interface Files {
  write(id: string, blob: Blob): Promise<void>;
  read(id: string): Promise<Blob | undefined>;
  remove(id: string): Promise<void>;
}

export async function openFiles(): Promise<Files | undefined> {
  if (
    !globalThis.navigator?.locks ||
    !navigator.storage?.getDirectory ||
    typeof FileSystemFileHandle === "undefined" ||
    typeof FileSystemFileHandle.prototype.createWritable !== "function"
  )
    return;
  try {
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle("rolla-originals", {
      create: true,
    });
    return {
      async write(id, blob) {
        const file = await directory.getFileHandle(id, { create: true });
        const writer = await file.createWritable();
        try {
          await writer.write(blob);
          await writer.close();
        } catch (error) {
          await writer.abort().catch(() => undefined);
          throw error;
        }
      },
      async read(id) {
        try {
          return await (await directory.getFileHandle(id)).getFile();
        } catch (error) {
          if (error instanceof DOMException && error.name === "NotFoundError")
            return;
          throw error;
        }
      },
      remove(id) {
        return directory.removeEntry(id);
      },
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "QuotaExceededError")
      throw error;
    return;
  }
}

export async function checksum(blob: Blob) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await blob.arrayBuffer(),
  );
  return Array.from(new Uint8Array(digest), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
