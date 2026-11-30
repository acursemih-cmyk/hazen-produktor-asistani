import express from "express";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({ dest: path.join(__dirname, "uploads") });
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/outputs", express.static(path.join(__dirname, "outputs")));

for (const dir of ["uploads", "outputs"]) {
  fs.mkdirSync(path.join(__dirname, dir), { recursive: true });
}

const topics = [
  "808 bass'in profesyonel duyulması", "BandLab ile telefonda beat yapımı",
  "Trap ve Drill drum pattern teknikleri", "Beat miksinde kick ve 808 dengesi",
  "Sample chop ve melodiyi dönüştürme", "Rap vokal kayıt ve temizleme",
  "Hi-hat roll ve groove", "Beat'te boşluk ve dinamik kullanımı",
  "Yeni başlayan prodüktörlerin yaptığı hatalar", "Mix & Mastering kontrol listesi"
];

app.get("/api/health", (_req, res) => res.json({
  ok: true, aiConfigured: Boolean(process.env.OPENAI_API_KEY),
  instagramConfigured: Boolean(process.env.META_ACCESS_TOKEN && process.env.INSTAGRAM_USER_ID)
}));

app.get("/api/topics", (_req, res) => res.json(topics));

app.post("/api/generate-script", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(400).json({ error: "OPENAI_API_KEY ayarlanmamış. .env dosyasına API anahtarını ekle." });
    }
    const { topic, platform = "Instagram Reels", duration = 45, tone = "Enerjik, öğretici ve samimi" } = req.body || {};
    if (!topic?.trim()) return res.status(400).json({ error: "Konu gerekli." });

    const prompt = `Türkçe rap prodüksiyon hesabı Hazen için ${duration} saniyelik ${platform} videosu hazırla.
Konu: ${topic}
Ton: ${tone}
Hedef kitle: rap prodüktörleri, beatmaker'lar ve müziğe yeni başlayanlar.
Yanıtı şu başlıklarla ve uygulanabilir şekilde ver:
HOOK (ilk 3 saniye), SESLENDİRME METNİ (yaklaşık ${duration} saniye), SAHNE PLANI (zaman kodlarıyla 4-6 sahne), EKRAN YAZILARI, AÇIKLAMA, HASHTAGLER.
Teknik iddiaları uydurma; kısa, akıcı, doğal Türkçe kullan.`;

    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_TEXT_MODEL || "gpt-4.1-mini",
        messages: [{ role: "system", content: "Sen deneyimli bir Türkçe rap müzik prodüksiyonu içerik editörüsün." }, { role: "user", content: prompt }],
        temperature: 0.7
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data.error?.message || "Yapay zekâ isteği başarısız." });
    res.json({ content: data.choices?.[0]?.message?.content || "" });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/voice", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) return res.status(400).json({ error: "Önce .env dosyasına OPENAI_API_KEY ekle." });
    const { text } = req.body || {};
    if (!text?.trim()) return res.status(400).json({ error: "Seslendirilecek metin gerekli." });
    const r = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
        voice: process.env.OPENAI_TTS_VOICE || "onyx",
        input: text.slice(0, 4000),
        instructions: "Türkçe konuş. Erkek anlatıcı tonu, net telaffuz, enerjik ama doğal ve öğretici bir sosyal medya anlatımı kullan.",
        response_format: "mp3"
      })
    });
    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      return res.status(r.status).json({ error: err.error?.message || "Ses üretimi başarısız." });
    }
    const name = `voice-${Date.now()}.mp3`;
    const out = path.join(__dirname, "outputs", name);
    fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
    res.json({ url: `/outputs/${name}`, filename: name });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/upload-visual", upload.single("visual"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Dosya seçilmedi." });
  const ext = path.extname(req.file.originalname).toLowerCase() || ".mp4";
  const safeName = `visual-${Date.now()}${ext}`;
  const target = path.join(__dirname, "uploads", safeName);
  fs.renameSync(req.file.path, target);
  res.json({ filename: safeName, path: `/uploads/${safeName}` });
});

// Instagram Graph API Reels yayınlama için dosyanın Meta'nın erişebildiği HTTPS URL'de olması gerekir.
// Bu uç nokta URL ile yayın akışını başlatır; yerel dosyayı internete yüklemez.
app.post("/api/instagram/publish", async (req, res) => {
  try {
    const { videoUrl, caption, approved } = req.body || {};
    if (approved !== true) return res.status(403).json({ error: "Paylaşım için açık onay gerekli." });
    if (!process.env.META_ACCESS_TOKEN || !process.env.INSTAGRAM_USER_ID)
      return res.status(400).json({ error: "Instagram bağlantısı ayarlanmamış. .env dosyasına Meta erişim belirteci ve Instagram kullanıcı ID'si ekle." });
    if (!videoUrl?.startsWith("https://")) return res.status(400).json({ error: "Meta'nın erişebildiği herkese açık HTTPS video URL'si gerekli." });

    const base = `https://graph.facebook.com/v21.0/${process.env.INSTAGRAM_USER_ID}`;
    const create = await fetch(`${base}/media`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ media_type: "REELS", video_url: videoUrl, caption: caption || "", share_to_feed: true, access_token: process.env.META_ACCESS_TOKEN })
    });
    const created = await create.json();
    if (!create.ok || !created.id) return res.status(400).json({ error: created.error?.message || "Instagram medya hazırlama isteği başarısız." });

    const publish = await fetch(`${base}/media_publish`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creation_id: created.id, access_token: process.env.META_ACCESS_TOKEN })
    });
    const result = await publish.json();
    if (!publish.ok) return res.status(400).json({ error: result.error?.message || "Instagram yayınlama başarısız." });
    res.json({ ok: true, id: result.id, message: "Instagram paylaşım isteği tamamlandı." });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Hazen Asistanı hazır: http://localhost:${port}`));
