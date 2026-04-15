'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  useEffect(() => {
    const headers: any = token ? { Authorization: `Bearer ${token}` } : {};
    fetch(`${API}/products/${id}`, { headers })
      .then(r => r.json()).then(setProduct).catch(() => {}).finally(() => setLoading(false));
  }, [id, token]);

  const purchase = async () => {
    setPurchasing(true);
    try {
      const res = await fetch(`${API}/products/${id}/purchase`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (res.ok || res.status === 409) {
        alert(res.ok ? 'Purchase successful!' : 'Already purchased');
        window.location.reload();
      } else {
        const err = await res.json();
        alert(err.error || 'Purchase failed');
      }
    } catch { alert('Purchase failed'); }
    setPurchasing(false);
  };

  const download = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`${API}/products/${id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.downloadUrl) window.open(data.downloadUrl, '_blank');
      } else alert('Download failed');
    } catch { alert('Download failed'); }
    setDownloading(false);
  };

  if (loading) return <div className="text-center py-20">Loading...</div>;
  if (!product) return <div className="text-center py-20">Product not found</div>;

  const purchased = product.purchased;
  const isFree = product.price === 0;

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Hero */}
      <div className="rounded-2xl overflow-hidden bg-amber-50 h-64 flex items-center justify-center mb-8">
        {product.coverImage ? (
          <img src={product.coverImage} alt={product.title} className="w-full h-full object-cover" />
        ) : (
          <span className="text-7xl">📦</span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left: Details */}
        <div className="md:col-span-2 space-y-6">
          <h1 className="text-3xl font-bold">{product.title}</h1>
          <p className="text-gray-500">by {product.creatorName || 'Creator'}</p>

          {product.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.tags.map((t: string) => (
                <span key={t} className="bg-gray-100 text-xs px-2 py-1 rounded">{t}</span>
              ))}
            </div>
          )}

          <div>
            <h2 className="text-lg font-semibold mb-2">Description</h2>
            <p className="text-gray-600 whitespace-pre-line leading-relaxed">{product.description}</p>
          </div>
        </div>

        {/* Right: Purchase card */}
        <div className="bg-white border rounded-xl p-6 shadow-sm h-fit sticky top-24 space-y-4">
          <div className="text-center">
            <span className="text-3xl font-bold text-amber-700">
              {isFree ? 'Free' : `₹${product.price}`}
            </span>
          </div>

          {/* File info */}
          <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
            <div className="flex justify-between"><span>Type</span><span className="font-medium">{(product.fileType || '').toUpperCase()}</span></div>
            {product.fileSizeBytes > 0 && (
              <div className="flex justify-between"><span>Size</span><span className="font-medium">{(product.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB</span></div>
            )}
            <div className="flex justify-between"><span>Downloads</span><span className="font-medium">{product.downloadCount || 0}</span></div>
            {product.category && (
              <div className="flex justify-between"><span>Category</span><span className="font-medium capitalize">{product.category}</span></div>
            )}
          </div>

          {purchased ? (
            <button onClick={download} disabled={downloading}
              className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50">
              {downloading ? 'Preparing...' : `Download ${(product.fileType || '').toUpperCase()}`}
            </button>
          ) : (
            <button onClick={purchase} disabled={purchasing || !token}
              className="w-full bg-amber-600 text-white py-3 rounded-lg font-semibold hover:bg-amber-700 disabled:opacity-50">
              {!token ? 'Login to Purchase' : purchasing ? 'Processing...' : isFree ? 'Get for Free' : `Buy for ₹${product.price}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}