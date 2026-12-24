import {
  Building2,
  Factory,
  Fish,
  Palette,
  Palmtree,
  Sprout,
  Store,
  Zap,
  type LucideProps,
} from "lucide-react";

const iconMap: Record<string, React.ComponentType<LucideProps>> = {
  Sprout,
  Fish,
  Palmtree,
  TreePalm: Palmtree, // nama barunya, dipakai di database
  Factory,
  Store,
  Zap,
  Palette,
  Building2,
};

/** Memetakan nilai `sectors.icon` dari database ke ikon lucide-react secara statis. */
export function SectorIcon({
  name,
  ...props
}: { name?: string | null } & Omit<LucideProps, "name">) {
  const Icon = (name && iconMap[name]) || Building2;
  return <Icon aria-hidden {...props} />;
}
