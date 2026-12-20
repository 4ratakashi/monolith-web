import { Navbar } from "@/components/layout";
import { CustomCursor } from "@/components/motion/cursor/CustomCursor";
import { ScrollProgress } from "@/components/motion/scroll-progress/ScrollProgress";
import { IntroGate } from "@/components/ui/intro/IntroGate";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <IntroGate>
      <ScrollProgress />
      <CustomCursor />
      <Navbar />
      <div className="min-h-dvh">{children}</div>
    </IntroGate>
  );
}
