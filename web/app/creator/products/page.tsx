'use client';
import { useState, useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

export default function CreatorProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', price: 0, fileUrl: '', fileType: 'pdf', fileName: '', fileSizeBytes: 0, coverImage: '', category: 'other', tags: '' });
  const [saving, setSaving] = useState(false);

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers: any = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const load = () => {
    setLoading(true);
    fetch(`${API}/products/creator/mine`, { headers }).then(r => r.json()).then(setProducts).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const submit = async () => {
    setSaving(true);
    try {
      const body = { ...form, price: Number(form.price), tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) };
      const res = await fetch(`${API}/products`, { method: 'POST', headers, body: JSON.stringify(body) });
      if (res.ok) { setShowForm(false); setForm({ title: '', description: '', price: 0, fileUrl: '', fileType: 'pdf', fileName: '', fileSizeBytes: 0, coverImage: '', category: 'other', tags: '' }); load(); }
      else { const err = await res.json(); alert(err.error || 'Failed'); }
    } catch { alert('Failed to create product'); }
    setSaving(false);
  };

  const toggle = async (id: string, isActive: boolean) => {
    await fetch(`${API}/products/${id}`, { method: 'PUT', headers, body: JSON.stringify({ isActive: !isActive }) });
    load();
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">My Digital Products</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700">
          {showForm ? 'Cancel' : '+ New Product'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white border rounded-xl p-6 mb-8 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="border rounded-lg px-3 py-2 col-span-2" />
            <textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="border rounded-lg px-3 py-2 col-span-2 h-24" />
            <input type="number" placeholder="Price (₹)" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} className="border rounded-lg px-3 py-2" />
            <select value={form.fileType} onChange={e => setForm({ ...form, fileType: e.target.value })} className="border rounded-lg px-3 py-2">
              {['pdf', 'epub', 'zip', 'png', 'jpg', 'mp3', 'mp4', 'psd', 'ai', 'sketch', 'fig', 'xlsx', 'docx', 'pptx', 'csv'].map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
            </select>
            <input placeholder="File URL (Storage)" value={form.fileUrl} onChange={e => setForm({ ...form, fileUrl: e.target.value })} className="border rounded-lg px-3 py-2 col-span-2" />
            <input placeholder="File Name" value={form.fileName} onChange={e => setForm({ ...form, fileName: e.target.value })} className="border rounded-lg px-3 py-2" />
            <input placeholder="Cover Image URL" value={form.coverImage} onChange={e => setForm({ ...form, coverImage: e.target.value })} className="border rounded-lg px-3 py-2" />
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="border rounded-lg px-3 py-2">
              {['template', 'ebook', 'design', 'audio', 'video', 'other'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input placeholder="Tags (comma-separated)" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} className="border rounded-lg px-3 py-2" />
          </div>
          <button onClick={submit} disabled={saving} className="bg-amber-600 text-white px-6 py-2 rounded-lg hover:bg-amber-700 disabled:opacity-50">
            {saving ? 'Creating...' : 'Create Product'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-10 text-gray-400">No products yet. Create your first digital product!</div>
      ) : (
        <div className="space-y-4">
          {products.map((p: any) => (
            <div key={p.id} className="bg-white border rounded-xl p-4 flex items-center gap-4">
              <div className="w-16 h-16 bg-amber-50 rounded-lg flex items-center justify-center flex-shrink-0">
                {p.coverImage ? <img src={p.coverImage} alt="" className="w-full h-full object-cover rounded-lg" /> : <span className="text-2xl">📦</span>}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{p.title}</h3>
                <p className="text-sm text-gray-500">{(p.fileType || '').toUpperCase()} · {p.category} · ⬇ {p.downloadCount || 0}</p>
              </div>
              <span className="font-bold text-amber-700 whitespace-nowrap">{p.price === 0 ? 'Free' : `₹${p.price}`}</span>
              <button onClick={() => toggle(p.id, p.isActive)}
                className={`px-3 py-1 rounded text-sm ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {p.isActive ? 'Active' : 'Inactive'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}