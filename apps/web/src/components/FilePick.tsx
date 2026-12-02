import type { ReactNode } from "react";
import { UploadSimple } from "@phosphor-icons/react";

/** A styled, translated file picker (the browser's own control shows English text and can't be styled). */
export function FilePick({ accept, disabled, onFile, children }: { accept: string; disabled?: boolean; onFile: (f: File) => void; children: ReactNode }) {
  return (
    <label className={`btn btn-ghost btn-sm file-pick ${disabled ? "is-disabled" : ""}`}>
      <UploadSimple size={16} /> {children}
      <input type="file" hidden accept={accept} disabled={disabled} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
    </label>
  );
}
