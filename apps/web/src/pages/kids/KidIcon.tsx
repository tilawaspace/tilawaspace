import { memo } from "react";
import { kidIconSvg } from "./kidIcons";

/** A kids-mode icon (see kidIcons.ts), drawn inline so it is crisp at any size. */
export const KidIcon = memo(function KidIcon({ name, size = 48, className }: { name: string; size?: number; className?: string }) {
  return <span className={`kid-icon ${className ?? ""}`} style={{ width: size, height: size }} aria-hidden dangerouslySetInnerHTML={{ __html: kidIconSvg(name, size) }} />;
});
