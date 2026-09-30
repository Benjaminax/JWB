import React, { useState, useEffect } from "react";
import { ArrowUp, Send, Plus, Edit, Mail, Calendar, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { AnimatedDeleteButton } from "../../components/AnimatedDeleteButton";
import { api } from "../../lib/api";

interface NewsletterManagementProps {
  onBack: () => void;
}

interface Newsletter {
  _id?: string;
  subject: string;
  content: string;
  scheduledAt?: string;
  sentAt?: string;
  status: 'draft' | 'scheduled' | 'sent';
  recipientCount?: number;
  openRate?: number;
  clickRate?: number;
  createdAt: string;
}

export function NewsletterManagement({ onBack }: NewsletterManagementProps) {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [editingNewsletter, setEditingNewsletter] = useState<Newsletter | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadNewsletters();
  }, []);

  const loadNewsletters = async () => {
    try {
      const response = await api.get('/admin/newsletters');
      setNewsletters(response.newsletters || []);
    } catch (error) {
      console.error('Failed to load newsletters:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editingNewsletter) return;
    
    setSending(true);
    try {
      if (editingNewsletter._id) {
        await api.put(`/admin/newsletters/${editingNewsletter._id}`, editingNewsletter);
      } else {
        await api.post('/admin/newsletters', editingNewsletter);
      }
      
      loadNewsletters();
      setEditingNewsletter(null);
      alert('Newsletter saved successfully!');
    } catch (error: any) {
      console.error('Failed to save newsletter:', error);
      alert(error.response?.data?.message || 'Failed to save newsletter. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (id: string) => {
    if (!confirm('Are you sure you want to send this newsletter to all subscribers?')) return;
    
    setSending(true);
    try {
      await api.post(`/admin/newsletters/${id}/send`);
      loadNewsletters();
      alert('Newsletter sent successfully!');
    } catch (error) {
      console.error('Failed to send newsletter:', error);
      alert('Failed to send newsletter. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this newsletter?')) return;
    
    try {
      await api.delete(`/admin/newsletters/${id}`);
      loadNewsletters();
      alert('Newsletter deleted successfully!');
    } catch (error) {
      console.error('Failed to delete newsletter:', error);
      alert('Failed to delete newsletter. Please try again.');
    }
  };

  const handleEdit = (newsletter: Newsletter) => {
    setEditingNewsletter({ ...newsletter });
  };

  const handleCreate = () => {
    setEditingNewsletter({
      subject: '',
      content: '',
      status: 'draft',
      createdAt: new Date().toISOString()
    });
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
              Newsletter Management
            </h2>
            <p className="text-sm text-[#757575]">Create and send newsletters to subscribers</p>
          </div>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
        >
          <Plus size={16} />
          New Newsletter
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-[#eeeeee]">
          <div className="text-2xl font-bold text-[#111111]">{newsletters.length}</div>
          <div className="text-sm text-[#757575]">Total Newsletters</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#eeeeee]">
          <div className="text-2xl font-bold text-green-600">{newsletters.filter(n => n.status === 'sent').length}</div>
          <div className="text-sm text-[#757575]">Sent</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#eeeeee]">
          <div className="text-2xl font-bold text-blue-600">{newsletters.filter(n => n.status === 'scheduled').length}</div>
          <div className="text-sm text-[#757575]">Scheduled</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#eeeeee]">
          <div className="text-2xl font-bold text-orange-600">{newsletters.filter(n => n.status === 'draft').length}</div>
          <div className="text-sm text-[#757575]">Drafts</div>
        </div>
      </div>

      {/* Newsletter Form or List */}
      {editingNewsletter ? (
        <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-[#111111]">
              {editingNewsletter._id ? 'Edit Newsletter' : 'New Newsletter'}
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setEditingNewsletter(null)}
                className="px-4 py-2 border border-[#e0e0e0] rounded-lg hover:bg-[#fafafa] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={sending}
                className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors disabled:opacity-50"
              >
                {sending ? 'Saving...' : 'Save Draft'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#333] mb-2">Subject *</label>
              <input
                id="input-newsletter-subject"
                name="subject"
                type="text"
                value={editingNewsletter.subject}
                onChange={(e) => setEditingNewsletter({ ...editingNewsletter, subject: e.target.value })}
                className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                placeholder="Newsletter subject line"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#333] mb-2">Content *</label>
              <textarea
                id="input-newsletter-content"
                name="content"
                value={editingNewsletter.content}
                onChange={(e) => setEditingNewsletter({ ...editingNewsletter, content: e.target.value })}
                className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                rows={12}
                placeholder="Write your newsletter content here..."
              />
            </div>

            <div className="bg-[#f5f5f3] rounded-lg p-4">
              <p className="text-sm text-[#616161]">
                <strong>Tip:</strong> Use plain text or HTML for your newsletter content. The newsletter will be sent to all verified subscribers.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#eeeeee] overflow-hidden">
          {newsletters.length === 0 ? (
            <div className="p-12 text-center">
              <Mail className="mx-auto text-[#bdbdbd] mb-4" size={48} />
              <p className="text-[#757575] mb-4">No newsletters found</p>
              <button
                onClick={handleCreate}
                className="px-4 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
              >
                Create First Newsletter
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#fafafa] border-b border-[#eeeeee]">
                  <tr>
                    <th className="text-left p-4 text-sm font-semibold text-[#616161]">Subject</th>
                    <th className="text-left p-4 text-sm font-semibold text-[#616161]">Status</th>
                    <th className="text-left p-4 text-sm font-semibold text-[#616161]">Created</th>
                    <th className="text-left p-4 text-sm font-semibold text-[#616161]">Scheduled/Sent</th>
                    <th className="text-right p-4 text-sm font-semibold text-[#616161]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {newsletters.map((newsletter) => (
                    <tr key={newsletter._id} className="border-b border-[#eeeeee] hover:bg-[#fafafa]">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Mail size={16} className="text-[#616161]" />
                          <span className="font-medium text-[#111111]">{newsletter.subject}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        {newsletter.status === 'sent' ? (
                          <span className="flex items-center gap-1 text-xs text-green-600">
                            <CheckCircle size={12} /> Sent
                          </span>
                        ) : newsletter.status === 'scheduled' ? (
                          <span className="flex items-center gap-1 text-xs text-blue-600">
                            <Clock size={12} /> Scheduled
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-orange-600">
                            <AlertCircle size={12} /> Draft
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-sm text-[#757575]">
                        <div className="flex items-center gap-1">
                          <Calendar size={14} />
                          {new Date(newsletter.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="p-4 text-sm text-[#757575]">
                        {newsletter.sentAt ? (
                          <div className="flex items-center gap-1">
                            <Calendar size={14} />
                            {new Date(newsletter.sentAt).toLocaleDateString()}
                          </div>
                        ) : newsletter.scheduledAt ? (
                          <div className="flex items-center gap-1">
                            <Clock size={14} />
                            {new Date(newsletter.scheduledAt!).toLocaleDateString()}
                          </div>
                        ) : (
                          <span className="text-[#bdbdbd]">Not set</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {newsletter.status === 'draft' && (
                            <button
                              onClick={() => handleSend(newsletter._id!)}
                              disabled={sending}
                              className="flex items-center gap-1 px-3 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors disabled:opacity-50 text-sm"
                            >
                              <Send size={14} />
                              {sending ? 'Sending...' : 'Send'}
                            </button>
                          )}
                          <button
                            onClick={() => handleEdit(newsletter)}
                            className="p-2 hover:bg-[#f5f5f3] rounded-lg transition-colors"
                          >
                            <Edit size={16} className="text-[#616161]" />
                          </button>
                          <AnimatedDeleteButton onClick={() => handleDelete(newsletter._id!)} title="Delete newsletter" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
