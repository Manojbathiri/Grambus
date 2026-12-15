import React,{useEffect,useMemo,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {Html5QrcodeScanner} from 'html5-qrcode';
import {api} from './api';
import {
 loadOfflineCatalog,saveOfflineCatalog,roadDistanceKm,computeLocalFare,
 parseVoiceBookingCommand,speakText,buildFareSpeech,buildTicketSpeech,
 saveMyTicket,cacheOfflineTicket,createOfflineBooking
} from './offline';
import {
 CameraIcon, TicketIcon, PinIcon, RefreshIcon, MicIcon, PlayIcon, VolumeIcon, CheckIcon, BusIcon,
 ClockIcon, UserIcon
} from './icons';

export function QrScannerPage({lang,t}){
 const [buses,setBuses]=useState(()=>loadOfflineCatalog().buses||[]);
 const [scannedBus,setScannedBus]=useState(null);
 const [manualCode,setManualCode]=useState('');
 const [scannerKey,setScannerKey]=useState(0);
 const [error,setError]=useState('');

 useEffect(()=>{
  api('/buses').then(list=>{setBuses(list);saveOfflineCatalog(list);}).catch(()=>{});
 },[]);

 async function identifyBus(rawText){
  setError('');
  let code=(rawText||'').trim();
  try{
   if(code.startsWith('http')){
    const u=new URL(code);
    if(u.searchParams.get('bus')) code=u.searchParams.get('bus');
   }else if(code.startsWith('{')){
    const j=JSON.parse(code);
    if(j.busCode||j.bus) code=j.busCode||j.bus;
   }
  }catch{}
  if(!code){setError('No bus code detected.');return;}
  try{
   const b=await api(`/buses/${encodeURIComponent(code.toUpperCase())}`);
   setScannedBus(b);
   speakText(lang==='te'?`బస్సు ${b.bus_code} గుర్తించబడింది.`:`Bus ${b.bus_code} identified.`,lang);
  }catch{
   const local=buses.find(x=>x.bus_code.toLowerCase()===code.toLowerCase());
   if(local){setScannedBus(local);}
   else{setScannedBus(null);setError(`Bus code "${code}" was not found in GramBus.`);}
  }
 }

 useEffect(()=>{
  const scanner=new Html5QrcodeScanner('dedicated-bus-qr-reader',{fps:10,qrbox:{width:240,height:240}},false);
  scanner.render(text=>{
   scanner.clear().catch(()=>{});
   identifyBus(text);
  },()=>{});
  return ()=>{scanner.clear().catch(()=>{});};
 },[scannerKey]);

 return <main className="container narrow">
  <section className="panel">
   <p className="eyebrow">IN-BUS QR CODE SCANNER</p>
   <h2><CameraIcon size={20}/> {lang==='te'?'బస్సులోని QR కోడ్ స్కాన్ చేయండి':'Scan the QR Code Inside the Bus'}</h2>
   <p className="muted" style={{marginTop:-10,marginBottom:16}}>
    {lang==='te'?'బస్సులో అంటించిన గ్రామ్ బస్ QR స్టిక్కర్‌ను స్కాన్ చేసి తక్షణమే టికెట్ బుక్ చేయండి లేదా బస్సును ట్రాక్ చేయండి.':'Point your phone camera at the GramBus QR sticker inside the bus to auto-load the route, stops, and fare.'}
   </p>

   {!scannedBus&&<div className="qr-modal">
    <div id="dedicated-bus-qr-reader" style={{maxWidth:360,margin:'0 auto'}}/>
   </div>}

   {scannedBus&&<div className="status-card" style={{marginTop:0,marginBottom:16}}>
    <div className="ticket-head">
     <span style={{display:'inline-flex',alignItems:'center',gap:5}}><BusIcon size={14}/> {scannedBus.bus_code}</span>
     <span className={`svc-badge ${scannedBus.service_type}`}>{scannedBus.service_type.replaceAll('_',' ')}</span>
    </div>
    <h3 style={{margin:'10px 0 4px'}}>{scannedBus.route_name}</h3>
    <p className="muted" style={{margin:'4px 0',display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
     <span>{scannedBus.registration_number}</span> · <span style={{display:'inline-flex',alignItems:'center',gap:4}}><ClockIcon size={12}/> {scannedBus.departure_time} – {scannedBus.arrival_time}</span> · <span>{scannedBus.frequency}</span>
    </p>
    {scannedBus.driver_name&&<p className="muted" style={{margin:'4px 0',display:'flex',alignItems:'center',gap:5}}><UserIcon size={13}/> <span>Driver: {scannedBus.driver_name} · {scannedBus.depot_name}</span></p>}
    <div className="card-actions">
     <Link className="primary" to={`/?bus=${encodeURIComponent(scannedBus.bus_code)}`}><TicketIcon size={14}/> <span>{t.bookBus}</span></Link>
     <Link className="secondary" to={`/track?bus=${encodeURIComponent(scannedBus.bus_code)}`}><PinIcon size={14}/> <span>{t.trackBusBtn}</span></Link>
     <button type="button" className="secondary" onClick={()=>{setScannedBus(null);setScannerKey(k=>k+1);}}><RefreshIcon size={14}/> <span>Scan Another</span></button>
    </div>
   </div>}

   <form className="status-search" onSubmit={e=>{e.preventDefault();identifyBus(manualCode);}}>
    <label>
     {lang==='te'?'లేదా బస్ కోడ్ నమోదు చేయండి':'Or enter Bus Code / QR URL manually'}
     <input value={manualCode} onChange={e=>setManualCode(e.target.value)} placeholder="e.g. BUS-PDR-VSP-028"/>
    </label>
    <button className="primary" disabled={!manualCode.trim()}>Find Bus</button>
   </form>

   <div style={{marginTop:16}}>
    <small className="muted" style={{display:'block',marginBottom:8}}>Quick test sample bus QR codes:</small>
    <div className="stop-chips">
     {['BUS-ARAKU-001','BUS-PADERU-002','BUS-CHINTAPALLE-004','BUS-PDR-VSP-028','BUS-UD-ARAKU-021'].map(code=>
      <button key={code} type="button" className="bus-mini" onClick={()=>identifyBus(code)}><CameraIcon size={13}/> <span>{code}</span></button>
     )}
    </div>
   </div>

   {error&&<p className="error" style={{marginTop:14}}>{error}</p>}
  </section>
 </main>;
}

const VOICE_SAMPLES=[
 {te:'పాడేరు నుంచి చింతపల్లి వెళ్లాలి',en:'Paderu to Chintapalle'},
 {te:'పాడేరు నుంచి విశాఖపట్నం వెళ్లాలి',en:'Paderu to Visakhapatnam'},
 {te:'అరకు నుంచి పాడేరు వెళ్లాలి',en:'Araku Valley to Paderu'},
 {te:'రంపచోడవరం నుంచి మారేడుమిల్లి వెళ్లాలి',en:'Rampachodavaram to Maredumilli'},
 {te:'లంబసింగి నుంచి చింతపల్లి వెళ్లాలి',en:'Lambasingi to Chintapalle'}
];

export function VoiceAssistantPage({lang,t,user,onOfflineCreated}){
 const nav=useNavigate();
 const [buses,setBuses]=useState(()=>loadOfflineCatalog().buses||[]);
 const [stops,setStops]=useState(()=>loadOfflineCatalog().stopsByBus?.['BUS-ARAKU-001']||[]);
 const [serviceType,setServiceType]=useState('EXPRESS');
 const [listening,setListening]=useState(false);
 const [transcript,setTranscript]=useState('');
 const [fromStop,setFromStop]=useState(null);
 const [toStop,setToStop]=useState(null);
 const [fare,setFare]=useState(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');

 useEffect(()=>{
  api('/buses').then(list=>{setBuses(list);saveOfflineCatalog(list);}).catch(()=>{});
  api('/buses/BUS-ARAKU-001/stops').then(list=>{setStops(list);saveOfflineCatalog(null,'BUS-ARAKU-001',list);}).catch(()=>{});
 },[]);

 const activeBusCode=serviceType==='ULTRA_DELUXE'?'BUS-UD-ALL-026':'BUS-ARAKU-001';
 const activeBus=useMemo(()=>buses.find(b=>b.bus_code===activeBusCode)||{bus_code:activeBusCode,service_type:serviceType,departure_time:'06:00 AM',arrival_time:'02:30 PM',frequency:'Daily'},[buses,activeBusCode,serviceType]);

 async function computeFare(fStop,tStop,svc){
  if(!fStop||!tStop) return;
  const dist=roadDistanceKm(fStop,tStop);
  const amt=computeLocalFare(dist,svc);
  const bCode=svc==='ULTRA_DELUXE'?'BUS-UD-ALL-026':'BUS-ARAKU-001';
  try{
   const srv=await api(`/fares?busCode=${encodeURIComponent(bCode)}&fromStopId=${fStop.id}&toStopId=${tStop.id}`);
   const finalAmt=svc==='PALLE_VELUGU'?computeLocalFare(Number(srv.distance_km),svc):Number(srv.amount);
   setFare({distance_km:Number(srv.distance_km),amount:finalAmt});
   speakText(buildFareSpeech({fromStop:fStop,toStop:tStop,distanceKm:srv.distance_km,fareAmount:finalAmt,lang}),lang);
  }catch{
   setFare({distance_km:dist,amount:amt});
   speakText(buildFareSpeech({fromStop:fStop,toStop:tStop,distanceKm:dist,fareAmount:amt,lang}),lang);
  }
 }

 useEffect(()=>{
  if(fromStop&&toStop) computeFare(fromStop,toStop,serviceType);
 },[serviceType]);

 function handleSpoken(phrase){
  setTranscript(phrase);
  setError('');
  const {fromStop:f,toStop:to}=parseVoiceBookingCommand(phrase,stops);
  if(f&&to){
   setFromStop(f);setToStop(to);
   computeFare(f,to,serviceType);
  }else if(to){
   setToStop(to);
   setFare(null);
   const msg=lang==='te'?`దిగే ప్రదేశం ${to.name_te} గుర్తించబడింది. ఇప్పుడు ఎక్కే ప్రదేశం మరియు దిగే ప్రదేశం రెండూ చెప్పండి.`:`Detected destination ${to.name_en}. Please speak both boarding and destination stops.`;
   setError(msg);
   speakText(msg,lang);
  }else{
   const msg=lang==='te'?'ప్రదేశాల పేర్లు గుర్తించబడలేదు. ఉదాహరణకు "పాడేరు నుంచి చింతపల్లి వెళ్లాలి" అని చెప్పండి.':'Could not detect stop names. Try saying "Paderu to Chintapalle" or tap a sample phrase below.';
   setError(msg);
   speakText(msg,lang);
  }
 }

 function listenNow(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){
   const msg=lang==='te'?'ఈ బ్రౌజర్ మైక్రోఫోన్ గుర్తింపును సపోర్ట్ చేయదు. కింద ఉన్న తెలుగు ఉదాహరణ బటన్ నొక్కండి.':'Voice recognition is unavailable in this browser. Tap any sample voice phrase below to test.';
   setError(msg);
   speakText(msg,lang);
   return;
  }
  const rec=new SR();
  rec.lang=lang==='te'?'te-IN':'en-IN';
  rec.interimResults=false;
  setListening(true);setError('');
  rec.onresult=e=>{
   const spoken=(e.results?.[0]?.[0]?.transcript||'').trim();
   setListening(false);
   handleSpoken(spoken);
  };
  rec.onerror=()=>{setListening(false);setError(lang==='te'?'మైక్రోఫోన్ అందుబాటులో లేదు. కింద ఉన్న ఉదాహరణ నొక్కండి.':'Microphone unavailable. Tap any sample command below.');};
  rec.onend=()=>setListening(false);
  rec.start();
 }

 async function bookNow(){
  if(!fromStop||!toStop) return;
  setBusy(true);setError('');
  const d=new Date();
  const today=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  try{
   const pending=await api('/tickets',{
    method:'POST',
    body:JSON.stringify({busCode:activeBusCode,fromStopId:Number(fromStop.id),toStopId:Number(toStop.id),travelDate:today,travelTime:activeBus.departure_time||'06:00 AM',guestMode:!user})
   });
   await api('/payments/sandbox',{method:'POST',body:JSON.stringify({ticketRef:pending.ticket_ref,outcome:'SUCCESS'})});
   saveMyTicket(pending.ticket_ref);
   const full=await api(`/tickets/${encodeURIComponent(pending.ticket_ref)}`).catch(()=>null);
   if(full){cacheOfflineTicket(full);speakText(buildTicketSpeech({ticket:full,lang}),lang);}
   nav(`/ticket/${pending.ticket_ref}`);
  }catch{
   const off=await createOfflineBooking({
    busObj:activeBus,busCode:activeBusCode,fromStop,toStop,travelDate:today,travelTime:activeBus.departure_time||'06:00 AM',
    passengerName:user?.name||null,passengerPhone:user?.phone||null,isGuest:!user
   });
   if(onOfflineCreated) onOfflineCreated();
   speakText(buildTicketSpeech({ticket:off,lang}),lang);
   nav(`/ticket/${off.ticket_ref}`);
  }finally{setBusy(false);}
 }

 return <main className="container narrow">
  <section className="panel" style={{textAlign:'center'}}>
   <p className="eyebrow">TELUGU &amp; ENGLISH VOICE BOOKING</p>
   <h2><MicIcon size={20}/> {lang==='te'?'తెలుగు వాయిస్ అసిస్టెంట్':'Voice Assistant — Telugu & English Booking'}</h2>
   <p className="muted" style={{marginTop:-10,marginBottom:20}}>
    {lang==='te'?'మైక్ నొక్కి "పాడేరు నుంచి చింతపల్లి వెళ్లాలి" అని చెప్పండి — రూట్, దూరం మరియు టికెట్ ధర వెంటనే వస్తుంది.':'Tap the mic and say your route (e.g. "పాడేరు నుంచి చింతపల్లి వెళ్లాలి" or "Paderu to Visakhapatnam") to book hands-free.'}
   </p>

   <button type="button" className={`primary easy-big-btn${listening?' listening':''}`} onClick={listenNow} style={{maxWidth:360,margin:'0 auto 14px'}}>
    <MicIcon size={20}/> <span>{listening?(lang==='te'?'వింటోంది… మాట్లాడండి':'Listening… Speak now'):(lang==='te'?'నొక్కి మాట్లాడండి':'Tap & Speak Your Route')}</span>
   </button>

   <div className="pills" style={{justifyContent:'center',margin:'12px 0'}}>
    {['PALLE_VELUGU','EXPRESS','ULTRA_DELUXE'].map(st=>
     <button key={st} type="button" className={`pill${serviceType===st?' active':''}`} onClick={()=>setServiceType(st)}>{st.replaceAll('_',' ')}</button>
    )}
   </div>

   <div style={{marginTop:14}}>
    <small className="muted" style={{display:'block',marginBottom:8}}>{lang==='te'?'లేదా కింద ఉదాహరణ నొక్కి ప్రయత్నించండి:':'Or tap a sample Telugu / English voice command:'}</small>
    <div className="stop-chips" style={{justifyContent:'center'}}>
     {VOICE_SAMPLES.map((s,i)=><button key={i} type="button" className="bus-mini" onClick={()=>handleSpoken(lang==='te'?s.te:s.en)}><PlayIcon size={12}/> <span>"{lang==='te'?s.te:s.en}"</span></button>)}
    </div>
   </div>

   {transcript&&<div className="schedule-bar" style={{justifyContent:'center',marginTop:16}}>🗣️ "{transcript}"</div>}
   {error&&<p className="error" style={{marginTop:12}}>{error}</p>}

   {fromStop&&toStop&&fare&&<div className="easy-fare-box" style={{marginTop:18}}>
    <div style={{fontSize:20,fontWeight:800}}>{lang==='te'?fromStop.name_te:fromStop.name_en} → {lang==='te'?toStop.name_te:toStop.name_en}</div>
    <div className="muted" style={{marginTop:6,display:'flex',alignItems:'center',gap:6,justifyContent:'center'}}><BusIcon size={14}/> <span>{activeBusCode} ({serviceType.replaceAll('_',' ')})</span> · <PinIcon size={13}/> <span>{Number(fare.distance_km).toFixed(1)} {t.km}</span></div>
    <strong>₹{Number(fare.amount).toFixed(0)}</strong>
    <div className="card-actions" style={{justifyContent:'center'}}>
     <button type="button" className="secondary" onClick={()=>speakText(buildFareSpeech({fromStop,toStop,distanceKm:fare.distance_km,fareAmount:fare.amount,lang}),lang)}><VolumeIcon size={14}/> <span>{t.hearFare}</span></button>
     <button type="button" className="primary" disabled={busy} onClick={bookNow}>{busy?t.loading:<><CheckIcon size={14}/> <span>{t.bookBus}</span></>}</button>
    </div>
   </div>}
  </section>
 </main>;
}
