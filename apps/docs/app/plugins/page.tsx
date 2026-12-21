import type { Metadata } from "next";
import { Footer } from "@/components/site/footer";
import { Gallery } from "@/components/site/gallery";
import { kb, LAYOUT } from "@/lib/sizes";

export const metadata: Metadata = {
  title: "Plugins",
  description: "Every feature of React Video Kit is a plugin. Pick the ones you need and see what they cost.",
};

export default function PluginsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="site-wrap flex-1 pt-12 pb-8 sm:pt-16">
        <h1 className="site-title">Plugins</h1>
        <p className="site-lead mt-5 max-w-[34em]">
          Choose plugins to see how much they add to the {kb(LAYOUT)} player, then try your selection in the playground.
        </p>
        <Gallery />
      </div>
      <Footer />
    </div>
  );
}
