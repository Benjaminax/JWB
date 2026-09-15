import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, Search, ChevronRight, FileText, ArrowUp, Clock, Zap } from "lucide-react";
import { Command, CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandSeparator } from "../components/ui/command";

// Move inline style block out of component body to avoid re-injection on every render
const SEARCH_HIGHLIGHT_STYLES = `
  .search-highlight {
    animation: highlightPulse 2s ease-in-out;
  }
  @keyframes highlightPulse {
    0% { background-color: rgba(59, 130, 246, 0.3); }
    50% { background-color: rgba(59, 130, 246, 0.1); }
    100% { background-color: transparent; }
  }
`;

interface DocumentationLayoutProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

const navSections = [
  {
    label: "GETTING STARTED",
    items: [
      { id: "docs-getting-started", sectionId: "what-is-jwb", label: "Introduction" },
      { id: "docs-overview", sectionId: "overview", label: "Overview & Setup" },
      { id: "docs-tools", sectionId: "tools", label: "Tools Reference" },
    ],
  },
  {
    label: "CORE ENGINE",
    items: [
      { id: "docs-core-engine", sectionId: "fhir-scanner", label: "Validation Logic" },
      { id: "docs-smart", sectionId: "smart", label: "SMART Guidelines" },
      { id: "docs-privacy", sectionId: "privacy", label: "Privacy Scanning" },
    ],
  },
  {
    label: "APP STORE READY",
    items: [
      { id: "docs-evidence-packs", sectionId: "what-is-evidence", label: "Evidence Packs" },
      { id: "docs-afhit", sectionId: "afhit", label: "AF-HIT Certs" },
      { id: "docs-submissions", sectionId: "submissions", label: "Submissions" },
    ],
  },
  {
    label: "DEVELOPER",
    items: [
      { id: "docs-cicd", sectionId: "cicd", label: "CI/CD Actions" },
      { id: "docs-api", sectionId: "api", label: "API Reference" },
      { id: "docs-cli", sectionId: "cli", label: "CLI Tool" },
    ],
  },
];

const searchIndex = [
  { pageId: "docs-getting-started", sectionId: "what-is-jwb", sectionTitle: "What is JWB CORE?", content: "JWB CORE is Africa's leading compliance platform for digital health applications. It connects directly to your GitHub repository and performs a deep, automated scan of your codebase against internationally recognised standards—including HL7 FHIR R4, WHO SMART Guidelines, HIPAA, and GDPR—before generating a certified evidence pack to accompany your app store submission." },
  { pageId: "docs-getting-started", sectionId: "what-jwb-does", sectionTitle: "What JWB CORE Does", content: "FHIR R4 Scanning, SMART Guidelines Integration, Privacy Scanning, App Store Evidence Packs." },
  { pageId: "docs-getting-started", sectionId: "quick-start", sectionTitle: "Quick Start", content: "Connect Your Repository, Start an Evaluation, Watch Live Results, Download Your Certificate." },
  { pageId: "docs-getting-started", sectionId: "health-domains", sectionTitle: "The 5 Health Domains", content: "FHIR Compliance, Clinical Safety, Data Privacy, App Store Readiness, AF-HIT Certification." },
  { pageId: "docs-overview", sectionId: "overview", sectionTitle: "Overview & Setup", content: "Complete overview of JWB CORE platform setup and configuration for your digital health application." },
  { pageId: "docs-tools", sectionId: "tools", sectionTitle: "Tools Reference", content: "Comprehensive reference for all JWB CORE tools, scanners, and utilities available for compliance checking." },
  { pageId: "docs-core-engine", sectionId: "fhir-scanner", sectionTitle: "FHIR R4 Scanner", content: "The FHIR R4 Scanner is the backbone of JWB CORE's engine. When you submit a repository, it parses all REST API definitions, JSON payload schemas, and declared resource types, then validates each against the official HL7 FHIR R4 specification. Resource Type Conformance, REST Endpoint Mapping, Cardinality & Required Fields, SMART on FHIR Auth Scopes." },
  { pageId: "docs-core-engine", sectionId: "smart-guidelines", sectionTitle: "WHO SMART Guidelines", content: "JWB CORE evaluates the clinical decision logic of your application against the WHO SMART Guidelines framework—evidence-based protocols for digital health tools used across Africa. Dosing Logic, Triage Criteria, Referral Pathways, Contraindication Flags." },
  { pageId: "docs-core-engine", sectionId: "privacy-engine", sectionTitle: "Privacy Engine", content: "Health apps handle the most sensitive class of personal data. The JWB CORE Privacy Engine runs 40+ automated checks across your codebase, mapped specifically to HIPAA, GDPR Article 9, and the Nigerian Data Protection Regulation (NDPR). Encryption at Rest, Secure Transmission, Auth Token Storage, PII Exposure in Logs, Third-Party SDK Auditing." },
  { pageId: "docs-smart", sectionId: "smart", sectionTitle: "SMART on FHIR", content: "SMART on FHIR implementation guidelines and compliance requirements for digital health applications in Africa." },
  { pageId: "docs-privacy", sectionId: "privacy", sectionTitle: "Privacy Compliance", content: "Comprehensive privacy compliance checking for health applications, including HIPAA, GDPR, and African data protection regulations." },
  { pageId: "docs-evidence-packs", sectionId: "what-is-evidence", sectionTitle: "What is an Evidence Pack?", content: "An Evidence Pack is a structured, auto-generated compliance report produced by JWB CORE after your app successfully passes all five health domain evaluations. Executive Summary, FHIR Compliance Certificate, Privacy Impact Assessment, Clinical Safety Statement, AF-HIT Certification Letter." },
  { pageId: "docs-evidence-packs", sectionId: "apple-google", sectionTitle: "Apple vs Google: Specific Requirements", content: "Health category requirements for Apple App Store and Medical app requirements for Google Play Store. Health Records API usage declaration, Clinical safety officer statement, Data encryption proof, HIPAA Business Associate Agreement reference, HealthKit permission justification narrative. Medical device software declaration, Health & fitness data permissions audit, GDPR consent flow evidence, API security review summary, Sensitive permissions justification form." },
  { pageId: "docs-evidence-packs", sectionId: "download-pack", sectionTitle: "How to Download Your Pack", content: "Submit Your Repository, Wait for Evaluation, Resolve Any Failures, Download & Submit." },
  { pageId: "docs-afhit", sectionId: "afhit", sectionTitle: "AF-HIT Certs", content: "AF-HIT certification requirements and process for digital health applications in Africa. Level 1 through Level 4 certification paths." },
  { pageId: "docs-submissions", sectionId: "submissions", sectionTitle: "Submissions", content: "Guidelines for submitting your evidence pack to app stores and regulatory bodies. Required documentation, submission timelines, and approval processes." },
  { pageId: "docs-cicd", sectionId: "cicd", sectionTitle: "CI/CD Actions", content: "GitHub Actions integration for automated compliance checking in your CI/CD pipeline. Setup instructions, workflow examples, and best practices." },
  { pageId: "docs-api", sectionId: "api", sectionTitle: "API Reference", content: "Complete API reference for JWB CORE services, endpoints, authentication, and integration patterns." },
  { pageId: "docs-cli", sectionId: "cli", sectionTitle: "CLI Tool", content: "Command-line interface for JWB CORE. Installation, usage, commands, and integration with development workflows." },
];

export function DocumentationLayout({ activePage, onNavigate }: DocumentationLayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSection, setActiveSection] = useState("");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Reset selected index when search query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  // Wire up activeSection with scroll-spy IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.getAttribute('data-section-id') || '');
          }
        });
      },
      {
        root: null,
        rootMargin: '-100px 0px -70% 0px',
        threshold: 0
      }
    );

    const sectionElements = document.querySelectorAll('[data-section-id]');
    sectionElements.forEach((el) => observer.observe(el));

    return () => {
      sectionElements.forEach((el) => observer.unobserve(el));
    };
  }, []);

  // Wire up showScrollTop with scroll event listener
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Common searches for quick access
  const commonSearches = [
    "FHIR",
    "privacy",
    "evidence",
    "scanner",
    "guidelines"
  ];

  // Simple fuzzy matching (Levenshtein distance with tolerance)
  const fuzzyMatch = (text: string, query: string): boolean => {
    if (query.length < 3) return false;
    const maxDistance = Math.max(1, Math.floor(query.length * 0.3));
    
    for (let i = 0; i <= text.length - query.length; i++) {
      const substring = text.substring(i, i + query.length);
      let distance = 0;
      for (let j = 0; j < query.length; j++) {
        if (substring[j] !== query[j]) {
          distance++;
          if (distance > maxDistance) break;
        }
      }
      if (distance <= maxDistance) return true;
    }
    return false;
  };

  // Advanced search with fuzzy matching, phrase search, and operators
  const advancedSearch = React.useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 3) return [];

    const query = searchQuery.toLowerCase();
    const results: ((typeof searchIndex)[0] & { score: number })[] = [];

    // Check for phrase search (quotes)
    const phraseMatch = query.match(/"([^"]+)"/);
    const phrases = phraseMatch ? [phraseMatch[1]] : [];
    
    // Check for operators
    const hasAnd = query.includes(' and ') || query.includes(' + ');
    const hasNot = query.includes(' not ') || query.includes(' - ');
    
    // Extract search terms (excluding operators and phrases)
    let terms: string[] = [];
    if (phrases.length > 0) {
      terms = phrases;
    } else {
      // Remove operators and split by spaces
      const cleanQuery = query
        .replace(/\s+and\s+/g, ' ')
        .replace(/\s+or\s+/g, ' ')
        .replace(/\s+not\s+/g, ' ')
        .replace(/\s*\+\s*/g, ' ')
        .replace(/\s*\|\s*/g, ' ')
        .replace(/\s*-\s*/g, ' ')
        .replace(/"/g, '');
      terms = cleanQuery.split(' ').filter(t => t.length > 0);
    }

    searchIndex.forEach(item => {
      const title = item.sectionTitle.toLowerCase();
      const content = item.content.toLowerCase();
      let score = 0;
      let matches = 0;

      // Phrase search (exact match)
      if (phrases.length > 0) {
        phrases.forEach(phrase => {
          if (title.includes(phrase)) {
            score += 10;
            matches++;
          }
          if (content.includes(phrase)) {
            score += 5;
            matches++;
          }
        });
      } else {
        // Fuzzy matching with operators
        terms.forEach(term => {
          // Exact match in title (highest score)
          if (title === term) {
            score += 10;
            matches++;
          }
          // Title starts with term
          else if (title.startsWith(term)) {
            score += 8;
            matches++;
          }
          // Title contains term
          else if (title.includes(term)) {
            score += 6;
            matches++;
          }
          // Fuzzy match in title (allow 1 character difference)
          else if (fuzzyMatch(title, term)) {
            score += 4;
            matches++;
          }
          // Content contains term
          else if (content.includes(term)) {
            score += 3;
            matches++;
          }
          // Fuzzy match in content
          else if (fuzzyMatch(content, term)) {
            score += 1;
            matches++;
          }
        });
      }

      // Apply operators
      if (hasAnd && matches < terms.length) {
        score = 0; // All terms must match
      }
      if (hasNot && terms.some(t => title.includes(t) || content.includes(t))) {
        score = 0; // Exclude results with NOT terms
      }

      if (score > 0) {
        results.push({ ...item, score });
      }
    });

    // Sort by relevance score
    const sortedResults = results.sort((a, b) => b.score - a.score).slice(0, 8);
    
    // Normalize scores to percentage (0-100)
    const maxScore = sortedResults.length > 0 ? sortedResults[0].score : 1;
    return sortedResults.map(item => ({
      ...item,
      normalizedScore: Math.round((item.score / maxScore) * 100)
    }));
  }, [searchQuery]);

  // Filter search results based on query - trigger after 3 characters
  const filteredSearchResults = advancedSearch;

  const highlightText = (text: string, query: string) => {
    if (!query || query.length < 3) return text;
    // Escape regex special characters
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) => 
      regex.test(part) ? <mark key={i} className="bg-yellow-200 text-black px-0.5 rounded font-bold">{part}</mark> : part
    );
  };

  const handleSelect = (pageId: string, sectionId?: string) => {
    onNavigate(pageId);
    setSearchOpen(false);
    setSearchQuery(""); // Clear search after selection
    
    // Scroll to the section after navigation
    setTimeout(() => {
      const element = document.querySelector(`[data-section-id="${sectionId}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Highlight the section temporarily
        element.classList.add('search-highlight');
        setTimeout(() => {
          element.classList.remove('search-highlight');
        }, 2000);
      }
    }, 100);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (selectedIndex < filteredSearchResults.length - 1) {
        setSelectedIndex(prev => prev + 1);
      } else {
        // Wrap to first result
        setSelectedIndex(0);
      }
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (selectedIndex > 0) {
        setSelectedIndex(prev => prev - 1);
      } else if (selectedIndex === 0) {
        // Wrap to last result
        setSelectedIndex(filteredSearchResults.length - 1);
      }
    }
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (selectedIndex >= 0 && filteredSearchResults[selectedIndex]) {
        handleSelect(filteredSearchResults[selectedIndex].pageId, filteredSearchResults[selectedIndex].sectionId);
      }
    }
    if (e.key === "Escape") {
      setSearchOpen(false);
    }
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.querySelector(`[data-section-id="${sectionId}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderContent = () => {
    switch (activePage) {
      case "docs-getting-started":
        return <GettingStartedDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      case "docs-overview":
        return <GettingStartedDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      case "docs-tools":
        return <GettingStartedDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      case "docs-core-engine":
      case "docs-smart":
      case "docs-privacy":
        return <CoreEngineDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      case "docs-evidence-packs":
      case "docs-afhit":
      case "docs-submissions":
        return <EvidencePacksDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      case "docs-cicd":
        return <CicdActionsDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      case "docs-api":
        return <ApiReferenceDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      case "docs-cli":
        return <CliToolDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
      default:
        return <GettingStartedDoc onSectionClick={scrollToSection} activeSection={activeSection} />;
    }
  };

  const ComingSoonDoc = ({ title }: { title: string }) => (
    <div className="max-w-4xl">
      <div className="border-t border-[#f0f0f0] pt-10 mb-10">
        <h2 className="text-2xl font-bold text-[color:var(--jwb-heading)] mb-6" style={{ fontFamily: "var(--font-display)" }}>
          {title}
        </h2>
        <div className="bg-[#f5f5f5] border border-[#e0e0e0] rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">🚧</div>
          <h3 className="text-xl font-semibold text-[#212121] mb-2">Coming Soon</h3>
          <p className="text-[#757575]">
            This documentation section is currently under development. Check back soon for detailed information about {title.toLowerCase()}.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[color:var(--background)] flex flex-col" style={{ fontFamily: "var(--font-body)" }}>
      <style>{SEARCH_HIGHLIGHT_STYLES}</style>
      {/* Top Bar */}
      <div className="h-14 border-b border-[color:var(--border)] sticky top-0 bg-[color:var(--card)]/90 backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-6">
          <button
            onClick={() => onNavigate("landing")}
            className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium"
          >
            <ArrowLeft size={15} /> Back to JWB CORE
          </button>
          <div className="w-px h-5 bg-[#eeeeee]" />
          <span className="text-sm font-semibold text-[#212121]" style={{ fontFamily: "var(--font-display)" }}>Documentation</span>
          <div className="flex-1" />
            <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center justify-between gap-2 bg-[color:var(--muted)] hover:bg-[color:var(--border)] border border-[color:var(--border)] rounded-lg px-3 py-1.5 w-64 transition-colors text-left"
          >
            <div className="flex items-center gap-2">
              <Search size={13} className="text-[color:var(--muted-foreground)]" />
              <span className="text-xs text-[color:var(--muted-foreground)]">Search docs...</span>
            </div>
            <kbd className="hidden sm:inline-flex h-5 items-center gap-1 rounded border border-[color:var(--border)] bg-[color:var(--card)] px-1.5 font-mono text-[10px] font-medium text-[color:var(--muted-foreground)] opacity-100 shadow-sm">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>
        </div>
      </div>

      {/* Body constrained to max-w-6xl */}
      <div className="flex flex-1 max-w-6xl mx-auto w-full px-8 lg:px-16">
        {/* Sidebar */}
        <aside className="w-[240px] border-r border-[color:var(--border)] flex-shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto py-8 pr-6">
          <nav className="flex flex-col gap-7">
            {navSections.map((section) => (
              <div key={section.label}>
                <h5 className="text-[10px] font-bold tracking-[0.15em] text-[color:var(--muted-foreground)] uppercase mb-2.5 px-2">{section.label}</h5>
                <ul className="flex flex-col space-y-0.5">
                  {section.items.map((item) => (
                    <li key={item.id}>
                      <button
                        onClick={() => {
                          onNavigate(item.id);
                          // Scroll to section after navigation
                          setTimeout(() => {
                            const element = document.querySelector(`[data-section-id="${(item as any).sectionId}"]`);
                            if (element) {
                              element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                          }, 100);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all cursor-pointer hover:underline ${
                          activePage === item.id
                                ? "bg-[color:var(--background)] text-[color:var(--primary)] font-semibold"
                                  : "text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--muted)] font-medium"
                        }`}
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto pl-10 py-14 min-w-0">
          {renderContent()}
        </main>
      </div>

      {/* Command Palette */}
      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <Command 
          shouldFilter={false}
        >
          <CommandInput 
            placeholder="Search documentation... (min 3 characters)" 
            value={searchQuery}
            onValueChange={(value) => {
              setSearchQuery(value);
              setShowHistory(value.length === 0);
            }}
            onKeyDown={handleKeyDown}
          />
          <CommandList>
            {searchQuery.length === 0 && (
              <>
                {searchHistory.length > 0 && (
                  <>
                    <CommandGroup heading="Recent Searches">
                      {searchHistory.map((query, idx) => (
                        <CommandItem 
                          key={idx}
                          value={query}
                          onSelect={() => setSearchQuery(query)}
                          className="flex items-center gap-2 px-3 py-2 cursor-pointer"
                        >
                          <Clock size={14} className="text-[#757575]" />
                          <span className="text-sm">{query}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                    <CommandSeparator />
                  </>
                )}
                <CommandGroup heading="Quick Searches">
                  {commonSearches.map((query, idx) => (
                    <CommandItem 
                      key={idx}
                      value={query}
                      onSelect={() => setSearchQuery(query)}
                      className="flex items-center gap-2 px-3 py-2 cursor-pointer"
                    >
                      <Zap size={14} className="text-[#757575]" />
                      <span className="text-sm">{query}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandSeparator />
                <div className="px-3 py-2 text-xs text-[#757575]">
                  <div className="font-semibold mb-1">Advanced Search Tips:</div>
                  <div className="space-y-1">
                    <div>• Use quotes for exact phrases: "FHIR scanner"</div>
                    <div>• Use AND for all terms: privacy AND encryption</div>
                    <div>• Use OR for any term: scanner OR guidelines</div>
                    <div>• Use NOT to exclude: privacy NOT encryption</div>
                  </div>
                </div>
              </>
            )}
            {searchQuery.length >= 3 && filteredSearchResults.length > 0 && (
              <div className="px-3 py-2 text-xs text-[#757575] border-b border-[color:var(--border)]">
                {filteredSearchResults.length} result{filteredSearchResults.length !== 1 ? 's' : ''} found
              </div>
            )}
            <CommandEmpty>
              {searchQuery.length < 3 
                ? "Type at least 3 characters to search..." 
                : searchQuery.length >= 3 && filteredSearchResults.length === 0
                  ? "No matching content found. Try: FHIR, privacy, evidence, scanner"
                  : "Type to search documentation..."}
            </CommandEmpty>
            {searchQuery.length >= 3 && filteredSearchResults.length > 0 && (
              <CommandGroup heading="Documentation Content">
                {filteredSearchResults.map((item, idx) => (
                  <CommandItem 
                    key={idx} 
                    value={item.sectionTitle}
                    onSelect={() => handleSelect(item.pageId, item.sectionId)}
                    className={`flex flex-col items-start gap-1 p-3 cursor-pointer mb-1 last:mb-0 ${
                      idx === selectedIndex ? "bg-[color:var(--muted)]" : ""
                    }`}
                    onMouseEnter={() => setSelectedIndex(idx)}
                  >
                    <div className="text-sm font-semibold text-[#212121]">
                      {highlightText(item.sectionTitle, searchQuery)}
                    </div>
                    <div className="text-xs text-[#757575] line-clamp-2 leading-relaxed">
                      {highlightText(item.content, searchQuery)}
                    </div>
                    {(item as any).normalizedScore && (
                      <div className="text-[10px] text-[#9e9e9e] mt-1">
                        Relevance: {(item as any).normalizedScore}%
                      </div>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 w-12 h-12 bg-[color:var(--primary)] text-white rounded-full shadow-lg flex items-center justify-center hover:opacity-90 transition-opacity z-40"
        >
          <ArrowUp size={20} />
        </button>
      )}
    </div>
  );
}

/* ──────────────────────────────────
   GETTING STARTED
────────────────────────────────── */
interface DocProps {
  onSectionClick?: (sectionId: string) => void;
  activeSection?: string;
}

function GettingStartedDoc({ onSectionClick, activeSection }: DocProps) {
  const sections = [
    { id: "what-is-jwb", title: "What is JWB CORE?" },
    { id: "what-jwb-does", title: "What JWB CORE Does" },
    { id: "quick-start", title: "Quick Start" },
    { id: "health-domains", title: "The 5 Health Domains" }
  ];

  return (
    <div className="text-[color:var(--foreground)]">
      <div className="mb-10">
        <div className="flex items-center gap-2 text-xs text-[color:var(--muted-foreground)] mb-3 font-medium">
          <span>Getting Started</span> <ChevronRight size={12} /> <span className="text-[color:var(--primary)]">Introduction</span>
        </div>
        <h1 className="text-4xl font-bold text-[color:var(--jwb-heading)] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>Getting Started</h1>
        <p className="text-lg text-[color:var(--body-text)] leading-relaxed">
          Get up and running with JWB CORE — automated FHIR validation, SMART logic checks, privacy compliance scanning, and App Store certification in minutes.
        </p>
      </div>

      {/* On-page TOC */}
      <div className="bg-[color:var(--muted)] border border-[color:var(--border)] rounded-xl p-4 mb-10">
        <h3 className="text-sm font-semibold text-[color:var(--jwb-heading)] mb-3 flex items-center gap-2">
          <FileText size={14} /> On this page
        </h3>
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <button
                onClick={() => onSectionClick?.(section.id)}
                className={`text-xs text-left px-2 py-1.5 rounded transition-colors cursor-pointer hover:underline ${
                  activeSection === section.id
                    ? "bg-[color:var(--primary)] text-white"
                    : "text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--border)]"
                }`}
              >
                {section.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div data-section-id="what-is-jwb" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[color:var(--jwb-heading)] mb-3" style={{ fontFamily: "var(--font-display)" }}>What is JWB CORE?</h2>
        <p className="mb-5 leading-relaxed">
          JWB CORE is Africa's leading compliance platform for digital health applications. It connects directly to your GitHub repository and performs a deep, automated scan of your codebase against internationally recognised standards — including HL7 FHIR R4, WHO SMART Guidelines, HIPAA, and GDPR — before generating a certified evidence pack to accompany your app store submission.
        </p>
        <p className="mb-5 leading-relaxed">
          Compliance failures are the number one reason health apps are rejected during app store reviews. JWB CORE eliminates that risk by catching issues before they become rejections.
        </p>

        <h3 data-section-id="what-jwb-does" className="text-xl font-bold text-[color:var(--jwb-heading)] mb-4 mt-8 scroll-mt-24" style={{ fontFamily: "var(--font-display)" }}>What JWB CORE Does</h3>
        <div className="border-t border-[#f0f0f0] mb-6" />
        <ul className="space-y-5">
          {[
            { title: "FHIR R4 Scanning", desc: "Automated RESTful endpoint validation against official HL7 FHIR R4 specifications. Immediately flags non-conformant resource types, missing required fields, incorrect cardinality, and SMART auth scope issues." },
            { title: "SMART Guidelines Integration", desc: "Extracts and evaluates your CQL (Clinical Quality Language) logic against WHO SMART safe prescribing and diagnostic criteria. Returns severity-graded findings for your clinical and engineering teams." },
            { title: "Privacy Scanning", desc: "Over 40 automated security checks covering database encryption, TLS validation, OAuth token storage, and PII log leakage — mapped to HIPAA, GDPR, and African data sovereignty laws." },
            { title: "App Store Evidence Packs", desc: "Once your app passes evaluation, JWB CORE auto-generates a PDF evidence pack specifically formatted to satisfy Apple App Store Health and Google Play Medical review requirements." },
          ].map((item) => (
            <li key={item.title} className="flex gap-4">
              <div className="w-1.5 h-1.5 rounded-full bg-[color:var(--primary)] mt-2.5 flex-shrink-0" />
                <div>
                  <span className="font-semibold text-[color:var(--jwb-heading)]">{item.title}</span>
                  <span className="text-[color:var(--body-text)]"> — {item.desc}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div data-section-id="quick-start" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-6" style={{ fontFamily: "var(--font-display)" }}>Quick Start</h2>
        <ol className="space-y-6">
          {[
            { step: "1", title: "Connect Your Repository", desc: "Sign in with GitHub and grant JWB CORE read access to your health app repository. We never store your source code after the scan is complete." },
            { step: "2", title: "Start an Evaluation", desc: "Select the repository and branch you want to scan. JWB CORE will immediately queue a full compliance evaluation across all 5 health domains and 22 criteria." },
            { step: "3", title: "Watch Live Results", desc: "Each domain check runs concurrently. Results appear in real time — you can watch your compliance score build as checks complete. Total scan time: 3 to 5 minutes." },
            { step: "4", title: "Download Your Certificate", desc: "Once all domains pass, your AF-HIT certificate, FHIR response log, and App Store evidence pack are immediately available for download from your dashboard." },
          ].map((item) => (
            <li key={item.step} className="flex gap-5">
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-[color:var(--jwb-dark-accent)] text-[color:var(--primary-foreground)] font-bold text-sm flex items-center justify-center shadow-sm">{item.step}</div>
              <div>
                <div className="font-semibold text-[color:var(--jwb-heading)] mb-1">{item.title}</div>
                <div className="text-sm text-[color:var(--body-text)] leading-relaxed">{item.desc}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div data-section-id="health-domains" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[color:var(--jwb-heading)] mb-6" style={{ fontFamily: "var(--font-display)" }}>The 5 Health Domains</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: "FHIR Compliance", count: "8 criteria", color: "bg-blue-50 border-blue-100 text-blue-800" },
            { label: "Clinical Safety", count: "5 criteria", color: "bg-green-50 border-green-100 text-green-800" },
            { label: "Data Privacy", count: "4 criteria", color: "bg-purple-50 border-purple-100 text-purple-800" },
            { label: "App Store Readiness", count: "3 criteria", color: "bg-orange-50 border-orange-100 text-orange-800" },
            { label: "AF-HIT Certification", count: "2 criteria", color: "bg-yellow-50 border-yellow-100 text-yellow-800" },
          ].map((d) => (
            <div key={d.label} className={`border rounded-xl p-4 ${d.color}`}>
              <div className="font-semibold text-sm mb-1">{d.label}</div>
              <div className="text-xs opacity-70">{d.count}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────
   CORE ENGINE
────────────────────────────────── */
function CoreEngineDoc({ onSectionClick, activeSection }: DocProps) {
  const sections = [
    { id: "fhir-scanner", title: "FHIR R4 Scanner" },
    { id: "smart-guidelines", title: "WHO SMART Guidelines" },
    { id: "privacy-engine", title: "Privacy Engine" }
  ];

  return (
    <div className="text-[#424242]">
      <div className="mb-10">
        <div className="flex items-center gap-2 text-xs text-[#9e9e9e] mb-3 font-medium">
          <span>Core Engine</span> <ChevronRight size={12} /> <span className="text-[#1a56db]">Validation Logic</span>
        </div>
        <h1 className="text-4xl font-bold text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>Validation Logic</h1>
        <p className="text-lg text-[#616161] leading-relaxed">
          A detailed breakdown of how JWB CORE evaluates your health app codebase — from FHIR resource conformance to clinical decision audits and zero-PII scanning.
        </p>
      </div>

      {/* On-page TOC */}
      <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-4 mb-10">
        <h3 className="text-sm font-semibold text-[#111111] mb-3 flex items-center gap-2">
          <FileText size={14} /> On this page
        </h3>
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <button
                onClick={() => onSectionClick?.(section.id)}
                className={`text-xs text-left px-2 py-1.5 rounded transition-colors cursor-pointer hover:underline ${
                  activeSection === section.id
                    ? "bg-[#1a56db] text-white"
                    : "text-[#757575] hover:text-[#111111] hover:bg-[#eeeeee]"
                }`}
              >
                {section.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div data-section-id="fhir-scanner" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>FHIR R4 Scanner</h2>
        <p className="mb-6 leading-relaxed">
          The FHIR R4 Scanner is the backbone of JWB CORE's engine. When you submit a repository, it parses all REST API definitions, JSON payload schemas, and declared resource types, then validates each against the official HL7 FHIR R4 specification.
        </p>

        <h3 className="text-base font-bold text-[#212121] mb-3">What Gets Scanned</h3>
        <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-5 mb-6">
          <ul className="space-y-4 text-sm">
            {[
              { pass: true, title: "Resource Type Conformance", desc: "Ensures Patient, Observation, Condition, and other resources match R4 profile schemas exactly — no extra or missing fields." },
              { pass: true, title: "REST Endpoint Mapping", desc: "Validates CRUD operations on FHIR resources use correct HTTP verbs (GET, POST, PUT, DELETE) and return the right status codes (200, 201, 404)." },
              { pass: true, title: "Cardinality & Required Fields", desc: "Checks mandatory fields (e.g. Patient.name, Observation.code) are present and not null across all resource definitions." },
              { pass: true, title: "SMART on FHIR Auth Scopes", desc: "Confirms your app declares correct OAuth2 scopes on launch — e.g. patient/Patient.read, user/Observation.write." },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="text-green-500 font-bold mt-0.5 text-xs">✓</span>
                <span><strong className="text-[#212121]">{item.title}</strong> — {item.desc}</span>
              </li>
            ))}
          </ul>
        </div>

        <h3 className="text-base font-bold text-[#212121] mb-3">Scan Output Example</h3>
        <div className="bg-[#0d1117] rounded-xl p-5 text-sm font-mono text-[#c9d1d9] mb-6 overflow-x-auto">
          <div className="text-[#8b949e] mb-2">{`// FHIR R4 Scan Result — Patient Resource`}</div>
          <div><span className="text-[#3fb950]">✓</span> <span className="text-[#e3b341]">Patient.name</span> — cardinality OK (1..*)</div>
          <div><span className="text-[#3fb950]">✓</span> <span className="text-[#e3b341]">Patient.birthDate</span> — format valid (YYYY-MM-DD)</div>
          <div><span className="text-[#f85149]">✗</span> <span className="text-[#e3b341]">Patient.identifier</span> — required field missing (0 of 1..* found)</div>
          <div><span className="text-[#3fb950]">✓</span> <span className="text-[#e3b341]">Patient.gender</span> — binding to AdministrativeGender OK</div>
          <div className="text-[#8b949e] mt-3">Score: 3/4 · Domain: FHIR Compliance · Severity: WARNING</div>
        </div>
      </div>

      <div data-section-id="smart-guidelines" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>WHO SMART Guidelines</h2>
        <p className="mb-6 leading-relaxed">
          JWB CORE evaluates the clinical decision logic of your application against the WHO SMART Guidelines framework — evidence-based protocols for digital health tools used across Africa. This check is mandatory for AF-HIT Level 3 and Level 4 certification.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {[
            { label: "Dosing Logic", desc: "Weight-based and age-adjusted dosing algorithms validated against WHO paediatric and adult drug formulary guidance." },
            { label: "Triage Criteria", desc: "Emergency triage decision trees verified against IMCI and WHO Emergency Triage Assessment protocols." },
            { label: "Referral Pathways", desc: "Clinical referral conditions mapped to WHO standardised case management guidelines for community health workers." },
            { label: "Contraindication Flags", desc: "Drug–drug and drug–condition interaction rules cross-referenced against WHO Model Formulary 2023." },
          ].map((item) => (
            <div key={item.label} className="border border-[#eeeeee] rounded-xl p-4 bg-white hover:shadow-sm transition-shadow">
              <div className="font-semibold text-sm text-[#212121] mb-1">{item.label}</div>
              <div className="text-xs text-[#757575] leading-relaxed">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div data-section-id="privacy-engine" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Privacy Engine</h2>
        <p className="mb-6 leading-relaxed">
          Health apps handle the most sensitive class of personal data. The JWB CORE Privacy Engine runs 40+ automated checks across your codebase, mapped specifically to HIPAA, GDPR Article 9, and the Nigerian Data Protection Regulation (NDPR).
        </p>
        <ul className="space-y-5">
          {[
            { title: "Encryption at Rest", desc: "Validates that database columns and local files holding PHI are encrypted using AES-256 or equivalent. Flags plaintext storage of diagnoses, patient IDs, or lab results." },
            { title: "Secure Transmission", desc: "Checks that all outbound API calls use TLS 1.2 or higher. Flags any HTTP endpoints receiving or returning patient data." },
            { title: "Auth Token Storage", desc: "Inspects client-side code to ensure JWT and OAuth tokens are stored in secure storage (Keychain / Keystore), not in localStorage, sessionStorage, or AsyncStorage." },
            { title: "PII Exposure in Logs", desc: "Scans your logging calls for patterns matching NHS numbers, passport IDs, phone numbers, and diagnosis codes — common causes of GDPR breach notifications." },
            { title: "Third-Party SDK Auditing", desc: "Identifies analytics SDKs (e.g. Firebase Analytics, Mixpanel) embedded in your app that may inadvertently collect or transmit health data without patient consent." },
          ].map((item) => (
            <li key={item.title} className="flex gap-4 list-none">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1a56db] mt-2.5 flex-shrink-0" />
              <div>
                <span className="font-semibold text-[#212121]">{item.title}</span>
                <span className="text-sm text-[#616161]"> — {item.desc}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ──────────────────────────────────
   EVIDENCE PACKS
────────────────────────────────── */
function EvidencePacksDoc({ onSectionClick, activeSection }: DocProps) {
  const sections = [
    { id: "what-is-evidence", title: "What is an Evidence Pack?" },
    { id: "apple-google", title: "Apple vs Google Requirements" },
    { id: "download-pack", title: "How to Download Your Pack" }
  ];

  return (
    <div className="text-[#424242]">
      <div className="mb-10">
        <div className="flex items-center gap-2 text-xs text-[#9e9e9e] mb-3 font-medium">
          <span>App Store Ready</span> <ChevronRight size={12} /> <span className="text-[#1a56db]">Evidence Packs</span>
        </div>
        <h1 className="text-4xl font-bold text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>Evidence Packs</h1>
        <p className="text-lg text-[#616161] leading-relaxed">
          Automatically generate certified compliance documents tailored for Apple App Store Health and Google Play Medical review submissions.
        </p>
      </div>

      {/* On-page TOC */}
      <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-4 mb-10">
        <h3 className="text-sm font-semibold text-[#111111] mb-3 flex items-center gap-2">
          <FileText size={14} /> On this page
        </h3>
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <button
                onClick={() => onSectionClick?.(section.id)}
                className={`text-xs text-left px-2 py-1.5 rounded transition-colors cursor-pointer hover:underline ${
                  activeSection === section.id
                    ? "bg-[#1a56db] text-white"
                    : "text-[#757575] hover:text-[#111111] hover:bg-[#eeeeee]"
                }`}
              >
                {section.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div data-section-id="what-is-evidence" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>What is an Evidence Pack?</h2>
        <p className="mb-5 leading-relaxed">
          An Evidence Pack is a structured, auto-generated compliance report produced by JWB CORE after your app successfully passes all five health domain evaluations. Health and medical app category reviewers at both Apple and Google require proof of clinical safety and data privacy compliance before approving your listing. An Evidence Pack is that proof.
        </p>
        <p className="mb-8 leading-relaxed">
          Unlike generic compliance spreadsheets, JWB CORE Evidence Packs are formatted to match the exact reviewer checklists used internally at Apple App Store Connect and Google Play Console — which significantly reduces the risk of your submission being flagged for additional review.
        </p>

        <h3 className="text-lg font-bold text-[#212121] mb-5">Pack Contents</h3>
        <div className="space-y-4">
          {[
            { num: "01", title: "Executive Summary", desc: "A one-page overview of your app's overall compliance score, AF-HIT certification level, scan date, and repository commit hash — formatted for reviewers, not developers." },
            { num: "02", title: "FHIR Compliance Certificate", desc: "Detailed proof of FHIR R4 conformance, including a complete log of all validated resource types, endpoint audit results, and SMART scope declarations." },
            { num: "03", title: "Privacy Impact Assessment", desc: "A structured report of every privacy check performed, showing pass/fail results for HIPAA, GDPR, and local African data protection regulations — with remediation notes for any warnings." },
            { num: "04", title: "Clinical Safety Statement", desc: "An attestation document confirming your app's clinical decision logic was evaluated against WHO SMART Guidelines, required for medical-category app submissions." },
            { num: "05", title: "AF-HIT Certification Letter", desc: "An official signed letter from the Africa Health IT certification authority confirming your app's compliance tier (Level 1–4), recognised by major African health ministries." },
          ].map((item) => (
            <div key={item.num} className="flex gap-5 border border-[#eeeeee] rounded-xl p-5 hover:shadow-sm transition-shadow bg-white">
              <span className="text-2xl font-black text-[#bdbdbd] flex-shrink-0 w-10" style={{ fontFamily: "var(--font-display)" }}>{item.num}</span>
              <div>
                <div className="font-semibold text-[#212121] mb-1">{item.title}</div>
                <div className="text-sm text-[#616161] leading-relaxed">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div data-section-id="apple-google" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-6" style={{ fontFamily: "var(--font-display)" }}>Apple vs Google: Specific Requirements</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Apple Card */}
          <div className="border border-[#eeeeee] rounded-xl p-6 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-3 mb-5">
              <img
                src="https://cdn.brandfetch.io/apple.com/w/64/h/64?c=1id147t0MrnFsZ9YLdv"
                alt="Apple"
                className="w-8 h-8 object-contain rounded-lg"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
              <div>
                <div className="font-bold text-[#212121] text-sm">Apple App Store</div>
                <div className="text-xs text-[#9e9e9e]">Health category requirements</div>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm text-[#616161]">
              {["Health Records API usage declaration", "Clinical safety officer statement", "Data encryption proof (at rest + in transit)", "HIPAA Business Associate Agreement reference", "HealthKit permission justification narrative"].map((t) => (
                <li key={t} className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>{t}</li>
              ))}
            </ul>
            <div className="mt-5 text-xs bg-blue-50 text-blue-700 border border-blue-100 px-3 py-2 rounded-lg font-medium">All auto-generated by JWB CORE</div>
          </div>

          {/* Google Card */}
          <div className="border border-[#eeeeee] rounded-xl p-6 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-3 mb-5">
              <img
                src="https://cdn.brandfetch.io/google.com/w/64/h/64?c=1id147t0MrnFsZ9YLdv"
                alt="Google"
                className="w-8 h-8 object-contain rounded-lg"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
              <div>
                <div className="font-bold text-[#212121] text-sm">Google Play Store</div>
                <div className="text-xs text-[#9e9e9e]">Medical app requirements</div>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm text-[#616161]">
              {["Medical device software declaration", "Health & fitness data permissions audit", "GDPR consent flow evidence", "API security review summary", "Sensitive permissions justification form"].map((t) => (
                <li key={t} className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>{t}</li>
              ))}
            </ul>
            <div className="mt-5 text-xs bg-blue-50 text-blue-700 border border-blue-100 px-3 py-2 rounded-lg font-medium">All auto-generated by JWB CORE</div>
          </div>
        </div>
      </div>

      <div data-section-id="download-pack" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-6" style={{ fontFamily: "var(--font-display)" }}>How to Download Your Pack</h2>
        <ol className="space-y-6">
          {[
            { step: "1", title: "Submit Your Repository", desc: "Paste your GitHub repository URL into the JWB CORE dashboard and select the branch to scan. Private repositories are supported via secure OAuth access.", logo: "github.com" },
            { step: "2", title: "Wait for Evaluation", desc: "JWB CORE runs all checks concurrently. Most evaluations complete in 3 to 5 minutes. You will see live domain results populating as checks finish.", logo: null },
            { step: "3", title: "Resolve Any Failures", desc: "If any domain checks fail, JWB CORE provides line-by-line error reports with actionable remediation steps. Fix the issues and re-run the evaluation at no cost.", logo: null },
            { step: "4", title: "Download & Submit", desc: "Once all domains pass, the 'Download Evidence Pack' button activates. Export the PDF bundle and attach it directly to your App Store Connect or Google Play Console submission.", logo: null },
          ].map((item) => (
            <li key={item.step} className="flex gap-5 list-none">
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-[#111111] text-white font-bold text-sm flex items-center justify-center shadow-sm">{item.step}</div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <div className="font-semibold text-[#212121]">{item.title}</div>
                  {item.logo && (
                    <img
                      src={`https://cdn.brandfetch.io/${item.logo}/w/48/h/48?c=1id147t0MrnFsZ9YLdv`}
                      alt={item.logo}
                      className="w-5 h-5 object-contain rounded opacity-60"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  )}
                  {item.step === "4" && (
                    <div className="flex gap-2">
                      <img src="https://cdn.brandfetch.io/apple.com/w/48/h/48?c=1id147t0MrnFsZ9YLdv" alt="Apple" className="w-5 h-5 object-contain rounded opacity-60" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                      <img src="https://cdn.brandfetch.io/google.com/w/48/h/48?c=1id147t0MrnFsZ9YLdv" alt="Google" className="w-5 h-5 object-contain rounded opacity-60" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    </div>
                  )}
                </div>
                <div className="text-sm text-[#616161] leading-relaxed">{item.desc}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ──────────────────────────────────
   CI/CD ACTIONS
────────────────────────────────── */
function CicdActionsDoc({ onSectionClick, activeSection }: DocProps) {
  const sections = [
    { id: "cicd-overview", title: "CI/CD Integration Overview" },
    { id: "github-actions", title: "GitHub Actions Setup" },
    { id: "workflow-examples", title: "Workflow Examples" },
    { id: "best-practices", title: "Best Practices" }
  ];

  return (
    <div className="text-[color:var(--foreground)]">
      <div className="mb-10">
        <div className="flex items-center gap-2 text-xs text-[color:var(--muted-foreground)] mb-3 font-medium">
          <span>Developer</span> <ChevronRight size={12} /> <span className="text-[color:var(--primary)]">CI/CD Actions</span>
        </div>
        <h1 className="text-4xl font-bold text-[color:var(--jwb-heading)] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>CI/CD Actions</h1>
        <p className="text-lg text-[color:var(--body-text)] leading-relaxed">
          Integrate JWB CORE compliance scanning into your CI/CD pipeline for automated quality checks on every commit and pull request.
        </p>
      </div>

      {/* On-page TOC */}
      <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-4 mb-10">
        <h3 className="text-sm font-semibold text-[#111111] mb-3 flex items-center gap-2">
          <FileText size={14} /> On this page
        </h3>
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <button
                onClick={() => onSectionClick?.(section.id)}
                className={`text-xs text-left px-2 py-1.5 rounded transition-colors cursor-pointer hover:underline ${
                  activeSection === section.id
                    ? "bg-[#1a56db] text-white"
                    : "text-[#757575] hover:text-[#111111] hover:bg-[#eeeeee]"
                }`}
              >
                {section.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div data-section-id="cicd-overview" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>CI/CD Integration Overview</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          JWB CORE provides GitHub Actions workflows that automatically scan your codebase for compliance issues whenever you push changes or create pull requests. This ensures that compliance violations are caught early in the development cycle, before they reach production.
        </p>
        <div className="bg-[#f5f5f5] border border-[#e0e0e0] rounded-lg p-6 mb-6">
          <h3 className="font-semibold text-[#212121] mb-3">Key Benefits</h3>
          <ul className="space-y-2 text-sm text-[#616161]">
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>Automated compliance checks on every commit</li>
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>Prevents non-compliant code from merging</li>
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>Generates compliance reports as artifacts</li>
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>Integrates with existing GitHub workflows</li>
          </ul>
        </div>
      </div>

      <div data-section-id="github-actions" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>GitHub Actions Setup</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          To integrate JWB CORE with GitHub Actions, create a workflow file in your repository's `.github/workflows/` directory.
        </p>
        <div className="bg-[#1e1e1e] rounded-lg p-4 mb-6 overflow-x-auto">
          <pre className="text-sm text-[#d4d4d4]">
{`name: JWB CORE Compliance Scan

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  compliance-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run JWB CORE Scan
        uses: jwb-core/compliance-action@v1
        with:
          api-key: \${{ secrets.JWB_CORE_API_KEY }}
          repo-url: \${{ github.repository }}
          commit-sha: \${{ github.sha }}
`}
          </pre>
        </div>
      </div>

      <div data-section-id="workflow-examples" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Workflow Examples</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          Here are common workflow patterns for different use cases.
        </p>
        <div className="space-y-4">
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <h3 className="font-semibold text-[#212121] mb-2">Pull Request Validation</h3>
            <p className="text-sm text-[#616161] mb-3">Block merging if compliance score falls below threshold</p>
            <div className="bg-[#1e1e1e] rounded p-3 text-xs text-[#d4d4d4]">
              - name: Check Compliance Score<br/>
              &nbsp;&nbsp;if: steps.scan.outputs.score &lt; 80<br/>
              &nbsp;&nbsp;&nbsp;&nbsp;run: exit 1
            </div>
          </div>
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <h3 className="font-semibold text-[#212121] mb-2">Scheduled Scans</h3>
            <p className="text-sm text-[#616161] mb-3">Run compliance checks daily at midnight</p>
            <div className="bg-[#1e1e1e] rounded p-3 text-xs text-[#d4d4d4]">
              on:<br/>
              &nbsp;&nbsp;schedule:<br/>
              &nbsp;&nbsp;&nbsp;&nbsp;- cron: '0 0 * * *'
            </div>
          </div>
        </div>
      </div>

      <div data-section-id="best-practices" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Best Practices</h2>
        <ul className="space-y-4 text-[#616161]">
          <li className="flex items-start gap-3">
            <span className="text-blue-500 font-bold text-sm mt-0.5">1.</span>
            <div>
              <strong className="text-[#212121]">Use API Keys Securely</strong>
              <p className="text-sm mt-1">Store your JWB CORE API key in GitHub Secrets, never in your code.</p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-blue-500 font-bold text-sm mt-0.5">2.</span>
            <div>
              <strong className="text-[#212121]">Set Appropriate Thresholds</strong>
              <p className="text-sm mt-1">Configure compliance score thresholds based on your project's maturity level.</p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-blue-500 font-bold text-sm mt-0.5">3.</span>
            <div>
              <strong className="text-[#212121]">Review Artifacts</strong>
              <p className="text-sm mt-1">Download and review compliance report artifacts for detailed analysis.</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  );
}

/* ──────────────────────────────────
   API REFERENCE
────────────────────────────────── */
function ApiReferenceDoc({ onSectionClick, activeSection }: DocProps) {
  const sections = [
    { id: "api-overview", title: "API Overview" },
    { id: "authentication", title: "Authentication" },
    { id: "endpoints", title: "API Endpoints" },
    { id: "response-formats", title: "Response Formats" }
  ];

  return (
    <div className="text-[color:var(--foreground)]">
      <div className="mb-10">
        <div className="flex items-center gap-2 text-xs text-[color:var(--muted-foreground)] mb-3 font-medium">
          <span>Developer</span> <ChevronRight size={12} /> <span className="text-[color:var(--primary)]">API Reference</span>
        </div>
        <h1 className="text-4xl font-bold text-[color:var(--jwb-heading)] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>API Reference</h1>
        <p className="text-lg text-[color:var(--body-text)] leading-relaxed">
          Complete API reference for JWB CORE services, endpoints, authentication, and integration patterns.
        </p>
      </div>

      {/* On-page TOC */}
      <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-4 mb-10">
        <h3 className="text-sm font-semibold text-[#111111] mb-3 flex items-center gap-2">
          <FileText size={14} /> On this page
        </h3>
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <button
                onClick={() => onSectionClick?.(section.id)}
                className={`text-xs text-left px-2 py-1.5 rounded transition-colors cursor-pointer hover:underline ${
                  activeSection === section.id
                    ? "bg-[#1a56db] text-white"
                    : "text-[#757575] hover:text-[#111111] hover:bg-[#eeeeee]"
                }`}
              >
                {section.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div data-section-id="api-overview" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>API Overview</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          The JWB CORE API provides programmatic access to compliance scanning, report generation, and account management features. All API endpoints use RESTful conventions and return JSON responses.
        </p>
        <div className="bg-[#f5f5f5] border border-[#e0e0e0] rounded-lg p-6">
          <h3 className="font-semibold text-[#212121] mb-3">Base URL</h3>
          <code className="text-sm bg-[#1e1e1e] text-[#d4d4d4] px-3 py-2 rounded">https://api.jwbcore.com/v1</code>
        </div>
      </div>

      <div data-section-id="authentication" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Authentication</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          All API requests require authentication using an API key in the Authorization header.
        </p>
        <div className="bg-[#1e1e1e] rounded-lg p-4 mb-6">
          <pre className="text-sm text-[#d4d4d4]">
{`Authorization: Bearer YOUR_API_KEY

curl -H "Authorization: Bearer YOUR_API_KEY" \\
     https://api.jwbcore.com/v1/scan`}
          </pre>
        </div>
      </div>

      <div data-section-id="endpoints" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>API Endpoints</h2>
        <div className="space-y-4">
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
              <code className="text-sm text-[#616161]">/scan</code>
            </div>
            <h3 className="font-semibold text-[#212121] mb-2">Submit Repository for Scanning</h3>
            <p className="text-sm text-[#616161]">Initiates a compliance scan on the specified GitHub repository.</p>
          </div>
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded">GET</span>
              <code className="text-sm text-[#616161]">/scan/:scanId</code>
            </div>
            <h3 className="font-semibold text-[#212121] mb-2">Get Scan Status</h3>
            <p className="text-sm text-[#616161]">Retrieves the current status and results of a specific scan.</p>
          </div>
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded">GET</span>
              <code className="text-sm text-[#616161]">/report/:scanId</code>
            </div>
            <h3 className="font-semibold text-[#212121] mb-2">Download Compliance Report</h3>
            <p className="text-sm text-[#616161]">Downloads the full compliance report in PDF format.</p>
          </div>
        </div>
      </div>

      <div data-section-id="response-formats" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Response Formats</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          All API responses follow a consistent JSON format with status codes indicating success or failure.
        </p>
        <div className="bg-[#1e1e1e] rounded-lg p-4">
          <pre className="text-sm text-[#d4d4d4]">
{`{
  "success": true,
  "data": {
    "scanId": "scan_123abc",
    "status": "completed",
    "score": 95,
    "domains": {
      "fhir": { "status": "pass", "score": 98 },
      "privacy": { "status": "pass", "score": 92 }
    }
  },
  "error": null
}`}
          </pre>
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────
   CLI TOOL
────────────────────────────────── */
function CliToolDoc({ onSectionClick, activeSection }: DocProps) {
  const sections = [
    { id: "cli-overview", title: "CLI Overview" },
    { id: "installation", title: "Installation" },
    { id: "commands", title: "Available Commands" },
    { id: "configuration", title: "Configuration" }
  ];

  return (
    <div className="text-[color:var(--foreground)]">
      <div className="mb-10">
        <div className="flex items-center gap-2 text-xs text-[color:var(--muted-foreground)] mb-3 font-medium">
          <span>Developer</span> <ChevronRight size={12} /> <span className="text-[color:var(--primary)]">CLI Tool</span>
        </div>
        <h1 className="text-4xl font-bold text-[color:var(--jwb-heading)] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>CLI Tool</h1>
        <p className="text-lg text-[color:var(--body-text)] leading-relaxed">
          Command-line interface for JWB CORE. Installation, usage, commands, and integration with development workflows.
        </p>
      </div>

      {/* On-page TOC */}
      <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-4 mb-10">
        <h3 className="text-sm font-semibold text-[#111111] mb-3 flex items-center gap-2">
          <FileText size={14} /> On this page
        </h3>
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <button
                onClick={() => onSectionClick?.(section.id)}
                className={`text-xs text-left px-2 py-1.5 rounded transition-colors cursor-pointer hover:underline ${
                  activeSection === section.id
                    ? "bg-[#1a56db] text-white"
                    : "text-[#757575] hover:text-[#111111] hover:bg-[#eeeeee]"
                }`}
              >
                {section.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div data-section-id="cli-overview" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>CLI Overview</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          The JWB CORE CLI provides a powerful command-line interface for running compliance scans locally, integrating with pre-commit hooks, and automating workflows in your development environment.
        </p>
        <div className="bg-[#f5f5f5] border border-[#e0e0e0] rounded-lg p-6 mb-6">
          <h3 className="font-semibold text-[#212121] mb-3">Key Features</h3>
          <ul className="space-y-2 text-sm text-[#616161]">
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>Local compliance scanning without web interface</li>
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>Pre-commit hook integration</li>
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>CI/CD pipeline compatibility</li>
            <li className="flex items-start gap-2"><span className="text-green-500 font-bold text-xs mt-0.5">✓</span>JSON output for automation</li>
          </ul>
        </div>
      </div>

      <div data-section-id="installation" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Installation</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          Install the JWB CORE CLI using npm, yarn, or download the binary directly.
        </p>
        <div className="space-y-4">
          <div className="bg-[#1e1e1e] rounded-lg p-4">
            <h3 className="text-sm font-semibold text-[#d4d4d4] mb-2">Using npm</h3>
            <pre className="text-sm text-[#d4d4d4]">npm install -g @jwbcore/cli</pre>
          </div>
          <div className="bg-[#1e1e1e] rounded-lg p-4">
            <h3 className="text-sm font-semibold text-[#d4d4d4] mb-2">Using yarn</h3>
            <pre className="text-sm text-[#d4d4d4]">yarn global add @jwbcore/cli</pre>
          </div>
          <div className="bg-[#1e1e1e] rounded-lg p-4">
            <h3 className="text-sm font-semibold text-[#d4d4d4] mb-2">Verify Installation</h3>
            <pre className="text-sm text-[#d4d4d4]">jwbcore --version</pre>
          </div>
        </div>
      </div>

      <div data-section-id="commands" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Available Commands</h2>
        <div className="space-y-4">
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <code className="text-sm bg-[#f5f5f5] px-2 py-1 rounded">jwbcore scan [path]</code>
            <p className="text-sm text-[#616161] mt-2">Run compliance scan on the specified directory or repository.</p>
          </div>
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <code className="text-sm bg-[#f5f5f5] px-2 py-1 rounded">jwbcore init</code>
            <p className="text-sm text-[#616161] mt-2">Initialize configuration file in the current directory.</p>
          </div>
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <code className="text-sm bg-[#f5f5f5] px-2 py-1 rounded">jwbcore report [scanId]</code>
            <p className="text-sm text-[#616161] mt-2">Generate and download compliance report for a specific scan.</p>
          </div>
          <div className="border border-[#eeeeee] rounded-lg p-5">
            <code className="text-sm bg-[#f5f5f5] px-2 py-1 rounded">jwbcore auth login</code>
            <p className="text-sm text-[#616161] mt-2">Authenticate with your JWB CORE account.</p>
          </div>
        </div>
      </div>

      <div data-section-id="configuration" className="border-t border-[#f0f0f0] pt-10 mb-10 scroll-mt-24">
        <h2 className="text-2xl font-bold text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Configuration</h2>
        <p className="mb-6 leading-relaxed text-[#616161]">
          Configure the CLI using a `.jwbcore.json` file in your project root.
        </p>
        <div className="bg-[#1e1e1e] rounded-lg p-4">
          <pre className="text-sm text-[#d4d4d4]">
{`{
  "apiKey": "your-api-key",
  "threshold": 80,
  "domains": ["fhir", "privacy", "smart"],
  "output": "json",
  "preCommit": true
}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
