import { Navbar } from "@/components/landing/navbar"
import { Hero } from "@/components/landing/hero"
import { StatsBar } from "@/components/landing/stats-bar"
import { Features } from "@/components/landing/features"
import { Pricing } from "@/components/landing/pricing"
import { Contact } from "@/components/landing/contact"
import { Footer } from "@/components/landing/footer"

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <StatsBar />
        <Features />
        <Pricing />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
