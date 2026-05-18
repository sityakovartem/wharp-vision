import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Hero } from "@/components/wharp/Hero";
import { Marquee } from "@/components/wharp/Marquee";
import { HowItWorks } from "@/components/wharp/HowItWorks";
import { WhyUs } from "@/components/wharp/WhyUs";
import { Faq } from "@/components/wharp/Faq";
import { Cta } from "@/components/wharp/Cta";
import { Footer } from "@/components/wharp/Footer";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "wharp — Upgrade your network. Modern VLESS client." },
      {
        name: "description",
        content:
          "wharp is a minimalist VLESS client built on XRAY-CORE and WireGuard. One-tap connect, zero logs, bring your own server.",
      },
      { property: "og:title", content: "wharp — Upgrade your network" },
      {
        property: "og:description",
        content: "Modern VLESS client. One tap. Zero logs. Bring your own server.",
      },
    ],
  }),
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <HowItWorks />
        <WhyUs />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
