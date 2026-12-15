import React,{useEffect,useMemo,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {api} from './api';
import './admin.css';
import {
 BarChartIcon, TrendingUpIcon, TicketIcon, BusIcon, MapIcon, DollarIcon, PinIcon,
 UsersIcon, CameraIcon, LogOutIcon, RefreshIcon, DownloadIcon, CheckIcon, BellIcon,
 RupeeIcon, CalendarIcon, ClockIcon
} from './icons';

function RevenueChart({series}){
 const [hoverIdx,setHoverIdx]=useState(series.length?Math.max(0,series.length-1):0);
 useEffect(()=>{setHoverIdx(series.length?Math.max(0,series.length-1):0);},[series]);
 if(!series.length) return <p className="muted">No revenue data yet.</p>;
 const W=620,H=230,padL=46,padR=18,padT=20,padB=32;
 const maxRev=Math.max(100,...series.map(d=>d.revenue));
 const stepX=series.length>1?(W-padL-padR)/(series.length-1):0;
 const pts=series.map((d,i)=>({
  ...d,
  x:padL+i*stepX,
  y:padT+(H-padT-padB)*(1-d.revenue/maxRev)
 }));
 const lineD=pts.map((p,i)=>`${i===0?'M':'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
 const areaD=`${lineD} L ${pts[pts.length-1].x.toFixed(1)} ${H-padB} L ${pts[0].x.toFixed(1)} ${H-padB} Z`;
 const active=pts[Math.min(hoverIdx,pts.length-1)];
 const yTicks=[0,0.25,0.5,0.75,1].map(f=>({val:Math.round(maxRev*f),y:padT+(H-padT-padB)*(1-f)}));

 return <div className="adm-chart-wrap">
  <svg viewBox={`0 0 ${W} ${H}`} className="adm-chart-svg">
   <defs>
    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
     <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.32"/>
     <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02"/>
    </linearGradient>
   </defs>
   {yTicks.map((tk,i)=><g key={i}>
    <line x1={padL} x2={W-padR} y1={tk.y} y2={tk.y} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3"/>
    <text x={padL-8} y={tk.y+4} textAnchor="end" fontSize="10" fill="#94a3b8">₹{tk.val}</text>
   </g>)}
   <path d={areaD} fill="url(#revGrad)"/>
   <path d={lineD} fill="none" stroke="#3b82f6" strokeWidth="2.4"/>
   {active&&<line x1={active.x} x2={active.x} y1={padT} y2={H-padB} stroke="#0f172a" strokeOpacity="0.35" strokeDasharray="3 3"/>}
   {pts.map((p,i)=><g key={i} style={{cursor:'pointer'}} onMouseEnter={()=>setHoverIdx(i)} onClick={()=>setHoverIdx(i)}>
    <circle cx={p.x} cy={p.y} r={i===hoverIdx?5.5:3.5} fill={i===hoverIdx?'#0f172a':'#3b82f6'} stroke="#fff" strokeWidth="2"/>
    {(series.length<=8||i%2===0||i===series.length-1)&&<text x={p.x} y={H-10} textAnchor="middle" fontSize="10" fill="#94a3b8">{p.label}</text>}
   </g>)}
  </svg>
  {active&&<div className="adm-tooltip" style={{left:`${(active.x/W)*100}%`,top:`${(active.y/H)*100}%`}}>
   <b>₹{active.revenue.toFixed(0)}</b>
   <span>{active.tickets} tickets · {active.label}</span>
  </div>}
 </div>;
}

const EMPTY_BUS={
 bus_code:'',registration_number:'',service_type:'PALLE_VELUGU',route_name:'',
 departure_time:'06:00 AM',arrival_time:'10:00 AM',frequency:'Daily',
 driver_name:'K. Appa Rao',driver_phone:'98480-10001',conductor_name:'M. Satyavathi',depot_name:'Paderu Depot',active:true
};

const EMPTY_STAFF={name:'',role:'DRIVER',phone:'',depot_name:'Paderu Depot',assigned_bus_code:'',status:'ACTIVE'};
const EMPTY_STOP={stop_code:'',name_en:'',name_te:'',stop_order:46,lat:18.0815,lng:82.6606};

export default function AdminDashboard(){
 const nav=useNavigate();
 const [email,setEmail]=useState('admin@grambus.local');
 const [password,setPassword]=useState('');
 const [logged,setLogged]=useState(!!localStorage.getItem('grambus_admin_token'));
 const [tab,setTab]=useState('summary');
 const [chartMode,setChartMode]=useState('daily');
 const [mapFilter,setMapFilter]=useState('ALL');
 const [txSearch,setTxSearch]=useState('');
 const [error,setError]=useState('');
 const [msg,setMsg]=useState('');

 // Data states
 const [overview,setOverview]=useState(null);
 const [transactions,setTransactions]=useState([]);
 const [fleet,setFleet]=useState([]);
 const [buses,setBuses]=useState([]);
 const [stops,setStops]=useState([]);
 const [fares,setFares]=useState([]);
 const [fareBusCode,setFareBusCode]=useState('BUS-PADERU-002');
 const [complaints,setComplaints]=useState([]);
 const [users,setUsers]=useState([]);
 const [staff,setStaff]=useState([]);
 const [reportPeriod,setReportPeriod]=useState('daily');
 const [reportRows,setReportRows]=useState([]);
 const [qr,setQr]=useState(null);

 // Forms
 const [busForm,setBusForm]=useState(EMPTY_BUS);
 const [editingBusId,setEditingBusId]=useState(null);
 const [stopForm,setStopForm]=useState(EMPTY_STOP);
 const [routeBusId,setRouteBusId]=useState('');
 const [routeStopIds,setRouteStopIds]=useState([]);
 const [priceEdits,setPriceEdits]=useState({});
 const [replyDrafts,setReplyDrafts]=useState({});
 const [staffForm,setStaffForm]=useState(EMPTY_STAFF);
 const [editingStaffId,setEditingStaffId]=useState(null);
 const [selectedTrackBus,setSelectedTrackBus]=useState(null);

 async function login(e){
  e.preventDefault();setError('');
  try{
   const r=await api('/admin/login',{method:'POST',body:JSON.stringify({email,password})});
   localStorage.setItem('grambus_admin_token',r.token);
   setLogged(true);
  }catch(err){setError(err.message);}
 }

 function logout(){localStorage.removeItem('grambus_admin_token');setLogged(false);}

 async function loadCore(){
  setError('');
  try{
   const [ov,tx,fl]=await Promise.all([api('/admin/overview'),api('/admin/transactions'),api('/admin/fleet-live')]);
   setOverview(ov);setTransactions(tx);setFleet(fl);
   if(fl.length&&!selectedTrackBus) setSelectedTrackBus(fl[0]);
  }catch(err){setError(err.message);}
 }

 async function loadBusesAndStops(){
  const [b,s]=await Promise.all([api('/admin/buses'),api('/admin/stops')]);
  setBuses(b);setStops(s);
  if(b.length&&!routeBusId) setRouteBusId(String(b[0].id));
 }

 async function loadFares(code){
  const list=await api(`/admin/fares${code?`?busCode=${encodeURIComponent(code)}`:''}`);
  setFares(list);
 }

 async function loadComplaints(){setComplaints(await api('/admin/complaints'));}
 async function loadUsersStaff(){
  const [u,st]=await Promise.all([api('/admin/users'),api('/admin/staff')]);
  setUsers(u);setStaff(st);
 }
 async function loadReports(p){
  const r=await api(`/admin/reports?period=${p}`);
  setReportRows(r.rows||[]);
 }

 useEffect(()=>{if(logged) loadCore();},[logged]);
 useEffect(()=>{
  if(!logged)return;
  if(tab==='buses'||tab==='routes'||tab==='prices') loadBusesAndStops().catch(e=>setError(e.message));
  if(tab==='prices') loadFares(fareBusCode).catch(e=>setError(e.message));
  if(tab==='complaints') loadComplaints().catch(e=>setError(e.message));
  if(tab==='users') loadUsersStaff().catch(e=>setError(e.message));
  if(tab==='reports') loadReports(reportPeriod).catch(e=>setError(e.message));
  if(tab==='track'||tab==='transactions'||tab==='summary') loadCore();
 },[logged,tab,fareBusCode,reportPeriod]);

 // Load assigned stops whenever routeBusId changes
 useEffect(()=>{
  if(!logged||tab!=='routes'||!routeBusId||!buses.length)return;
  const bObj=buses.find(b=>String(b.id)===String(routeBusId));
  if(!bObj)return;
  api(`/buses/${encodeURIComponent(bObj.bus_code)}/stops`)
   .then(list=>setRouteStopIds(list.map(x=>Number(x.id))))
   .catch(()=>setRouteStopIds([]));
 },[logged,tab,routeBusId,buses]);

 function flash(text){setMsg(text);setTimeout(()=>setMsg(''),3500);}

 // Bus CRUD handlers
 async function saveBus(e){
  e.preventDefault();setError('');
  try{
   if(editingBusId){
    await api(`/admin/buses/${editingBusId}`,{method:'PUT',body:JSON.stringify(busForm)});
    flash('Bus updated successfully');
   }else{
    await api('/admin/buses',{method:'POST',body:JSON.stringify(busForm)});
    flash('New bus added successfully');
   }
   setBusForm(EMPTY_BUS);setEditingBusId(null);
   await loadBusesAndStops();await loadCore();
  }catch(err){setError(err.message);}
 }

 async function removeBus(id){
  if(!window.confirm('Delete or archive this bus?'))return;
  try{
   const r=await api(`/admin/buses/${id}`,{method:'DELETE'});
   flash(r.message||'Bus deleted');
   await loadBusesAndStops();await loadCore();
  }catch(err){setError(err.message);}
 }

 async function makeQr(code){
  try{setQr(await api(`/admin/bus-qr/${encodeURIComponent(code)}`));}
  catch(err){setError(err.message);}
 }

 // Stop & Route handlers
 async function addStop(e){
  e.preventDefault();setError('');
  try{
   await api('/admin/stops',{method:'POST',body:JSON.stringify(stopForm)});
   setStopForm(EMPTY_STOP);flash('New stop added');
   await loadBusesAndStops();
  }catch(err){setError(err.message);}
 }

 async function deleteStop(id){
  if(!window.confirm('Delete this bus stop?'))return;
  try{await api(`/admin/stops/${id}`,{method:'DELETE'});flash('Stop deleted');await loadBusesAndStops();}
  catch(err){setError(err.message);}
 }

 async function saveRouteStops(){
  setError('');
  try{
   await api(`/admin/buses/${routeBusId}/stops`,{method:'PUT',body:JSON.stringify({stopIds:routeStopIds})});
   flash('Bus route stops & auto-fares updated!');
   await loadBusesAndStops();
  }catch(err){setError(err.message);}
 }

 // Fare update
 async function saveFarePrice(f){
  const draft=priceEdits[f.id];
  if(!draft)return;
  try{
   await api(`/admin/fares/${f.id}`,{method:'PUT',body:JSON.stringify({amount:Number(draft.amount),distance_km:Number(draft.distance_km)})});
   flash(`Updated ${f.from_stop} → ${f.to_stop} to ₹${draft.amount}`);
   await loadFares(fareBusCode);
  }catch(err){setError(err.message);}
 }

 // Complaints update
 async function updateComplaint(c,status){
  const reply=replyDrafts[c.id]??c.admin_reply??'';
  try{
   await api(`/admin/complaints/${c.id}`,{method:'PATCH',body:JSON.stringify({status,admin_reply:reply})});
   flash(`Complaint #${c.id} marked ${status}`);
   await loadComplaints();await loadCore();
  }catch(err){setError(err.message);}
 }

 // Staff CRUD
 async function saveStaff(e){
  e.preventDefault();setError('');
  try{
   if(editingStaffId){
    await api(`/admin/staff/${editingStaffId}`,{method:'PUT',body:JSON.stringify(staffForm)});
    flash('Staff updated');
   }else{
    await api('/admin/staff',{method:'POST',body:JSON.stringify(staffForm)});
    flash('Staff member added');
   }
   setStaffForm(EMPTY_STAFF);setEditingStaffId(null);
   await loadUsersStaff();await loadCore();
  }catch(err){setError(err.message);}
 }

 async function deleteStaff(id){
  if(!window.confirm('Delete this staff member?'))return;
  try{await api(`/admin/staff/${id}`,{method:'DELETE'});flash('Staff removed');await loadUsersStaff();}
  catch(err){setError(err.message);}
 }

 async function deleteUser(id){
  if(!window.confirm('Remove this user account?'))return;
  try{await api(`/admin/users/${id}`,{method:'DELETE'});flash('User removed');await loadUsersStaff();await loadCore();}
  catch(err){setError(err.message);}
 }

 function exportCsv(){
  const headers=['Period','Total Bookings','Valid Tickets','Total Revenue (INR)','QR Scans'];
  const lines=[headers.join(','),...reportRows.map(r=>`"${r.label}",${r.total_bookings},${r.valid_tickets},${r.total_revenue},${r.qr_scans}`)];
  const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8;'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`grambus-${reportPeriod}-report.csv`;
  a.click();
 }

 const filteredTx=useMemo(()=>{
  const q=txSearch.trim().toLowerCase();
  if(!q)return transactions;
  return transactions.filter(x=>`${x.passenger_name} ${x.ticket_ref} ${x.bus_code} ${x.from_stop} ${x.to_stop} ${x.status}`.toLowerCase().includes(q));
 },[transactions,txSearch]);

 const filteredFleet=useMemo(()=>{
  if(mapFilter==='ON_GOING') return fleet.filter(b=>b.status==='ON_GOING');
  if(mapFilter==='DELAYED') return fleet.filter(b=>b.status==='DELAYED');
  return fleet;
 },[fleet,mapFilter]);

 // Project lat/lng into mini-map % box (ASR District + Vizag bounds)
 function projectPin(lat,lng){
  const minLat=17.25,maxLat=18.42,minLng=80.90,maxLng=83.38;
  const x=Math.min(92,Math.max(8,((lng-minLng)/(maxLng-minLng))*100));
  const y=Math.min(88,Math.max(14,(1-(lat-minLat)/(maxLat-minLat))*100));
  return {left:`${x}%`,top:`${y}%`};
 }

 if(!logged){
  return <main className="container narrow">
   <form className="panel" onSubmit={login}>
    <p className="eyebrow">GRAMBUS CONTROL CENTRE</p>
    <h1>Admin Sign In</h1>
    <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter admin password"/></label>
    <button className="primary">Sign in to Admin Dashboard</button>
    {error&&<p className="error">{error}</p>}
    <p className="muted">Demo credentials: <code>admin@grambus.local</code> / <code>ChangeMe123!</code></p>
   </form>
  </main>;
 }

 const k=overview?.kpis||{};
 const navTitles={
  summary:'Report Summary',reports:'Daily & Monthly Reports',transactions:'QR Ticket Transactions',
  buses:'Bus Units Management',routes:'Routes & Bus Stops',prices:'Ticket Prices (Fares)',
  track:'Live Fleet Tracking',complaints:'Passenger Complaints',users:'Users & Staff Management'
 };

 return <div className="adm-shell">
  <aside className="adm-side">
   <div className="adm-brand"><span className="adm-brand-mark"><BusIcon size={16}/></span> GRAMBUS</div>
   <div className="adm-sec">Report</div>
   <button type="button" className={`adm-nav-btn${tab==='summary'?' active':''}`} onClick={()=>setTab('summary')}><span className="adm-nav-left"><BarChartIcon size={16}/> Summary</span></button>
   <button type="button" className={`adm-nav-btn${tab==='reports'?' active':''}`} onClick={()=>setTab('reports')}><span className="adm-nav-left"><TrendingUpIcon size={16}/> Finance &amp; Reports</span></button>
   <button type="button" className={`adm-nav-btn${tab==='transactions'?' active':''}`} onClick={()=>setTab('transactions')}><span className="adm-nav-left"><TicketIcon size={16}/> QR Ticket Orders</span></button>

   <div className="adm-sec">Data &amp; Manage</div>
   <button type="button" className={`adm-nav-btn${tab==='buses'?' active':''}`} onClick={()=>setTab('buses')}><span className="adm-nav-left"><BusIcon size={16}/> Bus Units</span></button>
   <button type="button" className={`adm-nav-btn${tab==='routes'?' active':''}`} onClick={()=>setTab('routes')}><span className="adm-nav-left"><MapIcon size={16}/> Route Schedules</span></button>
   <button type="button" className={`adm-nav-btn${tab==='prices'?' active':''}`} onClick={()=>setTab('prices')}><span className="adm-nav-left"><DollarIcon size={16}/> Ticket Prices</span></button>
   <button type="button" className={`adm-nav-btn${tab==='track'?' active':''}`} onClick={()=>setTab('track')}><span className="adm-nav-left"><PinIcon size={16}/> Track Buses</span></button>
   <button type="button" className={`adm-nav-btn${tab==='complaints'?' active':''}`} onClick={()=>setTab('complaints')}>
    <span className="adm-nav-left"><BellIcon size={16}/> Complaints</span>
    {k.open_complaints>0&&<span className="adm-badge">{k.open_complaints}</span>}
   </button>
   <button type="button" className={`adm-nav-btn${tab==='users'?' active':''}`} onClick={()=>setTab('users')}><span className="adm-nav-left"><UsersIcon size={16}/> Users &amp; Staff</span></button>

   <div className="adm-side-foot">
    <button type="button" className="adm-nav-btn" onClick={()=>nav('/validate')}><span className="adm-nav-left"><CameraIcon size={16}/> QR Validator</span></button>
    <button type="button" className="adm-nav-btn" onClick={logout}><span className="adm-nav-left"><LogOutIcon size={16}/> Logout</span></button>
    <div className="adm-profile">
     <div className="adm-avatar">A</div>
     <div><b>GramBus Admin</b><small>ASR Control Centre</small></div>
    </div>
   </div>
  </aside>

  <section className="adm-main">
   <div className="adm-topbar">
    <h1>{navTitles[tab]}</h1>
    <div className="adm-top-right">
     <span className="adm-date-pill"><CalendarIcon size={14}/> <span>{new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span></span>
     <button type="button" className="adm-btn-sm" onClick={loadCore}><RefreshIcon size={13}/> <span>Refresh</span></button>
     <button type="button" className="adm-bell" onClick={()=>setTab('complaints')} title="Passenger Complaints">
      <BellIcon size={17}/>{k.open_complaints>0&&<span className="adm-bell-dot">{k.open_complaints}</span>}
     </button>
    </div>
   </div>

   {error&&<p className="error" style={{marginBottom:14}}>{error}</p>}
   {msg&&<div className="success" style={{marginTop:0,marginBottom:14}}>✓ {msg}</div>}

   {/* 1. SUMMARY DASHBOARD (AVGBUS-INSPIRED LAYOUT) */}
   {tab==='summary'&&<>
    <div className="adm-summary-top">
     <div className="adm-kpi-stack">
      <div className="adm-kpi-card">
       <div className="adm-kpi-icon rev"><RupeeIcon size={22}/></div>
       <div className="adm-kpi-body"><strong>₹{Number(k.total_revenue||0).toFixed(0)}</strong><small>Total Revenue</small></div>
       <span className="adm-trend up">Today ₹{Number(k.today_revenue||0).toFixed(0)}</span>
      </div>
      <div className="adm-kpi-card">
       <div className="adm-kpi-icon cal"><CalendarIcon size={22}/></div>
       <div className="adm-kpi-body"><strong>{k.today_tickets||0}</strong><small>Daily Bookings (Today)</small></div>
       <span className="adm-trend up">{k.valid_tickets||0} valid</span>
      </div>
      <div className="adm-kpi-card">
       <div className="adm-kpi-icon tkt"><TicketIcon size={22}/></div>
       <div className="adm-kpi-body"><strong>{k.total_tickets||0}</strong><small>Total Ticket Sales</small></div>
       <span className="adm-trend up">{k.total_qr_scans||0} QR scans</span>
      </div>
      <div className="adm-kpi-card">
       <div className="adm-kpi-icon usr"><UsersIcon size={22}/></div>
       <div className="adm-kpi-body"><strong>{k.total_users||0} / {k.active_buses||0}</strong><small>Users · Active Buses</small></div>
       <span className={`adm-trend ${k.open_complaints>0?'warn':'up'}`}>{k.open_complaints||0} complaints</span>
      </div>
     </div>

     <div className="adm-card">
      <div className="adm-card-head">
       <h2>Revenue</h2>
       <div className="adm-seg">
        <button type="button" className={chartMode==='daily'?'active':''} onClick={()=>setChartMode('daily')}>Daily (14d)</button>
        <button type="button" className={chartMode==='monthly'?'active':''} onClick={()=>setChartMode('monthly')}>Monthly</button>
       </div>
      </div>
      <RevenueChart series={chartMode==='daily'?(overview?.dailySeries||[]):(overview?.monthlySeries||[])}/>
     </div>
    </div>

    <div className="adm-summary-bot">
     <div className="adm-card">
      <div className="adm-card-head">
       <h3>New Purchase Ticket</h3>
       <input type="search" value={txSearch} onChange={e=>setTxSearch(e.target.value)} placeholder="Search passenger, bus, stop…" style={{maxWidth:220,padding:'7px 11px',borderRadius:9,border:'1px solid var(--border-strong)',background:'var(--surface)',color:'var(--text)',fontSize:12.5}}/>
      </div>
      <div className="adm-purchase-list">
       {filteredTx.length===0&&<p className="muted">No ticket purchases yet.</p>}
       {filteredTx.slice(0,10).map(tx=><div className="adm-purchase-row" key={tx.ticket_ref}>
        <div><b>{tx.passenger_name}</b><small>#{tx.ticket_ref.slice(0,8)}</small></div>
        <div><b><CalendarIcon size={13}/> <span>{tx.travel_date} · {tx.travel_time}</span></b><small><PinIcon size={12}/> <span>{tx.from_stop} → {tx.to_stop}</span></small></div>
        <div style={{textAlign:'right'}}><b>₹{Number(tx.fare_amount).toFixed(0)}</b><small>{tx.service_type.replaceAll('_',' ')}</small></div>
       </div>)}
      </div>
     </div>

     <div className="adm-card">
      <div className="adm-card-head">
       <h3>Live Location Bus</h3>
       <div className="adm-seg">
        <button type="button" className={mapFilter==='ALL'?'active':''} onClick={()=>setMapFilter('ALL')}>All Bus</button>
        <button type="button" className={mapFilter==='ON_GOING'?'active':''} onClick={()=>setMapFilter('ON_GOING')}>On Going</button>
        <button type="button" className={mapFilter==='DELAYED'?'active':''} onClick={()=>setMapFilter('DELAYED')}>Delayed</button>
       </div>
      </div>
      <div className="adm-minimap">
       <div className="adm-minimap-grid"/>
       {filteredFleet.slice(0,12).map(b=><button key={b.bus_code} type="button" className={`adm-pin${b.status==='DELAYED'?' delayed':''}`} style={projectPin(b.lat,b.lng)} title={`${b.bus_code} • ${b.currentStop} → ${b.nextStop} (${b.speedKmh} km/h)`} onClick={()=>{setSelectedTrackBus(b);setTab('track');}}>
        {b.bus_code.replace('BUS-','')}
       </button>)}
       <button type="button" className="adm-map-cta" onClick={()=>setTab('track')}><PinIcon size={13}/> <span>{filteredFleet.length} Buses · See Details ›</span></button>
      </div>
     </div>
    </div>
   </>}

   {/* 2. BUS UNITS (ADD / EDIT / DELETE + QR) */}
   {tab==='buses'&&<>
    <div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head">
      <h2>{editingBusId?'Edit Bus':'Add New Bus'}</h2>
      {editingBusId&&<button type="button" className="adm-btn-sm" onClick={()=>{setEditingBusId(null);setBusForm(EMPTY_BUS);}}>Cancel Edit</button>}
     </div>
     <form onSubmit={saveBus}>
      <div className="adm-form-grid">
       <label>Bus Code<input required value={busForm.bus_code} onChange={e=>setBusForm({...busForm,bus_code:e.target.value})} placeholder="e.g. BUS-ASR-031"/></label>
       <label>Registration No.<input required value={busForm.registration_number} onChange={e=>setBusForm({...busForm,registration_number:e.target.value})} placeholder="AP 39 ASR 0031"/></label>
       <label>Service Type<select value={busForm.service_type} onChange={e=>setBusForm({...busForm,service_type:e.target.value})}><option value="PALLE_VELUGU">PALLE_VELUGU</option><option value="EXPRESS">EXPRESS</option><option value="ULTRA_DELUXE">ULTRA_DELUXE</option></select></label>
       <label style={{gridColumn:'span 2'}}>Route Name<input required value={busForm.route_name} onChange={e=>setBusForm({...busForm,route_name:e.target.value})} placeholder="Paderu – Araku Valley – Visakhapatnam"/></label>
       <label>Depot<input value={busForm.depot_name} onChange={e=>setBusForm({...busForm,depot_name:e.target.value})}/></label>
       <label>Departure<input value={busForm.departure_time} onChange={e=>setBusForm({...busForm,departure_time:e.target.value})}/></label>
       <label>Arrival<input value={busForm.arrival_time} onChange={e=>setBusForm({...busForm,arrival_time:e.target.value})}/></label>
       <label>Frequency<input value={busForm.frequency} onChange={e=>setBusForm({...busForm,frequency:e.target.value})}/></label>
       <label>Driver Name<input value={busForm.driver_name} onChange={e=>setBusForm({...busForm,driver_name:e.target.value})}/></label>
       <label>Driver Phone<input value={busForm.driver_phone} onChange={e=>setBusForm({...busForm,driver_phone:e.target.value})}/></label>
       <label>Conductor<input value={busForm.conductor_name} onChange={e=>setBusForm({...busForm,conductor_name:e.target.value})}/></label>
      </div>
      <div className="card-actions" style={{marginTop:14}}>
       <button className="primary">{editingBusId?'Save Bus Changes':'+ Add Bus'}</button>
      </div>
     </form>
    </div>

    {qr&&<div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head"><h3>Generated Bus QR Sticker</h3><button type="button" className="adm-btn-sm" onClick={()=>setQr(null)}>Close</button></div>
     <div className="qr-result"><img src={qr.dataUrl} alt="Bus QR"/><code>{qr.url}</code></div>
    </div>}

    <div className="adm-card">
     <div className="adm-card-head"><h2>All Bus Units ({buses.length})</h2></div>
     <div className="table-wrap"><table><thead><tr><th>Bus Code</th><th>Reg No.</th><th>Type</th><th>Route &amp; Schedule</th><th>Driver / Depot</th><th>Stops</th><th>Actions</th></tr></thead>
      <tbody>{buses.map(b=><tr key={b.id}>
       <td><b>{b.bus_code}</b>{!b.active&&<span className="muted"> (Archived)</span>}</td>
       <td>{b.registration_number}</td>
       <td><span className={`svc-badge ${b.service_type}`}>{b.service_type.replaceAll('_',' ')}</span></td>
       <td><div>{b.route_name}</div><small className="muted" style={{display:'inline-flex',alignItems:'center',gap:4}}><ClockIcon size={12}/> <span>{b.departure_time} – {b.arrival_time}</span></small></td>
       <td><div>{b.driver_name}</div><small className="muted">{b.depot_name}</small></td>
       <td>{b.stop_count}</td>
       <td><div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        <button type="button" className="adm-btn-sm" onClick={()=>{setEditingBusId(b.id);setBusForm({...b});window.scrollTo({top:0,behavior:'smooth'});}}>Edit</button>
        <button type="button" className="adm-btn-sm" onClick={()=>makeQr(b.bus_code)}>QR</button>
        <button type="button" className="adm-btn-sm danger" onClick={()=>removeBus(b.id)}>Delete</button>
       </div></td>
      </tr>)}</tbody></table></div>
    </div>
   </>}

   {/* 3. ROUTES & STOPS MANAGEMENT */}
   {tab==='routes'&&<>
    <div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head"><h2>Assign Stops to a Bus Route</h2></div>
     <div className="filter-row">
      <select value={routeBusId} onChange={e=>setRouteBusId(e.target.value)} style={{maxWidth:460,padding:10,borderRadius:10,border:'1px solid var(--border-strong)',background:'var(--surface)',color:'var(--text)'}}>
       {buses.map(b=><option key={b.id} value={b.id}>{b.bus_code} · {b.service_type} · {b.route_name}</option>)}
      </select>
      <button type="button" className="primary" style={{marginTop:0}} onClick={saveRouteStops}><DownloadIcon size={14}/> <span>Save Route Stops ({routeStopIds.length} selected)</span></button>
     </div>
     <div className="adm-stop-picker">
      {stops.map(s=>{
       const checked=routeStopIds.includes(Number(s.id));
       return <label key={s.id} className="adm-stop-check">
        <input type="checkbox" checked={checked} onChange={()=>{
         setRouteStopIds(prev=>checked?prev.filter(x=>x!==Number(s.id)):[...prev,Number(s.id)]);
        }}/>
        <span><b>{s.name_en}</b><br/><small className="muted">{s.name_te}</small></span>
       </label>;
      })}
     </div>
    </div>

    <div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head"><h2>Add New Bus Stop</h2></div>
     <form onSubmit={addStop}>
      <div className="adm-form-grid">
       <label>Stop Code<input required value={stopForm.stop_code} onChange={e=>setStopForm({...stopForm,stop_code:e.target.value})} placeholder="ASR-STOP-46"/></label>
       <label>Stop Name (English)<input required value={stopForm.name_en} onChange={e=>setStopForm({...stopForm,name_en:e.target.value})} placeholder="e.g. Narsipatnam"/></label>
       <label>Stop Name (Telugu)<input required value={stopForm.name_te} onChange={e=>setStopForm({...stopForm,name_te:e.target.value})} placeholder="ఉదా: నర్సీపట్నం"/></label>
       <label>Stop Order<input type="number" value={stopForm.stop_order} onChange={e=>setStopForm({...stopForm,stop_order:e.target.value})}/></label>
       <label>Latitude<input type="number" step="0.0001" value={stopForm.lat} onChange={e=>setStopForm({...stopForm,lat:e.target.value})}/></label>
       <label>Longitude<input type="number" step="0.0001" value={stopForm.lng} onChange={e=>setStopForm({...stopForm,lng:e.target.value})}/></label>
      </div>
      <button className="primary" style={{marginTop:12}}>+ Add Bus Stop</button>
     </form>
    </div>

    <div className="adm-card">
     <div className="adm-card-head"><h2>All Stops ({stops.length})</h2></div>
     <div className="table-wrap"><table><thead><tr><th>Code</th><th>English</th><th>Telugu</th><th>Order</th><th>GPS</th><th>Action</th></tr></thead>
      <tbody>{stops.map(s=><tr key={s.id}>
       <td><code>{s.stop_code}</code></td><td><b>{s.name_en}</b></td><td>{s.name_te}</td><td>{s.stop_order}</td>
       <td>{s.lat?`${Number(s.lat).toFixed(3)}, ${Number(s.lng).toFixed(3)}`:'—'}</td>
       <td><button type="button" className="adm-btn-sm danger" onClick={()=>deleteStop(s.id)}>Delete</button></td>
      </tr>)}</tbody></table></div>
    </div>
   </>}

   {/* 4. SET TICKET PRICES */}
   {tab==='prices'&&<div className="adm-card">
    <div className="adm-card-head">
     <h2>Set Ticket Prices &amp; Distances</h2>
     <select value={fareBusCode} onChange={e=>setFareBusCode(e.target.value)} style={{maxWidth:360,padding:9,borderRadius:9,border:'1px solid var(--border-strong)',background:'var(--surface)',color:'var(--text)'}}>
      {buses.map(b=><option key={b.bus_code} value={b.bus_code}>{b.bus_code} · {b.service_type} · {b.route_name.slice(0,45)}</option>)}
     </select>
    </div>
    <div className="table-wrap"><table><thead><tr><th>Bus</th><th>From Stop</th><th>To Stop</th><th>Distance (km)</th><th>Price (₹)</th><th>Action</th></tr></thead>
     <tbody>{fares.map(f=>{
      const d=priceEdits[f.id]||{amount:f.amount,distance_km:f.distance_km};
      return <tr key={f.id}>
       <td><code>{f.bus_code}</code></td>
       <td>{f.from_stop}</td>
       <td>{f.to_stop}</td>
       <td><input type="number" step="0.5" value={d.distance_km} onChange={e=>setPriceEdits({...priceEdits,[f.id]:{...d,distance_km:e.target.value}})} style={{width:86,padding:6,borderRadius:7,border:'1px solid var(--border-strong)',background:'var(--surface)',color:'var(--text)'}}/></td>
       <td><input type="number" step="1" value={d.amount} onChange={e=>setPriceEdits({...priceEdits,[f.id]:{...d,amount:e.target.value}})} style={{width:86,padding:6,borderRadius:7,border:'1px solid var(--border-strong)',background:'var(--surface)',color:'var(--text)'}}/></td>
       <td><button type="button" className="adm-btn-sm primary" onClick={()=>saveFarePrice(f)}>Save ₹</button></td>
      </tr>;
     })}</tbody></table></div>
   </div>}

   {/* 5. QR TICKET TRANSACTIONS & DAILY BOOKINGS */}
   {tab==='transactions'&&<div className="adm-card">
    <div className="adm-card-head">
     <h2>QR Ticket Transactions &amp; Bookings ({filteredTx.length})</h2>
     <div style={{display:'flex',gap:8,alignItems:'center'}}>
      <input type="search" value={txSearch} onChange={e=>setTxSearch(e.target.value)} placeholder="Search ref, passenger, bus…" style={{padding:'8px 12px',borderRadius:9,border:'1px solid var(--border-strong)',background:'var(--surface)',color:'var(--text)'}}/>
      <button type="button" className="adm-btn-sm primary" onClick={()=>nav('/validate')}><CameraIcon size={13}/> <span>Open QR Scanner</span></button>
     </div>
    </div>
    <div className="table-wrap"><table><thead><tr><th>Ticket Ref</th><th>Passenger</th><th>Bus</th><th>Journey</th><th>Date &amp; Time</th><th>km</th><th>Fare</th><th>Mode</th><th>QR Scans</th><th>Status</th></tr></thead>
     <tbody>{filteredTx.map(x=><tr key={x.ticket_ref}>
      <td><code>{x.ticket_ref.slice(0,8)}…</code></td>
      <td><b>{x.passenger_name}</b><br/><small className="muted">{x.is_guest?'Guest':'Registered'}</small></td>
      <td>{x.bus_code}</td>
      <td>{x.from_stop} → {x.to_stop}</td>
      <td>{x.travel_date} · {x.travel_time}</td>
      <td>{Number(x.distance_km||0).toFixed(1)}</td>
      <td><b>₹{Number(x.fare_amount).toFixed(0)}</b></td>
      <td><span className="offline-badge">{x.payment_mode}</span></td>
      <td>{x.scan_count}×</td>
      <td><span className={`status-badge ${x.status}`}>{x.status}</span></td>
     </tr>)}</tbody></table></div>
   </div>}

   {/* 6. LIVE TRACK BUSES (FLEET) */}
   {tab==='track'&&<>
    {selectedTrackBus&&<div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head">
      <div><h2><PinIcon size={20}/> {selectedTrackBus.bus_code} ({selectedTrackBus.registration_number})</h2><small className="muted">Driver: {selectedTrackBus.driver_name} ({selectedTrackBus.driver_phone}) · {selectedTrackBus.depot_name}</small></div>
      <a className="adm-btn-sm primary" href={selectedTrackBus.googleMapsUrl} target="_blank" rel="noreferrer"><MapIcon size={14}/> <span>Open Google Maps</span></a>
     </div>
     <iframe className="map-frame" title="Admin Live Bus Map" src={`https://maps.google.com/maps?q=${selectedTrackBus.lat},${selectedTrackBus.lng}&z=12&output=embed`} loading="lazy"/>
    </div>}
    <div className="adm-card">
     <div className="adm-card-head"><h2>Active Fleet Telemetry ({fleet.length} Buses)</h2></div>
     <div className="table-wrap"><table><thead><tr><th>Bus</th><th>Service</th><th>Current → Next Stop</th><th>GPS</th><th>Speed</th><th>Driver</th><th>Status</th><th>Map</th></tr></thead>
      <tbody>{fleet.map(b=><tr key={b.bus_code}>
       <td><b>{b.bus_code}</b><br/><small className="muted">{b.registration_number}</small></td>
       <td><span className={`svc-badge ${b.service_type}`}>{b.service_type.replaceAll('_',' ')}</span></td>
       <td>{b.currentStop} → <b>{b.nextStop}</b></td>
       <td><code>{b.lat}, {b.lng}</code></td>
       <td>{b.speedKmh} km/h</td>
       <td>{b.driver_name}<br/><small className="muted">{b.driver_phone}</small></td>
       <td><span className={`live-pill${b.status==='DELAYED'?' delay':''}`}>{b.status==='DELAYED'?`+${b.delayMins}m Delay`:'On Time'}</span></td>
       <td><button type="button" className="adm-btn-sm primary" onClick={()=>{setSelectedTrackBus(b);window.scrollTo({top:0,behavior:'smooth'});}}>Locate</button></td>
      </tr>)}</tbody></table></div>
    </div>
   </>}

   {/* 7. PASSENGER COMPLAINTS */}
   {tab==='complaints'&&<div className="adm-card">
    <div className="adm-card-head"><h2>Passenger Complaints ({complaints.length})</h2></div>
    <div className="recent-list">
     {complaints.length===0&&<p className="muted">No complaints recorded.</p>}
     {complaints.map(c=><div className="nearest-card" key={c.id}>
      <div className="nearest-top">
       <div><b>#{c.id} · {c.passenger_name}</b> {c.passenger_phone&&<span className="muted">({c.passenger_phone})</span>} {c.bus_code&&<span className="offline-badge">{c.bus_code}</span>} <span className="stop-chip">{c.category}</span></div>
       <span className={`status-badge ${c.status==='RESOLVED'?'VALID':c.status==='IN_PROGRESS'?'PENDING':'CANCELLED'}`}>{c.status}</span>
      </div>
      <p style={{margin:'4px 0'}}>{c.message}</p>
      <div className="filter-row" style={{marginBottom:0}}>
       <input value={replyDrafts[c.id]??c.admin_reply??''} onChange={e=>setReplyDrafts({...replyDrafts,[c.id]:e.target.value})} placeholder="Write admin response / resolution note…" style={{padding:'8px 11px',borderRadius:9,border:'1px solid var(--border-strong)',background:'var(--surface)',color:'var(--text)'}}/>
       <button type="button" className="adm-btn-sm" onClick={()=>updateComplaint(c,'IN_PROGRESS')}>In Progress</button>
       <button type="button" className="adm-btn-sm primary" onClick={()=>updateComplaint(c,'RESOLVED')}><CheckIcon size={13}/> <span>Resolve</span></button>
      </div>
     </div>)}
    </div>
   </div>}

   {/* 8. DAILY & MONTHLY REPORTS */}
   {tab==='reports'&&<>
    <div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head">
      <h2>Revenue &amp; Bookings Report ({reportPeriod==='daily'?'Daily — Last 14 Days':'Monthly — Last 6 Months'})</h2>
      <div style={{display:'flex',gap:8}}>
       <div className="adm-seg">
        <button type="button" className={reportPeriod==='daily'?'active':''} onClick={()=>setReportPeriod('daily')}>Daily Report</button>
        <button type="button" className={reportPeriod==='monthly'?'active':''} onClick={()=>setReportPeriod('monthly')}>Monthly Report</button>
       </div>
       <button type="button" className="adm-btn-sm primary" onClick={exportCsv}>⬇ Export CSV</button>
      </div>
     </div>
     <div className="table-wrap"><table><thead><tr><th>Period</th><th>Total Bookings</th><th>Valid Tickets</th><th>QR Scans</th><th>Total Revenue</th></tr></thead>
      <tbody>{reportRows.map(r=><tr key={r.period_key}>
       <td><b>{r.label}</b></td><td>{r.total_bookings}</td><td>{r.valid_tickets}</td><td>{r.qr_scans}</td><td><b>₹{Number(r.total_revenue).toFixed(2)}</b></td>
      </tr>)}</tbody></table></div>
    </div>

    <div className="adm-card">
     <div className="adm-card-head"><h2>Revenue by Service Type</h2></div>
     <div className="table-wrap"><table><thead><tr><th>Service Type</th><th>Buses</th><th>Tickets Sold</th><th>Revenue</th></tr></thead>
      <tbody>{(overview?.byService||[]).map(s=><tr key={s.service_type}>
       <td><span className={`svc-badge ${s.service_type}`}>{s.service_type.replaceAll('_',' ')}</span></td>
       <td>{s.buses}</td><td>{s.tickets}</td><td><b>₹{Number(s.revenue).toFixed(2)}</b></td>
      </tr>)}</tbody></table></div>
    </div>
   </>}

   {/* 9. USERS & STAFF MANAGEMENT */}
   {tab==='users'&&<>
    <div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head">
      <h2>{editingStaffId?'Edit Staff Member':'Add Staff (Driver / Conductor / Inspector)'}</h2>
      {editingStaffId&&<button type="button" className="adm-btn-sm" onClick={()=>{setEditingStaffId(null);setStaffForm(EMPTY_STAFF);}}>Cancel</button>}
     </div>
     <form onSubmit={saveStaff}>
      <div className="adm-form-grid">
       <label>Full Name<input required value={staffForm.name} onChange={e=>setStaffForm({...staffForm,name:e.target.value})} placeholder="e.g. K. Ramesh"/></label>
       <label>Role<select value={staffForm.role} onChange={e=>setStaffForm({...staffForm,role:e.target.value})}><option value="DRIVER">DRIVER</option><option value="CONDUCTOR">CONDUCTOR</option><option value="INSPECTOR">INSPECTOR</option><option value="DEPOT_MANAGER">DEPOT_MANAGER</option></select></label>
       <label>Phone<input value={staffForm.phone} onChange={e=>setStaffForm({...staffForm,phone:e.target.value})} placeholder="98480-12345"/></label>
       <label>Depot<input value={staffForm.depot_name} onChange={e=>setStaffForm({...staffForm,depot_name:e.target.value})}/></label>
       <label>Assigned Bus<input value={staffForm.assigned_bus_code} onChange={e=>setStaffForm({...staffForm,assigned_bus_code:e.target.value})} placeholder="BUS-PADERU-002"/></label>
       <label>Status<select value={staffForm.status} onChange={e=>setStaffForm({...staffForm,status:e.target.value})}><option value="ACTIVE">ACTIVE</option><option value="ON_LEAVE">ON_LEAVE</option></select></label>
      </div>
      <button className="primary" style={{marginTop:12}}>{editingStaffId?'Save Staff':'+ Add Staff'}</button>
     </form>
    </div>

    <div className="adm-card" style={{marginBottom:18}}>
     <div className="adm-card-head"><h2>Staff Directory ({staff.length})</h2></div>
     <div className="table-wrap"><table><thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Depot</th><th>Assigned Bus</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{staff.map(st=><tr key={st.id}>
       <td><b>{st.name}</b></td><td><span className="stop-chip">{st.role}</span></td><td>{st.phone}</td><td>{st.depot_name}</td><td>{st.assigned_bus_code||'—'}</td>
       <td><span className={`status-badge ${st.status==='ACTIVE'?'VALID':'PENDING'}`}>{st.status}</span></td>
       <td><div style={{display:'flex',gap:6}}><button type="button" className="adm-btn-sm" onClick={()=>{setEditingStaffId(st.id);setStaffForm({...st});}}>Edit</button><button type="button" className="adm-btn-sm danger" onClick={()=>deleteStaff(st.id)}>Delete</button></div></td>
      </tr>)}</tbody></table></div>
    </div>

    <div className="adm-card">
     <div className="adm-card-head"><h2>Registered Passengers ({users.length})</h2></div>
     <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Bookings</th><th>Joined</th><th>Action</th></tr></thead>
      <tbody>{users.length===0&&<tr><td colSpan="6" className="muted">No registered users yet.</td></tr>}
      {users.map(u=><tr key={u.id}>
       <td><b>{u.name}</b></td><td>{u.email}</td><td>{u.phone||'—'}</td><td>{u.ticket_count}</td><td>{new Date(u.created_at).toLocaleDateString()}</td>
       <td><button type="button" className="adm-btn-sm danger" onClick={()=>deleteUser(u.id)}>Remove</button></td>
      </tr>)}</tbody></table></div>
    </div>
   </>}
  </section>
 </div>;
}
