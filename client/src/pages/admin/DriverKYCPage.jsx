import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  MapPin,
  Phone,
  Plus,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  Search,
} from 'lucide-react';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import EmptyState from '../../components/EmptyState';
import { useToast } from '../../components/Toast';

export default function DriverKYCPage() {
  const { showToast } = useToast();
  const [drivers, setDrivers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [portalPass, setPortalPass] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: 'Mumbai',
    aadhaarNumber: '',
    licenseNumber: '',
    rcNumber: '',
    vehicleType: '20FT Container',
    vehiclePlate: '',
  });

  async function loadDrivers() {
    setLoading(true);
    try {
      const list = await api.getDrivers(filter);
      setDrivers(list);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDrivers();
  }, [filter]);

  async function handleKyc(driver, status) {
    try {
      await api.updateDriverKyc(driver._id, {
        status,
        rejectionReason: status === 'rejected' ? rejectReason || 'Document verification failed' : '',
      });
      showToast(`${driver.name} marked as ${status.toUpperCase()}`);
      setSelected(null);
      setRejectReason('');
      loadDrivers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleGps(driver) {
    try {
      await api.updateDriver(driver._id, { gpsLive: !driver.gpsLive });
      showToast(`Live GPS ${!driver.gpsLive ? 'enabled' : 'paused'} for ${driver.name}`);
      loadDrivers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleSetPassword() {
    if (!selected || portalPass.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }
    try {
      await api.setDriverPassword(selected._id, portalPass);
      showToast(`Driver portal password updated for ${selected.name}`);
      setPortalPass('');
      loadDrivers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDelete(driver) {
    try {
      await api.deleteDriver(driver._id);
      showToast(`Removed driver ${driver.name}`);
      loadDrivers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await api.createDriver(form);
      showToast('Driver profile added to KYC queue');
      setAddOpen(false);
      setForm({
        name: '',
        phone: '',
        email: '',
        city: 'Mumbai',
        aadhaarNumber: '',
        licenseNumber: '',
        rcNumber: '',
        vehicleType: '20FT Container',
        vehiclePlate: '',
      });
      loadDrivers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const filtered = drivers.filter((d) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.vehiclePlate.toLowerCase().includes(q) ||
      d.city.toLowerCase().includes(q) ||
      d.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`btn-press px-4 py-2 rounded-xl text-xs font-bold capitalize ${
                filter === tab
                  ? 'bg-brand-gradient text-white shadow-md shadow-brand'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-none">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter name, plate, city..."
              className="w-full sm:w-56 h-10 pl-9 pr-3 input-friendly text-xs"
            />
          </div>
          <RippleButton
            onClick={() => setAddOpen(true)}
            className="btn-shine px-4 py-2.5 rounded-xl bg-[#0f172a] hover:bg-slate-800 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Driver KYC
          </RippleButton>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card overflow-hidden animate-fade-in-up stagger-1">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Driver</th>
                <th className="px-5 py-4">Aadhaar / DL / RC</th>
                <th className="px-5 py-4">Vehicle</th>
                <th className="px-5 py-4">Live GPS</th>
                <th className="px-5 py-4">KYC Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-6 space-y-3">
                    <div className="h-12 rounded-xl skeleton-shimmer" />
                    <div className="h-12 rounded-xl skeleton-shimmer" />
                    <div className="h-12 rounded-xl skeleton-shimmer" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={ShieldCheck}
                      title="No driver profiles found"
                      description="Try switching the status tab or clearing your search filter."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d._id} className="table-row-hover group">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900 group-hover:text-brand transition-colors">
                        {d.name}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {d.phone} • {d.city}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600 space-y-0.5">
                      <p>
                        <strong className="text-slate-800">Aadhaar:</strong> {d.aadhaarNumber}
                      </p>
                      <p>
                        <strong className="text-slate-800">DL:</strong> {d.licenseNumber}
                      </p>
                      <p>
                        <strong className="text-slate-800">RC:</strong> {d.rcNumber}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-xs font-extrabold text-slate-800">{d.vehiclePlate}</p>
                      <p className="text-xs text-slate-500">{d.vehicleType}</p>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => toggleGps(d)}
                        className={`btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border ${
                          d.gpsLive
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {d.gpsLive ? (
                          <span className="pulse-dot text-emerald-500" />
                        ) : (
                          <MapPin className="w-3 h-3" />
                        )}
                        {d.gpsLive ? 'Live Sharing' : 'Offline'}
                      </button>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-[165px] truncate">
                        {d.currentLocation}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold capitalize border ${
                          d.kycStatus === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : d.kycStatus === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {d.kycStatus === 'approved' ? (
                          <ShieldCheck className="w-3 h-3" />
                        ) : (
                          <ShieldAlert className="w-3 h-3" />
                        )}
                        {d.kycStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelected(d)}
                          className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-soft text-brand hover-brand-gradient text-xs font-bold"
                          title="Inspect Aadhaar, DL & RC before approving"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {d.kycStatus === 'pending' ? 'Review Docs' : 'Inspect'}
                        </button>
                        <button
                          onClick={() => handleDelete(d)}
                          className="action-icon-btn bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                          title="Delete Driver"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Document Modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={`KYC Inspection — ${selected?.name || ''}`}
        subtitle="Verify Aadhaar card, Driving License, and Vehicle Registration Certificate (RC)"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Aadhaar Number', val: selected.aadhaarNumber },
                { label: 'Driving License', val: selected.licenseNumber },
                { label: 'Vehicle RC Number', val: selected.rcNumber },
                { label: 'Registered Truck', val: `${selected.vehiclePlate} (${selected.vehicleType})` },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-brand-soft transition-colors"
                >
                  <p className="text-slate-500">{item.label}</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">{item.val}</p>
                </div>
              ))}
            </div>

            {selected.documents &&
              (selected.documents.aadhaarFileName ||
                selected.documents.licenseFileName ||
                selected.documents.rcFileName) && (
                <div>
                  <p className="text-xs font-extrabold text-slate-700 mb-2">Uploaded Documents</p>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {[
                      { label: 'Aadhaar Card', name: selected.documents.aadhaarFileName, img: selected.documents.aadhaarPreview },
                      { label: 'Driving License', name: selected.documents.licenseFileName, img: selected.documents.licensePreview },
                      { label: 'Vehicle RC', name: selected.documents.rcFileName, img: selected.documents.rcPreview },
                    ]
                      .filter((doc) => doc.name)
                      .map((doc) => (
                        <div key={doc.label} className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                          {doc.img && (
                            <a href={doc.img} target="_blank" rel="noreferrer" title="Open full image">
                              <img
                                src={doc.img}
                                alt={doc.label}
                                className="w-full h-24 object-cover rounded-xl mb-2 hover:opacity-90 transition-opacity"
                              />
                            </a>
                          )}
                          <p className="font-bold text-slate-800">{doc.label}</p>
                          <p className="text-[11px] text-slate-500 truncate">{doc.name}</p>
                        </div>
                      ))}
                  </div>
                </div>
              )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Rejection Reason (if rejecting)
              </label>
              <input
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Blurry RC scan or expired permit"
                className="w-full h-10 px-3 input-friendly"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-brand-soft border border-brand-soft space-y-2">
              <p className="text-xs font-extrabold text-slate-800">
                Driver Portal Login Password ({selected.hasPortalPassword ? 'Set' : 'Not set yet'})
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={portalPass}
                  onChange={(e) => setPortalPass(e.target.value)}
                  placeholder="Min 6 characters to set/reset"
                  className="flex-1 h-9 px-3 input-friendly text-xs"
                />
                <button
                  type="button"
                  onClick={handleSetPassword}
                  className="btn-press px-3.5 h-9 rounded-xl bg-brand-gradient text-white text-xs font-bold"
                >
                  Save Password
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <RippleButton
                onClick={() => handleKyc(selected, 'rejected')}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                <XCircle className="w-4 h-4" />
                Reject Profile
              </RippleButton>
              <RippleButton
                onClick={() => handleKyc(selected, 'approved')}
                className="btn-shine px-5 py-2.5 rounded-xl bg-[#0f764a] hover:bg-[#0b5f3b] text-white text-xs font-bold shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve Driver KYC
              </RippleButton>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Driver Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Driver KYC Profile"
        subtitle="Driver will enter the Pending verification queue automatically."
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Phone Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-10 px-3 input-friendly" />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Aadhaar (XXXX-XXXX-1234) *" value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Driving License No. *" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="RC Number *" value={form.rcNumber} onChange={(e) => setForm({ ...form, rcNumber: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Vehicle Plate (MH 04 AB 1234) *" value={form.vehiclePlate} onChange={(e) => setForm({ ...form, vehiclePlate: e.target.value })} className="h-10 px-3 input-friendly" />
            <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="h-10 px-3 input-friendly">
              <option>14FT Open Body</option>
              <option>17FT Closed Truck</option>
              <option>20FT Container</option>
              <option>32FT Multi-Axle</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">
              Cancel
            </button>
            <RippleButton type="submit" className="btn-shine px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-bold shadow-sm">
              Save Driver Profile
            </RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
