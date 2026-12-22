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

export type BatchOrthologyDropConfirmRow = {
  file: File;
  order: number;
  algorithm: string;
};

type Row = {
  id: string;
  file: File;
  order: string;
  algorithm: string;
};

type RowErrors = {
  order?: string;
  algorithm?: string;
};

export function BatchOrthologyDropDialog({
  open,
  onOpenChange,
  files,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  files: File[];
  onConfirm?: (rows: BatchOrthologyDropConfirmRow[]) => void;
}) {
  const [rows, setRows] = React.useState<Row[]>(() =>
    files.map((file, index) => ({
      id: `row-${index}`,
      file,
      order: String(index + 1),
      algorithm: "",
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
      const orderValue = Number(row.order);
      if (
        row.order.trim() === "" ||
        Number.isNaN(orderValue) ||
        orderValue <= 0 ||
        !Number.isInteger(orderValue)
      ) {
        rowErrors.order = "Please enter a valid positive integer";
      }
      if (!row.algorithm.trim()) {
        rowErrors.algorithm = "Please enter an algorithm name";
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
        order: Number(row.order),
        algorithm: row.algorithm.trim(),
      })),
    );
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Add Orthology Datasets</DialogTitle>
          <DialogDescription>
            Fill in the metadata for each dropped orthology file. Each file is
            uploaded as a separate dataset, shared across every species in this
            version.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex min-h-0 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2.5">
                    File
                  </th>
                  <th scope="col" className="w-36 px-3 py-2.5">
                    Display Order
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Algorithm
                  </th>
                  <th scope="col" className="w-10 px-3 py-2.5">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const rowErrors = errors[row.id];
                  const orderId = `batch-orthology-order-${row.id}`;
                  const algorithmId = `batch-orthology-algorithm-${row.id}`;
                  const orderErrorId = `${orderId}-error`;
                  const algorithmErrorId = `${algorithmId}-error`;
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="max-w-[18rem] px-3 py-3">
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
                      <td className="px-3 py-3">
                        <Input
                          id={orderId}
                          type="number"
                          min="1"
                          step="1"
                          value={row.order}
                          onChange={(event) =>
                            updateRow(row.id, { order: event.target.value })
                          }
                          placeholder="e.g., 1"
                          aria-label={`Display order for ${row.file.name}`}
                          aria-invalid={Boolean(rowErrors?.order)}
                          aria-describedby={
                            rowErrors?.order ? orderErrorId : undefined
                          }
                        />
                        {rowErrors?.order ? (
                          <p
                            id={orderErrorId}
                            className="mt-1 text-xs text-destructive"
                          >
                            {rowErrors.order}
                          </p>
                        ) : null}
                      </td>
                      <td className="min-w-[14rem] px-3 py-3">
                        <Input
                          id={algorithmId}
                          value={row.algorithm}
                          onChange={(event) =>
                            updateRow(row.id, {
                              algorithm: event.target.value,
                            })
                          }
                          placeholder="e.g., OrthoFinder 2.0"
                          aria-label={`Algorithm for ${row.file.name}`}
                          aria-invalid={Boolean(rowErrors?.algorithm)}
                          aria-describedby={
                            rowErrors?.algorithm
                              ? algorithmErrorId
                              : undefined
                          }
                        />
                        {rowErrors?.algorithm ? (
                          <p
                            id={algorithmErrorId}
                            className="mt-1 text-xs text-destructive"
                          >
                            {rowErrors.algorithm}
                          </p>
                        ) : null}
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
