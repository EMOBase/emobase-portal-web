import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { CloudUpload, GripVertical, Trash2 } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/utils/classname";
import { formatBytes } from "@/utils/format";

export type BatchTrackDropConfirmRow = {
  file: File;
  trackName: string;
  category?: string;
  description?: string;
  selectInDefaultSession: boolean;
  textIndex: boolean;
};

type Row = {
  id: string;
  file: File;
  trackName: string;
  category: string;
  description: string;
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
      description: "",
      selectInDefaultSession: false,
      textIndex: false,
    })),
  );
  const [errors, setErrors] = React.useState<Record<string, RowErrors>>({});
  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [dropTarget, setDropTarget] = React.useState<{
    id: string;
    position: "before" | "after";
  } | null>(null);
  const rowRefs = React.useRef(new Map<string, HTMLTableRowElement>());

  function moveRow(
    sourceId: string,
    targetId: string,
    position: "before" | "after",
  ) {
    if (sourceId === targetId) return;
    setRows((prev) => {
      const dragged = prev.find((row) => row.id === sourceId);
      if (!dragged) return prev;
      const remaining = prev.filter((row) => row.id !== sourceId);
      const targetIndex = remaining.findIndex((row) => row.id === targetId);
      if (targetIndex === -1) return prev;
      const insertIndex = position === "before" ? targetIndex : targetIndex + 1;
      const next = [...remaining];
      next.splice(insertIndex, 0, dragged);
      return next;
    });
  }

  function moveRowBy(id: string, delta: -1 | 1) {
    setRows((prev) => {
      const index = prev.findIndex((row) => row.id === id);
      if (index === -1) return prev;
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const next = [...prev];
      const [row] = next.splice(index, 1);
      next.splice(nextIndex, 0, row);
      return next;
    });
  }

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
        description: row.description.trim() || undefined,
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
            Fill in the metadata for each dropped track file. Drag rows to set
            their order; each file is uploaded as a separate track.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex min-h-0 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[58rem] text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="w-8 px-2 py-2.5">
                    <span className="sr-only">Reorder</span>
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    File
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Track Name
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Category
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Description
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
                  const descriptionId = `batch-track-description-${row.id}`;
                  const errorId = `${nameId}-error`;
                  const isDragging = draggedId === row.id;
                  const targetPosition =
                    dropTarget?.id === row.id ? dropTarget.position : null;
                  return (
                    <tr
                      key={row.id}
                      ref={(element) => {
                        if (element) rowRefs.current.set(row.id, element);
                        else rowRefs.current.delete(row.id);
                      }}
                      onDragOver={(event) => {
                        if (!draggedId || draggedId === row.id) return;
                        event.preventDefault();
                        event.dataTransfer.dropEffect = "move";
                        const rect = event.currentTarget.getBoundingClientRect();
                        const position =
                          event.clientY < rect.top + rect.height / 2
                            ? "before"
                            : "after";
                        setDropTarget((prev) =>
                          prev?.id === row.id && prev.position === position
                            ? prev
                            : { id: row.id, position },
                        );
                      }}
                      onDrop={(event) => {
                        event.preventDefault();
                        const rect = event.currentTarget.getBoundingClientRect();
                        const position =
                          event.clientY < rect.top + rect.height / 2
                            ? "before"
                            : "after";
                        const sourceId =
                          draggedId ??
                          event.dataTransfer.getData("text/plain");
                        if (sourceId) {
                          moveRow(sourceId, row.id, position);
                        }
                        setDraggedId(null);
                        setDropTarget(null);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDropTarget(null);
                      }}
                      className={cn(
                        "align-top",
                        isDragging && "opacity-50",
                        targetPosition === "before" &&
                          "[&>td]:shadow-[inset_0_2px_0_0_#3b82f6]",
                        targetPosition === "after" &&
                          "[&>td]:shadow-[inset_0_-2px_0_0_#3b82f6]",
                      )}
                    >
                      <td className="w-8 px-2 py-3">
                        <div className="flex h-10 items-center justify-center">
                          <span
                            draggable
                            role="button"
                            tabIndex={0}
                            title="Drag to reorder (or press ↑ / ↓)"
                            aria-label={`Reorder ${row.file.name}`}
                            onDragStart={(event) => {
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData(
                                "text/plain",
                                row.id,
                              );
                              const rowElement = rowRefs.current.get(row.id);
                              if (rowElement) {
                                event.dataTransfer.setDragImage(
                                  rowElement,
                                  16,
                                  16,
                                );
                              }
                              setDraggedId(row.id);
                            }}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDropTarget(null);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "ArrowUp") {
                                event.preventDefault();
                                moveRowBy(row.id, -1);
                              } else if (event.key === "ArrowDown") {
                                event.preventDefault();
                                moveRowBy(row.id, 1);
                              }
                            }}
                            className="cursor-grab text-slate-300 outline-none select-none hover:text-slate-500 focus-visible:text-blue-600 active:cursor-grabbing"
                          >
                            <GripVertical className="size-4" />
                          </span>
                        </div>
                      </td>
                      <td className="max-w-[15rem] px-3 py-3">
                        <div className="flex h-10 items-center">
                          <p
                            className="min-w-0 truncate font-medium text-slate-800"
                            title={row.file.name}
                          >
                            {row.file.name}
                          </p>
                        </div>
                        {/* The filename's 20px line is centered in the 40px box,
                            so pull the size up to keep the original 2px gap. */}
                        <p className="-mt-2 text-xs text-slate-400">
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
                      <td className="min-w-[13rem] px-3 py-3">
                        <Textarea
                          id={descriptionId}
                          value={row.description}
                          onChange={(event) =>
                            updateRow(row.id, {
                              description: event.target.value,
                            })
                          }
                          placeholder="e.g., RNA-seq coverage from embryos"
                          aria-label={`Description for ${row.file.name}`}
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
