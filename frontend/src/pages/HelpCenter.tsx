import React, { useState } from "react";
import { HelpCircle, ChevronRight, FileText, ArrowRight, CheckCircle2, AlertTriangle, Book, Video, Mail, Phone, MessageSquare, Settings } from 'lucide-react';
import { Search } from 'lucide-react';

interface HelpCenterProps {
  onNavigate: (page: string) => void;
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

interface HelpArticle {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  icon: string;
  content: string;
}

export function HelpCenter({ onNavigate }: HelpCenterProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<HelpArticle | null>(null);

  const categories = ['all', 'Getting Started', 'Account & Billing', 'Scanning & Compliance', 'Integrations', 'Troubleshooting'];

  const faqs: FAQItem[] = [
    {
      id: '1',
      question: 'How do I get started with JWB CORE?',
      answer: 'To get started, sign up for an account on our website, connect your repository, and run your first compliance scan. Our onboarding wizard will guide you through the process step by step.',
      category: 'Getting Started'
    },
    {
      id: '2',
      question: 'What programming languages does JWB CORE support?',
      answer: 'JWB CORE supports all major programming languages including JavaScript, TypeScript, Python, Java, Go, Ruby, PHP, and more. Our scanner analyzes your code regardless of the language.',
      category: 'Getting Started'
    },
    {
      id: '3',
      question: 'How do I upgrade my subscription plan?',
      answer: 'You can upgrade your plan by going to Settings > Billing in your dashboard. Choose the plan that best fits your needs and follow the checkout process.',
      category: 'Account & Billing'
    },
    {
      id: '4',
      question: 'What payment methods do you accept?',
      answer: 'We accept all major credit cards (Visa, MasterCard, American Express), PayPal, and bank transfers for enterprise customers.',
      category: 'Account & Billing'
    },
    {
      id: '5',
      question: 'How does the compliance scoring work?',
      answer: 'Our compliance scoring system analyzes your code against multiple standards including FHIR, HIPAA, GDPR, and app store requirements. Each area is scored individually, and we provide an overall compliance percentage.',
      category: 'Scanning & Compliance'
    },
    {
      id: '6',
      question: 'Can I customize the compliance rules?',
      answer: 'Yes, enterprise customers can customize compliance rules to match their specific requirements. Contact our sales team to learn more about custom rule configurations.',
      category: 'Scanning & Compliance'
    },
    {
      id: '7',
      question: 'How do I integrate JWB CORE with GitHub Actions?',
      answer: 'We provide a GitHub Action that you can add to your workflow. Simply add your API key as a secret and include the action in your .github/workflows directory.',
      category: 'Integrations'
    },
    {
      id: '8',
      question: 'Does JWB CORE integrate with CI/CD pipelines?',
      answer: 'Yes, we integrate with all major CI/CD platforms including GitHub Actions, GitLab CI, Jenkins, CircleCI, and more.',
      category: 'Integrations'
    },
    {
      id: '9',
      question: 'My scan is taking too long. What should I do?',
      answer: 'Scan time depends on your repository size. For large repositories, consider excluding test files and dependencies. If scans are consistently slow, contact support for optimization tips.',
      category: 'Troubleshooting'
    },
    {
      id: '10',
      question: 'I\'m getting false positives. How can I fix this?',
      answer: 'You can mark issues as false positives in your dashboard. We use this feedback to improve our scanning engine. For persistent issues, contact our support team.',
      category: 'Troubleshooting'
    }
  ];

  const helpArticles: HelpArticle[] = [
    {
      id: '1',
      title: 'Quick Start Guide',
      excerpt: 'Get up and running with JWB CORE in minutes with our comprehensive quick start guide.',
      category: 'Getting Started',
      icon: 'Book',
      content: `<h2>Getting Started with JWB CORE</h2>
      <p>Welcome to JWB CORE! This quick start guide will help you get up and running in just a few minutes.</p>
      
      <h3>Step 1: Create an Account</h3>
      <p>Visit our website and click "Get Started" to create your free account. You can sign up using your GitHub account or email.</p>
      
      <h3>Step 2: Connect Your Repository</h3>
      <p>After logging in, you'll be prompted to connect your repository. We support GitHub, GitLab, and Bitbucket. Choose your platform and authorize access to your repository.</p>
      
      <h3>Step 3: Run Your First Scan</h3>
      <p>Once connected, click "Start Scan" to begin your first compliance scan. Our system will analyze your code against FHIR, HIPAA, GDPR, and app store requirements.</p>
      
      <h3>Step 4: Review Results</h3>
      <p>After the scan completes, you'll see a detailed report with your compliance score, identified issues, and recommendations for fixes.</p>
      
      <h3>Step 5: Fix Issues and Rescan</h3>
      <p>Address the identified issues in your code, then run another scan to verify your fixes. Repeat until you achieve your desired compliance score.</p>
      
      <h2>Tips for Success</h2>
      <ul>
        <li>Start with a small, focused repository for your first scan</li>
        <li>Review the detailed explanations for each issue</li>
        <li>Use our documentation to understand specific compliance requirements</li>
        <li>Set up automated scanning with GitHub Actions for continuous compliance</li>
      </ul>`
    },
    {
      id: '2',
      title: 'Connecting Your Repository',
      excerpt: 'Learn how to connect your GitHub, GitLab, or Bitbucket repository to JWB CORE.',
      category: 'Getting Started',
      icon: 'Settings',
      content: `<h2>Connecting Your Repository</h2>
      <p>JWB CORE integrates seamlessly with popular version control systems. Here's how to connect your repository.</p>
      
      <h3>GitHub Integration</h3>
      <ol>
        <li>Click "Connect Repository" in your dashboard</li>
        <li>Select "GitHub" as your platform</li>
        <li>Authorize JWB CORE to access your repositories</li>
        <li>Select the repository you want to scan</li>
        <li>Choose which branches to include in scans</li>
      </ol>
      
      <h3>GitLab Integration</h3>
      <ol>
        <li>Click "Connect Repository" in your dashboard</li>
        <li>Select "GitLab" as your platform</li>
        <li>Authorize JWB CORE to access your projects</li>
        <li>Select the project you want to scan</li>
        <li>Configure scan settings for your project</li>
      </ol>
      
      <h3>Bitbucket Integration</h3>
      <ol>
        <li>Click "Connect Repository" in your dashboard</li>
        <li>Select "Bitbucket" as your platform</li>
        <li>Authorize JWB CORE to access your repositories</li>
        <li>Select the repository you want to scan</li>
        <li>Set up webhooks for automatic scanning</li>
      </ol>
      
      <h2>Permissions Required</h2>
      <p>JWB CORE requires read access to your repository to analyze your code. We never modify your code or push changes without your explicit permission.</p>
      
      <h2>Troubleshooting</h2>
      <p>If you encounter issues connecting your repository, ensure you have the necessary permissions and that your repository is accessible. Contact support if problems persist.</p>`
    },
    {
      id: '3',
      title: 'Understanding Compliance Scores',
      excerpt: 'Deep dive into how our compliance scoring system works and how to improve your scores.',
      category: 'Scanning & Compliance',
      icon: 'HelpCircle',
      content: `<h2>Understanding Compliance Scores</h2>
      <p>JWB CORE provides a comprehensive compliance score that reflects how well your health application meets industry standards.</p>
      
      <h3>How Scores Are Calculated</h3>
      <p>Your compliance score is calculated across five health domains:</p>
      <ul>
        <li><strong>FHIR Compliance (20%):</strong> Adherence to FHIR R4 specifications</li>
        <li><strong>Clinical Safety (20%):</strong> Implementation of clinical decision support</li>
        <li><strong>Data Privacy (20%):</strong> HIPAA and GDPR compliance</li>
        <li><strong>App Store Readiness (20%):</strong> Apple and Google app store requirements</li>
        <li><strong>AF-HIT Certification (20%):</strong> African health certification standards</li>
      </ul>
      
      <h3>Score Ranges</h3>
      <ul>
        <li><strong>90-100%:</strong> Excellent - Ready for production</li>
        <li><strong>80-89%:</strong> Good - Minor improvements needed</li>
        <li><strong>70-79%:</strong> Fair - Several issues to address</li>
        <li><strong>60-69%:</strong> Needs Work - Significant improvements required</li>
        <li><strong>Below 60%:</strong> Poor - Major compliance gaps</li>
      </ul>
      
      <h3>Improving Your Score</h3>
      <p>Focus on high-impact issues first. Address critical security vulnerabilities, then work on FHIR resource compliance, and finally tackle optimization and best practices.</p>
      
      <h3>Continuous Monitoring</h3>
      <p>Set up automated scanning to monitor your compliance score over time. This helps catch regressions early and maintain high standards.</p>`
    },
    {
      id: '4',
      title: 'FHIR Validation Guide',
      excerpt: 'Everything you need to know about FHIR validation and common issues to avoid.',
      category: 'Scanning & Compliance',
      icon: 'FileText',
      content: `<h2>FHIR Validation Guide</h2>
      <p>FHIR (Fast Healthcare Interoperability Resources) is the standard for healthcare data exchange. Our scanner validates your implementation against FHIR R4 specifications.</p>
      
      <h3>What We Check</h3>
      <ul>
        <li>Resource type conformance</li>
        <li>Required fields and cardinality</li>
        <li>Data type validation</li>
        <li>Reference integrity</li>
        <li>Terminology system usage</li>
        <li>REST endpoint implementation</li>
      </ul>
      
      <h3>Common Issues</h3>
      <ul>
        <li><strong>Missing Required Fields:</strong> Ensure all required fields are populated</li>
        <li><strong>Incorrect Data Types:</strong> Use the correct FHIR data types</li>
        <li><strong>Broken References:</strong> Verify all references point to valid resources</li>
        <li><strong>Non-Standard Terminology:</strong> Use standard code systems like SNOMED CT and LOINC</li>
      </ul>
      
      <h3>Best Practices</h3>
      <ul>
        <li>Follow official FHIR implementation guides</li>
        <li>Use the FHIR validator during development</li>
        <li>Test with public FHIR servers</li>
        <li>Keep your FHIR version consistent</li>
      </ul>
      
      <h3>Resources</h3>
      <p>Visit the official HL7 FHIR website for detailed specifications and implementation guides.</p>`
    },
    {
      id: '5',
      title: 'GitHub Actions Integration',
      excerpt: 'Step-by-step guide to integrating JWB CORE with GitHub Actions for automated scanning.',
      category: 'Integrations',
      icon: 'Settings',
      content: `<h2>GitHub Actions Integration</h2>
      <p>Automate your compliance scanning with GitHub Actions to catch issues early in your development workflow.</p>
      
      <h3>Prerequisites</h3>
      <ul>
        <li>A JWB CORE account and API key</li>
        <li>A GitHub repository with your health application code</li>
        <li>Admin access to the repository for GitHub Actions</li>
      </ul>
      
      <h3>Step 1: Get Your API Key</h3>
      <p>Log in to your JWB CORE dashboard and navigate to Settings > API Keys. Generate a new API key and copy it.</p>
      
      <h3>Step 2: Add API Key to GitHub Secrets</h3>
      <ol>
        <li>Go to your GitHub repository settings</li>
        <li>Navigate to Secrets and variables > Actions</li>
        <li>Click "New repository secret"</li>
        <li>Name it <code>JWB_CORE_API_KEY</code></li>
        <li>Paste your API key as the value</li>
      </ol>
      
      <h3>Step 3: Create Workflow File</h3>
      <p>Create <code>.github/workflows/jwb-compliance.yml</code> in your repository with the following content:</p>
      <pre><code>name: JWB CORE Compliance Scan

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
          commit-sha: \${{ github.sha }}</code></pre>
      
      <h3>Step 4: Customize Your Workflow</h3>
      <p>You can customize the workflow to fit your needs, such as setting compliance score thresholds or adding specific scan domains.</p>`
    },
    {
      id: '6',
      title: 'Contact Support',
      excerpt: 'How to get help when you need it - chat, email, or phone support options.',
      category: 'Troubleshooting',
      icon: 'MessageSquare',
      content: `<h2>Contact Support</h2>
      <p>Our support team is here to help you succeed with JWB CORE. Here are the ways you can reach us.</p>
      
      <h3>Live Chat</h3>
      <p>Get instant help through our live chat feature available in your dashboard. Our support team is available Monday through Friday, 9 AM to 6 PM UTC.</p>
      
      <h3>Email Support</h3>
      <p>Send us an email at support@jwbcore.com. We typically respond within 24 hours on business days. Include your account email and a detailed description of your issue.</p>
      
      <h3>Phone Support</h3>
      <p>Enterprise customers can access phone support. Contact your account manager for the dedicated support line.</p>
      
      <h3>Community Forum</h3>
      <p>Join our community forum to connect with other JWB CORE users, share best practices, and get help from the community.</p>
      
      <h3>Documentation</h3>
      <p>Check our comprehensive documentation for answers to common questions and detailed guides.</p>
      
      <h3>Before Contacting Support</h3>
      <ul>
        <li>Check our documentation and FAQ</li>
        <li>Search the community forum for similar issues</li>
        <li>Gather relevant information like error messages and screenshots</li>
        <li>Note your account email and repository details</li>
      </ul>`
    }
  ];

  const filteredFAQs = faqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredArticles = helpArticles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         article.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || article.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Book': return <Book size={24} />;
      case 'MessageSquare': return <MessageSquare size={24} />;
      case 'FileText': return <FileText size={24} />;
      case 'Settings': return <Settings size={24} />;
      case 'HelpCircle': return <HelpCircle size={24} />;
      default: return <HelpCircle size={24} />;
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="h-14 border-b border-[#eeeeee] sticky top-0 bg-white/90 backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
          <button onClick={() => onNavigate('landing')} className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium">
            <ArrowRight size={14} className="rotate-180" /> JWB CORE
          </button>
          <ArrowRight size={12} className="text-[#bdbdbd]" />
          <span className="text-sm font-semibold text-[#212121]">Help Center</span>
        </div>
      </div>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pt-20 pb-16 text-center">
        <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
          How can we help you?
        </h1>
        <p className="text-lg text-[#616161] max-w-2xl mx-auto leading-relaxed mb-8">
          Search our knowledge base or browse the categories below to find answers to your questions.
        </p>
        
        {/* Search Bar */}
        <div className="max-w-2xl mx-auto relative text-left">
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
            <input
              id="input-help-search"
              name="search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for help articles and FAQs..."
              className="w-full pl-11 pr-5 py-4 bg-white border border-neutral-200 rounded-2xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-lg transition-all"
            />
          </div>
        </div>
      </section>

      {/* Category Filter */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pb-12">
        <div className="flex flex-wrap gap-3">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-full text-sm transition-colors ${
                selectedCategory === category
                  ? 'bg-black text-white'
                  : 'bg-[#f5f5f3] text-[#616161] hover:bg-[#e0e0e0]'
              }`}
            >
              {category === 'all' ? 'All Topics' : category}
            </button>
          ))}
        </div>
      </section>

      {/* Help Articles */}
      {!selectedArticle ? (
        <section className="max-w-6xl mx-auto px-8 lg:px-16 pb-16">
          <h2 className="text-2xl font-bold text-[#111111] mb-6">Popular Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <div
                key={article.id}
                onClick={() => setSelectedArticle(article)}
                className="p-6 border border-[#e0e0e0] rounded-xl hover:border-black transition-colors cursor-pointer group"
              >
                <div className="w-12 h-12 bg-[#f5f5f3] rounded-lg flex items-center justify-center mb-4 text-black group-hover:bg-black group-hover:text-white transition-colors">
                  {getIcon(article.icon)}
                </div>
                <span className="text-xs text-[#616161] uppercase tracking-wide mb-2 block">{article.category}</span>
                <h3 className="text-lg font-bold text-[#111111] mb-2 group-hover:underline">{article.title}</h3>
                <p className="text-sm text-[#616161] mb-4">{article.excerpt}</p>
                <div className="flex items-center gap-2 text-sm text-black font-medium">
                  Read more <ChevronRight size={16} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="max-w-4xl mx-auto px-8 lg:px-16 pb-16">
          <button
            onClick={() => setSelectedArticle(null)}
            className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors mb-8"
          >
            <ArrowRight size={14} className="rotate-180" /> Back to Help Center
          </button>
          <article>
            <div className="w-16 h-16 bg-black rounded-xl flex items-center justify-center mb-6 text-white">
              {getIcon(selectedArticle.icon)}
            </div>
            <span className="text-xs text-[#616161] uppercase tracking-wide mb-2 block">{selectedArticle.category}</span>
            <h1 className="text-4xl font-bold text-[#111111] mb-6">{selectedArticle.title}</h1>
            <div className="prose prose-lg max-w-none text-[#424242] leading-relaxed">
              <div dangerouslySetInnerHTML={{ __html: selectedArticle.content }} />
            </div>
          </article>
        </section>
      )}

      {/* FAQ Section */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pb-16">
        <h2 className="text-2xl font-bold text-[#111111] mb-6">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {filteredFAQs.map((faq) => (
            <div
              key={faq.id}
              className="border border-[#e0e0e0] rounded-xl overflow-hidden"
            >
              <button
                onClick={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#fafafa] transition-colors"
              >
                <span className="font-medium text-[#111111]">{faq.question}</span>
                <ChevronRight
                  size={20}
                  className={`text-[#616161] transition-transform ${
                    expandedFAQ === faq.id ? 'rotate-90' : ''
                  }`}
                />
              </button>
              {expandedFAQ === faq.id && (
                <div className="px-6 pb-4 pt-0">
                  <p className="text-[#616161] leading-relaxed">{faq.answer}</p>
                  <span className="text-xs text-[#9e9e9e] mt-2 block">{faq.category}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Contact Support */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pb-24">
        <div className="bg-black rounded-2xl p-8 md:p-12 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Still need help?</h2>
          <p className="text-[#bdbdbd] mb-8 max-w-2xl mx-auto">
            Our support team is here to help you. Reach out to us and we'll get back to you as soon as possible.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="px-6 py-3 bg-white text-black rounded-lg hover:bg-[#f5f5f3] transition-colors font-medium">
              Contact Support
            </button>
            <button className="px-6 py-3 border border-white text-white rounded-lg hover:bg-white/10 transition-colors font-medium">
              Live Chat
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
