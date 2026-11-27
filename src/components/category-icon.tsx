import {
  BrainCircuit,
  Cpu,
  Globe,
  Smartphone,
  ShieldCheck,
  Workflow,
  Terminal,
  Rocket,
  Webhook,
  BarChart3,
  Gamepad2,
  Blocks,
  Container,
  Palette,
  Wrench,
  GraduationCap,
  CheckSquare,
  Briefcase,
  FolderGit2,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  BrainCircuit,
  Cpu,
  Globe,
  Smartphone,
  ShieldCheck,
  Workflow,
  Terminal,
  Rocket,
  Webhook,
  BarChart3,
  Gamepad2,
  Blocks,
  Container,
  Palette,
  Wrench,
  GraduationCap,
  CheckSquare,
  Briefcase,
};

export function CategoryIcon({
  name,
  className = "h-4 w-4",
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name] ?? FolderGit2;
  return <Icon className={className} />;
}
