import { Award, AlertTriangle, CheckSquare, Download, FileCode, Library, Lock as LockIcon, Search, Shield } from "lucide-react";

type LibraryTabProps = {
  isDark: boolean;
  search: string;
  category: string;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onShowToast: (message: string) => void;
};

const libraryResources = [
  { id: 'hipaa-baa', title: 'HIPAA Business Associate Agreement', type: 'Legal Template', ext: 'DOCX', size: '42 KB', category: 'Legal Templates', icon: LockIcon, desc: 'Standard BAA template for covered entities and business associates under HIPAA.' },
  { id: 'privacy-policy', title: 'Health App Privacy Policy', type: 'Legal Template', ext: 'PDF', size: '28 KB', category: 'Legal Templates', icon: Shield, desc: 'GDPR & CCPA compliant privacy policy template for health mobile applications.' },
  { id: 'fhir-r4-schema', title: 'FHIR R4 Patient Resource Schema', type: 'Technical Schema', ext: 'JSON', size: '14 KB', category: 'Technical Schemas', icon: FileCode, desc: 'HL7 FHIR R4 JSON schema for Patient resource validation with required field specs.' },
  { id: 'fhir-observation', title: 'FHIR R4 Observation Schema', type: 'Technical Schema', ext: 'JSON', size: '11 KB', category: 'Technical Schemas', icon: FileCode, desc: 'Schema for clinical observations including vital signs, lab results, and imaging.' },
  { id: 'hipaa-checklist', title: 'HIPAA Security Rule Checklist', type: 'Audit Checklist', ext: 'XLSX', size: '35 KB', category: 'Audit Checklists', icon: CheckSquare, desc: 'Comprehensive checklist covering all HIPAA Security Rule safeguard requirements.' },
  { id: 'appstore-checklist', title: 'App Store Health App Checklist', type: 'Audit Checklist', ext: 'PDF', size: '19 KB', category: 'Audit Checklists', icon: Award, desc: 'Pre-submission checklist for Apple App Store and Google Play health app guidelines.' },
  { id: 'gdpr-dpa', title: 'GDPR Data Processing Agreement', type: 'Legal Template', ext: 'DOCX', size: '38 KB', category: 'Legal Templates', icon: LockIcon, desc: 'Data processing agreement template for EU/EEA data processors and controllers.' },
  { id: 'hitrust-csf', title: 'HITRUST CSF Control Matrix', type: 'Audit Checklist', ext: 'XLSX', size: '67 KB', category: 'Audit Checklists', icon: CheckSquare, desc: 'Control matrix mapping HITRUST CSF requirements to implementation specifications.' },
  { id: 'smart-on-fhir', title: 'SMART on FHIR Auth Flow Spec', type: 'Technical Schema', ext: 'JSON', size: '8 KB', category: 'Technical Schemas', icon: FileCode, desc: 'OpenID Connect / OAuth 2.0 authorization specification for SMART on FHIR.' },
  { id: 'incident-response', title: 'Incident Response Plan Template', type: 'Legal Template', ext: 'DOCX', size: '55 KB', category: 'Legal Templates', icon: AlertTriangle, desc: 'PHI breach notification and incident response plan template per HIPAA Breach Rule.' },
  { id: 'soc2-checklist', title: 'SOC 2 Readiness Checklist', type: 'Audit Checklist', ext: 'PDF', size: '44 KB', category: 'Audit Checklists', icon: CheckSquare, desc: 'Pre-audit checklist for SOC 2 Type II readiness across all five trust service criteria.' },
  { id: 'api-security', title: 'Healthcare API Security Standard', type: 'Technical Schema', ext: 'YAML', size: '22 KB', category: 'Technical Schemas', icon: Shield, desc: 'OpenAPI security schema extensions for healthcare REST APIs including auth, rate limits, and audit.' },
];

const libraryCategories = ['All', 'Legal Templates', 'Technical Schemas', 'Audit Checklists'];

export function LibraryTab({ isDark, search, category, onSearchChange, onCategoryChange, onShowToast }: LibraryTabProps) {
  const displayItems = libraryResources.filter((item) => {
    const matchesSearch = !search || item.title.toLowerCase().includes(search.toLowerCase()) || item.desc.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'All' || item.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 p-6 md:p-8 animate-in fade-in duration-300 overflow-hidden">
      <div className="shrink-0">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Compliance Library</h1>
            <p className={`text-sm mt-1 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{libraryResources.length} curated templates, schemas, and checklists for health tech</p>
          </div>
          <div className="relative w-full md:w-64">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-neutral-500' : 'text-gray-500'}`} />
            <input
              id="input-library-search"
              name="librarySearch"
              type="text"
              placeholder="Search library..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className={`w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none transition-all ${isDark ? 'bg-white/5 border-white/10 text-white placeholder:text-neutral-500 focus:border-white/30' : 'bg-white border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-gray-400'}`}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {libraryCategories.map((itemCategory) => (
            <button
              key={itemCategory}
              onClick={() => onCategoryChange(itemCategory)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${category === itemCategory
                  ? 'bg-white text-black'
                  : `${isDark ? 'bg-white/5 border border-white/10 text-neutral-400 hover:bg-white/10 hover:text-white' : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200 hover:text-gray-900'}`
                }`}
            >
              {itemCategory}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
        {displayItems.length === 0 ? (
          <div className={`text-center py-16 border rounded-2xl ${isDark ? 'border-white/10 bg-neutral-950' : 'border-gray-200 bg-white'}`}>
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
              <Library size={24} className={isDark ? 'text-neutral-400' : 'text-gray-500'} />
            </div>
            <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>No resources match your search</h3>
            <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Try adjusting your search or clearing the category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl">
            {displayItems.map((resource) => (
              <button
                key={resource.id}
                onClick={() => onShowToast(`Downloading ${resource.title}...`)}
                className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer group flex flex-col gap-3 focus:outline-none ${isDark ? 'bg-neutral-950 border-white/10 hover:border-white/20 hover:shadow-lg' : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-md'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${isDark ? 'bg-white/5 border-white/10 text-neutral-400 group-hover:text-white' : 'bg-gray-100 border-gray-200 text-gray-500 group-hover:text-gray-900'}`}>
                    <resource.icon size={17} />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${isDark ? 'bg-white/10 text-neutral-400' : 'bg-gray-100 text-gray-600'}`}>{resource.ext}</span>
                    <div className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${isDark ? 'bg-white/5 border-white/10 text-neutral-500 group-hover:text-white' : 'bg-gray-100 border-gray-200 text-gray-500 group-hover:text-gray-900'}`}>
                      <Download size={12} />
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className={`text-sm font-bold mb-1 leading-snug ${isDark ? 'text-white group-hover:text-white' : 'text-gray-900 group-hover:text-gray-900'}`}>{resource.title}</h4>
                  <p className={`text-[11px] leading-relaxed line-clamp-2 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{resource.desc}</p>
                </div>
                <div className={`flex items-center justify-between border-t pt-3 mt-auto ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{resource.type}</span>
                  <span className={`text-[10px] font-mono ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{resource.size}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}