import { ALLOWED_UPLOAD_FILE_TYPES } from "./FileCardBase";

export const isGzipFile = (file: File) => /\.(gz|gzip)$/i.test(file.name);

export const isBundleArchive = (file: File) =>
  /\.(zip|tar\.gz)$/i.test(file.name);

/**
 * Validates a file picked or dropped onto a card. Returns an error message, or
 * null when the file can be uploaded for the given card file type.
 */
export function validateUploadFile(
  fileType: string,
  selectedFile: File,
): string | null {
  if (!ALLOWED_UPLOAD_FILE_TYPES.has(fileType)) {
    return `Unsupported upload type: ${fileType}`;
  }

  if (!isGzipFile(selectedFile)) {
    return "Only .gz or .gzip files are accepted";
  }

  return null;
}
