import type { Metadata } from "next";
import TerraDusk from "@/components/brand/terra-dusk";

export const metadata: Metadata = { title: "FreelancersBix — Earth View" };

export default function GlobePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-container-lowest p-4 sm:p-6 lg:p-10">
      <div className="absolute inset-0 flex items-center justify-center text-white">
        <span className="text-3xl font-bold">FreelancersBix</span>
      </div>
      <TerraDusk
        size={700}
        speed={5}
        hover={7}
        daylight={80}
        sun="cursor"
        sunAngle={181}
        look={{ clouds: 5, lights: 5, atmosphere: "#4F9BFF" }}
        className="border border-outline-variant/30 rounded-lg"
      />
    </div>
  );
}