import type { Metadata } from "next";
import { AboutPreview } from "@/components/home/AboutPreview";
import { AccreditationsStrip } from "@/components/home/AccreditationsStrip";
import { Awards } from "@/components/home/Awards";
import { FeaturedProjects } from "@/components/home/FeaturedProjects";
import { FinalCta } from "@/components/home/FinalCta";
import { Hero } from "@/components/home/Hero";
import { Services } from "@/components/home/Services";
import { Testimonials } from "@/components/home/Testimonials";
import { BusinessJsonLd } from "@/components/seo/BusinessJsonLd";

// The title and description are the site-wide defaults in app/layout.tsx.
// Each page names its own canonical address: one set in the layout would be
// inherited by any page that forgot to set its own, pointing it at the homepage.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <BusinessJsonLd />
      <Hero />
      <AccreditationsStrip />
      <FeaturedProjects />
      <AboutPreview />
      <Services />
      <Awards />
      <Testimonials />
      <FinalCta />
    </>
  );
}
