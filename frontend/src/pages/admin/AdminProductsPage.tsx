import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import api from '../../services/api';
import { Category, Product } from '../../types';
import { useToast } from '../../context/ToastContext';
import { formatPrice, resolveMediaUrl } from '../../utils/format';

interface ProductFormState {
  category_id: number;
  name: string;
  sku: string;
  short_description: string;
  description: string;
  fabric: string;
  craft: string;
  occasion: string;
  original_price: string;
  price: string;
  stock_quantity: string;
  is_active: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_trending: boolean;
  images: string[];
}

const emptyForm = (catId = 1): ProductFormState => ({
  category_id: catId,
  name: '',
  sku: `V3-${Math.floor(100 + Math.random() * 900)}`,
  short_description: '',
  description: '',
  fabric: 'Pure Mulberry Silk',
  craft: 'Handloom Zari',
  occasion: 'Festive & Evening',
  original_price: '12000',
  price: '9990',
  stock_quantity: '10',
  is_active: true,
  is_featured: false,
  is_bestseller: false,
  is_new_arrival: true,
  is_trending: false,
  images: ['/images/obsidian-silk-saree.jpg'],
});

export const AdminProductsPage: React.FC = () => {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm());
  const [uploading, setUploading] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const loadData = async () => {
    const [pRes, cRes] = await Promise.all([
      api.get('/products', { params: { include_inactive: true, limit: 100 } }),
      api.get<Category[]>('/categories', { params: { include_inactive: true } }),
    ]);
    setProducts(pRes.data.items || []);
    setCategories(cRes.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm(categories[0]?.id || 1));
    setModalOpen(true);
  };

  const openEdit = async (p: Product) => {
    const { data } = await api.get<Product>(`/products/${p.id}`);
    setEditingId(data.id);
    setForm({
      category_id: data.category_id,
      name: data.name,
      sku: data.sku,
      short_description: data.short_description || '',
      description: data.description || data.short_description || '',
      fabric: data.fabric || '',
      craft: data.craft || '',
      occasion: data.occasion || '',
      original_price: String(data.original_price),
      price: String(data.price),
      stock_quantity: String(data.stock_quantity),
      is_active: data.is_active,
      is_featured: data.is_featured,
      is_bestseller: data.is_bestseller,
      is_new_arrival: data.is_new_arrival,
      is_trending: data.is_trending,
      images: data.images.map((i) => i.image_url),
    });
    setModalOpen(true);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((f) => ({ ...f, images: [...f.images, data.url] }));
      showToast(`Image uploaded (${data.provider})`);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      category_id: Number(form.category_id),
      name: form.name,
      sku: form.sku,
      short_description: form.short_description,
      description: form.description || form.short_description || form.name,
      fabric: form.fabric,
      craft: form.craft,
      occasion: form.occasion,
      original_price: Number(form.original_price),
      price: Number(form.price),
      stock_quantity: Number(form.stock_quantity),
      is_active: form.is_active,
      is_featured: form.is_featured,
      is_bestseller: form.is_bestseller,
      is_new_arrival: form.is_new_arrival,
      is_trending: form.is_trending,
      images: form.images.map((url, idx) => ({
        image_url: url,
        is_primary: idx === 0,
        display_order: idx,
      })),
    };
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated');
      } else {
        await api.post('/products', payload);
        showToast('Product created');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      await api.delete(`/products/${id}`);
      showToast('Product deleted', 'info');
      await loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#A68646]">Inventory</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#111111]">Product Management</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-5 py-2.5 bg-[#111111] text-white text-[11px] tracking-[0.18em] uppercase font-medium hover:bg-[#C8A96A] transition-colors inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E0D6] text-[10px] tracking-[0.16em] uppercase text-[#6E6A63] bg-[#FAF9F6]">
              <th className="py-3.5 px-4">Product</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Price</th>
              <th className="py-3.5 px-4">Stock</th>
              <th className="py-3.5 px-4">Flags</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-[#FAF9F6]">
                <td className="py-3 px-4 flex items-center gap-3 min-w-[240px]">
                  <img
                    src={resolveMediaUrl(p.primary_image)}
                    alt={p.name}
                    className="w-11 h-14 object-cover object-top bg-[#F2EFE9]"
                  />
                  <div>
                    <p className="font-serif text-base text-[#111111]">{p.name}</p>
                    <p className="text-[10px] text-[#6E6A63]">SKU: {p.sku}</p>
                  </div>
                </td>
                <td className="py-3 px-4 text-[#5C5852]">{p.category_name}</td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-[#111111]">{formatPrice(p.price)}</p>
                  {p.discount_percentage > 0 && (
                    <p className="text-[10px] text-[#A68646]">−{p.discount_percentage}%</p>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 text-[10px] font-medium border ${
                      p.stock_quantity > 5
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : p.stock_quantity > 0
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {p.stock_quantity} left
                  </span>
                </td>
                <td className="py-3 px-4 space-x-1 whitespace-nowrap">
                  {p.is_featured && <span className="bg-[#111111] text-[#C8A96A] text-[9px] px-1.5 py-0.5 uppercase">Featured</span>}
                  {p.is_bestseller && <span className="bg-[#C8A96A]/20 text-[#111111] text-[9px] px-1.5 py-0.5 uppercase">Best</span>}
                  {p.is_new_arrival && <span className="bg-stone-100 text-stone-700 text-[9px] px-1.5 py-0.5 uppercase">New</span>}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-1.5 text-[#5C5852] hover:text-[#111111]"
                    aria-label="Edit product"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 text-[#9A948A] hover:text-rose-700 ml-1"
                    aria-label="Delete product"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E0D6] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E0D6]">
              <h2 className="font-serif text-3xl text-[#111111]">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Product Name *</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Category *</label>
                  <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })} className="w-full border border-[#D9D2C5] px-3 py-2 bg-white">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">SKU *</label>
                  <input type="text" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Original Price (₹) *</label>
                  <input type="number" required min={1} value={form.original_price} onChange={(e) => setForm({ ...form, original_price: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Selling Price (₹) *</label>
                  <input type="number" required min={1} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Stock Qty *</label>
                  <input type="number" required min={0} value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Fabric</label>
                  <input type="text" value={form.fabric} onChange={(e) => setForm({ ...form, fabric: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
                </div>
              </div>

              <div>
                <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Short Description</label>
                <input type="text" value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
              </div>
              <div>
                <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63] mb-1">Full Description *</label>
                <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2" />
              </div>

              {/* Images */}
              <div className="space-y-2">
                <label className="block uppercase tracking-wider text-[10px] text-[#6E6A63]">Product Images</label>
                <div className="flex flex-wrap gap-2">
                  {form.images.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative w-16 h-20 border border-[#E5E0D6]">
                      <img src={resolveMediaUrl(url)} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <label className="px-3 py-2 border border-[#111111] cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#111111] hover:text-white transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading…' : 'Upload File'}
                    <input type="file" accept="image/*" onChange={handleUploadFile} className="hidden" />
                  </label>
                  <input
                    type="text"
                    placeholder="Or paste image URL"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    className="flex-1 min-w-[160px] border border-[#D9D2C5] px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrlInput.trim()) {
                        setForm((f) => ({ ...f, images: [...f.images, imageUrlInput.trim()] }));
                        setImageUrlInput('');
                      }
                    }}
                    className="px-3 py-2 border border-[#D9D2C5] hover:border-[#111111]"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-4 pt-2">
                {[
                  { key: 'is_active', label: 'Active' },
                  { key: 'is_featured', label: 'Featured' },
                  { key: 'is_bestseller', label: 'Best Seller' },
                  { key: 'is_new_arrival', label: 'New Arrival' },
                  { key: 'is_trending', label: 'Trending' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(form as any)[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="accent-[#111111]"
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E0D6]">
                <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2.5 border border-[#D9D2C5]">
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2.5 bg-[#111111] text-white uppercase tracking-[0.18em] text-[10px] hover:bg-[#C8A96A]">
                  {editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
