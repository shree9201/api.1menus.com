(function () {
  const STORAGE_KEY = 'oneMenusRestaurantPhase2';
  const defaultState = {
    staff: [
      { id: 's1', name: 'Amit Sharma', role: 'FO_MANAGER', outlet: 'Restaurant ABC', active: true },
      { id: 's2', name: 'Neha Patil', role: 'CAPTAIN', outlet: 'Restaurant ABC', active: true },
      { id: 's3', name: 'Vikas Kumar', role: 'WAITER', outlet: 'Restaurant ABC', active: true, captain: 'Neha Patil' },
      { id: 's4', name: 'Raju Chef', role: 'KITCHEN', outlet: 'Restaurant ABC', active: true },
    ],
    tables: [
      { id: 'T01', status: 'OCCUPIED', captain: 'Neha Patil', waiter: 'Vikas Kumar' },
      { id: 'T02', status: 'AVAILABLE', captain: 'Neha Patil', waiter: '' },
      { id: 'T03', status: 'OCCUPIED', captain: 'Neha Patil', waiter: 'Vikas Kumar' },
      { id: 'T04', status: 'AVAILABLE', captain: '', waiter: '' },
      { id: 'T05', status: 'BILL_REQUESTED', captain: 'Neha Patil', waiter: 'Vikas Kumar' },
      { id: 'T06', status: 'AVAILABLE', captain: '', waiter: '' },
      { id: 'T07', status: 'OCCUPIED', captain: 'Neha Patil', waiter: 'Vikas Kumar' },
      { id: 'T08', status: 'AVAILABLE', captain: '', waiter: '' },
    ],
    categories: [
      { id: 'c1', name: 'Starters', active: true },
      { id: 'c2', name: 'Main Course', active: true },
      { id: 'c3', name: 'Indian Breads', active: true },
      { id: 'c4', name: 'Rice & Biryani', active: true },
      { id: 'c5', name: 'Beverages', active: true },
      { id: 'c6', name: 'Desserts', active: true },
    ],
    menu: [
      { id: 'm1', category: 'Starters', name: 'Paneer Tikka', price: 320, available: true, tags: 'Vegetarian' },
      { id: 'm2', category: 'Starters', name: 'Veg Manchurian', price: 260, available: true, tags: 'Vegetarian' },
      { id: 'm3', category: 'Main Course', name: 'Butter Paneer Masala', price: 360, available: true, tags: 'Vegetarian · Chef Pick' },
      { id: 'm4', category: 'Main Course', name: 'Dal Tadka', price: 220, available: true, tags: 'Vegetarian' },
      { id: 'm5', category: 'Indian Breads', name: 'Butter Naan', price: 70, available: true, tags: 'Vegetarian' },
      { id: 'm6', category: 'Rice & Biryani', name: 'Veg Biryani', price: 280, available: true, tags: 'Vegetarian · Spicy' },
      { id: 'm7', category: 'Beverages', name: 'Masala Chaas', price: 90, available: true, tags: 'Vegetarian' },
      { id: 'm8', category: 'Desserts', name: 'Gulab Jamun', price: 140, available: true, tags: 'Vegetarian' },
    ],
    orders: [
      { id: 'KOT-1042', table: 'T03', waiter: 'Vikas Kumar', status: 'IN_PROGRESS', time: '19:12', billRequested: false, items: [
        { name: 'Butter Paneer Masala', qty: 2, ready: false, instruction: 'Less spicy' },
        { name: 'Butter Naan', qty: 4, ready: true, instruction: '' },
      ]},
      { id: 'KOT-1041', table: 'T01', waiter: 'Vikas Kumar', status: 'READY', time: '18:48', billRequested: false, items: [
        { name: 'Veg Biryani', qty: 2, ready: true, instruction: 'Extra raita' },
        { name: 'Masala Chaas', qty: 2, ready: true, instruction: '' },
      ]},
      { id: 'KOT-1040', table: 'T05', waiter: 'Vikas Kumar', status: 'SERVED', time: '18:20', billRequested: true, items: [
        { name: 'Paneer Tikka', qty: 1, ready: true, instruction: '' },
        { name: 'Dal Tadka', qty: 1, ready: true, instruction: '' },
      ]},
    ],
    cart: {},
    cartNotes: {},
    acceptingOrders: true,
  };

  let state = load();
  state.cartNotes ||= {};
  const openItemNotes = new Set();
  let menuSearch = '';
  let menuFilter = 'all';
  let posTableFilter = 'all';
  let customItemOpen = false;
  let waiterOrderFilter = 'new';
  let openBillPreview = null;
  let openBillQr = null;
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...defaultState, ...JSON.parse(raw) } : structuredClone(defaultState);
    } catch (e) { return structuredClone(defaultState); }
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[c])); }
  function money(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function statusClass(s) { return String(s).toLowerCase().replace(/_/g, '-'); }
  function badge(s) { return `<span class="phase-badge ${statusClass(s)}">${esc(s.replace(/_/g, ' '))}</span>`; }
  function total(order) {
    return order.items.reduce((sum, item) => {
      const menuItem = state.menu.find(m => m.name === item.name);
      return sum + (menuItem ? menuItem.price * item.qty : 0);
    }, 0);
  }

  function header(title, subtitle, back, backParams) {
    const params = backParams ? Object.entries(backParams).map(([key, value]) => ` data-param-${esc(key)}="${esc(value)}"`).join('') : '';
    return `<div class="phase-header">${back ? `<button class="phase-back" data-nav="${esc(back)}"${params} aria-label="Back">←</button>` : ''}<div><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div><button class="phase-role-chip" data-action="role-switch" title="Switch role">⇄</button></div>`;
  }
  function metricGrid(items, className = '') {
    return `<div class="phase-metrics ${className}">${items.map(i => `<div class="phase-metric"><span>${esc(i.label)}</span><strong>${esc(i.value)}</strong><small>${esc(i.note || '')}</small></div>`).join('')}</div>`;
  }

  function restaurantDashboard() {
    const occupied = state.tables.filter(t => t.status === 'OCCUPIED').length;
    const available = state.tables.filter(t => t.status === 'AVAILABLE').length;
    const active = state.orders.filter(o => o.status !== 'SERVED').length;
    const ready = state.orders.filter(o => o.status === 'READY').length;
    const requests = state.orders.filter(o => o.billRequested).length;
    return header('Good morning, Amit', 'Restaurant ABC · FO Manager') +
      metricGrid([
        {label:'Total Tables',value:'8',note:'Restaurant ABC'},
        {label:'Available',value:available,note:'Ready'},
        {label:'Occupied',value:occupied,note:'Live'},
        {label:'Active Orders',value:active,note:'Today'},
        {label:'Ready Orders',value:ready,note:'Serve now'},
        {label:'Bill Requests',value:requests,note:'Awaiting bill'},
      ]) +
      `<button class="phase-pos-callout" data-nav="restaurant/new-order"><span class="phase-pos-icon">＋</span><span><strong>New order</strong><small>Select a table and start a KOT</small></span><b>›</b></button>
       <div class="phase-section-title"><h3>Restaurant operations</h3></div>
       <div class="phase-action-grid">
        ${phaseTile('restaurant/staff','👥','Staff','Create & manage')}
        ${phaseTile('restaurant/tables','▦','Tables','Allocate & monitor')}
        ${phaseTile('restaurant/categories','≡','Categories','Menu groups')}
        ${phaseTile('restaurant/menu','🍽️','Menu','Items & pricing')}
        ${phaseTile('restaurant/orders','🧾','Orders','All KOTs')}
        ${phaseTile('restaurant/billing','₹','Billing','Bills & WhatsApp')}
       </div>
       ${recentActivities()}`;
  }
  function phaseTile(nav, icon, title, sub) {
    return `<button class="phase-action" data-nav="${nav}"><span>${icon}</span><strong>${title}</strong><small>${sub}</small></button>`;
  }
  function recentActivities() {
    return `<div class="phase-section-title"><h3>Recent activity</h3></div><div class="phase-list">
      ${state.orders.slice(0,4).map(o => `<button class="phase-list-item" data-nav="restaurant/orders"><div><strong>${o.id}</strong><p>Table ${o.table} · ${o.waiter}</p></div>${badge(o.status)}</button>`).join('')}
    </div>`;
  }

  function staffScreen() {
    const rows = state.staff.map(s => `<div class="phase-list-item"><div><strong>${esc(s.name)}</strong><p>${s.role} · ${esc(s.outlet)}</p></div><button class="phase-mini ${s.active?'':'off'}" data-action="toggle-staff" data-id="${s.id}">${s.active?'Active':'Inactive'}</button></div>`).join('');
    return header('Staff Management','Restaurant ABC','restaurant/dashboard') +
      `<button class="phase-primary" data-action="add-staff">＋ Add Staff</button><div class="phase-list">${rows}</div>`;
  }
  function tablesScreen(rolePrefix) {
    const back = rolePrefix === 'captain' ? 'captain/dashboard' : 'restaurant/dashboard';
    const cards = state.tables.map(t => `<button class="phase-table ${statusClass(t.status)}" data-nav="${rolePrefix}/table-detail" data-param-id="${t.id}"><strong>${t.id}</strong><span>${t.status.replace(/_/g,' ')}</span><small>${t.waiter || 'Unassigned'}</small></button>`).join('');
    return header('Table Overview','Restaurant ABC',back) +
      `<div class="phase-table-grid">${cards}</div><div class="phase-section-title"><h3>Table allocations</h3></div><div class="phase-list">
      ${state.tables.filter(t=>t.captain||t.waiter).map(t=>`<div class="phase-list-item"><div><strong>${t.id}</strong><p>Captain: ${esc(t.captain||'—')} · Waiter: ${esc(t.waiter||'—')}</p></div><button class="phase-mini" data-nav="${rolePrefix}/table-detail" data-param-id="${t.id}">Manage</button></div>`).join('')}</div>`;
  }
  function tableDetail(params) {
    const id = params.id || 'T01';
    const table = state.tables.find(t=>t.id===id) || state.tables[0];
    const prefix = location.hash.includes('waiter/') ? 'waiter' : location.hash.includes('captain/') ? 'captain' : 'restaurant';
    const order = state.orders.find(o=>o.table===id);
    return header(`Table ${id}`, table.status.replace(/_/g,' '), `${prefix}/tables`) +
      `<div class="phase-card"><span class="phase-kicker">Allocation</span><p><strong>Captain:</strong> ${esc(table.captain||'Unassigned')}</p><p><strong>Waiter:</strong> ${esc(table.waiter||'Unassigned')}</p></div>
       ${order ? `<div class="phase-card"><span class="phase-kicker">Active order</span><strong>${order.id}</strong>${order.items.map(i=>`<p>${i.qty} × ${esc(i.name)} ${i.ready?'✓':''}</p>`).join('')}${badge(order.status)}</div>` : `<div class="phase-card"><p>No active order</p></div>`}
       ${prefix==='waiter' ? `<button class="phase-primary" data-nav="waiter/new-order" data-param-id="${id}">＋ Create order</button>` :
         `<div class="phase-action-row"><button class="phase-primary" data-nav="${prefix}/new-order" data-param-id="${id}">＋ Punch order</button><button class="phase-secondary" data-action="allocate-table" data-id="${id}">Allocate waiter</button></div><button class="phase-secondary phase-full-button" data-nav="${prefix}/orders">View orders</button>`}`;
  }
  function categoriesScreen() {
    return header('Categories','Menu organisation','restaurant/dashboard') +
      `<button class="phase-primary" data-action="add-category">＋ Add Category</button><div class="phase-list">${state.categories.map(c=>`<div class="phase-list-item"><div><strong>${esc(c.name)}</strong><p>${c.active?'Visible on menu':'Inactive'}</p></div><button class="phase-mini" data-action="toggle-category" data-id="${c.id}">${c.active?'Deactivate':'Activate'}</button></div>`).join('')}</div>`;
  }
  function menuScreen() {
    return header('Menu Management','Pricing and availability','restaurant/dashboard') +
      `<button class="phase-primary" data-action="add-menu">＋ Add Food Item</button><div class="phase-list">${state.menu.map(m=>`<div class="phase-list-item"><div><strong>${esc(m.name)}</strong><p>${esc(m.category)} · ${esc(m.tags)}</p></div><div class="phase-list-action"><strong>${money(m.price)}</strong><button class="phase-mini" data-action="toggle-menu" data-id="${m.id}">${m.available?'Available':'Unavailable'}</button></div></div>`).join('')}</div>`;
  }
  function ordersScreen(prefix) {
    const back = prefix === 'captain' ? 'captain/dashboard' : prefix === 'waiter' ? 'waiter/dashboard' : 'restaurant/dashboard';
    return header('Order Management','Live restaurant orders',back) +
      `<div class="phase-filter-row"><select id="order-status-filter"><option value="">All statuses</option><option>NEW</option><option>ACCEPTED</option><option>IN_PROGRESS</option><option>PARTIALLY_READY</option><option>READY</option><option>SERVED</option></select></div><div class="phase-list">${state.orders.map(o=>`<div class="phase-list-item"><div><strong>${o.id}</strong><p>Table ${o.table} · ${esc(o.waiter)} · ${o.time}</p></div><div>${badge(o.status)}<button class="phase-mini" data-action="order-detail" data-id="${o.id}">Details</button></div></div>`).join('')}</div>`;
  }
  function billText(order, subtotal, tax) {
    return [
      'Restaurant ABC',
      `Bill: ${order.id}`,
      `Table: ${order.table}`,
      'Items:',
      ...order.items.map(item=>{
        const menuItem=state.menu.find(m=>m.name===item.name);
        const price=menuItem?menuItem.price:0;
        return `${item.qty} x ${item.name} — ${money(price*item.qty)}`;
      }),
      `Subtotal: ${money(subtotal)}`,
      `GST (5%): ${money(tax)}`,
      `Total: ${money(subtotal+tax)}`,
    ].join('\n');
  }
  function billItemLines(order) {
    return order.items.map(item=>{
      const menuItem=state.menu.find(m=>m.name===item.name);
      const price=menuItem?menuItem.price:0;
      return `<div class="phase-bill-line"><span>${esc(item.name)} <small>× ${item.qty}</small></span><strong>${money(price*item.qty)}</strong></div>`;
    }).join('');
  }
  function billingScreen(prefix) {
    const back = prefix==='captain'?'captain/dashboard':'restaurant/dashboard';
    const rows = state.orders.filter(o=>o.billRequested||o.status==='SERVED').map(o=>{
      const subtotal=total(o);
      const tax=subtotal*0.05;
      const expanded=openBillPreview===o.id;
      const qrOpen=openBillQr===o.id;
      const qrSvg=qrOpen?window.LocalQrCode.toSvg(billText(o,subtotal,tax),`Bill QR ${o.id}`):'';
      const deliveryActions=['captain','restaurant'].includes(prefix)?`<div class="phase-bill-delivery"><label>Customer WhatsApp number<input type="tel" inputmode="tel" autocomplete="tel" maxlength="20" data-bill-phone placeholder="Include country code, e.g. +91 98765 43210"></label><div class="phase-bill-delivery-actions"><button class="phase-primary" data-action="send-bill-whatsapp" data-id="${esc(o.id)}">Send on WhatsApp</button><button class="phase-secondary" data-action="bill-qr" data-id="${esc(o.id)}" aria-expanded="${qrOpen}">${qrOpen?'Hide bill QR':'Show bill QR'}</button></div></div>${qrOpen?`<div class="phase-bill-qr" id="bill-qr-${esc(o.id)}">${qrSvg?`${qrSvg}<p>Scan to receive this bill</p>`:'<p class="phase-bill-qr-error">This bill is too large for a QR code. Send it on WhatsApp instead.</p>'}</div>`:''}`:'';
      return `<article class="phase-bill-card"><div class="phase-list-item"><div><strong>${esc(o.id)}</strong><p>Table ${esc(o.table)} · ${money(subtotal)}</p></div><div class="phase-bill-actions">${badge(o.billRequested?'BILL REQUESTED':'BILL GENERATED')}<button class="phase-mini" data-action="bill-preview" data-id="${esc(o.id)}" aria-expanded="${expanded}" aria-controls="bill-preview-${esc(o.id)}">${expanded?'Hide preview':'Preview bill'}</button></div></div>${expanded?`<section class="phase-bill-preview" id="bill-preview-${esc(o.id)}" aria-label="Bill preview for ${esc(o.id)}"><div class="phase-bill-title"><strong>Bill preview</strong><small>Table ${esc(o.table)} · ${esc(o.id)}</small></div><div class="phase-bill-lines">${billItemLines(o)}</div><div class="phase-bill-line"><span>Subtotal</span><strong>${money(subtotal)}</strong></div><div class="phase-bill-line"><span>GST (5%)</span><strong>${money(tax)}</strong></div><div class="phase-bill-line phase-bill-grand-total"><span>Total</span><strong>${money(subtotal+tax)}</strong></div>${deliveryActions}</section>`:''}</article>`;
    }).join('');
    return header('Billing','Pending bill requests',back)+`<div class="phase-list">${rows||'<div class="phase-empty">No pending bills</div>'}</div>`;
  }
  function feedbackScreen(prefix) {
    const back = prefix==='captain'?'captain/dashboard':'restaurant/dashboard';
    const url='https://1menus.com/feedback/restaurant-abc';
    return header('Feedback','Guest satisfaction',back)+`<div class="phase-card"><span class="phase-kicker">Feedback link</span><p class="phase-url">${url}</p><div class="phase-action-row"><button class="phase-primary" data-action="copy-link">Copy link</button><button class="phase-secondary" data-action="share-whatsapp" data-url="${url}">WhatsApp</button></div></div><div class="phase-section-title"><h3>Recent status</h3></div><div class="phase-list"><div class="phase-list-item"><div><strong>T05 · KOT-1040</strong><p>Link sent · 2 responses</p></div>${badge('ACTIVE')}</div></div>`;
  }
  function reportsScreen() {
    return header('Reports','Restaurant ABC','restaurant/dashboard')+metricGrid([{label:'Today sales',value:'₹24,680',note:'+12%'},{label:'Bills paid',value:'18',note:'Today'},{label:'Avg. order',value:'₹1,371',note:'Per table'}])+`<div class="phase-list"><div class="phase-list-item"><div><strong>Order history</strong><p>All completed KOTs</p></div><span>›</span></div><div class="phase-list-item"><div><strong>Staff activity</strong><p>Service and preparation logs</p></div><span>›</span></div><div class="phase-list-item"><div><strong>Table allocation history</strong><p>Captain and waiter assignments</p></div><span>›</span></div></div>`;
  }

  function captainDashboard() {
    const occupied=state.tables.filter(t=>t.status==='OCCUPIED'||t.status==='BILL_REQUESTED').length;
    return header('Good morning, Neha','Captain · Restaurant ABC')+metricGrid([{label:'Tables',value:'8',note:'Authorized'},{label:'Occupied',value:occupied,note:'Live'},{label:'Waiters',value:'1',note:'On shift'},{label:'Bill requests',value:state.orders.filter(o=>o.billRequested).length,note:'Pending'}])+`<button class="phase-pos-callout" data-nav="captain/new-order"><span class="phase-pos-icon">＋</span><span><strong>Punch an order</strong><small>Choose any table in your outlet</small></span><b>›</b></button><div class="phase-action-grid">${phaseTile('captain/tables','▦','Tables','Allocate waiters')}${phaseTile('captain/waiters','👥','Waiters','Outlet team')}${phaseTile('captain/orders','🧾','Orders','Authorized outlet')}${phaseTile('captain/billing','₹','Billing','Generate & share')}</div>`+recentActivities();
  }
  function waitersScreen() {
    return header('Waiter Team','Restaurant ABC','captain/dashboard')+`<div class="phase-list">${state.staff.filter(s=>s.role==='WAITER').map(s=>`<div class="phase-list-item"><div><strong>${esc(s.name)}</strong><p>${s.active?'Active':'Inactive'} · 3 assigned tables</p></div>${badge(s.active?'ACTIVE':'INACTIVE')}</div>`).join('')}</div>`;
  }

  function waiterDashboard() {
    const assigned=state.tables.filter(t=>t.waiter==='Vikas Kumar');
    const orders=state.orders.filter(o=>o.waiter==='Vikas Kumar');
    const processing=orders.filter(o=>['ACCEPTED','IN_PROGRESS','PARTIALLY_READY'].includes(o.status)).length;
    const ready=orders.filter(o=>o.status==='READY').length;
    const completed=orders.filter(o=>o.status==='SERVED').length;
    const visibleOrders=orders.filter(o=>{
      if(waiterOrderFilter==='new') return o.status==='NEW';
      if(waiterOrderFilter==='processing') return ['ACCEPTED','IN_PROGRESS','PARTIALLY_READY'].includes(o.status);
      if(waiterOrderFilter==='ready') return o.status==='READY';
      return o.status==='SERVED';
    });
    return `<div class="phase-online-row"><span><i></i> Online · Restaurant ABC</span><button class="${state.acceptingOrders?'accepting':''}" data-action="toggle-accepting-orders">${state.acceptingOrders?'✓ Accepting orders':'Ⅱ Paused'}</button></div>`+
      header('Hello, Vikas 👋','Waiter · Restaurant ABC')+
      `<p class="phase-completed-note">You have served ${completed} order${completed===1?'':'s'} today</p>`+
      metricGrid([{label:'New orders',value:orders.filter(o=>o.status==='NEW').length,note:'Need action'},{label:'Processing',value:processing,note:'In kitchen'},{label:'Ready to serve',value:ready,note:'At the pass'},{label:'Completed',value:completed,note:'Today'}],'phase-metrics--waiter')+
      `<button class="phase-pos-callout" data-nav="waiter/new-order"><span class="phase-pos-icon">＋</span><span><strong>Punch a new order</strong><small>Choose one of your ${assigned.length} assigned tables</small></span><b>›</b></button>
       <div class="phase-section-title"><h3>My tables · ${assigned.length}</h3><button class="phase-inline-link" data-nav="waiter/tables">All tables</button></div>
       <div class="phase-waiter-table-row">${assigned.map(t=>`<button class="phase-waiter-table ${statusClass(t.status)}" data-nav="waiter/new-order" data-param-id="${t.id}"><strong>${t.id}</strong><small>${t.status==='AVAILABLE'?'Available':'Occupied'}</small><span>＋ Order</span></button>`).join('')}</div>
       <div class="phase-section-title"><h3>Orders</h3><span class="phase-live-indicator">LIVE</span></div>
       <div class="phase-order-tabs">${[['new','New'],['processing','Processing'],['ready','Ready'],['completed','Completed']].map(([key,label])=>`<button class="${waiterOrderFilter===key?'active':''}" data-action="waiter-order-filter" data-filter="${key}">${label}</button>`).join('')}</div>
       ${waiterOrderCards(visibleOrders)}`;
  }
  function waiterOrderCards(orders) {
    if(!orders.length) return `<div class="phase-empty">No orders in this section yet.</div>`;
    return `<div class="phase-waiter-orders">${orders.map(o=>`<article class="phase-waiter-order"><div class="phase-waiter-order-meta"><span>${esc(o.id)} · ${esc(o.time)}</span>${badge(o.status)}</div><div class="phase-waiter-order-main"><div><strong>${money(total(o))}</strong><small>Table ${esc(o.table)}</small><small>${o.items.reduce((sum,item)=>sum+item.qty,0)} items · Restaurant ABC</small></div><button data-nav="waiter/order-detail" data-param-id="${esc(o.id)}">View</button></div></article>`).join('')}</div>`;
  }
  function waiterOrders() {
    return waiterOrderCards(state.orders.filter(o=>o.waiter==='Vikas Kumar'));
  }
  function waiterOrderDetail(params) {
    const order=state.orders.find(o=>o.id===params.id);
    if(!order) return header('Order not found','This order is no longer available','waiter/dashboard');
    return header(order.id,`Table ${order.table} · ${order.time}`,'waiter/orders')+
      `<div class="phase-card"><span class="phase-kicker">Order status</span>${badge(order.status)}<p>Kitchen updates appear here in real time.</p></div>
       <div class="phase-section-title"><h3>Order items</h3></div>
       <div class="phase-list">${order.items.map(item=>`<div class="phase-list-item"><div><strong>${item.qty} × ${esc(item.name)}</strong>${item.instruction?`<p>Kitchen note: ${esc(item.instruction)}</p>`:''}</div>${badge(item.ready?'READY':order.status)}</div>`).join('')}</div>
       ${order.status==='READY'?`<button class="phase-primary phase-full-button" data-action="mark-served" data-id="${order.id}">Mark order served</button>`:''}
       ${order.status==='SERVED'&&!order.billRequested?`<button class="phase-primary phase-full-button" data-action="request-bill" data-id="${order.id}">Request bill</button>`:''}
       ${order.billRequested?`<div class="phase-card"><strong>Bill requested</strong><p>Manager or Captain will prepare the final bill.</p></div>`:''}`;
  }
  function posTablePicker(prefix) {
    const availableTables=prefix==='waiter'?state.tables.filter(table=>table.waiter==='Vikas Kumar'):state.tables;
    const availableIds=new Set(availableTables.map(table=>table.id));
    const activeOrders=state.orders.filter(order=>(order.status!=='SERVED'||order.billRequested)&&availableIds.has(order.table));
    const activeTables=new Set(activeOrders.map(order=>order.table));
    const runningTotal=activeOrders.reduce((sum,order)=>sum+total(order),0);
    const tables=availableTables.filter(table=>{
      if(posTableFilter==='occupied') return table.status!=='AVAILABLE';
      if(posTableFilter==='free') return table.status==='AVAILABLE';
      return true;
    });
    const tableCards=tables.map(table=>{
      const orders=activeOrders.filter(order=>order.table===table.id);
      const amount=orders.reduce((sum,order)=>sum+total(order),0);
      const status=table.status==='BILL_REQUESTED'?'Awaiting payment':table.status==='AVAILABLE'?'Free':'Occupied';
      return `<button class="phase-kitchen-table-card ${statusClass(table.status)}" data-nav="${prefix}/new-order" data-param-id="${esc(table.id)}"><span class="phase-kitchen-table-icon">▰</span><strong>${esc(table.id)}</strong>${amount?`<b>${money(amount)}</b>`:''}<small>${orders.length?`${orders.length} active order${orders.length===1?'':'s'}`:''}</small><span class="phase-kitchen-table-status">${status}</span></button>`;
    }).join('');
    return `<section class="phase-pos-order-page"><header class="phase-kitchen-order-head"><button data-nav="${prefix}/dashboard" aria-label="Back to dashboard">←</button><div><h1>Select Table</h1><p>Choose a table to start a new order</p></div><span class="phase-kitchen-order-brand">🍽️ Restaurant ABC</span></header><nav class="phase-kitchen-table-filters" aria-label="Filter tables">${[['all','All Tables'],['occupied','Occupied'],['free','Free']].map(([key,label])=>`<button class="${posTableFilter===key?'active':''}" data-action="pos-table-filter" data-filter="${key}">${label}</button>`).join('')}</nav><div class="phase-kitchen-running-total"><span>₹</span><div><small>Running Total (${activeTables.size} tables)</small><strong>${money(runningTotal)}</strong></div></div><div class="phase-kitchen-table-section"><h2>Restaurant Tables <small>${availableTables.length} tables</small></h2><div class="phase-kitchen-table-grid">${tableCards||'<p class="phase-empty">No tables in this section.</p>'}</div></div></section>`;
  }
  function posMenuScreen(params,prefix) {
    const tableId=params.id;
    const category=params.category||state.categories.find(item=>item.active)?.name||'';
    const query=menuSearch.trim().toLowerCase();
    const items=state.menu.filter(item=>{
      if(!item.available) return false;
      if(menuFilter==='vegetarian'&&!String(item.tags).toLowerCase().includes('vegetarian')) return false;
      if(menuFilter==='favorites'&&!(item.favorite||['m1','m3'].includes(item.id))) return false;
      return true;
    });
    const cart=state.cart[tableId]||{};
    const count=Object.values(cart).reduce((sum,qty)=>sum+qty,0);
    const cartTotal=Object.entries(cart).reduce((sum,[id,qty])=>sum+(state.menu.find(item=>item.id===id)?.price||0)*qty,0);
    const categories=state.categories.filter(item=>item.active);
    const products=items.map((item,index)=>{
      const qty=cart[item.id]||0;
      const note=state.cartNotes[tableId]?.[item.id]||'';
      const noteOpen=openItemNotes.has(`${tableId}:${item.id}`);
      const shortCode=item.shortCode||item.name.split(/\s+/).map(word=>word[0]).join('').slice(0,3).toUpperCase();
      const searchText=`${item.name} ${shortCode} ${item.category} ${item.tags||''}`.toLowerCase();
      const hidden=query?!searchText.includes(query):item.category!==category;
      return `<article class="phase-menu-item phase-kitchen-product" data-category="${esc(item.category)}" data-search="${esc(searchText)}" ${hidden?'hidden':''}><span class="phase-kitchen-product-mark color-${index%6}">${esc(item.name.charAt(0).toUpperCase())}</span><div class="phase-kitchen-product-copy"><strong>${esc(item.name)} ${item.favorite||['m1','m3'].includes(item.id)?'<span class="phase-favorite">★</span>':''}</strong><small>${esc(shortCode)} · ${esc(item.category)}</small><b>${money(item.price)}</b>${qty?`<button class="phase-add-note" data-action="toggle-item-note" data-table="${esc(tableId)}" data-id="${esc(item.id)}">${note?'✎ Edit kitchen note':'＋ Add kitchen note'}</button>`:''}</div>${qty?`<div class="phase-qty"><button aria-label="Remove one ${esc(item.name)}" data-action="cart-remove" data-table="${esc(tableId)}" data-id="${esc(item.id)}">−</button><strong>${qty}</strong><button aria-label="Add one ${esc(item.name)}" data-action="cart-add" data-table="${esc(tableId)}" data-id="${esc(item.id)}">＋</button></div>`:`<button class="phase-kitchen-product-add color-${index%6}" aria-label="Add ${esc(item.name)} for ${money(item.price)}" data-action="cart-add" data-table="${esc(tableId)}" data-id="${esc(item.id)}">${money(item.price)}<span>＋</span></button>`}${qty&&noteOpen?`<label class="phase-item-note-label">Kitchen note<textarea data-item-note data-table="${esc(tableId)}" data-id="${esc(item.id)}" maxlength="120" placeholder="e.g. No onion, less spicy">${esc(note)}</textarea></label>`:''}${qty&&note&&!noteOpen?`<p class="phase-item-note-preview">Note: ${esc(note)}</p>`:''}</article>`;
    }).join('');
    return `<section class="phase-pos-order-page phase-pos-menu-page"><header class="phase-kitchen-order-head"><button data-nav="${prefix}/new-order" aria-label="Back to table selection">←</button><div><h1>Menu · ${esc(tableId)}</h1><p>Choose items to add to this order</p></div><button class="phase-kitchen-menu-cart" data-nav="${prefix}/cart" data-param-id="${esc(tableId)}">Cart · ${count}</button></header><label class="phase-kitchen-menu-search"><span>⌕</span><input id="phase-menu-search" data-pos-menu-search type="search" value="${esc(menuSearch)}" placeholder="Search all menu items"></label><div class="phase-quick-filters"><button data-action="toggle-custom-item">＋ Custom item</button><button class="${menuFilter==='vegetarian'?'active':''}" data-action="menu-filter" data-filter="vegetarian">Veg only</button><button class="${menuFilter==='all'?'active':''}" data-action="menu-filter" data-filter="all">All</button><button class="${menuFilter==='favorites'?'active':''}" data-action="menu-filter" data-filter="favorites">★ Favourites</button></div>${customItemOpen?`<div class="phase-custom-item"><label>Item name<input id="phase-custom-name" placeholder="Custom food item"></label><label>Price (₹)<input id="phase-custom-price" type="number" min="1" placeholder="250"></label><button class="phase-primary" data-action="add-custom-item" data-table="${esc(tableId)}" data-category="${esc(category)}">Add to order</button></div>`:''}<div class="phase-kitchen-menu-layout" data-active-category="${esc(category)}"><nav class="phase-kitchen-category-list" aria-label="Menu categories">${categories.map(item=>`<button class="${item.name===category?'active':''}" data-nav="${prefix}/new-order" data-param-id="${esc(tableId)}" data-param-category="${esc(item.name)}">${esc(item.name)}</button>`).join('')}</nav><div class="phase-kitchen-product-list">${products||'<div class="phase-empty">No matching items in this category.</div>'}</div></div><footer class="phase-kitchen-order-dock"><div><strong>${count} item${count===1?'':'s'}</strong><small>Grand total · ${money(cartTotal)}</small></div><button data-nav="${prefix}/cart" data-param-id="${esc(tableId)}" ${count?'':'disabled'}>Confirm</button></footer></section>`;
  }
  function tablePicker(prefix) {
    if(['restaurant','captain','waiter'].includes(prefix)) return posTablePicker(prefix);
    const tables=prefix==='waiter'?state.tables.filter(t=>t.waiter==='Vikas Kumar'):state.tables;
    return header('Select a table','Tap a table to start the order',`${prefix}/dashboard`)+
      `<div class="phase-order-table-list">${tables.map(t=>`<button class="phase-order-table" data-nav="${prefix}/new-order" data-param-id="${t.id}"><span class="phase-table-number">${t.id}</span><span class="phase-order-table-copy"><strong>${t.id}</strong><small>${t.waiter||'No waiter assigned'} · ${t.status.replace(/_/g,' ')}</small></span><b>＋</b></button>`).join('')}</div>`;
  }
  function newOrder(params, prefix) {
    if(!params.id) return tablePicker(prefix);
    if(['restaurant','captain','waiter'].includes(prefix)) return posMenuScreen(params,prefix);
    const tableId=params.id||'T01';
    const category=params.category||'Starters';
    const query=menuSearch.trim().toLowerCase();
    const items=state.menu.filter(m=>{
      if(m.category!==category||!m.available) return false;
      if(menuFilter==='vegetarian'&&!String(m.tags).toLowerCase().includes('vegetarian')) return false;
      if(menuFilter==='favorites'&&!(m.favorite||['m1','m3'].includes(m.id))) return false;
      return !query||`${m.name} ${m.shortCode||''} ${m.tags||''}`.toLowerCase().includes(query);
    });
    const cart=state.cart[tableId]||{};
    const count=Object.values(cart).reduce((a,b)=>a+b,0);
    const cartTotal=Object.entries(cart).reduce((sum,[id,qty])=>sum+(state.menu.find(m=>m.id===id)?.price||0)*qty,0);
    return header(`New Order · ${tableId}`,'Add items to KOT',`${prefix}/table-detail`,{id:tableId})+
      `<div class="phase-order-context"><span class="phase-table-number">${tableId}</span><span><strong>Restaurant ABC</strong><small>${count} items · ${money(cartTotal)}</small></span><button class="phase-secondary" data-nav="${prefix}/cart" data-param-id="${tableId}">Cart · ${count}</button></div>
       <label class="phase-menu-search"><span aria-hidden="true">⌕</span><input id="phase-menu-search" type="search" value="${esc(menuSearch)}" placeholder="Search by name or short code"></label>
       <div class="phase-quick-filters"><button data-action="toggle-custom-item">＋ Custom item</button><button class="${menuFilter==='vegetarian'?'active':''}" data-action="menu-filter" data-filter="vegetarian">Veg only</button><button class="${menuFilter==='all'?'active':''}" data-action="menu-filter" data-filter="all">All</button><button class="${menuFilter==='favorites'?'active':''}" data-action="menu-filter" data-filter="favorites">★ Favourites</button></div>
       ${customItemOpen?`<div class="phase-custom-item"><label>Item name<input id="phase-custom-name" placeholder="Custom food item"></label><label>Price (₹)<input id="phase-custom-price" type="number" min="1" placeholder="250"></label><button class="phase-primary" data-action="add-custom-item" data-table="${tableId}" data-category="${esc(category)}">Add to order</button></div>`:''}
       <div class="phase-category-row">${state.categories.filter(c=>c.active).map(c=>`<button class="${c.name===category?'active':''}" data-nav="${prefix}/new-order" data-param-id="${tableId}" data-param-category="${c.name}">${esc(c.name)}</button>`).join('')}</div><div class="phase-menu-list">${items.map(m=>{
        const qty=cart[m.id]||0;
        const noteKey=`${tableId}:${m.id}`;
        const note=state.cartNotes[tableId]?.[m.id]||'';
        const isOpen=openItemNotes.has(noteKey);
        const shortCode=m.shortCode||m.name.split(/\s+/).map(w=>w[0]).join('').slice(0,3).toUpperCase();
        return `<article class="phase-menu-item" data-search="${esc(`${m.name} ${shortCode} ${m.tags}`.toLowerCase())}"><span class="phase-food-mark ${String(m.tags).toLowerCase().includes('vegetarian')?'veg':'nonveg'}" aria-label="${String(m.tags).toLowerCase().includes('vegetarian')?'Vegetarian':'Non-vegetarian'}"></span><div class="phase-menu-copy"><strong>${esc(m.name)} ${m.favorite||['m1','m3'].includes(m.id)?'<span class="phase-favorite">★</span>':''}</strong><small>${money(m.price)} · ${esc(shortCode)} · Main Kitchen</small>${qty?`<button class="phase-add-note" data-action="toggle-item-note" data-table="${tableId}" data-id="${m.id}">${note?'✎ Edit kitchen note':'＋ Add kitchen note'}</button>`:''}</div><div class="phase-qty"><button aria-label="Remove one ${esc(m.name)}" data-action="cart-remove" data-table="${tableId}" data-id="${m.id}">−</button><strong>${qty}</strong><button aria-label="Add one ${esc(m.name)}" data-action="cart-add" data-table="${tableId}" data-id="${m.id}">＋</button></div>${qty&&isOpen?`<label class="phase-item-note-label">Kitchen note<textarea data-item-note data-table="${tableId}" data-id="${m.id}" maxlength="120" placeholder="e.g. No onion, less spicy">${esc(note)}</textarea></label>`:''}${qty&&note&&!isOpen?`<p class="phase-item-note-preview">Note: ${esc(note)}</p>`:''}</article>`;
      }).join('')||'<div class="phase-empty">No matching items in this category</div>'}</div><div class="phase-cart-bar"><div><strong>Round 1 · ${count} items</strong><small>Order total · ${money(cartTotal)}</small></div><button data-action="open-cart" data-table="${tableId}" data-prefix="${prefix}">Review →</button></div>`;
  }
  function cartScreen(params, prefix) {
    const tableId=params.id||'T01';
    const cart=state.cart[tableId]||{};
    const items=Object.entries(cart).map(([id,qty])=>({menu:state.menu.find(m=>m.id===id),qty,note:state.cartNotes[tableId]?.[id]||''})).filter(i=>i.menu&&i.qty);
    const sum=items.reduce((n,i)=>n+i.menu.price*i.qty,0);
    return header(`Cart · ${tableId}`,'Review and confirm',`${prefix}/new-order`,{id:tableId})+
      `<div class="phase-cart-items">${items.map(i=>`<div class="phase-cart-item"><div class="phase-cart-item-head"><div><strong>${esc(i.menu.name)}</strong><small>${i.qty} × ${money(i.menu.price)}</small></div><strong>${money(i.qty*i.menu.price)}</strong></div><label class="phase-cart-note">Kitchen note<textarea data-item-note data-table="${tableId}" data-id="${i.menu.id}" maxlength="120" placeholder="Add instruction, e.g. no onion">${esc(i.note)}</textarea></label></div>`).join('')||'<div class="phase-empty">Your cart is empty. Add menu items to continue.</div>'}</div><div class="phase-total-row"><span>Subtotal</span><strong>${money(sum)}</strong></div><div class="phase-cart-bar"><div><strong>${money(sum)}</strong><small>Order total</small></div><button data-action="submit-order" data-table="${tableId}" data-prefix="${prefix}" ${items.length?'':'disabled'}>Send to kitchen</button></div>`;
  }

  function kitchenDashboard() {
    const orders=state.orders.filter(o=>o.status!=='SERVED');
    return kitchenBoard('Kitchen Queue',orders,'ALL');
  }
  function kitchenBoard(title, orders, mode) {
    const activeTab=mode==='ACTIVE'?'active':mode==='READY'?'ready':'all';
    const filteredOrders=orders.filter(order=>{
      if(mode==='ACTIVE') return ['ACCEPTED','IN_PROGRESS','PARTIALLY_READY'].includes(order.status)&&order.items.some(item=>!item.ready);
      if(mode==='READY') return order.items.some(item=>item.ready);
      return true;
    });
    const cards=filteredOrders.map(order=>{
      const readyCount=order.items.filter(item=>item.ready||item.status==='READY').length;
      const allItemsReady=order.items.length>0&&readyCount===order.items.length;
      let action='';
      if(order.status==='NEW') {
        action=`<button class="phase-kitchen-primary" data-action="kot-action" data-id="${esc(order.id)}" data-status="ACCEPTED">Accept KOT</button>`;
      } else if(order.status==='ACCEPTED') {
        action=`<button class="phase-kitchen-primary" data-action="kot-action" data-id="${esc(order.id)}" data-status="IN_PROGRESS">Start preparation</button>`;
      } else if(order.status==='READY'||allItemsReady) {
        action=`<span class="phase-kitchen-ready">✓ Ready for pickup</span>`;
      } else if(['IN_PROGRESS','PARTIALLY_READY'].includes(order.status)) {
        action=`<span class="phase-kitchen-waiting">Mark each item ready as it finishes</span>`;
      }
      const itemRows=order.items.map((item,index)=>{
        const isReady=item.ready||item.status==='READY';
        const menuItem=state.menu.find(m=>m.name===item.name);
        const isVegetarian=String(item.tags||menuItem?.tags||'').toLowerCase().includes('vegetarian');
        const itemStatus=isReady
          ?'<span class="phase-kitchen-item-check">✓ Ready</span>'
          :['IN_PROGRESS','PARTIALLY_READY'].includes(order.status)
            ?`<button class="phase-kitchen-item-ready" data-action="item-ready" data-id="${esc(order.id)}" data-index="${index}" aria-label="Mark ${esc(item.name)} ready">Ready</button>`
            :'';
        return `<div class="phase-kitchen-ticket-item ${isReady?'is-ready':''}"><span class="phase-food-mark ${isVegetarian?'veg':'nonveg'}"></span><div class="phase-kitchen-ticket-copy"><strong>${item.qty} × ${esc(item.name)}</strong>${item.instruction?`<small>${esc(item.instruction)}</small>`:''}</div>${itemStatus}</div>`;
      }).join('');
      const searchText=esc(`${order.id} ${order.table} ${order.items.map(item=>`${item.name} ${item.instruction||''}`).join(' ')}`.toLowerCase());
      return `<article class="phase-kitchen-item ${statusClass(order.status)}" data-kitchen-ticket data-search="${searchText}"><div class="phase-kitchen-item-head"><strong>${esc(order.id)}</strong><span>${esc(order.time)} · ${esc(order.waiter)}</span></div><div class="phase-kitchen-table">${order.table==='TAKE OUT'?'TAKE OUT':`TABLE ${esc(order.table)}`}</div><div class="phase-kitchen-ticket-meta"><span>ORDER ITEMS</span><strong>${readyCount}/${order.items.length} ready</strong></div><div class="phase-kitchen-ticket-items">${itemRows}</div><div class="phase-kitchen-item-footer">${action||`<span class="phase-kitchen-waiting">${badge(order.status)}</span>`}</div></article>`;
    }).join('');
    return `<section class="phase-kitchen-board" aria-label="Kitchen order board"><header class="phase-kitchen-toolbar"><div class="phase-kitchen-brand"><span>🍳</span><div><strong>Kitchen</strong><small>Restaurant ABC · Live KOTs</small></div></div><label class="phase-kitchen-search"><span>⌕</span><input type="search" data-kitchen-search placeholder="Search ticket, table or dish" aria-label="Search kitchen tickets"></label><span class="phase-kitchen-live"><i></i> LIVE</span></header><nav class="phase-kitchen-tabs" aria-label="Kitchen order filters"><button class="${activeTab==='all'?'active':''}" data-nav="kitchen/dashboard">All orders</button><button class="${activeTab==='active'?'active':''}" data-nav="kitchen/active">In progress</button><button class="${activeTab==='ready'?'active':''}" data-nav="kitchen/ready">Ready</button></nav><div class="phase-section-title"><h3>${esc(title)}</h3><span>${filteredOrders.length} ticket${filteredOrders.length===1?'':'s'}</span></div><div class="phase-kitchen-list">${cards||'<div class="phase-empty">No orders in this queue.</div>'}</div></section>`;
  }
  function kitchenActive() {
    const orders=state.orders.filter(o=>['ACCEPTED','IN_PROGRESS','PARTIALLY_READY'].includes(o.status));
    return kitchenBoard('Active Preparation',orders,'ACTIVE');
  }
  function kitchenReady() {
    const orders=state.orders.filter(o=>o.status!=='SERVED'&&o.items.some(item=>item.ready));
    return kitchenBoard('Ready Items',orders,'READY');
  }

  function render() {
    const raw=location.hash.slice(1)||'';
    const [path,query='']=raw.split('?');
    const params={};
    query.split('&').filter(Boolean).forEach(p=>{const [k,v]=p.split('=');params[k]=decodeURIComponent(v||'');});
    if(!['restaurant','captain','waiter','kitchen'].includes(path.split('/')[0])) return;
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    const page=document.getElementById('page-phase2');
    const root=document.getElementById('phase2-root');
    if(!page||!root) return;
    page.classList.add('active');
    const parts=path.split('/');
    const role=parts[0], screen=parts[1]||'dashboard';
    let html='';
    if(role==='restaurant') {
      if(screen==='dashboard') html=restaurantDashboard();
      else if(screen==='staff') html=staffScreen();
      else if(screen==='tables'||screen==='table-detail') html=screen==='table-detail'?tableDetail(params):tablesScreen('restaurant');
      else if(screen==='new-order') html=newOrder(params,'restaurant');
      else if(screen==='cart') html=cartScreen(params,'restaurant');
      else if(screen==='categories') html=categoriesScreen();
      else if(screen==='menu') html=menuScreen();
      else if(screen==='orders') html=ordersScreen('restaurant');
      else if(screen==='billing') html=billingScreen('restaurant');
      else if(screen==='feedback') html=feedbackScreen('restaurant');
      else if(screen==='reports') html=reportsScreen();
      else if(screen==='more') html=header('More','Restaurant tools','restaurant/dashboard')+`<div class="phase-list">${phaseListNav('restaurant/feedback','★','Feedback')}${phaseListNav('restaurant/reports','📊','Reports')}${phaseListNav('staff/home','🔁','Room Service')}</div>`;
    } else if(role==='captain') {
      if(screen==='dashboard') html=captainDashboard();
      else if(screen==='tables'||screen==='table-detail') html=screen==='table-detail'?tableDetail(params):tablesScreen('captain');
      else if(screen==='new-order') html=newOrder(params,'captain');
      else if(screen==='cart') html=cartScreen(params,'captain');
      else if(screen==='waiters') html=waitersScreen();
      else if(screen==='orders') html=ordersScreen('captain');
      else if(screen==='billing') html=billingScreen('captain');
      else if(screen==='feedback') html=feedbackScreen('captain');
      else if(screen==='more') html=header('More','Captain tools','captain/dashboard')+`<div class="phase-list">${phaseListNav('captain/feedback','★','Feedback')}${phaseListNav('staff/home','🔁','Room Service')}</div>`;
    } else if(role==='waiter') {
      if(screen==='dashboard') html=waiterDashboard();
      else if(screen==='tables'||screen==='table-detail') html=screen==='table-detail'?tableDetail(params):tablesScreen('waiter');
      else if(screen==='new-order') html=newOrder(params,'waiter');
      else if(screen==='cart') html=cartScreen(params,'waiter');
      else if(screen==='orders') html=header('My Active Orders','Live KOT status','waiter/dashboard')+waiterOrders();
      else if(screen==='order-detail') html=waiterOrderDetail(params);
      else if(screen==='billing') html=header('Bill Requests','Request status','waiter/dashboard')+`<div class="phase-list">${state.orders.filter(o=>o.waiter==='Vikas Kumar').map(o=>`<div class="phase-list-item"><div><strong>${o.id}</strong><p>Table ${o.table} · ${o.billRequested?'Bill requested':'No bill request'}</p></div>${o.status==='SERVED'&&!o.billRequested?`<button class="phase-mini" data-action="request-bill" data-id="${o.id}">Request bill</button>`:badge(o.billRequested?'BILL REQUESTED':'ORDER ACTIVE')}</div>`).join('')}</div>`;
      else if(screen==='more') html=header('More','Waiter tools','waiter/dashboard')+`<div class="phase-list">${phaseListNav('waiter/orders','🧾','My Orders')}${phaseListNav('staff/home','🔁','Room Service')}</div>`;
    } else if(role==='kitchen') {
      if(screen==='dashboard') html=kitchenDashboard();
      else if(screen==='active') html=kitchenActive();
      else if(screen==='ready') html=kitchenReady();
      else if(screen==='more') html=header('More','Kitchen tools','kitchen/dashboard')+`<div class="phase-list">${phaseListNav('kitchen/active','🔥','Active')}${phaseListNav('kitchen/ready','✓','Ready')}${phaseListNav('staff/home','🔁','Room Service')}</div>`;
    }
    root.innerHTML=html||header('Phase II','Screen not found','restaurant/dashboard');
    window.scrollTo(0,0);
  }
  function phaseListNav(nav,icon,title){return `<button class="phase-list-item" data-nav="${nav}"><div><strong>${icon} ${title}</strong></div><span>›</span></button>`;}

  function toast(message) {
    let el=document.getElementById('phase-toast');
    if(!el){el=document.createElement('div');el.id='phase-toast';el.className='phase-toast';document.body.appendChild(el);}
    el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200);
  }

  document.addEventListener('click',e=>{
    const actionEl=e.target.closest('[data-action]');
    if(!actionEl) return;
    const action=actionEl.dataset.action;
    if(action==='role-switch'){
      if(window.navigate) navigate('login',null,true);
    } else if(action==='toggle-accepting-orders'){
      state.acceptingOrders=!state.acceptingOrders;save();render();
    } else if(action==='waiter-order-filter'){
      waiterOrderFilter=actionEl.dataset.filter||'new';render();
    } else if(action==='pos-table-filter'){
      posTableFilter=actionEl.dataset.filter||'all';render();
    } else if(action==='toggle-staff'){
      const s=state.staff.find(x=>x.id===actionEl.dataset.id);
      if(s){s.active=!s.active;save();render();toast(s.name+(s.active?' activated':' deactivated'));}
    } else if(action==='toggle-category'){
      const c=state.categories.find(x=>x.id===actionEl.dataset.id);
      if(c){c.active=!c.active;save();render();}
    } else if(action==='toggle-menu'){
      const m=state.menu.find(x=>x.id===actionEl.dataset.id);
      if(m){m.available=!m.available;save();render();}
    } else if(action==='add-staff'){
      state.staff.push({id:'s'+Date.now(),name:'New Staff Member',role:'WAITER',outlet:'Restaurant ABC',active:true});save();render();toast('New staff member added');
    } else if(action==='add-category'){
      state.categories.push({id:'c'+Date.now(),name:'New Category',active:true});save();render();toast('Category added');
    } else if(action==='add-menu'){
      state.menu.push({id:'m'+Date.now(),category:'Main Course',name:'New Food Item',price:250,available:true,tags:'Vegetarian'});save();render();toast('Food item added');
    } else if(action==='allocate-table'){
      const t=state.tables.find(x=>x.id===actionEl.dataset.id);
      if(t){t.waiter='Vikas Kumar';t.status=t.status==='AVAILABLE'?'OCCUPIED':t.status;save();render();toast(`Table ${t.id} allocated to Vikas`);}
    } else if(action==='cart-add'||action==='cart-remove'){
      const table=actionEl.dataset.table,id=actionEl.dataset.id;state.cart[table]||(state.cart[table]={});const cart=state.cart[table];cart[id]=(cart[id]||0)+(action==='cart-add'?1:-1);if(cart[id]<=0){delete cart[id];if(state.cartNotes[table])delete state.cartNotes[table][id];openItemNotes.delete(`${table}:${id}`);}save();render();
    } else if(action==='open-cart'){
      if(window.navigate) navigate(`${actionEl.dataset.prefix||'waiter'}/cart`,{id:actionEl.dataset.table});
    } else if(action==='submit-order'){
      const table=actionEl.dataset.table,cart=state.cart[table]||{};
      const items=Object.entries(cart).map(([id,qty])=>({name:state.menu.find(m=>m.id===id)?.name||'Item',qty,ready:false,instruction:state.cartNotes[table]?.[id]||''}));
      if(!items.length){toast('Add at least one item');return;}
      const no=1043+state.orders.length;state.orders.unshift({id:'KOT-'+no,table,waiter:'Vikas Kumar',status:'NEW',time:'Now',billRequested:false,items});const tableData=state.tables.find(t=>t.id===table);if(tableData)tableData.status='OCCUPIED';delete state.cart[table];delete state.cartNotes[table];save();toast('Order submitted · KOT created');if(window.navigate)navigate(`${actionEl.dataset.prefix||'waiter'}/orders`);
    } else if(action==='menu-filter'){
      menuFilter=actionEl.dataset.filter||'all';render();
    } else if(action==='toggle-item-note'){
      const key=`${actionEl.dataset.table}:${actionEl.dataset.id}`;
      if(openItemNotes.has(key))openItemNotes.delete(key);else openItemNotes.add(key);
      render();
    } else if(action==='toggle-custom-item'){
      customItemOpen=!customItemOpen;render();
    } else if(action==='add-custom-item'){
      const name=document.getElementById('phase-custom-name')?.value?.trim()||'';
      const price=Number(document.getElementById('phase-custom-price')?.value);
      if(!name||!Number.isFinite(price)||price<=0){toast('Enter a name and a valid price');return;}
      const id=`custom-${Date.now()}`;
      state.menu.push({id,category:actionEl.dataset.category,name,price,available:true,tags:'Custom item',shortCode:'CUS'});
      state.cart[actionEl.dataset.table]||(state.cart[actionEl.dataset.table]={});
      state.cart[actionEl.dataset.table][id]=1;
      customItemOpen=false;save();render();toast(`${name} added to order`);
    } else if(action==='request-bill'){
      const o=state.orders.find(x=>x.id===actionEl.dataset.id);
      if(o){o.billRequested=true;const t=state.tables.find(x=>x.id===o.table);if(t)t.status='BILL_REQUESTED';save();render();toast('Bill request sent');}
    } else if(action==='mark-served'){
      const o=state.orders.find(x=>x.id===actionEl.dataset.id);
      if(o){o.status='SERVED';save();render();toast(`${o.id} marked served`);}
    } else if(action==='kot-action'){
      const o=state.orders.find(x=>x.id===actionEl.dataset.id);
      if(o){o.status=actionEl.dataset.status;if(o.status==='READY')o.items.forEach(i=>i.ready=true);save();render();toast(o.status==='READY'?'Entire order marked ready':`KOT ${o.status.replace(/_/g,' ').toLowerCase()}`);}
    } else if(action==='item-ready'){
      const o=state.orders.find(x=>x.id===actionEl.dataset.id);
      if(o&&['IN_PROGRESS','PARTIALLY_READY'].includes(o.status)){
        const i=o.items[Number(actionEl.dataset.index)];
        if(i&&!i.ready&&i.status!=='READY'){
          i.ready=true;
          const readyItems=o.items.filter(item=>item.ready||item.status==='READY').length;
          if(readyItems===o.items.length)o.status='READY';
          else if(readyItems>0)o.status='PARTIALLY_READY';
          save();render();toast(o.status==='READY'?'All items ready · KOT ready':'Item marked ready');
        }
      }
    } else if(action==='order-detail'){
      const o=state.orders.find(x=>x.id===actionEl.dataset.id);if(o)toast(`${o.id}: ${o.items.map(i=>i.qty+' × '+i.name).join(', ')}`);
    } else if(action==='bill-preview'){
      const o=state.orders.find(x=>x.id===actionEl.dataset.id);
      if(o){openBillPreview=openBillPreview===o.id?null:o.id;if(!openBillPreview)openBillQr=null;render();}
    } else if(action==='bill-qr'){
      openBillQr=openBillQr===actionEl.dataset.id?null:actionEl.dataset.id;
      render();
    } else if(action==='send-bill-whatsapp'){
      const o=state.orders.find(x=>x.id===actionEl.dataset.id);
      const phone=actionEl.closest('.phase-bill-card')?.querySelector('[data-bill-phone]')?.value.trim()||'';
      if(!o){toast('Bill not found');return;}
      if(!/^\+?[\d\s()-]+$/.test(phone)||phone.replace(/\D/g,'').length<8||phone.replace(/\D/g,'').length>15){
        toast('Enter a valid WhatsApp number with country code');return;
      }
      const subtotal=total(o);
      const tax=subtotal*0.05;
      const digits=phone.replace(/\D/g,'');
      window.open(`https://wa.me/${digits}?text=${encodeURIComponent(billText(o,subtotal,tax))}`,'_blank','noopener,noreferrer');
      toast('Bill ready to send on WhatsApp');
    } else if(action==='copy-link'||action==='share-whatsapp'){
      const url=actionEl.dataset.url||'https://1menus.com/feedback/restaurant-abc';
      if(action==='copy-link'&&navigator.clipboard)navigator.clipboard.writeText(url);
      if(action==='share-whatsapp')window.open('https://wa.me/?text='+encodeURIComponent('Share your feedback: '+url),'_blank');
      toast(action==='copy-link'?'Feedback link copied':'WhatsApp share opened');
    }
  });

  document.addEventListener('input',e=>{
    const note=e.target.closest('[data-item-note]');
    if(note){
      state.cartNotes[note.dataset.table]||(state.cartNotes[note.dataset.table]={});
      state.cartNotes[note.dataset.table][note.dataset.id]=note.value;
      save();
      return;
    }
    if(e.target.id==='phase-menu-search'){
      menuSearch=e.target.value;
      const query=menuSearch.trim().toLowerCase();
      const activeCategory=document.querySelector('.phase-kitchen-menu-layout')?.dataset.activeCategory;
      document.querySelectorAll('.phase-menu-item').forEach(item=>{
        item.hidden=!item.dataset.search.includes(query)||(e.target.matches('[data-pos-menu-search]')&&!query&&item.dataset.category!==activeCategory);
      });
    }
    if(e.target.matches('[data-kitchen-search]')){
      const query=e.target.value.trim().toLowerCase();
      document.querySelectorAll('[data-kitchen-ticket]').forEach(ticket=>{
        ticket.hidden=!ticket.dataset.search.includes(query);
      });
    }
  });

  window.addEventListener('hashchange',render);
  document.addEventListener('DOMContentLoaded',render);
  window.Phase2={state,render,save};
})();
