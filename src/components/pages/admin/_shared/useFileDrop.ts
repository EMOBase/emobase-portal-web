import * as React from "react";

const isFileDrag = (event: React.DragEvent) =>
  Array.from(event.dataTransfer.types).includes("Files");

/**
 * Shared drag-and-drop state for file drop targets. Tracks enter/leave depth
 * so moving across child elements does not flicker the active state, and only
 * prevents the browser default for file drags while the target is enabled.
 */
export function useFileDrop({
  onDrop,
  enabled = true,
}: {
  onDrop: (files: File[]) => void;
  enabled?: boolean;
}) {
  const [isDraggingOver, setIsDraggingOver] = React.useState(false);
  const dragDepth = React.useRef(0);

  React.useEffect(() => {
    if (!enabled) {
      dragDepth.current = 0;
      setIsDraggingOver(false);
    }
  }, [enabled]);

  const handleDragEnter = (event: React.DragEvent) => {
    if (!enabled || !isFileDrag(event)) return;
    event.preventDefault();
    dragDepth.current += 1;
    setIsDraggingOver(true);
  };

  const handleDragOver = (event: React.DragEvent) => {
    if (!enabled || !isFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = () => {
    if (!enabled) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    if (!enabled) return;
    event.preventDefault();
    dragDepth.current = 0;
    setIsDraggingOver(false);

    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length === 0) return;

    onDrop(files);
  };

  return {
    isDraggingOver: enabled && isDraggingOver,
    dropHandlers: {
      onDragEnter: handleDragEnter,
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop,
    },
  };
}
