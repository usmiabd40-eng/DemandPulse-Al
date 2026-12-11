const BASE = [
 ["Ada'a","Oromia",10800],["Lume","Oromia",9600],["Boset","Oromia",8800],
 ["Dugda","Oromia",8200],["Debre Zeit","Oromia",10400],["Shashamane","Oromia",9900],
 ["Adama Zuria","Oromia",11200],["Hawassa Zuria","Sidama",9400],
 ["Bahir Dar Zuria","Amhara",10600],["Gondar Zuria","Amhara",9100],
 ["Jimma","Oromia",10100],["Nekemte","Oromia",9300]
];
let modelForecastPromise;
const MODEL_EXPORT_URL = "https://raw.githubusercontent.com/usmiabd40-eng/DemandPulse-Al/main/artifacts/dashboard_forecasts.json.gz.b64";
const DASHBOARD_HTML = "<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>EABC DemandPulse AI</title><style>\n:root{font-family:Inter,system-ui,Arial;color:#172b24;background:#f3f7f4}*{box-sizing:border-box}body{margin:0}.top{background:#103c2b;color:white;padding:22px max(20px,calc((100% - 1180px)/2));display:flex;justify-content:space-between;align-items:center;gap:16px}.brand{font-weight:800;font-size:20px}.sub{font-size:12px;color:#c8dfd1}.wrap{max-width:1180px;margin:auto;padding:24px 18px}.notice{background:#fff5d9;border:1px solid #f0d58b;padding:12px 14px;border-radius:10px;font-size:13px;margin-bottom:18px}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.card{background:white;border:1px solid #e1eae4;border-radius:13px;padding:16px;box-shadow:0 2px 8px #193c2910}.stat{font-size:25px;font-weight:800;margin-top:7px}.muted{color:#6d8176;font-size:12px}.toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:24px 0 12px;flex-wrap:wrap}h2{font-size:18px;margin:0}button,select,input{font:inherit;border:1px solid #d2dfd6;border-radius:8px;padding:10px;background:white}button{background:#176b48;color:white;border:0;font-weight:700;cursor:pointer}button.secondary{background:#e8f1eb;color:#20583d}.tablewrap{overflow:auto}table{border-collapse:collapse;width:100%;min-width:650px;font-size:13px}th,td{text-align:left;padding:12px;border-bottom:1px solid #edf1ee}th{color:#718278;font-weight:600;background:#f9fbf9}.risk{border-radius:30px;padding:4px 9px;font-size:11px;font-weight:700}.High{background:#ffe3df;color:#a33325}.Medium{background:#fff0d2;color:#8d5b00}.Low{background:#dff4e7;color:#17623b}.grid2{display:grid;grid-template-columns:1.3fr .9fr;gap:14px;margin-top:16px}.formgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.formgrid label{font-size:12px;color:#63776c;display:grid;gap:5px}.formgrid .full{grid-column:1/-1}.small{font-size:12px;color:#718278}.footer{padding:24px 0;color:#73847b;font-size:12px}@media(max-width:760px){.stats{grid-template-columns:1fr 1fr}.grid2{grid-template-columns:1fr}.top{align-items:flex-start;flex-direction:column}.formgrid{grid-template-columns:1fr}.formgrid .full{grid-column:auto}}\n</style></head><body>\n<header class=\"top\"><div><div class=\"brand\">🌱 EABC DemandPulse AI</div><div class=\"sub\">District demand intelligence · Cooperative pre-booking</div></div><div><select id=\"lang\" aria-label=\"Language\"><option value=\"en\">English</option><option value=\"om\">Afaan Oromoo</option><option value=\"am\">አማርኛ</option></select></div></header>\n<main class=\"wrap\"><div class=\"notice\"><b>DEMO DATA:</b> This prototype uses synthetic demonstration estimates, not official EABC records. Demo bookings are saved in D1 for testing; they are not official EABC orders.</div>\n<div class=\"stats\"><div class=\"card\"><div class=\"muted\">Woredas covered</div><div class=\"stat\">12</div></div><div class=\"card\"><div class=\"muted\">Forecast period</div><div class=\"stat\">2026</div></div><div class=\"card\"><div class=\"muted\">Cooperative bookings</div><div class=\"stat\" id=\"bookcount\">0</div></div><div class=\"card\"><div class=\"muted\">Total AI demand (Qt)</div><div class=\"stat\" id=\"total\">—</div></div></div>\n<div class=\"toolbar\"><h2 id=\"dashTitle\">HQ & Branch Manager Dashboard</h2><div><button class=\"secondary\" id=\"traditional\">Traditional view</button> <button id=\"ai\">AI + pre-book view</button></div></div>\n<section class=\"card tablewrap\"><table><thead><tr><th>Woreda</th><th>Region</th><th id=\"forecastHead\">AI forecast (Qt)</th><th>Traditional (Qt)</th><th>Pre-book (Qt)</th><th>Stock-out risk</th></tr></thead><tbody id=\"rows\"><tr><td colspan=\"6\">Loading forecast…</td></tr></tbody></table></section>\n<div class=\"grid2\"><section class=\"card\"><h2 id=\"bookTitle\">Cooperative pre-booking simulator</h2><p class=\"small\" id=\"bookSub\">Submit a demonstration demand request. The dashboard updates immediately.</p><form id=\"booking\" class=\"formgrid\"><label>Woreda<select id=\"woreda\"></select></label><label>Crop / input<select id=\"sku\"><option value=\"WHT-001\">Improved wheat seed</option><option value=\"MAZ-001\">Improved maize seed</option><option value=\"TEF-001\">Improved teff seed</option><option value=\"FRT-001\">NPS fertilizer</option><option value=\"FRT-002\">Urea fertilizer</option></select></label><label>Quantity (quintals)<input id=\"qty\" type=\"number\" min=\"1\" step=\"1\" value=\"250\" required></label><label>Cooperative name<input id=\"coop\" value=\"Demo Farmers Cooperative\"></label><div class=\"full\"><button type=\"submit\" id=\"submit\">Submit pre-booking</button> <span class=\"small\" id=\"message\" role=\"status\"></span></div></form></section>\n<section class=\"card\"><h2>Planning comparison</h2><p class=\"small\">This dashboard uses trained Random Forest predictions exported from Google Colab and compares them with the traditional planned-allocation proxy. Results are synthetic demonstration outputs, not validated EABC impact.</p><div class=\"muted\">Allocation gap (Qt)</div><div class=\"stat\" id=\"gap\">—</div><div class=\"muted\">90% illustrative forecast range</div><p class=\"small\">The exported model uses rolling-origin empirical intervals. Observed 2026 synthetic holdout coverage was 89.58%; this is not a guarantee.</p></section></div>\n<section class=\"card\" style=\"margin-top:16px\"><div class=\"toolbar\" style=\"margin:0 0 10px\"><div><h2>Booking history</h2><p class=\"small\">Latest 100 demonstration bookings saved in Cloudflare D1.</p></div><div style=\"display:flex;gap:8px;flex-wrap:wrap\"><input id=\"adminKey\" type=\"password\" placeholder=\"HQ admin key\" aria-label=\"HQ admin key\" style=\"max-width:190px\"><button class=\"secondary\" id=\"exportBookings\" type=\"button\">Export CSV</button><button class=\"secondary\" id=\"refreshHistory\" type=\"button\">Refresh history</button></div></div><div class=\"tablewrap\"><table style=\"min-width:900px\"><thead><tr><th>Date</th><th>Woreda</th><th>Input</th><th>Quantity (Qt)</th><th>Cooperative</th><th>Source</th><th>Status</th><th>HQ action</th></tr></thead><tbody id=\"historyRows\"><tr><td colspan=\"7\">Loading booking history…</td></tr></tbody></table></div></section>\n<div class=\"footer\">EABC DemandPulse AI · KAMA Track 1A concept prototype · Scope excludes input pricing, warehouse construction and national reserve policy.</div></main>\n<script>\nconst $=id=>document.getElementById(id);let data=[];let mode=\"ai\";let count=0;\nconst words={en:{title:\"HQ & Branch Manager Dashboard\",book:\"Cooperative pre-booking simulator\",sub:\"Submit a demonstration demand request. The dashboard updates immediately.\",submit:\"Submit pre-booking\",success:\"Demo booking saved to D1. Dashboard updated.\"},om:{title:\"Daashboordii Waajjira Muummee fi Bulchiinsa Damee\",book:\"Simulaatorii ajaja duraa waldaa\",sub:\"Gaaffii fedhii fakkeenyaa galchi. Daashboordiin battalumatti haaromfama.\",submit:\"Ajaja duraa galchi\",success:\"Ajajni fakkeenyaa fudhatameera.\"},am:{title:\"የዋና መሥሪያ ቤትና የቅርንጫፍ አስተዳዳሪ ዳሽቦርድ\",book:\"የህብረት ሥራ ቅድመ-ትዕዛዝ ማስመሰያ\",sub:\"የሙከራ ፍላጎት ያስገቡ። ዳሽቦርዱ ወዲያውኑ ይዘምናል።\",submit:\"ቅድመ-ትዕዛዝ ያስገቡ\",success:\"የሙከራ ቅድመ-ትዕዛዙ ተቀብሏል።\"}};\nconst esc=s=>String(s??\"\").replace(/[&<>\"']/g,ch=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",\"\\\"\":\"&quot;\",\"'\":\"&#39;\"}[ch]));\nconst skuNames={\"WHT-001\":\"Improved wheat seed\",\"WHT-002\":\"Improved wheat seed\",\"WHT-003\":\"Improved wheat seed\",\"MAZ-001\":\"Improved maize seed\",\"MAZ-002\":\"Improved maize seed\",\"TEF-001\":\"Improved teff seed\",\"FRT-001\":\"NPS fertilizer\",\"FRT-002\":\"Urea fertilizer\"};\nasync function loadHistory(){const body=$(\"historyRows\");try{const r=await fetch(\"/api/bookings\");if(!r.ok)throw Error(\"History unavailable\");const j=await r.json();if(!j.bookings?.length){body.innerHTML='<tr><td colspan=\"8\">No bookings saved yet.</td></tr>';return}body.innerHTML=j.bookings.map(b=>'<tr><td>'+esc(new Date(b.created_at).toLocaleString())+'</td><td>'+esc(b.woreda)+'</td><td>'+esc(skuNames[b.sku_code]||b.sku_code)+'</td><td>'+Number(b.quintals).toLocaleString()+'</td><td>'+esc(b.cooperative_name)+'</td><td>'+esc(b.source)+'</td><td>'+esc(b.status)+'</td><td>'+(b.status===\"DEMO_PENDING\"?'<button type=\"button\" class=\"secondary statusAction\" data-id=\"'+esc(b.id)+'\" data-status=\"APPROVED\">Approve</button> <button type=\"button\" class=\"secondary statusAction\" data-id=\"'+esc(b.id)+'\" data-status=\"REJECTED\">Reject</button>':'—')+'</td></tr>').join(\"\")}catch(e){body.innerHTML='<tr><td colspan=\"8\">Could not load booking history. Please refresh.</td></tr>'}}\nasync function updateBookingStatus(id,status){const key=$(\"adminKey\").value.trim();if(!key){$(\"message\").textContent=\"Enter the HQ admin key first.\";return}try{const r=await fetch(\"/api/bookings/\"+encodeURIComponent(id),{method:\"PATCH\",headers:{\"content-type\":\"application/json\",\"x-admin-key\":key},body:JSON.stringify({status})});const j=await r.json();if(!r.ok)throw Error(j.error||\"Status update failed\");$(\"message\").textContent=\"Booking status updated to \"+status+\".\";await loadHistory()}catch(e){$(\"message\").textContent=e.message}}\nasync function exportBookings(){const key=$(\"adminKey\").value.trim();if(!key){$(\"message\").textContent=\"Enter the HQ admin key first.\";return}try{const r=await fetch(\"/api/bookings.csv\",{headers:{\"x-admin-key\":key}});if(!r.ok){const j=await r.json();throw Error(j.error||\"CSV export failed\")}const blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement(\"a\");a.href=url;a.download=\"demandpulse-bookings.csv\";a.click();URL.revokeObjectURL(url)}catch(e){$(\"message\").textContent=e.message}}\nfunction render(){let total=0,gap=0;$(\"rows\").innerHTML=data.map(x=>{total+=x.forecast_quintals;gap+=x.forecast_quintals-x.traditional_quintals;return '<tr><td><b>'+x.woreda+'</b></td><td>'+x.region+'</td><td><b>'+Math.round(mode===\"ai\"?x.forecast_quintals:x.traditional_quintals).toLocaleString()+'</b></td><td>'+Math.round(x.traditional_quintals).toLocaleString()+'</td><td>'+Math.round(x.prebook_quintals||0).toLocaleString()+'</td><td><span class=\"risk '+x.stockout_risk+'\">'+x.stockout_risk+'</span></td></tr>'}).join(\"\");$(\"total\").textContent=Math.round(total).toLocaleString();$(\"gap\").textContent=Math.round(gap).toLocaleString();$(\"bookcount\").textContent=count}\nasync function load(){try{let r=await fetch(\"/api/forecast\");if(!r.ok)throw Error(\"API unavailable\");let j=await r.json();data=j.woredas;count=Number(j.booking_count||0);$(\"woreda\").innerHTML=data.map(x=>'<option>'+x.woreda+'</option>').join(\"\");render()}catch(e){$(\"rows\").innerHTML='<tr><td colspan=\"6\">Could not load API. Check Worker deployment.</td></tr>'}}\n$(\"booking\").addEventListener(\"submit\",async e=>{e.preventDefault();let payload={request_id:crypto.randomUUID(),woreda:$(\"woreda\").value,sku_code:$(\"sku\").value,quintals:Number($(\"qty\").value),cooperative_name:$(\"coop\").value,language:$(\"lang\").value};$(\"submit\").disabled=true;try{let r=await fetch(\"/api/prebook\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify(payload)});let j=await r.json();if(!r.ok)throw Error(j.error||\"Request failed\");data=j.woredas;count=Number(j.booking_count||count+1);render();$(\"message\").textContent=j.duplicate?\"This booking was already saved; no duplicate was added.\":words[$(\"lang\").value].success;await loadHistory()}catch(err){$(\"message\").textContent=err.message}finally{$(\"submit\").disabled=false}});\n$(\"ai\").onclick=()=>{mode=\"ai\";render()};$(\"traditional\").onclick=()=>{mode=\"traditional\";render()};$(\"lang\").onchange=()=>{let t=words[$(\"lang\").value];$(\"dashTitle\").textContent=t.title;$(\"bookTitle\").textContent=t.book;$(\"bookSub\").textContent=t.sub;$(\"submit\").textContent=t.submit};$(\"refreshHistory\").onclick=loadHistory;$(\"exportBookings\").onclick=exportBookings;$(\"historyRows\").addEventListener(\"click\",e=>{const b=e.target.closest(\"button.statusAction\");if(b)updateBookingStatus(b.dataset.id,b.dataset.status)});load();loadHistory();\n</script></body></html>";

async function loadModelForecasts() {
 if (!modelForecastPromise) {
  modelForecastPromise = (async () => {
   const response = await fetch(MODEL_EXPORT_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
   if (!response.ok) throw new Error("Trained forecast export unavailable: " + response.status);
   const encoded = (await response.text()).trim();
   const binary = atob(encoded);
   const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
   const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
   return JSON.parse(await new Response(stream).text());
  })();
 }
 return modelForecastPromise;
}

function json(data, status=200) {
 return new Response(JSON.stringify(data), {status, headers:{"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*"}});
}
async function bookingSummary(env) {
 const totalsResult=await env.DB.prepare("SELECT woreda,SUM(quintals) AS quintals FROM cooperative_bookings WHERE status <> 'REJECTED' GROUP BY woreda").all();
 const countResult=await env.DB.prepare("SELECT COUNT(*) AS count FROM cooperative_bookings").first();
 const totals={}; for(const row of (totalsResult.results||[])) totals[row.woreda]=Number(row.quintals||0);
 return {totals,count:Number(countResult?.count||0)};
}
function forecast(records, bookingTotals={}) {
 const grouped = new Map();
 for (const row of records) {
  const current = grouped.get(row.woreda) || {woreda:row.woreda,region:row.region,forecast_quintals:0,lower_quintals:0,upper_quintals:0,traditional_quintals:0};
  current.forecast_quintals += row.ai_forecast_quintals;
  current.lower_quintals += row.prediction_lower_90;
  current.upper_quintals += row.prediction_upper_90;
  current.traditional_quintals += row.traditional_plan_quintals;
  grouped.set(row.woreda,current);
 }
 return [...grouped.values()].map(x => {
  const booked=Number(bookingTotals[x.woreda]||0), demand=x.forecast_quintals+booked, plan=x.traditional_quintals;
  return {woreda:x.woreda,region:x.region,forecast_quintals:Math.round(demand),
   lower_quintals:Math.round(x.lower_quintals+booked),upper_quintals:Math.round(x.upper_quintals+booked),
   traditional_quintals:Math.round(plan),prebook_quintals:Math.round(booked),
   stockout_risk:demand>plan*1.12?"High":demand>plan?"Medium":"Low"};
 });
}
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null,{headers:{
   "access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,PATCH,OPTIONS",
   "access-control-allow-headers":"content-type,x-admin-key"}});
  if (url.pathname === "/api/health") return json({status:"ok",data_status:"SYNTHETIC_DEMONSTRATION"});
  if (url.pathname === "/" || url.pathname === "/index.html") return new Response(DASHBOARD_HTML,{headers:{"content-type":"text/html; charset=utf-8"}});
  if (url.pathname === "/api/telegram" && request.method === "POST") {
   if (!env.TELEGRAM_WEBHOOK_SECRET || request.headers.get("x-telegram-bot-api-secret-token") !== env.TELEGRAM_WEBHOOK_SECRET)
    return json({error:"Telegram webhook secret is missing or invalid."},403);
   let update; try { update = await request.json(); } catch { return json({error:"Invalid Telegram update."},400); }
   const chatId = update.message?.chat?.id;
   const text = (update.message?.text || "").trim();
   let reply = "DemandPulse AI: send /book Woreda SKU QUINTALS. Example: /book Ada'a WHT-001 250";
   const match = text.match(/^\/(?:book|ajaja|ትዕዛዝ)\s+(.+?)\s+(WHT-001|WHT-002|WHT-003|MAZ-001|MAZ-002|TEF-001|FRT-001|FRT-002)\s+(\d+(?:\.\d+)?)$/i);
   if (match) {
    const woreda = match[1].trim(); const sku_code = match[2].toUpperCase(); const quintals = Number(match[3]);
    if (BASE.some(x=>x[0]===woreda) && quintals>0 && quintals<=100000) {
     const place=BASE.find(x=>x[0]===woreda);
     await env.DB.prepare("INSERT INTO cooperative_bookings (id,woreda,region,sku_code,quintals,cooperative_name,language,source) VALUES (?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),woreda,place[1],sku_code,quintals,"Telegram Demo Cooperative","en","telegram").run();
     reply = "Galatoomi / እናመሰግናለኛ! Demo pre-booking saved: "+woreda+" · "+sku_code+" · "+quintals+" Qt. This is not an official EABC order.";
    } else reply = "Invalid woreda or quantity. Please check the spelling and try again.";
   }
   if (chatId && env.TELEGRAM_BOT_TOKEN) {
    await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:chatId,text:reply})});
   }
   return json({ok:true,reply});
  }
  if (url.pathname === "/api/forecast" && request.method === "GET") {
   try {
    const model=await loadModelForecasts();
    const summary=await bookingSummary(env);
    return json({data_status:model.data_status,booking_count:summary.count,forecast_method:"Trained RandomForestRegressor exported from Colab",
     model:model.model,calibration_method:model.calibration_method,observed_test_coverage_percent:model.observed_test_coverage_percent,
     interval_warning:model.interval_warning,forecast_count:model.forecast_count,season:"Season 5 / 2026",woredas:forecast(model.forecasts,summary.totals)});
   } catch(error) { return json({error:"Trained forecast data could not be loaded.",detail:error.message},503); }
  }
  if (url.pathname === "/api/bookings.csv" && request.method === "GET") {
   if (!env.ADMIN_API_KEY || request.headers.get("x-admin-key") !== env.ADMIN_API_KEY) return json({error:"Unauthorized: valid HQ admin key required."},401);
   const rows=await env.DB.prepare("SELECT id,woreda,region,sku_code,quintals,cooperative_name,source,status,created_at FROM cooperative_bookings ORDER BY created_at DESC").all();
   const fields=["id","woreda","region","sku_code","quintals","cooperative_name","source","status","created_at"];
   const csv=[fields.join(","),...(rows.results||[]).map(row=>fields.map(k=>'"'+String(row[k]??"").replace(/"/g,'""')+'"').join(","))].join("\r\n");
   return new Response(csv,{headers:{"content-type":"text/csv; charset=utf-8","content-disposition":"attachment; filename=demandpulse-bookings.csv","cache-control":"no-store"}});
  }
  if (url.pathname.startsWith("/api/bookings/") && request.method === "PATCH") {
   if (!env.ADMIN_API_KEY || request.headers.get("x-admin-key") !== env.ADMIN_API_KEY) return json({error:"Unauthorized: valid HQ admin key required."},401);
   const id=decodeURIComponent(url.pathname.slice("/api/bookings/".length));
   let body; try { body=await request.json(); } catch { return json({error:"Invalid JSON."},400); }
   if (!id || !["APPROVED","REJECTED"].includes(body.status)) return json({error:"Choose APPROVED or REJECTED."},400);
   const result=await env.DB.prepare("UPDATE cooperative_bookings SET status=? WHERE id=? AND status='DEMO_PENDING'").bind(body.status,id).run();
   if (Number(result.meta?.changes||0)!==1) return json({error:"Booking not found or no longer pending. Refresh history."},409);
   const booking=await env.DB.prepare("SELECT id,woreda,sku_code,quintals,cooperative_name,status,created_at FROM cooperative_bookings WHERE id=?").bind(id).first();
   return json({updated:true,booking});
  }
  if (url.pathname === "/api/bookings" && request.method === "GET") {
   const rows=await env.DB.prepare("SELECT id,woreda,region,sku_code,quintals,cooperative_name,language,source,status,created_at FROM cooperative_bookings ORDER BY created_at DESC LIMIT 100").all();
   return json({bookings:rows.results||[]});
  }
  if (url.pathname === "/api/prebook" && request.method === "POST") {
   let body; try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400); }
   const allowed = BASE.map(x=>x[0]);
   const skuAllowed=new Set(["WHT-001","WHT-002","WHT-003","MAZ-001","MAZ-002","TEF-001","FRT-001","FRT-002"]);
   const place=BASE.find(x=>x[0]===body.woreda), cooperative=String(body.cooperative_name||"").trim();
   if (!place || !skuAllowed.has(body.sku_code) || typeof body.quintals!=="number" || !Number.isFinite(body.quintals) || body.quintals<=0 || body.quintals>100000 || !cooperative || cooperative.length>160)
    return json({error:"Enter a valid woreda, crop/input, quantity and cooperative name."},400);
   const requestId=String(body.request_id||"");
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))return json({error:"Refresh the page and submit again."},400);
   const booking={id:requestId,woreda:body.woreda,region:place[1],sku_code:body.sku_code,quintals:body.quintals,cooperative_name:cooperative,language:String(body.language||"en").slice(0,8),source:"dashboard"};
   try {
    const insert=await env.DB.prepare("INSERT OR IGNORE INTO cooperative_bookings (id,woreda,region,sku_code,quintals,cooperative_name,language,source) VALUES (?,?,?,?,?,?,?,?)").bind(booking.id,booking.woreda,booking.region,booking.sku_code,booking.quintals,booking.cooperative_name,booking.language,booking.source).run();
    const saved=await env.DB.prepare("SELECT id,woreda,region,sku_code,quintals,cooperative_name,language,source,status,created_at FROM cooperative_bookings WHERE id=?").bind(booking.id).first();
    const model=await loadModelForecasts(), summary=await bookingSummary(env);
    return json({accepted:true,duplicate:Number(insert.meta?.changes||0)===0,data_status:"DEMO_BOOKING_SAVED",booking_count:summary.count,message:"Demo pre-booking saved in D1. This is not an official EABC order.",booking:saved,woredas:forecast(model.forecasts,summary.totals)});
   } catch(error) { return json({error:"Booking could not be saved or forecasts could not be loaded.",detail:error.message},503); }
  }
  if (env.ASSETS) return env.ASSETS.fetch(request);
  return new Response("EABC DemandPulse AI API",{headers:{"content-type":"text/plain"}});
 }
};
