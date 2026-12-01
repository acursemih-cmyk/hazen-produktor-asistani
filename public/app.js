const $ = (id) => document.getElementById(id);
const KEY = "hazen-content-v1";
let items = JSON.parse(localStorage.getItem(KEY) || "[]");
let currentAudio = null, uploadedVisual = null;
const week = [
 ["PAZARTESİ","808 Bass'in Neden Profesyonel Duyulmuyor?","FL Studio: tuning, kick/808 dengesi ve seviye kontrolü."],
 ["SALI","Bilgisayarın Olmadan Rap Beat Yapabilirsin!","BandLab mobilde drum machine, melodi ve bass ile beat."],
 ["ÇARŞAMBA","Trap Beat'lerini Güçlendiren Drum Dizilimi","Kick, snare, hi-hat roll ve groove oluşturma."],
 ["PERŞEMBE","Beat'in Neden Telefonda Kötü Duyuluyor?","Kick/808 çakışması, EQ ve farklı sistemlerde kontrol."],
 ["CUMA","Sıradan Bir Melodiyi Rap Beat'e Dönüştür!","Sample seçimi, chop, filtre, reverb ve davullar."]
];
function persist(){localStorage.setItem(KEY,JSON.stringify(items));refresh();}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function refresh(){
 $("draftCount").textContent=items.filter(x=>x.status==="Taslak").length;
 $("pendingCount").textContent=items.filter(x=>x.status==="Onay bekliyor").length;
 $("publishedCount").textContent=items.filter(x=>x.status==="Yayınlandı").length;
 const recent=[...items].reverse().slice(0,3);
 $("recentList").className=recent.length?"content-list":"content-list empty";
 $("recentList").innerHTML=recent.length?recent.map(rowHTML).join(""):"Henüz içerik oluşturmadın. İlk Reels taslağını hazırla.";
 $("libraryList").className=items.length?"content-list":"content-list empty";
 $("libraryList").innerHTML=items.length?[...items].reverse().map(rowHTML).join(""):"Arşiv boş.";
}
function rowHTML(x){return `<div class="content-row"><div><h4>${esc(x.topic)}</h4><p>${esc(x.category||"Reels")} · ${esc(x.status)} · ${new Date(x.date).toLocaleDateString("tr-TR")}</p></div><div class="row-actions"><button class="secondary" onclick="editItem('${x.id}')">Düzenle</button><button class="secondary" onclick="exportItem('${x.id}')">Dışa aktar</button>${x.status!=="Yayınlandı"?`<button class="primary" onclick="approveItem('${x.id}')">Onayla</button>`:""}<button class="secondary" onclick="deleteItem('${x.id}')">Sil</button></div></div>`;}
function show(view){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===view));document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===view));const names={dashboard:"Genel Bakış",studio:"İçerik Stüdyosu",calendar:"Haftalık Plan",library:"İçerik Arşivi",analytics:"Performans",settings:"Ayarlar & Bağlantılar"};$("pageTitle").textContent=names[view];}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)));
function createItem(status="Taslak"){
 const topic=$("topic").value.trim(),script=$("script").value.trim();
 if(!topic||!script){toast("Konu ve senaryo alanlarını doldur.");return null;}
 const item={id:crypto.randomUUID(),topic,script,category:$("category").value,duration:$("duration").value,tone:$("tone").value,status,date:new Date().toISOString(),audio:currentAudio,visual:uploadedVisual};
 items.push(item);persist();return item;
}
$("saveBtn").onclick=()=>{const x=createItem();if(x)toast("Taslak arşive kaydedildi.");};
$("approveBtn").onclick=()=>{const x=createItem("Onay bekliyor");if(x)toast("İçerik onay bekleyenlere eklendi.");};
$("generateBtn").onclick=async()=>{
 const topic=$("topic").value.trim();if(!topic){toast("Önce bir konu yaz.");return;}
 $("generateBtn").disabled=true;$("generateBtn").textContent="Oluşturuluyor…";$("genStatus").textContent="Yapay zekâ senaryoyu hazırlıyor…";
 try{const r=await fetch("/api/generate-script",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({topic,duration:$("duration").value,tone:$("tone").value})});const d=await r.json();if(!r.ok)throw Error(d.error||"Üretim başarısız");$("script").value=d.content;$("genStatus").textContent="Senaryo hazır. Düzenleyebilir ve kaydedebilirsin.";toast("Senaryo oluşturuldu.");}
 catch(e){$("genStatus").textContent=e.message;toast(e.message);}
 finally{$("generateBtn").disabled=false;$("generateBtn").textContent="✦ Yapay zekâyla senaryo oluştur";}
};
$("voiceBtn").onclick=async()=>{
 const text=$("script").value.trim();if(!text){toast("Önce senaryo yaz.");return;}
 $("voiceBtn").disabled=true;$("voiceBtn").textContent="Ses üretiliyor…";
 try{const r=await fetch("/api/voice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text})});const d=await r.json();if(!r.ok)throw Error(d.error||"Ses üretilemedi");currentAudio=d.url;$("audioPlayer").src=d.url;$("audioPlayer").hidden=false;$("audioPlayer").style.width="100%";toast("Türkçe seslendirme hazır.");}
 catch(e){toast(e.message);}finally{$("voiceBtn").disabled=false;$("voiceBtn").textContent="♫ Seslendir";}
};
$("uploadBtn").onclick=async()=>{
 const f=$("visualFile").files[0];if(!f){toast("Önce dosya seç.");return;}
 const fd=new FormData();fd.append("visual",f);
 try{const r=await fetch("/api/upload-visual",{method:"POST",body:fd});const d=await r.json();if(!r.ok)throw Error(d.error||"Yükleme başarısız");uploadedVisual=d.path;$("uploadStatus").textContent=`Eklendi: ${f.name}`;toast("Görsel projeye eklendi.");}catch(e){toast(e.message);}
};
window.editItem=(id)=>{const x=items.find(a=>a.id===id);if(!x)return;show("studio");$("topic").value=x.topic;$("script").value=x.script;$("category").value=x.category;$("duration").value=x.duration;$("tone").value=x.tone;currentAudio=x.audio;uploadedVisual=x.visual;toast("İçerik editöre yüklendi.");};
window.exportItem=(id)=>{const x=items.find(a=>a.id===id);if(!x)return;const blob=new Blob([`# ${x.topic}\n\nKategori: ${x.category}\nSüre: ${x.duration} saniye\nDurum: ${x.status}\n\n${x.script}\n`],{type:"text/markdown"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`hazen-${x.topic.toLowerCase().replace(/[^a-z0-9ğüşöçıİ]+/gi,"-")}.md`;a.click();URL.revokeObjectURL(a.href);};
window.approveItem=(id)=>{const x=items.find(a=>a.id===id);if(x){x.status="Onaylandı";persist();toast("İçerik onaylandı. Instagram'a otomatik gönderilmedi.");}};
window.deleteItem=(id)=>{if(confirm("Bu içeriği silmek istiyor musun?")){items=items.filter(x=>x.id!==id);persist();}};
$("weekGrid").innerHTML=week.map((d,i)=>`<div class="day-card"><small>${d[0]}</small><h4>${d[1]}</h4><p>${d[2]}</p><button class="secondary" onclick="useWeek(${i})">Taslak oluştur</button></div>`).join("");
window.useWeek=(i)=>{$("topic").value=week[i][1];$("category").value=["FL Studio","BandLab","Trap / Drill","Mix & Mastering","Sample / Melodi"][i];show("studio");};
$("seedBtn").onclick=()=>{let added=0;week.forEach((d,i)=>{if(!items.some(x=>x.topic===d[1])){items.push({id:crypto.randomUUID(),topic:d[1],script:`HOOK: ${d[1]}\\n\\nBu videoda ${d[2]} konusunu kısa ve anlaşılır şekilde anlatıyoruz.\\n\\nSAHNE PLANI:\\n0-3 sn: Dikkat çekici giriş\\n3-15 sn: Sorunu göster\\n15-35 sn: Uygulamalı çözüm\\n35-45 sn: Özet ve takip çağrısı\\n\\nAÇIKLAMA: Daha fazla prodüksiyon ipucu için takip et.\\n#hazen #rapproduction #beatmaking #flstudio #bandlab #turkishrap #trapbeat #musicproducer`,category:["FL Studio","BandLab","Trap / Drill","Mix & Mastering","Sample / Melodi"][i],duration:"45",tone:"Enerjik, öğretici ve samimi",status:"Taslak",date:new Date().toISOString()});added++;}});persist();toast(`${added} haftalık öneri arşive eklendi.`);};
$("saveMetrics").onclick=()=>{const m={views:+$("views").value||0,likes:+$("likes").value||0,comments:+$("comments").value||0,followers:+$("followers").value||0};localStorage.setItem("hazen-metrics",JSON.stringify(m));renderMetrics();toast("Performans verileri kaydedildi.");};
function renderMetrics(){const m=JSON.parse(localStorage.getItem("hazen-metrics")||'{"views":0,"likes":0,"comments":0,"followers":0}');const eng=m.views?((m.likes+m.comments)/m.views*100).toFixed(1)+"%":"0%";$("metricCards").innerHTML=`<article><small>TOPLAM İZLENME</small><strong>${m.views.toLocaleString("tr-TR")}</strong></article><article><small>ETKİLEŞİM ORANI</small><strong>${eng}</strong></article><article><small>YENİ TAKİPÇİ</small><strong>${m.followers}</strong></article><article><small>YORUM</small><strong>${m.comments}</strong></article>`;$("recommendation").textContent=m.views?`İzlenme: ${m.views}, etkileşim oranı: ${eng}. İzlenme başına etkileşimi artırmak için ilk 2-3 saniyede sonucu göster, videoda tek bir teknik konuya odaklan ve sonunda net bir soru sor. En iyi performanslı konuları sonraki haftaya taşı.`:"İlk performans verilerini eklediğinde içerik stratejini değerlendirebilirsin. Şimdilik haftada 5 Reels ve ilk 3 saniyede güçlü bir hook hedefle.";}
$("publishBtn").onclick=async()=>{
 if(!$("publishConfirm").checked){toast("Önce yayın onay kutusunu işaretle.");return;}
 const url=$("publishUrl").value.trim();if(!url){toast("Herkese açık HTTPS video URL'si gerekli.");return;}
 if(!confirm("Bu içerik Instagram hesabında yayınlanacak. Devam edilsin mi?"))return;
 $("publishBtn").disabled=true;
 try{const r=await fetch("/api/instagram/publish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({videoUrl:url,caption:$("publishCaption").value,approved:true})});const d=await r.json();if(!r.ok)throw Error(d.error||"Yayınlama başarısız");toast("Instagram yayınlama isteği tamamlandı.");}
 catch(e){toast(e.message);}finally{$("publishBtn").disabled=false;}
};
async function checkHealth(){try{const r=await fetch("/api/health");const d=await r.json();$("aiState").textContent=d.aiConfigured?"OpenAI API anahtarı algılandı.":"API anahtarı .env dosyasına eklenmeli."; $("aiBadge").textContent=d.aiConfigured?"HAZIR":"AYARLANMADI";$("igState").textContent=d.instagramConfigured?"Meta erişim bilgileri algılandı.":"Meta erişim belirteci ve Instagram kullanıcı ID'si eklenmeli."; $("igBadge").textContent=d.instagramConfigured?"AYARLANDI":"BAĞLI DEĞİL";}catch{$("aiState").textContent="Sunucu bağlantısı yok.";}}
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
refresh();renderMetrics();checkHealth();
