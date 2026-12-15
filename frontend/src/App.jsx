import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Routes,Route,Link,NavLink,useSearchParams,useNavigate,useParams} from 'react-router-dom';
import {Html5QrcodeScanner} from 'html5-qrcode';
import {QRCodeCanvas} from 'qrcode.react';
import {api} from './api';
import AdminDashboard from './AdminDashboard';
import {QrScannerPage,VoiceAssistantPage} from './ExtraPages';
import {
 saveOfflineCatalog,loadOfflineCatalog,roadDistanceKm,computeLocalFare,
 loadMyTickets,saveMyTicket,loadOfflineMap,cacheOfflineTicket,getOfflineTicket,
 loadOfflineQueue,createOfflineBooking,syncPendingOfflineTickets,verifyOfflinePayloadLocal,
 parseVoiceBookingCommand,speakText,buildFareSpeech,buildTicketSpeech
} from './offline';
import {
 SunIcon, MoonIcon, GlassesIcon, GlobeIcon, HomeIcon, MapIcon, QrIcon, CameraIcon,
 MicIcon, PinIcon, TicketIcon, UserIcon, ShieldIcon, BusIcon, BoltIcon, SparkleIcon,
 DownloadIcon, VolumeIcon, LuggageIcon, RefreshIcon, BellIcon, PlayIcon, PauseIcon,
 PrinterIcon, WifiOffIcon, CompassIcon, ClockIcon, CalendarIcon, ArrowRightIcon, CheckIcon,
 MegaphoneIcon, RouteIcon, StopOctagonIcon
} from './icons';

const words={
 en:{
  brand:'GramBus',tag:'Simple bus tickets for rural journeys',language:'తెలుగు',darkMode:'Dark',lightMode:'Light',
  easyMode:'Easy Mode',normalMode:'Standard',audioOn:'Audio On',audioOff:'Audio Off',
  chooseBus:'Choose your bus',boarding:'Boarding stop',destination:'Destination',travelDate:'Travel date',
  travelTime:'Bus departure time',schedule:'Bus schedule',departs:'Departs',arrives:'Arrives',fare:'Fare',
  continue:'Continue',pay:'Pay in sandbox',payOffline:'Book Offline Ticket',ticket:'Your digital ticket',scan:'Scan ticket QR',
  home:'Home',routes:'Routes',track:'Track Bus',ticketStatus:'My Tickets',account:'Account',admin:'Admin',
  voice:'Hear instructions',voiceAssist:'Voice Booking',listening:'Listening…',scanBusQr:'Scan Bus QR',closeScanner:'Close scanner',
  hearFare:'Hear fare',hearTicket:'Hear ticket details',
  loading:'Loading…',from:'From',to:'To',
  help:'Need help? Ask authorized bus staff for a physical or assisted ticket.',
  palleVelugu:'Palle Velugu',express:'Express',ultraDeluxe:'Ultra Deluxe',
  searchSelect:'Search & select bus…',searchStop:'Search stop (English / Telugu)…',noMatch:'No matching buses',noStopMatch:'No matching stops',allServices:'All Services',
  routesTitle:'Alluri Sitharama Raju District Bus Routes',routesSub:'Browse all Palle Velugu, Express and Ultra Deluxe routes, schedules, and stops.',
  routesSearch:'Search by stop, route, or bus code…',bookBus:'Book ticket',trackBusBtn:'Track bus',
  trackTitle:'Live Bus Tracking (Simulated)',trackSub:'Select any ASR District bus to view simulated live location, next stop ETA, and route progress.',
  currentStop:'Current stop',nextStop:'Next stop',eta:'ETA to next stop',speed:'Speed',autoRefresh:'Auto-refresh (5s)',refreshNow:'Refresh now',
  passed:'Passed',atBus:'Bus is here',upcoming:'ETA',
  statusTitle:'My Ticket Status & Booking History',statusSub:'Check any ticket by reference ID or view your complete booking history (works offline too).',
  ticketRefLabel:'Ticket reference ID',checkStatus:'Check status',recentTickets:'Booking History',noRecent:'No tickets booked yet.',
  openQr:'Open QR',downloadOffline:'Save Offline Ticket',offlineReady:'Offline Ready',offlineMode:'Offline mode — showing saved ticket from this device',
  offlineBookingBanner:'Offline Booking Fallback active — tickets are signed securely and sync automatically when internet returns.',
  syncNow:'Sync Offline Tickets',offlineSim:'Offline Fallback',
  paymentRef:'Payment ref',inspections:'Conductor scans',notScanned:'Not scanned yet',
  distance:'Distance',km:'km',remaining:'Remaining',
  guestBooking:'Guest Booking',registeredBooking:'Registered Account',guestName:'Passenger name (optional)',guestPhone:'Mobile number (optional)',
  signIn:'Sign In',register:'Register',signInOrReg:'Sign in / Register',continueGuest:'Continue as Guest',bookAgain:'Book again',
  accountTitle:'Passenger Account',logout:'Logout',passenger:'Passenger',
  easyStep1:'1. Where are you boarding?',easyStep2:'2. Where are you going?',easyStep3:'3. Confirm & Get Ticket',
  easyVoicePrompt:'Tap & say: "Paderu to Chintapalle"',showAllStops:'Show all stops',showPopular:'Show popular stops',
  liveGps:'Live GPS Location',openMaps:'Open in Google Maps',routeMaps:'Route on Google Maps',
  busNumber:'Bus Number',driver:'Driver',conductor:'Conductor',depot:'Depot',
  delayAlerts:'Delay Alerts',nearestTitle:'Nearest Bus Stop Finder',nearestBtn:'Find Nearest Bus Stop (GPS)',nearestSub:'Use your GPS location or tap a nearby town to find the closest bus stops and buses.'
 },
 te:{
  brand:'గ్రామ్ బస్',tag:'గ్రామీణ ప్రయాణాలకు సులభమైన బస్ టికెట్లు',language:'English',darkMode:'డార్క్',lightMode:'లైట్',
  easyMode:'సులభ మోడ్',normalMode:'సాధారణ మోడ్',audioOn:'ఆడియో ఆన్',audioOff:'ఆడియో ఆఫ్',
  chooseBus:'మీ బస్సును ఎంచుకోండి',boarding:'ఎక్కే ప్రదేశం',destination:'దిగే ప్రదేశం',travelDate:'ప్రయాణ తేదీ',
  travelTime:'బస్సు బయలుదేరే సమయం',schedule:'బస్సు సమయం',departs:'బయలుదేరుట',arrives:'చేరుట',fare:'టికెట్ ధర',
  continue:'కొనసాగించండి',pay:'శాండ్‌బాక్స్‌లో చెల్లించండి',payOffline:'ఆఫ్‌లైన్ టికెట్ బుక్ చేయండి',ticket:'మీ డిజిటల్ టికెట్',scan:'టికెట్ QR స్కాన్ చేయండి',
  home:'హోమ్',routes:'రూట్లు',track:'బస్సు ట్రాక్',ticketStatus:'నా టికెట్లు',account:'ఖాతా',admin:'అడ్మిన్',
  voice:'సూచనలు వినండి',voiceAssist:'వాయిస్ బుకింగ్',listening:'వింటోంది…',scanBusQr:'బస్ QR స్కాన్',closeScanner:'స్కానర్ మూసివేయండి',
  hearFare:'ధర వినండి',hearTicket:'టికెట్ వివరాలు వినండి',
  loading:'లోడ్ అవుతోంది…',from:'నుండి',to:'వరకు',
  help:'సహాయం కావాలా? అధీకృత సిబ్బందిని భౌతిక లేదా సహాయక టికెట్ కోసం అడగండి.',
  palleVelugu:'పల్లె వెలుగు',express:'ఎక్స్‌ప్రెస్',ultraDeluxe:'అల్ట్రా డీలక్స్',
  searchSelect:'బస్సును వెతికి ఎంచుకోండి…',searchStop:'స్టాప్ వెతకండి (తెలుగు / English)…',noMatch:'సరిపోలే బస్సులు లేవు',noStopMatch:'సరిపోలే స్టాప్‌లు లేవు',allServices:'అన్ని సర్వీసులు',
  routesTitle:'అల్లూరి సీతారామరాజు జిల్లా బస్ రూట్లు',routesSub:'పల్లె వెలుగు, ఎక్స్‌ప్రెస్ మరియు అల్ట్రా డీలక్స్ రూట్లు, సమయాలు మరియు స్టాప్‌లను చూడండి.',
  routesSearch:'స్టాప్, రూట్ లేదా బస్ కోడ్ ద్వారా వెతకండి…',bookBus:'టికెట్ బుక్ చేయండి',trackBusBtn:'బస్సు ట్రాక్',
  trackTitle:'లైవ్ బస్సు ట్రాకింగ్ (నమూనా)',trackSub:'ఏదైనా ASR జిల్లా బస్సును ఎంచుకుని దాని ప్రస్తుత స్థానం మరియు తదుపరి స్టాప్ సమయాన్ని చూడండి.',
  currentStop:'ప్రస్తుత స్టాప్',nextStop:'తదుపరి స్టాప్',eta:'తదుపరి స్టాప్ సమయం',speed:'వేగం',autoRefresh:'ఆటో-రిఫ్రెష్ (5సె)',refreshNow:'ఇప్పుడు రిఫ్రెష్',
  passed:'దాటింది',atBus:'బస్సు ఇక్కడ ఉంది',upcoming:'అంచనా',
  statusTitle:'నా టికెట్ స్థితి & బుకింగ్ చరిత్ర',statusSub:'టికెట్ రిఫరెన్స్ ఐడితో తనిఖీ చేయండి లేదా మీ పూర్తి బుకింగ్ చరిత్రను చూడండి (ఆఫ్‌లైన్‌లో కూడా పనిచేస్తుంది).',
  ticketRefLabel:'టికెట్ రిఫరెన్స్ ఐడి',checkStatus:'స్థితి తనిఖీ',recentTickets:'బుకింగ్ చరిత్ర',noRecent:'ఇంకా టికెట్లు బుక్ చేయలేదు.',
  openQr:'QR చూడండి',downloadOffline:'ఆఫ్‌లైన్ టికెట్ సేవ్',offlineReady:'ఆఫ్‌లైన్ సిద్ధం',offlineMode:'ఆఫ్‌లైన్ మోడ్ — ఈ పరికరంలో సేవ్ చేసిన టికెట్',
  offlineBookingBanner:'ఆఫ్‌లైన్ బుకింగ్ మోడ్ యాక్టివ్ — సురక్షిత సిగ్నేచర్‌తో టికెట్ జారీ అవుతుంది, ఇంటర్నెట్ వచ్చినప్పుడు ఆటో-సింక్ అవుతుంది.',
  syncNow:'ఆఫ్‌లైన్ టికెట్లు సింక్ చేయండి',offlineSim:'ఆఫ్‌లైన్ మోడ్',
  paymentRef:'చెల్లింపు ఐడి',inspections:'కండక్టర్ తనిఖీలు',notScanned:'ఇంకా స్కాన్ చేయలేదు',
  distance:'దూరం',km:'కి.మీ.',remaining:'మిగిలిన దూరం',
  guestBooking:'గెస్ట్ బుకింగ్',registeredBooking:'రిజిస్టర్డ్ ఖాతా',guestName:'ప్రయాణికుని పేరు (ఐచ్ఛికం)',guestPhone:'మొబైల్ నంబర్ (ఐచ్ఛికం)',
  signIn:'సైన్ ఇన్',register:'రిజిస్టర్',signInOrReg:'సైన్ ఇన్ / రిజిస్టర్',continueGuest:'గెస్ట్‌గా కొనసాగండి',bookAgain:'మళ్ళీ బుక్ చేయండి',
  accountTitle:'ప్రయాణికుని ఖాతా',logout:'లాగ్ అవుట్',passenger:'ప్రయాణికుడు',
  easyStep1:'1. మీరు ఎక్కడ ఎక్కుతున్నారు?',easyStep2:'2. మీరు ఎక్కడికి వెళ్లాలి?',easyStep3:'3. ధర చూసి టికెట్ తీసుకోండి',
  easyVoicePrompt:'నొక్కి చెప్పండి: "పాడేరు నుంచి చింతపల్లి వెళ్లాలి"',showAllStops:'అన్ని స్టాప్‌లు చూపించు',showPopular:'ముఖ్య స్టాప్‌లు చూపించు',
  liveGps:'లైవ్ GPS స్థానం',openMaps:'Google Maps లో చూడండి',routeMaps:'రూట్ మ్యాప్ చూడండి',
  busNumber:'బస్సు నంబర్',driver:'డ్రైవర్',conductor:'కండక్టర్',depot:'డిపో',
  delayAlerts:'ఆలస్య అలర్ట్‌లు',nearestTitle:'సమీప బస్ స్టాప్ ఫైండర్',nearestBtn:'సమీప బస్ స్టాప్ కనుగొనండి (GPS)',nearestSub:'మీ GPS లేదా సమీప పట్టణాన్ని ఎంచుకుని దగ్గరి బస్ స్టాప్‌లు మరియు బస్సులను చూడండి.'
 }
};

const BUS_CATEGORIES=[
 {type:'PALLE_VELUGU',key:'palleVelugu',cls:'palle',Icon:BusIcon,icon:'🚌'},
 {type:'EXPRESS',key:'express',cls:'express',Icon:BoltIcon,icon:'⚡'},
 {type:'ULTRA_DELUXE',key:'ultraDeluxe',cls:'ultra',Icon:SparkleIcon,icon:'✨'}
];

const POPULAR_STOP_ICONS={
 'ASR-STOP-08':'🏔️', // Paderu
 'ASR-STOP-17':'🏘️', // Chintapalle
 'ASR-STOP-04':'🌿', // Araku Valley
 'ASR-STOP-45':'🌊', // Visakhapatnam
 'ASR-STOP-15':'❄️', // Lambasingi
 'ASR-STOP-27':'🏛️', // Rampachodavaram
 'ASR-STOP-29':'🌳', // Maredumilli
 'ASR-STOP-20':'💧', // Sileru
 'ASR-STOP-33':'🛶', // Chinturu
 'ASR-STOP-02':'🪨', // Borra Caves
 'ASR-STOP-39':'🌾', // Chodavaram
 'ASR-STOP-40':'🚆'  // Anakapalle
};

async function downloadOfflineTicketPng(ticket,lang,qrCanvasEl){
 if(!ticket)return;
 const canvas=document.createElement('canvas');
 canvas.width=640;canvas.height=840;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#ffffff';
 ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle='#143f34';
 ctx.fillRect(0,0,canvas.width,115);
 ctx.fillStyle='#9dd8b7';
 ctx.font='bold 16px Inter, sans-serif';
 ctx.fillText(ticket.offlineBooked?'GRAMBUS • SIGNED OFFLINE TICKET':'GRAMBUS • OFFLINE DIGITAL TICKET',32,42);
 ctx.fillStyle='#ffffff';
 ctx.font='bold 28px Inter, sans-serif';
 ctx.fillText(`${ticket.bus_code} · ${String(ticket.service_type||'').replaceAll('_',' ')}`,32,84);

 ctx.fillStyle='#edf8f0';
 ctx.fillRect(490,28,118,38);
 ctx.fillStyle='#175a35';
 ctx.font='bold 16px Inter, sans-serif';
 ctx.fillText(ticket.status||'VALID',516,53);

 ctx.fillStyle='#172b26';
 ctx.font='bold 24px Inter, sans-serif';
 const fromName=lang==='te'&&ticket.from_te?ticket.from_te:ticket.from_en;
 const toName=lang==='te'&&ticket.to_te?ticket.to_te:ticket.to_en;
 ctx.fillText(fromName,32,170);
 ctx.fillStyle='#147451';
 ctx.font='bold 20px Inter, sans-serif';
 ctx.fillText('↓',32,200);
 ctx.fillStyle='#172b26';
 ctx.font='bold 24px Inter, sans-serif';
 ctx.fillText(toName,32,232);

 ctx.fillStyle='#f3f7f4';
 ctx.fillRect(32,258,576,92);
 ctx.fillStyle='#516860';
 ctx.font='600 15px Inter, sans-serif';
 ctx.fillText('DATE & TIME',50,288);
 ctx.fillText('DISTANCE',280,288);
 ctx.fillText('FARE',450,288);
 ctx.fillStyle='#143f34';
 ctx.font='bold 20px Inter, sans-serif';
 ctx.fillText(`${ticket.travel_date||''} · ${ticket.travel_time||''}`,50,322);
 ctx.fillText(`${Number(ticket.distance_km||0).toFixed(1)} km`,280,322);
 ctx.fillText(`₹${Number(ticket.fare_amount||0).toFixed(2)}`,450,322);

 if(ticket.passenger_name){
  ctx.fillStyle='#516860';
  ctx.font='600 15px Inter, sans-serif';
  ctx.fillText(`Passenger: ${ticket.passenger_name}${ticket.is_guest?' (Guest)':''}`,32,382);
 }

 const qrSrc=ticket.qrDataUrl||(qrCanvasEl?qrCanvasEl.toDataURL('image/png'):null);
 if(qrSrc){
  await new Promise(resolve=>{
   const img=new Image();
   img.onload=()=>{ctx.drawImage(img,185,405,270,270);resolve();};
   img.onerror=resolve;
   img.src=qrSrc;
  });
 }

 ctx.fillStyle='#516860';
 ctx.font='14px monospace';
 ctx.fillText(`Ref: ${ticket.ticket_ref}`,32,718);
 if(ticket.offlineSig) ctx.fillText(`Verification Sig: ${ticket.offlineSig}`,32,744);
 ctx.font='13px Inter, sans-serif';
 ctx.fillText('Saved for offline verification on this device.',32,774);
 if(ticket.issued_at) ctx.fillText(`Issued: ${new Date(ticket.issued_at).toLocaleString()}`,32,800);

 const link=document.createElement('a');
 link.download=`GramBus-Ticket-${ticket.ticket_ref.slice(0,8)}.png`;
 link.href=canvas.toDataURL('image/png');
 link.click();
}

function BusCombo({cat,title,buses,selectedCode,onSelect,placeholder,noMatch}){
 const [open,setOpen]=useState(false);
 const [query,setQuery]=useState('');
 const [hi,setHi]=useState(0);
 const wrapRef=useRef(null);
 const inputRef=useRef(null);

 const activeBus=useMemo(()=>buses.find(b=>b.bus_code===selectedCode)||null,[buses,selectedCode]);
 const q=query.trim().toLowerCase();
 const filtered=useMemo(
  ()=>q?buses.filter(b=>`${b.bus_code} ${b.route_name} ${b.departure_time} ${b.arrival_time} ${b.frequency}`.toLowerCase().includes(q)):buses,
  [buses,q]
 );

 useEffect(()=>{
  const onDocClick=e=>{if(wrapRef.current&&!wrapRef.current.contains(e.target)){setOpen(false);setQuery('');}};
  document.addEventListener('mousedown',onDocClick);
  return ()=>document.removeEventListener('mousedown',onDocClick);
 },[]);

 useEffect(()=>{setHi(0);},[query,open]);
 function pick(code){onSelect(code);setOpen(false);setQuery('');}

 function onKeyDown(e){
  if(!open&&(e.key==='ArrowDown'||e.key==='Enter')){setOpen(true);return;}
  if(e.key==='ArrowDown'){e.preventDefault();setHi(i=>Math.min(filtered.length-1,i+1));}
  else if(e.key==='ArrowUp'){e.preventDefault();setHi(i=>Math.max(0,i-1));}
  else if(e.key==='Enter'&&open&&filtered[hi]){e.preventDefault();pick(filtered[hi].bus_code);}
  else if(e.key==='Escape'){setOpen(false);setQuery('');inputRef.current?.blur();}
 }

 const displayValue=open?query:(activeBus?`${activeBus.bus_code} · ${activeBus.departure_time} · ${activeBus.route_name}`:'');

 return <div ref={wrapRef} className={`bus-cat ${cat.cls}${activeBus?' active':''}`}>
  <div className="bus-cat-head">
   <span className="bus-cat-title">{cat.Icon?<cat.Icon size={16}/>:cat.icon} {title}</span>
   <span className="bus-cat-count">{open&&q?`${filtered.length}/${buses.length}`:buses.length}</span>
  </div>
  <div className="combo">
   <input ref={inputRef} type="text" role="combobox" aria-expanded={open} aria-label={`${title} ${placeholder}`} value={displayValue} onFocus={()=>{setOpen(true);setQuery('');}} onChange={e=>{setQuery(e.target.value);if(!open)setOpen(true);}} onKeyDown={onKeyDown} placeholder={placeholder}/>
   <button type="button" className="combo-toggle" aria-label={`Toggle ${title} list`} onClick={()=>{if(open){setOpen(false);setQuery('');}else{setOpen(true);setQuery('');inputRef.current?.focus();}}}>{open?'▴':'▾'}</button>
   {open&&<div className="combo-menu" role="listbox">
    {filtered.length===0&&<div className="combo-empty">{noMatch}</div>}
    {filtered.map((b,idx)=><button key={b.bus_code} type="button" role="option" aria-selected={b.bus_code===selectedCode} className={`combo-item${b.bus_code===selectedCode?' selected':''}${idx===hi?' hi':''}`} onMouseEnter={()=>setHi(idx)} onClick={()=>pick(b.bus_code)}>
     <div className="combo-top"><span>{b.bus_code}</span><span className="combo-time">{b.departure_time} – {b.arrival_time}</span></div>
     <div className="combo-route">{b.route_name}</div>
    </button>)}
   </div>}
  </div>
 </div>;
}

function StopCombo({label,stops,value,onChange,lang,placeholder,noMatch}){
 const [open,setOpen]=useState(false);
 const [query,setQuery]=useState('');
 const [hi,setHi]=useState(0);
 const wrapRef=useRef(null);
 const inputRef=useRef(null);

 const activeStop=useMemo(()=>stops.find(s=>String(s.id)===String(value))||null,[stops,value]);
 const q=query.trim().toLowerCase();
 const filtered=useMemo(
  ()=>q?stops.filter(s=>`${s.name_en} ${s.name_te} ${s.stop_code}`.toLowerCase().includes(q)):stops,
  [stops,q]
 );

 useEffect(()=>{
  const onDocClick=e=>{if(wrapRef.current&&!wrapRef.current.contains(e.target)){setOpen(false);setQuery('');}};
  document.addEventListener('mousedown',onDocClick);
  return ()=>document.removeEventListener('mousedown',onDocClick);
 },[]);

 useEffect(()=>{setHi(0);},[query,open]);
 function pick(id){onChange(String(id));setOpen(false);setQuery('');}

 function onKeyDown(e){
  if(!open&&(e.key==='ArrowDown'||e.key==='Enter')){setOpen(true);return;}
  if(e.key==='ArrowDown'){e.preventDefault();setHi(i=>Math.min(filtered.length-1,i+1));}
  else if(e.key==='ArrowUp'){e.preventDefault();setHi(i=>Math.max(0,i-1));}
  else if(e.key==='Enter'&&open&&filtered[hi]){e.preventDefault();pick(filtered[hi].id);}
  else if(e.key==='Escape'){setOpen(false);setQuery('');inputRef.current?.blur();}
 }

 const displayValue=open?query:(activeStop?(lang==='te'?`${activeStop.name_te} (${activeStop.name_en})`:activeStop.name_en):'');

 return <div ref={wrapRef} className="stop-combo-wrap">
  <span>{label}</span>
  <div className="combo">
   <input ref={inputRef} type="text" role="combobox" aria-expanded={open} aria-label={label} value={displayValue} onFocus={()=>{setOpen(true);setQuery('');}} onChange={e=>{setQuery(e.target.value);if(!open)setOpen(true);}} onKeyDown={onKeyDown} placeholder={placeholder}/>
   <button type="button" className="combo-toggle" aria-label={`Toggle ${label}`} onClick={()=>{if(open){setOpen(false);setQuery('');}else{setOpen(true);setQuery('');inputRef.current?.focus();}}}>{open?'▴':'▾'}</button>
   {open&&<div className="combo-menu" role="listbox">
    {filtered.length===0&&<div className="combo-empty">{noMatch}</div>}
    {filtered.map((s,idx)=><button key={s.id} type="button" role="option" aria-selected={String(s.id)===String(value)} className={`combo-item${String(s.id)===String(value)?' selected':''}${idx===hi?' hi':''}`} onMouseEnter={()=>setHi(idx)} onClick={()=>pick(s.id)}>
     <div className="combo-top"><span>{lang==='te'?s.name_te:s.name_en}</span><span className="combo-time">{lang==='te'?s.name_en:s.name_te}</span></div>
    </button>)}
   </div>}
  </div>
 </div>;
}

function BusQrScanner({onDetected,onClose,t}){
 useEffect(()=>{
  const scanner=new Html5QrcodeScanner('bus-qr-reader',{fps:10,qrbox:{width:220,height:220}},false);
  scanner.render(text=>{
   let code=text.trim();
   try{
    if(code.startsWith('http')){
     const u=new URL(code);
     if(u.searchParams.get('bus')) code=u.searchParams.get('bus');
    }else if(code.startsWith('{')){
     const j=JSON.parse(code);
     if(j.busCode||j.bus) code=j.busCode||j.bus;
    }
   }catch{}
   scanner.clear().catch(()=>{});
   onDetected(code);
  },()=>{});
  return ()=>{scanner.clear().catch(()=>{});};
 },[onDetected]);

 return <div className="qr-modal">
  <div className="panel-head" style={{marginBottom:8}}>
   <b style={{display:'inline-flex',alignItems:'center',gap:6}}><CameraIcon size={16}/> <span>{t.scanBusQr}</span></b>
   <button type="button" className="secondary" onClick={onClose}>{t.closeScanner}</button>
  </div>
  <p className="muted" style={{marginTop:0}}>Point your camera at a GramBus bus QR sticker to auto-select the bus.</p>
  <div id="bus-qr-reader" style={{maxWidth:360,margin:'0 auto'}}/>
 </div>;
}

function todayLocalIso(){
 const d=new Date();
 const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');
 return `${y}-${m}-${day}`;
}

const BASE_TIME_SLOTS=['05:30 AM','06:00 AM','07:30 AM','09:00 AM','11:00 AM','01:30 PM','03:30 PM','05:30 PM'];

function App(){
 const [lang,setLang]=useState(localStorage.getItem('grambus_lang')||'te');
 const [theme,setTheme]=useState(localStorage.getItem('grambus_theme')||'light');
 const [easyMode,setEasyMode]=useState(localStorage.getItem('grambus_easy_mode')==='true');
 const [audioGuide,setAudioGuide]=useState(localStorage.getItem('grambus_audio_guide')!=='false');
 const [isOnline,setIsOnline]=useState(typeof navigator!=='undefined'?navigator.onLine:true);
 const [pendingSync,setPendingSync]=useState(()=>loadOfflineQueue().length);
 const [menuOpen,setMenuOpen]=useState(false);
 const [user,setUser]=useState(()=>{
  try{return JSON.parse(localStorage.getItem('grambus_user_profile')||'null');}catch{return null;}
 });
 const t=words[lang];
 const setLanguage=v=>{setLang(v);localStorage.setItem('grambus_lang',v)};
 const toggleTheme=()=>{
  const next=theme==='dark'?'light':'dark';
  setTheme(next);
  localStorage.setItem('grambus_theme',next);
 };
 const toggleEasy=()=>{
  const next=!easyMode;
  setEasyMode(next);
  localStorage.setItem('grambus_easy_mode',String(next));
  if(next){
   setAudioGuide(true);
   localStorage.setItem('grambus_audio_guide','true');
   speakText(lang==='te'?'సులభ మోడ్ ప్రారంభమైంది. పెద్ద బటన్లు లేదా వాయిస్ ద్వారా టికెట్ బుక్ చేయండి.':'Easy Mode enabled. Tap large icons or speak to book your ticket.',lang);
  }
 };
 const toggleAudio=()=>{
  const next=!audioGuide;
  setAudioGuide(next);
  localStorage.setItem('grambus_audio_guide',String(next));
  if(!next&&'speechSynthesis'in window) window.speechSynthesis.cancel();
 };
 const handleAuth=(token,profile)=>{
  localStorage.setItem('grambus_user_token',token);
  localStorage.setItem('grambus_user_profile',JSON.stringify(profile));
  setUser(profile);
 };
 const handleLogout=()=>{
  localStorage.removeItem('grambus_user_token');
  localStorage.removeItem('grambus_user_profile');
  setUser(null);
 };
 const runSync=async()=>{
  const r=await syncPendingOfflineTickets(api);
  setPendingSync(r.remaining);
  return r;
 };

 useEffect(()=>{document.documentElement.setAttribute('data-theme',theme);},[theme]);
 useEffect(()=>{document.documentElement.setAttribute('data-easy',easyMode?'true':'false');},[easyMode]);
 useEffect(()=>{
  const onEsc=e=>{if(e.key==='Escape') setMenuOpen(false);};
  window.addEventListener('keydown',onEsc);
  return ()=>window.removeEventListener('keydown',onEsc);
 },[]);
 useEffect(()=>{
  const onUp=()=>{setIsOnline(true);runSync();};
  const onDown=()=>setIsOnline(false);
  window.addEventListener('online',onUp);
  window.addEventListener('offline',onDown);
  if(navigator.onLine && loadOfflineQueue().length) runSync();
  return ()=>{window.removeEventListener('online',onUp);window.removeEventListener('offline',onDown);};
 },[]);
 useEffect(()=>{
  if(localStorage.getItem('grambus_user_token')){
   api('/auth/me').then(u=>{setUser(u);localStorage.setItem('grambus_user_profile',JSON.stringify(u));}).catch(()=>{});
  }
 },[]);

 return <div className="app app-shell">
  <header className="top-bar">
   <button type="button" className="hamburger-btn" onClick={()=>setMenuOpen(o=>!o)} aria-label="Open menu" aria-expanded={menuOpen}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
   </button>
   <Link to="/" className="logo" onClick={()=>setMenuOpen(false)}><span className="logo-mark"><img src="/logo.jpg?v=3" alt="GramBus Logo" /></span><span>{t.brand}<span className="logo-sub"> • Rural Mobility</span></span></Link>
   <div className="top-actions" style={{marginLeft:'auto'}}>
    <button type="button" className={`theme-btn easy-btn${easyMode?' active':''}`} onClick={toggleEasy} title="Toggle Easy Mode"><GlassesIcon size={14}/> <span>{easyMode?t.normalMode:t.easyMode}</span></button>
    <button type="button" className="theme-btn" onClick={toggleTheme} aria-label="Toggle dark or light mode">{theme==='dark'?<><SunIcon size={14}/> <span>{t.lightMode}</span></>:<><MoonIcon size={14}/> <span>{t.darkMode}</span></>}</button>
    <button type="button" className="lang" onClick={()=>setLanguage(lang==='te'?'en':'te')}><GlobeIcon size={14}/> <span>{t.language}</span></button>
   </div>
  </header>
  {menuOpen&&<div className="side-backdrop" onClick={()=>setMenuOpen(false)}/>}
  <aside className={`side-nav${menuOpen?' open':''}`}>
   <div className="side-head">
    <Link to="/" className="side-logo" onClick={()=>setMenuOpen(false)}>
     <span className="logo-mark"><img src="/logo.jpg?v=3" alt="GramBus Logo" /></span>
     <div><b>{t.brand}</b><small>Rural Mobility</small></div>
    </Link>
    <button type="button" className="side-close" onClick={()=>setMenuOpen(false)} aria-label="Close menu">✕</button>
   </div>

   <div className="side-sec">{lang==='te'?'మెనూ':'Menu'}</div>
   <nav className="side-links" onClick={()=>setMenuOpen(false)}>
    <NavLink to="/" end><span className="side-ico"><HomeIcon size={16}/></span><span>{t.home}</span></NavLink>
    <NavLink to="/routes"><span className="side-ico"><MapIcon size={16}/></span><span>{t.routes}</span></NavLink>
    <NavLink to="/scan"><span className="side-ico"><CameraIcon size={16}/></span><span>{lang==='te'?'QR స్కాన్':'QR Scan'}</span></NavLink>
    <NavLink to="/voice"><span className="side-ico"><MicIcon size={16}/></span><span>{lang==='te'?'వాయిస్':'Voice'}</span></NavLink>
    <NavLink to="/track"><span className="side-ico"><PinIcon size={16}/></span><span>{t.track}</span></NavLink>
    <NavLink to="/status"><span className="side-ico"><TicketIcon size={16}/></span><span>{t.ticketStatus}</span></NavLink>
   </nav>

   <div className="side-sec">{lang==='te'?'ఖాతా & అడ్మిన్':'Account'}</div>
   <nav className="side-links" onClick={()=>setMenuOpen(false)}>
    <NavLink to="/account"><span className="side-ico"><UserIcon size={16}/></span><span>{user?user.name.split(' ')[0]:t.account}</span></NavLink>
    <NavLink to="/admin"><span className="side-ico"><ShieldIcon size={16}/></span><span>{t.admin}</span></NavLink>
   </nav>

   <div className="side-controls">
    <div className="side-sec" style={{paddingLeft:4}}>{lang==='te'?'సెట్టింగ్స్':'Preferences'}</div>
    <button type="button" className={`side-ctrl-btn${easyMode?' active':''}`} onClick={toggleEasy} title="Toggle Easy Mode"><GlassesIcon size={14}/> <span>{easyMode?t.normalMode:t.easyMode}</span></button>
    <div className="side-ctrl-row">
     <button type="button" className="side-ctrl-btn" onClick={toggleTheme} aria-label="Toggle dark or light mode">{theme==='dark'?<><SunIcon size={14}/> <span>{t.lightMode}</span></>:<><MoonIcon size={14}/> <span>{t.darkMode}</span></>}</button>
     <button type="button" className="side-ctrl-btn" onClick={()=>setLanguage(lang==='te'?'en':'te')}><GlobeIcon size={14}/> <span>{t.language}</span></button>
    </div>
   </div>
  </aside>

  <div className="app-content">
   {(!isOnline||pendingSync>0)&&<div className="container" style={{marginBottom:0}}>
    <div className="offline-banner">
     <span style={{display:'inline-flex',alignItems:'center',gap:6}}><WifiOffIcon size={15}/> {!isOnline?t.offlineBookingBanner:`${pendingSync} offline ticket(s) waiting to sync with server`}</span>
     {isOnline&&pendingSync>0&&<button type="button" className="primary" style={{marginTop:0,padding:'8px 14px',fontSize:13}} onClick={runSync}><RefreshIcon size={14}/> <span>{t.syncNow} ({pendingSync})</span></button>}
    </div>
   </div>}
   <Routes>
    <Route path="/" element={<Booking lang={lang} t={t} user={user} easyMode={easyMode} onToggleEasy={toggleEasy} audioGuide={audioGuide} onToggleAudio={toggleAudio} isOnline={isOnline} onOfflineCreated={()=>setPendingSync(loadOfflineQueue().length)}/>}/>
    <Route path="/book" element={<Booking lang={lang} t={t} user={user} easyMode={easyMode} onToggleEasy={toggleEasy} audioGuide={audioGuide} onToggleAudio={toggleAudio} isOnline={isOnline} onOfflineCreated={()=>setPendingSync(loadOfflineQueue().length)}/>}/>
    <Route path="/routes" element={<RoutesPage lang={lang} t={t}/>}/>
    <Route path="/scan" element={<QrScannerPage lang={lang} t={t}/>}/>
    <Route path="/voice" element={<VoiceAssistantPage lang={lang} t={t} user={user} onOfflineCreated={()=>setPendingSync(loadOfflineQueue().length)}/>}/>
    <Route path="/track" element={<TrackBus lang={lang} t={t}/>}/>
    <Route path="/status" element={<TicketStatus lang={lang} t={t} user={user} pendingSync={pendingSync} onSync={runSync}/>}/>
    <Route path="/account" element={<AccountPage lang={lang} t={t} user={user} onAuth={handleAuth} onLogout={handleLogout}/>}/>
    <Route path="/ticket/:ref" element={<Ticket lang={lang} t={t}/>}/>
    <Route path="/validate" element={<Validate lang={lang} t={t}/>}/>
    <Route path="/admin" element={<AdminDashboard/>}/>
   </Routes>
   <footer>GramBus<p>{t.help}</p></footer>
  </div>
 </div>
}

function Booking({lang,t,user,easyMode,onToggleEasy,audioGuide,onToggleAudio,isOnline,onOfflineCreated}){
 const nav=useNavigate();
 const today=useMemo(()=>todayLocalIso(),[]);
 const [params]=useSearchParams();
 const [buses,setBuses]=useState(()=>loadOfflineCatalog().buses||[]);
 const [bus,setBus]=useState(params.get('bus')||'BUS-ARAKU-001');
 const [stops,setStops]=useState(()=>loadOfflineCatalog().stopsByBus?.[params.get('bus')||'BUS-ARAKU-001']||[]);
 const [from,setFrom]=useState('');
 const [to,setTo]=useState('');
 const [travelDate,setTravelDate]=useState(today);
 const [travelTime,setTravelTime]=useState('06:00 AM');
 const [guestMode,setGuestMode]=useState(!user);
 const [guestName,setGuestName]=useState('');
 const [guestPhone,setGuestPhone]=useState('');
 const [forceOffline,setForceOffline]=useState(false);
 const [showAllEasyStops,setShowAllEasyStops]=useState(false);
 const [showScanner,setShowScanner]=useState(false);
 const [showBusHub,setShowBusHub]=useState(false);
 const [listening,setListening]=useState(false);
 const [voiceMsg,setVoiceMsg]=useState('');
 const [fare,setFare]=useState(null);
 const [ticket,setTicket]=useState(null);
 const [bookedOffline,setBookedOffline]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');

 const effectiveOffline=!isOnline||forceOffline;

 useEffect(()=>{setGuestMode(!user);},[user]);
 useEffect(()=>{
  const qBus=params.get('bus');
  if(qBus) setBus(qBus);
 },[params]);

 useEffect(()=>{
  api('/buses').then(list=>{
   setBuses(list);
   saveOfflineCatalog(list);
  }).catch(e=>{
   const cached=loadOfflineCatalog().buses;
   if(cached?.length) setBuses(cached);
   else setError(e.message);
  });
 },[]);

 const selectedBus=useMemo(()=>buses.find(b=>b.bus_code===bus)||null,[buses,bus]);
 const timeSlots=useMemo(()=>{
  const dep=selectedBus?.departure_time;
  return dep && !BASE_TIME_SLOTS.includes(dep) ? [dep,...BASE_TIME_SLOTS] : BASE_TIME_SLOTS;
 },[selectedBus]);

 useEffect(()=>{
  if(selectedBus?.departure_time) setTravelTime(selectedBus.departure_time);
 },[selectedBus]);

 useEffect(()=>{
  if(!bus){setStops([]);setFrom('');setTo('');setFare(null);return;}
  api(`/buses/${encodeURIComponent(bus)}/stops`).then(s=>{
   setStops(s);
   saveOfflineCatalog(null,bus,s);
   setFrom('');setTo('');setFare(null);
  }).catch(e=>{
   const cached=loadOfflineCatalog().stopsByBus?.[bus];
   if(cached?.length){setStops(cached);setFrom('');setTo('');setFare(null);}
   else setError(e.message);
  });
 },[bus]);

 const eligible=stops.filter(s=>String(s.id)!==String(from));
 const fromStopObj=useMemo(()=>stops.find(s=>String(s.id)===String(from))||null,[stops,from]);
 const toStopObj=useMemo(()=>stops.find(s=>String(s.id)===String(to))||null,[stops,to]);

 async function computeFareFor(fId,tId,speakResult=true){
  if(!bus||!fId||!tId||String(fId)===String(tId)) return;
  setError('');
  const sFrom=stops.find(s=>String(s.id)===String(fId));
  const sTo=stops.find(s=>String(s.id)===String(tId));
  if(effectiveOffline && sFrom && sTo){
   const dist=roadDistanceKm(sFrom,sTo);
   const amt=computeLocalFare(dist,selectedBus?.service_type||'PALLE_VELUGU');
   const fObj={amount:amt.toFixed(2),currency:'INR',distance_km:dist};
   setFare(fObj);
   if(speakResult&&(audioGuide||easyMode)) speakText(buildFareSpeech({fromStop:sFrom,toStop:sTo,distanceKm:dist,fareAmount:amt,lang}),lang);
   return;
  }
  try{
   const f=await api(`/fares?busCode=${encodeURIComponent(bus)}&fromStopId=${fId}&toStopId=${tId}`);
   setFare(f);
   if(speakResult&&(audioGuide||easyMode)&&sFrom&&sTo){
    speakText(buildFareSpeech({fromStop:sFrom,toStop:sTo,distanceKm:f.distance_km,fareAmount:f.amount,lang}),lang);
   }
  }catch(e){
   if(sFrom&&sTo){
    const dist=roadDistanceKm(sFrom,sTo);
    const amt=computeLocalFare(dist,selectedBus?.service_type||'PALLE_VELUGU');
    setFare({amount:amt.toFixed(2),currency:'INR',distance_km:dist});
    if(speakResult&&(audioGuide||easyMode)) speakText(buildFareSpeech({fromStop:sFrom,toStop:sTo,distanceKm:dist,fareAmount:amt,lang}),lang);
   }else{
    setError(e.message);
   }
  }
 }

 // Automatically calculate ticket fare & km distance as soon as boarding and destination stops are chosen
 useEffect(()=>{
  if(bus&&from&&to&&String(from)!==String(to)){computeFareFor(from,to,true);}
 },[bus,from,to,effectiveOffline]);

 function handleSelectFrom(id){
  setFrom(id);setFare(null);setTicket(null);
  const st=stops.find(s=>String(s.id)===String(id));
  if(st&&!to&&(audioGuide||easyMode)){
   speakText(lang==='te'?`ఎక్కే ప్రదేశం ${st.name_te}`:`Boarding stop ${st.name_en}`,lang);
  }
 }
 function handleSelectTo(id){
  setTo(id);setFare(null);setTicket(null);
  const st=stops.find(s=>String(s.id)===String(id));
  if(st&&!from&&(audioGuide||easyMode)){
   speakText(lang==='te'?`దిగే ప్రదేశం ${st.name_te}`:`Destination ${st.name_en}`,lang);
  }
 }

 function processVoicePhrase(spoken){
  const low=(spoken||'').toLowerCase();
  if(low.includes('route')||low.includes('రూట్')){setVoiceMsg(`🎙️ "${spoken}" → Opening Routes`);speakText(lang==='te'?'రూట్లు చూపిస్తున్నాము':'Opening routes',lang);nav('/routes');return;}
  if(low.includes('track')||low.includes('ట్రాక్')){setVoiceMsg(`🎙️ "${spoken}" → Opening Bus Tracker`);speakText(lang==='te'?'లైవ్ బస్సు ట్రాకింగ్ తెరుస్తున్నాము':'Opening live bus tracking',lang);nav('/track');return;}
  if(low.includes('ticket')||low.includes('history')||low.includes('status')||low.includes('టికెట్లు')){setVoiceMsg(`🎙️ "${spoken}" → Opening My Tickets`);speakText(lang==='te'?'మీ టికెట్లు చూపిస్తున్నాము':'Opening your ticket history',lang);nav('/status');return;}

  const {fromStop,toStop}=parseVoiceBookingCommand(spoken,stops);
  if(fromStop&&toStop){
   setFrom(String(fromStop.id));
   setTo(String(toStop.id));
   setTicket(null);
   const label=lang==='te'?`${fromStop.name_te} → ${toStop.name_te}`:`${fromStop.name_en} → ${toStop.name_en}`;
   setVoiceMsg(`✓ "${spoken}" → ${label}`);
   computeFareFor(fromStop.id,toStop.id,true);
  }else if(toStop){
   setTo(String(toStop.id));
   setFare(null);
   setVoiceMsg(`✓ "${spoken}" → ${t.destination}: ${lang==='te'?toStop.name_te:toStop.name_en}`);
   speakText(lang==='te'?`దిగే ప్రదేశం ${toStop.name_te} ఎంచుకోబడింది. ఇప్పుడు ఎక్కే ప్రదేశం ఎంచుకోండి.`:`Destination set to ${toStop.name_en}. Now choose your boarding stop.`,lang);
  }else{
   setVoiceMsg(`🎙️ "${spoken}" — ${lang==='te'?'స్టాప్ పేరు గుర్తించబడలేదు. ఉదా: "పాడేరు నుంచి చింతపల్లి వెళ్లాలి"':'Could not match stop names. Try "Paderu to Chintapalle".'}`);
   speakText(lang==='te'?'క్షమించండి, ప్రదేశాల పేర్లు సరిగ్గా అర్థం కాలేదు. పాడేరు నుంచి చింతపల్లి వెళ్లాలి అని చెప్పండి.':'Sorry, could not match stop names. Try saying Paderu to Chintapalle.',lang);
  }
 }

 function startVoiceAssistant(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){
   const msg=lang==='te'?'మీ బ్రౌజర్ వాయిస్ గుర్తింపును సపోర్ట్ చేయదు. కింద ఉన్న ఉదాహరణ బటన్ నొక్కండి.':'Voice recognition is not supported in this browser. Tap the sample voice command button below to try it.';
   setVoiceMsg(msg);
   speakText(msg,lang);
   return;
  }
  const rec=new SR();
  rec.lang=lang==='te'?'te-IN':'en-IN';
  rec.interimResults=false;
  rec.maxAlternatives=1;
  setListening(true);
  setVoiceMsg(lang==='te'?'🎙️ చెప్పండి (ఉదా: "పాడేరు నుంచి చింతపల్లి వెళ్లాలి")…':'🎙️ Speak now (e.g. "Paderu to Chintapalle" or "పాడేరు నుంచి చింతపల్లి వెళ్లాలి")…');
  rec.onresult=e=>{
   const spoken=(e.results?.[0]?.[0]?.transcript||'').trim();
   setListening(false);
   processVoicePhrase(spoken);
  };
  rec.onerror=()=>{setListening(false);setVoiceMsg(lang==='te'?'🎙️ మైక్రోఫోన్ అందుబాటులో లేదు. కింద ఉదాహరణ బటన్ నొక్కండి.':'🎙️ Microphone unavailable. You can tap the sample voice command below.');};
  rec.onend=()=>setListening(false);
  rec.start();
 }

 async function createTicket(){
  setBusy(true);setError('');setBookedOffline(false);
  const runOfflineFallback=async()=>{
   if(!fromStopObj||!toStopObj) throw new Error('Select boarding and destination stops first');
   const offTicket=await createOfflineBooking({
    busObj:selectedBus,
    busCode:bus,
    fromStop:fromStopObj,
    toStop:toStopObj,
    travelDate,
    travelTime,
    passengerName:guestMode?(guestName.trim()||null):(user?.name||null),
    passengerPhone:guestMode?(guestPhone.trim()||null):(user?.phone||null),
    isGuest:guestMode||!user
   });
   setBookedOffline(true);
   setTicket(offTicket.ticket_ref);
   onOfflineCreated();
   if(audioGuide||easyMode) speakText(buildTicketSpeech({ticket:offTicket,lang}),lang);
  };

  try{
   if(effectiveOffline){
    await runOfflineFallback();
    return;
   }
   const pending=await api('/tickets',{
    method:'POST',
    body:JSON.stringify({
     busCode:bus,
     fromStopId:Number(from),
     toStopId:Number(to),
     travelDate,
     travelTime,
     guestMode,
     passengerName:guestMode?(guestName.trim()||undefined):undefined,
     passengerPhone:guestMode?(guestPhone.trim()||undefined):undefined
    })
   });
   const result=await api('/payments/sandbox',{method:'POST',body:JSON.stringify({ticketRef:pending.ticket_ref,outcome:'SUCCESS'})});
   if(result.status!=='SUCCESS')throw new Error(result.message);
   saveMyTicket(pending.ticket_ref);
   const fullTicket=await api(`/tickets/${encodeURIComponent(pending.ticket_ref)}`).catch(()=>null);
   if(fullTicket){
    cacheOfflineTicket(fullTicket);
    if(audioGuide||easyMode) speakText(buildTicketSpeech({ticket:fullTicket,lang}),lang);
   }
   setTicket(pending.ticket_ref);
  }catch(e){
   // Automatic offline fallback if network/backend unreachable
   if(fromStopObj&&toStopObj&&(e.message==='Failed to fetch'||!navigator.onLine)){
    await runOfflineFallback();
   }else{
    setError(e.message);
   }
  }finally{setBusy(false)}
 }

 // Easy Mode: large icon tiles, big text, minimal steps & Telugu/English audio on every step
 if(easyMode){
  const popularStops=stops.filter(s=>POPULAR_STOP_ICONS[s.stop_code]);
  const visibleStops=showAllEasyStops||!popularStops.length?stops:popularStops;
  return <main className="container">
   <section className="hero">
    <div>
     <p className="eyebrow" style={{display:'inline-flex',alignItems:'center',gap:6}}><GlassesIcon size={14}/> <span>{t.easyMode.toUpperCase()} • {t.brand.toUpperCase()}</span></p>
     <h1>{t.tag}</h1>
     {voiceMsg&&<div className="voice-msg">{voiceMsg}</div>}
    </div>
    <div className="hero-icon"><img src="/logo.jpg?v=3" alt="GramBus Logo" className="hero-logo-img" /></div>
   </section>

   {showScanner&&<div style={{marginTop:16}}><BusQrScanner t={t} onClose={()=>setShowScanner(false)} onDetected={code=>{
    const match=buses.find(b=>b.bus_code.toLowerCase()===code.toLowerCase());
    if(match){setBus(match.bus_code);setTicket(null);setError('');}
    else{setError(`Scanned "${code}" — bus code not found.`);}
    setShowScanner(false);
   }}/></div>}

   <div className="easy-wrap" style={{marginTop:18}}>
    <section className="easy-step">
     <div className="easy-step-head">
      <h2 className="easy-step-title" style={{display:'flex',alignItems:'center',gap:8}}><PinIcon size={20}/> <span>{t.easyStep1}</span></h2>
      <div className="pills">
       <button type="button" className="secondary" onClick={()=>speakText(lang==='te'?'మీరు ఎక్కే ఊరి పేరు నొక్కండి':'Tap the place where you are boarding the bus',lang)}><VolumeIcon size={14}/></button>
       <button type="button" className="secondary" onClick={()=>setShowAllEasyStops(v=>!v)}>{showAllEasyStops?t.showPopular:`${t.showAllStops} (${stops.length})`}</button>
      </div>
     </div>
     <div className="easy-grid">
      {visibleStops.map(s=><button key={s.id} type="button" className={`easy-tile${String(from)===String(s.id)?' selected':''}`} onClick={()=>handleSelectFrom(String(s.id))}>
       <span className="easy-tile-icon">{POPULAR_STOP_ICONS[s.stop_code]||'🚏'}</span>
       <span>{lang==='te'?s.name_te:s.name_en}</span>
       <small>{lang==='te'?s.name_en:s.name_te}</small>
      </button>)}
     </div>
    </section>

    <section className="easy-step">
     <div className="easy-step-head">
      <h2 className="easy-step-title" style={{display:'flex',alignItems:'center',gap:8}}><CompassIcon size={20}/> <span>{t.easyStep2}</span></h2>
      <button type="button" className="secondary" onClick={()=>speakText(lang==='te'?'మీరు దిగే ఊరి పేరు నొక్కండి':'Tap the place where you want to go',lang)}><VolumeIcon size={14}/></button>
     </div>
     <div className="easy-grid">
      {visibleStops.filter(s=>String(s.id)!==String(from)).map(s=><button key={s.id} type="button" className={`easy-tile${String(to)===String(s.id)?' selected':''}`} onClick={()=>handleSelectTo(String(s.id))}>
       <span className="easy-tile-icon">{POPULAR_STOP_ICONS[s.stop_code]||'🏁'}</span>
       <span>{lang==='te'?s.name_te:s.name_en}</span>
       <small>{lang==='te'?s.name_en:s.name_te}</small>
      </button>)}
     </div>
    </section>

    <section className="easy-step">
     <div className="easy-step-head">
      <h2 className="easy-step-title" style={{display:'flex',alignItems:'center',gap:8}}><TicketIcon size={20}/> <span>{t.easyStep3}</span></h2>
     </div>
     {fare&&fromStopObj&&toStopObj?<div className="easy-fare-box">
      <div style={{fontSize:20,fontWeight:800}}>{lang==='te'?fromStopObj.name_te:fromStopObj.name_en} → {lang==='te'?toStopObj.name_te:toStopObj.name_en}</div>
      <div className="muted" style={{fontSize:15,marginTop:6,display:'flex',alignItems:'center',justifyContent:'center',gap:12,flexWrap:'wrap'}}>
       <span style={{display:'inline-flex',alignItems:'center',gap:4}}><RouteIcon size={14}/> {Number(fare.distance_km).toFixed(1)} {t.km}</span> · 
       <span style={{display:'inline-flex',alignItems:'center',gap:4}}><CalendarIcon size={14}/> {travelDate}</span> · 
       <span style={{display:'inline-flex',alignItems:'center',gap:4}}><ClockIcon size={14}/> {travelTime}</span>
      </div>
      <strong>₹{Number(fare.amount).toFixed(0)}</strong>
      <div className="card-actions" style={{justifyContent:'center',marginBottom:14}}>
       <button type="button" className="secondary" onClick={()=>speakText(buildFareSpeech({fromStop:fromStopObj,toStop:toStopObj,distanceKm:fare.distance_km,fareAmount:fare.amount,lang}),lang)}><VolumeIcon size={14}/> <span>{t.hearFare}</span></button>
      </div>
      <button type="button" className="primary easy-big-btn" disabled={busy} onClick={createTicket}>
       {busy?t.loading:(effectiveOffline?<><WifiOffIcon size={16}/> <span>{t.payOffline}</span></>:<><CheckIcon size={16}/> <span>{t.pay}</span></>)}
      </button>
     </div>:<p className="muted" style={{fontSize:17}}>{lang==='te'?'పైన ఎక్కే ప్రదేశం మరియు దిగే ప్రదేశం ఎంచుకోండి.':'Tap your boarding stop and destination above to see the ticket price.'}</p>}

     {ticket&&<div className="success" style={{fontSize:18}}>
      <h3 style={{display:'flex',alignItems:'center',gap:8,justifyContent:'center'}}><CheckIcon size={20}/> <span>{bookedOffline?'Offline Ticket Ready (Signed & Saved)':'Ticket Ready!'}</span></h3>
      <div className="card-actions">
       <Link className="primary easy-big-btn" to={`/ticket/${ticket}`}><TicketIcon size={18}/> <span>{t.ticket}</span></Link>
      </div>
     </div>}
     {error&&<p className="error">{error}</p>}
    </section>
   </div>
  </main>;
 }

 return <main className="container"><section className="hero"><div><p className="eyebrow">RURAL TRANSPORT • ANDHRA PRADESH</p><h1>{t.tag}</h1><p>Speak in Telugu or English, scan the bus QR, or search Palle Velugu, Express &amp; Ultra Deluxe routes — works online and offline.</p>
 {voiceMsg&&<div className="voice-msg">{voiceMsg}</div>}
 </div><div className="hero-icon"><img src="/logo.jpg?v=3" alt="GramBus Logo" className="hero-logo-img" /></div></section>

 <section className="panel">
 <div className="panel-head">
  <h2>{t.chooseBus}</h2>
 </div>

 {forceOffline&&<div className="offline-banner" style={{marginTop:0,display:'flex',alignItems:'center',gap:8}}><WifiOffIcon size={16}/> <span>{t.offlineBookingBanner}</span></div>}

 {showScanner&&<BusQrScanner t={t} onClose={()=>setShowScanner(false)} onDetected={code=>{
  const match=buses.find(b=>b.bus_code.toLowerCase()===code.toLowerCase());
  if(match){setBus(match.bus_code);setTicket(null);setError('');}
  else{setError(`Scanned "${code}" — bus code not found.`);}
  setShowScanner(false);
 }}/>}

 <div className="mode-bar">
  {user?<>
   <span>{guestMode?<><LuggageIcon size={14}/> {t.guestBooking}</>:<><UserIcon size={14}/> {t.registeredBooking}: </>}<b>{!guestMode&&user.name}</b></span>
   <div className="pills">
    <button type="button" className={`pill${!guestMode?' active':''}`} onClick={()=>setGuestMode(false)}><UserIcon size={13}/> <span>{user.name.split(' ')[0]}</span></button>
    <button type="button" className={`pill${guestMode?' active':''}`} onClick={()=>setGuestMode(true)}><LuggageIcon size={13}/> <span>{t.guestBooking}</span></button>
   </div>
  </>:<>
   <span style={{display:'inline-flex',alignItems:'center',gap:6}}><LuggageIcon size={14}/> <b>{t.guestBooking}</b> — book instantly without an account</span>
   <Link className="secondary" to="/account" style={{padding:'6px 12px',fontSize:12.5}}><UserIcon size={13}/> <span>{t.signInOrReg}</span></Link>
  </>}
 </div>

 <div className="bus-categories">
  {BUS_CATEGORIES.map(cat=><BusCombo
   key={cat.type}
   cat={cat}
   title={t[cat.key]}
   buses={buses.filter(b=>b.service_type===cat.type)}
   selectedCode={bus}
   onSelect={code=>{setBus(code);setTicket(null);}}
   placeholder={t.searchSelect}
   noMatch={t.noMatch}
  />)}
 </div>
 {selectedBus&&<div className="schedule-bar"><span><BusIcon size={14}/> <b>{selectedBus.bus_code}</b> ({selectedBus.service_type.replaceAll('_',' ')})</span><span><ClockIcon size={14}/> {t.departs}: {selectedBus.departure_time} → {t.arrives}: {selectedBus.arrival_time}</span><span><CalendarIcon size={14}/> {selectedBus.frequency}</span></div>}
 <div className="two">
  <label>{t.travelDate}<input type="date" min={today} value={travelDate} onChange={e=>{setTravelDate(e.target.value);setTicket(null)}}/></label>
  <label>{t.travelTime}<select value={travelTime} onChange={e=>{setTravelTime(e.target.value);setTicket(null)}}>{timeSlots.map(slot=><option key={slot} value={slot}>{slot}{selectedBus?.departure_time===slot?' ★':''}</option>)}</select></label>
 </div>
 <div className="two">
  <StopCombo label={t.boarding} stops={stops} value={from} onChange={handleSelectFrom} lang={lang} placeholder={t.searchStop} noMatch={t.noStopMatch}/>
  <StopCombo label={t.destination} stops={eligible} value={to} onChange={handleSelectTo} lang={lang} placeholder={t.searchStop} noMatch={t.noStopMatch}/>
 </div>
 {guestMode&&<div className="two">
  <label>{t.guestName}<input value={guestName} onChange={e=>setGuestName(e.target.value)} placeholder="e.g. Ravi Kumar"/></label>
  <label>{t.guestPhone}<input type="tel" value={guestPhone} onChange={e=>setGuestPhone(e.target.value)} placeholder="e.g. 9876543210"/></label>
 </div>}
 <button className="primary" disabled={!bus||!from||!to||!travelDate||!travelTime} onClick={()=>computeFareFor(from,to,true)}>{t.continue}</button>
 {fare&&<div className="fare">
  <div>
   <small>{t.fare} · <PinIcon size={12}/> {Number(fare.distance_km).toFixed(1)} {t.km} · <CalendarIcon size={12}/> {travelDate} · <ClockIcon size={12}/> {travelTime}</small>
   <strong>₹{Number(fare.amount).toFixed(2)}</strong>
  </div>
  <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
   {fromStopObj&&toStopObj&&<button type="button" className="secondary" onClick={()=>speakText(buildFareSpeech({fromStop:fromStopObj,toStop:toStopObj,distanceKm:fare.distance_km,fareAmount:fare.amount,lang}),lang)}><VolumeIcon size={14}/> <span>{t.hearFare}</span></button>}
   <button className="primary" disabled={busy} onClick={createTicket}>{busy?'Please wait…':(effectiveOffline?<><WifiOffIcon size={14}/> <span>{t.payOffline}</span></>:t.pay)}</button>
  </div>
 </div>}
 {ticket&&<div className="success">
  <h3 style={{display:'flex',alignItems:'center',gap:8}}><CheckIcon size={18}/> <span>{bookedOffline?'Offline ticket issued with verification signature':'Ticket issued & saved for offline use'}</span></h3>
  <p>{bookedOffline?'Issued without internet using cached route data. Will sync automatically when internet returns and can be verified immediately by conductors.':'Sandbox payment simulated successfully. No money was transferred.'}</p>
  <div className="card-actions"><Link className="primary inline" to={`/ticket/${ticket}`}><TicketIcon size={14}/> <span>View digital ticket</span></Link><Link className="secondary" to={`/status?ref=${ticket}`}><TicketIcon size={14}/> <span>{t.ticketStatus}</span></Link></div>
 </div>}
 {error&&<p className="error">{error}</p>}</section>
 <section className="bus-hub-wrap">
  <button type="button" className={`bus-hub-trigger${showBusHub?' open':''}`} onClick={()=>setShowBusHub(v=>!v)} aria-expanded={showBusHub}>
   <img src="/grambus-hub.jpg" alt="Tap GramBus to access Voice, Audio Guide, and Offline QR features" className="bus-hub-img"/>
   <span className="bus-hub-pill">{showBusHub?(lang==='te'?'స్మార్ట్ ఫీచర్లు దాచు ▴':'Hide Smart Features ▴'):(lang==='te'?'బస్సుపై నొక్కండి — వాయిస్ · ఆడియో · ఆఫ్‌లైన్ QR ▾':'Tap the Bus — Voice · Audio Guide · Offline QR ▾')}</span>
  </button>
  {showBusHub&&<div className="three bus-hub-drawer">
   <article className="hub-card">
    <b style={{display:'inline-flex',alignItems:'center',gap:6}}><MicIcon size={15}/> <span>1. Voice or Easy Mode</span></b>
    <p>Say "పాడేరు నుంచి చింతపల్లి వెళ్లాలి" or switch to Easy Mode for big visual icons.</p>
    <div className="card-actions">
     <Link className="primary" to="/voice"><MicIcon size={14}/> <span>{t.voiceAssist}</span></Link>
     <button type="button" className="secondary" onClick={onToggleEasy}><GlassesIcon size={14}/> <span>{t.easyMode}</span></button>
    </div>
   </article>
   <article className="hub-card">
    <b style={{display:'inline-flex',alignItems:'center',gap:6}}><VolumeIcon size={15}/> <span>2. Telugu Audio Guide</span></b>
    <p>Speaks boarding stop, destination, km distance &amp; ticket price aloud in Telugu.</p>
    <div className="card-actions">
     <button type="button" className="primary" onClick={()=>{if(!audioGuide) onToggleAudio();speakText(lang==='te'?'మీ బస్సును ఎంచుకుని, ఎక్కే ప్రదేశం మరియు దిగే ప్రదేశాన్ని ఎంచుకోండి. టికెట్ ధర మరియు దూరం ఆటోమేటిక్‌గా వినిపిస్తుంది.':'Choose your bus, boarding stop, and destination. Distance and ticket price will be read aloud automatically.',lang);}}><VolumeIcon size={14}/> <span>{t.voice}</span></button>
     <button type="button" className="secondary" onClick={onToggleAudio}><VolumeIcon size={14}/> <span>{audioGuide?t.audioOn:t.audioOff}</span></button>
    </div>
   </article>
   <article className="hub-card">
    <b style={{display:'inline-flex',alignItems:'center',gap:6}}><WifiOffIcon size={15}/> <span>3. Offline Booking &amp; QR</span></b>
    <p>Book tickets even without internet with signed QR codes that sync &amp; validate securely.</p>
    <div className="card-actions">
     <button type="button" className="primary" onClick={()=>setForceOffline(v=>!v)}><WifiOffIcon size={14}/> <span>{t.offlineSim}: {forceOffline?'ON':'OFF'}</span></button>
     <Link className="secondary" to="/scan"><CameraIcon size={14}/> <span>{t.scanBusQr}</span></Link>
    </div>
   </article>
  </div>}
 </section>
 </main>
}

function AccountPage({lang,t,user,onAuth,onLogout}){
 const nav=useNavigate();
 const [tab,setTab]=useState('login');
 const [name,setName]=useState('');
 const [phone,setPhone]=useState('');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [history,setHistory]=useState([]);

 useEffect(()=>{
  if(user){api('/user/tickets').then(setHistory).catch(()=>{});}
 },[user]);

 async function submit(e){
  e.preventDefault();
  setBusy(true);setError('');
  try{
   if(tab==='admin'){
    const r=await api('/admin/login',{method:'POST',body:JSON.stringify({email,password})});
    localStorage.setItem('grambus_admin_token',r.token);
    nav('/admin');
    return;
   }
   const r=tab==='register'
    ? await api('/auth/register',{method:'POST',body:JSON.stringify({name,phone,email,password})})
    : await api('/auth/login',{method:'POST',body:JSON.stringify({email,password})});
   onAuth(r.token,r.user);
  }catch(err){setError(err.message);}
  finally{setBusy(false);}
 }

 if(!user){
  return <main className="container narrow">
   <section className="panel">
    <p className="eyebrow">PASSENGER &amp; ADMIN LOGIN</p>
    <h2 style={{display:'flex',alignItems:'center',gap:8}}><UserIcon size={20}/> <span>{t.accountTitle}</span></h2>
    <div className="tabs">
     <button type="button" className={tab==='login'?'active':''} onClick={()=>{setTab('login');setError('');}}>{t.signIn}</button>
     <button type="button" className={tab==='register'?'active':''} onClick={()=>{setTab('register');setError('');}}>{t.register}</button>
     <button type="button" className={tab==='admin'?'active':''} onClick={()=>{setTab('admin');setEmail('admin@grambus.local');setError('');}}><ShieldIcon size={14}/> <span>{t.admin}</span></button>
    </div>
    <form onSubmit={submit}>
     {tab==='register'&&<>
      <label>Full Name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Suresh Naidu"/></label>
      <label>Mobile Number<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="e.g. 9876543210"/></label>
     </>}
     <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder={tab==='admin'?'admin@grambus.local':'name@example.com'}/></label>
     <label>Password<input type="password" required minLength={tab==='register'?6:1} value={password} onChange={e=>setPassword(e.target.value)} placeholder={tab==='register'?'Minimum 6 characters':'Enter password'}/></label>
     <div className="card-actions">
      <button className="primary" disabled={busy}>{busy?t.loading:(tab==='register'?t.register:tab==='admin'?'Admin Sign In':t.signIn)}</button>
      <button type="button" className="secondary" onClick={()=>nav('/')}><LuggageIcon size={14}/> <span>{t.continueGuest}</span></button>
     </div>
     {tab==='admin'&&<p className="muted" style={{marginTop:10}}>Demo admin: <code>admin@grambus.local</code> / <code>ChangeMe123!</code></p>}
     {error&&<p className="error" style={{marginTop:12}}>{error}</p>}
    </form>
   </section>
  </main>;
 }

 return <main className="container">
  <section className="panel">
   <div className="admin-head" style={{marginBottom:12}}>
    <div>
     <p className="eyebrow">REGISTERED PASSENGER</p>
     <h2 style={{marginBottom:4,display:'flex',alignItems:'center',gap:8}}><UserIcon size={20}/> <span>{user.name}</span></h2>
     <p className="muted" style={{margin:0}}>{user.email}{user.phone?` · ${user.phone}`:''}</p>
    </div>
    <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
     <Link className="primary" to="/"><TicketIcon size={14}/> <span>{t.bookBus}</span></Link>
     <button type="button" className="secondary" onClick={onLogout}>{t.logout}</button>
    </div>
   </div>
  </section>
  <section className="panel">
   <h2 style={{display:'flex',alignItems:'center',gap:8}}><TicketIcon size={20}/> <span>{t.recentTickets} ({history.length})</span></h2>
   {history.length===0&&<p className="muted">{t.noRecent}</p>}
   <div className="recent-list">
    {history.map(item=><div className="recent-item" key={item.ticket_ref}>
     <div>
      <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
       <b>{lang==='te'?item.from_te:item.from_en} → {lang==='te'?item.to_te:item.to_en}</b>
       <span className={`status-badge ${item.status}`}>{item.status}</span>
       {getOfflineTicket(item.ticket_ref)&&<span className="offline-badge" style={{display:'inline-flex',alignItems:'center',gap:4}}><WifiOffIcon size={11}/> <span>{t.offlineReady}</span></span>}
      </div>
      <div className="muted" style={{marginTop:4}}>
       <span>{item.bus_code}</span> · <span style={{display:'inline-flex',alignItems:'center',gap:4}}><RouteIcon size={12}/> {Number(item.distance_km||0).toFixed(1)} {t.km}</span> · <span style={{display:'inline-flex',alignItems:'center',gap:4}}><CalendarIcon size={12}/> {item.travel_date}</span> · <span style={{display:'inline-flex',alignItems:'center',gap:4}}><ClockIcon size={12}/> {item.travel_time}</span> · <span>₹{Number(item.fare_amount).toFixed(2)}</span>
      </div>
     </div>
     <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
      <Link className="primary" to={`/ticket/${item.ticket_ref}`}>{t.openQr}</Link>
      <Link className="secondary" to={`/track?bus=${encodeURIComponent(item.bus_code)}`}><PinIcon size={14}/> <span>{t.trackBusBtn}</span></Link>
      <Link className="secondary" to={`/?bus=${encodeURIComponent(item.bus_code)}`}><RefreshIcon size={14}/> <span>{t.bookAgain}</span></Link>
     </div>
    </div>)}
   </div>
  </section>
 </main>;
}

function RoutesPage({lang,t}){
 const [routes,setRoutes]=useState([]);
 const [filterType,setFilterType]=useState('ALL');
 const [query,setQuery]=useState('');
 const [expanded,setExpanded]=useState({});
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');

 useEffect(()=>{api('/routes').then(setRoutes).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);

 const filtered=useMemo(()=>{
  const q=query.trim().toLowerCase();
  return routes.filter(r=>{
   if(filterType!=='ALL'&&r.service_type!==filterType) return false;
   if(!q) return true;
   const stopText=r.stops.map(s=>`${s.name_en} ${s.name_te}`).join(' ');
   return `${r.bus_code} ${r.route_name} ${r.departure_time} ${r.arrival_time} ${stopText}`.toLowerCase().includes(q);
  });
 },[routes,filterType,query]);

 return <main className="container">
  <section className="panel">
   <p className="eyebrow">ALLURI SITHARAMA RAJU DISTRICT</p>
   <h2><MapIcon size={20}/> {t.routesTitle}</h2>
   <p className="muted" style={{marginTop:-12,marginBottom:16}}>{t.routesSub}</p>
   <div className="filter-row">
    <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.routesSearch}/>
    <div className="pills">
     <button type="button" className={`pill${filterType==='ALL'?' active':''}`} onClick={()=>setFilterType('ALL')}>{t.allServices} ({routes.length})</button>
     {BUS_CATEGORIES.map(c=>{
      const cnt=routes.filter(r=>r.service_type===c.type).length;
      return <button key={c.type} type="button" className={`pill${filterType===c.type?' active':''}`} onClick={()=>setFilterType(c.type)}>{c.Icon?<c.Icon size={14}/>:c.icon} <span>{t[c.key]} ({cnt})</span></button>;
     })}
    </div>
   </div>
   {loading&&<p>{t.loading}</p>}
   {error&&<p className="error">{error}</p>}
   {!loading&&!error&&filtered.length===0&&<p className="muted">{t.noMatch}</p>}
   <div className="route-grid">
    {filtered.map(r=>{
     const isExp=!!expanded[r.bus_code];
     const visibleStops=isExp?r.stops:r.stops.slice(0,8);
     const hiddenCount=r.stops.length-visibleStops.length;
     return <article className="route-card" key={r.bus_code}>
      <div className="route-card-head">
       <div><h3>{r.bus_code}</h3><div className="muted">{r.route_name}</div></div>
       <span className={`svc-badge ${r.service_type}`}>{r.service_type.replaceAll('_',' ')}</span>
      </div>
      <div className="route-meta">
       <span><ClockIcon size={13}/> <span>{r.departure_time} – {r.arrival_time}</span></span>
       <span><RouteIcon size={13}/> <span>{r.total_distance_km} {t.km}</span></span>
       <span><CalendarIcon size={13}/> <span>{r.frequency}</span></span>
       <span><StopOctagonIcon size={13} style={{color:'#ef4444'}}/> <span>{r.stops.length} stops</span></span>
      </div>
      <div className="stop-chips">
       {visibleStops.map(s=><span className="stop-chip" key={s.id}>{lang==='te'?s.name_te:s.name_en}</span>)}
       {hiddenCount>0&&<button type="button" className="stop-chip more" onClick={()=>setExpanded(p=>({...p,[r.bus_code]:true}))}>+{hiddenCount} more</button>}
       {isExp&&r.stops.length>8&&<button type="button" className="stop-chip more" onClick={()=>setExpanded(p=>({...p,[r.bus_code]:false}))}>Show less</button>}
      </div>
      <div className="card-actions">
       <Link className="primary" to={`/?bus=${encodeURIComponent(r.bus_code)}`}><TicketIcon size={14}/> <span>{t.bookBus}</span></Link>
       <Link className="secondary" to={`/track?bus=${encodeURIComponent(r.bus_code)}`}><PinIcon size={14}/> <span>{t.trackBusBtn}</span></Link>
      </div>
     </article>;
    })}
   </div>
  </section>
 </main>;
}

function TrackBus({lang,t}){
 const [params,setParams]=useSearchParams();
 const [buses,setBuses]=useState([]);
 const [bus,setBus]=useState(params.get('bus')||'BUS-PADERU-002');
 const [track,setTrack]=useState(null);
 const [auto,setAuto]=useState(true);
 const [alertsOn,setAlertsOn]=useState(false);
 const [alertNote,setAlertNote]=useState('');
 const [nearest,setNearest]=useState([]);
 const [nearestBusy,setNearestBusy]=useState(false);
 const [nearestLabel,setNearestLabel]=useState('');
 const [nearestError,setNearestError]=useState('');
 const [error,setError]=useState('');
 const lastNotifiedRef=useRef('');

 useEffect(()=>{api('/buses').then(setBuses).catch(e=>setError(e.message));},[]);
 useEffect(()=>{const q=params.get('bus');if(q&&q!==bus) setBus(q);},[params]);

 async function fetchTrack(code){
  if(!code)return;
  try{
   const data=await api(`/buses/${encodeURIComponent(code)}/track`);
   setTrack(data);
   setError('');
   if(alertsOn&&data.delayMins>0){
    const key=`${data.bus.bus_code}:${data.delayMins}:${data.currentStop?.id}`;
    if(lastNotifiedRef.current!==key){
     lastNotifiedRef.current=key;
     const msg=lang==='te'
      ? `హెచ్చరిక: బస్సు ${data.bus.bus_code} ${data.delayMins} నిమిషాలు ఆలస్యంగా నడుస్తోంది. తదుపరి స్టాప్ ${data.nextStop.name_te}.`
      : `Delay alert: Bus ${data.bus.bus_code} is running ${data.delayMins} minutes late due to ${data.delayReason}. Next stop ${data.nextStop.name_en}.`;
     setAlertNote(msg);
     speakText(msg,lang);
     if('Notification'in window&&Notification.permission==='granted'){
      new Notification('GramBus Delay Alert',{body:msg});
     }
    }
   }
  }catch(e){setError(e.message);}
 }

 useEffect(()=>{
  fetchTrack(bus);
  if(!auto)return;
  const id=setInterval(()=>fetchTrack(bus),5000);
  return ()=>clearInterval(id);
 },[bus,auto,alertsOn]);

 function toggleAlerts(){
  const next=!alertsOn;
  setAlertsOn(next);
  setAlertNote('');
  lastNotifiedRef.current='';
  if(next&&'Notification'in window&&Notification.permission==='default'){
   Notification.requestPermission().catch(()=>{});
  }
 }

 async function findNearestAt(lat,lng,label){
  setNearestBusy(true);setNearestError('');setNearestLabel(label);
  try{
   const list=await api(`/stops/nearest?lat=${lat}&lng=${lng}`);
   setNearest(list);
  }catch(e){setNearestError(e.message);}
  finally{setNearestBusy(false);}
 }

 function findNearestByGps(){
  if(!('geolocation'in navigator)){
   setNearestError('GPS geolocation is not available in this browser. Tap a nearby town below.');
   return;
  }
  setNearestBusy(true);setNearestError('');
  navigator.geolocation.getCurrentPosition(
   pos=>findNearestAt(pos.coords.latitude,pos.coords.longitude,`GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`),
   ()=>{setNearestBusy(false);setNearestError('Location permission denied or unavailable. Tap a nearby town preset below.');},
   {enableHighAccuracy:true,timeout:8000}
  );
 }

 function selectBus(code){setBus(code);setParams({bus:code});}

 return <main className="container">
  <section className="panel">
   <p className="eyebrow">LIVE GPS TELEMETRY &amp; ROUTE TRACKING</p>
   <h2><PinIcon size={20}/> {t.trackTitle}</h2>
   <p className="muted" style={{marginTop:-12,marginBottom:14}}>{t.trackSub}</p>
   <div className="bus-categories">
    {BUS_CATEGORIES.map(cat=><BusCombo key={cat.type} cat={cat} title={t[cat.key]} buses={buses.filter(b=>b.service_type===cat.type)} selectedCode={bus} onSelect={selectBus} placeholder={t.searchSelect} noMatch={t.noMatch}/>)}
   </div>
   {error&&<p className="error">{error}</p>}
   {track&&<>
    <div className="track-head">
     <div>
      <span className={`live-pill${track.status==='SLIGHT_DELAY'?' delay':''}`}>
       ● {track.status==='SLIGHT_DELAY'?`DELAYED (+${track.delayMins}m)`:track.status==='AT_STOP'?'AT STOP':'ON TIME'}
      </span>
      <span className="muted" style={{marginLeft:10}}>{track.bus.bus_code} · {track.bus.registration_number} · {track.bus.service_type.replaceAll('_',' ')}</span>
     </div>
     <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
      <button type="button" className={`pill${alertsOn?' active':''}`} onClick={toggleAlerts}><BellIcon size={14}/> <span>{t.delayAlerts}: {alertsOn?'ON':'OFF'}</span></button>
      <button type="button" className="secondary" onClick={()=>setAuto(a=>!a)}>{auto?<PauseIcon size={13}/>:<PlayIcon size={13}/>} <span>{t.autoRefresh}</span></button>
      <button type="button" className="secondary" onClick={()=>fetchTrack(bus)}><RefreshIcon size={14}/> <span>{t.refreshNow}</span></button>
      <Link className="primary" to={`/?bus=${encodeURIComponent(track.bus.bus_code)}`}><TicketIcon size={14}/> <span>{t.bookBus}</span></Link>
     </div>
    </div>

    {track.delayMins>0&&<div className="delay-alert">
     <span style={{display:'inline-flex',alignItems:'center',gap:6}}><BellIcon size={14}/> <b>Delay Notification:</b> Running +{track.delayMins} mins late ({track.delayReason}). Arrival times below are automatically adjusted.</span>
     <button type="button" className="secondary" style={{padding:'6px 12px',fontSize:12.5}} onClick={()=>speakText(lang==='te'?`బస్సు ${track.bus.bus_code} ${track.delayMins} నిమిషాలు ఆలస్యంగా ఉంది. తదుపరి స్టాప్ ${track.nextStop.name_te} కు ${track.etaNextStopMins} నిమిషాల్లో చేరుకుంటుంది.`:`Bus ${track.bus.bus_code} is delayed by ${track.delayMins} minutes due to ${track.delayReason}. Arriving at ${track.nextStop.name_en} in ${track.etaNextStopMins} minutes.`,lang)}><VolumeIcon size={14}/> <span>{t.voice}</span></button>
    </div>}
    {alertNote&&<div className="success" style={{marginTop:8,marginBottom:12,display:'flex',alignItems:'center',gap:6}}><BellIcon size={14}/> <span>{alertNote}</span></div>}

    {track.driver&&<div className="crew-grid">
     <div className="crew-item"><small style={{display:'flex',alignItems:'center',gap:4}}><BusIcon size={13}/> {t.busNumber}</small><strong>{track.bus.registration_number}</strong><span>{track.bus.bus_code} · {track.bus.service_type.replaceAll('_',' ')}</span></div>
     <div className="crew-item"><small style={{display:'flex',alignItems:'center',gap:4}}><UserIcon size={13}/> {t.driver}</small><strong>{track.driver.name}</strong><span>{track.driver.phone}</span></div>
     <div className="crew-item"><small style={{display:'flex',alignItems:'center',gap:4}}><TicketIcon size={13}/> {t.conductor}</small><strong>{track.driver.conductor}</strong><span>On duty</span></div>
     <div className="crew-item"><small style={{display:'flex',alignItems:'center',gap:4}}><HomeIcon size={13}/> {t.depot}</small><strong>{track.driver.depot}</strong><span>{track.bus.departure_time} – {track.bus.arrival_time}</span></div>
    </div>}

    <div className="track-kpis">
     <div className="kpi"><small>{t.currentStop}</small><strong>{lang==='te'?track.currentStop.name_te:track.currentStop.name_en}</strong></div>
     <div className="kpi"><small>{t.nextStop}</small><strong>{lang==='te'?track.nextStop.name_te:track.nextStop.name_en}</strong></div>
     <div className="kpi"><small>{t.eta}</small><strong>{track.etaNextStopMins===0?'Arriving':`${track.etaNextStopMins} min · ${track.distanceToNextStopKm} ${t.km}`}</strong></div>
     <div className="kpi"><small>{t.speed} · {t.remaining}</small><strong>{track.speedKmh} km/h · {track.remainingRouteKm} {t.km}</strong></div>
    </div>

    {track.gps&&<div className="map-card">
     <div className="track-head" style={{marginBottom:6}}>
      <div>
       <b style={{display:'inline-flex',alignItems:'center',gap:6}}><CompassIcon size={14}/> <span>{t.liveGps}:</span></b> <code>{track.gps.lat}° N, {track.gps.lng}° E</code>
      </div>
      <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
       <a className="primary" href={track.gps.googleMapsUrl} target="_blank" rel="noreferrer"><MapIcon size={14}/> <span>{t.openMaps}</span></a>
       <a className="secondary" href={track.gps.googleMapsRouteUrl} target="_blank" rel="noreferrer"><CompassIcon size={14}/> <span>{t.routeMaps}</span></a>
      </div>
     </div>
     <iframe className="map-frame" title={`Live Google Map for ${track.bus.bus_code}`} src={track.gps.googleMapsEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade"/>
    </div>}

    <div className="muted" style={{display:'flex',alignItems:'center',gap:6}}><RouteIcon size={13}/> <span>{t.distance}: {track.totalRouteKm} {t.km} · Segment progress ({track.progressBetweenStops}%) · Updated {new Date(track.lastUpdated).toLocaleTimeString()}</span></div>
    <div className="progress-bar"><div className="progress-fill" style={{width:`${track.progressBetweenStops}%`}}/></div>

    <ul className="timeline">
     {track.stops.map(s=><li key={s.id} className={`tl-item ${s.state}`}>
      <span className="tl-dot">{s.state==='PASSED'?'✓':s.state==='CURRENT'?'🚌':''}</span>
      <div className="tl-row">
       <span className="tl-name">{lang==='te'?s.name_te:s.name_en}</span>
       <span className="tl-tag">
        {s.state==='PASSED'?`${t.passed} (${s.kmFromStart} ${t.km})`:s.state==='CURRENT'?`● ${t.atBus} (${s.kmFromStart} ${t.km})`:`${s.distanceKm} ${t.km} · ${t.upcoming} ${s.etaTime} (${s.etaMins}m)`}
       </span>
      </div>
     </li>)}
    </ul>
   </>}
  </section>

  <section className="panel">
   <p className="eyebrow">GPS STOP LOCATOR</p>
   <h2><CompassIcon size={20}/> {t.nearestTitle}</h2>
   <p className="muted" style={{marginTop:-12,marginBottom:14}}>{t.nearestSub}</p>
   <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
    <button type="button" className="primary" disabled={nearestBusy} onClick={findNearestByGps}><PinIcon size={14}/> <span>{nearestBusy?t.loading:t.nearestBtn}</span></button>
    <button type="button" className="secondary" onClick={()=>findNearestAt(18.0815,82.6606,'Near Paderu')}><PinIcon size={13}/> <span>Paderu</span></button>
    <button type="button" className="secondary" onClick={()=>findNearestAt(18.3273,82.8775,'Near Araku Valley')}><PinIcon size={13}/> <span>Araku</span></button>
    <button type="button" className="secondary" onClick={()=>findNearestAt(17.8712,82.3563,'Near Chintapalle')}><PinIcon size={13}/> <span>Chintapalle</span></button>
    <button type="button" className="secondary" onClick={()=>findNearestAt(17.4414,81.7764,'Near Rampachodavaram')}><PinIcon size={13}/> <span>Rampachodavaram</span></button>
    <button type="button" className="secondary" onClick={()=>findNearestAt(17.7231,83.3012,'Near Visakhapatnam')}><PinIcon size={13}/> <span>Visakhapatnam</span></button>
   </div>
   {nearestError&&<p className="error" style={{marginTop:12}}>{nearestError}</p>}
   {nearestLabel&&nearest.length>0&&<p className="muted" style={{marginTop:12}}>Showing nearest stops for <b>{nearestLabel}</b>:</p>}
   <div className="nearest-list">
    {nearest.map(st=><div className="nearest-card" key={st.id}>
     <div className="nearest-top">
      <div>
       <b>{lang==='te'?st.name_te:st.name_en}</b> <span className="muted">({lang==='te'?st.name_en:st.name_te})</span>
      </div>
      <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
       <span className="offline-badge" style={{display:'inline-flex',alignItems:'center',gap:4}}><RouteIcon size={12}/> {st.distance_km} {t.km}</span>
       <a className="secondary" style={{padding:'5px 10px',fontSize:12}} href={st.googleMapsUrl} target="_blank" rel="noreferrer"><MapIcon size={13}/> <span>Directions</span></a>
      </div>
     </div>
     <div className="stop-chips">
      {st.buses.map(b=><button key={b.bus_code} type="button" className="bus-mini" onClick={()=>{selectBus(b.bus_code);window.scrollTo({top:0,behavior:'smooth'});}}><BusIcon size={13}/> <span>{b.bus_code} ({b.departure_time})</span></button>)}
     </div>
    </div>)}
   </div>
  </section>
 </main>;
}

function TicketStatus({lang,t,user,pendingSync,onSync}){
 const [params,setParams]=useSearchParams();
 const [refInput,setRefInput]=useState(params.get('ref')||'');
 const [ticket,setTicket]=useState(null);
 const [isOfflineView,setIsOfflineView]=useState(false);
 const [recent,setRecent]=useState([]);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');

 async function lookup(refValue){
  const trimmed=(refValue||'').trim();
  if(!trimmed)return;
  setLoading(true);setError('');setTicket(null);setIsOfflineView(false);
  try{
   const data=await api(`/tickets/${encodeURIComponent(trimmed)}`);
   setTicket(data);
   cacheOfflineTicket(data);
   setParams({ref:data.ticket_ref});
  }catch(e){
   const cached=getOfflineTicket(trimmed);
   if(cached){setTicket(cached);setIsOfflineView(true);}
   else{setError(e.message);}
  }
  finally{setLoading(false);}
 }

 useEffect(()=>{const qRef=params.get('ref');if(qRef){setRefInput(qRef);lookup(qRef);}},[]);

 useEffect(()=>{
  (async()=>{
   const merged=new Map();
   if(user){
    const acct=await api('/user/tickets').catch(()=>[]);
    for(const item of acct) merged.set(item.ticket_ref,item);
   }
   const saved=loadMyTickets();
   const offlineMap=loadOfflineMap();
   for(const r of saved){
    if(merged.has(r)) continue;
    const live=await api(`/tickets/${encodeURIComponent(r)}`).catch(()=>null);
    if(live){cacheOfflineTicket(live);merged.set(r,live);}
    else if(offlineMap[r]){merged.set(r,offlineMap[r]);}
   }
   setRecent(Array.from(merged.values()));
  })();
 },[ticket?.ticket_ref,user,pendingSync]);

 return <main className="container">
  <section className="panel">
   <p className="eyebrow">TICKET STATUS &amp; OFFLINE HISTORY</p>
   <h2><TicketIcon size={20}/> {t.statusTitle}</h2>
   <p className="muted" style={{marginTop:-12,marginBottom:16}}>{t.statusSub}</p>
   <form className="status-search" onSubmit={e=>{e.preventDefault();lookup(refInput);}}>
    <label>{t.ticketRefLabel}<input value={refInput} onChange={e=>setRefInput(e.target.value)} placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"/></label>
    <button className="primary" disabled={!refInput.trim()||loading}>{loading?t.loading:t.checkStatus}</button>
   </form>
   {error&&<p className="error" style={{marginTop:14}}>{error}</p>}

   {ticket&&<div className="status-card">
    {isOfflineView&&<div style={{marginBottom:10}}><span className="offline-badge" style={{display:'inline-flex',alignItems:'center',gap:4}}><WifiOffIcon size={12}/> {t.offlineMode}</span></div>}
    <div className="ticket-head">
     <span>{ticket.bus_code} · {ticket.service_type.replaceAll('_',' ')}</span>
     <span className={`status-badge ${ticket.status}`}>{ticket.status}</span>
    </div>
    <div className="journey">
     <div><small>{t.from}</small><b>{lang==='te'?ticket.from_te:ticket.from_en}</b></div>
     <span>→</span>
     <div><small>{t.to}</small><b>{lang==='te'?ticket.to_te:ticket.to_en}</b></div>
    </div>
    <div className="status-grid">
     <div className="kpi"><small>{t.travelDate} &amp; {t.travelTime}</small><strong style={{display:'flex',alignItems:'center',gap:5}}><CalendarIcon size={14}/> {ticket.travel_date} · <ClockIcon size={14}/> {ticket.travel_time}</strong></div>
     <div className="kpi"><small>{t.fare} · {t.distance}</small><strong style={{display:'flex',alignItems:'center',gap:5}}>₹{Number(ticket.fare_amount).toFixed(2)} · <RouteIcon size={14}/> {Number(ticket.distance_km||0).toFixed(1)} {t.km}</strong></div>
     <div className="kpi"><small>{t.inspections}</small><strong>{ticket.inspection_count>0?`${ticket.inspection_count}× (${new Date(ticket.last_inspected_at).toLocaleTimeString()})`:t.notScanned}</strong></div>
    </div>
    {ticket.passenger_name&&<p className="muted" style={{display:'flex',alignItems:'center',gap:5}}><UserIcon size={14}/> <span>{t.passenger}: <b>{ticket.passenger_name}</b> {ticket.is_guest?`(${t.guestBooking})`:''}</span></p>}
    <p className="muted">Ref: <code>{ticket.ticket_ref}</code>{ticket.payment_ref?` · ${t.paymentRef}: ${ticket.payment_ref}`:''}</p>
    {ticket.issued_at&&<p className="muted">Issued: {new Date(ticket.issued_at).toLocaleString()}</p>}
    <div className="card-actions">
     <Link className="primary" to={`/ticket/${ticket.ticket_ref}`}><QrIcon size={14}/> <span>{t.openQr}</span></Link>
     <button type="button" className="secondary" onClick={()=>speakText(buildTicketSpeech({ticket,lang}),lang)}><VolumeIcon size={14}/> <span>{t.hearTicket}</span></button>
     <button type="button" className="secondary" onClick={()=>downloadOfflineTicketPng(ticket,lang)}><DownloadIcon size={14}/> <span>{t.downloadOffline}</span></button>
     <Link className="secondary" to={`/track?bus=${encodeURIComponent(ticket.bus_code)}`}><PinIcon size={14}/> <span>{t.trackBusBtn}</span></Link>
    </div>
   </div>}
  </section>

  <section className="panel">
   <div className="panel-head">
    <h2><TicketIcon size={20}/> {t.recentTickets} ({recent.length})</h2>
    <div className="pills">
     {pendingSync>0&&<button type="button" className="primary" style={{marginTop:0,padding:'7px 12px',fontSize:12.5}} onClick={onSync}><RefreshIcon size={14}/> <span>{t.syncNow} ({pendingSync})</span></button>}
     {!user&&<Link className="secondary" to="/account" style={{padding:'7px 12px',fontSize:12.5}}><UserIcon size={14}/> <span>{t.signInOrReg}</span></Link>}
    </div>
   </div>
   {recent.length===0&&<p className="muted">{t.noRecent}</p>}
   <div className="recent-list">
    {recent.map(item=><div className="recent-item" key={item.ticket_ref}>
     <div>
      <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
       <b>{lang==='te'?item.from_te:item.from_en} → {lang==='te'?item.to_te:item.to_en}</b>
       <span className={`status-badge ${item.status}`}>{item.status}</span>
       {getOfflineTicket(item.ticket_ref)&&<span className="offline-badge"><WifiOffIcon size={12}/> <span>{item.offlineBooked&&!item.offlineSynced?'Pending Sync':t.offlineReady}</span></span>}
      </div>
      <div className="muted" style={{marginTop:4,display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
       <span>{item.bus_code}</span> · <span style={{display:'inline-flex',alignItems:'center',gap:3}}><PinIcon size={12}/> {Number(item.distance_km||0).toFixed(1)} {t.km}</span> · <span style={{display:'inline-flex',alignItems:'center',gap:3}}><CalendarIcon size={12}/> {item.travel_date}</span> · <span style={{display:'inline-flex',alignItems:'center',gap:3}}><ClockIcon size={12}/> {item.travel_time}</span> · <span>₹{Number(item.fare_amount).toFixed(2)}</span>{item.passenger_name&&<span style={{display:'inline-flex',alignItems:'center',gap:3}}> · <UserIcon size={12}/> {item.passenger_name}</span>}
      </div>
     </div>
     <div className="card-actions" style={{marginTop:0,paddingTop:0}}>
      <button type="button" className="secondary" onClick={()=>{setRefInput(item.ticket_ref);lookup(item.ticket_ref);}}>{t.checkStatus}</button>
      <Link className="primary" to={`/ticket/${item.ticket_ref}`}><QrIcon size={14}/> <span>{t.openQr}</span></Link>
      <Link className="secondary" to={`/track?bus=${encodeURIComponent(item.bus_code)}`}><PinIcon size={14}/> <span>{t.trackBusBtn}</span></Link>
      <Link className="secondary" to={`/?bus=${encodeURIComponent(item.bus_code)}`}><BusIcon size={14}/> <span>{t.bookAgain}</span></Link>
     </div>
    </div>)}
   </div>
  </section>

  <ComplaintBox user={user}/>
 </main>;
}

function ComplaintBox({user}){
 const [name,setName]=useState(user?.name||'');
 const [phone,setPhone]=useState(user?.phone||'');
 const [busCode,setBusCode]=useState('');
 const [category,setCategory]=useState('DELAY');
 const [message,setMessage]=useState('');
 const [sent,setSent]=useState(false);
 const [err,setErr]=useState('');
 async function submit(e){
  e.preventDefault();setErr('');setSent(false);
  try{
   await api('/complaints',{method:'POST',body:JSON.stringify({passengerName:name||'Anonymous',passengerPhone:phone,busCode,category,message})});
   setMessage('');setSent(true);
  }catch(ex){setErr(ex.message);}
 }
 return <section className="panel">
  <p className="eyebrow">PASSENGER HELP DESK</p>
  <h2 style={{display:'flex',alignItems:'center',gap:8}}><MegaphoneIcon size={20}/> <span>Report a Bus Issue / Complaint</span></h2>
  <form onSubmit={submit}>
   <div className="two">
    <label>Your Name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Optional"/></label>
    <label>Mobile Number<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Optional"/></label>
   </div>
   <div className="two">
    <label>Bus Code (optional)<input value={busCode} onChange={e=>setBusCode(e.target.value)} placeholder="e.g. BUS-PADERU-002"/></label>
    <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="DELAY">Bus Delay</option><option value="QR_TICKET">QR Ticket / Payment</option><option value="STOP">Bus Stop Issue</option><option value="STAFF">Driver / Conductor</option><option value="GENERAL">Other</option></select></label>
   </div>
   <label>Complaint Details<input required minLength={5} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Describe the issue clearly…"/></label>
   <button className="primary">Submit Complaint</button>
   {sent&&<div className="success" style={{display:'flex',alignItems:'center',gap:8}}><CheckIcon size={16}/> <span>Complaint submitted! The Admin Control Centre has received it.</span></div>}
   {err&&<p className="error">{err}</p>}
  </form>
 </section>;
}

function Ticket({lang,t}){
 const {ref}=useParams();
 const qrWrapRef=useRef(null);
 const [data,setData]=useState(null),[offline,setOffline]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  api(`/tickets/${ref}`)
   .then(d=>{setData(d);cacheOfflineTicket(d);setOffline(false);})
   .catch(e=>{
    const cached=getOfflineTicket(ref);
    if(cached){setData(cached);setOffline(true);}
    else{setError(e.message);}
   });
 },[ref]);
 if(error)return <main className="container"><p className="error">{error}</p></main>;
 if(!data)return <main className="container">{t.loading}</main>;
 return <main className="container narrow"><section className="panel ticket">
 {(offline||data.offlineBooked)&&<div style={{marginBottom:12}}><span className="offline-badge" style={{display:'inline-flex',alignItems:'center',gap:4}}><WifiOffIcon size={12}/> <span>{data.offlineBooked&&!data.offlineSynced?'Signed Offline Ticket (Auto-syncs online)':t.offlineMode}</span></span></div>}
 <div className="ticket-head"><span>GRAMBUS</span><span className="valid">{data.status}</span></div><h1>{t.ticket}</h1><p className="muted">Ticket reference</p><strong className="ref">{data.ticket_ref}</strong>
 <div className="ticket-meta"><span style={{display:'inline-flex',alignItems:'center',gap:4}}><CalendarIcon size={14}/> {data.travel_date}</span><span style={{display:'inline-flex',alignItems:'center',gap:4}}><ClockIcon size={14}/> {data.travel_time}</span>{Number(data.distance_km)>0&&<span style={{display:'inline-flex',alignItems:'center',gap:4}}><PinIcon size={14}/> {Number(data.distance_km).toFixed(1)} {t.km}</span>}<span className="offline-badge"><WifiOffIcon size={13}/> {t.offlineReady}</span></div>
 {data.passenger_name&&<p className="muted" style={{display:'flex',alignItems:'center',gap:5,justifyContent:'center'}}><UserIcon size={14}/> <span>{t.passenger}: <b>{data.passenger_name}</b> {data.is_guest?`(${t.guestBooking})`:''}</span></p>}
 <div className="journey"><div><small>{t.from}</small><b>{lang==='te'?data.from_te:data.from_en}</b></div><span>→</span><div><small>{t.to}</small><b>{lang==='te'?data.to_te:data.to_en}</b></div></div>
 <div ref={qrWrapRef} style={{margin:'10px 0'}}>
  {data.qrDataUrl
   ? <img className="ticket-qr" src={data.qrDataUrl} alt="Ticket QR code"/>
   : <div className="qr-canvas-wrap"><QRCodeCanvas value={data.qrPayloadJson||JSON.stringify({ticketRef:data.ticket_ref})} size={220} level="M" includeMargin/></div>
  }
 </div>
 <h2>₹{Number(data.fare_amount).toFixed(2)}</h2><p>{data.bus_code} · {data.service_type.replaceAll('_',' ')}</p>
 {data.offlineSig&&<p className="muted" style={{display:'flex',alignItems:'center',gap:6}}><ShieldIcon size={14}/> <span>Offline Verification Signature: <code>{data.offlineSig}</code></span></p>}
 {data.departure_time&&<p className="muted">{t.schedule}: {data.departure_time} – {data.arrival_time} ({data.frequency})</p>}
 {data.issued_at&&<p className="muted">Issued: {new Date(data.issued_at).toLocaleString()}</p>}
 <div className="card-actions" style={{justifyContent:'center'}}>
  <button type="button" className="secondary" onClick={()=>speakText(buildTicketSpeech({ticket:data,lang}),lang)}><VolumeIcon size={14}/> <span>{t.hearTicket}</span></button>
  <button type="button" className="primary" onClick={()=>downloadOfflineTicketPng(data,lang,qrWrapRef.current?.querySelector('canvas'))}><DownloadIcon size={14}/> <span>{t.downloadOffline}</span></button>
  <button type="button" className="secondary" onClick={()=>window.print()}><PrinterIcon size={14}/> <span>Print / Save PDF</span></button>
  <Link className="secondary" to={`/track?bus=${encodeURIComponent(data.bus_code)}`}><PinIcon size={14}/> <span>{t.trackBusBtn}</span></Link>
 </div></section></main>
}

function Validate(){
 const [token,setToken]=useState(''),[offlinePayload,setOfflinePayload]=useState(null),[result,setResult]=useState(null),[error,setError]=useState('');
 useEffect(()=>{
  const scanner=new Html5QrcodeScanner('reader',{fps:10,qrbox:{width:230,height:230}},false);
  scanner.render(text=>{
   try{
    const parsed=JSON.parse(text);
    if(parsed.ticketRef){
     setToken(parsed.ticketRef);
     if(parsed.offlineSig) setOfflinePayload(parsed);
     else setOfflinePayload(null);
    }else{setToken(text);setOfflinePayload(null);}
   }catch{setToken(text);setOfflinePayload(null);}
   scanner.clear().catch(()=>{});
  },()=>{});
  return()=>{scanner.clear().catch(()=>{});};
 },[]);

 async function validate(){
  setError('');setResult(null);
  let ref=token.trim();
  let payload=offlinePayload;
  if(ref.startsWith('{')){
   try{
    const j=JSON.parse(ref);
    if(j.ticketRef){ref=j.ticketRef;if(j.offlineSig) payload=j;}
   }catch{}
  }
  try{
   setResult(await api('/tickets/validate',{method:'POST',body:JSON.stringify({ticketRef:ref,offlinePayload:payload||undefined})}));
  }catch(e){
   // Offline conductor fallback: verify cryptographic signature locally when internet is down
   if(payload&&(e.message==='Failed to fetch'||!navigator.onLine)){
    const ok=await verifyOfflinePayloadLocal(payload);
    setResult({valid:ok,offlineLocalVerification:true,ticket:payload,error:ok?undefined:'Offline signature tampered'});
   }else{
    setError(e.message);
   }
  }
 }

 return <main className="container narrow"><section className="panel"><h1>Ticket validation</h1><p>Admin/authorized staff scanner — supports both online tickets and signed offline QR tickets.</p><div id="reader"></div><label>Ticket reference or Offline QR JSON<input value={token} onChange={e=>{setToken(e.target.value);setOfflinePayload(null);}} placeholder="Paste UUID or signed offline QR JSON"/></label><button className="primary" disabled={!token} onClick={validate}>Validate ticket</button>{error&&<p className="error">{error}</p>}{result&&<div className={result.valid?'success':'error'}><h2>{result.valid?(result.offlineVerified||result.offlineLocalVerification?'VALID OFFLINE TICKET ✓':'VALID TICKET ✓'):'NOT VALID'}</h2><pre>{JSON.stringify(result.ticket||result,null,2)}</pre></div>}</section></main>;
}

export default App;
