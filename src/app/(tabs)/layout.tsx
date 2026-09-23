import { AppShell } from "@/components/navigation/app-shell";

export default function TabsLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
