import React, { useState } from "react";
import { ArrowRight, Video, Database, Shield, Activity, ChevronRight, CheckCircle2 } from "lucide-react";
import { Footer } from "../components/layout/Footer";

interface UseCasesPageProps { 
  onNavigate: (page: string) => void;
  initialHash?: string;
}

const cases = [
  {
    id: "telemedicine",
    icon: Video,
    title: "Telemedicine Platforms",
    subtitle: "Real-time consultations, compliant by design.",
    color: "bg-blue-50 border-blue-100",
    accent: "text-blue-600",
    heroText: "Telemedicine apps handle some of the most sensitive patient interactions — live video consultations, ephemeral health data, remote prescribing, and real-time diagnostic sharing. A single privacy misstep can void a practitioner's medical licence.",
    details: [
      {
        heading: "What JWB CORE checks for Telemedicine",
        points: [
          "Video session data is never logged with PHI attached — a common GDPR breach vector in WebRTC apps.",
          "Ephemeral health data (vitals, symptoms discussed during calls) is correctly discarded after session ends and not silently persisted to any database.",
          "Prescribing flows validate against WHO safe prescribing thresholds — mandatory for regulated telemedicine in Nigeria, Kenya, and Ghana.",
          "Patient consent is captured and stored in a FHIR Consent resource before any clinical data exchange begins.",
          "Your FHIR Patient and Encounter resources are correctly linked and scoped to the authenticated user's session.",
        ],
      },
      {
        heading: "Why app stores reject telemedicine apps",
        points: [
          "Failure to declare use of HealthKit APIs when recording patient vitals during sessions.",
          "Missing clinical safety officer statement for apps that offer any diagnostic or prescribing functionality.",
          "Third-party analytics SDKs (Mixpanel, Amplitude) collecting session metadata that inadvertently includes diagnostic keywords.",
          "Unencrypted local caching of session transcripts on device.",
        ],
      },
    ],
    stats: [{ v: "94%", l: "of telemedicine apps fail their first app store health review" }, { v: "3×", l: "more likely to pass review with a certified evidence pack" }],
  },
  {
    id: "emr",
    icon: Database,
    title: "EMR / EHR Providers",
    subtitle: "Interoperability at national scale.",
    color: "bg-green-50 border-green-100",
    accent: "text-green-600",
    heroText: "Electronic Medical Record systems are the backbone of healthcare infrastructure. They must expose standards-compliant FHIR APIs to connect with national health data exchanges, insurance networks, and laboratory information systems — or risk being decommissioned.",
    details: [
      {
        heading: "What JWB CORE checks for EMR Providers",
        points: [
          "All core FHIR R4 resource types (Patient, Encounter, Condition, MedicationRequest, DiagnosticReport) are correctly profiled and queryable via REST.",
          "SMART on FHIR authorization flows are implemented correctly — including refresh token handling and scope granularity.",
          "Your API correctly returns OperationOutcome resources for all error states, not raw HTTP error strings.",
          "Bulk FHIR export endpoints (FHIR Bulk Data Access) are implemented for national health exchange compatibility.",
          "Patient de-identification logic is verified to comply with HIPAA Expert Determination standards before any data is shared externally.",
        ],
      },
      {
        heading: "National health exchange requirements",
        points: [
          "Nigeria's Unified Health Identification Number (UHIN) must be encoded as a FHIR identifier on all Patient resources.",
          "Kenya's Master Patient Index integration requires specific FHIR CodeSystem bindings for facility and practitioner references.",
          "AU-HIT Level 3 certification is mandatory for EMRs connecting to any African Union-aligned health data exchange.",
        ],
      },
    ],
    stats: [{ v: "22", l: "FHIR criteria validated automatically" }, { v: "~4min", l: "average scan time for a full EMR codebase" }],
  },
  {
    id: "portals",
    icon: Shield,
    title: "Patient Portals",
    subtitle: "Secure access flows patients can trust.",
    color: "bg-purple-50 border-purple-100",
    accent: "text-purple-600",
    heroText: "Patient portals sit at the intersection of usability and strict access control. They are the primary surface through which patients interact with their own health records — making authentication, session management, and data access scoping absolutely critical.",
    details: [
      {
        heading: "What JWB CORE checks for Patient Portals",
        points: [
          "OAuth2 PKCE flow is used for all patient authentication — not the deprecated implicit flow.",
          "Patient record access is correctly scoped to the authenticated patient's FHIR ID — no horizontal access control vulnerabilities.",
          "Session expiry is enforced both server-side and client-side, with automatic token revocation on logout.",
          "MFA (Multi-Factor Authentication) is implemented for any portal exposing clinical notes, imaging results, or medication history.",
          "All patient-facing API responses strip internal system identifiers and provider notes not intended for patient viewing.",
        ],
      },
      {
        heading: "Common compliance failures in patient portals",
        points: [
          "Exposing the full FHIR Patient resource to the frontend, including administrative notes and internal system flags.",
          "Using long-lived access tokens (>1hr) without refresh token rotation, violating SMART on FHIR best practices.",
          "Storing session tokens in browser localStorage instead of httpOnly secure cookies or the OS keychain.",
          "Missing audit logging of patient record access events — required by HIPAA for breach notification compliance.",
        ],
      },
    ],
    stats: [{ v: "40+", l: "privacy checks run on every patient portal scan" }, { v: "100%", l: "of AF-HIT Level 2 portals pass app store review" }],
  },
  {
    id: "wearables",
    icon: Activity,
    title: "Wearables & IoT",
    subtitle: "Device data streams that comply at the edge.",
    color: "bg-orange-50 border-orange-100",
    accent: "text-orange-600",
    heroText: "Wearable health devices and IoT sensors generate continuous streams of biometric data. Whether it is a pulse oximeter, a continuous glucose monitor, or a connected ECG patch — the data pipeline from device to cloud to app must be validated end to end.",
    details: [
      {
        heading: "What JWB CORE checks for Wearables & IoT",
        points: [
          "Device Observation resources are correctly typed using FHIR LOINC codes — e.g. 8867-4 for heart rate, 59408-5 for SpO2.",
          "Device resource definitions include manufacturer, model, and UDI (Unique Device Identifier) as required by FDA and CE marking.",
          "Data ingestion pipelines validate incoming payloads against FHIR Observation profiles before writing to the clinical store.",
          "Alert thresholds triggering clinical actions (e.g. low SpO2 alert) are validated against WHO and device manufacturer safety ranges.",
          "Background data sync processes do not bypass patient consent scope for continuous monitoring use cases.",
        ],
      },
      {
        heading: "Regulatory requirements for connected health devices",
        points: [
          "Apps receiving data from Class II medical devices (e.g. ECG patches, CGM) must declare this to Apple and Google and submit clinical validation evidence.",
          "FHIR DeviceMetric and DeviceComponent resources must be present for any device that calibrates or self-adjusts.",
          "Real-time alert systems must demonstrate a maximum latency SLA — typically ≤10 seconds — in the evidence pack clinical safety statement.",
        ],
      },
    ],
    stats: [{ v: "LOINC", l: "codes validated for 50+ device observation types" }, { v: "FDA & CE", l: "device compliance evidence templates included" }],
  },
];

export function UseCasesPage({ onNavigate, initialHash }: UseCasesPageProps) {
  const [active, setActive] = useState(initialHash && cases.some(c => c.id === initialHash) ? initialHash : "telemedicine");

  React.useEffect(() => {
    if (initialHash && cases.some(c => c.id === initialHash)) {
      setActive(initialHash);
    }
  }, [initialHash]);

  const current = cases.find((c) => c.id === active)!;
  const Icon = current.icon;

  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "var(--font-body)" }}>
      {/* Top Nav */}
      <div className="h-14 border-b border-[#eeeeee] sticky top-0 bg-white/90 backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
          <button onClick={() => onNavigate("landing")} className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium">
            <ChevronRight size={14} className="rotate-180" /> JWB CORE
          </button>
          <ChevronRight size={12} className="text-[#bdbdbd]" />
          <span className="text-sm font-semibold text-[#212121]">Use Cases</span>
        </div>
      </div>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pt-16 pb-12 border-b border-[#f0f0f0]">
        <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
          Don't know where you fit?
        </h1>
        <p className="text-lg text-[#616161] max-w-2xl leading-relaxed">
          JWB CORE supports the full spectrum of digital health applications — from telemedicine platforms to connected device pipelines. Find your specific compliance path below.
        </p>
      </section>

      {/* Tab Nav */}
      <div className="border-b border-[#eeeeee] sticky top-14 bg-white z-30">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 flex gap-1 overflow-x-auto">
          {cases.map((c) => {
            const Ic = c.icon;
            return (
              <button
                key={c.id}
                onClick={() => setActive(c.id)}
                className={`flex items-center gap-2 px-4 py-4 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  active === c.id ? "border-black text-[#111111]" : "border-transparent text-[#9e9e9e] hover:text-[#424242]"
                }`}
              >
                <Ic size={14} />
                {c.title.split(" ")[0]} {c.title.split(" ")[1] || ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 py-16">
        {/* Hero row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mb-16">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-5">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${current.color}`}>
                <Icon size={18} className={current.accent} strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>{current.title}</h2>
                <p className="text-sm text-[#9e9e9e]">{current.subtitle}</p>
              </div>
            </div>
            <p className="text-[#424242] leading-relaxed text-base">{current.heroText}</p>
          </div>
          <div className="flex flex-col gap-4">
            {current.stats.map((s) => (
              <div key={s.l} className={`border rounded-2xl p-5 ${current.color}`}>
                <div className={`text-3xl font-black mb-1 ${current.accent}`} style={{ fontFamily: "var(--font-display)" }}>{s.v}</div>
                <div className="text-xs text-[#757575] leading-snug">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Detail sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {current.details.map((d) => (
            <div key={d.heading} className="border border-[#eeeeee] rounded-2xl p-7 hover:shadow-sm transition-shadow">
              <h3 className="text-base font-bold text-[#111111] mb-5">{d.heading}</h3>
              <ul className="space-y-3.5">
                {d.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-sm text-[#616161] leading-relaxed">
                    <CheckCircle2 size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 border-t border-[#f0f0f0] pt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="text-xl font-bold text-[#111111] mb-1">Ready to certify your {current.title.split(" ")[0].toLowerCase()} app?</h3>
            <p className="text-sm text-[#757575]">Connect your repository and get your compliance report in under 5 minutes.</p>
          </div>
          <button onClick={() => onNavigate("signup")} className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#222] transition-colors whitespace-nowrap">
            Start Free Evaluation <ArrowRight size={15} />
          </button>
        </div>
      </section>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
