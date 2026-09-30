import React, { useState, useEffect } from "react";
import { Save, Plus, Trash2, Edit, ArrowUp, ArrowDown, Eye, EyeOff, Layout, Type, Image as ImageIcon, Star } from "lucide-react";
import { api } from "../../lib/api";

interface LandingPageEditorProps {
  onBack: () => void;
}

interface LandingContent {
  hero?: {
    title?: string;
    subtitle?: string;
    ctaText?: string;
  };
  steps?: Array<{
    num: string;
    title: string;
    desc: string;
  }>;
  features?: Array<{
    icon: string;
    title: string;
    desc: string;
  }>;
  useCases?: Array<{
    icon: string;
    title: string;
    desc: string;
  }>;
  testimonials?: Array<{
    quote: string;
    author: string;
    role: string;
  }>;
  faqs?: Array<{
    q: string;
    a: string;
  }>;
}

export function LandingPageEditor({ onBack }: LandingPageEditorProps) {
  const [content, setContent] = useState<LandingContent>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      const response = await api.get('/admin/content/landing');
      console.log('Loaded landing content:', response);
      console.log('Content array length:', response.content?.length);
      
      if (response.content && response.content.length > 0) {
        const contentMap: Record<string, any> = {};
        response.content.forEach((item: any) => {
          console.log('Processing item:', item.key, typeof item.value);
          contentMap[item.key] = item.value;
        });
        console.log('Final content map:', contentMap);
        setContent(contentMap);
      } else {
        console.log('No content found, using defaults');
        // Set default content if none exists
        setContent({
          hero: {
            title: "Compliance Made Simple",
            subtitle: "Automated health app compliance scanning for African developers",
            ctaText: "Start Free Scan"
          },
          steps: [
            { num: "01", title: "Submit GitHub URL", desc: "Paste your repository link and we'll begin automated analysis instantly." },
            { num: "02", title: "Automated Scanning", desc: "Our agents scan your codebase against 22 criteria across 5 health domains." },
            { num: "03", title: "Live Evaluation", desc: "Watch results appear in real time as each domain is certified." },
            { num: "04", title: "Get Certified", desc: "Download your certificate, FHIR response, and app store evidence pack." }
          ]
        });
      }
    } catch (error) {
      console.error('Failed to load landing content:', error);
      // Set default content if none exists
      setContent({
        hero: {
          title: "Compliance Made Simple",
          subtitle: "Automated health app compliance scanning for African developers",
          ctaText: "Start Free Scan"
        },
        steps: [
          { num: "01", title: "Submit GitHub URL", desc: "Paste your repository link and we'll begin automated analysis instantly." },
          { num: "02", title: "Automated Scanning", desc: "Our agents scan your codebase against 22 criteria across 5 health domains." },
          { num: "03", title: "Live Evaluation", desc: "Watch results appear in real time as each domain is certified." },
          { num: "04", title: "Get Certified", desc: "Download your certificate, FHIR response, and app store evidence pack." }
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const items = Object.entries(content).map(([key, value]) => ({
        key,
        value,
        type: typeof value === 'object' ? 'object' : typeof value
      }));

      await api.post('/admin/content/landing/bulk', { items });
      alert('Landing page content saved successfully!');
    } catch (error) {
      console.error('Failed to save content:', error);
      alert('Failed to save content. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const addStep = () => {
    setContent(prev => ({
      ...prev,
      steps: [...(prev.steps || []), { num: `${(prev.steps?.length || 0) + 1}`.padStart(2, '0'), title: '', desc: '' }]
    }));
  };

  const removeStep = (index: number) => {
    setContent(prev => ({
      ...prev,
      steps: prev.steps?.filter((_, i) => i !== index)
    }));
  };

  const updateStep = (index: number, field: string, value: string) => {
    setContent(prev => ({
      ...prev,
      steps: prev.steps?.map((step, i) => i === index ? { ...step, [field]: value } : step)
    }));
  };

  const addFeature = () => {
    setContent(prev => ({
      ...prev,
      features: [...(prev.features || []), { icon: 'Star', title: '', desc: '' }]
    }));
  };

  const removeFeature = (index: number) => {
    setContent(prev => ({
      ...prev,
      features: prev.features?.filter((_, i) => i !== index)
    }));
  };

  const updateFeature = (index: number, field: string, value: string) => {
    setContent(prev => ({
      ...prev,
      features: prev.features?.map((feature, i) => i === index ? { ...feature, [field]: value } : feature)
    }));
  };

  const addTestimonial = () => {
    setContent(prev => ({
      ...prev,
      testimonials: [...(prev.testimonials || []), { quote: '', author: '', role: '' }]
    }));
  };

  const removeTestimonial = (index: number) => {
    setContent(prev => ({
      ...prev,
      testimonials: prev.testimonials?.filter((_, i) => i !== index)
    }));
  };

  const updateTestimonial = (index: number, field: string, value: string) => {
    setContent(prev => ({
      ...prev,
      testimonials: prev.testimonials?.map((testimonial, i) => i === index ? { ...testimonial, [field]: value } : testimonial)
    }));
  };

  const addFAQ = () => {
    setContent(prev => ({
      ...prev,
      faqs: [...(prev.faqs || []), { q: '', a: '' }]
    }));
  };

  const removeFAQ = (index: number) => {
    setContent(prev => ({
      ...prev,
      faqs: prev.faqs?.filter((_, i) => i !== index)
    }));
  };

  const updateFAQ = (index: number, field: string, value: string) => {
    setContent(prev => ({
      ...prev,
      faqs: prev.faqs?.map((faq, i) => i === index ? { ...faq, [field]: value } : faq)
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-[#fafafa] rounded-lg transition-colors">
            <ArrowUp size={20} className="rotate-[-90deg]" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>
              Landing Page Editor
            </h2>
            <p className="text-sm text-[#757575]">Edit hero section, steps, features, testimonials, and FAQs</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className="flex items-center gap-2 px-4 py-2 border border-[#e0e0e0] rounded-lg hover:bg-[#fafafa] transition-colors"
          >
            {previewMode ? <EyeOff size={16} /> : <Eye size={16} />}
            {previewMode ? 'Edit Mode' : 'Preview Mode'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {previewMode ? (
        <div className="bg-white rounded-2xl border border-[#eeeeee] p-8">
          <div className="text-center mb-16">
            <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-6" style={{ fontFamily: "var(--font-display)" }}>
              {content.hero?.title}
            </h1>
            <p className="text-xl text-[#616161] max-w-3xl mx-auto mb-8">
              {content.hero?.subtitle}
            </p>
            <button className="px-8 py-3 bg-black text-white rounded-full font-semibold hover:bg-[#1a1a1a] transition-colors">
              {content.hero?.ctaText}
            </button>
          </div>

          {content.steps && content.steps.length > 0 && (
            <div className="mb-16">
              <h3 className="text-2xl font-bold text-[#111111] mb-8 text-center">How It Works</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {content.steps.map((step, index) => (
                  <div key={index} className="text-center">
                    <div className="text-4xl font-black text-[#bdbdbd] mb-4">{step.num}</div>
                    <h4 className="font-semibold text-[#111111] mb-2">{step.title}</h4>
                    <p className="text-sm text-[#616161]">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Hero Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center gap-2 mb-6">
              <Layout size={20} className="text-black" />
              <h3 className="text-lg font-bold text-[#111111]">Hero Section</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Title</label>
                <input
                  type="text"
                  value={content.hero?.title || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, hero: { ...prev.hero, title: e.target.value } }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Subtitle</label>
                <textarea
                  value={content.hero?.subtitle || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, hero: { ...prev.hero, subtitle: e.target.value } }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">CTA Button Text</label>
                <input
                  type="text"
                  value={content.hero?.ctaText || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, hero: { ...prev.hero, ctaText: e.target.value } }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>
          </div>

          {/* Steps Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Type size={20} className="text-black" />
                <h3 className="text-lg font-bold text-[#111111]">Steps</h3>
              </div>
              <button
                onClick={addStep}
                className="flex items-center gap-2 px-3 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
              >
                <Plus size={16} />
                Add Step
              </button>
            </div>
            <div className="space-y-4">
              {content.steps?.map((step, index) => (
                <div key={index} className="border border-[#eeeeee] rounded-lg p-4 relative">
                  <button
                    onClick={() => removeStep(index)}
                    className="absolute top-4 right-4 p-1 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                  <div className="space-y-3 pr-8">
                    <div className="flex items-center gap-4">
                      <div className="text-2xl font-bold text-[#bdbdbd] w-12">{step.num}</div>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => updateStep(index, 'title', e.target.value)}
                        className="flex-1 px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="Step title"
                      />
                    </div>
                    <textarea
                      value={step.desc}
                      onChange={(e) => updateStep(index, 'desc', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      rows={2}
                      placeholder="Step description"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Features Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Star size={20} className="text-black" />
                <h3 className="text-lg font-bold text-[#111111]">Features</h3>
              </div>
              <button
                onClick={addFeature}
                className="flex items-center gap-2 px-3 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
              >
                <Plus size={16} />
                Add Feature
              </button>
            </div>
            <div className="space-y-4">
              {content.features?.map((feature, index) => (
                <div key={index} className="border border-[#eeeeee] rounded-lg p-4 relative">
                  <button
                    onClick={() => removeFeature(index)}
                    className="absolute top-4 right-4 p-1 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                  <div className="space-y-3 pr-8">
                    <input
                      id={`input-feature-title-${index}`}
                      name={`feature-title-${index}`}
                      type="text"
                      value={feature.title}
                      onChange={(e) => updateFeature(index, 'title', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="Feature title"
                    />
                    <textarea
                      id={`input-feature-desc-${index}`}
                      name={`feature-desc-${index}`}
                      value={feature.desc}
                      onChange={(e) => updateFeature(index, 'desc', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      rows={2}
                      placeholder="Feature description"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Testimonials Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Edit size={20} className="text-black" />
                <h3 className="text-lg font-bold text-[#111111]">Testimonials</h3>
              </div>
              <button
                onClick={addTestimonial}
                className="flex items-center gap-2 px-3 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
              >
                <Plus size={16} />
                Add Testimonial
              </button>
            </div>
            <div className="space-y-4">
              {content.testimonials?.map((testimonial, index) => (
                <div key={index} className="border border-[#eeeeee] rounded-lg p-4 relative">
                  <button
                    onClick={() => removeTestimonial(index)}
                    className="absolute top-4 right-4 p-1 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                  <div className="space-y-3 pr-8">
                    <textarea
                      id={`input-testimonial-quote-${index}`}
                      name={`testimonial-quote-${index}`}
                      value={testimonial.quote}
                      onChange={(e) => updateTestimonial(index, 'quote', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      rows={2}
                      placeholder="Customer quote"
                    />
                    <input
                      id={`input-testimonial-author-${index}`}
                      name={`testimonial-author-${index}`}
                      type="text"
                      value={testimonial.author}
                      onChange={(e) => updateTestimonial(index, 'author', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="Author name"
                    />
                    <input
                      id={`input-testimonial-role-${index}`}
                      name={`testimonial-role-${index}`}
                      type="text"
                      value={testimonial.role}
                      onChange={(e) => updateTestimonial(index, 'role', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="Author role/title"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FAQs Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Type size={20} className="text-black" />
                <h3 className="text-lg font-bold text-[#111111]">FAQs</h3>
              </div>
              <button
                onClick={addFAQ}
                className="flex items-center gap-2 px-3 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
              >
                <Plus size={16} />
                Add FAQ
              </button>
            </div>
            <div className="space-y-4">
              {content.faqs?.map((faq, index) => (
                <div key={index} className="border border-[#eeeeee] rounded-lg p-4 relative">
                  <button
                    onClick={() => removeFAQ(index)}
                    className="absolute top-4 right-4 p-1 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                  <div className="space-y-3 pr-8">
                    <input
                      id={`input-faq-q-${index}`}
                      name={`faq-q-${index}`}
                      type="text"
                      value={faq.q}
                      onChange={(e) => updateFAQ(index, 'q', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="Question"
                    />
                    <textarea
                      id={`input-faq-a-${index}`}
                      name={`faq-a-${index}`}
                      value={faq.a}
                      onChange={(e) => updateFAQ(index, 'a', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      rows={3}
                      placeholder="Answer"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
