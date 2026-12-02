import DemoFinalMusic from "@/components/demo/DemoFinalMusic";
import DemoSoundToggle from "@/components/demo/DemoSoundToggle";
import DemoTransitionLayout from "@/components/demo/DemoTransitionLayout";
import HomeButton from "@/components/ui/HomeButton";

export default function DemoLayout({ children }) {
  return (
    <>
      <DemoFinalMusic />
      <DemoSoundToggle alignWithHomeButton />
      <HomeButton />
      <DemoTransitionLayout>{children}</DemoTransitionLayout>
    </>
  );
}
