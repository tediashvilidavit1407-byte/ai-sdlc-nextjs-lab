import {
  ClipboardCheck,
  Crosshair,
  GraduationCap,
  Map,
  MessagesSquare,
  RefreshCcw,
  Target,
  Users,
  type LucideProps,
} from "lucide-react";

/** Icons a page item may reference by name (stored in `page_items.icon`). */
const icons = {
  "clipboard-check": ClipboardCheck,
  "graduation-cap": GraduationCap,
  map: Map,
  "refresh-ccw": RefreshCcw,
  users: Users,
  target: Target,
  "messages-square": MessagesSquare,
  crosshair: Crosshair,
} as const;

export function ItemIcon({ icon, ...props }: { icon: string | null } & Omit<LucideProps, "name">) {
  const Icon = (icon && icons[icon as keyof typeof icons]) || Crosshair;
  return <Icon aria-hidden="true" {...props} />;
}
