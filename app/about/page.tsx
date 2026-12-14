import type { Metadata } from "next";
import { AboutAccreditations } from "@/components/about/AboutAccreditations";
import { AboutAwards } from "@/components/about/AboutAwards";
import { AboutHero } from "@/components/about/AboutHero";
import { HowErsWorks } from "@/components/about/HowErsWorks";
import { Story } from "@/components/about/Story";
import { TalkToTeam } from "@/components/layout/TalkToTeam";
import { WhereErsWorks } from "@/components/about/WhereErsWorks";

export const metadata: Metadata = {
  title: "About our roofing and solar team",
  description:
    "The story behind ERS Energy, a commercial roofing and solar PV contractor in Leigh, Greater Manchester, and why we handle the roof and solar as one job.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <Story />
      <HowErsWorks />
      <AboutAccreditations />
      <AboutAwards />
      <WhereErsWorks />
      <TalkToTeam />
    </>
  );
}
