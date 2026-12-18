export const MAX_BYTES = 5 * 1024 * 1024;

export type FileKind = "pdf" | "png" | "jpeg";

export type FileGateResult =
  | { ok: true; kind: FileKind }
  | { ok: false; reasonKey: "fileType" | "fileSize" | "fileMismatch" | "fileEmpty" };

const EXTENSIONS: Record<string, FileKind> = {
  pdf: "pdf",
  png: "png",
  jpg: "jpeg",
  jpeg: "jpeg",
};

/** Accepted MIME types per kind. Some browsers and older Windows report JPEGs as image/jpg or image/pjpeg. */
const MIME: Record<FileKind, readonly string[]> = {
  pdf: ["application/pdf"],
  png: ["image/png"],
  jpeg: ["image/jpeg", "image/jpg", "image/pjpeg"],
};

const MAGIC: Record<FileKind, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46, 0x2d],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  jpeg: [0xff, 0xd8, 0xff],
};

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

function startsWith(head: Uint8Array, magic: number[]): boolean {
  return head.length >= magic.length && magic.every((b, i) => head[i] === b);
}

export function checkFile(input: {
  name: string;
  type: string;
  size: number;
  head: Uint8Array;
}): FileGateResult {
  const kind = EXTENSIONS[extensionOf(input.name)];
  if (!kind) return { ok: false, reasonKey: "fileType" };
  if (input.size === 0) return { ok: false, reasonKey: "fileEmpty" };
  if (input.size > MAX_BYTES) return { ok: false, reasonKey: "fileSize" };
  if (input.type !== "" && !MIME[kind].includes(input.type.toLowerCase())) {
    return { ok: false, reasonKey: "fileMismatch" };
  }
  if (!startsWith(input.head, MAGIC[kind])) {
    return { ok: false, reasonKey: "fileMismatch" };
  }
  return { ok: true, kind };
}

export async function readHead(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, 16).arrayBuffer());
}
