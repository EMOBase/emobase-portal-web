import { Dialog } from "@base-ui/react/dialog";
import { CloudUpload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FileInput } from "@/components/ui/file-input";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "@/hooks/useForm";

import type { OnConfirm } from "./types";

type SingleJBrowseTrackDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm?: OnConfirm;
  initialFile?: File | null;
};

export function SingleJBrowseTrackDialog({
  open,
  onOpenChange,
  onConfirm,
  initialFile = null,
}: SingleJBrowseTrackDialogProps) {
  const form = useForm<{
    file: File | null;
    trackName: string;
    category: string;
    description: string;
    selectInDefaultSession: boolean;
    textIndex: boolean;
  }>({
    defaultValues: {
      file: initialFile,
      trackName: "",
      category: "",
      description: "",
      selectInDefaultSession: false,
      textIndex: false,
    },
    validate: (values) => ({
      file: !values.file
        ? "Please choose a track file"
        : !/\.(gz|gzip)$/i.test(values.file.name)
          ? "Track files must be gzipped (.gz or .gzip)"
          : undefined,
      trackName: values.trackName.trim() ? undefined : "Track name is required",
    }),
    onSubmit: (values) =>
      onConfirm?.(
        values.file!,
        values.trackName.trim(),
        values.category.trim() || undefined,
        values.selectInDefaultSession,
        values.textIndex,
        values.description.trim() || undefined,
      ),
  });

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (await form.handleSubmit()) {
      form.reset();
      onOpenChange(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-900/40" />
        <Dialog.Popup
          ref={form.formRef}
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white p-6 shadow-lg outline-none"
        >
          <Dialog.Title className="text-xl font-bold text-slate-900 mb-1.5">
            Add JBrowse2 Track
          </Dialog.Title>
          <Dialog.Description className="text-sm text-slate-500 mb-6">
            Upload a visualisation track for the JBrowse2 genome browser.
          </Dialog.Description>

          <Field
            label="Track File"
            htmlFor="jbrowse-track-file"
            error={form.errors.file}
          >
            <FileInput
              id="jbrowse-track-file"
              accept=".gz,.gzip"
              value={form.values.file}
              onFiles={(files) => form.setField("file", files[0] ?? null)}
              disabled={form.submitting}
              aria-invalid={Boolean(form.errors.file)}
            />
          </Field>

          <Field
            label="Track Name"
            htmlFor="jbrowse-track-name"
            error={form.errors.trackName}
          >
            <Input
              id="jbrowse-track-name"
              value={form.values.trackName}
              onChange={(e) => form.setField("trackName", e.target.value)}
              placeholder="e.g., Coverage track"
              disabled={form.submitting}
              aria-invalid={Boolean(form.errors.trackName)}
            />
          </Field>

          <Field label="Category" htmlFor="jbrowse-track-category" optional>
            <Input
              id="jbrowse-track-category"
              value={form.values.category}
              onChange={(e) => form.setField("category", e.target.value)}
              placeholder="e.g., Functional annotation"
              disabled={form.submitting}
            />
          </Field>

          <Field
            label="Description"
            htmlFor="jbrowse-track-description"
            optional
          >
            <Textarea
              id="jbrowse-track-description"
              value={form.values.description}
              onChange={(e) => form.setField("description", e.target.value)}
              placeholder="e.g., RNA-seq coverage from embryos"
              disabled={form.submitting}
            />
          </Field>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={form.values.selectInDefaultSession}
                onChange={(e) =>
                  form.setField("selectInDefaultSession", e.target.checked)
                }
                className="size-4 rounded-sm border-slate-300"
              />
              Select this track in default session
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={form.values.textIndex}
                onChange={(e) => form.setField("textIndex", e.target.checked)}
                className="size-4 rounded-sm border-slate-300"
              />
              Index this track for JBrowse2 search
            </label>
          </div>

          {form.formError ? (
            <p className="mt-4 text-sm text-destructive">{form.formError}</p>
          ) : null}

          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close
              render={
                <Button variant="outline" disabled={form.submitting}>
                  Cancel
                </Button>
              }
            />
            <Button
              variant="default"
              onClick={handleConfirm}
              disabled={form.submitting}
            >
              <CloudUpload className="h-4 w-4" />
              Confirm & Upload
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
