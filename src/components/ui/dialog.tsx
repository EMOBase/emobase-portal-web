import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";

import { cn } from "@/utils/classname";

/**
 * Dialog primitives for the portal's modals. The content is a clipped flex
 * column so the header and the footer stay put while only the body scrolls:
 * use DialogBody for the tall part of a dialog, never the whole popup.
 */
const Dialog = DialogPrimitive.Root;

type DialogContentProps = React.ComponentProps<typeof DialogPrimitive.Popup> & {
  ref?: React.Ref<HTMLDivElement>;
};

function DialogContent({
  className,
  children,
  ref,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-slate-900/40" />
      <DialogPrimitive.Popup
        ref={ref}
        className={cn(
          "fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-full -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg outline-none",
          className,
        )}
        {...props}
      >
        {children}
        {/* Rendered last so it paints above body content scrolling under it. */}
        <DialogClose className="absolute right-6 top-6" />
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        // No divider: unscrolled, the dialog looks exactly like a plain padded
        // modal with the original 32px gutter. The bottom padding stays put
        // when the body scrolls, so content does not sit flush under the
        // description.
        "shrink-0 px-8 pb-4 pt-8",
        className,
      )}
      {...props}
    />
  );
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        // min-h-0 lets this flex item shrink below its content so it, and not
        // the popup, becomes the scroll container. The 8px top padding plus
        // the header's 16px bottom padding keep the unscrolled 24px gap.
        "min-h-0 flex-1 overflow-y-auto overscroll-contain px-8 pb-8 pt-2",
        className,
      )}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  children,
  divider = true,
  ...props
}: React.ComponentProps<"div"> & { divider?: boolean }) {
  return (
    <div className={cn("shrink-0 px-8 pb-8", className)} {...props}>
      {/* The divider is inset like the original footer inside the popup
          padding, not a full-width band. */}
      <div className={cn(divider ? "border-t border-slate-100 pt-6" : "pt-0")}>
        {children}
      </div>
    </div>
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn(
        "pr-8 font-display text-2xl font-bold text-slate-900",
        className,
      )}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("mt-2 text-sm leading-relaxed text-slate-500", className)}
      {...props}
    />
  );
}

function DialogClose({
  className,
  children,
  render,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  if (render) {
    return (
      <DialogPrimitive.Close render={render} className={className} {...props} />
    );
  }

  return (
    <DialogPrimitive.Close
      className={cn(
        "rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600",
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <X className="size-5" />
          <span className="sr-only">Close</span>
        </>
      )}
    </DialogPrimitive.Close>
  );
}

export {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
};
