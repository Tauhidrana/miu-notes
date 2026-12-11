/**
 * Client-side note file upload.
 *
 * The file never travels through a Vercel function. The browser uploads it
 * straight to Supabase Storage using the signed-in admin's own access token,
 * and Storage RLS decides whether the write is allowed. This keeps uploads
 * off the 4.5 MB serverless request limit and off the 1 MB server-action
 * body limit entirely, so a 50 MB PDF behaves exactly like a 50 KB one.
 *
 * The upload is split into three steps so each failure has its own message:
 *
 *   1. `uploadNoteFile`     — PUT the bytes to Storage, reporting progress.
 *   2. `saveNote`           — a small server action writes the database row.
 *   3. `removeUploadedFile` — rolls the object back when step 2 fails.
 *
 * Every step is cancellable through an `AbortSignal`, and each step can be
 * retried on its own.
 */

import {
  createClientBrowser,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from "@/lib/supabase/client";
import {
  ALLOWED_MIME_TYPES,
  FILE_ACCEPT_ATTR,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/constants";

/** Bucket that holds the note files. */
export const NOTES_BUCKET = "notes";

/** Progress of a running upload. */
export type UploadProgress = {
  /** Bytes transferred so far. */
  loaded: number;
  /** Total bytes to transfer. */
  total: number;
  /** Percentage between 0 and 100. */
  percent: number;
};

/** A failure the admin can act on. */
export class UploadError extends Error {
  /** Machine-readable reason, used to pick the wording of the message. */
  readonly reason:
    | "too-large"
    | "unsupported-type"
    | "not-authorised"
    | "session-expired"
    | "network"
    | "cancelled"
    | "storage"
    | "unknown";

  constructor(reason: UploadError["reason"], message: string) {
    super(message);
    this.name = "UploadError";
    this.reason = reason;
  }
}

/**
 * Turns a raw failure into an `UploadError` with a message the admin can act
 * on, instead of the generic "Something went wrong".
 */
function describeFailure(error: unknown): UploadError {
  if (error instanceof UploadError) return error;

  const raw =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message: unknown }).message)
      : error instanceof Error
        ? error.message
        : String(error ?? "Unknown error");

  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status: unknown }).status)
      : undefined;
  if (status === 401 || /jwt|token|expired|not authenticated/i.test(raw)) {
    return new UploadError(
      "session-expired",
      "Your admin session has expired. Please sign in again and retry the upload.",
    );
  }

  if (
    status === 403 ||
    /not allowed|permission|row-level security|rls/i.test(raw)
  ) {
    return new UploadError(
      "not-authorised",
      "You are not allowed to upload files. Only administrators can add notes.",
    );
  }

  if (
    /exceeded the maximum allowed|exceeds the maximum|too large|413/i.test(
      raw,
    )
  ) {
    return new UploadError(
      "too-large",
      `This file is larger than the ${Math.floor(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`,
    );
  }

  if (/mime|content type|file type/i.test(raw)) {
    return new UploadError(
      "unsupported-type",
      "This file type is not supported. Upload a PDF, DOCX, PPTX, PNG or JPG.",
    );
  }

  if (/failed to fetch|networkerror|load failed|network/i.test(raw)) {
    return new UploadError(
      "network",
      "The connection dropped while uploading. Check your network and try again.",
    );
  }

  if (/timeout|ETIMEDOUT/i.test(raw)) {
    return new UploadError(
      "network",
      "The upload timed out. Check your connection and try again.",
    );
  }

  return new UploadError(
    "unknown",
    raw || "The upload failed. Please try again.",
  );
}

/**
 * Builds a safe, unique storage path for a note file.
 *
 * The original name can contain spaces, Bengali characters or other symbols
 * that are awkward in a storage key, so the path is slugified down to
 * `[a-z0-9._-]` and prefixed with a random id that guarantees uniqueness.
 * The untouched original name is stored in the database instead.
 */
export function buildStoragePath(originalName: string): string {
  const dot = originalName.lastIndexOf(".");
  const base = dot > 0 ? originalName.slice(0, dot) : originalName;
  const ext = dot > 0 ? originalName.slice(dot + 1).toLowerCase() : "";

  const slug = base
    .normalize("NFKD")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 60);

  // The slug is only for readability; the uuid guarantees uniqueness even
  // when two admins upload files with the same name at the same time.
  const unique = crypto.randomUUID();
  const safeExt = /^[a-z0-9]{1,8}$/.test(ext) ? ext : "bin";
  const readable = slug ? `${slug}.${safeExt}` : `file.${safeExt}`;

  return `${unique}-${readable}`;
}

/**
 * Checks a file against the size and type rules before anything is sent.
 *
 * The same rules are enforced by the Storage bucket, but checking here means
 * the admin finds out immediately instead of after a long transfer, and the
 * message can name the actual problem.
 */
export function validateFile(file: File): UploadError | null {
  if (file.size === 0) {
    return new UploadError("unsupported-type", "This file is empty.");
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return new UploadError(
      "too-large",
      `This file is larger than the ${Math.floor(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`,
    );
  }

  const type = (file.type || "").toLowerCase();
  const extension = file.name.slice(file.name.lastIndexOf(".") + 1).toLowerCase();

  // Some browsers report an empty MIME type for a file dragged in from the
  // desktop, so the extension is used as a fallback in that case.
  const allowedType = (ALLOWED_MIME_TYPES as readonly string[]).includes(type);
  const allowedExtension = FILE_ACCEPT_ATTR.split(",").includes(`.${extension}`);

  if (!allowedType && !(type === "" && allowedExtension)) {
    return new UploadError(
      "unsupported-type",
      `“${file.name}” is not a supported file type. Upload a PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, PNG, JPG or WEBP.`,
    );
  }

  return null;
}

/**
 * Uploads a file to Supabase Storage straight from the browser.
 *
 * @param file      the file to upload
 * @param path      the storage path produced by `buildStoragePath`
 * @param onProgress called with the transfer progress
 * @param signal    aborts the upload when signalled
 */
export async function uploadNoteFile(
  file: File,
  path: string,
  onProgress?: (progress: UploadProgress) => void,
  signal?: AbortSignal,
): Promise<void> {
  const invalid = validateFile(file);
  if (invalid) {
    throw invalid;
  }

  const supabase = createClientBrowser();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new UploadError(
      "session-expired",
      "Your admin session has expired. Please sign in again and retry the upload.",
    );
  }

  onProgress?.({ loaded: 0, total: file.size, percent: 0 });

  // The upload uses XMLHttpRequest rather than `supabase.storage.upload`
  // because it is the only way to get both real progress events and a
  // working abort. The Storage API wraps XHR but does not expose it, so a
  // cancel button would have no way to stop the transfer.
  const url = `${SUPABASE_URL}/storage/v1/object/${NOTES_BUCKET}/${path}`;

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.open("POST", url, true);
    request.setRequestHeader("authorization", `Bearer ${session.access_token}`);
    request.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    request.setRequestHeader("content-type", file.type || "application/octet-stream");
    request.setRequestHeader("x-upsert", "false");
    request.setRequestHeader("cache-control", "3600");

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.({
        loaded: event.loaded,
        total: event.total,
        percent: Math.round((event.loaded / event.total) * 100),
      });
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
        return;
      }

      let message = request.responseText || `HTTP ${request.status}`;
      try {
        const body = JSON.parse(request.responseText);
        message = body.message ?? body.error ?? body.msg ?? message;
      } catch {
        // The body was not JSON — the raw text is the best message.
      }

      reject(describeFailure({ status: request.status, message }));
    };

    request.onerror = () => {
      reject(
        new UploadError(
          "network",
          "The connection dropped while uploading. Check your network and try again.",
        ),
      );
    };

    request.ontimeout = () => {
      reject(
        new UploadError(
          "network",
          "The upload timed out. Check your connection and try again.",
        ),
      );
    };

    // Cancelling the upload stops the transfer immediately.
    const abort = () => {
      request.abort();
      reject(
        new UploadError("cancelled", "The upload was cancelled."),
      );
    };

    if (signal) {
      if (signal.aborted) {
        abort();
        return;
      }
      signal.addEventListener("abort", abort, { once: true });
    }

    request.send(file);
  });

  onProgress?.({ loaded: file.size, total: file.size, percent: 100 });
}

/**
 * Deletes an uploaded object after the database step failed.
 *
 * Failures here are swallowed on purpose: the object is already orphaned and
 * a cleanup sweep will pick it up, and surfacing the cleanup error would hide
 * the original failure the admin needs to see.
 */
export async function removeUploadedFile(path: string): Promise<void> {
  try {
    const supabase = createClientBrowser();
    await supabase.storage.from(NOTES_BUCKET).remove([path]);
  } catch {
    // Best-effort cleanup.
  }
}
