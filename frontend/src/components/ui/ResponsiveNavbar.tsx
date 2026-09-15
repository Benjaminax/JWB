import React, { useState, useRef } from "react";
import { ArrowRight, CheckCircle2, GitBranch, Scan, FileCheck, Award, Video, Database, Shield, ChevronDown, Github, BookOpen, LifeBuoy, History, Newspaper, Link as LinkIcon, X, Menu } from "lucide-react";
import { Button } from "../ui";
import GlassSurface from "../layout/GlassSurface";

interface ResponsiveNavbarProps {
  onNavigate: (page: string) => void;
  isScrolled: boolean;
  navVisible: boolean;
  isHoveringNavRef: React.MutableRefObject<boolean>;
  hideNavTimeoutRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
  startHideTimer: () => void;
}

function MobileAccordion({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#f5f5f5] font-medium text-[#212121] transition-colors flex items-center justify-between"
      >
        {label}
        <div className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
          {icon}
        </div>
      </button>
      {open && <div className="space-y-1 pl-4">{children}</div>}
    </div>
  );
}

function MobileSubItem({
  icon,
  onClick,
  children,
}: {
  icon: React.ReactNode;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#f5f5f5] transition-colors flex items-center gap-3 text-[#424242]"
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

export function ResponsiveNavbar({
  onNavigate,
  isScrolled,
  navVisible,
  isHoveringNavRef,
  hideNavTimeoutRef,
  startHideTimer,
}: ResponsiveNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileNavClick = (page: string) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Desktop & Tablet Navbar */}
      <header
        onMouseEnter={() => {
          isHoveringNavRef.current = true;
          if (hideNavTimeoutRef.current) clearTimeout(hideNavTimeoutRef.current);
        }}
        onMouseLeave={() => {
          isHoveringNavRef.current = false;
          if (window.scrollY > 20) {
            startHideTimer();
          }
        }}
        className={`h-[72px] fixed top-0 left-0 right-0 z-50 transition-transform duration-500 ease-in-out ${navVisible ? "translate-y-0" : "-translate-y-full"
          } ${!isScrolled ? "bg-white border-b border-[#eeeeee]" : ""}`}
      >
        {isScrolled && (
          <div className="absolute inset-0 z-[-1]">
            <GlassSurface
              width="100%"
              height={72}
              borderRadius={0}
              blur={1}
              distortionScale={0}
              backgroundOpacity={0.4}
              className="border-b border-[#eeeeee]/50 shadow-sm"
            />
          </div>
        )}
        <div className="px-4 md:px-8 lg:px-16 w-full h-full relative z-10">
          <div className="max-w-6xl mx-auto w-full h-full flex items-center justify-between">
            {/* Logo & App Name */}
            <div
              className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => window.location.href = "/"}
            >
              <img src="/logo.svg" alt="JWB Core Logo" className="h-14 w-auto" />
              <span className="hidden lg:block text-2xl" style={{ fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "-0.02em", color: "#000000" }}>
                JWB CORE
              </span>
            </div>

            {/* Desktop Menu - Hidden on lg and below */}
            <div className="hidden xl:flex items-center h-full gap-2">
              {/* Products Mega Menu Dropdown */}
              <div className="group h-full flex items-center">
                <Button variant="ghost" className="flex items-center gap-1">
                  Products <ChevronDown size={14} className="opacity-60 group-hover:rotate-180 transition-transform" />
                </Button>

                <div className="absolute top-[calc(100%)] left-0 w-full flex justify-center pt-2 opacity-0 pointer-events-none group-hover:pointer-events-auto group-hover:opacity-100 transition-all duration-200 z-50">
                  <div className="bg-white/85 backdrop-blur-xl text-[#212121] rounded-2xl shadow-xl w-[860px] border border-white/40 ring-1 ring-black/5 flex flex-col">
                    <div className="p-7 grid grid-cols-3 gap-8">
                      {/* Column 1 */}
                      <div>
                        <h6 className="text-[11px] font-semibold text-[#9e9e9e] tracking-widest uppercase mb-4 px-2">
                          CORE ENGINE
                        </h6>
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => onNavigate("products#fhir-scanner")}
                            className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                          >
                            <Scan size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                            <div>
                              <div className="font-semibold text-sm mb-1 text-[#212121]">FHIR R4 Scanner</div>
                              <div className="text-xs text-[#757575] leading-relaxed">Automated resource checks.</div>
                            </div>
                          </button>
                          <button
                            onClick={() => onNavigate("products#smart-guidelines")}
                            className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                          >
                            <CheckCircle2 size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                            <div>
                              <div className="font-semibold text-sm mb-1 text-[#212121]">SMART Guidelines</div>
                              <div className="text-xs text-[#757575] leading-relaxed">WHO clinical logic validation.</div>
                            </div>
                          </button>
                          <button
                            onClick={() => onNavigate("products#privacy-engine")}
                            className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                          >
                            <Shield size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                            <div>
                              <div className="font-semibold text-sm mb-1 text-[#212121]">Privacy Engine</div>
                              <div className="text-xs text-[#757575] leading-relaxed">Catch HIPAA/GDPR risks instantly.</div>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Column 2 */}
                      <div>
                        <h6 className="text-[11px] font-semibold text-[#9e9e9e] tracking-widest uppercase mb-4 px-2">
                          APP STORE READY
                        </h6>
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => onNavigate("products#evidence-packs")}
                            className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                          >
                            <FileCheck size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                            <div>
                              <div className="font-semibold text-sm mb-1 text-[#212121] flex items-center gap-2">
                                Evidence Packs{" "}
                                <span className="text-[9px] bg-[#e3f2fd] text-[#1976d2] px-1.5 py-0.5 rounded font-bold tracking-wider">
                                  NEW
                                </span>
                              </div>
                              <div className="text-xs text-[#757575] leading-relaxed">Auto-generate Apple/Google forms.</div>
                            </div>
                          </button>
                          <button
                            onClick={() => onNavigate("products#afhit-certs")}
                            className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                          >
                            <Award size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                            <div>
                              <div className="font-semibold text-sm mb-1 text-[#212121]">AF-HIT Certs</div>
                              <div className="text-xs text-[#757575] leading-relaxed">National health compliance tiers.</div>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Column 3 */}
                      <div>
                        <h6 className="text-[11px] font-semibold text-[#9e9e9e] tracking-widest uppercase mb-4 px-2">
                          DEVELOPER
                        </h6>
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => onNavigate("products#cicd-actions")}
                            className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                          >
                            <GitBranch size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                            <div>
                              <div className="font-semibold text-sm mb-1 text-[#212121] flex items-center gap-2">
                                CI/CD Actions{" "}
                                <span className="text-[9px] bg-[#e3f2fd] text-[#1976d2] px-1.5 py-0.5 rounded font-bold tracking-wider">
                                  NEW
                                </span>
                              </div>
                              <div className="text-xs text-[#757575] leading-relaxed">Automate checks on every push.</div>
                            </div>
                          </button>
                          <button
                            onClick={() => onNavigate("products#cli-tool")}
                            className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                          >
                            <Github size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                            <div>
                              <div className="font-semibold text-sm mb-1 text-[#212121]">CLI Tool</div>
                              <div className="text-xs text-[#757575] leading-relaxed">Run validations locally offline.</div>
                            </div>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#eeeeee] bg-[#fafafa]/50 p-4 rounded-b-2xl">
                      <button
                        onClick={() => onNavigate("products")}
                        className="flex w-full items-center justify-between text-sm font-medium text-[#212121] hover:text-black px-3 transition-colors group/btn"
                      >
                        <span>
                          View all <span className="italic font-normal">products</span> — every tool, one directory
                        </span>
                        <ArrowRight size={16} className="text-[#9e9e9e] group-hover/btn:translate-x-1 group-hover/btn:text-black transition-all" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <Button variant="ghost" onClick={() => onNavigate("how-it-works")}>
                How It Works
              </Button>

              {/* Use Cases Dropdown */}
              <div className="group h-full flex items-center">
                <Button variant="ghost" className="flex items-center gap-1">
                  Use Cases <ChevronDown size={14} className="opacity-60 group-hover:rotate-180 transition-transform" />
                </Button>

                <div className="absolute top-[calc(100%)] left-0 w-full flex justify-center pt-2 opacity-0 pointer-events-none group-hover:pointer-events-auto group-hover:opacity-100 transition-all duration-200 z-50">
                  <div className="bg-white/85 backdrop-blur-xl text-[#212121] p-6 rounded-2xl shadow-xl w-[640px] border border-white/40 ring-1 ring-black/5 flex gap-6">
                    <div className="flex-1">
                      <h6 className="text-[11px] font-semibold text-[#9e9e9e] tracking-widest uppercase mb-4 px-2">
                        Use Cases
                      </h6>
                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => onNavigate("use-cases#telemedicine")}
                          className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                        >
                          <Video size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                          <div>
                            <div className="font-semibold text-sm mb-1 text-[#212121]">Telemedicine</div>
                            <div className="text-xs text-[#757575] leading-relaxed">Certify video consult apps for FHIR data exchange.</div>
                          </div>
                        </button>
                        <button
                          onClick={() => onNavigate("use-cases#emr")}
                          className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                        >
                          <Database size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                          <div>
                            <div className="font-semibold text-sm mb-1 text-[#212121]">EMR / EHR Systems</div>
                            <div className="text-xs text-[#757575] leading-relaxed">Ensure core systems meet interoperability standards.</div>
                          </div>
                        </button>
                        <button
                          onClick={() => onNavigate("use-cases#portals")}
                          className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                        >
                          <Scan size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                          <div>
                            <div className="font-semibold text-sm mb-1 text-[#212121]">Patient Portals</div>
                            <div className="text-xs text-[#757575] leading-relaxed">Verify secure access and data privacy compliance.</div>
                          </div>
                        </button>
                        <button
                          onClick={() => onNavigate("use-cases#wearables")}
                          className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 rounded-xl transition-colors group/item w-full text-left"
                        >
                          <FileCheck size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                          <div>
                            <div className="font-semibold text-sm mb-1 text-[#212121]">Wearables & IoT</div>
                            <div className="text-xs text-[#757575] leading-relaxed">Validate device data streams against health protocols.</div>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="w-[220px] bg-[#fafafa]/80 rounded-xl p-5 flex flex-col justify-between border border-[#eeeeee]">
                      <div>
                        <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center mb-4 shadow-md">
                          <Shield size={18} className="text-white" />
                        </div>
                        <h4 className="text-sm font-semibold text-[#212121] mb-2 leading-tight">Don't know where you fit?</h4>
                        <p className="text-xs text-[#757575] leading-relaxed">
                          Take our 2-minute assessment to find the exact certification path for your healthcare application.
                        </p>
                      </div>
                      <button onClick={() => onNavigate("use-cases")} className="text-xs font-semibold text-black flex items-center gap-1 hover:gap-2 transition-all mt-6">
                        View all use cases <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Resources Dropdown */}
              <div className="group h-full flex items-center">
                <Button variant="ghost" className="flex items-center gap-1">
                  Resources <ChevronDown size={14} className="opacity-60 group-hover:rotate-180 transition-transform" />
                </Button>

                <div className="absolute top-[calc(100%)] left-0 w-full flex justify-center pt-2 opacity-0 pointer-events-none group-hover:pointer-events-auto group-hover:opacity-100 transition-all duration-200 z-50">
                  <div className="bg-white/85 backdrop-blur-xl text-[#212121] p-7 rounded-2xl shadow-xl w-[580px] border border-white/40 ring-1 ring-black/5">
                    <h6 className="text-[11px] font-semibold text-[#9e9e9e] tracking-widest uppercase mb-5 px-2">
                      Resources
                    </h6>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-7">
                      <button
                        onClick={() => onNavigate("docs-getting-started")}
                        className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 -m-2 rounded-xl transition-colors group/item w-full text-left"
                      >
                        <BookOpen size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                        <div>
                          <div className="font-semibold text-sm mb-1 text-[#212121]">Documentation</div>
                          <div className="text-xs text-[#757575] leading-relaxed">FHIR specs, REST API references, and CQL logic guides.</div>
                        </div>
                      </button>

                      <button
                        onClick={() => onNavigate("help-center")}
                        className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 -m-2 rounded-xl transition-colors group/item w-full text-left"
                      >
                        <LifeBuoy size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                        <div>
                          <div className="font-semibold text-sm mb-1 text-[#212121]">Help Center</div>
                          <div className="text-xs text-[#757575] leading-relaxed">Step-by-step guidance for passing compliance criteria.</div>
                        </div>
                      </button>

                      <button
                        onClick={() => onNavigate("changelog")}
                        className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 -m-2 rounded-xl transition-colors group/item text-left w-full"
                      >
                        <History size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                        <div>
                          <div className="font-semibold text-sm mb-1 text-[#212121]">Changelog</div>
                          <div className="text-xs text-[#757575] leading-relaxed">Latest updates to WHO guidelines and tech standards.</div>
                        </div>
                      </button>

                      <button
                        onClick={() => onNavigate("blog")}
                        className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 -m-2 rounded-xl transition-colors group/item text-left w-full"
                      >
                        <Newspaper size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                        <div>
                          <div className="font-semibold text-sm mb-1 text-[#212121]">Blog</div>
                          <div className="text-xs text-[#757575] leading-relaxed">News on App Store policies and African tech regulations.</div>
                        </div>
                      </button>

                      <button
                        onClick={() => onNavigate("products#cicd-actions")}
                        className="flex items-start gap-3 hover:bg-[#f5f5f5]/80 p-2 -m-2 rounded-xl transition-colors group/item text-left w-full"
                      >
                        <LinkIcon size={18} className="text-[#9e9e9e] mt-0.5 group-hover/item:text-black transition-colors" />
                        <div>
                          <div className="font-semibold text-sm mb-1 text-[#212121]">Integrations</div>
                          <div className="text-xs text-[#757575] leading-relaxed">Connect JWB CORE with GitHub, GitLab, and your EMR.</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <Button variant="ghost" onClick={() => onNavigate("pricing")}>
                Pricing
              </Button>
            </div>

            {/* Right Side: Auth + Hamburger */}
            <div className="flex items-center gap-2 lg:gap-4">
              {/* Desktop Auth Buttons - Hidden on lg and below */}
              <div className="hidden xl:flex items-center gap-4">
                <button
                  onClick={() => onNavigate("login")}
                  className="flex items-center gap-2 text-sm font-medium text-[#424242] hover:text-black transition-colors"
                >
                  <Github size={18} />
                  Sign in
                </button>
                <div className="w-px h-5 bg-[#eeeeee]" />
                <Button variant="primary" onClick={() => onNavigate("signup")}>
                  Get Started
                </Button>
              </div>

              {/* Mobile Hamburger Menu - Hidden on xl and above */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="xl:hidden p-2 hover:bg-[#f5f5f5] rounded-lg transition-colors"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-[72px] z-40 xl:hidden">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />

          {/* Menu Content */}
          <div className="relative bg-white border-b border-[#eeeeee] shadow-xl max-h-[calc(100vh-72px)] overflow-y-auto">
            <nav className="p-4 space-y-1">
              {/* Products */}
              <MobileAccordion label="Products" icon={<ChevronDown size={16} />}>
                <MobileSubItem icon={<Scan size={16} />} onClick={() => handleMobileNavClick("products#fhir-scanner")}>
                  FHIR R4 Scanner
                </MobileSubItem>
                <MobileSubItem icon={<CheckCircle2 size={16} />} onClick={() => handleMobileNavClick("products#smart-guidelines")}>
                  SMART Guidelines
                </MobileSubItem>
                <MobileSubItem icon={<Shield size={16} />} onClick={() => handleMobileNavClick("products#privacy-engine")}>
                  Privacy Engine
                </MobileSubItem>
                <MobileSubItem icon={<FileCheck size={16} />} onClick={() => handleMobileNavClick("products#evidence-packs")}>
                  Evidence Packs
                </MobileSubItem>
                <MobileSubItem icon={<Award size={16} />} onClick={() => handleMobileNavClick("products#afhit-certs")}>
                  AF-HIT Certs
                </MobileSubItem>
                <MobileSubItem icon={<GitBranch size={16} />} onClick={() => handleMobileNavClick("products#cicd-actions")}>
                  CI/CD Actions
                </MobileSubItem>
                <MobileSubItem icon={<Github size={16} />} onClick={() => handleMobileNavClick("products#cli-tool")}>
                  CLI Tool
                </MobileSubItem>
              </MobileAccordion>

              {/* How It Works */}
              <button
                type="button"
                onClick={() => handleMobileNavClick("how-it-works")}
                className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#f5f5f5] font-medium text-[#212121] transition-colors"
              >
                How It Works
              </button>

              {/* Use Cases */}
              <MobileAccordion label="Use Cases" icon={<ChevronDown size={16} />}>
                <MobileSubItem icon={<Video size={16} />} onClick={() => handleMobileNavClick("use-cases#telemedicine")}>
                  Telemedicine
                </MobileSubItem>
                <MobileSubItem icon={<Database size={16} />} onClick={() => handleMobileNavClick("use-cases#emr")}>
                  EMR / EHR Systems
                </MobileSubItem>
                <MobileSubItem icon={<Scan size={16} />} onClick={() => handleMobileNavClick("use-cases#portals")}>
                  Patient Portals
                </MobileSubItem>
                <MobileSubItem icon={<FileCheck size={16} />} onClick={() => handleMobileNavClick("use-cases#wearables")}>
                  Wearables & IoT
                </MobileSubItem>
              </MobileAccordion>

              {/* Resources */}
              <MobileAccordion label="Resources" icon={<ChevronDown size={16} />}>
                <MobileSubItem icon={<BookOpen size={16} />} onClick={() => handleMobileNavClick("docs-getting-started")}>
                  Documentation
                </MobileSubItem>
                <MobileSubItem icon={<LifeBuoy size={16} />} onClick={() => handleMobileNavClick("help-center")}>
                  Help Center
                </MobileSubItem>
                <MobileSubItem icon={<History size={16} />} onClick={() => handleMobileNavClick("changelog")}>
                  Changelog
                </MobileSubItem>
                <MobileSubItem icon={<Newspaper size={16} />} onClick={() => handleMobileNavClick("blog")}>
                  Blog
                </MobileSubItem>
                <MobileSubItem icon={<LinkIcon size={16} />} onClick={() => handleMobileNavClick("products#cicd-actions")}>
                  Integrations
                </MobileSubItem>
              </MobileAccordion>

              {/* Pricing */}
              <button
                type="button"
                onClick={() => handleMobileNavClick("pricing")}
                className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#f5f5f5] font-medium text-[#212121] transition-colors"
              >
                Pricing
              </button>

              {/* Divider */}
              <div className="my-2 border-t border-[#eeeeee]" />

              {/* Sign in */}
              <button
                type="button"
                onClick={() => handleMobileNavClick("login")}
                className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#f5f5f5] font-medium text-[#424242] transition-colors flex items-center gap-2"
              >
                <Github size={18} />
                Sign in
              </button>

              {/* Get Started - Full Width */}
              <button
                type="button"
                onClick={() => handleMobileNavClick("signup")}
                className="w-full mt-4 bg-black text-white px-4 py-3 rounded-lg font-semibold hover:bg-[#222] transition-colors"
              >
                Get Started
              </button>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
