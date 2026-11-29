import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import { Allergens, Faq, Features, FinalCta, HowItWorks, Marquee, Statement } from "@/components/landing/Sections";

export default function Home() {
  return (
    <main>
      <Nav />
      <Hero />
      <Marquee />
      <HowItWorks />
      <Features />
      <Statement />
      <Allergens />
      <Faq />
      <FinalCta />
    </main>
  );
}
