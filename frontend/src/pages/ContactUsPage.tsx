import React, { useState, useEffect, useRef } from "react";
import { Mail, MessageSquare, Phone, MapPin, Send, CheckCircle2, ArrowRight } from "lucide-react";
import { Footer } from "../components/layout/Footer";
import { ResponsiveNavbar } from "../components/ui/ResponsiveNavbar";
import { Button } from "../components/ui";

interface ContactUsPageProps {
  onNavigate: (page: string) => void;
}

export function ContactUsPage({ onNavigate }: ContactUsPageProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const isHoveringNavRef = useRef(false);
  const hideNavTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [formState, setFormState] = useState({
    name: "",
    email: "",
    subject: "support",
    message: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      setFormState({ name: "", email: "", subject: "support", message: "" });
    }, 1500);
  };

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
        <div className="bg-[#fafafa] border-b border-[#eeeeee] pt-32 pb-16 px-8 lg:px-16 text-center">
          <h1 className="text-4xl md:text-5xl font-black text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
            Get in Touch
          </h1>
          <p className="text-lg text-[#616161] max-w-2xl mx-auto">
            Whether you have a question about pricing, compliance standards, or need technical support, our team is ready to help.
          </p>
        </div>

        <div className="max-w-6xl mx-auto px-8 lg:px-16 mt-16 grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Contact Information */}
          <div className="lg:col-span-1 space-y-8">
            <h3 className="text-2xl font-bold text-[#111111]">Contact Information</h3>
            <p className="text-[#616161] leading-relaxed">
              We aim to respond to all inquiries within 24 hours during standard business days.
            </p>
            
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center shrink-0">
                  <Mail size={18} className="text-[#111111]" />
                </div>
                <div>
                  <h4 className="font-semibold text-[#111111]">Email Us</h4>
                  <a href="mailto:support@jwbcore.com" className="text-[#616161] hover:text-black hover:underline block mt-1">support@jwbcore.com</a>
                  <a href="mailto:sales@jwbcore.com" className="text-[#616161] hover:text-black hover:underline block">sales@jwbcore.com</a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center shrink-0">
                  <Phone size={18} className="text-[#111111]" />
                </div>
                <div>
                  <h4 className="font-semibold text-[#111111]">Call Us (Enterprise Support)</h4>
                  <p className="text-[#616161] mt-1">+234 (0) 800 JWB CORE</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center shrink-0">
                  <MapPin size={18} className="text-[#111111]" />
                </div>
                <div>
                  <h4 className="font-semibold text-[#111111]">Headquarters</h4>
                  <p className="text-[#616161] mt-1">
                    Innovation Hub<br />
                    Lagos, Nigeria
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-6 mt-8">
              <h4 className="font-semibold text-[#111111] mb-2 flex items-center gap-2">
                <MessageSquare size={16} /> Need instant help?
              </h4>
              <p className="text-sm text-[#616161] mb-4">
                Browse our comprehensive documentation and community forum for immediate answers to common issues.
              </p>
              <Button variant="secondary" className="w-full justify-center" onClick={() => onNavigate("help-center")}>
                Visit Help Center
              </Button>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2">
            <div className="bg-white border border-[#eeeeee] rounded-2xl p-8 shadow-sm">
              {isSuccess ? (
                <div className="flex flex-col items-center justify-center text-center py-16">
                  <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle2 size={32} />
                  </div>
                  <h3 className="text-2xl font-bold text-[#111111] mb-2">Message Sent Successfully!</h3>
                  <p className="text-[#616161] max-w-md mx-auto mb-8">
                    Thanks for reaching out. A member of our team will get back to you shortly.
                  </p>
                  <Button variant="primary" onClick={() => setIsSuccess(false)}>
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[#111111]">Full Name</label>
                      <input 
                        id="input-contact-name"
                        name="name"
                        type="text" 
                        required
                        value={formState.name}
                        onChange={(e) => setFormState({...formState, name: e.target.value})}
                        className="w-full px-4 py-3 border border-[#e0e0e0] rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                        placeholder="Jane Doe"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[#111111]">Email Address</label>
                      <input 
                        id="input-contact-email"
                        name="email"
                        type="email" 
                        required
                        value={formState.email}
                        onChange={(e) => setFormState({...formState, email: e.target.value})}
                        className="w-full px-4 py-3 border border-[#e0e0e0] rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                        placeholder="jane@example.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[#111111]">How can we help you?</label>
                    <select 
                      id="input-contact-subject"
                      name="subject"
                      value={formState.subject}
                      onChange={(e) => setFormState({...formState, subject: e.target.value})}
                      className="w-full px-4 py-3 border border-[#e0e0e0] rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all bg-white"
                    >
                      <option value="sales">Sales & Pricing Inquiry</option>
                      <option value="support">Technical Support</option>
                      <option value="partnership">Partnerships</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[#111111]">Message</label>
                    <textarea 
                      id="input-contact-message"
                      name="message"
                      required
                      value={formState.message}
                      onChange={(e) => setFormState({...formState, message: e.target.value})}
                      rows={5}
                      className="w-full px-4 py-3 border border-[#e0e0e0] rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all resize-none"
                      placeholder="Please describe your inquiry in detail..."
                    />
                  </div>

                  <Button 
                    type="submit" 
                    variant="primary" 
                    className="w-full md:w-auto px-8"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Sending...' : (
                      <>Send Message <Send size={16} className="ml-2" /></>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
