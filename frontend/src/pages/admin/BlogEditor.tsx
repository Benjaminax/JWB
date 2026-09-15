import React, { useState, useEffect } from "react";
import { Save, Plus, Edit, ArrowUp, Eye, EyeOff, FileText, Calendar, User, Tag, Folder, Globe, Lock } from "lucide-react";
import { AnimatedDeleteButton } from "../../components/AnimatedDeleteButton";
import { api } from "../../lib/api";

interface BlogEditorProps {
  onBack: () => void;
}

interface BlogPost {
  _id?: string;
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
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export function BlogEditor({ onBack }: BlogEditorProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');

  useEffect(() => {
    loadPosts();
  }, [filter]);

  const loadPosts = async () => {
    try {
      const params = new URLSearchParams();
      if (filter === 'published') params.append('published', 'true');
      if (filter === 'draft') params.append('published', 'false');
      
      const response = await api.get(`/admin/blog?${params.toString()}`);
      console.log('Loaded blog posts:', response);
      setPosts(response.posts);
    } catch (error) {
      console.error('Failed to load blog posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editingPost) return;
    
    setSaving(true);
    try {
      if (editingPost._id) {
        await api.put(`/admin/blog/${editingPost._id}`, editingPost);
      } else {
        await api.post('/admin/blog', editingPost);
      }
      
      loadPosts();
      setEditingPost(null);
      alert('Blog post saved successfully!');
    } catch (error: any) {
      console.error('Failed to save blog post:', error);
      alert(error.response?.data?.message || 'Failed to save blog post. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this blog post?')) return;
    
    try {
      await api.delete(`/admin/blog/${id}`);
      loadPosts();
      alert('Blog post deleted successfully!');
    } catch (error) {
      console.error('Failed to delete blog post:', error);
      alert('Failed to delete blog post. Please try again.');
    }
  };

  const handleEdit = (post: BlogPost) => {
    setEditingPost({ ...post });
  };

  const handleCreate = () => {
    setEditingPost({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      author: '',
      authorEmail: '',
      tags: [],
      category: 'General',
      published: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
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
              Blog Management
            </h2>
            <p className="text-sm text-[#757575]">Create and manage blog posts and latest updates</p>
          </div>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
        >
          <Plus size={16} />
          New Post
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg transition-colors ${
            filter === 'all' ? 'bg-black text-white' : 'bg-white text-[#616161] hover:bg-[#fafafa]'
          }`}
        >
          All Posts
        </button>
        <button
          onClick={() => setFilter('published')}
          className={`px-4 py-2 rounded-lg transition-colors ${
            filter === 'published' ? 'bg-black text-white' : 'bg-white text-[#616161] hover:bg-[#fafafa]'
          }`}
        >
          Published
        </button>
        <button
          onClick={() => setFilter('draft')}
          className={`px-4 py-2 rounded-lg transition-colors ${
            filter === 'draft' ? 'bg-black text-white' : 'bg-white text-[#616161] hover:bg-[#fafafa]'
          }`}
        >
          Drafts
        </button>
      </div>

      {/* Posts List */}
      {editingPost ? (
        <div className="bg-white rounded-2xl border border-[#eeeeee] p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-[#111111]">
              {editingPost._id ? 'Edit Post' : 'New Post'}
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setPreviewMode(!previewMode)}
                className="flex items-center gap-2 px-3 py-2 border border-[#e0e0e0] rounded-lg hover:bg-[#fafafa] transition-colors"
              >
                {previewMode ? <EyeOff size={16} /> : <Eye size={16} />}
                {previewMode ? 'Edit' : 'Preview'}
              </button>
              <button
                onClick={() => setEditingPost(null)}
                className="px-4 py-2 border border-[#e0e0e0] rounded-lg hover:bg-[#fafafa] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>

          {previewMode ? (
            <div className="space-y-6">
              <div className="border-b border-[#eeeeee] pb-6">
                <h1 className="text-4xl font-black text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>
                  {editingPost.title}
                </h1>
                <div className="flex items-center gap-4 text-sm text-[#616161] mb-4">
                  <div className="flex items-center gap-2">
                    <User size={16} />
                    <span>{editingPost.author}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} />
                    <span>{editingPost.publishedAt ? new Date(editingPost.publishedAt).toLocaleDateString() : 'Draft'}</span>
                  </div>
                  {editingPost.published ? (
                    <div className="flex items-center gap-2">
                      <Globe size={16} />
                      <span className="text-green-600">Published</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Lock size={16} />
                      <span className="text-orange-600">Draft</span>
                    </div>
                  )}
                </div>
                {editingPost.tags.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {editingPost.tags.map((tag, i) => (
                      <span key={i} className="text-xs bg-[#f5f5f3] text-[#616161] px-2 py-1 rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {editingPost.coverImage && (
                <img src={editingPost.coverImage} alt="Cover" className="w-full h-64 object-cover rounded-lg" />
              )}
              <p className="text-lg text-[#616161] italic border-l-4 border-black pl-4">
                {editingPost.excerpt}
              </p>
              <div className="prose prose-lg max-w-none">
                <div dangerouslySetInnerHTML={{ __html: editingPost.content }} />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#333] mb-2">Title *</label>
                  <input
                    type="text"
                    value={editingPost.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setEditingPost({ ...editingPost, title, slug: editingPost.slug || generateSlug(title) });
                    }}
                    className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="Post title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#333] mb-2">Slug *</label>
                  <input
                    type="text"
                    value={editingPost.slug}
                    onChange={(e) => setEditingPost({ ...editingPost, slug: e.target.value })}
                    className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="url-friendly-slug"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#333] mb-2">Author *</label>
                  <input
                    type="text"
                    value={editingPost.author}
                    onChange={(e) => setEditingPost({ ...editingPost, author: e.target.value })}
                    className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="Author name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#333] mb-2">Author Email *</label>
                  <input
                    type="email"
                    value={editingPost.authorEmail}
                    onChange={(e) => setEditingPost({ ...editingPost, authorEmail: e.target.value })}
                    className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="author@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#333] mb-2">Category *</label>
                  <select
                    value={editingPost.category}
                    onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })}
                    className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="General">General</option>
                    <option value="Product Updates">Product Updates</option>
                    <option value="Company News">Company News</option>
                    <option value="Tutorials">Tutorials</option>
                    <option value="Case Studies">Case Studies</option>
                    <option value="Industry Insights">Industry Insights</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#333] mb-2">Status</label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPost.published}
                      onChange={(e) => setEditingPost({ ...editingPost, published: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-[#616161]">Published</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Cover Image URL</label>
                <input
                  type="text"
                  value={editingPost.coverImage || ''}
                  onChange={(e) => setEditingPost({ ...editingPost, coverImage: e.target.value })}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Excerpt *</label>
                <textarea
                  value={editingPost.excerpt}
                  onChange={(e) => setEditingPost({ ...editingPost, excerpt: e.target.value })}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  rows={3}
                  placeholder="Brief summary of the post"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Tags</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {editingPost.tags.map((tag, i) => (
                    <span key={i} className="flex items-center gap-1 bg-[#f5f5f3] text-[#616161] px-3 py-1 rounded-full text-sm">
                      <Tag size={12} />
                      {tag}
                      <button
                        onClick={() => setEditingPost({ ...editingPost, tags: editingPost.tags.filter((_, ti) => ti !== i) })}
                        className="ml-1 hover:text-red-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Add tag and press Enter"
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      const newTag = e.currentTarget.value.trim();
                      if (newTag && !editingPost.tags.includes(newTag)) {
                        setEditingPost({ ...editingPost, tags: [...editingPost.tags, newTag] });
                      }
                      e.currentTarget.value = '';
                    }
                  }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#333] mb-2">Content * (HTML supported)</label>
                <textarea
                  value={editingPost.content}
                  onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
                  className="w-full px-4 py-2 border border-[#e0e0e0] rounded-lg focus:outline-none focus:ring-2 focus:ring-black font-mono text-sm"
                  rows={15}
                  placeholder="Write your blog post content here. HTML tags are supported."
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#eeeeee] overflow-hidden">
          {posts.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="mx-auto text-[#bdbdbd] mb-4" size={48} />
              <p className="text-[#757575] mb-4">No blog posts found</p>
              <button
                onClick={handleCreate}
                className="px-4 py-2 bg-black text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
              >
                Create First Post
              </button>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-[#fafafa] border-b border-[#eeeeee]">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-[#616161]">Title</th>
                  <th className="text-left p-4 text-sm font-semibold text-[#616161]">Author</th>
                  <th className="text-left p-4 text-sm font-semibold text-[#616161]">Category</th>
                  <th className="text-left p-4 text-sm font-semibold text-[#616161]">Status</th>
                  <th className="text-left p-4 text-sm font-semibold text-[#616161]">Date</th>
                  <th className="text-right p-4 text-sm font-semibold text-[#616161]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post._id} className="border-b border-[#eeeeee] hover:bg-[#fafafa]">
                    <td className="p-4">
                      <div>
                        <span className="font-medium text-[#111111]">{post.title}</span>
                        <p className="text-xs text-[#757575] mt-1">/{post.slug}</p>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-[#616161]">{post.author}</td>
                    <td className="p-4">
                      <span className="text-xs bg-[#f5f5f3] text-[#616161] px-2 py-1 rounded">
                        {post.category}
                      </span>
                    </td>
                    <td className="p-4">
                      {post.published ? (
                        <span className="flex items-center gap-1 text-xs text-green-600">
                          <Globe size={12} /> Published
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-orange-600">
                          <Lock size={12} /> Draft
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-[#757575]">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(post)}
                          className="p-2 hover:bg-[#f5f5f3] rounded-lg transition-colors"
                        >
                          <Edit size={16} className="text-[#616161]" />
                        </button>
                        <AnimatedDeleteButton onClick={() => handleDelete(post._id!)} title="Delete blog post" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
