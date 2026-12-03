import DemoParticleTrail from "@/components/demo/ui/DemoParticleTrail";
import DemoSoundToggle from "@/components/demo/ui/DemoSoundToggle";
import DemoTransitionLayout from "@/components/demo/DemoTransitionLayout";
import HomeButton from "@/components/ui/HomeButton";

export default function DemoLayout({ children }) {
  return (
    <>
      <DemoParticleTrail />
      <DemoSoundToggle alignWithHomeButton />
      <HomeButton />
      <DemoTransitionLayout>{children}</DemoTransitionLayout>
    </>
  );
}
