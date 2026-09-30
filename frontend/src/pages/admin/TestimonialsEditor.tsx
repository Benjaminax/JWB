import React, { useState, useEffect } from "react";
import { Save, Plus, Trash2, Edit, ArrowUp, Eye, EyeOff, MessageSquare, Star as StarIcon } from "lucide-react";
import { api } from "../../lib/api";

interface TestimonialsEditorProps {
  onBack: () => void;
}

interface Testimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  company?: string;
  rating: number;
  avatar?: string;
}

interface TestimonialsContent {
  title?: string;
  subtitle?: string;
  testimonials?: Testimonial[];
}

export function TestimonialsEditor({ onBack }: TestimonialsEditorProps) {
  const [content, setContent] = useState<TestimonialsContent>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      const response = await api.get('/admin/content/testimonials');
      console.log('Loaded testimonials content:', response);
      const contentMap: Record<string, any> = {};
      response.content.forEach((item: any) => {
        contentMap[item.key] = item.value;
      });
      setContent(contentMap);
    } catch (error) {
      console.error('Failed to load testimonials content:', error);
      // Set default content if none exists
      setContent({
        title: "What Our Users Say",
        subtitle: "Trusted by developers and healthcare organizations across Africa",
        testimonials: [
          {
            id: "1",
            quote: "JWB CORE saved us months of compliance guesswork. We passed our national health app audit on the first try.",
            author: "Sarah Jenkins",
            role: "CTO",
            company: "HealthTrack Ng",
            rating: 5
          },
          {
            id: "2",
            quote: "The automated FHIR validation is a game changer. It feels like having a dedicated compliance officer reviewing every commit.",
            author: "David Okonkwo",
            role: "Lead Engineer",
            company: "AfriMed Connect",
            rating: 5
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

      await api.post('/admin/content/testimonials/bulk', { items });
      alert('Testimonials content saved successfully!');
    } catch (error) {
      console.error('Failed to save content:', error);
      alert('Failed to save content. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const addTestimonial = () => {
    setContent(prev => ({
      ...prev,
      testimonials: [...(prev.testimonials || []), {
        id: Date.now().toString(),
        quote: "",
        author: "",
        role: "",
        company: "",
        rating: 5
      }]
    }));
  };

  const removeTestimonial = (index: number) => {
    setContent(prev => ({
      ...prev,
      testimonials: prev.testimonials?.filter((_, i) => i !== index)
    }));
  };

  const updateTestimonial = (index: number, field: string, value: any) => {
    setContent(prev => ({
      ...prev,
      testimonials: prev.testimonials?.map((testimonial, i) => i === index ? { ...testimonial, [field]: value } : testimonial)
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
              Testimonials Editor
            </h2>
            <p className="text-sm text-[#757575]">Edit customer testimonials and reviews</p>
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
            {content.testimonials?.map((testimonial, index) => (
              <div key={testimonial.id} className="border border-[#eeeeee] rounded-2xl p-6 hover:shadow-md transition-shadow">
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <StarIcon key={i} size={16} className="fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-[#424242] mb-6 italic">"{testimonial.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center text-white font-bold">
                    {testimonial.author.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-[#111111]">{testimonial.author}</p>
                    <p className="text-sm text-[#616161]">{testimonial.role}{testimonial.company && `, ${testimonial.company}`}</p>
                  </div>
                </div>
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
                  id="input-testimonials-title"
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
                  id="input-testimonials-subtitle"
                  name="subtitle"
                  value={content.subtitle || ''}
                  onChange={(e) => setContent(prev => ({ ...prev, subtitle: e.target.value }))}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  rows={2}
                />
              </div>
            </div>
          </div>

          {/* Testimonials Section */}
          <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <MessageSquare size={20} className="text-black" />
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
                <div key={testimonial.id} className="border border-[#eeeeee] rounded-lg p-4 relative">
                  <button
                    onClick={() => removeTestimonial(index)}
                    className="absolute top-4 right-4 p-1 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                  <div className="space-y-4 pr-8">
                    <div>
                      <label className="block text-sm font-medium text-[#333] mb-2">Quote</label>
                      <textarea
                        id={`input-t-quote-${index}`}
                        name={`t-quote-${index}`}
                        value={testimonial.quote}
                        onChange={(e) => updateTestimonial(index, 'quote', e.target.value)}
                        className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        rows={3}
                        placeholder="Customer quote"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#333] mb-2">Author</label>
                        <input
                          id={`input-t-author-${index}`}
                          name={`t-author-${index}`}
                          type="text"
                          value={testimonial.author}
                          onChange={(e) => updateTestimonial(index, 'author', e.target.value)}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                          placeholder="Author name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#333] mb-2">Role</label>
                        <input
                          id={`input-t-role-${index}`}
                          name={`t-role-${index}`}
                          type="text"
                          value={testimonial.role}
                          onChange={(e) => updateTestimonial(index, 'role', e.target.value)}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                          placeholder="Role/title"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#333] mb-2">Company</label>
                        <input
                          id={`input-t-company-${index}`}
                          name={`t-company-${index}`}
                          type="text"
                          value={testimonial.company || ''}
                          onChange={(e) => updateTestimonial(index, 'company', e.target.value)}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                          placeholder="Company name (optional)"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#333] mb-2">Rating</label>
                        <select
                          id={`select-t-rating-${index}`}
                          name={`t-rating-${index}`}
                          value={testimonial.rating}
                          onChange={(e) => updateTestimonial(index, 'rating', parseInt(e.target.value))}
                          className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        >
                          {[1, 2, 3, 4, 5].map(rating => (
                            <option key={rating} value={rating}>{rating} Star{rating > 1 ? 's' : ''}</option>
                          ))}
                        </select>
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
