import React, { useState, useEffect } from "react";
import { Save, Plus, Trash2, Edit, ArrowUp, Eye, EyeOff, DollarSign, CheckCircle2, Star } from "lucide-react";
import { api } from "../../lib/api";

interface PricingPageEditorProps {
  onBack: () => void;
}

interface PricingPlan {
  name: string;
  description: string;
  price: number;
  period: string;
  features: string[];
  popular: boolean;
  ctaText: string;
}

interface PricingContent {
  title?: string;
  subtitle?: string;
  plans?: PricingPlan[];
}

export function PricingPageEditor({ onBack }: PricingPageEditorProps) {
  const [content, setContent] = useState<PricingContent>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      const response = await api.get('/admin/content/pricing');
      console.log('Loaded pricing content:', response);
      const contentMap: Record<string, any> = {};
      response.content.forEach((item: any) => {
        contentMap[item.key] = item.value;
      });
      setContent(contentMap);
    } catch (error) {
      console.error('Failed to load pricing content:', error);
      // Set default content if none exists
      setContent({
        title: "Simple, transparent pricing",
        subtitle: "Start for free, upgrade when you need App Store Evidence Packs or CI/CD integrations.",
        plans: [
          {
            name: "Developer",
            description: "Perfect for testing and building.",
            price: 0,
            period: "mo",
            features: [
              "Unlimited FHIR R4 scans",
              "Web dashboard access",
              "Basic WHO SMART Guidelines",
              "Community support"
            ],
            popular: false,
            ctaText: "Get Started"
          },
          {
            name: "Pro",
            description: "For teams requiring app store evidence packs.",
            price: 49,
            period: "mo",
            features: [
              "Everything in Developer",
              "App Store Evidence Packs",
              "Advanced WHO SMART Guidelines",
              "CI/CD integration",
              "Priority support",
              "Custom branding"
            ],
            popular: true,
            ctaText: "Start Free Trial"
          }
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

      await api.post('/admin/content/pricing/bulk', { items });
      alert('Pricing page content saved successfully!');
    } catch (error) {
      console.error('Failed to save content:', error);
      alert('Failed to save content. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const addPlan = () => {
    setContent(prev => ({
      ...prev,
      plans: [...(prev.plans || []), {
        name: "",
        description: "",
        price: 0,
        period: "mo",
        features: [],
        popular: false,
        ctaText: "Get Started"
      }]
    }));
  };

  const removePlan = (index: number) => {
    setContent(prev => ({
      ...prev,
      plans: prev.plans?.filter((_, i) => i !== index)
    }));
  };

  const updatePlan = (index: number, field: string, value: any) => {
    setContent(prev => ({
      ...prev,
      plans: prev.plans?.map((plan, i) => i === index ? { ...plan, [field]: value } : plan)
    }));
  };

  const addFeature = (planIndex: number) => {
    setContent(prev => ({
      ...prev,
      plans: prev.plans?.map((plan, i) => 
        i === planIndex ? { ...plan, features: [...plan.features, ""] } : plan
      )
    }));
  };

  const removeFeature = (planIndex: number, featureIndex: number) => {
    setContent(prev => ({
      ...prev,
      plans: prev.plans?.map((plan, i) => 
        i === planIndex ? { ...plan, features: plan.features.filter((_, fi) => fi !== featureIndex) } : plan
      )
    }));
  };

  const updateFeature = (planIndex: number, featureIndex: number, value: string) => {
    setContent(prev => ({
      ...prev,
      plans: prev.plans?.map((plan, i) => 
        i === planIndex ? { 
          ...plan, 
          features: plan.features.map((f, fi) => fi === featureIndex ? value : f)
        } : plan
      )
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
              Pricing Page Editor
            </h2>
            <p className="text-sm text-[#757575]">Edit pricing plans, features, and descriptions</p>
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
          <div className="text-center mb-12">
            <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
              {content.title}
            </h1>
            <p className="text-lg text-[#616161] max-w-2xl mx-auto">
              {content.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {content.plans?.map((plan, index) => (
              <div key={index} className={`border-2 rounded-2xl p-8 relative ${plan.popular ? 'border-black shadow-lg' : 'border-[#eeeeee]'}`}>
                {plan.popular && (
                  <div className="absolute top-0 right-8 -translate-y-1/2 bg-black text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                    Most Popular
                  </div>
                )}
                <h2 className="text-2xl font-bold text-[#111111] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                  {plan.name}
                </h2>
                <div className="text-[#616161] text-sm mb-6">{plan.description}</div>
                <div className="text-4xl font-black text-[#111111] mb-8">
                  ${plan.price}<span className="text-lg text-[#9e9e9e] font-normal"> /{plan.period}</span>
                </div>
                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, fi) => (
                    <li key={fi} className="flex items-center gap-3 text-sm text-[#424242]">
                      <CheckCircle2 size={16} className="text-green-500" /> {feature}
                    </li>
                  ))}
                </ul>
                <button className="w-full py-3 rounded-xl font-semibold transition-colors border border-[#eeeeee] hover:bg-[#fafafa]">
                  {plan.ctaText}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Header Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center gap-2 mb-6">
              <Edit size={20} className="text-black" />
              <h3 className="text-lg font-bold text-[#111111]">Header</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Title</label>
                <input
                  id="input-pricing-title"
                  name="title"
                  type="text"
                  value={content.title || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Subtitle</label>
                <textarea
                  id="input-pricing-subtitle"
                  name="subtitle"
                  value={content.subtitle || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, subtitle: e.target.value }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  rows={2}
                />
              </div>
            </div>
          </div>

          {/* Plans Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <DollarSign size={20} className="text-black" />
                <h3 className="text-lg font-bold text-[#111111]">Pricing Plans</h3>
              </div>
              <button
                onClick={addPlan}
                className="flex items-center gap-2 px-3 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
              >
                <Plus size={16} />
                Add Plan
              </button>
            </div>
            <div className="space-y-6">
              {content.plans?.map((plan, index) => (
                <div key={index} className="border border-[#eeeeee] rounded-lg p-6 relative">
                  <button
                    onClick={() => removePlan(index)}
                    className="absolute top-6 right-6 p-1 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                  <div className="space-y-4 pr-8">
                    <div className="flex items-center gap-4">
                      <input
                        id={`input-plan-name-${index}`}
                        name={`plan-name-${index}`}
                        type="text"
                        value={plan.name}
                        onChange={(e) => updatePlan(index, 'name', e.target.value)}
                        className="flex-1 px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="Plan name"
                      />
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          id={`input-plan-popular-${index}`}
                          name={`plan-popular-${index}`}
                          type="checkbox"
                          checked={plan.popular}
                          onChange={(e) => updatePlan(index, 'popular', e.target.checked)}
                          className="w-4 h-4"
                        />
                        <span className="text-sm text-[#616161]">Popular</span>
                      </label>
                    </div>
                    <textarea
                      id={`input-plan-desc-${index}`}
                      name={`plan-desc-${index}`}
                      value={plan.description}
                      onChange={(e) => updatePlan(index, 'description', e.target.value)}
                      className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      rows={2}
                      placeholder="Plan description"
                    />
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-[#333] mb-2">Price</label>
                        <input
                          id={`input-plan-price-${index}`}
                          name={`plan-price-${index}`}
                          type="number"
                          value={plan.price}
                          onChange={(e) => updatePlan(index, 'price', parseFloat(e.target.value))}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-[#333] mb-2">Period</label>
                        <select
                          id={`select-plan-period-${index}`}
                          name={`plan-period-${index}`}
                          value={plan.period}
                          onChange={(e) => updatePlan(index, 'period', e.target.value)}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        >
                          <option value="mo">Monthly</option>
                          <option value="yr">Yearly</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#333] mb-2">CTA Button Text</label>
                      <input
                        id={`input-plan-cta-${index}`}
                        name={`plan-cta-${index}`}
                        type="text"
                        value={plan.ctaText}
                        onChange={(e) => updatePlan(index, 'ctaText', e.target.value)}
                        className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <label className="block text-sm font-medium text-[#333]">Features</label>
                        <button
                          onClick={() => addFeature(index)}
                          className="flex items-center gap-1 text-sm text-black hover:underline"
                        >
                          <Plus size={14} />
                          Add Feature
                        </button>
                      </div>
                      <div className="space-y-2">
                        {plan.features.map((feature, fi) => (
                          <div key={fi} className="flex items-center gap-2">
                            <CheckCircle2 size={16} className="text-green-500 flex-shrink-0" />
                            <input
                              id={`input-plan-feature-${index}-${fi}`}
                              name={`plan-feature-${index}-${fi}`}
                              type="text"
                              value={feature}
                              onChange={(e) => updateFeature(index, fi, e.target.value)}
                              className="flex-1 px-3 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                              placeholder="Feature description"
                            />
                            <button
                              onClick={() => removeFeature(index, fi)}
                              className="p-1 hover:bg-red-50 rounded transition-colors"
                            >
                              <Trash2 size={14} className="text-red-600" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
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
