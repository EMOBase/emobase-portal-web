import { ALLOWED_UPLOAD_FILE_TYPES } from "./FileCardBase";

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

  if (!/\.(gz|gzip)$/i.test(selectedFile.name)) {
    return "Only .gz or .gzip files are accepted";
  }

  return null;
}
