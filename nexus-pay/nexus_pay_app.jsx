import { useState, useEffect, useRef, useMemo } from "react";
import { BANNER, COIN, BADGE } from "./assets.js";

/* ───────────────────────────────────────────────────────────────
   APPLYFY — painel do lojista (protótipo com dados simulados)
   Valores sempre em CENTAVOS. Nada aqui chama API real.
   ─────────────────────────────────────────────────────────────── */

const C = {
  bg: "#1A171E", bg2: "#1A171E", panel: "#1F1C23", line: "#2A282D",
  cyan: "#FFC53D", blue: "#E0A93B", violet: "#B58AF0",
  text: "#fff", dim: "rgba(255,255,255,0.62)", faint: "rgba(255,255,255,0.38)",
  ok: "#27E08B", warn: "#FFB547", bad: "#FF5C6C",
};

const brl = (cents) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dt = (iso) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/* mesma regra do banco (calc_fee): bps sobre o valor + fixo */
function calcFee(method, amount, installments = 1) {
  if (method === "pix") return Math.ceil((amount * 99) / 10000);
  if (method === "boleto") return 349;
  const bps = 349 + Math.max(installments - 1, 0) * 199;
  return Math.ceil((amount * bps) / 10000) + 39;
}

const METHOD = { pix: "Pix", card: "Cartão", boleto: "Boleto" };
const STATUS = {
  paid: { label: "Pago", color: C.ok },
  pending: { label: "Pendente", color: C.warn },
  failed: { label: "Falhou", color: C.bad },
  expired: { label: "Expirada", color: C.faint },
  refunded: { label: "Reembolsada", color: C.violet },
};

const ago = (min) => new Date(Date.now() - min * 60000).toISOString();

const seedCharges = [
  { id: "ch_8f3a91c2d4", method: "pix", amount: 14990, customer: "Maria Souza", status: "paid", at: ago(12), desc: "Pedido #1042" },
  { id: "ch_71be04a9e0", method: "card", amount: 32900, installments: 3, customer: "João Lima", status: "paid", at: ago(55), desc: "Curso Avançado" },
  { id: "ch_c20d77b1f5", method: "pix", amount: 8900, customer: "Ana Paula", status: "pending", at: ago(4), desc: "Pedido #1043" },
  { id: "ch_5a9e3318cc", method: "boleto", amount: 49900, customer: "Carlos Mendes", status: "pending", at: ago(180), desc: "Mensalidade" },
  { id: "ch_e4417d0b62", method: "card", amount: 12990, installments: 1, customer: "Beatriz Rocha", status: "failed", at: ago(240), desc: "Pedido #1039" },
  { id: "ch_09d2c6a8b7", method: "pix", amount: 25000, customer: "Rafael Dias", status: "paid", at: ago(400), desc: "Pedido #1038" },
  { id: "ch_b13f8e5470", method: "pix", amount: 6700, customer: "Lúcia Ferraz", status: "expired", at: ago(900), desc: "Pedido #1031" },
  { id: "ch_3c6a2f91d8", method: "card", amount: 89900, installments: 6, customer: "Pedro Alves", status: "refunded", at: ago(1500), desc: "Kit Premium" },
];

const seedLinks = [
  { id: 1, name: "Mentoria 1:1", amount: 29700, methods: ["pix", "card"], slug: "mentoria", sales: 14, active: true },
  { id: 2, name: "Doação livre", amount: null, methods: ["pix"], slug: "apoie", sales: 38, active: true },
  { id: 3, name: "Ebook de Finanças", amount: 4990, methods: ["pix", "card", "boleto"], slug: "ebook", sales: 121, active: false },
];

const seedPayouts = [
  { id: "po_a81c20ff", amount: 200000, fee: 367, status: "completed", at: ago(2880) },
  { id: "po_77de01b3", amount: 85000, fee: 367, status: "completed", at: ago(7200) },
];

const volume = [18, 24, 21, 33, 29, 41, 38, 30, 44, 52, 47, 39, 58, 63].map((v) => v * 1000 * 100 / 10);

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{background:#1A171E;color:#fff;font-family:'Inter',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
button{font-family:inherit;cursor:pointer}
input,select{font-family:inherit}
.mono{font-family:'JetBrains Mono',ui-monospace,monospace}
.card{background:${C.panel};border:1px solid ${C.line};border-radius:12px;transition:border-color .2s}
.card:hover{border-color:rgba(255,197,61,.22)}
.btn{border:0;border-radius:10px;padding:11px 18px;font-weight:600;font-size:14px;color:#001018;background:linear-gradient(135deg,${C.cyan},${C.blue});transition:transform .15s,box-shadow .15s,opacity .15s}
.btn:hover{transform:translateY(-1px);box-shadow:0 8px 28px rgba(255,197,61,.28)}
.btn:disabled{opacity:.4;cursor:not-allowed;transform:none;box-shadow:none}
.btn2{background:transparent;color:${C.cyan};border:1px solid rgba(255,197,61,.45);border-radius:10px;padding:10px 16px;font-weight:600;font-size:13px;transition:background .15s}
.btn2:hover{background:rgba(255,197,61,.1)}
.ghost{background:transparent;border:1px solid ${C.line};color:${C.dim};border-radius:10px;padding:9px 14px;font-size:13px}
.ghost:hover{color:#fff;border-color:rgba(255,255,255,.2)}
.inp{width:100%;background:rgba(255,255,255,.05);border:1px solid ${C.line};border-radius:10px;color:#fff;padding:11px 13px;font-size:14px;outline:none;transition:border-color .15s}
.inp:focus{border-color:rgba(255,197,61,.55)}
.inp::placeholder{color:${C.faint}}
select.inp option{background:#0F1018}
.lbl{display:block;font-size:12px;color:${C.dim};margin-bottom:6px;font-weight:500}
.chip{border:1px solid ${C.line};background:transparent;color:${C.dim};border-radius:999px;padding:6px 13px;font-size:12px;font-weight:500}
.chip.on{color:${C.cyan};border-color:rgba(255,197,61,.5);background:rgba(255,197,61,.1)}
.badge{justify-self:start;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px}
.badge i{width:6px;height:6px;border-radius:50%;display:inline-block}
.row{display:grid;align-items:center;padding:13px 16px;border-bottom:1px solid ${C.line};font-size:14px}
.row:last-child{border-bottom:0}
.th{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:${C.faint};font-weight:600}
.fade{animation:fade .35s ease both}
@keyframes fade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,197,61,.45)}50%{box-shadow:0 0 0 12px rgba(255,197,61,0)}}
@keyframes slideIn{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}

.app{max-width:480px;margin:0 auto;min-height:100vh;background:${C.bg};position:relative;padding:0 18px 104px}
.top{display:flex;align-items:center;justify-content:space-between;padding:20px 0 16px}
.ico{background:transparent;border:0;color:${C.cyan};width:40px;height:40px;display:grid;place-items:center;border-radius:10px}
.ico:hover{background:rgba(255,197,61,.1)}
.bnav{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:100%;max-width:480px;display:flex;justify-content:space-around;align-items:center;padding:14px 12px 20px;background:${C.bg};z-index:50}
.bnav button{background:transparent;border:0;color:#fff;width:52px;height:44px;display:grid;place-items:center;border-radius:12px}
.bnav button.on{color:${C.cyan}}
.drawer{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.6)}
.drawer>div{width:270px;height:100%;background:${C.bg};border-right:1px solid ${C.line};padding:20px 14px;display:flex;flex-direction:column;gap:4px}
.pill{display:inline-flex;align-items:center;justify-content:space-between;gap:22px;border:0;background:${C.cyan};color:#fff;font-weight:500;font-size:16px;border-radius:10px;padding:10px 16px;min-width:178px}
.menu{position:absolute;right:0;top:calc(100% + 6px);background:#25222B;border:1px solid ${C.line};border-radius:12px;padding:6px;z-index:20;min-width:100%}
.menu button{display:block;width:100%;text-align:left;background:transparent;border:0;color:#fff;padding:10px 12px;border-radius:8px;font-size:14px}
.menu button:hover,.menu button.on{background:rgba(255,197,61,.12);color:${C.cyan}}

.sidebar{display:none}
.dgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:24px}
.drev{grid-column:1/-1;text-align:center;margin:20px 0 28px}
@media(min-width:900px){
 .app{max-width:none;display:grid;grid-template-columns:248px minmax(0,1fr);padding:0}
 .sidebar{display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh;border-right:1px solid ${C.line};padding:24px 14px}
 .col{padding:0 44px 56px;max-width:1240px;width:100%}
 .top{justify-content:flex-end;padding:22px 0 8px}.top .mbtn,.top .toplogo{display:none}
 .bnav,.drawer{display:none}
 .dgrid{grid-template-columns:1fr 1fr 1.25fr;gap:18px;margin-top:28px}
 .drev{grid-column:auto;margin:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;background:#1F1C23;border:1px solid #27242B;border-radius:12px;padding:20px 22px}
 .dchart{margin-top:22px;background:#1F1C23;border:1px solid #27242B;border-radius:12px;padding:22px 26px 14px}
  .menu{left:auto;right:0}
}
.ob{display:inline-flex;align-items:center;gap:10px;height:44px;padding:0 20px;border-radius:12px;border:1.5px solid #3A3A3E;background:transparent;color:#fff;font-size:14px;font-weight:500}
.ob:hover{border-color:#FFC642}
.ed{box-sizing:content-box;background:transparent;border:1px solid transparent;color:inherit;font:inherit;letter-spacing:inherit;border-radius:8px;padding:0 4px;margin:0 -4px;outline:none;min-width:2ch;max-width:100%;cursor:text}
.ed:hover{border:1px dashed rgba(255,198,66,.55)}
.ed:focus{border:1px solid #FFC642;background:rgba(255,198,66,.14)}
.nbadge{position:absolute;top:2px;right:2px;min-width:16px;height:16px;padding:0 3px;box-sizing:border-box;border-radius:8px;background:#FF4D4F;color:#fff;font-size:10px;font-weight:700;display:grid;place-items:center}
.npanel{position:absolute;right:0;top:calc(100% + 8px);width:min(340px,calc(100vw - 36px));background:#25222B;border:1px solid #2f2c35;border-radius:14px;padding:14px;z-index:90;box-shadow:0 14px 40px rgba(0,0,0,.55);text-align:left;color:#fff;font-weight:400}
.nlink{background:transparent;border:0;color:#FFC53D;font-size:12px;padding:0}
.nitem{display:flex;gap:10px;align-items:flex-start;padding:10px 4px;border-bottom:1px solid #2f2c35}
.nitem:last-child{border-bottom:0}
.ndot{width:8px;height:8px;border-radius:50%;background:#FFC53D;margin-top:6px;flex:none}
.ntoast{position:fixed;top:14px;right:14px;max-width:340px;z-index:120;display:flex;gap:12px;align-items:center;background:#25222B;border:1px solid #3a3641;border-left:4px solid #FFC53D;border-radius:14px;padding:12px 16px;box-shadow:0 14px 40px rgba(0,0,0,.55);animation:ntin .25s ease-out;cursor:pointer;color:#fff}
.ntoast img{width:34px;height:34px;border-radius:50%;background:#FFC53D;padding:6px;box-sizing:border-box;flex:none}
@keyframes ntin{from{transform:translateY(-16px);opacity:0}to{transform:none;opacity:1}}
@media(max-width:600px){.ntoast{left:12px;right:12px;max-width:none}}

.mob{display:block}.desk{display:none}.dtop,.fab{display:none}
@media(min-width:900px){
 html,body{background:#0D0D0D}
 .app{background:#0D0D0D;grid-template-columns:200px minmax(0,1fr)}
 .sidebar{background:#141414;border-right:0;padding:16px 8px;gap:8px}
 .slogo{padding:4px 6px 18px}
 .sidebar .nav{height:40px;padding:0 10px;gap:10px;font-size:15px;font-weight:500;color:#fff;border-radius:12px}
 .sidebar .nav:hover{background:rgba(255,255,255,.05)}
 .sidebar .nav.on{background:#FFC642;color:#111;font-weight:700}
 .sidebar .chv{color:#6d6d72;display:grid}
 .indique{margin-top:auto;background:#fff;color:#111;border-radius:8px;padding:16px 10px;text-align:center;font-size:15px}
 .col{padding:0 clamp(24px,5vw,96px) 56px;max-width:none}
 .top{justify-content:flex-end;padding:14px 0;min-height:96px;box-sizing:border-box}
 .mbell{display:none}
 .dtop{display:flex;align-items:center;gap:12px;font-size:15px;font-weight:500}
 .dtop .meta{width:255px;height:12px;border-radius:8px;background:#2F2F33;overflow:hidden}.dtop .meta i{display:block;height:100%;background:#FFC642}
 .upill{display:flex;align-items:center;gap:10px;margin-left:18px}
 .upill b{font-weight:700;font-size:15px}
 .av{width:48px;height:48px;border-radius:50%;border:2px solid #FFC642;display:grid;place-items:center;color:#FFC642}
 .mob{display:none}.desk{display:block}
 .banner img{display:block;width:100%;height:auto;border-radius:14px}
 .ob{display:inline-flex;align-items:center;gap:10px;height:44px;padding:0 20px;border-radius:12px;border:1.5px solid #3A3A3E;background:transparent;color:#fff;font-size:14px;font-weight:500}
 .ob:hover{border-color:#FFC642}
 .stats4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-bottom:18px}
 .g2c{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:18px}
 .dcard{background:#141414;border-radius:16px;padding:30px 32px 28px}
 .card{background:#141414;border-color:#232326}
 .fab{display:grid;place-items:center;position:fixed;right:18px;bottom:18px;width:54px;height:54px;border-radius:50%;background:#FFC642;z-index:60;box-shadow:0 6px 20px rgba(0,0,0,.5)}
 .fab img{width:30px;height:auto}
}
@media(min-width:900px) and (max-width:1250px){.stats4{grid-template-columns:repeat(2,minmax(0,1fr))}.g2c{grid-template-columns:1fr}}

.layout{display:grid;grid-template-columns:232px 1fr;min-height:100vh}
.side{position:sticky;top:0;height:100vh;border-right:1px solid ${C.line};background:${C.bg2};padding:20px 14px;display:flex;flex-direction:column;gap:4px}
.nav{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:10px;border:0;background:transparent;color:${C.dim};font-size:14px;font-weight:500;text-align:left;width:100%}
.nav:hover{color:#fff;background:rgba(255,255,255,.04)}
.nav.on{color:${C.cyan};background:rgba(255,197,61,.1)}
.main{padding:28px 32px 64px;max-width:1180px;width:100%}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.grid2{display:grid;grid-template-columns:1.6fr 1fr;gap:14px}
.hero{display:grid;grid-template-columns:1.05fr .95fr;gap:48px;align-items:center;max-width:1120px;margin:0 auto;padding:0 28px;width:100%}
@media(max-width:900px){
 .layout{grid-template-columns:1fr}
 .side{position:fixed;bottom:0;left:0;right:0;top:auto;height:auto;flex-direction:row;overflow-x:auto;padding:8px;z-index:50;border-right:0;border-top:1px solid ${C.line}}
 .side .brand,.side .foot{display:none}
 .nav{flex-direction:column;gap:3px;font-size:10px;padding:8px 10px;min-width:64px;text-align:center}
 .main{padding:20px 16px 96px}
 .grid4{grid-template-columns:1fr 1fr}
 .grid2{grid-template-columns:1fr}
 .hero{grid-template-columns:1fr;gap:28px;padding:24px 20px}
 .hide-m{display:none!important}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

/* ───────── Marca ───────── */
const LOGO_SRC = "data:image/png;base64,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";
function Logo({ size = 36 }) {
  return <img src={LOGO_SRC} alt="APPLYFY" height={Math.round(size * 1.15)} style={{ display: "block", height: Math.round(size * 1.15), width: "auto" }} />;
}

/* ───────── Partículas de fundo ───────── */
function Particles() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d");
    const fit = () => { cv.width = cv.offsetWidth; cv.height = cv.offsetHeight; };
    fit(); window.addEventListener("resize", fit);
    const pts = Array.from({ length: 46 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.6 + .4, vy: -(Math.random() * .3 + .08), vx: (Math.random() - .5) * .15 }));
    const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf;
    const tick = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      pts.forEach((p, i) => {
        if (!calm) { p.x += p.vx; p.y += p.vy; if (p.y < 0) { p.y = cv.height; p.x = Math.random() * cv.width; } }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fillStyle = "rgba(255,197,61,.55)"; ctx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(p.x - pts[j].x, p.y - pts[j].y);
          if (d < 110) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(pts[j].x, pts[j].y); ctx.strokeStyle = `rgba(255,197,61,${.08 * (1 - d / 110)})`; ctx.stroke(); }
        }
      });
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
  }, []);
  return <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}

/* ───────── ENTRADA ───────── */
function Entry({ onEnter }) {
  const [mode, setMode] = useState("cta");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [tried, setTried] = useState(false);
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const passOk = pass.length >= 8;
  return (
    <div style={{ position: "relative", minHeight: "100vh", display: "flex", alignItems: "center", overflow: "hidden", background: "radial-gradient(900px 500px at 78% 20%,rgba(255,197,61,.10),transparent 60%),#1A171E" }}>
      <Particles />
      <div className="hero" style={{ position: "relative", gridTemplateColumns: "1fr", maxWidth: 900, textAlign: "center" }}>
        <div className="fade">
          <div style={{ display: "flex", justifyContent: "center" }}><Logo size={46} /></div>
          <h1 style={{ fontSize: "clamp(32px,4.6vw,52px)", lineHeight: 1.05, fontWeight: 800, letterSpacing: "-.03em", margin: "34px 0 18px" }}>
            Receba por Pix, cartão e boleto<br />
            <span style={{ background: `linear-gradient(90deg,${C.cyan},${C.blue},${C.violet})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>com uma única API.</span>
          </h1>
          <p style={{ color: C.dim, fontSize: 17, lineHeight: 1.6, maxWidth: 520, margin: "0 auto 30px" }}>
            Crie cobranças, acompanhe cada centavo no extrato e saque quando quiser. Taxas claras, webhooks assinados e painel completo.
          </p>

          {mode === "cta" ? (
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
              <button className="btn" style={{ padding: "14px 26px", fontSize: 15 }} onClick={() => setMode("signup")}>Criar conta grátis</button>
              <button className="btn2" style={{ padding: "13px 22px", fontSize: 14 }} onClick={() => setMode("login")}>Entrar</button>
            </div>
          ) : (
            <form className="card fade" style={{ padding: 20, maxWidth: 400, margin: "0 auto", textAlign: "left" }} noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (emailOk && passOk) onEnter(mode); }}>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 14 }}>{mode === "signup" ? "Criar conta" : "Entrar"}</div>
              <label className="lbl" htmlFor="em">E-mail</label>
              <input id="em" className="inp" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" autoComplete="email" aria-invalid={tried && !emailOk} />
              {tried && !emailOk && <div role="alert" style={{ color: C.bad, fontSize: 12, marginTop: 6 }}>Informe um e-mail válido, como voce@empresa.com.br.</div>}
              <label className="lbl" htmlFor="pw" style={{ marginTop: 12 }}>Senha</label>
              <input id="pw" className="inp" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Mínimo de 8 caracteres" autoComplete={mode === "signup" ? "new-password" : "current-password"} aria-invalid={tried && !passOk} />
              <div role={tried && !passOk ? "alert" : undefined} style={{ fontSize: 12, marginTop: 6, color: tried && !passOk ? C.bad : passOk ? C.ok : C.faint }}>
                {passOk ? "Senha ok ✓" : tried ? `A senha precisa ter pelo menos 8 caracteres (você digitou ${pass.length}).` : "Mínimo de 8 caracteres."}
              </div>
              <button className="btn" type="submit" style={{ width: "100%", marginTop: 16 }}>{mode === "signup" ? "Continuar" : "Entrar no painel"}</button>
              <button type="button" className="ghost" style={{ width: "100%", marginTop: 8, border: 0 }} onClick={() => setMode(mode === "signup" ? "login" : "signup")}>
                {mode === "signup" ? "Já tenho conta" : "Ainda não tenho conta"}
              </button>
            </form>
          )}
          <div style={{ display: "flex", gap: 22, marginTop: 34, color: C.faint, fontSize: 12, flexWrap: "wrap", justifyContent: "center" }}>
            <span>Pix · Cartão · Boleto</span><span>Webhooks com HMAC</span><span>Ledger auditável</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── ONBOARDING / KYC ───────── */
function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ type: "cnpj", doc: "", name: "", segment: "", rep: "", cpf: "", birth: "", bank: "260", agency: "", acc: "", pix: "" });
  const [docs, setDocs] = useState([]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const steps = ["Empresa", "Responsável", "Conta para saque", "Documentos"];
  const digits = (v) => v.replace(/\D/g, "").length;
  const [showErr, setShowErr] = useState(false);
  const missing = [
    [digits(f.doc) < 11 && `${f.type === "cnpj" ? "CNPJ" : "CPF"} (pelo menos 11 números)`, !f.name.trim() && (f.type === "cnpj" ? "Razão social" : "Nome completo"), !f.segment && "O que você vende"],
    [!f.rep.trim() && "Nome do responsável", digits(f.cpf) < 11 && "CPF (11 números)", !f.birth && "Data de nascimento"],
    [!f.agency.trim() && "Agência", !f.acc.trim() && "Conta com dígito"],
    [docs.length < 2 && `Documentos: envie pelo menos 2 (${docs.length}/2)`],
  ][step].filter(Boolean);
  const toggleDoc = (d) => setDocs(docs.includes(d) ? docs.filter((x) => x !== d) : [...docs, d]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", justifyContent: "center", padding: "36px 20px", background: "radial-gradient(700px 400px at 50% 0,rgba(255,197,61,.08),transparent 60%),#1A171E" }}>
      <div style={{ width: "100%", maxWidth: 520 }}>
        <Logo size={34} />
        <div style={{ display: "flex", gap: 6, margin: "30px 0 8px" }} role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step + 1}>
          {steps.map((s, i) => <div key={s} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? `linear-gradient(90deg,${C.cyan},${C.blue})` : C.line }} />)}
        </div>
        <div style={{ fontSize: 12, color: C.faint, marginBottom: 18 }}>Etapa {step + 1} de 4 · {steps[step]}</div>

        <div className="card fade" key={step} style={{ padding: 24 }}>
          {step === 0 && <>
            <h2 style={{ fontSize: 22, marginBottom: 4 }}>Dados da empresa</h2>
            <p style={{ color: C.dim, fontSize: 14, marginBottom: 18 }}>Precisamos validar quem recebe os pagamentos.</p>
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              {["cnpj", "cpf"].map((t) => <button type="button" key={t} className={`chip ${f.type === t ? "on" : ""}`} onClick={() => setF({ ...f, type: t })}>{t === "cnpj" ? "Empresa (CNPJ)" : "Pessoa física (CPF)"}</button>)}
            </div>
            <label className="lbl" htmlFor="d">{f.type === "cnpj" ? "CNPJ" : "CPF"}</label>
            <input id="d" className="inp" value={f.doc} onChange={set("doc")} placeholder="Somente números" inputMode="numeric" />
            <label className="lbl" htmlFor="n" style={{ marginTop: 12 }}>{f.type === "cnpj" ? "Razão social" : "Nome completo"}</label>
            <input id="n" className="inp" value={f.name} onChange={set("name")} />
            <label className="lbl" htmlFor="s" style={{ marginTop: 12 }}>O que você vende?</label>
            <select id="s" className="inp" value={f.segment} onChange={set("segment")}>
              <option value="">Selecione</option><option>Infoprodutos e cursos</option><option>E-commerce</option><option>Serviços</option><option>SaaS / assinatura</option><option>Outro</option>
            </select>
          </>}
          {step === 1 && <>
            <h2 style={{ fontSize: 22, marginBottom: 4 }}>Responsável legal</h2>
            <p style={{ color: C.dim, fontSize: 14, marginBottom: 18 }}>Pessoa que responde pela conta.</p>
            <label className="lbl" htmlFor="r">Nome completo</label>
            <input id="r" className="inp" value={f.rep} onChange={set("rep")} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
              <div><label className="lbl" htmlFor="c">CPF</label><input id="c" className="inp" value={f.cpf} onChange={set("cpf")} inputMode="numeric" /></div>
              <div><label className="lbl" htmlFor="b">Nascimento</label><input id="b" className="inp" type="date" value={f.birth} onChange={set("birth")} /></div>
            </div>
          </>}
          {step === 2 && <>
            <h2 style={{ fontSize: 22, marginBottom: 4 }}>Conta para receber saques</h2>
            <p style={{ color: C.dim, fontSize: 14, marginBottom: 18 }}>A conta precisa estar no mesmo CPF/CNPJ do cadastro.</p>
            <label className="lbl" htmlFor="bk">Banco</label>
            <select id="bk" className="inp" value={f.bank} onChange={set("bank")}>
              <option value="260">Nu Pagamentos (260)</option><option value="341">Itaú (341)</option><option value="237">Bradesco (237)</option><option value="001">Banco do Brasil (001)</option><option value="104">Caixa (104)</option><option value="077">Inter (077)</option>
            </select>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 12, marginTop: 12 }}>
              <div><label className="lbl" htmlFor="ag">Agência</label><input id="ag" className="inp" value={f.agency} onChange={set("agency")} inputMode="numeric" /></div>
              <div><label className="lbl" htmlFor="ac">Conta com dígito</label><input id="ac" className="inp" value={f.acc} onChange={set("acc")} /></div>
            </div>
            <label className="lbl" htmlFor="px" style={{ marginTop: 12 }}>Chave Pix (opcional)</label>
            <input id="px" className="inp" value={f.pix} onChange={set("pix")} />
          </>}
          {step === 3 && <>
            <h2 style={{ fontSize: 22, marginBottom: 4 }}>Documentos</h2>
            <p style={{ color: C.dim, fontSize: 14, marginBottom: 18 }}>Envie pelo menos 2. (Neste protótipo, tocar marca como enviado.)</p>
            {["Documento com foto (frente)", "Documento com foto (verso)", "Selfie segurando o documento", "Comprovante de endereço", ...(f.type === "cnpj" ? ["Cartão CNPJ", "Contrato social"] : [])].map((d) => (
              <button type="button" key={d} onClick={() => toggleDoc(d)} aria-pressed={docs.includes(d)}
                style={{ display: "flex", justifyContent: "space-between", width: "100%", padding: "13px 14px", marginBottom: 8, borderRadius: 10, background: docs.includes(d) ? "rgba(39,224,139,.08)" : "rgba(255,255,255,.04)", border: `1px solid ${docs.includes(d) ? "rgba(39,224,139,.4)" : C.line}`, color: "#fff", fontSize: 14, textAlign: "left" }}>
                <span>{d}</span><span style={{ color: docs.includes(d) ? C.ok : C.faint }}>{docs.includes(d) ? "Enviado ✓" : "Enviar"}</span>
              </button>
            ))}
          </>}
          {showErr && missing.length > 0 && <div role="alert" style={{ marginTop: 16, padding: "10px 12px", borderRadius: 10, background: "rgba(255,92,108,.08)", border: "1px solid rgba(255,92,108,.35)", color: C.bad, fontSize: 13, lineHeight: 1.5 }}>Falta preencher: {missing.join(", ")}.</div>}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            {step > 0 && <button type="button" className="ghost" onClick={() => { setShowErr(false); setStep(step - 1); }}>Voltar</button>}
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => { if (missing.length) { setShowErr(true); return; } setShowErr(false); if (step < 3) setStep(step + 1); else onDone(f.name, true); }}>
              {step < 3 ? "Continuar" : "Enviar para análise"}
            </button>
          </div>
        </div>
        <button type="button" className="ghost" style={{ width: "100%", marginTop: 14, border: 0 }} onClick={() => onDone(f.name.trim(), false)}>Preencher depois e ir para o painel (modo teste)</button>
      </div>
    </div>
  );
}

/* ───────── Componentes de UI ───────── */
function Status({ s }) {
  const m = STATUS[s];
  return <span className="badge" style={{ color: m.color, background: m.color + "1f" }}><i style={{ background: m.color }} />{m.label}</span>;
}

function Stat({ label, value, sub, accent }) {
  return (
    <div className="card" style={{ padding: 18 }}>
      <div className="th">{label}</div>
      <div className="mono" style={{ fontSize: 24, fontWeight: 500, margin: "8px 0 2px", color: accent || "#fff", letterSpacing: "-.02em" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: C.faint }}>{sub}</div>}
    </div>
  );
}

function Head({ title, sub, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, marginBottom: 22, flexWrap: "wrap" }}>
      <div><h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-.02em" }}>{title}</h1>{sub && <p style={{ color: C.dim, fontSize: 14, marginTop: 4 }}>{sub}</p>}</div>
      {action}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.72)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 100 }}>
      <div className="card fade" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 460, padding: 24, maxHeight: "92vh", overflowY: "auto", background: "#0C0E16" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontSize: 19 }}>{title}</h2>
          <button className="ghost" onClick={onClose} aria-label="Fechar" style={{ padding: "4px 10px" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* QR simulado: padrão determinístico, NÃO é um Pix válido */
function FakeQR({ seed }) {
  const n = 25;
  const cells = useMemo(() => {
    let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const out = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      h = (h * 1664525 + 1013904223) >>> 0;
      out.push((h >>> 28) % 2 === 0);
    }
    return out;
  }, [seed]);
  const inFinder = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([ox, oy]) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7);
  const finderOn = (x, y) => { const [ox, oy] = [[0, 0], [n - 7, 0], [0, n - 7]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7); const lx = x - ox, ly = y - oy; const edge = lx === 0 || lx === 6 || ly === 0 || ly === 6; const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4; return edge || core; };
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width="176" height="176" style={{ background: "#fff", padding: 8, borderRadius: 12 }} role="img" aria-label="QR Code de exemplo">
      {cells.map((on, i) => { const x = i % n, y = Math.floor(i / n); const v = inFinder(x, y) ? finderOn(x, y) : on; return v ? <rect key={i} x={x} y={y} width="1" height="1" fill="#000" /> : null; })}
    </svg>
  );
}

/* gráficos */
function Bars({ data }) {
  const max = Math.max(...data);
  return (
    <svg viewBox="0 0 420 150" width="100%" role="img" aria-label="Volume pago por dia nos últimos 14 dias">
      <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.cyan} /><stop offset="1" stopColor={C.blue} stopOpacity=".35" /></linearGradient></defs>
      {data.map((v, i) => { const h = (v / max) * 120; return <rect key={i} x={i * 30 + 6} y={130 - h} width="18" height={h} rx="4" fill="url(#bg)" opacity={i === data.length - 1 ? 1 : .75} />; })}
      <line x1="0" y1="130.5" x2="420" y2="130.5" stroke={C.line} />
      <text x="6" y="146" fill={C.faint} fontSize="9">14 dias atrás</text>
      <text x="414" y="146" fill={C.faint} fontSize="9" textAnchor="end">hoje</text>
    </svg>
  );
}

function Donut({ parts }) {
  const total = parts.reduce((s, p) => s + p.v, 0);
  let acc = 0; const r = 46, c = 2 * Math.PI * r;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="Volume por método de pagamento">
        <circle cx="60" cy="60" r={r} fill="none" stroke={C.line} strokeWidth="14" />
        {parts.map((p) => { const len = (p.v / total) * c; const el = <circle key={p.k} cx="60" cy="60" r={r} fill="none" stroke={p.color} strokeWidth="14" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} transform="rotate(-90 60 60)" />; acc += len; return el; })}
      </svg>
      <div style={{ display: "grid", gap: 9, flex: 1 }}>
        {parts.map((p) => (
          <div key={p.k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8, color: C.dim }}><i style={{ width: 8, height: 8, borderRadius: 2, background: p.color, display: "inline-block" }} />{p.k}</span>
            <span className="mono">{Math.round((p.v / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────── ÍCONES ───────── */
const F = { fill: "currentColor", stroke: "none" };
const I = {
  menu: <path d="M3 7h18M3 12h18M3 17h18" />,
  bell: <><path {...F} d="M12 2.8a6.2 6.2 0 0 0-6.2 6.2c0 5.6-2.3 7-2.3 7h17s-2.3-1.4-2.3-7A6.2 6.2 0 0 0 12 2.8Z" /><path {...F} d="M9.8 18h4.4a2.2 2.2 0 0 1-4.4 0Z" /></>,
  home: <path {...F} d="M12 2.8 2.4 11.4h2.8V20a1.2 1.2 0 0 0 1.2 1.2H10V15h4v6.2h3.6a1.2 1.2 0 0 0 1.2-1.2v-8.6h2.8L12 2.8Z" />,
  box: <><path {...F} d="M5 3h14a2 2 0 0 1 2 2v3.2H3V5a2 2 0 0 1 2-2Z" /><path {...F} d="M3 10h6.6v2.6h4.8V10H21v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z" /></>,
  growth: <><path {...F} fillRule="evenodd" d="M4 12h16a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 20 21H4a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 4 12Zm8 2.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z" /><path d="M4 9.6 8.6 5.6l3 2.4 5-4.4M13.6 3.6H17V7" strokeWidth="1.8" /></>,
  gear: <><circle cx="9" cy="9" r="3.9" {...F} /><circle cx="9" cy="9" r="5.6" strokeWidth="2.4" strokeDasharray="2.2 2.3" /><circle cx="9" cy="9" r="1.5" fill="#1A171E" stroke="none" /><circle cx="17" cy="16.6" r="2.7" {...F} /><circle cx="17" cy="16.6" r="4" strokeWidth="2" strokeDasharray="1.9 1.7" /><circle cx="17" cy="16.6" r="1.1" fill="#1A171E" stroke="none" /></>,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" {...F} /></>,
  eyeoff: <><path d="M3 3l18 18" /><path d="M10.6 5.1A9.5 9.5 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  chev: <path d="m6 9 6 6 6-6" />,
  grid: <><rect x="3" y="3" width="7.5" height="7.5" rx="1.8" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8" /></>,
  cart: <><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.4 11.5a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20.5 7H6" /></>,
  dollar: <><circle cx="12" cy="12" r="9.2" /><path d="M14.6 9.3c-.4-.9-1.4-1.5-2.6-1.5-1.5 0-2.6.8-2.6 2 0 2.8 5.2 1.4 5.2 4.2 0 1.2-1.1 2-2.6 2-1.3 0-2.3-.6-2.7-1.6M12 6v1.8M12 16.2V18" /></>,
  wallet: <><path d="M3 7a2 2 0 0 1 2-2h12v3" /><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2Z" /><circle cx="16" cy="14.5" r="1" {...F} /></>,
  report: <><path d="M6 3h8l4 4v14H6V3Z" /><path d="M9 12v5M12 10v7M15 14v3" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.3" /><path d="M17 14c2.4 0 4 1.8 4 4.5" /></>,
  tag: <><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.1" {...F} /></>,
  quiz: <><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M9 9h6M9 13h6M9 17h3" /></>,
  cog: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  plug: <><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v4" /></>,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />,
  cal: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>,
  db: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" /></>,
  user: <><circle cx="12" cy="8.5" r="3.6" {...F} /><path {...F} d="M4.5 20.5c.6-4 3.8-6 7.5-6s6.9 2 7.5 6H4.5Z" /></>,
  chevl: <path d="m15 6-6 6 6 6" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  pencil: <path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1Z" />,
};
function Ico({ n, size = 26, sw = 1.9 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[n]}</svg>;
}

/* vendas simuladas ao longo do período: acumulado em reais, termina no faturamento líquido */
function perSale(total, n, seed) {
  if (n <= 0) return [0, 0];
  let h = seed + 7;
  const rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
  const w = Array.from({ length: n }, () => 0.35 + rnd() * 1.3);
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => (x / sum) * total);
}
function cumulative(total, n, seed) {
  if (n <= 0) return [0, 0];
  let h = seed;
  const rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
  const inc = Array.from({ length: n }, () => { const r = rnd(); return r < 0.38 ? 0 : r < 0.9 ? 0.4 + rnd() : 3 + rnd() * 5; });
  inc[0] = 2.5;
  const sum = inc.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return inc.map((v) => (acc += (v / sum) * total));
}

/* gráfico de área dourado com marcadores, como no print */
function useWide() {
  const q = "(min-width: 900px)";
  const [w, setW] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const f = () => setW(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return w;
}
function Area({ data }) {
  const wide = useWide();
  const W = wide ? 1040 : 400, H = wide ? 400 : 340, L = wide ? 56 : 46, R = 14, T = 12, B = 14;
  const m = Math.max(...data, 1);
  const raw = (m * 1.05) / 5, pw = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * pw).find((v) => v >= raw);
  const top = Math.ceil(m / step) * step;
  const ticks = Array.from({ length: top / step }, (_, i) => (i + 1) * step);
  const t0 = 0.28, n = data.length;
  const x = (i) => L + (W - L - R) * (t0 + (1 - t0) * (n > 1 ? i / (n - 1) : 1));
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const base = H - B;
  const line = data.map((v, i) => `${x(i)},${y(v)}`).join(" L");
  const area = `M${x(0)},${base} L${line} L${x(n - 1)},${base} Z`;
  const vx = Array.from({ length: wide ? 14 : 6 }, (_, i) => L + ((W - L - R) * (i + 1)) / (wide ? 15.4 : 7.4));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Faturamento líquido acumulado no período" style={{ display: "block" }}>
      <defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9B93F" stopOpacity=".92" /><stop offset="1" stopColor="#E9B93F" stopOpacity=".12" /></linearGradient></defs>
      {vx.map((vv, i) => <line key={i} x1={vv} x2={vv} y1={T} y2={base} stroke="#fff" strokeOpacity=".07" />)}
      {ticks.map((t) => <line key={t} x1={L - 4} x2={W - R} y1={y(t)} y2={y(t)} stroke="#fff" strokeOpacity=".07" />)}
      {ticks.map((t) => <text key={"t" + t} x={L - 10} y={y(t) + 4} fill="#E6E4E8" fontSize="12.5" textAnchor="end">{t.toLocaleString("pt-BR", { useGrouping: false })}</text>)}
      <path d={area} fill="url(#gold)" />
      <path d={`M${x(0)},${base} L${line}`} fill="none" stroke="#F5C542" strokeWidth="1.4" strokeLinejoin="round" />
      {data.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={n > 70 ? 2.4 : 3.6} fill="none" stroke="#F5C542" strokeWidth="1.1" />)}
    </svg>
  );
}

/* ───────── DASHBOARD (réplica do print) ───────── */
const PERIODS = { "1d": ["Hoje", 16, 11], "7d": ["Última semana", 46, 7], "30d": ["Últimos 30 dias", 58, 23], "3m": ["Últimos 3 meses", 64, 37] };
/* campo editável: basta clicar no valor e digitar */
function Ed({ v, set, kind = "money", style }) {
  const [t, setT] = useState(null);
  const base = kind === "money" ? (v / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : String(v).replace(".", ",");
  const shown = t ?? base;
  const onChange = (e) => {
    const raw = e.target.value; setT(raw);
    if (kind === "text") { set(raw); return; }
    const n = parseFloat(raw.replace(/\./g, "").replace(",", "."));
    if (!isNaN(n) && n >= 0) set(kind === "money" ? Math.round(n * 100) : kind === "int" ? Math.round(n) : n);
  };
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 4, maxWidth: "100%" }}>
      {kind === "money" && <span>R$</span>}
      <input className="ed" value={shown} inputMode={kind === "text" ? "text" : "decimal"} title="Clique para editar" aria-label="Valor editável"
        onFocus={(e) => { setT(base); e.target.select(); }} onBlur={() => setT(null)} onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
        onChange={onChange} style={{ width: Math.max(shown.length, 2) + 1 + "ch", ...style }} />
      {kind === "pct" && <span>%</span>}
    </span>
  );
}
function ResetBtn({ cu, setCu }) {
  if (!Object.keys(cu).length) return null;
  return <button className="ob" onClick={() => setCu({})} title="Voltar aos valores originais" aria-label="Voltar aos valores originais" style={{ padding: 0, width: 44, justifyContent: "center" }}><Ico n="undo" size={18} sw={1.9} /></button>;
}
function Overview({ charges, balance, merchant, cu, setCu }) {
  const [period, setPeriod] = useState("7d");
  const [hide, setHide] = useState(false);
  const [dd, setDd] = useState(false);
  const netC = charges.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount - calcFee(c.method, c.amount, c.installments), 0);
  const V = (k, d) => cu[k] ?? d;
  const S = (k) => (x) => setCu({ ...cu, [k]: x });
  const net = V("net", netC), avail = V("avail", balance.available), pend = V("pend", balance.pending);
  const [label, n, seed] = PERIODS[period];
  const salesN = Math.min(V("sales", charges.filter((c) => c.status === "paid").length), 150);
  const series = useMemo(() => cumulative(net / 100, salesN, seed), [net, salesN, seed]);
  const mask = (v) => (hide ? "R$ ••••" : brl(v));
  const card = (lbl, v, k) => (
    <div className="card" style={{ padding: "18px 12px 16px", minWidth: 0, background: "#1F1C23", borderColor: "#27242B" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
        <div style={{ fontSize: 18.5, fontWeight: 800, letterSpacing: "-.02em", whiteSpace: "nowrap", minWidth: 0 }}>{hide ? "R$ ••••" : <Ed v={v} set={S(k)} kind="money" />}</div>
        <button onClick={() => setHide(!hide)} aria-label={hide ? "Mostrar valores" : "Ocultar valores"} style={{ background: "transparent", border: 0, color: "#8C8A90", display: "grid", padding: 0 }}><Ico n={hide ? "eyeoff" : "eye"} size={18} sw={1.8} /></button>
      </div>
      <div style={{ fontSize: 15, fontWeight: 500, color: "#D9D7DC", marginTop: 12 }}>{lbl}</div>
    </div>
  );
  return (
    <>
    <div className="fade mob">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginTop: 14 }}>
        <div>
          <h1 style={{ fontSize: 25, fontWeight: 800, lineHeight: 1.1, letterSpacing: "-.01em" }}>Dashboard</h1>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#C9C7CD", marginTop: 8 }}>{label}</div>
        </div>
        <div style={{ position: "relative" }}>
          <button className="pill" aria-haspopup="listbox" aria-expanded={dd} onClick={() => setDd(!dd)}>{label}<Ico n="chev" size={16} sw={2.6} /></button>
          {dd && <div className="menu" role="listbox">{Object.entries(PERIODS).map(([k, [l]]) => <button key={k} role="option" aria-selected={k === period} className={k === period ? "on" : ""} onClick={() => { setPeriod(k); setDd(false); }}>{l}</button>)}</div>}
        </div>
      </div>
      <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}><ResetBtn cu={cu} setCu={setCu} /></div>
      <div className="dgrid">
        {card("Saldo disponível", avail, "avail")}
        {card("Saldo pendente", pend, "pend")}
      <div className="drev">
        <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-.01em" }}>{hide ? "R$ ••••" : <Ed v={net} set={S("net")} kind="money" />}</div>
        <div style={{ fontSize: 16, fontWeight: 500, color: "#D9D7DC", marginTop: 6 }}>Faturamento Líquido</div>
        <div style={{ fontSize: 14, color: "#9A9A9E", marginTop: 6 }}><Ed v={salesN} set={S("sales")} kind="int" /> vendas no período</div>
      </div>
      </div>
      <div className="dchart"><Area data={series} /></div>
    </div>
    <DeskDash charges={charges} merchant={merchant} cu={cu} setCu={setCu} />
    </>
  );
}

/* ───────── DASHBOARD DE COMPUTADOR (réplica do print) ───────── */
function TxChart({ data }) {
  const W = 1000, H = 400, L = 78, R = 26, T = 18, B = 26;
  const m = Math.max(...data, 1);
  const raw = (m * 1.1) / 4, pw = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * pw).find((v) => v >= raw);
  const top = Math.ceil(m / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const x = (i) => L + (data.length > 1 ? ((W - L - R) * i) / (data.length - 1) : (W - L - R) / 2);
  const y = (v) => T + (H - T - B) * (1 - v / top);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Transações por dia" style={{ display: "block" }}>
      {ticks.map((t) => <line key={t} x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#fff" strokeOpacity=".05" />)}
      <line x1={L} x2={L} y1={T - 6} y2={H - B + 14} stroke="#898989" />
      {ticks.map((t) => <text key={"t" + t} x={L - 10} y={y(t) + 4} fill="#fff" fontSize="12" fontWeight="600" textAnchor="end">{"R$ " + t.toLocaleString("pt-BR")}</text>)}
      <polyline points={data.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="#FFC642" strokeWidth="2" strokeLinejoin="round" />
      {data.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={data.length > 60 ? 3 : data.length > 25 ? 4.2 : 5.5} fill="#141414" stroke="#FFC642" strokeWidth="2" />)}
    </svg>
  );
}

function DeskDash({ charges, merchant, cu, setCu }) {
  const [period, setPeriod] = useState("7d");
  const [dd, setDd] = useState(false);
  const paid = charges.filter((c) => c.status === "paid");
  const gross = paid.reduce((s, c) => s + c.amount, 0);
  const netC = paid.reduce((s, c) => s + c.amount - calcFee(c.method, c.amount, c.installments), 0);
  const yd = new Date(); yd.setDate(yd.getDate() - 1);
  const ontem = paid.filter((c) => new Date(c.at).toDateString() === yd.toDateString()).reduce((s, c) => s + c.amount, 0);
  const done = charges.filter((c) => c.status !== "pending").length;
  const approvedPct = done ? Math.round((paid.length / done) * 100) : 0;
  const refunded = charges.filter((c) => c.status === "refunded").reduce((s, c) => s + c.amount, 0);
  const refundPct = gross + refunded ? Math.round((refunded / (gross + refunded)) * 10000) / 100 : 0;
  const V = (k, d) => cu[k] ?? d;
  const S = (k) => (x) => setCu({ ...cu, [k]: x });
  const net = V("net", netC), sales = V("sales", paid.length);
  const ticket = V("ticket", cu.sales != null ? (sales ? Math.round(net / sales) : 0) : paid.length ? Math.round(gross / paid.length) : 0);
  const yday = V("yday", ontem), approved = V("approved", gross), refPct = V("refund", refundPct), cb = V("cb", 0), apprPct = V("apprPct", approvedPct);
  const [label, , seed] = PERIODS[period];
  const pts = useMemo(() => perSale(net / 100, Math.min(sales, 150), seed), [net, sales, seed]);
  const stat = (ic, lbl, node) => (
    <div className="dcard">
      <Ico n={ic} size={28} sw={1.7} />
      <div style={{ fontSize: 13, marginTop: 14, color: "#EDEDED" }}>{lbl}</div>
      <div style={{ fontSize: 26, fontWeight: 800, marginTop: 10, letterSpacing: "-.01em" }}>{node}</div>
    </div>
  );
  const bar = (lbl, right, pct, extra) => (
    <div style={{ marginBottom: 26 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 15, marginBottom: 12 }}><span>{lbl}</span><span style={{ color: "#9A9A9E", fontSize: 14 }}>{right}</span></div>
      <div style={{ height: 11, borderRadius: 8, background: "#333337", overflow: "hidden" }}><div style={{ width: Math.min(pct, 100) + "%", height: "100%", background: "#FFC642", borderRadius: 8 }} /></div>
      {extra}
    </div>
  );
  return (
    <div className="fade desk">
      <div className="banner"><img src={BANNER} alt="A elite do mercado tem um novo ponto de encontro." /></div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, margin: "20px 0 18px", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-.02em" }}>Olá, <Ed v={merchant} set={S("name")} kind="text" /></h1>
          <p style={{ fontSize: 16, marginTop: 2 }}>Acompanhe o histórico de sua conta</p>
        </div>
        <div style={{ display: "flex", gap: 8, position: "relative", flexWrap: "wrap" }}>
          <ResetBtn cu={cu} setCu={setCu} />
          <button className="ob" aria-haspopup="listbox" aria-expanded={dd} onClick={() => setDd(!dd)}><Ico n="cal" size={18} sw={1.8} />{label}</button>
          <button className="ob" style={{ width: 180, justifyContent: "flex-start" }}>Produtos</button>
          {dd && <div className="menu" role="listbox" style={{ top: "calc(100% + 6px)", right: 190, left: "auto", minWidth: 190 }}>{Object.entries(PERIODS).map(([k, [l]]) => <button key={k} role="option" aria-selected={k === period} className={k === period ? "on" : ""} onClick={() => { setPeriod(k); setDd(false); }}>{l}</button>)}</div>}
        </div>
      </div>
            <div className="stats4">
        {stat("dollar", "Valor líquido", <Ed v={net} set={S("net")} style={{ width: "100%" }} />)}
        {stat("cart", "Vendas", <Ed v={sales} set={S("sales")} kind="int" style={{ width: 110 }} />)}
        {stat("db", "Ticket médio", <Ed v={ticket} set={S("ticket")} style={{ width: "100%" }} />)}
        {stat("cal", "Vendas ontem", <Ed v={yday} set={S("yday")} style={{ width: "100%" }} />)}
      </div>
      <div className="g2c">
        <div className="dcard" style={{ padding: "40px 46px 30px" }}>
          <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 30 }}>Transações</div>
          <TxChart data={pts} />
        </div>
        <div className="dcard" style={{ padding: "34px 32px" }}>
          <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 14 }}>Saúde da conta</div>
          {bar("Pagamentos aprovados", <Ed v={approved} set={S("approved")} style={{ width: 110 }} />, apprPct,
            <div style={{ fontSize: 12, color: "#9A9A9E", marginTop: 8 }}>Barra preenchida em <Ed v={apprPct} set={S("apprPct")} kind="pct" /></div>)}
          {bar("Reembolsos", <Ed v={refPct} set={S("refund")} kind="pct" style={{ width: 70 }} />, refPct)}
          {bar("Chargeback", <Ed v={cb} set={S("cb")} kind="pct" style={{ width: 70 }} />, cb)}
        </div>
      </div>
    </div>
  );
}


/* ───────── NOTIFICAÇÕES ───────── */
function haQuanto(t) {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? "agora" : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.floor(m / 1440)} d`;
}
function NotifBell({ notes, open, setOpen, markAll, clear, onTest, perm, askPerm }) {
  const unread = notes.filter((n) => !n.read).length;
  return (
    <div style={{ position: "relative" }}>
      <button className="ico" aria-label="Notificações" aria-expanded={open} onClick={() => setOpen(!open)} style={{ position: "relative" }}>
        <Ico n="bell" size={26} />
        {unread > 0 && <span className="nbadge">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="npanel" role="dialog" aria-label="Notificações">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <b style={{ fontSize: 16 }}>Notificações</b>
            <span style={{ display: "flex", gap: 12 }}>
              {unread > 0 && <button className="nlink" onClick={markAll}>Marcar como lidas</button>}
              {notes.length > 0 && <button className="nlink" onClick={clear}>Limpar</button>}
            </span>
          </div>
          <div style={{ maxHeight: 320, overflowY: "auto" }}>
            {notes.length === 0 && <div style={{ color: "#9A9A9E", fontSize: 14, padding: "18px 4px" }}>Nenhuma notificação por enquanto.</div>}
            {notes.map((n) => (
              <div key={n.id} className="nitem">
                {!n.read && <i className="ndot" />}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{n.title}</div>
                  {n.body && <div style={{ fontSize: 13, color: "#C9C7CD", marginTop: 2 }}>{n.body}</div>}
                  <div style={{ fontSize: 11, color: "#8C8A90", marginTop: 4 }}>{haQuanto(n.at)}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10, paddingTop: 10, borderTop: "1px solid #2f2c35" }}>
            {perm !== "granted" && perm !== "unsupported" && <button className="ob" style={{ height: 36, padding: "0 12px", fontSize: 13 }} onClick={askPerm}>Ativar avisos no aparelho</button>}
            <button className="ob" style={{ height: 36, padding: "0 12px", fontSize: 13 }} onClick={onTest}>Enviar teste</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── COBRANÇAS ───────── */
function NewChargeModal({ onClose, onCreate }) {
  const [method, setMethod] = useState("pix");
  const [amount, setAmount] = useState("");
  const [inst, setInst] = useState(1);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [created, setCreated] = useState(null);
  const cents = Math.round(parseFloat(amount.replace(/\./g, "").replace(",", ".")) * 100) || 0;
  const fee = cents >= 100 ? calcFee(method, cents, inst) : 0;
  const ok = cents >= 100 && name.trim();

  if (created) return (
    <Modal title="Cobrança criada" onClose={onClose}>
      <div style={{ textAlign: "center" }}>
        <div className="mono" style={{ fontSize: 28, marginBottom: 4 }}>{brl(created.amount)}</div>
        <div style={{ color: C.dim, fontSize: 13, marginBottom: 18 }}>{created.customer} · {METHOD[created.method]} · <span className="mono">{created.id}</span></div>
        {created.method === "pix" && <><div style={{ display: "flex", justifyContent: "center" }}><FakeQR seed={created.id} /></div>
          <div className="mono" style={{ marginTop: 14, padding: 10, borderRadius: 8, background: "rgba(255,255,255,.05)", fontSize: 11, color: C.dim, wordBreak: "break-all" }}>00020126…{created.id}…6304ABCD</div>
          <p style={{ fontSize: 12, color: C.faint, marginTop: 10 }}>QR e código de exemplo — não é um Pix real.</p></>}
        {created.method === "boleto" && <div className="mono" style={{ padding: 12, borderRadius: 8, background: "rgba(255,255,255,.05)", fontSize: 12, color: C.dim }}>23793.38128 60000.000003 00000.000408 1 00000000{String(created.amount).padStart(6, "0")}</div>}
        {created.method === "card" && <p style={{ color: C.dim, fontSize: 14 }}>Link de checkout gerado para o cliente informar o cartão com segurança.</p>}
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button className="btn2" style={{ flex: 1 }} onClick={() => { onCreate(created.id, "simulate"); onClose(); }}>Simular pagamento</button>
          <button className="btn" style={{ flex: 1 }} onClick={onClose}>Fechar</button>
        </div>
      </div>
    </Modal>
  );

  return (
    <Modal title="Nova cobrança" onClose={onClose}>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {Object.keys(METHOD).map((m) => <button key={m} type="button" className={`chip ${method === m ? "on" : ""}`} onClick={() => setMethod(m)}>{METHOD[m]}</button>)}
      </div>
      <label className="lbl" htmlFor="am">Valor (R$)</label>
      <input id="am" className="inp mono" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" inputMode="decimal" style={{ fontSize: 20 }} />
      {method === "card" && <><label className="lbl" htmlFor="in" style={{ marginTop: 12 }}>Parcelas</label>
        <select id="in" className="inp" value={inst} onChange={(e) => setInst(+e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}x</option>)}</select></>}
      <label className="lbl" htmlFor="cn" style={{ marginTop: 12 }}>Cliente</label>
      <input id="cn" className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do cliente" />
      <label className="lbl" htmlFor="ds" style={{ marginTop: 12 }}>Descrição</label>
      <input id="ds" className="inp" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex.: Pedido #1044" />
      <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: "rgba(255,255,255,.04)", display: "grid", gap: 7, fontSize: 13 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: C.dim }}>Taxa</span><span className="mono">{brl(fee)}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}><span>Você recebe</span><span className="mono" style={{ color: C.ok }}>{brl(Math.max(cents - fee, 0))}</span></div>
      </div>
      <button className="btn" style={{ width: "100%", marginTop: 16 }} disabled={!ok} onClick={() => {
        const c = { id: "ch_" + Math.random().toString(16).slice(2, 12), method, amount: cents, installments: inst, customer: name.trim(), status: "pending", at: new Date().toISOString(), desc: desc || "Cobrança avulsa" };
        onCreate(c); setCreated(c);
      }}>Criar cobrança</button>
    </Modal>
  );
}

function Charges({ charges, onCreate, autoOpen }) {
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(!!autoOpen);
  const [sel, setSel] = useState(null);
  const list = filter === "all" ? charges : charges.filter((c) => c.status === filter);
  const detail = charges.find((c) => c.id === sel);
  return (
    <div className="fade">
      <Head title="Cobranças" sub={`${charges.length} no total`} action={<button className="btn" onClick={() => setOpen(true)}>+ Nova cobrança</button>} />
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {[["all", "Todas"], ["paid", "Pagas"], ["pending", "Pendentes"], ["failed", "Falhas"], ["expired", "Expiradas"], ["refunded", "Reembolsadas"]].map(([k, l]) =>
          <button key={k} className={`chip ${filter === k ? "on" : ""}`} onClick={() => setFilter(k)}>{l}</button>)}
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <div className="row th" style={{ gridTemplateColumns: "1.5fr .7fr .9fr .9fr .9fr" }}><span>Cliente</span><span>Método</span><span>Status</span><span className="hide-m">Data</span><span style={{ textAlign: "right" }}>Valor</span></div>
        {list.length === 0 && <div style={{ padding: 36, textAlign: "center", color: C.dim }}>Nenhuma cobrança com esse status.</div>}
        {list.map((c) => (
          <button key={c.id} onClick={() => setSel(c.id)} className="row" style={{ gridTemplateColumns: "1.5fr .7fr .9fr .9fr .9fr", width: "100%", background: "transparent", border: 0, borderBottom: `1px solid ${C.line}`, color: "#fff", textAlign: "left" }}>
            <div><div style={{ fontWeight: 600 }}>{c.customer}</div><div className="mono" style={{ fontSize: 11, color: C.faint }}>{c.id}</div></div>
            <span style={{ color: C.dim }}>{METHOD[c.method]}{c.installments > 1 ? ` ${c.installments}x` : ""}</span>
            <Status s={c.status} />
            <span className="hide-m" style={{ color: C.dim, fontSize: 13 }}>{dt(c.at)}</span>
            <span className="mono" style={{ textAlign: "right" }}>{brl(c.amount)}</span>
          </button>
        ))}
      </div>
      {open && <NewChargeModal onClose={() => setOpen(false)} onCreate={onCreate} />}
      {detail && (
        <Modal title="Detalhe da cobrança" onClose={() => setSel(null)}>
          <div className="mono" style={{ fontSize: 26, marginBottom: 6 }}>{brl(detail.amount)}</div>
          <Status s={detail.status} />
          <div style={{ display: "grid", gap: 10, marginTop: 18, fontSize: 14 }}>
            {[["ID", detail.id], ["Cliente", detail.customer], ["Descrição", detail.desc], ["Método", METHOD[detail.method]], ["Taxa", brl(calcFee(detail.method, detail.amount, detail.installments))], ["Líquido", brl(detail.amount - calcFee(detail.method, detail.amount, detail.installments))], ["Criada em", dt(detail.at)]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: C.dim }}>{k}</span><span className={k === "ID" ? "mono" : ""} style={{ textAlign: "right" }}>{v}</span></div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            {detail.status === "pending" && <button className="btn2" style={{ flex: 1 }} onClick={() => { onCreate(detail.id, "simulate"); setSel(null); }}>Simular pagamento</button>}
            {detail.status === "paid" && <button className="btn2" style={{ flex: 1 }} onClick={() => { onCreate(detail.id, "refund"); setSel(null); }}>Reembolsar</button>}
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ───────── LINKS DE PAGAMENTO ───────── */
function Links({ links, setLinks }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(""); const [a, setA] = useState(""); const [m, setM] = useState(["pix", "card"]);
  const tm = (k) => setM(m.includes(k) ? m.filter((x) => x !== k) : [...m, k]);
  const cents = a ? Math.round(parseFloat(a.replace(/\./g, "").replace(",", ".")) * 100) : null;
  const slug = n.toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
  return (
    <div className="fade">
      <Head title="Links de pagamento" sub="Cobre sem escrever código." action={<button className="btn" onClick={() => setOpen(true)}>+ Novo link</button>} />
      <div style={{ display: "grid", gap: 12 }}>
        {links.map((l) => (
          <div key={l.id} className="card" style={{ padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>{l.name}</div>
              <div className="mono" style={{ fontSize: 12, color: C.cyan, margin: "4px 0" }}>pay.nexuspay.com.br/{l.slug}</div>
              <div style={{ fontSize: 12, color: C.faint }}>{l.methods.map((x) => METHOD[x]).join(" · ")} · {l.sales} vendas</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div className="mono">{l.amount ? brl(l.amount) : "Valor aberto"}</div>
              <button className={`chip ${l.active ? "on" : ""}`} onClick={() => setLinks(links.map((x) => x.id === l.id ? { ...x, active: !x.active } : x))} aria-pressed={l.active}>{l.active ? "Ativo" : "Pausado"}</button>
            </div>
          </div>
        ))}
      </div>
      {open && <Modal title="Novo link de pagamento" onClose={() => setOpen(false)}>
        <label className="lbl" htmlFor="ln">Nome do produto</label>
        <input id="ln" className="inp" value={n} onChange={(e) => setN(e.target.value)} />
        <label className="lbl" htmlFor="la" style={{ marginTop: 12 }}>Valor (deixe vazio para valor aberto)</label>
        <input id="la" className="inp mono" value={a} onChange={(e) => setA(e.target.value)} placeholder="0,00" />
        <div className="lbl" style={{ marginTop: 12 }}>Métodos aceitos</div>
        <div style={{ display: "flex", gap: 8 }}>{Object.keys(METHOD).map((k) => <button key={k} type="button" className={`chip ${m.includes(k) ? "on" : ""}`} onClick={() => tm(k)} aria-pressed={m.includes(k)}>{METHOD[k]}</button>)}</div>
        <button className="btn" style={{ width: "100%", marginTop: 18 }} disabled={!n.trim() || m.length === 0} onClick={() => { setLinks([{ id: Date.now(), name: n.trim(), amount: cents, methods: m, slug: slug || "link", sales: 0, active: true }, ...links]); setOpen(false); setN(""); setA(""); }}>Criar link</button>
      </Modal>}
    </div>
  );
}

/* ───────── SALDO E SAQUES ───────── */
function Balance({ balance, payouts, onPayout, kyc, setKyc }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState("");
  const cents = Math.round(parseFloat(v.replace(/\./g, "").replace(",", ".")) * 100) || 0;
  const FEE = 367;
  const err = cents < 1000 ? "Valor mínimo de R$ 10,00." : cents + FEE > balance.available ? "Saldo disponível insuficiente (inclui a taxa de saque)." : "";
  return (
    <div className="fade">
      <Head title="Saldo e saques" sub="Cada movimento fica registrado no extrato." action={<button className="btn" disabled={kyc !== "approved"} onClick={() => setOpen(true)}>Solicitar saque</button>} />
      {kyc !== "approved" && <div className="card" style={{ padding: 14, marginBottom: 14, borderColor: "rgba(255,181,71,.35)", color: C.warn, fontSize: 14, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <span>Saques ficam disponíveis após a aprovação do cadastro.</span>
        <button className="btn2" onClick={() => setKyc("approved")}>Simular aprovação (demo)</button></div>}
      <div className="grid4" style={{ gridTemplateColumns: "repeat(3,1fr)", marginBottom: 14 }}>
        <Stat label="Disponível" value={brl(balance.available)} accent={C.ok} sub="Pode sacar agora" />
        <Stat label="A liberar" value={brl(balance.pending)} sub="Cartão: D+30" />
        <Stat label="Bloqueado" value={brl(balance.blocked)} sub="Reserva por disputas" />
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <div className="th" style={{ padding: "16px 16px 4px" }}>Histórico de saques</div>
        {payouts.map((p) => (
          <div key={p.id} className="row" style={{ gridTemplateColumns: "1.3fr 1fr 1fr 1fr" }}>
            <span className="mono" style={{ fontSize: 12, color: C.dim }}>{p.id}</span>
            <span style={{ color: C.dim, fontSize: 13 }}>{dt(p.at)}</span>
            <span className="badge" style={{ color: p.status === "completed" ? C.ok : C.warn, background: (p.status === "completed" ? C.ok : C.warn) + "1f", width: "fit-content" }}>{p.status === "completed" ? "Concluído" : "Processando"}</span>
            <span className="mono" style={{ textAlign: "right" }}>− {brl(p.amount)}<div style={{ fontSize: 11, color: C.faint }}>taxa {brl(p.fee)}</div></span>
          </div>
        ))}
      </div>
      {open && <Modal title="Solicitar saque" onClose={() => setOpen(false)}>
        <div style={{ color: C.dim, fontSize: 13, marginBottom: 14 }}>Disponível: <span className="mono" style={{ color: C.ok }}>{brl(balance.available)}</span> · Taxa por saque: {brl(FEE)}</div>
        <label className="lbl" htmlFor="pv">Valor (R$)</label>
        <input id="pv" className="inp mono" style={{ fontSize: 20 }} value={v} onChange={(e) => setV(e.target.value)} placeholder="0,00" inputMode="decimal" />
        {v && err && <div role="alert" style={{ color: C.bad, fontSize: 13, marginTop: 8 }}>{err}</div>}
        <div style={{ fontSize: 13, color: C.dim, marginTop: 14 }}>Destino: conta cadastrada no onboarding (Pix).</div>
        <button className="btn" style={{ width: "100%", marginTop: 16 }} disabled={!!err} onClick={() => { onPayout(cents, FEE); setOpen(false); setV(""); }}>Confirmar saque</button>
      </Modal>}
    </div>
  );
}

/* ───────── DESENVOLVEDORES ───────── */
function Developers({ kyc }) {
  const [keys, setKeys] = useState([{ id: 1, name: "Loja principal", mode: "test", prefix: "sk_test_9f3a…", last: "há 2 min" }]);
  const [shown, setShown] = useState(null);
  const [hooks, setHooks] = useState([
    { id: 1, ev: "charge.paid", code: 200, at: ago(12), ok: true },
    { id: 2, ev: "charge.created", code: 200, at: ago(14), ok: true },
    { id: 3, ev: "charge.paid", code: 500, at: ago(55), ok: false },
  ]);
  const mk = (mode) => {
    const raw = `sk_${mode}_` + Array.from({ length: 24 }, () => "abcdef0123456789"[Math.floor(Math.random() * 16)]).join("");
    setKeys([{ id: Date.now(), name: "Nova chave", mode, prefix: raw.slice(0, 12) + "…", last: "nunca" }, ...keys]); setShown(raw);
  };
  return (
    <div className="fade">
      <Head title="Desenvolvedores" sub="Chaves, webhooks e exemplos de integração." />
      <div className="card" style={{ padding: 20, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <div className="th">Chaves de API</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn2" onClick={() => mk("test")}>+ Chave de teste</button>
            <button className="btn2" disabled={kyc !== "approved"} style={kyc !== "approved" ? { opacity: .4, cursor: "not-allowed" } : {}} onClick={() => mk("live")}>+ Chave de produção</button>
          </div>
        </div>
        {shown && <div role="status" style={{ padding: 12, borderRadius: 10, background: "rgba(39,224,139,.08)", border: "1px solid rgba(39,224,139,.35)", marginBottom: 12, fontSize: 13 }}>
          Copie agora — ela não será mostrada de novo:<div className="mono" style={{ marginTop: 6, wordBreak: "break-all", color: C.ok }}>{shown}</div>
          <button className="ghost" style={{ marginTop: 8 }} onClick={() => setShown(null)}>Já copiei</button></div>}
        {keys.map((k) => (
          <div key={k.id} className="row" style={{ gridTemplateColumns: "1.2fr 1.3fr .7fr 1fr", padding: "10px 0" }}>
            <span>{k.name}</span><span className="mono" style={{ color: C.dim, fontSize: 13 }}>{k.prefix}</span>
            <span className="badge" style={{ color: k.mode === "live" ? C.ok : C.warn, background: (k.mode === "live" ? C.ok : C.warn) + "1f", width: "fit-content" }}>{k.mode === "live" ? "Produção" : "Teste"}</span>
            <span style={{ color: C.faint, fontSize: 12, textAlign: "right" }}>Usada {k.last}</span>
          </div>
        ))}
        {kyc !== "approved" && <p style={{ color: C.faint, fontSize: 12, marginTop: 10 }}>Chaves de produção são liberadas após a aprovação do cadastro.</p>}
      </div>
      <div className="grid2">
        <div className="card" style={{ padding: 20 }}>
          <div className="th" style={{ marginBottom: 12 }}>Criar cobrança Pix (Node.js)</div>
          <pre className="mono" style={{ fontSize: 12, lineHeight: 1.7, color: C.dim, overflowX: "auto", padding: 14, borderRadius: 10, background: "rgba(0,0,0,.55)", border: `1px solid ${C.line}` }}>
{`const res = await fetch(
  "https://api.nexuspay.com.br/v1/charges", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_test_...",
    "Idempotency-Key": crypto.randomUUID(),
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    amount: 14990,          // centavos
    method: "pix",
    customer: { name: "Maria Souza" },
  }),
});`}
          </pre>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div className="th" style={{ marginBottom: 12 }}>Entregas de webhook</div>
          {hooks.map((h) => (
            <div key={h.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: `1px solid ${C.line}`, fontSize: 13 }}>
              <div><div className="mono">{h.ev}</div><div style={{ fontSize: 11, color: C.faint }}>{dt(h.at)}</div></div>
              {h.ok ? <span style={{ color: C.ok }} className="mono">{h.code}</span>
                : <button className="btn2" style={{ padding: "4px 10px", fontSize: 12, color: C.bad, borderColor: "rgba(255,92,108,.5)" }} onClick={() => setHooks(hooks.map((x) => x.id === h.id ? { ...x, ok: true, code: 200 } : x))}>{h.code} · Reenviar</button>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────── APP ───────── */
// Login/cadastro desligados por enquanto: o app abre direto no painel.
// Para religar a tela de entrada e o KYC, troque para false.
const SKIP_AUTH = true;

const DNAV = [
  ["Dashboard", "grid", "overview"], ["Marketplace", "cart", "soon:Marketplace"], ["Vendas", "dollar", "charges", 1], ["Financeiro", "wallet", "balance", 1],
  ["Relatórios", "report", "soon:Relatórios", 1], ["Clientes", "users", "soon:Clientes", 1], ["Produtos", "tag", "links", 1], ["Quiz", "quiz", "soon:Quiz"],
  ["Configurações", "cog", "soon:Configurações", 1], ["Integrações", "plug", "dev"],
];
function Soon({ title }) {
  return <div className="fade"><Head title={title} sub="Esta área ainda não faz parte do protótipo." /><div className="card" style={{ padding: 28, color: C.dim }}>Em breve.</div></div>;
}

const NAV = [
  ["overview", "Visão geral", "◈"], ["charges", "Cobranças", "⇄"], ["links", "Links", "⌁"],
  ["balance", "Saldo", "◎"], ["dev", "Developers", "‹›"],
];

export default function NexusPay() {
  const [phase, setPhase] = useState(SKIP_AUTH ? "app" : "entry");
  const [tab, setTab] = useState("overview");
  const [openNew, setOpenNew] = useState(false);
  const [menu, setMenu] = useState(false);
  const [merchant, setMerchant] = useState("Sua empresa");
  const [cu, setCuRaw] = useState(() => { try { return JSON.parse(localStorage.getItem("applyfy.valores") || "{}"); } catch { return {}; } });
  const setCu = (v) => { setCuRaw(v); try { localStorage.setItem("applyfy.valores", JSON.stringify(v)); } catch { /* sem armazenamento */ } };
  const [kyc, setKyc] = useState(SKIP_AUTH ? "pending" : "under_review");
  const [charges, setCharges] = useState(seedCharges);
  const [links, setLinks] = useState(seedLinks);
  const [payouts, setPayouts] = useState(seedPayouts);
  const [balance, setBalance] = useState({ available: 1248730, pending: 482000, blocked: 0 });

  const handleCharge = (c, action) => {
    if (typeof c === "object") { setCharges((cur) => [c, ...cur]); return; }
    const id = c;
    const ch = charges.find((x) => x.id === id); if (!ch) return;
    const fee = calcFee(ch.method, ch.amount, ch.installments);
    if (action === "simulate" && ch.status === "pending") {
      setCharges((cur) => cur.map((x) => x.id === id ? { ...x, status: "paid" } : x));
      setBalance((b) => ch.method === "card" ? { ...b, pending: b.pending + ch.amount - fee } : { ...b, available: b.available + ch.amount - fee });
    }
    if (action === "refund" && ch.status === "paid") {
      setCharges((cur) => cur.map((x) => x.id === id ? { ...x, status: "refunded" } : x));
      setBalance((b) => ({ ...b, available: Math.max(b.available - ch.amount, 0) }));
    }
  };
  const handlePayout = (amount, fee) => {
    setPayouts((p) => [{ id: "po_" + Math.random().toString(16).slice(2, 10), amount, fee, status: "processing", at: new Date().toISOString() }, ...p]);
    setBalance((b) => ({ ...b, available: b.available - amount - fee }));
  };
  const netTop = charges.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount - calcFee(c.method, c.amount, c.installments), 0);
  const [notes, setNotes] = useState(() => { try { return JSON.parse(localStorage.getItem("applyfy.notificacoes") || "[]"); } catch { return []; } });
  const [nOpen, setNOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [perm, setPerm] = useState(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));
  useEffect(() => { try { localStorage.setItem("applyfy.notificacoes", JSON.stringify(notes.slice(0, 50))); } catch { /* sem armazenamento */ } }, [notes]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { try { if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {}); } catch { /* sem service worker */ } }, []);
  // Dispara uma notificação: aparece no sino, em um aviso na tela e, se permitido, no aparelho.
  const notify = (title, body = "") => {
    const n = { id: Date.now() + Math.random(), title, body, at: Date.now(), read: false };
    setNotes((p) => [n, ...p].slice(0, 50)); setToast(n);
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        const opts = { body, icon: "icon-192.png", badge: "icon-192.png", tag: String(n.id) };
        navigator.serviceWorker && navigator.serviceWorker.getRegistration().then((r) => (r ? r.showNotification(title, opts) : new Notification(title, opts))).catch(() => new Notification(title, opts));
        if (!navigator.serviceWorker) new Notification(title, opts);
      }
    } catch { /* o aparelho recusou */ }
  };
  useEffect(() => { window.applyfyNotify = notify; return () => { delete window.applyfyNotify; }; });
  const askPerm = async () => { try { setPerm(await Notification.requestPermission()); } catch { /* sem suporte */ } };
  const bellProps = { notes, open: nOpen, setOpen: (v) => { setNOpen(v); if (!v) setNotes((p) => p.map((x) => ({ ...x, read: true }))); }, markAll: () => setNotes((p) => p.map((x) => ({ ...x, read: true }))), clear: () => setNotes([]), onTest: () => notify("Bom dia", "Esta é uma notificação de teste do Applyfy."), perm, askPerm };
  const nm = cu.name || merchant;
  const setName = (x) => setCu({ ...cu, name: x });
  const metaTop = cu.meta ?? 10000000;
  const topVal = cu.top ?? cu.net ?? netTop;
  const go = (t, withNew) => { setTab(t); setOpenNew(!!withNew); };

  return (
    <>
      <style>{CSS}</style>
      {phase === "entry" && <Entry onEnter={(m) => setPhase(m === "signup" ? "kyc" : "app")} />}
      {phase === "kyc" && <Onboarding onDone={(n, submitted) => { setMerchant(n || "Sua empresa"); setKyc(submitted ? "under_review" : "pending"); setPhase("app"); }} />}
      {phase === "app" && (
        <div className="app">
          <aside className="sidebar" aria-label="Menu principal">
            <div className="slogo"><Logo size={26} /></div>
            {DNAV.map(([l, ic, k, ch]) => (
              <button key={l} className={`nav ${tab === k ? "on" : ""}`} onClick={() => go(k)} aria-current={tab === k ? "page" : undefined}>
                <Ico n={ic} size={19} sw={1.8} /><span style={{ flex: 1 }}>{l}</span>{ch ? <span className="chv"><Ico n="chevl" size={14} sw={2} /></span> : null}
              </button>
            ))}
            <div className="indique"><div style={{ fontWeight: 700, display: "flex", gap: 8, alignItems: "center", justifyContent: "center" }}><Ico n="star" size={16} sw={1.8} />Indique e Ganhe</div><div style={{ marginTop: 8, fontSize: 15 }}>Saiba mais</div></div>
          </aside>
          <div className="col">
          <header className="top">
            <button className="ico mbtn" aria-label="Abrir menu" onClick={() => setMenu(true)}><Ico n="menu" size={26} sw={1.7} /></button>
            <span className="toplogo"><Logo size={19} /></span>
            <span className="mbell"><NotifBell {...bellProps} /></span>
            <div className="dtop">
              <img src={COIN} alt="" width="26" height="30" style={{ objectFit: "contain" }} />
              <span><Ed v={topVal} set={(x) => setCu({ ...cu, top: x })} style={{ width: 100 }} /></span>
              <div className="meta"><i style={{ width: Math.min((topVal / (metaTop || 1)) * 100, 100) + "%" }} /></div>
              <span><Ed v={metaTop} set={(x) => setCu({ ...cu, meta: x })} style={{ width: 110 }} /></span>
              <NotifBell {...bellProps} />
              <div className="upill"><span className="av"><Ico n="user" size={22} /></span><b><Ed v={nm} set={setName} kind="text" /></b><Ico n="chev" size={16} sw={2.4} /></div>
            </div>
          </header>
          {menu && (
            <div className="drawer" onClick={() => setMenu(false)}>
              <aside aria-label="Menu" onClick={(e) => e.stopPropagation()}>
                <div style={{ padding: "4px 8px 22px" }}><Logo size={26} /></div>
                <div style={{ padding: "0 8px 16px", fontWeight: 700, fontSize: 15 }}><div style={{ fontSize: 11, color: "#9A9A9E", fontWeight: 500 }}>Nome da empresa</div><Ed v={nm} set={setName} kind="text" /></div>
                {NAV.map(([k, l]) => (
                  <button key={k} className={`nav ${tab === k ? "on" : ""}`} onClick={() => { go(k); setMenu(false); }}>{l}</button>
                ))}
              </aside>
            </div>
          )}
          <main>
            {kyc !== "approved" && tab !== "overview" && (
              <div className="card" style={{ padding: "12px 14px", marginBottom: 16, borderColor: "rgba(255,181,71,.3)", display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
                <span style={{ color: C.warn }}>Modo teste: nenhum dinheiro real é movimentado.</span>
                <button className="btn2" onClick={() => setKyc("approved")}>Simular aprovação (demo)</button>
              </div>
            )}
            {tab === "overview" && <Overview charges={charges} balance={balance} merchant={nm} cu={cu} setCu={setCu} />}
            {tab.startsWith("soon:") && <Soon title={tab.slice(5)} />}
            {tab === "charges" && <Charges key={String(openNew)} charges={charges} onCreate={handleCharge} autoOpen={openNew} />}
            {tab === "links" && <Links links={links} setLinks={setLinks} />}
            {tab === "balance" && <Balance balance={balance} payouts={payouts} onPayout={handlePayout} kyc={kyc} setKyc={setKyc} />}
            {tab === "dev" && <Developers kyc={kyc} />}
          </main>
          </div>
          {toast && (
            <div className="ntoast" role="status" onClick={() => setToast(null)}>
              <img src={BADGE} alt="" />
              <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 15 }}>{toast.title}</div>{toast.body && <div style={{ fontSize: 13, color: "#C9C7CD", marginTop: 2 }}>{toast.body}</div>}</div>
            </div>
          )}
          <div className="fab" aria-hidden="true"><img src={BADGE} alt="" /></div>
          <nav className="bnav" aria-label="Navegação">
            {[["overview", "home", "Início"], ["charges", "box", "Cobranças"], ["balance", "growth", "Saldo"], ["dev", "gear", "Developers"]].map(([k, ic, l]) => (
              <button key={k} className={tab === k ? "on" : ""} aria-label={l} aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}><Ico n={ic} size={30} sw={1.9} /></button>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
