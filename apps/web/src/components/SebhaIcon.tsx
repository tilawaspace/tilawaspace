import { forwardRef } from "react";
import type { Icon, IconProps } from "@phosphor-icons/react";

/**
 * Sebha (prayer beads) icon for the tasbih, in the Phosphor line style so it sits with the other
 * menu icons; weight "fill" (active) fills the beads. Same drawing as the app (ui/SebhaIcon.kt).
 */
export const Sebha = forwardRef<SVGSVGElement, IconProps>(function Sebha({ size = "1em", weight, color = "currentColor", className, mirrored: _m, ...rest }, ref) {
  const fill = weight === "fill" || weight === "duotone" ? color : "none";
  return (
    <svg
      ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width={size} height={size} className={className}
      fill="none" stroke={color} strokeWidth={weight === "bold" ? 16 : weight === "thin" || weight === "light" ? 9 : 12} strokeLinecap="round" strokeLinejoin="round"
      {...(rest as React.SVGProps<SVGSVGElement>)}
    >
      <circle cx="83.3" cy="151.0" r="17" fill={fill} />
      <circle cx="54.1" cy="115.1" r="17" fill={fill} />
      <circle cx="53.6" cy="70.3" r="17" fill={fill} />
      <circle cx="81.9" cy="33.9" r="17" fill={fill} />
      <circle cx="128.0" cy="20.0" r="17" fill={fill} />
      <circle cx="174.1" cy="33.9" r="17" fill={fill} />
      <circle cx="202.4" cy="70.3" r="17" fill={fill} />
      <circle cx="201.9" cy="115.1" r="17" fill={fill} />
      <circle cx="172.7" cy="151.0" r="17" fill={fill} />
      <ellipse cx="128" cy="190" rx="13" ry="18" fill={fill} />
      <line x1="93.3" y1="163.0" x2="121" y2="172" />
      <line x1="162.7" y1="163.0" x2="135" y2="172" />
      <line x1="128" y1="208" x2="128" y2="246" />
      <line x1="128" y1="210" x2="110" y2="242" />
      <line x1="128" y1="210" x2="146" y2="242" />
    </svg>
  );
}) as unknown as Icon;
