import React, { useEffect, useRef } from "react";
import { ArrowLeft, Shield, Eye, Database, Lock, UserCheck, Globe, Mail, Settings, AlertCircle, Scale } from "lucide-react";
import { Footer } from "../components/layout/Footer";

interface PrivacyPolicyPageProps {
  onNavigate: (page: string) => void;
}

const EFFECTIVE_DATE = "June 19, 2026";
const COMPANY = "JWB Core Ltd.";
const EMAIL = "privacy@jwbcore.com";

const sections = [
  {
    id: "overview",
    icon: Shield,
    title: "1. Overview",
    content: `${COMPANY} ("JWB Core", "we", "us", or "our") is committed to protecting your privacy and handling your personal data responsibly. This Privacy Policy describes how we collect, use, disclose, and safeguard your information when you use the JWB CORE platform ("Service").

This Policy applies to all users of the Service, including developers, health technology companies, and enterprise customers. By using the Service, you consent to the data practices described in this Policy. If you do not agree, please discontinue your use of the Service.

This Policy is written in compliance with the General Data Protection Regulation (GDPR), the Nigeria Data Protection Regulation (NDPR), the Health Insurance Portability and Accountability Act (HIPAA) where applicable, and other relevant African data protection frameworks.`,
  },
  {
    id: "data-collected",
    icon: Database,
    title: "2. Data We Collect",
    content: `We collect the following categories of information:

Account & Identity Data
• Full name, email address, and organisation name provided at registration.
• GitHub OAuth profile data (username, avatar, and email) when you link your GitHub account.
• Billing name and payment method metadata (we do not store full card numbers — payments are processed by our PCI-DSS compliant payment provider).

Technical & Usage Data
• IP address, browser type, and device identifiers collected via server logs and analytics.
• Pages visited, features used, evaluation history, and timestamps within the platform.
• Error logs and crash reports used for debugging and service improvement.

Repository Evaluation Data
• Source code files from repositories you submit for evaluation, which are processed transiently and never permanently stored.
• Evaluation results, compliance scores, and AI-generated remediation suggestions associated with your account.

Communications
• Messages you send to our support team, including any attachments or screenshots.
• Survey responses and feedback you voluntarily provide.`,
  },
  {
    id: "how-we-use",
    icon: Eye,
    title: "3. How We Use Your Data",
    content: `We process your personal data for the following purposes and legal bases:

Service Delivery (Contractual Necessity)
• To create and manage your account, authenticate your identity, and process payments.
• To execute compliance evaluations on submitted repositories and generate certificates and evidence packs.
• To deliver evaluation results, notifications, and reports to your account dashboard.

Service Improvement (Legitimate Interests)
• To analyse aggregated, anonymised usage patterns and improve platform accuracy, performance, and usability.
• To train and validate our compliance models using anonymised evaluation metadata (never raw source code).

Legal Compliance
• To comply with applicable laws, regulations, court orders, and government requests.
• To detect, investigate, and prevent fraudulent transactions or abuse of the Service.

Communications (Consent / Legitimate Interests)
• To send transactional emails related to your account, evaluations, and billing.
• To send product updates, new feature announcements, and platform health advisories. You may opt out of non-essential communications at any time via your account settings or the unsubscribe link in any email.`,
  },
  {
    id: "source-code",
    icon: Lock,
    title: "4. Source Code Handling",
    content: `Because JWB CORE evaluates your source code, we take special precautions regarding this sensitive asset:

• Your source code is cloned into an isolated, ephemeral execution environment at the time of evaluation.
• No source code is written to persistent storage. The environment is destroyed upon completion of the evaluation, typically within 30 minutes of job completion.
• Evaluation results (pass/fail statuses, line references, and score details) are stored in your account. These do not contain verbatim excerpts of your code in most cases. Where illustrative code snippets appear in reports, they are limited to the minimum necessary to identify and remediate the issue.
• JWB Core employees do not have routine access to your source code. Access during live evaluation is restricted to automated systems. Manual review, if ever required for support purposes, requires your explicit written consent.
• Private repository access is granted via GitHub OAuth with read-only scope. You may revoke this access at any time from your GitHub account settings.`,
  },
  {
    id: "sharing",
    icon: UserCheck,
    title: "5. Data Sharing & Third Parties",
    content: `We do not sell, trade, or rent your personal data to third parties. We may share your data with:

Service Providers (Data Processors)
• Cloud infrastructure providers (e.g., AWS, Google Cloud) that host the platform under strict data processing agreements.
• Payment processors (e.g., Stripe) who handle billing transactions under PCI-DSS compliance.
• Email delivery services used to send transactional and marketing communications.
• Analytics services that process anonymised, aggregated usage data only.

Certification Authorities
• Where you apply for AF-HIT certification at Level 3 or Level 4, your organisation name, application name, evaluation score, and certification date may be shared with the Africa Health IT certification authority as required by the certification process. You will be informed before any such disclosure.

Legal Disclosures
• We may disclose your data if required to do so by law, regulation, or valid legal process (such as a court order or subpoena), or to protect the rights, property, or safety of JWB Core, our users, or the public.

Business Transfers
• In the event of a merger, acquisition, or sale of all or substantially all of our assets, your data may be transferred to the acquiring entity, subject to equivalent privacy protections.`,
  },
  {
    id: "retention",
    icon: Database,
    title: "6. Data Retention",
    content: `We retain your personal data for as long as necessary to fulfil the purposes for which it was collected, or as required by applicable law:

• Account data is retained for the duration of your active account plus 30 days following account deletion, to allow for reactivation requests.
• Evaluation results and certificates are retained for 24 months from the date of evaluation, after which they are permanently deleted unless you have downloaded them.
• Source code ephemeral data is deleted within 30 minutes of evaluation completion.
• Billing records are retained for 7 years in compliance with tax and accounting regulations.
• Support communications are retained for 2 years from the date of the last interaction.

You may request early deletion of your data in accordance with your rights outlined in Section 8.`,
  },
  {
    id: "security",
    icon: Lock,
    title: "7. Security Measures",
    content: `We implement industry-standard security measures to protect your data:

• All data transmitted between your browser and our servers is encrypted using TLS 1.3.
• Data at rest in our databases is encrypted using AES-256 encryption.
• Access to production systems is restricted to authorised personnel through role-based access controls and multi-factor authentication.
• We conduct regular penetration testing and security audits of our infrastructure.
• All third-party sub-processors are contractually required to implement equivalent security standards.

Despite these measures, no method of transmission over the internet is 100% secure. We encourage you to use strong, unique passwords for your JWB CORE account and to enable two-factor authentication where available. Please notify us immediately at ${EMAIL} if you suspect any unauthorised access to your account.`,
  },
  {
    id: "rights",
    icon: UserCheck,
    title: "8. Your Rights",
    content: `Subject to applicable law, you have the following rights regarding your personal data:

• Right of Access — Request a copy of the personal data we hold about you.
• Right to Rectification — Request correction of inaccurate or incomplete data.
• Right to Erasure — Request deletion of your personal data where we no longer have a legal basis to retain it.
• Right to Restriction — Request that we restrict the processing of your data in certain circumstances.
• Right to Data Portability — Request your data in a structured, machine-readable format.
• Right to Object — Object to processing based on legitimate interests, including direct marketing.
• Right to Withdraw Consent — Withdraw consent at any time where processing is based on consent.

To exercise any of these rights, please contact us at ${EMAIL} with the subject line "Data Subject Request". We will respond within 30 days. We may require identity verification before processing your request. If you are located in the European Union, you also have the right to lodge a complaint with your local data protection authority.`,
  },
  {
    id: "cookies",
    icon: Settings,
    title: "9. Cookies & Tracking",
    content: `We use cookies and similar tracking technologies to operate the Service and improve your experience:

Strictly Necessary Cookies
• Required for authentication, session management, and basic security. These cannot be disabled.

Analytics Cookies
• Used to measure and understand how users interact with the platform. This data is aggregated and anonymised. You may opt out via our Cookie Preferences banner.

Marketing Cookies
• Used to serve relevant content and measure the effectiveness of our marketing. You may opt out via our Cookie Preferences banner.

You can manage your cookie preferences at any time by clicking "Manage Cookie Settings" in the footer of our website. Note that disabling certain cookies may affect the functionality of the Service.`,
  },
  {
    id: "international",
    icon: Globe,
    title: "10. International Data Transfers",
    content: `JWB Core is headquartered in Nigeria. If you access the Service from outside Nigeria, your data may be transferred to and processed in Nigeria or other countries where our service providers operate, including the United States and the European Union.

For transfers from the European Economic Area (EEA), we rely on Standard Contractual Clauses (SCCs) approved by the European Commission. For transfers involving Nigerian data, we comply with the NDPR's cross-border transfer requirements.

By using the Service, you acknowledge that your data may be transferred to and processed in these jurisdictions, which may have different data protection laws to those in your home country.`,
  },
  {
    id: "children",
    icon: AlertCircle,
    title: "11. Children's Privacy",
    content: `The JWB CORE Service is not directed at, and is not intended for use by, individuals under the age of 18. We do not knowingly collect personal data from children. If we become aware that we have collected personal data from a child without verifiable parental consent, we will take steps to delete that information as soon as possible.

If you believe we have inadvertently collected data from a minor, please contact us at ${EMAIL} immediately.`,
  },
  {
    id: "contact-privacy",
    icon: Mail,
    title: "12. Contact & Data Protection Officer",
    content: `For any questions, requests, or concerns regarding this Privacy Policy or our data practices, please contact our Privacy & Data Protection team:

JWB Core Ltd.
Privacy & Data Protection Team
Email: ${EMAIL}
Website: https://jwbcore.com/privacy

We aim to respond to all privacy enquiries within 5 business days.`,
  },
];

export function PrivacyPolicyPage({ onNavigate }: PrivacyPolicyPageProps) {
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const scrollToSection = (id: string) => {
    const el = sectionRefs.current[id];
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top Bar */}
      <div className="h-14 border-b border-[#eeeeee] sticky top-0 bg-white/90 backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-6">
          <button
            onClick={() => onNavigate("landing")}
            className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium"
          >
            <ArrowLeft size={15} /> Back to JWB CORE
          </button>
          <div className="w-px h-5 bg-[#eeeeee]" />
          <span
            className="text-sm font-semibold text-[#212121]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Privacy Policy
          </span>
        </div>
      </div>

      {/* Hero */}
      <section className="px-8 lg:px-16 pt-20 pb-14 border-b border-[#f0f0f0]">
        <div className="max-w-4xl mx-auto w-full">
          <div className="inline-flex items-center gap-2 bg-[#f5f5f5] border border-[#eeeeee] text-[#424242] text-xs font-semibold px-3 py-1 rounded-full mb-6">
            <Shield size={11} />
            Legal Document
          </div>
          <h1
            className="text-[#111111] mb-4 tracking-tighter"
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "clamp(2rem, 4vw, 3rem)",
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            Privacy Policy
          </h1>
          <p className="text-[#757575] text-base leading-relaxed max-w-2xl">
            Your privacy is foundational to how we build JWB CORE. This document explains exactly
            what data we collect, why we collect it, and how we protect it.
          </p>
          <div className="flex flex-wrap items-center gap-6 mt-8 text-sm text-[#9e9e9e]">
            <span>
              <span className="font-semibold text-[#424242]">Effective Date:</span>{" "}
              {EFFECTIVE_DATE}
            </span>
            <div className="w-px h-4 bg-[#eeeeee]" />
            <span>
              <span className="font-semibold text-[#424242]">Company:</span> {COMPANY}
            </span>
            <div className="w-px h-4 bg-[#eeeeee]" />
            <span>
              <span className="font-semibold text-[#424242]">DPO Contact:</span> {EMAIL}
            </span>
          </div>

          {/* Compliance badges */}
          <div className="flex flex-wrap gap-2 mt-6">
            {["GDPR Compliant", "NDPR Compliant", "HIPAA Aware", "CCPA Ready"].map((b) => (
              <span
                key={b}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#424242] bg-[#f5f5f5] border border-[#eeeeee] px-2.5 py-1 rounded-full"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] inline-block" />
                {b}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Body */}
      <div className="flex flex-1 max-w-6xl mx-auto w-full px-8 lg:px-16 py-14 gap-14">
        {/* Table of Contents */}
        <aside className="hidden lg:block w-[220px] flex-shrink-0">
          <div className="sticky top-[calc(3.5rem+2rem)]">
            <p className="text-[10px] font-bold tracking-[0.15em] text-[#bdbdbd] uppercase mb-4">
              Contents
            </p>
            <nav className="flex flex-col gap-1">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => scrollToSection(s.id)}
                  className="text-sm text-left text-[#757575] hover:text-black transition-colors py-1.5 px-3 rounded-lg hover:bg-[#f5f5f5] leading-snug"
                  style={{ fontFamily: "var(--font-primary)" }}
                >
                  {s.title}
                </button>
              ))}
            </nav>

            {/* Cross-link to Terms of Service */}
            <div className="mt-8 pt-6 border-t border-[#f0f0f0]">
              <p className="text-[10px] font-bold tracking-[0.15em] text-[#bdbdbd] uppercase mb-3">
                Related
              </p>
              <button
                onClick={() => onNavigate("terms")}
                className="w-full text-left flex items-start gap-2.5 group px-3 py-2.5 rounded-lg hover:bg-[#f5f5f5] transition-colors"
              >
                <Scale size={14} className="text-[#9e9e9e] group-hover:text-black transition-colors mt-0.5 flex-shrink-0" />
                <span className="text-sm text-[#757575] group-hover:text-black transition-colors leading-snug">
                  Terms of Service
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          <div className="flex flex-col gap-12">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <div
                  key={section.id}
                  ref={(el) => { sectionRefs.current[section.id] = el; }}
                >
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-lg border border-[#eeeeee] bg-[#fafafa] flex items-center justify-center flex-shrink-0">
                      <Icon size={16} strokeWidth={1.5} className="text-[#424242]" />
                    </div>
                    <h2
                      className="text-xl font-bold text-[#111111]"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {section.title}
                    </h2>
                  </div>
                  <div className="pl-12">
                    {section.content.split("\n\n").map((para, i) => (
                      <p
                        key={i}
                        className="text-[#616161] leading-relaxed text-sm mb-4 last:mb-0"
                        style={{ whiteSpace: "pre-line" }}
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                  <div className="border-b border-[#f0f0f0] mt-12" />
                </div>
              );
            })}

            {/* Related Document */}
            <div
              className="border border-[#eeeeee] rounded-xl p-5 flex items-center justify-between gap-4 hover:border-[#d0d0d0] transition-colors cursor-pointer group"
              onClick={() => onNavigate("terms")}
            >
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-lg border border-[#eeeeee] bg-[#fafafa] flex items-center justify-center flex-shrink-0 group-hover:bg-[#f0f0f0] transition-colors">
                  <Scale size={16} strokeWidth={1.5} className="text-[#424242]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#212121]" style={{ fontFamily: "var(--font-display)" }}>Terms of Service</p>
                  <p className="text-xs text-[#9e9e9e] mt-0.5">Your rights and obligations when using JWB CORE</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#757575] group-hover:text-black transition-colors whitespace-nowrap">View →</span>
            </div>

            {/* Final note */}
            <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-6">
              <p className="text-sm text-[#757575] leading-relaxed">
                This Privacy Policy was last updated on{" "}
                <span className="font-semibold text-[#424242]">{EFFECTIVE_DATE}</span>. We will
                notify you of material changes via email or a prominent notice on the platform. For
                questions, contact{" "}
                <a
                  href={`mailto:${EMAIL}`}
                  className="text-black underline underline-offset-2 hover:no-underline"
                >
                  {EMAIL}
                </a>
                .
              </p>
            </div>
          </div>
        </main>
      </div>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
