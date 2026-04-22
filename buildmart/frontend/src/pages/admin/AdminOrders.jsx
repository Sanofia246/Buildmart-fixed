import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, Clock, Truck, Package, Eye, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  pending:    'bg-amber-400/10 text-amber-400',
  confirmed:  'bg-blue-400/10 text-blue-400',
  processing: 'bg-purple-400/10 text-purple-400',
  shipped:    'bg-indigo-400/10 text-indigo-400',
  delivered:  'bg-green-400/10 text-green-400',
  cancelled:  'bg-red-400/10 text-red-400',
};
const ADMIN_STATUS_COLORS = {
  pending:  'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  approved: 'bg-green-500/20 text-green-300 border border-green-500/30',
  rejected: 'bg-red-500/20 text-red-300 border border-red-500/30',
};

export default function AdminOrders() {
  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('pending'); // admin_status filter
  const [expanded, setExpanded]   = useState(null);
  const [modal, setModal]         = useState(null); // { order, action }
  const [note, setNote]           = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter === 'all' ? {} : { status: filter === 'pending' ? undefined : undefined };
      // Use custom param for admin_status
      const query = filter === 'all' ? '' : `?admin_status=${filter}`;
      const res = await api.get(`/admin/orders${query}`);
      setOrders(res.data.data || []);
    } catch { toast.error('Failed to load orders'); }
    setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async () => {
    setSubmitting(true);
    try {
      await api.patch(`/admin/orders/${modal.order.id}/approve`, { admin_note: note });
      toast.success('Order approved — vendor can now see it ✓');
      setModal(null); setNote(''); load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    setSubmitting(false);
  };

  const handleReject = async () => {
    setSubmitting(true);
    try {
      await api.patch(`/admin/orders/${modal.order.id}/reject`, { admin_note: note });
      toast.success('Order rejected');
      setModal(null); setNote(''); load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    setSubmitting(false);
  };

  const pendingCount = orders.filter(o => !o.admin_status || o.admin_status === 'pending').length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-white tracking-wide">Orders</h1>
        <p className="text-slate-400 text-sm mt-1">
          You are the <strong className="text-brand-400">middleman</strong> — review every order before vendors see it.
        </p>
      </div>

      {/* Middleman explanation */}
      <div className="bg-brand-500/10 border border-brand-500/30 rounded-xl p-4 flex items-start gap-3">
        <div className="text-2xl">🔄</div>
        <div className="text-sm text-slate-300">
          <strong className="text-white">How it works:</strong> Buyer places order →
          <span className="text-brand-400 font-semibold"> You review here</span> →
          Approve forwards to vendor → Vendor processes & ships →
          Buyer confirms delivery.
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'pending',  label: '🕐 Needs Review', badge: pendingCount },
          { key: 'approved', label: '✅ Approved' },
          { key: 'rejected', label: '❌ Rejected' },
          { key: 'all',      label: 'All Orders' },
        ].map(t => (
          <button key={t.key} onClick={() => setFilter(t.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all
              ${filter === t.key ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
            {t.label}
            {t.badge > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl py-16 text-center text-slate-500">
          No orders found
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(o => {
            const adminSt = o.admin_status || 'pending';
            return (
              <div key={o.id} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden">
                <div className="p-5 flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-2">
                      <span className="font-mono text-xs text-brand-400 font-bold">{o.order_number}</span>
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${STATUS_COLORS[o.status] || 'bg-slate-700 text-slate-400'}`}>
                        {o.status}
                      </span>
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${ADMIN_STATUS_COLORS[adminSt]}`}>
                        Admin: {adminSt}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div>
                        <div className="text-slate-400 text-xs mb-0.5">Buyer</div>
                        <div className="text-white font-semibold truncate">{o.buyer_name}</div>
                        <div className="text-slate-500 text-xs">{o.buyer_phone}</div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-xs mb-0.5">Supplier</div>
                        <div className="text-white font-semibold truncate">{o.business_name || '—'}</div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-xs mb-0.5">Amount</div>
                        <div className="text-white font-bold">₹{parseFloat(o.total_amount || 0).toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-xs mb-0.5">Date</div>
                        <div className="text-slate-300 text-xs">{new Date(o.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</div>
                      </div>
                    </div>
                    {o.admin_note && (
                      <div className="mt-2 text-xs text-slate-400 bg-slate-700/50 rounded-lg px-3 py-2">
                        📝 Admin note: {o.admin_note}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 items-end">
                    {adminSt === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => { setModal({ order: o, action: 'approve' }); setNote(''); }}
                          className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors">
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button onClick={() => { setModal({ order: o, action: 'reject' }); setNote(''); }}
                          className="flex items-center gap-1.5 bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors">
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    )}
                    <button onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                      className="text-slate-400 hover:text-white flex items-center gap-1 text-xs">
                      {expanded === o.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      Details
                    </button>
                  </div>
                </div>

                {/* Expanded items */}
                {expanded === o.id && (
                  <div className="border-t border-slate-700 px-5 py-4 bg-slate-900/30">
                    <div className="text-xs text-slate-400 font-semibold mb-2 uppercase tracking-wider">Order Items</div>
                    {o.items?.filter(it => it?.id).map((it, i) => (
                      <div key={i} className="flex justify-between text-sm py-1.5 border-b border-slate-700/50 last:border-0">
                        <span className="text-slate-300">{it.product_name}</span>
                        <span className="text-slate-400">{it.quantity} {it.unit} × ₹{parseFloat(it.unit_price||0).toLocaleString('en-IN')}</span>
                        <span className="text-white font-semibold">₹{parseFloat(it.total_price||0).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                    {o.buyer_address && (
                      <div className="mt-3 text-xs text-slate-400">
                        📍 Delivery: {o.buyer_address}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Approve / Reject modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-md">
            <h3 className="font-display text-xl font-bold text-white mb-1">
              {modal.action === 'approve' ? '✅ Approve Order' : '❌ Reject Order'}
            </h3>
            <p className="text-slate-400 text-sm mb-4">
              Order <span className="text-brand-400 font-mono font-bold">{modal.order.order_number}</span>
              {' '}— {modal.order.buyer_name} — ₹{parseFloat(modal.order.total_amount||0).toLocaleString('en-IN')}
            </p>
            {modal.action === 'approve' && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-sm text-green-300 mb-4">
                Approving will make this order visible to the vendor for fulfilment.
              </div>
            )}
            <label className="text-sm font-semibold text-slate-300 mb-1.5 block">
              Note {modal.action === 'reject' ? '(reason for rejection)' : '(optional, for vendor)'}
            </label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
              placeholder={modal.action === 'approve' ? 'Add any instructions for the vendor...' : 'Reason for rejection...'}
              className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-brand-500 resize-none mb-4" />
            <div className="flex gap-3">
              {modal.action === 'approve' ? (
                <button onClick={handleApprove} disabled={submitting}
                  className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2">
                  {submitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  Approve & Forward to Vendor
                </button>
              ) : (
                <button onClick={handleReject} disabled={submitting}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2">
                  {submitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <XCircle className="w-4 h-4" />}
                  Reject Order
                </button>
              )}
              <button onClick={() => setModal(null)}
                className="px-4 bg-slate-700 hover:bg-slate-600 text-slate-300 font-semibold rounded-xl transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
