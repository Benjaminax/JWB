import React, { useState, useEffect } from "react";
import { Calendar, User, Tag, Folder, Clock, Filter, ArrowRight, Search } from "lucide-react";

import { api } from "../lib/api";

interface BlogPageProps {
  onNavigate: (page: string) => void;
  initialSlug?: string;
}

interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  authorEmail: string;
  coverImage?: string;
  tags: string[];
  category: string;
  published: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export function BlogPage({ onNavigate, initialSlug }: BlogPageProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);
  const postsPerPage = 9;

  useEffect(() => {
    if (initialSlug) {
      loadPostBySlug(initialSlug);
    } else {
      loadPosts();
    }
  }, [currentPage, selectedCategory, selectedTag, initialSlug]);

  const loadPosts = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const params = new URLSearchParams({ page: String(currentPage), limit: String(postsPerPage) });
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (selectedTag !== 'all') params.set('tag', selectedTag);
      const response = await api.get(`/blog?${params.toString()}`);
      const nextPosts = Array.isArray(response.posts) ? response.posts : [];
      setPosts(nextPosts);
      setTotalPosts(Number.isFinite(Number(response.total)) ? Number(response.total) : nextPosts.length);
    } catch (error) {
      console.error('Failed to load blog posts:', error);
      setPosts([]);
      setTotalPosts(0);
      setLoadError('Blog posts could not be loaded. No sample posts are being shown.');
    } finally {
      setLoading(false);
    }
  };

  const loadPostBySlug = async (slug: string) => {
    try {
      setLoading(true);
      const response = await api.get(`/blog/${slug}`);
      setSelectedPost(response.post);
    } catch (error) {
      console.error('Failed to load blog post:', error);
      onNavigate('blog');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['all', 'General', 'Product Updates', 'Company News', 'Tutorials', 'Case Studies', 'Industry Insights'];
  const allTags = Array.from(new Set(posts.flatMap(post => post.tags))).slice(0, 10);

  const getDummyPosts = (): BlogPost[] => [
    {
      _id: '1',
      title: 'JWB CORE 2.0: Major Platform Update Launches',
      slug: 'jwb-core-2-0-major-platform-update-launches',
      excerpt: 'We are thrilled to announce the launch of JWB CORE 2.0, featuring enhanced FHIR validation, new privacy scanning capabilities, and improved integration with major CI/CD platforms.',
      content: `<p>We are thrilled to announce the launch of JWB CORE 2.0, our most significant platform update to date. This release brings major enhancements to our compliance scanning engine, improved user experience, and new integrations that make it easier than ever to ensure your health applications meet international standards.</p>
      
      <h2>Key Features in JWB CORE 2.0</h2>
      <ul>
        <li><strong>Enhanced FHIR R4 Validation:</strong> Our scanner now supports 50+ additional FHIR resources with improved error detection and detailed reporting.</li>
        <li><strong>Advanced Privacy Scanning:</strong> New HIPAA and GDPR compliance checks with automated risk assessment and remediation suggestions.</li>
        <li><strong>CI/CD Integration:</strong> Native support for GitHub Actions, GitLab CI, and Jenkins with one-click setup.</li>
        <li><strong>Real-time Collaboration:</strong> Team members can now collaborate on compliance scans with role-based access control.</li>
        <li><strong>Improved Dashboard:</strong> Completely redesigned dashboard with better visualization of compliance scores and trends.</li>
      </ul>
      
      <h2>What This Means for You</h2>
      <p>With JWB CORE 2.0, you can expect faster scan times (up to 40% improvement), more accurate results, and a streamlined workflow that integrates seamlessly with your existing development process. Our new privacy scanning capabilities help you identify potential data protection issues before they become compliance violations.</p>
      
      <h2>Migration Guide</h2>
      <p>Existing users can upgrade to JWB CORE 2.0 with zero downtime. All your historical scan data and configurations will be preserved. Check out our documentation for detailed migration instructions.</p>
      
      <p>We're committed to continuously improving JWB CORE to help you build compliant health applications faster. This release is just the beginning of what we have planned for 2024.</p>`,
      author: 'JWB CORE Team',
      authorEmail: 'team@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=400&fit=crop',
      tags: ['product-update', 'fhir', 'privacy', 'cicd'],
      category: 'Product Updates',
      published: true,
      publishedAt: '2024-01-15T10:00:00Z',
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z'
    },
    {
      _id: '2',
      title: 'Understanding WHO SMART Guidelines for Digital Health',
      slug: 'understanding-who-smart-guidelines-digital-health',
      excerpt: 'A comprehensive guide to WHO SMART Guidelines and how JWB CORE helps you implement them in your health applications for better clinical decision support.',
      content: `<p>The World Health Organization's SMART Guidelines represent a paradigm shift in how digital health interventions are developed and implemented. These guidelines provide a structured approach to creating digital health solutions that are evidence-based, interoperable, and scalable.</p>
      
      <h2>What Are SMART Guidelines?</h2>
      <p>SMART stands for <strong>S</strong>tandards-based, <strong>M</strong>odifiable, <strong>A</strong>ccessible, <strong>R</strong>eusable, and <strong>T</strong>estable. These guidelines combine clinical guidelines with digital implementation specifications to ensure that digital health tools are built on best practices.</p>
      
      <h2>Key Components</h2>
      <ul>
        <li><strong>Clinical Content:</strong> Evidence-based recommendations from WHO guidelines</li>
        <li><strong>Digital Specifications:</strong> FHIR resources and CQL logic for implementation</li>
        <li><strong>Implementation Guidance:</strong> Best practices for deployment and integration</li>
        <li><strong>Testing Frameworks:</strong> Validation tools to ensure correct implementation</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform automatically validates your health applications against WHO SMART Guidelines, checking for:</p>
      <ul>
        <li>Correct FHIR resource implementation</li>
        <li>Proper CQL logic for clinical decision support</li>
        <li>Adherence to WHO-recommended data structures</li>
        <li>Compatibility with international health standards</li>
      </ul>
      
      <h2>Getting Started</h2>
      <p>To implement SMART Guidelines in your application, start by connecting your repository to JWB CORE. Our scanner will automatically identify areas where your implementation can be improved to align with WHO recommendations.</p>
      
      <p>By following SMART Guidelines, you ensure that your digital health solution is built on a foundation of clinical excellence and technical best practices, ultimately leading to better health outcomes.</p>`,
      author: 'Dr. Sarah Chen',
      authorEmail: 'sarah.chen@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=400&fit=crop',
      tags: ['smart-guidelines', 'who', 'fhir', 'tutorial'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2024-01-10T14:30:00Z',
      createdAt: '2024-01-10T14:30:00Z',
      updatedAt: '2024-01-10T14:30:00Z'
    },
    {
      _id: '3',
      title: 'Case Study: How HealthTech Africa Achieved 98% Compliance Score',
      slug: 'case-study-healthtech-africa-98-compliance-score',
      excerpt: 'Learn how HealthTech Africa used JWB CORE to identify and fix compliance issues, achieving a 98% compliance score and successfully passing Apple App Store review.',
      content: `<p>HealthTech Africa, a leading telemedicine platform serving over 500,000 users across 12 African countries, faced a critical challenge: their app was repeatedly rejected from the Apple App Store due to compliance issues. This case study explores how they used JWB CORE to turn things around.</p>
      
      <h2>The Challenge</h2>
      <p>HealthTech Africa's telemedicine application was feature-rich and user-friendly, but it struggled with compliance. Key issues included:</p>
      <ul>
        <li>Incomplete FHIR resource implementation</li>
        <li>Missing privacy controls for patient data</li>
        <li>Inconsistent clinical decision support logic</li>
        <li>Lack of proper data encryption in transit</li>
      </ul>
      
      <p>After three consecutive App Store rejections, the team knew they needed a systematic approach to compliance.</p>
      
      <h2>The Solution</h2>
      <p>HealthTech Africa integrated JWB CORE into their development workflow:</p>
      <ol>
        <li>Connected their GitHub repository to JWB CORE</li>
        <li>Set up automated scanning on every pull request</li>
        <li>Used our detailed reports to prioritize fixes</li>
        <li>Leveraged our evidence pack generation for App Store submission</li>
      </ol>
      
      <h2>Results</h2>
      <p>Within 6 weeks, HealthTech Africa achieved remarkable results:</p>
      <ul>
        <li>Compliance score increased from 72% to 98%</li>
        <li>All 47 critical compliance issues were resolved</li>
        <li>App Store approval on first submission</li>
        <li>Development velocity increased by 25% due to automated checks</li>
      </ul>
      
      <h2>Key Learnings</h2>
      <p>"JWB CORE transformed our approach to compliance," says Amina Okonkwo, CTO at HealthTech Africa. "Instead of guessing what was wrong, we had clear, actionable insights. The automated scanning caught issues we would have missed, and the evidence pack generation saved us weeks of documentation work."</p>
      
      <h2>Conclusion</h2>
      <p>HealthTech Africa's success demonstrates that with the right tools, compliance doesn't have to be a bottleneck. JWB CORE enabled them to build better software faster while ensuring they met all necessary standards for health applications.</p>`,
      author: 'Amina Okonkwo',
      authorEmail: 'amina@healthtechafrica.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&h=400&fit=crop',
      tags: ['case-study', 'app-store', 'compliance', 'success-story'],
      category: 'Case Studies',
      published: true,
      publishedAt: '2024-01-05T09:00:00Z',
      createdAt: '2024-01-05T09:00:00Z',
      updatedAt: '2024-01-05T09:00:00Z'
    },
    {
      _id: '4',
      title: 'New App Store Requirements for Health Apps in 2024',
      slug: 'new-app-store-requirements-health-apps-2024',
      excerpt: "Apple and Google have updated their requirements for health applications. Here's what you need to know and how JWB CORE helps you stay compliant.",
      content: `<p>Both Apple and Google have introduced new requirements for health applications in their respective app stores. These changes reflect the evolving landscape of digital health and the need for stronger consumer protections.</p>
      
      <h2>Apple App Store Updates</h2>
      <p>Apple's new requirements for health apps include:</p>
      <ul>
        <li><strong>Enhanced Privacy Disclosures:</strong> Health apps must now provide detailed privacy policies that explain how health data is collected, used, and shared.</li>
        <li><strong>Clinical Safety Documentation:</strong> Apps making health claims must submit evidence of clinical safety and efficacy.</li>
        <li><strong>Data Encryption Requirements:</strong> All health data must be encrypted both at rest and in transit using industry-standard encryption.</li>
        <li><strong>HealthKit Integration:</strong> Apps using HealthKit must follow updated integration guidelines and provide clear user consent flows.</li>
      </ul>
      
      <h2>Google Play Store Updates</h2>
      <p>Google has also updated its policies for health applications:</p>
      <ul>
        <li><strong>Medical Device Classification:</strong> Apps that function as medical devices must provide appropriate certifications.</li>
        <li><strong>Health Data Permissions:</strong> Enhanced requirements for requesting and handling health and fitness data permissions.</li>
        <li><strong>GDPR Compliance:</strong> Apps serving European users must demonstrate GDPR compliance for health data processing.</li>
        <li><strong>Age Verification:</strong> Stricter age verification requirements for apps targeting minors with health features.</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform automatically checks your application against these new requirements:</p>
      <ul>
        <li>Generates required privacy documentation</li>
        <li>Validates encryption implementation</li>
        <li>Checks HealthKit and Google Fit integration compliance</li>
        <li>Creates evidence packs for submission</li>
        <li>Monitors for policy updates and alerts you to changes</li>
      </ul>
      
      <h2>Timeline</h2>
      <p>These new requirements are being phased in throughout 2024. Apps submitted after March 1, 2024, must comply with the updated policies. Existing apps have until June 30, 2024, to update their compliance documentation.</p>
      
      <h2>Next Steps</h2>
      <p>To ensure your app remains compliant, connect your repository to JWB CORE today. Our automated scanning will identify any gaps in your compliance and provide actionable recommendations for remediation.</p>`,
      author: 'JWB CORE Team',
      authorEmail: 'team@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&h=400&fit=crop',
      tags: ['app-store', 'regulations', 'compliance', '2024'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2024-01-01T11:00:00Z',
      createdAt: '2024-01-01T11:00:00Z',
      updatedAt: '2024-01-01T11:00:00Z'
    },
    {
      _id: '5',
      title: 'Integrating JWB CORE with GitHub Actions: A Complete Guide',
      slug: 'integrating-jwb-core-github-actions-complete-guide',
      excerpt: 'Step-by-step tutorial on setting up automated compliance scanning with GitHub Actions. Learn how to catch compliance issues before they reach production.',
      content: `<p>Integrating JWB CORE with GitHub Actions enables you to automatically scan your codebase for compliance issues on every commit and pull request. This tutorial will walk you through the complete setup process.</p>
      
      <h2>Prerequisites</h2>
      <p>Before you begin, make sure you have:</p>
      <ul>
        <li>A JWB CORE account and API key</li>
        <li>A GitHub repository with your health application code</li>
        <li>Admin access to the repository for GitHub Actions</li>
      </ul>
      
      <h2>Step 1: Get Your API Key</h2>
      <p>Log in to your JWB CORE dashboard and navigate to Settings > API Keys. Generate a new API key and copy it to your clipboard. You'll need this for the next step.</p>
      
      <h2>Step 2: Add API Key to GitHub Secrets</h2>
      <p>Go to your GitHub repository settings and add a new secret:</p>
      <ol>
        <li>Navigate to Settings > Secrets and variables > Actions</li>
        <li>Click "New repository secret"</li>
        <li>Name it <code>JWB_CORE_API_KEY</code></li>
        <li>Paste your API key as the value</li>
        <li>Click "Add secret"</li>
      </ol>
      
      <h2>Step 3: Create Workflow File</h2>
      <p>Create a new file in your repository at <code>.github/workflows/jwb-compliance.yml</code>:</p>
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
          commit-sha: \${{ github.sha }}
      - name: Check Compliance Score
        if: steps.scan.outputs.score &lt; 80
        run: exit 1</code></pre>
      
      <h2>Step 4: Customize Your Workflow</h2>
      <p>You can customize the workflow to fit your needs:</p>
      <ul>
        <li>Adjust the compliance score threshold (currently set to 80)</li>
        <li>Add specific domains to scan (FHIR, privacy, SMART guidelines)</li>
        <li>Set up notifications for scan results</li>
        <li>Generate compliance reports as artifacts</li>
      </ul>
      
      <h2>Step 5: Test Your Integration</h2>
      <p>Push a commit to your repository to trigger the workflow. You should see the JWB CORE scan running in the Actions tab. Check the results to ensure everything is working correctly.</p>
      
      <h2>Advanced Configuration</h2>
      <p>For more advanced use cases, you can:</p>
      <ul>
        <li>Set up scheduled scans for regular compliance checks</li>
        <li>Integrate with other GitHub Actions (testing, deployment)</li>
        <li>Create custom reporting templates</li>
        <li>Set up branch-specific compliance requirements</li>
      </ul>
      
      <h2>Troubleshooting</h2>
      <p>Common issues and solutions:</p>
      <ul>
        <li><strong>API Key Not Working:</strong> Ensure the secret is correctly named and the key is valid</li>
        <li><strong>Scan Fails:</strong> Check that your repository is accessible and has the required files</li>
        <li><strong>Score Threshold Issues:</strong> Adjust the threshold based on your project's maturity level</li>
      </ul>
      
      <p>By following this guide, you'll have automated compliance scanning running on every commit, helping you catch issues early and maintain high compliance standards throughout your development process.</p>`,
      author: 'Engineering Team',
      authorEmail: 'engineering@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1618401471353-b98afee0e2fd?w=800&h=400&fit=crop',
      tags: ['tutorial', 'github-actions', 'cicd', 'automation'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-12-20T15:00:00Z',
      createdAt: '2023-12-20T15:00:00Z',
      updatedAt: '2023-12-20T15:00:00Z'
    },
    {
      _id: '6',
      title: 'JWB CORE Secures $5M Series A Funding to Expand Digital Health Compliance Platform',
      slug: 'jwb-core-secures-5m-series-a-funding',
      excerpt: 'We are excited to announce that JWB CORE has raised $5M in Series A funding led by Africa Health Ventures to expand our digital health compliance platform across the continent.',
      content: `<p>We are thrilled to announce that JWB CORE has raised $5 million in Series A funding led by Africa Health Ventures, with participation from Global Health Fund and several strategic angel investors. This funding will accelerate our mission to make health app compliance accessible to developers across Africa and beyond.</p>
      
      <h2>What This Means for Our Customers</h2>
      <p>This investment will enable us to:</p>
      <ul>
        <li><strong>Expand Our Team:</strong> Hire additional engineers, compliance experts, and customer success staff</li>
        <li><strong>Enhance Our Platform:</strong> Develop new features including AI-powered compliance recommendations and expanded language support</li>
        <li><strong>Grow Our Presence:</strong> Establish offices in key African markets including Nigeria, Kenya, and South Africa</li>
        <li><strong>Improve Support:</strong> Offer 24/7 customer support and dedicated account management for enterprise customers</li>
      </ul>
      
      <h2>Why This Investment Matters</h2>
      <p>"Digital health is booming in Africa, but compliance remains a significant barrier to entry for many developers," says our CEO. "This funding allows us to lower that barrier and help more health applications reach the market faster and with confidence that they meet international standards."</p>
      
      <h2>Our Vision</h2>
      <p>We believe that every health application, regardless of size or location, should have access to world-class compliance tools. Our platform has already helped over 500 developers navigate complex regulatory requirements, and with this funding, we aim to reach 5,000 developers by the end of 2025.</p>
      
      <h2>What's Next</h2>
      <p>In the coming months, you can expect to see:</p>
      <ul>
        <li>New integrations with popular development tools</li>
        <li>Expanded compliance coverage for emerging health standards</li>
        <li>Enhanced reporting and analytics capabilities</li>
        <li>Localized support for French, Portuguese, and Arabic</li>
      </ul>
      
      <p>We're incredibly grateful to our investors for believing in our vision, and even more grateful to our customers who have trusted us with their compliance needs. This is just the beginning of our journey to transform digital health compliance in Africa.</p>
      
      <p>Thank you for being part of the JWB CORE community. Here's to building better, safer health applications together!</p>`,
      author: 'JWB CORE Team',
      authorEmail: 'team@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&h=400&fit=crop',
      tags: ['company-news', 'funding', 'growth', 'announcement'],
      category: 'Company News',
      published: true,
      publishedAt: '2023-12-15T12:00:00Z',
      createdAt: '2023-12-15T12:00:00Z',
      updatedAt: '2023-12-15T12:00:00Z'
    },
    {
      _id: '7',
      title: 'Privacy by Design: Building Health Apps That Protect User Data',
      slug: 'privacy-by-design-building-health-apps-protect-user-data',
      excerpt: 'Learn how to implement privacy-by-design principles in your health applications. JWB CORE helps you identify and fix privacy issues before they become problems.',
      content: `<p>Privacy by design is an approach to system engineering that takes privacy into account throughout the entire development process. For health applications, this is not just a best practice—it's often a legal requirement under regulations like HIPAA, GDPR, and various data protection laws.</p>
      
      <h2>Core Principles of Privacy by Design</h2>
      <ol>
        <li><strong>Proactive Not Reactive:</strong> Anticipate and prevent privacy-invasive events before they happen</li>
        <li><strong>Privacy as the Default:</strong> Protect user data by default, not as an afterthought</li>
        <li><strong>Privacy Embedded into Design:</strong> Build privacy into the architecture, not add it later</li>
        <li><strong>Full Functionality:</strong> Privacy measures should not compromise functionality</li>
        <li><strong>End-to-End Security:</strong> Protect data throughout its entire lifecycle</li>
        <li><strong>Visibility and Transparency:</strong> Be open about data practices and keep users informed</li>
        <li><strong>Respect for User Privacy:</strong> Keep user-centric approach throughout</li>
      </ol>
      
      <h2>Implementing Privacy by Design in Health Apps</h2>
      <h3>Data Minimization</h3>
      <p>Collect only the data you need for your app's core functionality. Ask yourself:</p>
      <ul>
        <li>Is this data essential for the app to work?</li>
        <li>Can I achieve the same goal with less data?</li>
        <li>Will users understand why I'm collecting this data?</li>
      </ul>
      
      <h3>Secure Data Storage</h3>
      <p>Implement proper security measures:</p>
      <ul>
        <li>Encrypt data at rest using AES-256 or equivalent</li>
        <li>Use TLS 1.3 for data in transit</li>
        <li>Implement proper key management</li>
        <li>Regular security audits and penetration testing</li>
      </ul>
      
      <h3>User Control</h3>
      <p>Give users control over their data:</p>
      <ul>
        <li>Clear consent mechanisms</li>
        <li>Easy data export functionality</li>
        <li>Simple data deletion requests</li>
        <li>Transparent privacy policies</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform automatically checks your health application for privacy-by-design compliance:</p>
      <ul>
        <li>Identifies unnecessary data collection</li>
        <li>Validates encryption implementation</li>
        <li>Checks consent flow implementation</li>
        <li>Reviews data retention policies</li>
        <li>Assesses third-party data sharing</li>
      </ul>
      
      <h2>Common Privacy Pitfalls</h2>
      <p>Avoid these common mistakes:</p>
      <ul>
        <li>Collecting data "just in case" you might need it later</li>
        <li>Storing data indefinitely without clear retention policies</li>
        <li>Sharing data with third parties without proper consent</li>
        <li>Using data for purposes beyond what users agreed to</li>
        <li>Failing to implement proper access controls</li>
      </ul>
      
      <h2>Building Trust Through Privacy</h2>
      <p>Privacy is not just about compliance—it's about building trust with your users. When users know their health data is protected, they're more likely to use your app and recommend it to others. Privacy by design is both a legal requirement and a competitive advantage.</p>
      
      <p>By implementing privacy-by-design principles with the help of JWB CORE, you can build health applications that protect user data while delivering excellent user experiences.</p>`,
      author: 'Dr. Michael Okonkwo',
      authorEmail: 'michael.okonkwo@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&h=400&fit=crop',
      tags: ['privacy', 'gdpr', 'hipaa', 'best-practices'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2023-12-10T14:00:00Z',
      createdAt: '2023-12-10T14:00:00Z',
      updatedAt: '2023-12-10T14:00:00Z'
    },
    {
      _id: '8',
      title: 'FHIR R4 Implementation Guide: Common Mistakes to Avoid',
      slug: 'fhir-r4-implementation-guide-common-mistakes-avoid',
      excerpt: 'Learn about the most common mistakes developers make when implementing FHIR R4 and how to avoid them. JWB CORE helps you catch these issues early.',
      content: `<p>Implementing FHIR R4 correctly is crucial for health applications, but it's also complex. Many developers make common mistakes that can lead to compliance issues, interoperability problems, and poor user experiences. This guide highlights these mistakes and shows you how to avoid them.</p>
      
      <h2>Mistake #1: Incomplete Resource Implementation</h2>
      <p>One of the most common errors is implementing only the required fields of a FHIR resource while ignoring optional but important fields. This can lead to incomplete data exchange and interoperability issues.</p>
      <p><strong>Solution:</strong> Use JWB CORE to validate your FHIR resources against the complete specification, not just basic requirements.</p>
      
      <h2>Mistake #2: Incorrect Data Types</h2>
      <p>FHIR has strict data type requirements. Using string when a date is expected, or integer when a decimal is needed, will cause validation failures and data integrity issues.</p>
      <p><strong>Solution:</strong> Our scanner automatically checks data type compliance and highlights any mismatches.</p>
      
      <h2>Mistake #3: Missing Required Extensions</h2>
      <p>Many FHIR resources require specific extensions for certain use cases. Missing these extensions can make your data incompatible with other systems.</p>
      <p><strong>Solution:</strong> JWB CORE checks for required extensions based on your use case and resource type.</p>
      
      <h2>Mistake #4: Poor Reference Handling</h2>
      <p>FHIR relies heavily on references between resources. Broken or incorrect references are a common source of errors.</p>
      <p><strong>Solution:</strong> Our platform validates all references to ensure they point to valid resources.</p>
      
      <h2>Mistake #5: Ignoring Terminology Systems</h2>
      <p>FHIR uses standard terminology systems like SNOMED CT, LOINC, and RxNorm. Using custom codes instead of standard ones breaks interoperability.</p>
      <p><strong>Solution:</strong> JWB CORE checks that you're using appropriate standard terminology systems.</p>
      
      <h2>Mistake #6: Inconsistent Resource Versions</h2>
      <p>Mixing different FHIR versions (R4 with STU3, for example) causes significant interoperability problems.</p>
      <p><strong>Solution:</strong> Our scanner ensures consistent use of FHIR R4 throughout your application.</p>
      
      <h2>Mistake #7: Poor Error Handling</h2>
      <p>FHIR operations can fail for various reasons. Not handling these errors gracefully leads to poor user experience and data loss.</p>
      <p><strong>Solution:</strong> We check that your error handling follows FHIR best practices.</p>
      
      <h2>Mistake #8: Security Oversights</h2>
      <p>FHIR implementations often handle sensitive health data. Security oversights can have serious consequences.</p>
      <p><strong>Solution:</strong> JWB CORE validates security implementations including OAuth, SMART on FHIR, and data encryption.</p>
      
      <h2>Best Practices for FHIR Implementation</h2>
      <ul>
        <li>Start with a clear understanding of your use case</li>
        <li>Use official FHIR implementation guides</li>
        <li>Test with public FHIR servers</li>
        <li>Implement proper validation at every stage</li>
        <li>Keep your implementation up to date with FHIR changes</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform automatically scans your FHIR implementation and identifies all these common mistakes before they cause problems. We provide detailed reports with specific recommendations for fixing each issue.</p>
      
      <p>By avoiding these common mistakes, you'll build FHIR implementations that are compliant, interoperable, and maintainable.</p>`,
      author: 'Engineering Team',
      authorEmail: 'engineering@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1504868434842-3718c8950dd3?w=800&h=400&fit=crop',
      tags: ['fhir', 'tutorial', 'best-practices', 'implementation'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-12-05T10:00:00Z',
      createdAt: '2023-12-05T10:00:00Z',
      updatedAt: '2023-12-05T10:00:00Z'
    },
    {
      _id: '9',
      title: 'Building Trust: Transparency in Health App Development',
      slug: 'building-trust-transparency-health-app-development',
      excerpt: 'Transparency is key to building trust with health app users. Learn how JWB CORE helps you demonstrate your commitment to data protection and regulatory compliance.',
      content: `<p>In the healthcare industry, trust is everything. Users need to trust that your application will protect their sensitive health data, function as advertised, and comply with relevant regulations. Building this trust requires transparency at every stage of development and deployment.</p>
      
      <h2>Why Transparency Matters</h2>
      <p>Health applications handle some of the most sensitive personal data. Users need to know:</p>
      <ul>
        <li>What data you collect and why</li>
        <li>How you protect that data</li>
        <li>Who has access to their information</li>
        <li>How you comply with health regulations</li>
        <li>What happens if something goes wrong</li>
      </ul>
      
      <h2>Transparency in Development</h2>
      <h3>Open About Your Technology Stack</h3>
      <p>Be transparent about the technologies you use, especially for data handling and security. This includes:</p>
      <ul>
        <li>Encryption methods and standards</li>
        <li>Data storage locations and jurisdictions</li>
        <li>Third-party services and their data practices</li>
        <li>Security measures and certifications</li>
      </ul>
      
      <h3>Document Your Compliance</h3>
      <p>Maintain clear documentation of your compliance efforts:</p>
      <ul>
        <li>Regulatory frameworks you follow (HIPAA, GDPR, etc.)</li>
        <li>Compliance audits and their results</li>
        <li>Security assessments and penetration tests</li>
        <li>Data processing agreements with third parties</li>
      </ul>
      
      <h2>Transparency in User Communication</h2>
      <h3>Clear Privacy Policies</h3>
      <p>Your privacy policy should be:</p>
      <ul>
        <li>Written in plain language users can understand</li>
        <li>Easily accessible from within the app</li>
        <li>Updated whenever practices change</li>
        <li>Specific to your actual data practices</li>
      </ul>
      
      <h3>Honest About Limitations</h3>
      <p>Be upfront about what your app can and cannot do:</p>
      <ul>
        <li>Don't overstate medical capabilities</li>
        <li>Clearly indicate when professional medical advice is needed</li>
        <li>Explain any limitations in accuracy or reliability</li>
        <li>Be honest about data collection and use</li>
      </ul>
      
      <h2>How JWB CORE Helps Build Trust</h2>
      <p>Our platform helps you demonstrate transparency in several ways:</p>
      <ul>
        <li><strong>Compliance Reports:</strong> Generate detailed reports showing your compliance with various standards</li>
        <li><strong>Evidence Packs:</strong> Create documentation for app store submissions that regulators can verify</li>
        <li><strong>Security Validation:</strong> Demonstrate that your security measures meet industry standards</li>
        <li><strong>Continuous Monitoring:</strong> Show that you're actively monitoring and maintaining compliance</li>
      </ul>
      
      <h2>Building a Transparency Culture</h2>
      <p>Transparency shouldn't be an afterthought—it should be part of your company culture:</p>
      <ul>
        <li>Train all employees on the importance of transparency</li>
        <li>Make transparency a consideration in every decision</li>
        <li>Communicate openly with users about changes and issues</li>
        <li>Solicit and respond to user feedback</li>
      </ul>
      
      <h2>The Business Case for Transparency</h2>
      <p>Transparency isn't just the right thing to do—it's good for business:</p>
      <ul>
        <li>Increases user trust and loyalty</li>
        <li>Reduces regulatory scrutiny</li>
        <li>Improves app store approval rates</li>
        <li>Enhances your reputation in the market</li>
        <li>Attracts partnerships with healthcare organizations</li>
      </ul>
      
      <h2>Conclusion</h2>
      <p>In an era where data breaches and privacy concerns are common, transparency is a competitive advantage. By being open about your practices and demonstrating your commitment to compliance, you build the trust that's essential for success in the health app market.</p>
      
      <p>JWB CORE is here to help you demonstrate that transparency with tools that validate your compliance and generate the documentation you need to prove it.</p>`,
      author: 'JWB CORE Team',
      authorEmail: 'team@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=400&fit=crop',
      tags: ['trust', 'transparency', 'compliance', 'best-practices'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2023-11-28T16:00:00Z',
      createdAt: '2023-11-28T16:00:00Z',
      updatedAt: '2023-11-28T16:00:00Z'
    },
    {
      _id: '10',
      title: 'Optimizing FHIR Performance for Large-Scale Applications',
      slug: 'optimizing-fhir-performance-large-scale-applications',
      excerpt: 'Learn proven strategies for optimizing FHIR API performance in high-volume health applications. Caching, indexing, and query optimization techniques.',
      content: `<p>As health applications scale to handle millions of patients and thousands of concurrent users, FHIR API performance becomes critical. Poor performance can lead to frustrated users, increased costs, and even patient safety issues. This guide covers proven strategies for optimizing FHIR performance at scale.</p>
      
      <h2>Understanding FHIR Performance Bottlenecks</h2>
      <p>Common performance issues in FHIR implementations include:</p>
      <ul>
        <li>Over-fetching data with complex includes</li>
        <li>Inefficient search parameters</li>
        <li>Lack of proper database indexing</li>
        <li>Excessive API calls due to poor resource design</li>
        <li>Large payload sizes</li>
      </ul>
      
      <h2>Caching Strategies</h2>
      <p>Implement effective caching to reduce database load:</p>
      <ul>
        <li><strong>Resource-Level Caching:</strong> Cache frequently accessed resources like Patient, Practitioner, and Organization</li>
        <li><strong>Search Result Caching:</strong> Cache search results for common queries</li>
        <li><strong>ValueSet Caching:</strong> Cache ValueSet expansions which are computationally expensive</li>
        <li><strong>TTL Configuration:</strong> Set appropriate time-to-live values based on data volatility</li>
      </ul>
      
      <h2>Database Optimization</h2>
      <p>Optimize your FHIR server database:</p>
      <ul>
        <li>Create indexes on frequently searched fields</li>
        <li>Use composite indexes for multi-field searches</li>
        <li>Implement read replicas for query scaling</li>
        <li>Consider partitioning for large resource collections</li>
      </ul>
      
      <h2>Query Optimization</h2>
      <p>Write efficient FHIR queries:</p>
      <ul>
        <li>Use specific search parameters instead of _filter when possible</li>
        <li>Limit _include and _revinclude to only what's needed</li>
        <li>Use _count to paginate results appropriately</li>
        <li>Avoid chaining unless absolutely necessary</li>
      </ul>
      
      <h2>Monitoring and Metrics</h2>
      <p>Track key performance indicators:</p>
      <ul>
        <li>API response times by resource type</li>
        <li>Database query performance</li>
        <li>Cache hit rates</li>
        <li>Error rates and types</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform analyzes your FHIR implementation for performance issues and provides specific recommendations for optimization based on industry best practices.</p>`,
      author: 'Engineering Team',
      authorEmail: 'engineering@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=400&fit=crop',
      tags: ['fhir', 'performance', 'optimization', 'scalability'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-11-20T10:00:00Z',
      createdAt: '2023-11-20T10:00:00Z',
      updatedAt: '2023-11-20T10:00:00Z'
    },
    {
      _id: '11',
      title: 'Understanding HL7 v2 vs FHIR: Which to Use and When',
      slug: 'understanding-hl7-v2-vs-fhir-which-use-when',
      excerpt: 'A comprehensive comparison of HL7 v2 and FHIR standards. Learn when to use each and how to integrate them in modern health systems.',
      content: `<p>Healthcare organizations often face the challenge of working with multiple data exchange standards. HL7 v2 and FHIR are two of the most important standards in healthcare interoperability, but they serve different purposes and have different strengths. Understanding when to use each is crucial for building effective health IT solutions.</p>
      
      <h2>HL7 v2: The Legacy Workhorse</h2>
      <p>HL7 v2 has been the backbone of healthcare messaging for decades:</p>
      <ul>
        <li><strong>Widely Adopted:</strong> Used in virtually every hospital system</li>
        <li><strong>Real-time Messaging:</strong> Excellent for ADT, orders, and results</li>
        <li><strong>Lightweight:</strong> Simple pipe-delimited format</li>
        <li><strong>Customizable:</strong> Flexible but requires careful implementation</li>
      </ul>
      
      <h2>FHIR: The Modern Standard</h2>
      <p>FHIR represents the next generation of healthcare interoperability:</p>
      <ul>
        <li><strong>RESTful API:</strong> Modern web-based architecture</li>
        <li><strong>Rich Resources:</strong> Comprehensive clinical data models</li>
        <li><strong>Developer-Friendly:</strong> Easy to work with for web and mobile</li>
        <li><strong>Extensible:</strong> Built-in extension mechanisms</li>
      </ul>
      
      <h2>When to Use HL7 v2</h2>
      <p>HL7 v2 is still the right choice for:</p>
      <ul>
        <li>Interface engines and message routing</li>
        <li>Legacy system integration</li>
        <li>High-volume transactional messaging</li>
        <li>Laboratory information systems</li>
        <li>Pharmacy systems</li>
      </ul>
      
      <h2>When to Use FHIR</h2>
      <p>FHIR excels for:</p>
      <ul>
        <li>Patient-facing applications</li>
        <li>Mobile health apps</li>
        <li>Clinical decision support</li>
        <li>Population health analytics</li>
        <li>Research and data sharing</li>
      </ul>
      
      <h2>Integration Strategies</h2>
      <p>Modern systems often need both:</p>
      <ul>
        <li>Use HL7 v2 for backend system integration</li>
        <li>Use FHIR for external APIs and patient apps</li>
        <li>Implement transformation layers between standards</li>
        <li>Consider FHIR Bulk Data for large exports</li>
      </ul>
      
      <h2>Migration Path</h2>
      <p>Planning to move from HL7 v2 to FHIR:</p>
      <ul>
        <li>Start with non-critical use cases</li>
        <li>Implement a phased migration strategy</li>
        <li>Maintain parallel systems during transition</li>
        <li>Use conversion tools and mapping services</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates both HL7 v2 and FHIR implementations, ensuring your interfaces meet standards and work correctly together.</p>`,
      author: 'Dr. Sarah Chen',
      authorEmail: 'sarah.chen@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&h=400&fit=crop',
      tags: ['hl7', 'fhir', 'interoperability', 'standards'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2023-11-15T14:00:00Z',
      createdAt: '2023-11-15T14:00:00Z',
      updatedAt: '2023-11-15T14:00:00Z'
    },
    {
      _id: '12',
      title: 'Building Secure FHIR APIs: Authentication and Authorization Best Practices',
      slug: 'building-secure-fhir-apis-authentication-authorization-best-practices',
      excerpt: 'Learn how to implement robust security for your FHIR APIs using OAuth 2.0, SMART on FHIR, and other industry-standard security protocols.',
      content: `<p>Security is paramount when dealing with health data. FHIR APIs that handle patient information must implement strong authentication and authorization mechanisms. This guide covers the best practices for securing your FHIR implementation.</p>
      
      <h2>OAuth 2.0 for FHIR</h2>
      <p>OAuth 2.0 is the foundation of FHIR security:</p>
      <ul>
        <li><strong>Authorization Code Flow:</strong> For server-side applications</li>
        <li><strong>Implicit Flow:</strong> For single-page applications (being deprecated)</li>
        <li><strong>Client Credentials Flow:</strong> For machine-to-machine communication</li>
        <li><strong>PKCE:</strong> Recommended for mobile and native apps</li>
      </ul>
      
      <h2>SMART on FHIR</h2>
      <p>SMART on FHIR extends OAuth 2.0 for healthcare:</p>
      <ul>
        <li>Standardized scopes for clinical data access</li>
        <li>Launch contexts for EHR integration</li>
        <li>Patient and user selection flows</li>
        <li>Standalone launch for patient apps</li>
      </ul>
      
      <h2>Token Management</h2>
      <p>Proper token handling is critical:</p>
      <ul>
        <li>Use short-lived access tokens (5-15 minutes)</li>
        <li>Implement refresh tokens securely</li>
        <li>Validate token signatures and claims</li>
        <li>Handle token expiration gracefully</li>
      </ul>
      
      <h2>Scope-Based Authorization</h2>
      <p>Implement fine-grained access control:</p>
      <ul>
        <li>Use SMART scopes (patient/*.read, etc.)</li>
        <li>Implement custom scopes for specific use cases</li>
        <li>Validate scopes on every request</li>
        <li>Audit scope usage for compliance</li>
      </ul>
      
      <h2>Additional Security Measures</h2>
      <p>Beyond OAuth 2.0:</p>
      <ul>
        <li>Enforce HTTPS for all API calls</li>
        <li>Implement rate limiting</li>
        <li>Use CORS appropriately</li>
        <li>Log and monitor security events</li>
      </ul>
      
      <h2>Common Security Pitfalls</h2>
      <p>Avoid these mistakes:</p>
      <ul>
        <li>Storing tokens in local storage</li>
        <li>Accepting tokens without proper validation</li>
        <li>Overly permissive scopes</li>
        <li>Missing audit logging</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates your OAuth 2.0 and SMART on FHIR implementations, checking for security vulnerabilities and compliance with best practices.</p>`,
      author: 'Security Team',
      authorEmail: 'security@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&h=400&fit=crop',
      tags: ['security', 'oauth', 'smart-on-fhir', 'authentication'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-11-10T11:00:00Z',
      createdAt: '2023-11-10T11:00:00Z',
      updatedAt: '2023-11-10T11:00:00Z'
    },
    {
      _id: '13',
      title: 'The Future of Digital Health: Trends to Watch in 2024',
      slug: 'future-digital-health-trends-watch-2024',
      excerpt: 'Explore the key trends shaping digital health in 2024, from AI-powered diagnostics to decentralized clinical trials and beyond.',
      content: `<p>The digital health landscape is evolving rapidly, driven by technological advances, changing patient expectations, and regulatory shifts. As we look ahead to 2024, several key trends are poised to transform how healthcare is delivered and experienced.</p>
      
      <h2>AI-Powered Diagnostics</h2>
      <p>Artificial intelligence is revolutionizing diagnostic capabilities:</p>
      <ul>
        <li>Machine learning for medical imaging analysis</li>
        <li>Natural language processing for clinical documentation</li>
        <li>Predictive analytics for early disease detection</li>
        <li>AI-assisted clinical decision support</li>
      </ul>
      
      <h2>Decentralized Clinical Trials</h2>
      <p>Clinical research is becoming more patient-centric:</p>
      <ul>
        <li>Remote monitoring and virtual visits</li>
        <li>Wearable device integration</li>
        <li>Blockchain for data integrity</li>
        <li>Diverse patient recruitment through digital channels</li>
      </ul>
      
      <h2>Digital Therapeutics</h2>
      <p>Software as medical device is gaining traction:</p>
      <ul>
        <li>FDA-approved digital therapeutics</li>
        <li>Prescription digital health apps</li>
        <li>Integration with traditional care pathways</li>
        <li>Reimbursement models for digital interventions</li>
      </ul>
      
      <h2>Interoperability at Scale</h2>
      <p>Data sharing is becoming seamless:</p>
      <ul>
        <li>FHIR adoption accelerating globally</li>
        <li>National health information exchanges</li>
        <li>Patient-controlled health data platforms</li>
        <li>Cross-border health data sharing</li>
      </ul>
      
      <h2>Remote Patient Monitoring</h2>
      <p>Continuous care beyond the clinic:</p>
      <ul>
        <li>IoT medical devices at home</li>
        <li>Real-time vital sign monitoring</li>
        <li>Automated alert systems</li>
        <li>Integration with EHR systems</li>
      </ul>
      
      <h2>Regulatory Evolution</h2>
      <p>Regulations are adapting to digital health:</p>
      <ul>
        <li>Updated FDA guidance on AI/ML</li>
        <li>EU AI Act implications for health tech</li>
        <li>Enhanced data protection requirements</li>
        <li>Streamlined approval pathways for digital health</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform helps you navigate these trends by ensuring your digital health solutions meet evolving regulatory requirements and interoperability standards.</p>`,
      author: 'JWB CORE Team',
      authorEmail: 'team@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=400&fit=crop',
      tags: ['trends', '2024', 'digital-health', 'innovation'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2023-11-05T09:00:00Z',
      createdAt: '2023-11-05T09:00:00Z',
      updatedAt: '2023-11-05T09:00:00Z'
    },
    {
      _id: '14',
      title: 'Implementing FHIR Bulk Data Export: A Complete Guide',
      slug: 'implementing-fhir-bulk-data-export-complete-guide',
      excerpt: 'Learn how to implement FHIR Bulk Data Export (Flat FHIR) for large-scale data extraction. Perfect for analytics, research, and population health.',
      content: `<p>FHIR Bulk Data Export, also known as Flat FHIR, is a specification for exporting large amounts of FHIR data efficiently. It's essential for analytics, research, population health, and data migration scenarios. This guide covers everything you need to know to implement Bulk Data Export.</p>
      
      <h2>What is Bulk Data Export?</h2>
      <p>Bulk Data Export provides a standardized way to export FHIR resources:</p>
      <ul>
        <li>Exports entire resource collections or filtered subsets</li>
        <li>Uses asynchronous processing for large datasets</li>
        <li>Outputs data in NDJSON format for efficient parsing</li>
        <li>Supports incremental exports since a point in time</li>
      </ul>
      
      <h2>Use Cases</h2>
      <p>Common scenarios for Bulk Data Export:</p>
      <ul>
        <li>Population health analytics</li>
        <li>Clinical research data extraction</li>
        <li>System migration and backup</li>
        <li>Quality measure reporting</li>
        <li>Data warehousing</li>
      </ul>
      
      <h2>API Endpoints</h2>
      <p>The Bulk Data Export specification defines several endpoints:</p>
      <ul>
        <li><strong>$export:</strong> Export all patient data</li>
        <li><strong>Group/$export:</strong> Export data for a specific group</li>
        <li><strong>Patient/$export:</strong> Export data for a specific patient</li>
        <li><strong>System/$export:</strong> Export system-level resources</li>
      </ul>
      
      <h2>Export Process</h2>
      <p>The export workflow:</p>
      <ol>
        <li>Initiate export with appropriate parameters</li>
        <li>Receive a Content-Location header with status URL</li>
        <li>Poll the status endpoint until complete</li>
        <li>Download files from the provided URLs</li>
        <li>Process NDJSON files</li>
      </ol>
      
      <h2>Request Parameters</h2>
      <p>Key parameters for export requests:</p>
      <ul>
        <li><strong>_outputFormat:</strong> Specify output format (application/fhir+ndjson)</li>
        <li><strong>_since:</strong> Export changes since a timestamp</li>
        <li><strong>_type:</strong> Filter by resource type</li>
        <li><strong>_typeFilter:</strong> Filter resources within types</li>
      </ul>
      
      <h2>Performance Considerations</h2>
      <p>Optimize bulk exports:</p>
      <ul>
        <li>Use appropriate filtering to reduce data volume</li>
        <li>Implement proper error handling and retry logic</li>
        <li>Process files in parallel where possible</li>
        <li>Monitor system resources during export</li>
      </ul>
      
      <h2>Security Requirements</h2>
      <p>Bulk data export requires proper security:</p>
        <li>OAuth 2.0 authentication required</li>
        <li>Appropriate scopes for bulk export</li>
        <li>Secure file download URLs with expiration</li>
        <li>Audit logging of export operations</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates your Bulk Data Export implementation against the FHIR specification, ensuring compliance and proper handling of large-scale data exports.</p>`,
      author: 'Engineering Team',
      authorEmail: 'engineering@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&h=400&fit=crop',
      tags: ['fhir', 'bulk-data', 'export', 'analytics'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-10-30T15:00:00Z',
      createdAt: '2023-10-30T15:00:00Z',
      updatedAt: '2023-10-30T15:00:00Z'
    },
    {
      _id: '15',
      title: 'Patient Access APIs: Empowering Patients with Their Health Data',
      slug: 'patient-access-apis-empowering-patients-health-data',
      excerpt: 'Learn how Patient Access APIs enable patients to access and control their health data. Implementation guide for CMS and ONC requirements.',
      content: `<p>Patient Access APIs are transforming healthcare by giving patients direct access to their medical records. Mandated by regulations like the 21st Century Cures Act in the US, these APIs empower patients to be active participants in their healthcare journey. This guide covers implementation requirements and best practices.</p>
      
      <h2>Regulatory Requirements</h2>
      <p>Key regulations driving Patient Access APIs:</p>
      <ul>
        <li><strong>21st Century Cures Act:</strong> US federal mandate for patient access</li>
        <li><strong>CMS Interoperability Rule:</strong> Medicare and Medicaid requirements</li>
        <li><strong>ONC Cures Act Final Rule:</strong> Certification requirements for EHRs</li>
        <li><strong>Information Blocking Rule:</strong> Prohibits blocking data access</li>
      </ul>
      
      <h2>Required Data Elements</h2>
      <p>Patient Access APIs must provide access to:</p>
      <ul>
        <li>Allergies and intolerances</li>
        <li>Conditions and problems</li>
        <li>Diagnostic reports and lab results</li>
        <li>Medications and immunizations</li>
        <li>Procedures and vital signs</li>
        <li>Procedures and encounters</li>
      </ul>
      
      <h2>Technical Standards</h2>
      <p>Implementation must follow:</p>
      <ul>
        <li>FHIR R4 for data exchange</li>
        <li>SMART on FHIR for authorization</li>
        <li>US Core profiles for data standardization</li>
        <li>OAuth 2.0 for authentication</li>
      </ul>
      
      <h2>API Endpoints</h2>
      <p>Required endpoints for patient access:</p>
      <ul>
        <li><strong>.well-known/smart-configuration:</strong> Metadata endpoint</li>
        <li><strong>/metadata:</strong> Capability statement</li>
        <li><strong>/Patient/{id}:</strong> Patient resource access</li>
        <li><strong>/Patient/{id}/$everything:</strong> All patient data</li>
      </ul>
      
      <h2>Security Requirements</h2>
      <p>Robust security is essential:</p>
      <ul>
        <li>OAuth 2.0 with PKCE for mobile apps</li>
        <li>SMART scopes for granular access</li>
        <li>TLS 1.2 or higher for all communications</li>
        <li>Audit logging of all access requests</li>
      </ul>
      
      <h2>Testing Requirements</h2>
      <p>Certification testing includes:</p>
      <ul>
        <li>SMART on FHIR launch scenarios</li>
        <li>US Core profile validation</li>
        <li>Security and privacy testing</li>
        <li>Interoperability testing with reference apps</li>
      </ul>
      
      <h2>Best Practices</h2>
      <p>Implement Patient Access APIs effectively:</p>
      <ul>
        <li>Provide clear patient consent flows</li>
        <li>Offer user-friendly documentation</li>
        <li>Implement proper error handling</li>
        <li>Monitor API performance and usage</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates your Patient Access API implementation against CMS and ONC requirements, ensuring compliance and a smooth certification process.</p>`,
      author: 'Compliance Team',
      authorEmail: 'compliance@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&h=400&fit=crop',
      tags: ['patient-access', 'fhir', 'regulations', 'cms'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2023-10-25T12:00:00Z',
      createdAt: '2023-10-25T12:00:00Z',
      updatedAt: '2023-10-25T12:00:00Z'
    },
    {
      _id: '16',
      title: 'Clinical Decision Support with FHIR: Building Smarter Health Apps',
      slug: 'clinical-decision-support-fhir-building-smarter-health-apps',
      excerpt: 'Learn how to implement Clinical Decision Support (CDS) using FHIR resources, CQL logic, and CDS Hooks for intelligent health applications.',
      content: `<p>Clinical Decision Support (CDS) systems help healthcare providers make informed decisions at the point of care. With FHIR, implementing CDS has become more accessible and interoperable. This guide covers how to build CDS solutions using FHIR resources, CQL logic, and CDS Hooks.</p>
      
      <h2>What is Clinical Decision Support?</h2>
      <p>CDS provides knowledge and person-specific information to help health professionals make appropriate decisions:</p>
      <ul>
        <li>Alerts and reminders</li>
        <li>Clinical guidelines</li>
        <li>Order sets</li>
        <li>Diagnostic support</li>
        <li>Drug interaction checking</li>
      </ul>
      
      <h2>FHIR Resources for CDS</h2>
      <p>Key FHIR resources for CDS implementations:</p>
      <ul>
        <li><strong>PlanDefinition:</strong> Defines clinical decision rules</li>
        <li><strong>ActivityDefinition:</strong> Specifies actions to take</li>
        <li><strong>Measure:</strong> Defines quality measures</li>
        <li><strong>Library:</strong> Contains CQL logic</li>
        <li><strong>ValueSet:</strong> Defines coded value sets</li>
      </ul>
      
      <h2>CQL (Clinical Quality Language)</h2>
      <p>CQL is the standard for expressing clinical logic:</p>
      <ul>
        <li>Human-readable clinical expressions</li>
        <li>Executable logic for decision rules</li>
        <li>FHIR-aware data model references</li>
        <li>Reusable across different systems</li>
      </ul>
      
      <h2>CDS Hooks</h2>
      <p>CDS Hooks provide context-aware decision support:</p>
      <ul>
        <li>Trigger events in clinical workflows</li>
        <li>Context cards with recommendations</li>
        <li>Smart suggestions and links</li>
        <li>Integration with EHR systems</li>
      </ul>
      
      <h2>Implementation Architecture</h2>
      <p>Typical CDS implementation:</p>
      <ol>
        <li>Define clinical guidelines as PlanDefinitions</li>
        <li>Express logic in CQL within Library resources</li>
        <li>Implement CDS Hook endpoints</li>
        <li>Integrate with EHR via SMART on FHIR</li>
        <li>Test with clinical scenarios</li>
      </ol>
      
      <h2>Common Use Cases</h2>
      <p>Popular CDS applications:</p>
      <ul>
        <li>Preventive care reminders</li>
        <li>Drug-drug interaction alerts</li>
        <li>Order set recommendations</li>
        <li>Care pathway guidance</li>
        <li>Quality measure calculation</li>
      </ul>
      
      <h2>Best Practices</h2>
      <p>Build effective CDS systems:</p>
      <ul>
        <li>Keep rules simple and focused</li>
        <li>Minimize alert fatigue</li>
        <li>Provide clear action recommendations</li>
        <li>Test thoroughly before deployment</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates your CDS implementation, checking that PlanDefinitions, CQL logic, and CDS Hooks conform to FHIR standards and best practices.</p>`,
      author: 'Dr. Michael Okonkwo',
      authorEmail: 'michael.okonkwo@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&h=400&fit=crop',
      tags: ['cds', 'fhir', 'cql', 'clinical-decision-support'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-10-20T14:00:00Z',
      createdAt: '2023-10-20T14:00:00Z',
      updatedAt: '2023-10-20T14:00:00Z'
    },
    {
      _id: '17',
      title: 'GDPR for Health Apps: A Comprehensive Compliance Guide',
      slug: 'gdpr-health-apps-comprehensive-compliance-guide',
      excerpt: 'Everything health app developers need to know about GDPR compliance. Data protection, consent management, and regulatory requirements explained.',
      content: `<p>The General Data Protection Regulation (GDPR) sets strict requirements for processing personal data, including health data. For health app developers, GDPR compliance is not optional—it's essential for operating in the European market. This guide covers everything you need to know to achieve GDPR compliance.</p>
      
      <h2>What is GDPR?</h2>
      <p>Key aspects of the regulation:</p>
      <ul>
        <li>EU regulation on data protection and privacy</li>
        <li>Applies to processing personal data of EU residents</li>
        <li>Health data is classified as special category data</li>
        <li>Significant fines for non-compliance (up to €20M or 4% of revenue)</li>
      </ul>
      
      <h2>Health Data Classification</h2>
      <p>Under GDPR, health data includes:</p>
      <ul>
        <li>Medical diagnoses and treatments</li>
        <li>Genetic and biometric data</li>
        <li>Mental and physical health information</li>
        <li>Health test results and prescriptions</li>
      </ul>
      
      <h2>Legal Basis for Processing</h2>
      <p>You must have a valid legal basis:</p>
      <ul>
        <li><strong>Explicit Consent:</strong> User's clear affirmative consent</li>
        <li><strong>Vital Interests:</strong> Protecting someone's life</li>
        <li><strong>Medical Diagnosis:</strong> Provision of health care</li>
        <li><strong>Public Interest:</strong> Public health purposes</li>
      </ul>
      
      <h2>Data Subject Rights</h2>
      <p>Users have specific rights:</p>
      <ul>
        <li>Right to access their data</li>
        <li>Right to rectification</li>
        <li>Right to erasure (right to be forgotten)</li>
        <li>Right to data portability</li>
        <li>Right to object to processing</li>
      </ul>
      
      <h2>Consent Management</h2>
      <p>Proper consent is critical:</p>
      <ul>
        <li>Must be freely given, specific, informed, and unambiguous</li>
        <li>Separate consent for different processing purposes</li>
        <li>Easy withdrawal of consent</li>
        <li>Clear documentation of consent</li>
      </ul>
      
      <h2>Data Protection by Design</h2>
      <p>Build privacy into your app:</p>
      <ul>
        <li>Data minimization</li>
        <li>Pseudonymization and encryption</li>
        <li>Secure data storage</li>
        <li>Regular security assessments</li>
      </ul>
      
      <h2>Data Breach Response</h2>
      <p>Prepare for data breaches:</p>
      <ul>
        <li>Notify authorities within 72 hours</li>
        <li>Notify affected individuals when high risk</li>
        <li>Document all breaches</li>
        <li>Have a response plan in place</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform automatically checks your health app for GDPR compliance, identifying gaps in data protection, consent management, and privacy controls.</p>`,
      author: 'Legal Team',
      authorEmail: 'legal@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&h=400&fit=crop',
      tags: ['gdpr', 'privacy', 'compliance', 'regulations'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2023-10-15T10:00:00Z',
      createdAt: '2023-10-15T10:00:00Z',
      updatedAt: '2023-10-15T10:00:00Z'
    },
    {
      _id: '18',
      title: 'FHIR Terminology Services: Managing ValueSets and CodeSystems',
      slug: 'fhir-terminology-services-managing-valuesets-codesystems',
      excerpt: 'Learn how to implement and use FHIR Terminology Services for managing ValueSets, CodeSystems, and clinical vocabularies like SNOMED CT and LOINC.',
      content: `<p>FHIR Terminology Services provide standardized ways to manage and query clinical vocabularies, ValueSets, and CodeSystems. These services are essential for ensuring consistent use of medical terminology across health systems. This guide covers implementation and best practices for FHIR Terminology Services.</p>
      
      <h2>What are Terminology Services?</h2>
      <p>Terminology Services enable:</p>
      <ul>
        <li>Validation of coded values</li>
        <li>Expansion of ValueSets</li>
        <li>Translation between code systems</li>
        <li>Lookup of code definitions</li>
        <li>Subsumption testing</li>
      </ul>
      
      <h2>Key Resources</h2>
      <p>FHIR terminology resources:</p>
      <ul>
        <li><strong>CodeSystem:</strong> Defines a set of codes</li>
        <li><strong>ValueSet:</strong> Defines a set of codes from one or more CodeSystems</li>
        <li><strong>ConceptMap:</strong> Maps concepts between code systems</li>
        <li><strong>NamingSystem:</strong> Defines unique identifiers</li>
      </ul>
      
      <h2>Standard Terminologies</h2>
      <p>Common clinical vocabularies:</p>
      <ul>
        <li><strong>SNOMED CT:</strong> Comprehensive clinical terminology</li>
        <li><strong>LOINC:</strong> Laboratory observations and identifiers</li>
        <li><strong>RxNorm:</strong> Medication names and codes</li>
        <li><strong>ICD-10-CM:</strong> Diagnosis codes</li>
        <li><strong>CPT:</strong> Procedure codes</li>
      </ul>
      
      <h2>Terminology Operations</h2>
      <p>FHIR terminology operations:</p>
      <ul>
        <li><strong>$validate-code:</strong> Validate a code against a ValueSet</li>
        <li><strong>$expand:</strong> Expand a ValueSet to all its codes</li>
        <li><strong>$lookup:</strong> Get details about a code</li>
        <li><strong>$translate:</strong> Translate between code systems</li>
        <li><strong>$subsumes:</strong> Test code hierarchy relationships</li>
      </ul>
      
      <h2>Implementation Approaches</h2>
      <p>Options for terminology services:</p>
      <ul>
        <li>Use public terminology servers</li>
        <li>Deploy open-source terminology servers</li>
        <li>Build custom terminology services</li>
        <li>Use cloud-based terminology APIs</li>
      </ul>
      
      <h2>Performance Considerations</h2>
      <p>Optimize terminology operations:</p>
      <ul>
        <li>Cache frequently used ValueSet expansions</li>
        <li>Use incremental expansion for large ValueSets</li>
        <li>Implement proper indexing</li>
        <li>Consider pre-expanding common ValueSets</li>
      </ul>
      
      <h2>Best Practices</h2>
      <p>Effective terminology management:</p>
      <ul>
        <li>Use standard terminologies when possible</li>
        <li>Document custom code systems clearly</li>
        <li>Version your ValueSets and CodeSystems</li>
        <li>Test terminology operations thoroughly</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates your use of FHIR terminology, ensuring proper implementation of ValueSets, CodeSystems, and standard clinical vocabularies.</p>`,
      author: 'Engineering Team',
      authorEmail: 'engineering@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1504868434842-3718c8950dd3?w=800&h=400&fit=crop',
      tags: ['fhir', 'terminology', 'valuesets', 'snomed'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-10-10T11:00:00Z',
      createdAt: '2023-10-10T11:00:00Z',
      updatedAt: '2023-10-10T11:00:00Z'
    },
    {
      _id: '19',
      title: "Building HIPAA-Compliant Health Apps: A Developer's Guide",
      slug: 'building-hipaa-compliant-health-apps-developers-guide',
      excerpt: 'Essential guide for developers building HIPAA-compliant health applications. Security requirements, BAA agreements, and compliance best practices.',
      content: `<p>HIPAA (Health Insurance Portability and Accountability Act) sets the standard for protecting sensitive patient data in the United States. For health app developers, achieving HIPAA compliance is critical for handling protected health information (PHI). This guide covers the essential requirements and best practices for building HIPAA-compliant applications.</p>
      
      <h2>What is HIPAA?</h2>
      <p>Key components of HIPAA:</p>
      <ul>
        <li><strong>Privacy Rule:</strong> Standards for PHI protection</li>
        <li><strong>Security Rule:</strong> Technical safeguards for ePHI</li>
        <li><strong>Breach Notification Rule:</strong> Requirements for reporting breaches</li>
        <li><strong>HITECH Act:</strong> Enhanced enforcement and penalties</li>
      </ul>
      
      <h2>Who Must Comply?</h2>
      <p>HIPAA applies to:</p>
      <ul>
        <li>Covered entities (healthcare providers, plans, clearinghouses)</li>
        <li>Business associates (vendors handling PHI)</li>
        <li>Subcontractors of business associates</li>
      </ul>
      
      <h2>Technical Safeguards</h2>
      <p>Required security measures:</p>
      <ul>
        <li>Access control and authentication</li>
        <li>Encryption of data at rest and in transit</li>
        <li>Audit controls and logging</li>
        <li>Integrity controls</li>
        <li>Transmission security</li>
      </ul>
      
      <h2>Administrative Safeguards</h2>
      <p>Policies and procedures:</p>
      <ul>
        <li>Security management process</li>
        <li>Assigned security responsibility</li>
        <li>Workforce security training</li>
        <li>Information access policies</li>
        <li>Contingency planning</li>
      </ul>
      
      <h2>Physical Safeguards</h2>
      <p>Physical security measures:</p>
      <ul>
        <li>Facility access controls</li>
        <li>Workstation security</li>
        <li>Device and media controls</li>
      </ul>
      
      <h2>Business Associate Agreements</h2>
      <p>BAAs are essential:</p>
      <ul>
        <li>Required for all vendors handling PHI</li>
        <li>Defines permitted and required uses</li>
        <li>Outlines security responsibilities</li>
        <li>Includes breach notification requirements</li>
      </ul>
      
      <h2>Common Pitfalls</h2>
      <p>Avoid these mistakes:</p>
      <ul>
        <li>Assuming cloud services are automatically HIPAA compliant</li>
        <li>Failing to sign BAAs with all vendors</li>
        <li>Not encrypting PHI properly</li>
        <li>Inadequate access controls</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates your health app against HIPAA Security Rule requirements, identifying gaps in technical safeguards and providing remediation guidance.</p>`,
      author: 'Security Team',
      authorEmail: 'security@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=400&fit=crop',
      tags: ['hipaa', 'security', 'compliance', 'phi'],
      category: 'Industry Insights',
      published: true,
      publishedAt: '2023-10-05T14:00:00Z',
      createdAt: '2023-10-05T14:00:00Z',
      updatedAt: '2023-10-05T14:00:00Z'
    },
    {
      _id: '20',
      title: 'FHIR Implementation Guides: How to Use and Create Them',
      slug: 'fhir-implementation-guides-how-use-create-them',
      excerpt: 'Learn about FHIR Implementation Guides (IGs) - how to use existing IGs from HL7 and how to create custom IGs for your organization.',
      content: `<p>FHIR Implementation Guides (IGs) are essential for standardizing FHIR implementations across organizations and use cases. They define profiles, extensions, and conformance requirements that ensure interoperability. This guide covers how to use existing IGs and create your own.</p>
      
      <h2>What is an Implementation Guide?</h2>
      <p>IGs provide:</p>
      <ul>
        <li>Profiles that constrain FHIR resources</li>
        <li>Extensions for additional data elements</li>
        <li>ValueSets and CodeSystems</li>
        <li>Conformance requirements</li>
        <li>Implementation guidance and examples</li>
      </ul>
      
      <h2>Common Implementation Guides</h2>
      <p>Widely used IGs:</p>
      <ul>
        <li><strong>US Core:</strong> US baseline requirements</li>
        <li><strong>UK Core:</strong> UK national requirements</li>
        <li><strong>IPS:</strong> International Patient Summary</li>
        <li><strong>mCODE:</strong> Oncology data sharing</li>
        <li><strong>QI Core:</strong> Quality improvement</li>
      </ul>
      
      <h2>Using Existing IGs</h2>
      <p>Steps to implement an IG:</p>
      <ol>
        <li>Download the IG package</li>
        <li>Review profiles and extensions</li>
        <li>Implement required profiles in your system</li>
        <li>Validate against IG conformance resources</li>
        <li>Test with IG-specific scenarios</li>
      </ol>
      
      <h2>Creating Custom IGs</h2>
      <p>When to create your own IG:</p>
      <ul>
        <li>Specific organizational requirements</li>
        <li>National or regional standards</li>
        <li>Specialized clinical domains</li>
        <li>Research or pilot projects</li>
      </ul>
      
      <h2>IG Development Tools</h2>
      <p>Tools for creating IGs:</p>
      <ul>
        <li>FHIR IG Publisher</li>
        <li>SUSHI (Simplified IG Publishing)</li>
        <li>Forge (FHIR profiling tool)</li>
        <li>Trifolia-on-FHIR</li>
      </ul>
      
      <h2>IG Structure</h2>
      <p>Components of an IG:</p>
      <ul>
        <li>ImplementationGuide resource</li>
        <li>Profile definitions</li>
        <li>Extension definitions</li>
        <li>ValueSets and CodeSystems</li>
        <li>CapabilityStatement resources</li>
        <li>Examples and documentation</li>
      </ul>
      
      <h2>Publishing Your IG</h2>
      <p>Steps to publish:</p>
      <ol>
        <li>Build the IG using the publisher</li>
        <li>Validate all resources</li>
        <li>Test with reference implementations</li>
        <li>Submit to HL7 or host independently</li>
        <li>Maintain versioning and updates</li>
      </ol>
      
      <h2>Best Practices</h2>
      <p>Create effective IGs:</p>
      <ul>
        <li>Reuse existing profiles when possible</li>
        <li>Document clearly with examples</li>
        <li>Provide test resources</li>
        <li>Engage with the community</li>
      </ul>
      
      <h2>How JWB CORE Helps</h2>
      <p>Our platform validates your FHIR implementation against specified Implementation Guides, ensuring conformance to profiles and extensions defined in the IG.</p>`,
      author: 'Engineering Team',
      authorEmail: 'engineering@jwbcore.com',
      coverImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=400&fit=crop',
      tags: ['fhir', 'implementation-guides', 'profiles', 'interoperability'],
      category: 'Tutorials',
      published: true,
      publishedAt: '2023-09-30T10:00:00Z',
      createdAt: '2023-09-30T10:00:00Z',
      updatedAt: '2023-09-30T10:00:00Z'
    }
  ];

  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         post.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
    const matchesTag = selectedTag === 'all' || post.tags.includes(selectedTag);
    return matchesSearch && matchesCategory && matchesTag;
  });

  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * postsPerPage,
    currentPage * postsPerPage
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-[#757575]">Loading blog posts...</p>
        </div>
      </div>
    );
  }

  if (selectedPost) {
    return (
      <div className="min-h-screen bg-white">
        {/* Header */}
        <div className="h-14 border-b border-[#eeeeee] sticky top-0 bg-white/90 backdrop-blur-md z-40">
          <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
            <button onClick={() => { setSelectedPost(null); onNavigate('blog'); }} className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium">
              <ArrowRight size={14} className="rotate-180" /> Blog
            </button>
            <ArrowRight size={12} className="text-[#bdbdbd]" />
            <span className="text-sm font-semibold text-[#212121]">{selectedPost.title}</span>
          </div>
        </div>

        {/* Post Content */}
        <article className="max-w-4xl mx-auto px-8 lg:px-16 py-16">
          <header className="mb-12">
            <div className="flex items-center gap-4 text-sm text-[#616161] mb-6">
              <div className="flex items-center gap-2">
                <Folder size={16} />
                <span>{selectedPost.category}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={16} />
                <span>{new Date(selectedPost.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={16} />
                <span>{Math.ceil(selectedPost.content.length / 500)} min read</span>
              </div>
            </div>
            
            <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-6" style={{ fontFamily: "var(--font-display)" }}>
              {selectedPost.title}
            </h1>
            
            <p className="text-xl text-[#616161] mb-8 leading-relaxed">
              {selectedPost.excerpt}
            </p>

            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center text-white font-bold">
                {selectedPost.author.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-[#111111]">{selectedPost.author}</p>
                <p className="text-sm text-[#757575]">{selectedPost.authorEmail}</p>
              </div>
            </div>

            {selectedPost.tags.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {selectedPost.tags.map((tag, i) => (
                  <span key={i} className="text-xs bg-[#f5f5f3] text-[#616161] px-3 py-1 rounded-full">
                    <Tag size={12} className="inline mr-1" />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </header>

          {selectedPost.coverImage && (
            <img src={selectedPost.coverImage} alt={selectedPost.title} className="w-full h-96 object-cover rounded-2xl mb-12" />
          )}

          <div className="prose prose-lg max-w-none">
            <div dangerouslySetInnerHTML={{ __html: selectedPost.content }} />
          </div>

          <footer className="mt-16 pt-8 border-t border-[#eeeeee]">
            <button
              onClick={() => { setSelectedPost(null); onNavigate('blog'); }}
              className="flex items-center gap-2 text-black font-semibold hover:underline"
            >
              <ArrowRight size={16} className="rotate-180" />
              Back to Blog
            </button>
          </footer>
        </article>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="h-14 border-b border-[#eeeeee] sticky top-0 bg-white/90 backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
          <button onClick={() => onNavigate('landing')} className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium">
            <ArrowRight size={14} className="rotate-180" /> JWB CORE
          </button>
          <ArrowRight size={12} className="text-[#bdbdbd]" />
          <span className="text-sm font-semibold text-[#212121]">Blog</span>
        </div>
      </div>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pt-20 pb-16 text-center">
        <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
          Blog & Latest Updates
        </h1>
        <p className="text-lg text-[#616161] max-w-2xl mx-auto leading-relaxed">
          Stay informed with the latest news, product updates, tutorials, and insights from the JWB CORE team.
        </p>
      </section>

      {/* Search and Filters */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pb-12">
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
            <input
              id="input-blog-search"
              name="search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search blog posts..."
              className="w-full pl-11 pr-5 py-4 bg-white border border-neutral-200 rounded-2xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-sm transition-all"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mb-8">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-[#616161]" />
            <span className="text-sm font-medium text-[#616161]">Category:</span>
          </div>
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
              {category === 'all' ? 'All' : category}
            </button>
          ))}
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <div className="flex items-center gap-2">
              <Tag size={16} className="text-[#616161]" />
              <span className="text-sm font-medium text-[#616161]">Popular Tags:</span>
            </div>
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? 'all' : tag)}
                className={`px-3 py-1 rounded-full text-xs transition-colors ${
                  selectedTag === tag
                    ? 'bg-black text-white'
                    : 'bg-[#f5f5f3] text-[#616161] hover:bg-[#e0e0e0]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Blog Posts Grid */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pb-24">
        {filteredPosts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-[#757575] mb-4">{loadError || 'No published blog posts match your criteria.'}</p>
            {loadError ? (
              <button onClick={() => void loadPosts()} className="px-6 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors">Retry</button>
            ) : (
              <button onClick={() => { setSearchQuery(''); setSelectedCategory('all'); setSelectedTag('all'); }} className="px-6 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors">Clear Filters</button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {paginatedPosts.map((post) => (
              <article
                key={post._id}
                onClick={() => setSelectedPost(post)}
                className="group cursor-pointer"
              >
                <div className="aspect-video overflow-hidden rounded-xl mb-4 bg-[#f5f5f3] relative">
                  {post.coverImage ? (
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const fallback = e.currentTarget.parentElement?.querySelector('.fallback');
                        if (fallback) fallback.classList.remove('hidden');
                      }}
                    />
                  ) : null}
                  <div className="fallback hidden w-full h-full bg-gradient-to-br from-black to-gray-800 flex items-center justify-center absolute top-0 left-0">
                    <span className="text-white text-4xl font-black">{post.title.charAt(0)}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-xs text-[#616161] mb-3">
                  <span className="bg-[#f5f5f3] px-2 py-1 rounded">{post.category}</span>
                  <span>•</span>
                  <span>{new Date(post.publishedAt).toLocaleDateString()}</span>
                </div>

                <h3 className="text-xl font-bold text-[#111111] mb-2 group-hover:underline">
                  {post.title}
                </h3>

                <p className="text-sm text-[#616161] mb-4 line-clamp-3">
                  {post.excerpt}
                </p>

                <div className="flex items-center gap-2">
                  <User size={14} className="text-[#616161]" />
                  <span className="text-sm text-[#616161]">{post.author}</span>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPosts > postsPerPage && (
          <div className="flex justify-center items-center gap-2 mt-12">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-[#e0e0e0] rounded-lg hover:bg-[#fafafa] transition-colors disabled:opacity-50"
            >
              Previous
            </button>
            {Array.from({ length: Math.ceil(totalPosts / postsPerPage) }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  currentPage === page
                    ? 'bg-black text-white'
                    : 'border border-[#e0e0e0] hover:bg-[#fafafa]'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(Math.min(Math.ceil(filteredPosts.length / postsPerPage), currentPage + 1))}
              disabled={currentPage === Math.ceil(totalPosts / postsPerPage)}
              className="px-4 py-2 border border-[#e0e0e0] rounded-lg hover:bg-[#fafafa] transition-colors disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
