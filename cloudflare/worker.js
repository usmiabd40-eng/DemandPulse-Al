const BASE = [
 ["Ada'a","Oromia",10800],["Lume","Oromia",9600],["Boset","Oromia",8800],
 ["Dugda","Oromia",8200],["Debre Zeit","Oromia",10400],["Shashamane","Oromia",9900],
 ["Adama Zuria","Oromia",11200],["Hawassa Zuria","Sidama",9400],
 ["Bahir Dar Zuria","Amhara",10600],["Gondar Zuria","Amhara",9100],
 ["Jimma","Oromia",10100],["Nekemte","Oromia",9300]
];
const bookings = new Map();
function json(data, status=200) {
 return new Response(JSON.stringify(data), {status, headers:{"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*"}});
}
function forecast() {
 return BASE.map(([woreda,region,base]) => {
   const booked = bookings.get(woreda) || 0;
   const demand = base + booked;
   const planned = base * 0.96;
   return {woreda,region,forecast_quintals:Math.round(demand),lower_quintals:Math.round(demand*.88),
    upper_quintals:Math.round(demand*1.12),traditional_quintals:Math.round(planned),
    prebook_quintals:Math.round(booked),stockout_risk:demand>planned*1.12?"High":demand>planned?"Medium":"Low"};
 });
}
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null,{headers:{
   "access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS",
   "access-control-allow-headers":"content-type"}});
  if (url.pathname === "/api/health") return json({status:"ok",data_status:"SYNTHETIC_DEMONSTRATION"});
  if (url.pathname === "/api/forecast" && request.method === "GET") {
   return json({data_status:"SYNTHETIC_DEMONSTRATION",forecast_method:"Edge demonstration heuristic; Python model training is in forecast_engine.py",
    season:"Season 5 / 2026",woredas:forecast()});
  }
  if (url.pathname === "/api/prebook" && request.method === "POST") {
   let body; try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400); }
   const allowed = BASE.map(x=>x[0]);
   if (!allowed.includes(body.woreda) || typeof body.quintals!=="number" || body.quintals<=0 || body.quintals>100000)
    return json({error:"Select a valid woreda and a positive quintal amount."},400);
   bookings.set(body.woreda,(bookings.get(body.woreda)||0)+body.quintals);
   return json({accepted:true,data_status:"DEMO_BOOKING_NOT_OFFICIAL",
    message:"Demo pre-booking accepted for this Worker instance.",booking:body,woredas:forecast()});
  }
  if (env.ASSETS) return env.ASSETS.fetch(request);
  return new Response("EABC DemandPulse AI API",{headers:{"content-type":"text/plain"}});
 }
};
