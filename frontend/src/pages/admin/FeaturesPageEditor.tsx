import React, { useState, useEffect } from "react";
import { Save, Plus, Trash2, Edit, ArrowUp, Eye, EyeOff, Star, Zap, Shield, CheckCircle2, Award, FileCheck, Scan, GitBranch, Database, Activity, Lock, Key } from "lucide-react";
import { api } from "../../lib/api";

interface FeaturesPageEditorProps {
  onBack: () => void;
}

interface FeatureItem {
  icon: string;
  title: string;
  description: string;
  category: string;
}

interface FeaturesContent {
  title?: string;
  subtitle?: string;
  features?: FeatureItem[];
}

export function FeaturesPageEditor({ onBack }: FeaturesPageEditorProps) {
  const [content, setContent] = useState<FeaturesContent>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      const response = await api.get('/admin/content/features');
      console.log('Loaded features content:', response);
      const contentMap: Record<string, any> = {};
      response.content.forEach((item: any) => {
        contentMap[item.key] = item.value;
      });
      setContent(contentMap);
    } catch (error) {
      console.error('Failed to load features content:', error);
      // Set default content if none exists
      setContent({
        title: "Powerful Features",
        subtitle: "Everything you need to build compliant health applications",
        features: [
          {
            icon: "Shield",
            title: "FHIR R4 Compliance",
            description: "Full validation against HL7 FHIR R4 specifications and RESTful API standards.",
            category: "Compliance"
          },
          {
            icon: "Zap",
            title: "WHO SMART Guidelines",
            description: "Automated checks for CQL rules and clinical decision logic.",
            category: "Compliance"
          },
          {
            icon: "CheckCircle2",
            title: "App Store Ready",
            description: "Evidence packs for Apple App Store and Google Play health app requirements.",
            category: "Deployment"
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

      await api.post('/admin/content/features/bulk', { items });
      alert('Features page content saved successfully!');
    } catch (error) {
      console.error('Failed to save content:', error);
      alert('Failed to save content. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const addFeature = () => {
    setContent(prev => ({
      ...prev,
      features: [...(prev.features || []), {
        icon: "Star",
        title: "",
        description: "",
        category: "General"
      }]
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

  const iconOptions = [
    "Shield", "Zap", "CheckCircle2", "Star", "Award", "FileCheck", 
    "Scan", "GitBranch", "Database", "Activity", "Lock", "Key"
  ];

  const categoryOptions = ["Compliance", "Deployment", "Security", "Performance", "General"];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
      </div>
    );
  }

  const getIconComponent = (iconName: string) => {
    const icons: Record<string, any> = { Shield, Zap, CheckCircle2, Star, Award, FileCheck, Scan, GitBranch, Database, Activity, Lock, Key };
    const Icon = icons[iconName] || Star;
    return <Icon size={24} />;
  };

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
              Features Page Editor
            </h2>
            <p className="text-sm text-[#757575]">Edit features, descriptions, and categories</p>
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {content.features?.map((feature, index) => (
              <div key={index} className="border border-[#eeeeee] rounded-2xl p-6 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-black rounded-lg flex items-center justify-center text-white mb-4">
                  {getIconComponent(feature.icon)}
                </div>
                <h3 className="text-lg font-bold text-[#111111] mb-2">{feature.title}</h3>
                <p className="text-sm text-[#616161] mb-4">{feature.description}</p>
                <span className="text-xs bg-[#f5f5f3] text-[#616161] px-2 py-1 rounded-full">
                  {feature.category}
                </span>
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
                  type="text"
                  value={content.title || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Subtitle</label>
                <textarea
                  value={content.subtitle || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, subtitle: e.target.value }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  rows={2}
                />
              </div>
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
                  <div className="space-y-4 pr-8">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#333] mb-2">Icon</label>
                        <select
                          value={feature.icon}
                          onChange={(e) => updateFeature(index, 'icon', e.target.value)}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        >
                          {iconOptions.map(icon => (
                            <option key={icon} value={icon}>{icon}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#333] mb-2">Category</label>
                        <select
                          value={feature.category}
                          onChange={(e) => updateFeature(index, 'category', e.target.value)}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        >
                          {categoryOptions.map(category => (
                            <option key={category} value={category}>{category}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#333] mb-2">Title</label>
                      <input
                        type="text"
                        value={feature.title}
                        onChange={(e) => updateFeature(index, 'title', e.target.value)}
                        className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="Feature title"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#333] mb-2">Description</label>
                      <textarea
                        value={feature.description}
                        onChange={(e) => updateFeature(index, 'description', e.target.value)}
                        className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        rows={3}
                        placeholder="Feature description"
                      />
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
