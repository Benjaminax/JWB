import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, Play, CheckCircle2, GitBranch, Scan, FileCheck, Award, Video, Database, Shield, Star, ChevronDown, Twitter, Linkedin, Github, BookOpen, LifeBuoy, History, Newspaper, Link as LinkIcon, X, Activity, ArrowUpRight } from "lucide-react";
import { Button } from "../components/ui";
import { Card, AreaChart, BarChart, DonutChart, LineChart } from "../components/ui/Charts";
import GlassSurface from "../components/layout/GlassSurface";
import CountUp from "../components/shared/CountUp";

import { Footer } from "../components/layout/Footer";
import { ResponsiveNavbar } from "../components/ui/ResponsiveNavbar";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  onNavigate: (page: string) => void;
}

const steps = [
  { num: "01", title: "Submit GitHub URL", desc: "Paste your repository link and we'll begin automated analysis instantly." },
  { num: "02", title: "Automated Scanning", desc: "Our agents scan your codebase against 22 criteria across 5 health domains." },
  { num: "03", title: "Live Evaluation", desc: "Watch results appear in real time as each domain is certified." },
  { num: "04", title: "Get Certified", desc: "Download your certificate, FHIR response, and app store evidence pack." },
];

const features = [
  { icon: GitBranch, title: "FHIR R4 Compliance", desc: "Full validation against HL7 FHIR R4 specifications and RESTful API standards." },
  { icon: Scan, title: "WHO SMART Guidelines", desc: "Automated checks for CQL rules and clinical decision logic." },
  { icon: FileCheck, title: "App Store Ready", desc: "Evidence packs for Apple App Store and Google Play health app requirements." },
  { icon: Award, title: "AF-HIT Certified", desc: "Official Africa Health IT certification across 4 compliance levels." },
];

const useCases = [
  { icon: Video, title: "Telemedicine Platforms", desc: "Ensure your video consults and ephemeral health data meet strict privacy and storage requirements before launching." },
  { icon: Database, title: "EMR Providers", desc: "Validate your FHIR APIs and ensure seamless interoperability with national health data exchanges." },
  { icon: Shield, title: "Patient Portals", desc: "Secure patient access flows and guarantee robust authentication compliance." },
];

const testimonials = [
  { quote: "JWB CORE saved us months of compliance guesswork. We passed our national health app audit on the first try.", author: "Sarah Jenkins", role: "CTO, HealthTrack Ng" },
  { quote: "The automated FHIR validation is a game changer. It feels like having a dedicated compliance officer reviewing every commit.", author: "David Okonkwo", role: "Lead Engineer, AfriMed Connect" },
  { quote: "Getting app store ready used to be our biggest hurdle. Now, the evidence packs do all the heavy lifting for us.", author: "Dr. Amina Yusuf", role: "Founder, MamaCare Plus" },
];

const faqs = [
  { q: "How long does an evaluation take?", a: "Most evaluations are completed within 3 to 5 minutes, depending on the size of your repository and the complexity of your architecture." },
  { q: "Do you support private repositories?", a: "Yes. You can securely link private repositories by granting OAuth access. We do not store your source code after the evaluation." },
  { q: "What happens if my app fails a domain check?", a: "You will receive a detailed line-by-line report pinpointing the exact issues, along with actionable remediation steps to achieve compliance." },
  { q: "Is JWB CORE officially recognized?", a: "Yes, our evidence packs are recognized by major African health ministries and are tailored to meet Google Play and Apple App Store health app requirements." },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const [showCookies, setShowCookies] = useState(false);
  const [showCookieSettings, setShowCookieSettings] = useState(false);

  useEffect(() => {
    const cookiesAccepted = localStorage.getItem('jwb_cookies_accepted');
    if (!cookiesAccepted) {
      setShowCookies(true);
    }
  }, []);

  const handleAcceptCookies = () => {
    localStorage.setItem('jwb_cookies_accepted', 'true');
    setShowCookies(false);
  };

  // GSAP refs
  const heroBadgeRef = useRef<HTMLSpanElement>(null);
  const heroH1Ref    = useRef<HTMLHeadingElement>(null);
  const heroParaRef  = useRef<HTMLParagraphElement>(null);
  const heroBtnsRef  = useRef<HTMLDivElement>(null);
  const heroStatsRef = useRef<HTMLDivElement>(null);
  const featuresGridRef = useRef<HTMLDivElement>(null);

  // ── GSAP hero entrance timeline ──
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(heroBadgeRef.current,
          { y: -20, opacity: 0 },
          { y: 0,   opacity: 1, duration: 0.5 })
        .fromTo(heroH1Ref.current,
          { y: 40, opacity: 0 },
          { y: 0,  opacity: 1, duration: 0.7 }, "-=0.2")
        .fromTo(heroParaRef.current,
          { y: 24, opacity: 0 },
          { y: 0,  opacity: 1, duration: 0.55 }, "-=0.35")
        .fromTo(heroBtnsRef.current,
          { y: 20, opacity: 0, scale: 0.96 },
          { y: 0,  opacity: 1, scale: 1, duration: 0.5 }, "-=0.3")
        .fromTo(heroStatsRef.current,
          { y: 16, opacity: 0 },
          { y: 0,  opacity: 1, duration: 0.45 }, "-=0.25");
    });
    return () => ctx.revert();
  }, []);

  // ── GSAP ScrollTrigger: features cards stagger ──
  useEffect(() => {
    if (!featuresGridRef.current) return;
    const cards = featuresGridRef.current.querySelectorAll(".gsap-feature-card");
    const ctx = gsap.context(() => {
      gsap.fromTo(cards,
        { y: 50, opacity: 0, rotateX: 12 },
        {
          y: 0, opacity: 1, rotateX: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: featuresGridRef.current,
            start: "top 82%",
            toggleActions: "play none none none",
          },
        }
      );
    }, featuresGridRef);
    return () => ctx.revert();
  }, []);

  // Hover state ref for navbar
  const isHoveringNavRef = useRef(false);
  const hideNavTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Helper to start the auto-hide timer
  const startHideTimer = () => {
    if (hideNavTimeoutRef.current) clearTimeout(hideNavTimeoutRef.current);
    hideNavTimeoutRef.current = setTimeout(() => {
      // Only hide if we aren't currently hovering and we're scrolled down
      if (!isHoveringNavRef.current && window.scrollY > 20) {
        setNavVisible(false);
      }
    }, 2000);
  };

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY > 20) {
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

  return (
    <div className="min-h-screen bg-[color:var(--background)] flex flex-col">
      {/* Navigation */}
      <ResponsiveNavbar 
        onNavigate={onNavigate}
        isScrolled={isScrolled}
        navVisible={navVisible}
        isHoveringNavRef={isHoveringNavRef}
        hideNavTimeoutRef={hideNavTimeoutRef}
        startHideTimer={startHideTimer}
      />

      {/* Hero */}
      <section className="px-8 lg:px-16 pt-32 pb-16">
        <div className="max-w-6xl mx-auto w-full">
          <div className="max-w-3xl">
          <span ref={heroBadgeRef} className="inline-flex items-center gap-2 bg-black text-white text-xs rounded-full px-3 py-1 mb-6"
            style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>
            <CheckCircle2 size={12} />
            AF-HIT SCORE Certified
          </span>

          <h1 ref={heroH1Ref} className="text-[color:var(--jwb-heading)] mb-6 tracking-tighter" style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "clamp(3rem, 5.5vw, 4.5rem)", lineHeight: 1.05, letterSpacing: "-0.04em" }}>
            The Core of<br />
            Health App Certification
          </h1>

          <p ref={heroParaRef} className="text-lg text-[color:var(--muted-foreground)] mb-10 max-w-xl leading-7">
            Automated evaluation against Africa's digital health standards.
            Submit your repository, get certified in minutes.
          </p>



          <div ref={heroBtnsRef} className="flex flex-wrap items-center gap-4 mb-16">
            <Button variant="primary" onClick={() => onNavigate("signup")}>
              Start Free Evaluation <ArrowRight size={16} />
            </Button>
            <Button variant="secondary">
              <Play size={14} /> Watch Demo
            </Button>
          </div>

          {/* Stats */}
          <div ref={heroStatsRef} className="flex flex-wrap items-center gap-12">
            {[
              { value: "5", label: "Domains" },
              { value: "22", label: "Criteria" },
              { value: "4", label: "Levels" },
            ].map((stat, i, arr) => (
              <React.Fragment key={stat.label}>
                <div>
                  <p className="text-4xl" style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--jwb-heading)" }}>
                    <CountUp from={0} to={Number(stat.value)} duration={2} />
                  </p>
                  <p className="text-sm text-[color:var(--muted-foreground)] mt-1">{stat.label}</p>
                </div>
                {i < arr.length - 1 && <div className="w-px h-12 bg-[color:var(--border)]" />}
              </React.Fragment>
            ))}
          </div>
        </div>
        </div>
      </section>

      {/* Trusted By */}
      <section className="px-8 lg:px-16 py-12 border-b border-[#f0f0f0]">
        <div className="max-w-6xl mx-auto w-full">
          <p className="text-center text-xs font-semibold tracking-[0.18em] uppercase text-[color:var(--muted-foreground)] mb-8">
            Trusted by teams building on
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
            {[
              { domain: "epic.com", name: "Epic" },
              { domain: "oracle.com", name: "Oracle Health" },
              { domain: "philips.com", name: "Philips" },
              { domain: "microsoft.com", name: "Microsoft" },
              { domain: "aws.amazon.com", name: "AWS" },
              { domain: "github.com", name: "GitHub" },
              { domain: "google.com", name: "Google" },
            ].map(({ domain, name }) => (
              <div key={domain} className="flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity duration-300 grayscale hover:grayscale-0">
                <img
                  src={`https://cdn.brandfetch.io/${domain}/w/160/h/40?c=1id147t0MrnFsZ9YLdv`}
                  alt={name}
                  className="h-7 w-auto object-contain max-w-[120px]"
                  onError={(e) => {
                    // Fallback to text if logo fails
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                    (e.currentTarget.nextSibling as HTMLElement).style.display = 'block';
                  }}
                />
                <span className="hidden text-sm font-semibold text-[#9e9e9e]">{name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-[color:var(--card)] px-8 lg:px-16 py-20">
        <div className="max-w-6xl mx-auto w-full">
          <h2 className="text-center text-[color:var(--jwb-heading)] mb-4">Built for Health Developers</h2>
          <p className="text-center text-[color:var(--muted-foreground)] mb-14 max-w-xl mx-auto">
            Everything you need to get your health application certified and ready for deployment across Africa.
          </p>
          <div ref={featuresGridRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" style={{ perspective: '800px' }}>
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="gsap-feature-card bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
              <div className="w-10 h-10 border border-[color:var(--border)] rounded-lg flex items-center justify-center mb-4">
                <Icon size={20} strokeWidth={1.5} className="text-[color:var(--muted-foreground)]" />
              </div>
              <h4 className="text-[color:var(--jwb-heading)] mb-2">{title}</h4>
              <p className="text-sm text-[color:var(--muted-foreground)] leading-5">{desc}</p>
            </div>
          ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-8 lg:px-16 py-20 overflow-hidden">
        <style>{`
          @keyframes slideUpFade {
            from { opacity: 0; transform: translateY(32px) scale(0.97); }
            to   { opacity: 1; transform: translateY(0) scale(1); }
          }
          @keyframes shimmerBeam {
            0%   { transform: translateX(-120%); }
            100% { transform: translateX(520%); }
          }
          @keyframes pingRing {
            0%   { transform: scale(1);   opacity: 0.6; }
            100% { transform: scale(2.2); opacity: 0; }
          }
          @keyframes lineFill {
            from { transform: scaleX(0); }
            to   { transform: scaleX(1); }
          }
          .hiw-card {
            opacity: 0;
            animation: slideUpFade 0.6s cubic-bezier(0.22,1,0.36,1) forwards;
          }
          .hiw-line-fill {
            transform-origin: left;
            animation: lineFill 1.2s cubic-bezier(0.22,1,0.36,1) forwards;
            animation-delay: 0.2s;
          }
          .hiw-shimmer {
            animation: shimmerBeam 2.4s ease-in-out infinite;
            animation-delay: 1.5s;
          }
          .hiw-ping {
            animation: pingRing 1.4s cubic-bezier(0,0,0.2,1) infinite;
          }
        `}</style>
        <div className="max-w-6xl mx-auto w-full">
          <h2 className="text-center text-[#212121] mb-14">How It Works</h2>

          {/* ── Desktop ── */}
          <div className="hidden lg:block relative">
            {/* Grey track */}
            <div className="absolute top-7 left-[12.5%] right-[12.5%] h-[2px] bg-[#e8e8e8] z-0 rounded-full overflow-hidden">
              {/* Black fill growing left→right */}
              <div className="hiw-line-fill h-full bg-[#111] relative overflow-hidden">
                {/* Shimmer beam sliding across */}
                <div className="hiw-shimmer absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-[-20deg]" />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-8 relative z-10">
              {steps.map((step, idx) => (
                <div
                  key={step.num}
                  className="hiw-card flex flex-col items-center text-center"
                  style={{ animationDelay: `${0.1 + idx * 0.15}s` }}
                >
                  <div className="relative mb-5">
                    <div
                      className="hiw-ping absolute inset-0 rounded-full border border-black/25"
                      style={{ animationDelay: `${1.4 + idx * 0.7}s`, animationDuration: '2s' }}
                    />
                    <div className="w-14 h-14 rounded-full border-2 border-black bg-white flex items-center justify-center shadow-sm relative z-10">
                      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1rem" }}>{step.num}</span>
                    </div>
                  </div>
                  <h4 className="text-[#212121] mb-2">{step.title}</h4>
                  <p className="text-sm text-[#757575] leading-5">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Mobile / Tablet ── */}
          <div className="lg:hidden flex flex-col gap-0">
            {steps.map((step, idx) => (
              <div
                key={step.num}
                className="hiw-card flex gap-5 items-start"
                style={{ animationDelay: `${idx * 0.18}s` }}
              >
                <div className="flex flex-col items-center flex-shrink-0">
                  <div className="relative">
                    <div
                      className="hiw-ping absolute inset-0 rounded-full border border-black/25"
                      style={{ animationDelay: `${1.4 + idx * 0.7}s`, animationDuration: '2s' }}
                    />
                    <div className="w-12 h-12 rounded-full border-2 border-black flex items-center justify-center bg-white z-10 relative">
                      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem" }}>{step.num}</span>
                    </div>
                  </div>
                  {idx < steps.length - 1 && (
                    <div className="w-[2px] flex-1 min-h-[48px] bg-[#e0e0e0] my-2 mx-auto" />
                  )}
                </div>
                <div className="pb-10">
                  <h4 className="text-[#212121] mb-2 mt-2">{step.title}</h4>
                  <p className="text-sm text-[#757575] leading-5">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* Latest Updates */}
      <section className="px-8 lg:px-16 py-20 bg-white">
        <div className="max-w-6xl mx-auto w-full">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 border-b border-[#eeeeee] pb-6">
            <div>
              <h2 className="text-[#212121] mb-2">Latest Updates</h2>
              <p className="text-[#757575]">Track our platform enhancements and new compliance standards.</p>
            </div>
            <Button variant="ghost" className="mt-4 md:mt-0 text-sm flex items-center gap-1 group" onClick={() => onNavigate("changelog")}>
              View full changelog <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="flex flex-col group cursor-pointer">
              <span className="text-xs font-semibold text-[#9e9e9e] mb-3 font-mono tracking-wider">OCT 24, 2026</span>
              <h4 className="text-[#212121] mb-3 group-hover:text-black transition-colors">FHIR R4 Validation Suite v2.0</h4>
              <p className="text-sm text-[#757575] leading-relaxed mb-5 flex-1">
                We've completely overhauled our FHIR validation engine. It now supports ultra-fast concurrent checking of 500+ resource endpoints and provides inline code snippets for faster remediation.
              </p>
              <div className="flex items-center gap-2">
                <span className="bg-[#f5f5f5] text-[#424242] text-[10px] uppercase font-bold px-2 py-1 rounded">Platform</span>
                <span className="bg-[#e3f2fd] text-[#1976d2] text-[10px] uppercase font-bold px-2 py-1 rounded">FHIR R4</span>
              </div>
            </div>

            <div className="flex flex-col group cursor-pointer">
              <span className="text-xs font-semibold text-[#9e9e9e] mb-3 font-mono tracking-wider">SEP 12, 2026</span>
              <h4 className="text-[#212121] mb-3 group-hover:text-black transition-colors">SMART Guidelines Integration</h4>
              <p className="text-sm text-[#757575] leading-relaxed mb-5 flex-1">
                JWB CORE now automatically scans your clinical decision logic against the latest WHO SMART Guidelines, ensuring your algorithms meet global clinical safety standards.
              </p>
              <div className="flex items-center gap-2">
                <span className="bg-[#f5f5f5] text-[#424242] text-[10px] uppercase font-bold px-2 py-1 rounded">Compliance</span>
                <span className="bg-[#e8f5e9] text-[#2e7d32] text-[10px] uppercase font-bold px-2 py-1 rounded">WHO SMART</span>
              </div>
            </div>

            <div className="flex flex-col group cursor-pointer">
              <span className="text-xs font-semibold text-[#9e9e9e] mb-3 font-mono tracking-wider">AUG 05, 2026</span>
              <h4 className="text-[#212121] mb-3 group-hover:text-black transition-colors">Automated App Store Evidence Packs</h4>
              <p className="text-sm text-[#757575] leading-relaxed mb-5 flex-1">
                Passing app store reviews just got easier. Generate one-click evidence packs specifically formatted for Apple Health and Google Play medical app submission requirements.
              </p>
              <div className="flex items-center gap-2">
                <span className="bg-[#f5f5f5] text-[#424242] text-[10px] uppercase font-bold px-2 py-1 rounded">Feature</span>
                <span className="bg-[#fff3e0] text-[#e65100] text-[10px] uppercase font-bold px-2 py-1 rounded">Mobile</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="bg-[#fafafa] px-8 lg:px-16 py-20">
        <div className="max-w-6xl mx-auto w-full">
          <h2 className="text-center text-[#212121] mb-4">Who is JWB CORE For?</h2>
          <p className="text-center text-[#757575] mb-14 max-w-xl mx-auto">
            Our certification standards are designed to support a wide range of digital health solutions across Africa.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {useCases.map((uc) => (
              <div key={uc.title} className="bg-white border border-[#eeeeee] p-8 rounded-xl shadow-sm text-center flex flex-col items-center hover:shadow-md transition-shadow">
                <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center mb-5 text-white">
                  <uc.icon size={20} strokeWidth={1.5} />
                </div>
                <h4 className="text-[#212121] mb-3">{uc.title}</h4>
                <p className="text-sm text-[#757575] leading-relaxed">{uc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="px-8 lg:px-16 py-20">
        <div className="max-w-6xl mx-auto w-full">
          <h2 className="text-center text-[#212121] mb-14">Trusted by Digital Health Pioneers</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((test, i) => (
              <div key={i} className="border border-[#eeeeee] rounded-xl p-8 flex flex-col justify-between">
                <div>
                  <div className="flex text-black mb-4">
                    {[...Array(5)].map((_, idx) => <Star key={idx} size={16} fill="currentColor" />)}
                  </div>
                  <p className="text-[#424242] leading-7 italic mb-8">"{test.quote}"</p>
                </div>
                <div>
                  <p className="font-semibold text-[#212121]">{test.author}</p>
                  <p className="text-sm text-[#757575]">{test.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-[#fafafa] px-8 lg:px-16 py-20">
        <div className="max-w-3xl mx-auto w-full">
          <h2 className="text-center text-[#212121] mb-10">Frequently Asked Questions</h2>
          <div className="flex flex-col gap-4">
            {faqs.map((faq, i) => (
              <div key={i} className="border border-[#eeeeee] bg-white rounded-xl overflow-hidden transition-all duration-200">
                <button
                  className="w-full px-6 py-5 text-left flex items-center justify-between focus:outline-none"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="font-medium text-[#212121]">{faq.q}</span>
                  <ChevronDown
                    size={20}
                    className={`text-[#757575] transition-transform duration-200 ${openFaq === i ? "rotate-180" : ""}`}
                  />
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-5 text-sm text-[#616161] leading-relaxed border-t border-[#eeeeee] pt-4">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Analytics */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 py-20 border-t border-[#eeeeee]">
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 bg-[#111111] text-white text-xs font-semibold px-3 py-1 rounded-full mb-4">
            <Activity size={11} /> Live Platform Metrics
          </div>
          <h2 className="text-4xl font-black text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
            Trusted by the ecosystem.
          </h2>
          <p className="text-[#616161] max-w-2xl text-lg">
            See how developers are using JWB CORE to validate and certify their healthcare applications in real-time.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <p className="text-sm font-medium text-[#757575]">Overall Compliance Score</p>
            <div className="flex items-end gap-3 mt-2">
              <span className="text-3xl font-black text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>98%</span>
              <span className="flex items-center text-sm font-medium text-[#757575] mb-1">
                <ArrowUpRight size={16} /> 6.1%
              </span>
            </div>
          </Card>
          <Card>
            <p className="text-sm font-medium text-[#757575]">Total Scans (30d)</p>
            <div className="flex items-end gap-3 mt-2">
              <span className="text-3xl font-black text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>12.4k</span>
              <span className="flex items-center text-sm font-medium text-[#757575] mb-1">
                <ArrowUpRight size={16} /> 12%
              </span>
            </div>
          </Card>
          <Card>
            <p className="text-sm font-medium text-[#757575]">Critical Failures Prevented</p>
            <div className="flex items-end gap-3 mt-2">
              <span className="text-3xl font-black text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>4,192</span>
              <span className="flex items-center text-sm font-medium text-[#757575] mb-1">
                <ArrowUpRight size={16} /> 2%
              </span>
            </div>
          </Card>
        </div>

        <Card className="mb-6">
          <div className="mb-6">
            <h3 className="font-semibold text-[#111111]">Compliance Score vs Scan Volume</h3>
            <p className="text-sm text-[#757575]">Tracking performance metrics over the last 7 months.</p>
          </div>
          <LineChart 
            data={[
              { date: "Jan 23", "Compliance Score": 82, "Scan Volume": 120 },
              { date: "Feb 23", "Compliance Score": 85, "Scan Volume": 150 },
              { date: "Mar 23", "Compliance Score": 88, "Scan Volume": 200 },
              { date: "Apr 23", "Compliance Score": 87, "Scan Volume": 180 },
              { date: "May 23", "Compliance Score": 92, "Scan Volume": 220 },
              { date: "Jun 23", "Compliance Score": 95, "Scan Volume": 250 },
              { date: "Jul 23", "Compliance Score": 98, "Scan Volume": 310 },
            ]}
            index="date"
            categories={["Compliance Score", "Scan Volume"]}
            colors={["#111111", "#e0e0e0"]}
            valueFormatter={(val: number) => val.toString()}
          />
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <div className="mb-6">
              <h3 className="font-semibold text-[#111111]">Check Distribution</h3>
              <p className="text-sm text-[#757575]">Volume of checks processed per engine module.</p>
            </div>
            <BarChart
              data={[
                { name: "FHIR Scanner", "Total Checks": 1400 },
                { name: "Privacy Engine", "Total Checks": 890 },
                { name: "SMART Logic", "Total Checks": 650 },
                { name: "Evidence Packs", "Total Checks": 420 },
              ]}
              index="name"
              categories={["Total Checks"]}
              colors={["#111111"]}
              valueFormatter={(val: number) => val.toString()}
            />
          </Card>
          
          <Card>
            <div className="mb-6">
              <h3 className="font-semibold text-[#111111]">Recent Scan Outcomes</h3>
              <p className="text-sm text-[#757575]">Pass, warning, and failure rates from the last 24h.</p>
            </div>
            <div className="flex flex-col md:flex-row items-center justify-between">
              <div className="w-full md:w-1/2">
                <DonutChart
                  data={[
                    { name: "Passed", value: 85 },
                    { name: "Warnings", value: 10 },
                    { name: "Failed", value: 5 },
                  ]}
                  category="value"
                  index="name"
                  colors={["#111111", "#9e9e9e", "#eeeeee"]}
                  valueFormatter={(val: number) => `${val}%`}
                  className="h-64"
                />
              </div>
              <div className="w-full md:w-1/2 mt-4 md:mt-0 flex flex-col gap-4 pl-0 md:pl-8">
                {[
                  { name: "Passed", value: 85, color: "bg-[#111111]" },
                  { name: "Warnings", value: 10, color: "bg-[#9e9e9e]" },
                  { name: "Failed", value: 5, color: "bg-[#eeeeee] border border-[#e0e0e0]" },
                ].map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${item.color}`} />
                      <span className="text-sm text-[#424242] font-medium">{item.name}</span>
                    </div>
                    <span className="font-semibold text-[#111111]">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-black px-8 lg:px-16 py-16 text-center">
        <div className="max-w-6xl mx-auto w-full">
          <h2 className="text-white mb-4">Ready to Certify Your Health App?</h2>
          <p className="text-[#9e9e9e] mb-8 max-w-md mx-auto">
            Join developers across Africa who trust JWB Core for health app compliance.
          </p>
          <Button
            variant="secondary"
            className="bg-white text-black border-white hover:bg-[#fafafa] px-8"
            onClick={() => onNavigate("signup")}
          >
            Get Started Free <ArrowRight size={16} />
          </Button>
        </div>
      </section>

      <Footer onNavigate={onNavigate} />

      {/* Cookies Pop-up */}
      {showCookies && (
        <div className="fixed bottom-6 right-6 z-[100] max-w-[360px] bg-white border border-[#eeeeee] p-5 rounded-2xl shadow-2xl flex flex-col gap-4 animate-in slide-in-from-right-5 fade-in duration-500">
          <div className="flex items-start justify-between">
            <h4 className="text-[#212121] font-semibold text-sm">We value your privacy</h4>
            <button onClick={() => setShowCookies(false)} className="text-[#9e9e9e] hover:text-black transition-colors -mt-1 -mr-1 p-1">
              <X size={16} />
            </button>
          </div>
          <p className="text-xs text-[#757575] leading-relaxed">
            We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.
          </p>
          <div className="flex gap-3 mt-1">
            <Button variant="ghost" className="flex-1 text-xs py-2 h-auto" onClick={() => setShowCookieSettings(true)}>
              Manage Settings
            </Button>
            <Button variant="primary" className="flex-1 text-xs py-2 h-auto bg-black text-white hover:bg-[#222]" onClick={handleAcceptCookies}>
              Accept All
            </Button>
          </div>
        </div>
      )}

      {/* Cookie Settings Modal */}
      {showCookieSettings && (
        <div className="fixed inset-0 z-[200] bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-[#eeeeee] flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#111111]">Privacy Preference Center</h3>
              <button onClick={() => setShowCookieSettings(false)} className="text-[#9e9e9e] hover:text-black transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh] space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-[#212121] mb-1">Strictly Necessary Cookies</h4>
                  <p className="text-sm text-[#757575] leading-relaxed">Always Active. These cookies are required for the website to function securely and properly.</p>
                </div>
                <span className="text-[10px] font-bold text-[#1976d2] bg-[#e3f2fd] px-2 py-1 rounded uppercase tracking-wide flex-shrink-0 ml-4 mt-1">Always Active</span>
              </div>
              
              <div className="flex items-start justify-between border-t border-[#eeeeee] pt-6">
                <div className="pr-6">
                  <h4 className="font-semibold text-[#212121] mb-1">Analytics Cookies</h4>
                  <p className="text-sm text-[#757575] leading-relaxed">Help us improve our website by securely collecting and reporting information on its usage.</p>
                </div>
                <input type="checkbox" defaultChecked className="mt-1.5 w-4 h-4 accent-black cursor-pointer flex-shrink-0" />
              </div>
              
              <div className="flex items-start justify-between border-t border-[#eeeeee] pt-6">
                <div className="pr-6">
                  <h4 className="font-semibold text-[#212121] mb-1">Marketing Cookies</h4>
                  <p className="text-sm text-[#757575] leading-relaxed">Used to track visitors across websites to display relevant and engaging advertisements.</p>
                </div>
                <input type="checkbox" defaultChecked className="mt-1.5 w-4 h-4 accent-black cursor-pointer flex-shrink-0" />
              </div>
            </div>
            <div className="p-6 border-t border-[#eeeeee] bg-[#fafafa] flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setShowCookieSettings(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                setShowCookieSettings(false);
                handleAcceptCookies();
              }}>Save Preferences</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
