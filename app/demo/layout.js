import DemoFinalMusic from "@/components/demo/DemoFinalMusic";
import DemoSoundToggle from "@/components/demo/DemoSoundToggle";
import DemoTransitionLayout from "@/components/demo/DemoTransitionLayout";

export default function DemoLayout({ children }) {
  return (
    <>
      <DemoFinalMusic />
      <DemoSoundToggle />
      <DemoTransitionLayout>{children}</DemoTransitionLayout>
    </>
  );
}
