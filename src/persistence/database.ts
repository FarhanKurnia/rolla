import Dexie, { type Table } from "dexie";
import type { Result } from "../rendering/render";
import type { Roll } from "../domain/roll";

export interface Source {
  blob: Blob;
  width: number;
  height: number;
  capturedAt: number;
  orientation: string;
  crop: { x: number; y: number; width: number; height: number };
  device: Record<string, number | string | boolean>;
  simulation: Record<string, number | string | boolean>;
}
export interface Frame extends Omit<Source, "blob"> {
  operation: string;
  rollId: string;
  number: number;
  original: string;
  status: "captured";
  originalRemovedAt?: number;
  deletedAt?: number;
}
export interface Asset {
  id: string;
  store: "opfs" | "indexeddb";
  mime: string;
  size: number;
  checksum: string;
  createdAt: number;
}
export interface Intent {
  rollId: string;
  revision: number;
  frame: Frame;
  asset: Asset;
}

export interface Print extends Result {
  verified?: boolean;
  rollId: string;
  number: number;
  imageDigest: string;
  thumbnailDigest: string;
  createdAt: number;
}
export class RollDatabase extends Dexie {
  removals!: Table<{ id: string }, string>;
  settings!: Table<{ key: "onboarding"; acknowledged: boolean }, string>;
  prints!: Table<Print, [string, number]>;
  rolls!: Table<Roll, string>;
  frames!: Table<Frame, string>;
  assets!: Table<Asset, string>;
  blobs!: Table<{ id: string; blob: Blob }, string>;
  pending!: Table<Intent, string>;
  constructor(name = "rolla-library") {
    super(name);
    this.version(1).stores({
      rolls: "id,&number",
      frames: "operation,&[rollId+number],&original",
      assets: "id",
      blobs: "id",
    });
    this.version(2)
      .stores({ pending: "rollId,&frame.operation" })
      .upgrade(async (tx) => {
        await tx
          .table("rolls")
          .toCollection()
          .modify((roll) => {
            roll.revision ??= 0;
          });
      });
    this.version(3).stores({ settings: "key" });
    this.version(4).stores({ prints: "[rollId+number],rollId" });
    this.version(5).stores({ removals: "id" });
  }
}
