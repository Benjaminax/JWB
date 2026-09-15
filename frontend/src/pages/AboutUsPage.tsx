import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, Users, Target, Shield, Heart } from "lucide-react";
import { Footer } from "../components/layout/Footer";
import { ResponsiveNavbar } from "../components/ui/ResponsiveNavbar";
import { Button } from "../components/ui";

interface AboutUsPageProps {
  onNavigate: (page: string) => void;
}

export function AboutUsPage({ onNavigate }: AboutUsPageProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const isHoveringNavRef = useRef(false);
  const hideNavTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startHideTimer = () => {
    if (hideNavTimeoutRef.current) clearTimeout(hideNavTimeoutRef.current);
    hideNavTimeoutRef.current = setTimeout(() => {
      if (!isHoveringNavRef.current && window.scrollY > 20) {
        setNavVisible(false);
      }
    }, 2000);
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
        setNavVisible(true);
        startHideTimer();
      } else {
        setIsScrolled(false);
        setNavVisible(true);
        if (hideNavTimeoutRef.current) clearTimeout(hideNavTimeoutRef.current);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (hideNavTimeoutRef.current) clearTimeout(hideNavTimeoutRef.current);
    };
  }, []);

  const values = [
    { icon: Target, title: "Mission Driven", desc: "We are committed to improving healthcare outcomes across Africa by ensuring digital tools meet the highest standards of safety and compliance." },
    { icon: Shield, title: "Security First", desc: "Trust is the foundation of healthcare. We build tools that make security and privacy the default, not an afterthought." },
    { icon: Users, title: "Community Centric", desc: "We believe in the power of open standards and collaboration. Our platform empowers developers to build better solutions together." },
    { icon: Heart, title: "Patient Impact", desc: "Every line of code we validate ultimately serves a patient. We never lose sight of the human impact of our work." }
  ];

  return (
    <div className="min-h-screen bg-[color:var(--background)] flex flex-col">
      <ResponsiveNavbar 
        onNavigate={onNavigate}
        isScrolled={isScrolled}
        navVisible={navVisible}
        isHoveringNavRef={isHoveringNavRef}
        hideNavTimeoutRef={hideNavTimeoutRef}
        startHideTimer={startHideTimer}
      />

      <div className="flex-1">
        {/* Hero */}
        <section className="px-8 lg:px-16 pt-32 pb-16 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-black text-[#111111] tracking-tight mb-6" style={{ fontFamily: "var(--font-display)" }}>
              Building the standard for digital health in Africa.
            </h1>
            <p className="text-xl text-[#616161] leading-relaxed mb-10 max-w-2xl mx-auto">
              JWB CORE was founded with a single purpose: to make healthcare application compliance automated, transparent, and accessible to every developer on the continent.
            </p>
          </div>
        </section>

        {/* Story Section */}
        <section className="px-8 lg:px-16 py-20 bg-[#fafafa]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl font-bold text-[#111111] mb-6">Our Story</h2>
              <div className="space-y-4 text-[#424242] leading-relaxed">
                <p>
                  The digital health landscape in Africa is growing at an unprecedented rate. However, we noticed a critical bottleneck: developers were spending months navigating complex, fragmented regulatory frameworks instead of building life-saving features.
                </p>
                <p>
                  Health ministries struggled to audit thousands of new applications, while startups faced opaque requirements that delayed their time to market. We realized that without automated standardization, the ecosystem would remain fragmented and insecure.
                </p>
                <p>
                  That's why we built JWB CORE. By translating WHO SMART Guidelines, FHIR interoperability standards, and national privacy laws into automated, executable code checks, we've created the region's first continuous compliance engine.
                </p>
              </div>
            </div>
            <div className="bg-white p-8 rounded-2xl border border-[#eeeeee] shadow-sm">
              <div className="aspect-[4/3] bg-[#f5f5f5] rounded-xl flex items-center justify-center mb-6 overflow-hidden relative">
                {/* Placeholder for team photo */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#eeeeee] to-[#fafafa] flex items-center justify-center">
                  <span className="text-[#9e9e9e] font-medium tracking-widest uppercase text-sm">Team JWB Core</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-4 bg-[#fafafa] rounded-lg">
                  <div className="text-2xl font-black text-[#111111]">12+</div>
                  <div className="text-xs text-[#757575] font-medium uppercase mt-1">Countries Served</div>
                </div>
                <div className="p-4 bg-[#fafafa] rounded-lg">
                  <div className="text-2xl font-black text-[#111111]">5M+</div>
                  <div className="text-xs text-[#757575] font-medium uppercase mt-1">Lines Scanned</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Values */}
        <section className="px-8 lg:px-16 py-24">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-center text-3xl font-bold text-[#111111] mb-16">Our Core Values</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {values.map((val) => (
                <div key={val.title} className="flex flex-col">
                  <div className="w-12 h-12 bg-black text-white rounded-xl flex items-center justify-center mb-6">
                    <val.icon size={20} />
                  </div>
                  <h3 className="text-xl font-bold text-[#111111] mb-3">{val.title}</h3>
                  <p className="text-[#616161] leading-relaxed flex-1">{val.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Join Us CTA */}
        <section className="px-8 lg:px-16 py-24 bg-black text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-white mb-6">Join the movement</h2>
            <p className="text-[#bdbdbd] mb-10 leading-relaxed">
              We are always looking for passionate engineers, compliance experts, and healthcare professionals to help us build a safer digital health ecosystem.
            </p>
            <Button variant="secondary" className="bg-white text-black hover:bg-gray-100" onClick={() => onNavigate("contact")}>
              View Open Roles <ArrowRight size={16} className="ml-2" />
            </Button>
          </div>
        </section>
      </div>
      
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
