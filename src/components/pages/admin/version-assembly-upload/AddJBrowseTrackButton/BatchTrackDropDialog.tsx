import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { CloudUpload, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatBytes } from "@/utils/format";

export type BatchTrackDropConfirmRow = {
  file: File;
  trackName: string;
  category?: string;
  selectInDefaultSession: boolean;
  textIndex: boolean;
};

type Row = {
  id: string;
  file: File;
  trackName: string;
  category: string;
  selectInDefaultSession: boolean;
  textIndex: boolean;
};

type RowErrors = {
  trackName?: string;
};

export function BatchTrackDropDialog({
  open,
  onOpenChange,
  files,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  files: File[];
  onConfirm?: (rows: BatchTrackDropConfirmRow[]) => void;
}) {
  const [rows, setRows] = React.useState<Row[]>(() =>
    files.map((file, index) => ({
      id: `row-${index}`,
      file,
      trackName: "",
      category: "",
      selectInDefaultSession: false,
      textIndex: false,
    })),
  );
  const [errors, setErrors] = React.useState<Record<string, RowErrors>>({});

  function updateRow(id: string, patch: Partial<Row>) {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
    setErrors((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function handleRemove(id: string) {
    const next = rows.filter((row) => row.id !== id);
    if (next.length === 0) {
      onOpenChange(false);
      return;
    }
    setRows(next);
    setErrors((prev) => {
      const nextErrors = { ...prev };
      delete nextErrors[id];
      return nextErrors;
    });
  }

  function handleConfirm() {
    const nextErrors: Record<string, RowErrors> = {};
    for (const row of rows) {
      const rowErrors: RowErrors = {};
      if (!row.trackName.trim()) {
        rowErrors.trackName = "Track name is required";
      }
      if (Object.keys(rowErrors).length > 0) {
        nextErrors[row.id] = rowErrors;
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onConfirm?.(
      rows.map((row) => ({
        file: row.file,
        trackName: row.trackName.trim(),
        category: row.category.trim() || undefined,
        selectInDefaultSession: row.selectInDefaultSession,
        textIndex: row.textIndex,
      })),
    );
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl">
        <DialogHeader>
          <DialogTitle>Add JBrowse2 Tracks</DialogTitle>
          <DialogDescription>
            Fill in the metadata for each dropped track file. Each file is
            uploaded as a separate track.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex min-h-0 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[48rem] text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2.5">
                    File
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Track Name
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Category
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center">
                    Default Session
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center">
                    Search Index
                  </th>
                  <th scope="col" className="w-10 px-3 py-2.5">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const rowError = errors[row.id]?.trackName;
                  const nameId = `batch-track-name-${row.id}`;
                  const categoryId = `batch-track-category-${row.id}`;
                  const errorId = `${nameId}-error`;
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="max-w-[15rem] px-3 py-3">
                        <p
                          className="truncate font-medium text-slate-800"
                          title={row.file.name}
                        >
                          {row.file.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {formatBytes(row.file.size)}
                        </p>
                      </td>
                      <td className="min-w-[12rem] px-3 py-3">
                        <Input
                          id={nameId}
                          value={row.trackName}
                          onChange={(event) =>
                            updateRow(row.id, {
                              trackName: event.target.value,
                            })
                          }
                          placeholder="e.g., Coverage track"
                          aria-label={`Track name for ${row.file.name}`}
                          aria-invalid={Boolean(rowError)}
                          aria-describedby={rowError ? errorId : undefined}
                        />
                        {rowError ? (
                          <p
                            id={errorId}
                            className="mt-1 text-xs text-destructive"
                          >
                            {rowError}
                          </p>
                        ) : null}
                      </td>
                      <td className="min-w-[11rem] px-3 py-3">
                        <Input
                          id={categoryId}
                          value={row.category}
                          onChange={(event) =>
                            updateRow(row.id, {
                              category: event.target.value,
                            })
                          }
                          placeholder="e.g., Functional annotation"
                          aria-label={`Category for ${row.file.name}`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex h-10 items-center justify-center">
                          <input
                            type="checkbox"
                            checked={row.selectInDefaultSession}
                            onChange={(event) =>
                              updateRow(row.id, {
                                selectInDefaultSession: event.target.checked,
                              })
                            }
                            aria-label={`Select ${row.file.name} in default session`}
                            className="size-4 rounded-sm border-slate-300"
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex h-10 items-center justify-center">
                          <input
                            type="checkbox"
                            checked={row.textIndex}
                            onChange={(event) =>
                              updateRow(row.id, {
                                textIndex: event.target.checked,
                              })
                            }
                            aria-label={`Index ${row.file.name} for JBrowse2 search`}
                            className="size-4 rounded-sm border-slate-300"
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex h-10 items-center justify-center">
                          <button
                            type="button"
                            onClick={() => handleRemove(row.id)}
                            title={`Remove ${row.file.name}`}
                            aria-label={`Remove ${row.file.name}`}
                            className="text-slate-300 transition-colors hover:text-red-500"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DialogBody>

        <DialogFooter divider={false}>
          <div className="flex justify-end gap-2">
            <DialogPrimitive.Close
              render={
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              }
            />
            <Button type="button" variant="default" onClick={handleConfirm}>
              <CloudUpload className="h-4 w-4" />
              Upload {rows.length} file{rows.length === 1 ? "" : "s"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
