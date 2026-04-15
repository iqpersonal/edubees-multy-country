'use client';
import { useState, useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
const categories = ['all', 'template', 'ebook', 'design', 'audio', 'video', 'other'];

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');

  useEffect(() => {
    setLoading(true);
    const url = category === 'all' ? `${API}/products` : `${API}/products?category=${category}`;
    fetch(url).then(r => r.json()).then(setProducts).catch(() => {}).finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Digital Products</h1>
        <div className="flex gap-2">
          {categories.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`px-3 py-1 rounded-full text-sm capitalize ${category === c ? 'bg-amber-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-500">Loading...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">No products found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((p: any) => (
            <a key={p.id} href={`/products/${p.id}`}
              className="bg-white rounded-xl shadow-sm border hover:shadow-md transition overflow-hidden">
              <div className="h-40 bg-amber-50 flex items-center justify-center">
                {p.coverImage ? (
                  <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-5xl">📦</span>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-sm line-clamp-2 mb-2">{p.title}</h3>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-700">
                    {p.price === 0 ? 'Free' : `₹${p.price}`}
                  </span>
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    ⬇ {p.downloadCount || 0}
                  </span>
                </div>
                <div className="mt-2 flex gap-1 flex-wrap">
                  <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{(p.fileType || '').toUpperCase()}</span>
                  {p.category && <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded">{p.category}</span>}
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}