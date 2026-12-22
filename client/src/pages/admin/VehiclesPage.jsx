import React, { useEffect, useState } from 'react';
import { Truck, Plus, CheckCircle2, Trash2, ShieldCheck, Eye, XCircle } from 'lucide-react';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import { useToast } from '../../components/Toast';

export default function VehiclesPage() {
  const { showToast } = useToast();
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [inspectVehicle, setInspectVehicle] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    plateNumber: '',
    type: '20FT Container',
    model: '',
    capacityTons: '18',
    ownerName: '',
    rcNumber: '',
    insuranceValidTill: '2027-12-31',
    assignedDriver: 'Unassigned',
  });

  async function load() {
    const [vehList, drvList] = await Promise.all([api.getVehicles(), api.getDrivers('all')]);
    setVehicles(vehList);
    setDrivers(drvList);
  }

  useEffect(() => {
    load().catch((e) => showToast(e.message, 'error'));
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await api.createVehicle(form);
      showToast('Vehicle registered to K3 fleet');
      setOpen(false);
      setForm({
        plateNumber: '',
        type: '20FT Container',
        model: '',
        capacityTons: '18',
        ownerName: '',
        rcNumber: '',
        insuranceValidTill: '2027-12-31',
        assignedDriver: 'Unassigned',
      });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function updateRcStatus(v, rcStatus) {
    await api.updateVehicle(v._id, { rcStatus });
    showToast(`RC ${rcStatus} for ${v.plateNumber}`);
    setInspectVehicle(null);
    load();
  }

  function findMatchingDriver(v) {
    if (!v) return null;
    const plate = String(v.plateNumber || '').trim().toUpperCase();
    return (
      drivers.find((d) => String(d.vehiclePlate || '').trim().toUpperCase() === plate) ||
      drivers.find((d) => String(d.name || '').toLowerCase() === String(v.assignedDriver || '').toLowerCase()) ||
      null
    );
  }

  async function cycleStatus(v) {
    const next = v.status === 'available' ? 'on_trip' : v.status === 'on_trip' ? 'maintenance' : 'available';
    await api.updateVehicle(v._id, { status: next });
    showToast(`${v.plateNumber} status → ${next.replace('_', ' ')}`);
    load();
  }

  async function remove(v) {
    await api.deleteVehicle(v._id);
    showToast(`Deleted ${v.plateNumber}`);
    load();
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Registered Commercial Fleet</h2>
          <p className="text-xs text-slate-500">{vehicles.length} vehicles tracked across the K3 Rides network</p>
        </div>
        <RippleButton
          onClick={() => setOpen(true)}
          className="btn-shine px-4 py-2.5 rounded-xl bg-brand-gradient shadow-brand text-white text-xs font-bold shadow-md shadow-brand"
        >
          <Plus className="w-4 h-4" />
          Register Vehicle
        </RippleButton>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {vehicles.map((v, i) => (
          <div
            key={v._id}
            style={{ animationDelay: `${i * 55}ms` }}
            className="group card-interactive hover:border-brand-soft p-5 flex flex-col justify-between gap-4 animate-fade-in-up"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[var(--brand)] to-[var(--brand-end)] text-white flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900">{v.plateNumber}</h3>
                    <p className="text-xs text-slate-500">{v.model}</p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                    v.status === 'available'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : v.status === 'on_trip'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {v.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-4 text-xs bg-slate-50/90 rounded-2xl p-3.5 border border-slate-100">
                <div>
                  <span className="text-slate-400">Body Type</span>
                  <p className="font-bold text-slate-800">{v.type}</p>
                </div>
                <div>
                  <span className="text-slate-400">Capacity</span>
                  <p className="font-bold text-slate-800">{v.capacityTons} Tons</p>
                </div>
                <div>
                  <span className="text-slate-400">RC Number</span>
                  <p className="font-bold text-slate-800">{v.rcNumber}</p>
                </div>
                <div>
                  <span className="text-slate-400">Insurance Till</span>
                  <p className="font-bold text-slate-800">{v.insuranceValidTill}</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3">
                Driver: <strong className="text-slate-800">{v.assignedDriver}</strong> • Owner: {v.ownerName}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
              {v.rcStatus === 'verified' ? (
                <button
                  onClick={() => setInspectVehicle(v)}
                  className="btn-press inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                >
                  <ShieldCheck className="w-4 h-4" /> RC Verified (View)
                </button>
              ) : (
                <button
                  onClick={() => setInspectVehicle(v)}
                  className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover-brand-gradient hover:border-transparent"
                >
                  <Eye className="w-3.5 h-3.5" /> Inspect &amp; Verify RC
                </button>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => cycleStatus(v)}
                  className="btn-press px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-brand text-xs font-bold text-slate-700"
                >
                  Switch Status
                </button>
                <button
                  onClick={() => remove(v)}
                  className="action-icon-btn bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                  title="Remove vehicle"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Inspect RC & Aadhaar Modal before verifying */}
      <Modal
        open={!!inspectVehicle}
        onClose={() => setInspectVehicle(null)}
        title={`RC & Document Inspection — ${inspectVehicle?.plateNumber || ''}`}
        subtitle="Review RC, Aadhaar, and Driving License details before approving"
      >
        {inspectVehicle && (() => {
          const matchedDriver = findMatchingDriver(inspectVehicle);
          return (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Vehicle RC Number</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">{inspectVehicle.rcNumber}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Owner / Assigned Driver</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {inspectVehicle.ownerName} ({inspectVehicle.assignedDriver})
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Driver Aadhaar Number</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {matchedDriver?.aadhaarNumber || 'No linked driver'}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Driving License</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {matchedDriver?.licenseNumber || 'No linked driver'}
                  </p>
                </div>
              </div>

              {matchedDriver?.documents &&
              (matchedDriver.documents.rcFileName ||
                matchedDriver.documents.aadhaarFileName ||
                matchedDriver.documents.licenseFileName) ? (
                <div>
                  <p className="text-xs font-extrabold text-slate-700 mb-2">Uploaded Documents</p>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {[
                      { label: 'Vehicle RC', name: matchedDriver.documents.rcFileName, img: matchedDriver.documents.rcPreview },
                      { label: 'Aadhaar Card', name: matchedDriver.documents.aadhaarFileName, img: matchedDriver.documents.aadhaarPreview },
                      { label: 'Driving License', name: matchedDriver.documents.licenseFileName, img: matchedDriver.documents.licensePreview },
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
              ) : (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  No scanned document images attached for this vehicle yet — verify RC number{' '}
                  <strong>{inspectVehicle.rcNumber}</strong> above before approving.
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <RippleButton
                  onClick={() => updateRcStatus(inspectVehicle, 'rejected')}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  <XCircle className="w-4 h-4" /> Reject RC
                </RippleButton>
                <RippleButton
                  onClick={() => updateRcStatus(inspectVehicle, 'verified')}
                  className="btn-shine px-5 py-2.5 rounded-xl bg-[#0f764a] hover:bg-[#0b5f3b] text-white text-xs font-bold shadow-md"
                >
                  <CheckCircle2 className="w-4 h-4" /> Verify RC
                </RippleButton>
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title="Register Fleet Vehicle">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="Plate Number (MH 12 AB 9090)" value={form.plateNumber} onChange={(e) => setForm({ ...form, plateNumber: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Model (Tata Prima / Eicher)" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="h-10 px-3 input-friendly" />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="h-10 px-3 input-friendly">
              <option>14FT Open Body</option>
              <option>17FT Closed Truck</option>
              <option>20FT Container</option>
              <option>32FT Multi-Axle</option>
            </select>
            <input type="number" placeholder="Capacity (Tons)" value={form.capacityTons} onChange={(e) => setForm({ ...form, capacityTons: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="RC Number" value={form.rcNumber} onChange={(e) => setForm({ ...form, rcNumber: e.target.value })} className="h-10 px-3 input-friendly" />
            <input placeholder="Owner Name" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="h-10 px-3 input-friendly" />
            <input type="date" value={form.insuranceValidTill} onChange={(e) => setForm({ ...form, insuranceValidTill: e.target.value })} className="h-10 px-3 input-friendly" />
            <input placeholder="Assigned Driver" value={form.assignedDriver} onChange={(e) => setForm({ ...form, assignedDriver: e.target.value })} className="h-10 px-3 input-friendly" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <RippleButton type="submit" className="btn-shine px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-bold">Add Vehicle</RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
