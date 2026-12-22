import React, { useEffect, useState } from 'react';
import { Megaphone, Plus, Trash2, Eye, MousePointerClick } from 'lucide-react';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import { useToast } from '../../components/Toast';

export default function BannersPage() {
  const { showToast } = useToast();
  const [banners, setBanners] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    placement: 'Home Hero',
    imageUrl: '/images/hero-fleet.jpg',
    ctaLabel: 'Book Now',
    ctaUrl: '/#book-load',
  });

  async function load() {
    setBanners(await api.getBanners());
  }

  useEffect(() => {
    load().catch((e) => showToast(e.message, 'error'));
  }, []);

  async function toggleActive(b) {
    await api.updateBanner(b._id, { active: !b.active });
    showToast(`Banner "${b.title}" ${!b.active ? 'activated' : 'paused'}`);
    load();
  }

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await api.createBanner({ ...form, active: true });
      showToast('Advertise banner published');
      setOpen(false);
      setForm({
        title: '',
        subtitle: '',
        placement: 'Home Hero',
        imageUrl: '/images/hero-fleet.jpg',
        ctaLabel: 'Book Now',
        ctaUrl: '/#book-load',
      });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function remove(b) {
    await api.deleteBanner(b._id);
    showToast('Banner deleted');
    load();
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Promotional &amp; Advertise Banners</h2>
            <p className="text-xs text-slate-500">Active Home Hero banners sync directly to the live K3 Rides website.</p>
          </div>
        </div>
        <RippleButton
          onClick={() => setOpen(true)}
          className="btn-shine px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-bold hover:bg-[#1644b0] shadow-md shadow-brand"
        >
          <Plus className="w-4 h-4" /> Create Banner
        </RippleButton>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {banners.map((b, i) => (
          <div
            key={b._id}
            style={{ animationDelay: `${i * 60}ms` }}
            className="group card-interactive hover:border-brand-soft overflow-hidden flex flex-col animate-fade-in-up"
          >
            <div className="relative h-44 overflow-hidden bg-slate-100">
              <img
                src={b.imageUrl}
                alt={b.title}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-transparent to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[10.5px] font-bold backdrop-blur-sm">
                  {b.placement}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold backdrop-blur-sm inline-flex items-center gap-1.5 ${
                    b.active ? 'bg-emerald-600/90 text-white' : 'bg-slate-600/85 text-white'
                  }`}
                >
                  {b.active && <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 animate-pulse" />}
                  {b.active ? 'Active' : 'Paused'}
                </span>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 leading-snug">{b.title}</h3>
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{b.subtitle}</p>
                <div className="flex items-center gap-4 mt-4 text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    {(b.impressions || 0).toLocaleString('en-IN')} views
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MousePointerClick className="w-3.5 h-3.5 text-slate-400" />
                    {(b.clicks || 0).toLocaleString('en-IN')} clicks
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
                <button
                  onClick={() => toggleActive(b)}
                  className={`btn-press px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                    b.active
                      ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white'
                  }`}
                >
                  {b.active ? 'Pause Banner' : 'Activate'}
                </button>
                <button
                  onClick={() => remove(b)}
                  className="action-icon-btn bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Advertise Banner">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <input required placeholder="Headline Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          <textarea rows={2} placeholder="Short promotional subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="w-full p-3 input-friendly" />
          <div className="grid sm:grid-cols-2 gap-3">
            <select value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })} className="h-10 px-3 input-friendly">
              <option>Home Hero</option>
              <option>Sidebar Promo</option>
              <option>Driver App</option>
              <option>Shipper Portal</option>
            </select>
            <select value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="h-10 px-3 input-friendly">
              <option value="/images/hero-fleet.jpg">Highway Fleet Sunrise</option>
              <option value="/images/sidebar-truck.jpg">Blue Cargo Expressway Truck</option>
            </select>
            <input placeholder="Button Label" value={form.ctaLabel} onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })} className="h-10 px-3 input-friendly" />
            <input placeholder="Target URL" value={form.ctaUrl} onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })} className="h-10 px-3 input-friendly" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <RippleButton type="submit" className="btn-shine px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-bold">Publish Banner</RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
