import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Content from '../models/Content';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || '';

async function seedContent() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing content
    await Content.deleteMany({});
    console.log('Cleared existing content');

    // Seed landing page content
    const landingContent = [
      {
        section: 'landing',
        key: 'hero',
        value: {
          title: "Compliance Made Simple",
          subtitle: "Automated health app compliance scanning for African developers",
          ctaText: "Start Free Scan"
        },
        type: 'object'
      },
      {
        section: 'landing',
        key: 'steps',
        value: [
          { num: "01", title: "Submit GitHub URL", desc: "Paste your repository link and we'll begin automated analysis instantly." },
          { num: "02", title: "Automated Scanning", desc: "Our agents scan your codebase against 22 criteria across 5 health domains." },
          { num: "03", title: "Live Evaluation", desc: "Watch results appear in real time as each domain is certified." },
          { num: "04", title: "Get Certified", desc: "Download your certificate, FHIR response, and app store evidence pack." }
        ],
        type: 'object'
      },
      {
        section: 'landing',
        key: 'features',
        value: [
          { icon: "Shield", title: "FHIR R4 Compliance", desc: "Full validation against HL7 FHIR R4 specifications" },
          { icon: "Zap", title: "WHO SMART Guidelines", desc: "Automated checks for CQL rules and clinical decision logic" },
          { icon: "CheckCircle2", title: "App Store Ready", desc: "Evidence packs for Apple App Store and Google Play" }
        ],
        type: 'object'
      },
      {
        section: 'landing',
        key: 'testimonials',
        value: [
          { quote: "JWB CORE saved us months of compliance guesswork", author: "Sarah Jenkins", role: "CTO", company: "HealthTrack Ng" },
          { quote: "The automated FHIR validation is a game changer", author: "David Okonkwo", role: "Lead Engineer", company: "AfriMed Connect" }
        ],
        type: 'object'
      },
      {
        section: 'landing',
        key: 'faqs',
        value: [
          { q: "What is JWB CORE?", a: "JWB CORE is an automated health app compliance scanning platform for African developers." },
          { q: "How does it work?", a: "Submit your GitHub URL and our agents scan your codebase against 22 criteria across 5 health domains." }
        ],
        type: 'object'
      }
    ];

    await Content.insertMany(landingContent);
    console.log('✅ Seeded landing page content');

    // Seed pricing content
    const pricingContent = [
      {
        section: 'pricing',
        key: 'title',
        value: "Simple, transparent pricing",
        type: 'string'
      },
      {
        section: 'pricing',
        key: 'subtitle',
        value: "Start for free, upgrade when you need App Store Evidence Packs or CI/CD integrations.",
        type: 'string'
      },
      {
        section: 'pricing',
        key: 'plans',
        value: [
          {
            name: "Developer",
            description: "Perfect for testing and building.",
            price: 0,
            period: "mo",
            features: ["Unlimited FHIR R4 scans", "Web dashboard access", "Basic WHO SMART Guidelines", "Community support"],
            popular: false,
            ctaText: "Get Started"
          },
          {
            name: "Pro",
            description: "For teams requiring app store evidence packs.",
            price: 49,
            period: "mo",
            features: ["Everything in Developer", "App Store Evidence Packs", "Advanced WHO SMART Guidelines", "CI/CD integration", "Priority support", "Custom branding"],
            popular: true,
            ctaText: "Start Free Trial"
          }
        ],
        type: 'object'
      }
    ];

    await Content.insertMany(pricingContent);
    console.log('✅ Seeded pricing content');

    // Seed features content
    const featuresContent = [
      {
        section: 'features',
        key: 'title',
        value: "Powerful Features",
        type: 'string'
      },
      {
        section: 'features',
        key: 'subtitle',
        value: "Everything you need to build compliant health applications",
        type: 'string'
      },
      {
        section: 'features',
        key: 'features',
        value: [
          { icon: "Shield", title: "FHIR R4 Compliance", description: "Full validation against HL7 FHIR R4 specifications", category: "Compliance" },
          { icon: "Zap", title: "WHO SMART Guidelines", description: "Automated checks for CQL rules", category: "Compliance" },
          { icon: "CheckCircle2", title: "App Store Ready", description: "Evidence packs for app stores", category: "Deployment" }
        ],
        type: 'object'
      }
    ];

    await Content.insertMany(featuresContent);
    console.log('✅ Seeded features content');

    // Seed testimonials content
    const testimonialsContent = [
      {
        section: 'testimonials',
        key: 'title',
        value: "What Our Users Say",
        type: 'string'
      },
      {
        section: 'testimonials',
        key: 'subtitle',
        value: "Trusted by developers and healthcare organizations across Africa",
        type: 'string'
      },
      {
        section: 'testimonials',
        key: 'testimonials',
        value: [
          { id: "1", quote: "JWB CORE saved us months of compliance guesswork", author: "Sarah Jenkins", role: "CTO", company: "HealthTrack Ng", rating: 5 },
          { id: "2", quote: "The automated FHIR validation is a game changer", author: "David Okonkwo", role: "Lead Engineer", company: "AfriMed Connect", rating: 5 }
        ],
        type: 'object'
      }
    ];

    await Content.insertMany(testimonialsContent);
    console.log('✅ Seeded testimonials content');

    console.log('🎉 Content seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding content:', error);
  } finally {
    await mongoose.disconnect();
  }
}

seedContent();
