import { ChapterDots, Loader, Nav } from "@/components/Chrome";
import { Experience } from "@/components/Experience";
import { Films } from "@/components/Films";
import { Availability, Environment, Faq, Final, Footer, Pricing, Specs } from "@/components/Sections";
import { Story } from "@/components/Story";

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Loader />
      <Nav />
      <ChapterDots />
      <main id="main">
        <Story />
        <Films />
        <Specs />
        <Pricing />
        <Availability />
        <Environment />
        <Faq />
        <Final />
      </main>
      <Footer />
      <Experience />
    </>
  );
}
