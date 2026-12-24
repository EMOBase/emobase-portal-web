import type { ReactNode } from "react";
import { Download } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/utils/classname";
import type { FileStatus } from "./FileCardBase";

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <>
      <dt className="text-slate-400">{label}</dt>
      <dd className="min-w-0 break-words text-slate-700">{children}</dd>
    </>
  );
}

function YesNo({ value }: { value?: boolean }) {
  if (value === undefined) return <>—</>;
  return <>{value ? "Yes" : "No"}</>;
}

export function FileDetailsDialog({
  file,
  open,
  onOpenChange,
}: {
  file: FileStatus;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const details = file.details;
  const title = file.fileName ?? file.name;
  const hasTrackSection =
    details?.trackName !== undefined ||
    details?.description !== undefined ||
    details?.selectInDefaultSession !== undefined ||
    details?.textIndex !== undefined;
  const hasOrthologySection =
    details?.order !== undefined || details?.algorithm !== undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="break-all">{title}</DialogTitle>
          <DialogDescription>
            Uploaded file details and processing information.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
            <DetailRow label="File type">
              {details?.fileType ?? file.name}
            </DetailRow>
            <DetailRow label="Size">{file.size || "—"}</DetailRow>
            <DetailRow label="Status">{file.status}</DetailRow>
            {details?.createdBy ? (
              <DetailRow label="Uploaded by">{details.createdBy}</DetailRow>
            ) : null}
            {details?.createdAt ? (
              <DetailRow label="Uploaded at">
                {formatDateTime(details.createdAt)}
              </DetailRow>
            ) : null}
          </dl>

          {hasTrackSection ? (
            <section className="mt-6">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-900">
                Track
              </h3>
              <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
                <DetailRow label="Track name">
                  {details?.trackName ?? "—"}
                </DetailRow>
                {details?.category ? (
                  <DetailRow label="Category">{details.category}</DetailRow>
                ) : null}
                {details?.description ? (
                  <DetailRow label="Description">
                    <span className="whitespace-pre-wrap">
                      {details.description}
                    </span>
                  </DetailRow>
                ) : null}
                <DetailRow label="Default session">
                  <YesNo value={details?.selectInDefaultSession} />
                </DetailRow>
                <DetailRow label="Text index">
                  <YesNo value={details?.textIndex} />
                </DetailRow>
              </dl>
            </section>
          ) : null}

          {hasOrthologySection ? (
            <section className="mt-6">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-900">
                Orthology
              </h3>
              <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
                {details?.algorithm !== undefined ? (
                  <DetailRow label="Algorithm">{details.algorithm}</DetailRow>
                ) : null}
                {details?.order !== undefined ? (
                  <DetailRow label="Order">{details.order}</DetailRow>
                ) : null}
              </dl>
            </section>
          ) : null}

          {details?.jobs && details.jobs.length > 0 ? (
            <section className="mt-6">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-900">
                Processing jobs
              </h3>
              <ul className="space-y-2">
                {details.jobs.map((job, index) => (
                  <li
                    key={`${job.type}-${index}`}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium text-slate-700">
                        {job.description || job.type}
                      </span>
                      <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {job.status}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {job.type}
                    </p>
                    {job.error ? (
                      <p className="mt-2 break-words text-xs text-red-600">
                        {job.error}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </DialogBody>

        <DialogFooter>
          <div className="flex justify-end gap-2">
            {file.downloadHref ? (
              <a
                href={file.downloadHref}
                download
                className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
              >
                <Download className="size-4" />
                Download
              </a>
            ) : null}
            <DialogClose
              render={
                <Button type="button" variant="outline">
                  Close
                </Button>
              }
            />
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
