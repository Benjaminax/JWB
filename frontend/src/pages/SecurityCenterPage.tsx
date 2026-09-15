import React, { useState, useEffect, useRef } from "react";
import { Shield, Lock, Server, FileCheck, CheckCircle, Database } from "lucide-react";
import { Footer } from "../components/layout/Footer";
import { ResponsiveNavbar } from "../components/ui/ResponsiveNavbar";
import { Button } from "../components/ui";

interface SecurityCenterPageProps {
  onNavigate: (page: string) => void;
}

export function SecurityCenterPage({ onNavigate }: SecurityCenterPageProps) {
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

  const securityFeatures = [
    { icon: Lock, title: "Encryption Everywhere", desc: "All data is encrypted at rest using AES-256 and in transit using TLS 1.3 to ensure maximum security for your code and compliance reports." },
    { icon: Server, title: "Zero Data Retention", desc: "For source code scanning, we use ephemeral environments. Your repository code is wiped completely from our servers the moment the evaluation finishes." },
    { icon: FileCheck, title: "SOC 2 Type II Compliant", desc: "Our infrastructure and operational processes are audited annually by independent third parties to guarantee strict security controls." },
    { icon: Shield, title: "GDPR & HIPAA Ready", desc: "Our data handling protocols strictly adhere to GDPR and HIPAA, ensuring PII and PHI are never logged or stored improperly." },
    { icon: Database, title: "Automated Backups", desc: "Your configuration and reports are backed up hourly across geographically redundant secure data centers." },
    { icon: CheckCircle, title: "Continuous Auditing", desc: "Our platform undergoes continuous vulnerability scanning and annual penetration testing by top-tier security firms." }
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

      <div className="flex-1 pb-24">
        {/* Header */}
        <div className="bg-[#111111] pt-32 pb-24 px-8 lg:px-16 text-center text-white">
          <div className="inline-flex items-center justify-center p-4 bg-white/10 rounded-2xl mb-8">
            <Shield size={48} className="text-white" />
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight mb-6" style={{ fontFamily: "var(--font-display)" }}>
            Trust & Security Center
          </h1>
          <p className="text-xl text-[#bdbdbd] max-w-2xl mx-auto leading-relaxed">
            As a compliance engine for healthcare applications, security isn't just a feature—it's our core foundation. Discover how we protect your data.
          </p>
        </div>

        {/* Security Features */}
        <div className="max-w-6xl mx-auto px-8 lg:px-16 -mt-12 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {securityFeatures.map((feature, idx) => (
              <div key={idx} className="bg-white border border-[#eeeeee] p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-[#f5f5f5] rounded-xl flex items-center justify-center mb-6">
                  <feature.icon size={24} className="text-[#111111]" />
                </div>
                <h3 className="text-xl font-bold text-[#111111] mb-3">{feature.title}</h3>
                <p className="text-[#616161] leading-relaxed text-sm">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Compliance Reports */}
        <div className="max-w-4xl mx-auto px-8 lg:px-16 mt-24">
          <div className="bg-[#fafafa] border border-[#eeeeee] rounded-2xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold text-[#111111] mb-4">Request Compliance Documentation</h2>
            <p className="text-[#616161] mb-8 max-w-xl mx-auto">
              Enterprise customers can request our SOC 2 Type II report, penetration testing summaries, and detailed security architecture whitepapers.
            </p>
            <Button variant="primary" onClick={() => onNavigate("contact")} className="px-8 py-3">
              Contact Security Team
            </Button>
          </div>
        </div>

      </div>
      
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
