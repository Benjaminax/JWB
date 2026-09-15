import React from "react";
import { ArrowRight, ChevronRight, CheckCircle2 } from "lucide-react";
import { Footer } from "../components/layout/Footer";

interface PricingPageProps { onNavigate: (page: string) => void; }

export function PricingPage({ onNavigate }: PricingPageProps) {
  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "var(--font-body)" }}>
      {/* Top Nav */}
      <div className="h-14 border-b border-[#eeeeee] sticky top-0 bg-white/90 backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
          <button onClick={() => onNavigate("landing")} className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium">
            <ChevronRight size={14} className="rotate-180" /> JWB CORE
          </button>
          <ChevronRight size={12} className="text-[#bdbdbd]" />
          <span className="text-sm font-semibold text-[#212121]">Pricing</span>
        </div>
      </div>

      <section className="max-w-6xl mx-auto px-8 lg:px-16 pt-20 pb-16 text-center">
        <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
          Simple, transparent pricing
        </h1>
        <p className="text-lg text-[#616161] max-w-2xl mx-auto leading-relaxed">
          Start for free, upgrade when you need App Store Evidence Packs or CI/CD integrations.
        </p>
      </section>

      <section className="max-w-6xl mx-auto px-8 lg:px-16 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free Tier */}
          <div className="border border-[#eeeeee] rounded-2xl p-8 hover:shadow-md transition-shadow">
            <h2 className="text-2xl font-bold text-[#111111] mb-2" style={{ fontFamily: "var(--font-display)" }}>Developer</h2>
            <div className="text-[#616161] text-sm mb-6">Perfect for testing and building.</div>
            <div className="text-4xl font-black text-[#111111] mb-8">$0<span className="text-lg text-[#9e9e9e] font-normal"> /mo</span></div>
            <ul className="space-y-4 mb-8">
              {["Unlimited FHIR R4 scans", "Web dashboard access", "Basic WHO SMART Guidelines", "Community support"].map(f => (
                <li key={f} className="flex items-center gap-3 text-sm text-[#424242]">
                  <CheckCircle2 size={16} className="text-green-500" /> {f}
                </li>
              ))}
            </ul>
            <button onClick={() => onNavigate('login')} className="w-full py-3 rounded-xl border border-[#eeeeee] font-semibold text-[#212121] hover:bg-[#fafafa] transition-colors">Get Started</button>
          </div>

          {/* Pro Tier */}
          <div className="border-2 border-black rounded-2xl p-8 shadow-lg relative">
            <div className="absolute top-0 right-8 -translate-y-1/2 bg-black text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">Most Popular</div>
            <h2 className="text-2xl font-bold text-[#111111] mb-2" style={{ fontFamily: "var(--font-display)" }}>Pro</h2>
            <div className="text-[#616161] text-sm mb-6">For teams shipping to production.</div>
            <div className="text-4xl font-black text-[#111111] mb-8">$199<span className="text-lg text-[#9e9e9e] font-normal"> /mo</span></div>
            <ul className="space-y-4 mb-8">
              {["Everything in Developer", "App Store Evidence Packs", "Privacy Engine scans", "CI/CD Action integration", "Priority email support"].map(f => (
                <li key={f} className="flex items-center gap-3 text-sm text-[#424242]">
                  <CheckCircle2 size={16} className="text-black" /> {f}
                </li>
              ))}
            </ul>
            <button onClick={() => onNavigate('login')} className="w-full py-3 rounded-xl bg-black text-white font-semibold hover:bg-[#222] transition-colors">Start Free Trial</button>
          </div>
        </div>
      </section>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
