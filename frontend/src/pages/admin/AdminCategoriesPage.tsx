import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api from '../../services/api';
import { Category } from '../../types';
import { useToast } from '../../context/ToastContext';
import { resolveMediaUrl } from '../../utils/format';

export const AdminCategoriesPage: React.FC = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({ name: '', description: '', image_url: '/images/obsidian-silk-saree.jpg', is_featured: true });

  const load = async () => {
    const { data } = await api.get<Category[]>('/categories', { params: { include_inactive: true } });
    setCategories(data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/categories', form);
      showToast('Category added');
      setForm({ name: '', description: '', image_url: '/images/obsidian-silk-saree.jpg', is_featured: true });
      await load();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/categories/${id}`);
      showToast('Category deleted', 'info');
      await load();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#A68646]">Taxonomy</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#111111]">Categories</h1>
      </div>

      <form onSubmit={handleCreate} className="bg-white border border-[#E5E0D6] p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1">Name *</label>
          <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1">Description</label>
          <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] mb-1">Image URL</label>
          <input type="text" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full border border-[#D9D2C5] px-3 py-2 text-xs" />
        </div>
        <button type="submit" className="py-2.5 bg-[#111111] text-white text-[10px] tracking-[0.2em] uppercase hover:bg-[#C8A96A]">
          Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white border border-[#E5E0D6] p-4 flex items-center gap-4">
            <img src={resolveMediaUrl(cat.image_url)} alt={cat.name} className="w-16 h-20 object-cover bg-[#F2EFE9]" />
            <div className="flex-1 min-w-0">
              <p className="font-serif text-xl text-[#111111] truncate">{cat.name}</p>
              <p className="text-[11px] text-[#6E6A63]">{cat.product_count} products · /{cat.slug}</p>
            </div>
            <button type="button" onClick={() => handleDelete(cat.id)} className="text-[#9A948A] hover:text-rose-700 p-2">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
