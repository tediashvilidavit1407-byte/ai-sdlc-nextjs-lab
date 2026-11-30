import { Brain, Compass, Shield, type LucideProps } from "lucide-react";
import type { ProgramIcon as ProgramIconName } from "@/lib/programs/schema";

const icons = { brain: Brain, shield: Shield, compass: Compass } as const;

export function ProgramIcon({ name, ...props }: { name: ProgramIconName } & LucideProps) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" {...props} />;
}
