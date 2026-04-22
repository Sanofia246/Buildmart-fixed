import { useState, useEffect } from 'react';
import { ShoppingCart, Plus, ChevronDown, ChevronUp, X, Search, Clock, CheckCircle } from 'lucide-react';
import api from '../../utils/api';
import { Spinner, EmptyState } from '../../components/common/UIComponents';
import toast from 'react-hot-toast';

const STATUS_FLOW = ['pending','confirmed','processing','shipped','delivered'];
const STATUS_COLORS = {
  pending:    'bg-amber-100 text-amber-700',
  confirmed:  'bg-blue-100 text-blue-700',
  processing: 'bg-purple-100 text-purple-700',
  shipped:    'bg-indigo-100 text-indigo-700',
  delivered:  'bg-green-100 text-green-700',
  cancelled:  'bg-red-100 text-red-700',
};

export default function VendorOrders() {
  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('');
  const [search, setSearch]       = useState('');
  const [expanded, setExpanded]   = useState(null);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [products, setProducts]   = useState([]);
  const [profile, setProfile]     = useState(null);
  const [saving, setSaving]       = useState(false);
  const [newOrder, setNewOrder]   = useState({
    buyer_name:'', buyer_email:'', buyer_phone:'', buyer_address:'', notes:'', delivery_date:'',
    items:[{ product_id:'', product_name:'', quantity:'', unit:'ton', unit_price:'' }]
  });

  useEffect(() => {
    Promise.all([api.get('/vendor/orders'), api.get('/vendor/products'), api.get('/vendor/profile')])
      .then(([o, p, pr]) => {
        setOrders(o.data.data || []);
        setProducts(p.data.data || []);
        setProfile(pr.data.data);
        setLoading(false);
      }).catch(() => setLoading(false));
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/vendor/orders/${id}/status`, { status });
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
      toast.success('Order status updated');
    } catch { toast.error('Update failed'); }
  };

  const addItem    = () => setNewOrder(p => ({ ...p, items: [...p.items, { product_id:'', product_name:'', quantity:'', unit:'ton', unit_price:'' }] }));
  const removeItem = (i) => setNewOrder(p => ({ ...p, items: p.items.filter((_,idx)=>idx!==i) }));
  const updateItem = (i, key, val) => setNewOrder(p => ({
    ...p,
    items: p.items.map((item,idx) => idx===i ? {
      ...item, [key]: val,
      ...(key==='product_id' && val ? { product_name: products.find(pr=>pr.id===val)?.name||item.product_name } : {})
    } : item)
  }));

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!profile) { toast.error('Supplier profile not found'); return; }
    setSaving(true);
    try {
      const res = await api.post('/vendor/orders', { ...newOrder, supplier_id: profile.id });
      setOrders(prev => [res.data.data, ...prev]);
      setShowNewOrder(false);
      setNewOrder({ buyer_name:'', buyer_email:'', buyer_phone:'', buyer_address:'', notes:'', delivery_date:'', items:[{ product_id:'', product_name:'', quantity:'', unit:'ton', unit_price:'' }] });
      toast.success('Order created — awaiting admin review!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    setSaving(false);
  };

  const filtered = orders.filter(o =>
    (!filter || o.status === filter) &&
    (!search || o.order_number?.includes(search) || o.buyer_name?.toLowerCase().includes(search.toLowerCase()))
  );
  const totalRevenue = orders.filter(o => o.status==='delivered').reduce((s,o)=>s+parseFloat(o.total_amount||0),0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-gray-900 tracking-wide">Orders</h1>
          <p className="text-gray-500 text-sm mt-1">{orders.length} total orders · ₹{totalRevenue.toLocaleString('en-IN')} revenue</p>
        </div>
        <button onClick={() => setShowNewOrder(true)}
          className="btn-primary flex items-center gap-2 text-sm py-2.5">
          <Plus className="w-4 h-4" /> New Order
        </button>
      </div>

      {/* Admin middleman notice */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex items-center gap-3 text-sm text-blue-700">
        <Clock className="w-4 h-4 shrink-0 text-blue-500" />
        <span>Orders you create here go to admin review first. Once approved, you'll see them in your orders list.</span>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search orders..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
        <select value={filter} onChange={e=>setFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white">
          <option value="">All Status</option>
          {STATUS_FLOW.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner size="lg" /></div> :
       filtered.length===0 ? (
        <EmptyState icon={<ShoppingCart className="w-10 h-10"/>} title="No orders yet"
          description="Create orders manually or wait for buyers to place orders through your supplier profile." />
       ) : (
        <div className="space-y-3">
          {filtered.map(o => (
            <div key={o.id} className="card overflow-hidden">
              <div className="p-5 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-3 flex-wrap">
                    <span className="font-mono text-sm font-bold text-gray-900">{o.order_number}</span>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[o.status]||'bg-gray-100 text-gray-600'}`}>
                      {o.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-gray-400 text-xs mb-0.5">Buyer</div>
                      <div className="font-semibold text-gray-900">{o.buyer_name}</div>
                      <div className="text-gray-500 text-xs">{o.buyer_phone}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 text-xs mb-0.5">Amount</div>
                      <div className="font-bold text-gray-900">₹{parseFloat(o.total_amount||0).toLocaleString('en-IN')}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 text-xs mb-0.5">Date</div>
                      <div className="text-gray-600 text-xs">{new Date(o.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div>
                      {o.delivery_date && <div className="text-xs text-brand-600 font-semibold mt-0.5">Deliver by: {new Date(o.delivery_date).toLocaleDateString('en-IN')}</div>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 items-end">
                  {/* Status update buttons */}
                  {o.status !== 'delivered' && o.status !== 'cancelled' && (
                    <select value={o.status}
                      onChange={e => updateStatus(o.id, e.target.value)}
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-500 bg-white">
                      {STATUS_FLOW.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                    </select>
                  )}
                  <button onClick={() => setExpanded(expanded===o.id ? null : o.id)}
                    className="text-gray-400 hover:text-gray-700 flex items-center gap-1 text-xs">
                    {expanded===o.id ? <ChevronUp className="w-3.5 h-3.5"/> : <ChevronDown className="w-3.5 h-3.5"/>}
                    {expanded===o.id ? 'Hide' : 'Details'}
                  </button>
                </div>
              </div>

              {expanded===o.id && (
                <div className="border-t border-gray-100 px-5 py-4 bg-gray-50">
                  <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">Items</div>
                  {o.items?.filter(it=>it?.id).map((it,i)=>(
                    <div key={i} className="flex justify-between text-sm py-1.5 border-b border-gray-100 last:border-0">
                      <span className="text-gray-700">{it.product_name}</span>
                      <span className="text-gray-500">{it.quantity} {it.unit}</span>
                      <span className="font-semibold text-gray-900">₹{parseFloat(it.total_price||0).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                  {o.buyer_address && <div className="mt-3 text-xs text-gray-500">📍 {o.buyer_address}</div>}
                  {o.notes && <div className="mt-1 text-xs text-gray-500">📝 {o.notes}</div>}
                </div>
              )}
            </div>
          ))}
        </div>
       )}

      {/* New Order Modal */}
      {showNewOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl my-8 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-2xl font-extrabold text-gray-900">Create New Order</h2>
              <button onClick={() => setShowNewOrder(false)} className="text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-sm text-blue-700 mb-5">
              ℹ️ This order will be sent to admin for review before you can process it.
            </div>
            <form onSubmit={handleCreateOrder} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                {[['buyer_name','Buyer Name','text',true],['buyer_email','Email','email',false],['buyer_phone','Phone','tel',true],['buyer_address','Delivery Address','text',true]].map(([k,l,t,r])=>(
                  <div key={k} className={k==='buyer_address'?'col-span-2':''}>
                    <label className="text-sm font-semibold text-gray-700 mb-1 block">{l}{r&&' *'}</label>
                    <input type={t} value={newOrder[k]} onChange={e=>setNewOrder(p=>({...p,[k]:e.target.value}))}
                      required={r} className="input-field" />
                  </div>
                ))}
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1 block">Delivery Date</label>
                  <input type="date" min={new Date().toISOString().split('T')[0]}
                    value={newOrder.delivery_date} onChange={e=>setNewOrder(p=>({...p,delivery_date:e.target.value}))}
                    className="input-field" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1 block">Notes</label>
                  <input value={newOrder.notes} onChange={e=>setNewOrder(p=>({...p,notes:e.target.value}))} className="input-field" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-semibold text-gray-700">Order Items *</label>
                  <button type="button" onClick={addItem} className="text-brand-600 text-xs font-semibold hover:underline">+ Add Item</button>
                </div>
                <div className="space-y-2">
                  {newOrder.items.map((item,i)=>(
                    <div key={i} className="flex gap-2 items-end">
                      <div className="flex-1">
                        {i===0&&<div className="text-xs text-gray-500 mb-1">Product</div>}
                        <select value={item.product_id} onChange={e=>updateItem(i,'product_id',e.target.value)} className="input-field text-sm py-2">
                          <option value="">Select product...</option>
                          {products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                          <option value="__custom">+ Custom item</option>
                        </select>
                      </div>
                      {item.product_id==='__custom'&&(
                        <div className="flex-1">
                          {i===0&&<div className="text-xs text-gray-500 mb-1">Item Name</div>}
                          <input value={item.product_name} onChange={e=>updateItem(i,'product_name',e.target.value)} placeholder="Product name" className="input-field text-sm py-2" />
                        </div>
                      )}
                      <div className="w-24">
                        {i===0&&<div className="text-xs text-gray-500 mb-1">Qty</div>}
                        <input type="number" min="0.1" step="0.1" value={item.quantity} onChange={e=>updateItem(i,'quantity',e.target.value)} required className="input-field text-sm py-2" />
                      </div>
                      <div className="w-24">
                        {i===0&&<div className="text-xs text-gray-500 mb-1">Unit</div>}
                        <select value={item.unit} onChange={e=>updateItem(i,'unit',e.target.value)} className="input-field text-sm py-2">
                          {['ton','bag','kg','piece','sq.ft','cubic meter','liter','bundle','feet','meter'].map(u=><option key={u}>{u}</option>)}
                        </select>
                      </div>
                      <div className="w-28">
                        {i===0&&<div className="text-xs text-gray-500 mb-1">Unit Price ₹</div>}
                        <input type="number" min="0" step="0.01" value={item.unit_price} onChange={e=>updateItem(i,'unit_price',e.target.value)} className="input-field text-sm py-2" />
                      </div>
                      {newOrder.items.length>1&&(
                        <button type="button" onClick={()=>removeItem(i)} className="text-red-400 hover:text-red-600 pb-0.5">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1 py-3 flex items-center justify-center gap-2">
                  {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/> : <ShoppingCart className="w-4 h-4"/>}
                  {saving ? 'Creating...' : 'Create Order'}
                </button>
                <button type="button" onClick={()=>setShowNewOrder(false)} className="btn-secondary px-6">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
