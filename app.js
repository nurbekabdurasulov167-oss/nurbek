const App = (() => {
  const LS = {
    get(key, fallback){
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
      catch { return fallback; }
    },
    set(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
  };

  const esc = (s="") => String(s)
    .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    .replaceAll('"',"&quot;").replaceAll("'","&#039;");

  const fmt = (n) => (Number(n)||0).toLocaleString("uz-UZ") + " so'm";
  const monthKey = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;

  const toast = (title, msg="") => {
    const el = document.getElementById("toast");
    el.innerHTML = `<b>${esc(title)}</b><div class="muted">${esc(msg)}</div>`;
    el.classList.add("show");
    setTimeout(()=> el.classList.remove("show"), 2600);
  };

  const uid = () => (crypto?.randomUUID?.() ?? ("id-" + Date.now() + "-" + Math.random().toString(16).slice(2)));

  const seed = () => {
    if (!LS.get("kg_children", null)) {
      LS.set("kg_children", [
        { id: uid(), name:"Aliyev Murod", group:"Kichkintoylar", parent:"Aliyev Akmal", phone:"+998901112233", monthly: 350000 },
        { id: uid(), name:"Karimova Malika", group:"Katta guruh", parent:"Karimova Dilnoza", phone:"+998909998877", monthly: 400000 },
        { id: uid(), name:"Olimov Jasur", group:"O‘rta guruh", parent:"Olimov Sherzod", phone:"+998935551122", monthly: 380000 }
      ]);
    }
    if (!LS.get("kg_payments", null)) LS.set("kg_payments", []);
    if (!LS.get("kg_settings", null)) LS.set("kg_settings", { activeMonth: monthKey() });
  };

  const state = {
    route:"home",
    filterGroup:"Barchasi"
  };

  const children = () => LS.get("kg_children", []);
  const payments = () => LS.get("kg_payments", []);
  const settings = () => LS.get("kg_settings", { activeMonth: monthKey() });

  const setPayments = (arr)=> LS.set("kg_payments", arr);

  const activeMonth = () => settings().activeMonth;

  const groupList = () => ["Barchasi", ...Array.from(new Set(children().map(c=>c.group))).sort()];

  const paidFor = (childId, month=activeMonth()) => payments().find(p=>p.childId===childId && p.month===month) ?? null;

  const updateKPIs = () => {
    const m = activeMonth();
    const list = children();
    const paid = list.filter(c=> !!paidFor(c.id, m)).length;
    const due = list.length - paid;

    document.getElementById("kpiChildren").textContent = String(list.length);
    document.getElementById("kpiPaid").textContent = String(paid);
    document.getElementById("kpiDue").textContent = String(due);
    document.getElementById("kpiMonth").textContent = m;
    document.querySelectorAll(".nav a[data-r]").forEach(a=>{
      a.classList.toggle("active", a.dataset.r === state.route);
    });
  };

  const view = () => document.getElementById("view");

  const route = (r) => {
    state.route = r;
    document.getElementById("hero").style.display = (r==="home") ? "" : "none";
    document.getElementById("toolbar").style.display = (r==="children") ? "" : "none";
    render();
    updateKPIs();
  };

  const render = () => {
    if (state.route==="home") renderHome();
    if (state.route==="children") renderChildren();
    if (state.route==="pay") renderPay();
  };

  const renderHome = () => {
    view().innerHTML = `
      <div class="panel">
        <h2>Oy: ${esc(activeMonth())}</h2>
        <div class="muted">To‘lovlar holati status bilan ko‘rsatiladi. To‘lov uchun “To‘lov” bo‘limiga o‘ting.</div>
        <div class="hr"></div>
        <div class="row">
          <div>
            <b>Bolalar ro‘yxati</b><br>
            <span class="muted">Kim to‘lagan — shu yerda ko‘rinadi.</span>
          </div>
          <button class="btn primary" onclick="App.route('children')">Ochish</button>
        </div>
        <div class="row">
          <div>
            <b>To‘lov qilish</b><br>
            <span class="muted">Karta raqam va chek bilan.</span>
          </div>
          <button class="btn primary" onclick="App.route('pay')">To‘lov</button>
        </div>
      </div>
    `;
  };

  const renderChips = () => {
    const wrap = document.getElementById("chips");
    wrap.innerHTML = groupList().map(g => `
      <button class="chip ${g===state.filterGroup ? "active":""}" onclick="App.setGroup('${esc(g)}')">${esc(g)}</button>
    `).join("");
  };

  const setGroup = (g) => {
    state.filterGroup = g;
    renderChildren();
    renderChips();
  };

  const renderChildren = () => {
    renderChips();
    const q = (document.getElementById("q")?.value ?? "").trim().toLowerCase();
    const m = activeMonth();

    const list = children().filter(c => {
      const okG = state.filterGroup==="Barchasi" ? true : c.group===state.filterGroup;
      const hay = `${c.name} ${c.parent} ${c.group} ${c.phone}`.toLowerCase();
      const okQ = !q ? true : hay.includes(q);
      return okG && okQ;
    });

    view().innerHTML = `
      <div class="panel">
        <h2>Bolalar ro‘yxati</h2>
        <div class="muted">${list.length} ta bola • Oy: <b>${esc(m)}</b></div>
        <div class="hr"></div>

        <table class="table">
          <thead>
            <tr>
              <th>Bola</th>
              <th>Guruh</th>
              <th>Ota-ona / Tel</th>
              <th>Oylik</th>
              <th>Holat</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${list.map(c=>{
              const p = paidFor(c.id, m);
              const badge = p
                ? `<span class="badge ok">✅ To‘langan</span>`
                : `<span class="badge due">⏳ To‘lanmagan</span>`;
              return `
                <tr>
                  <td><b>${esc(c.name)}</b></td>
                  <td class="muted">${esc(c.group)}</td>
                  <td class="muted">${esc(c.parent)}<br>${esc(c.phone)}</td>
                  <td><b>${fmt(c.monthly)}</b></td>
                  <td>${badge}</td>
                  <td style="text-align:right;">
                    <button class="btn small primary" onclick="App.goPay('${c.id}')">To‘lov</button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>

        <div class="muted" style="font-size:12px;">
          Eslatma: frontend-only demo. Server bo‘lmasa, bu ma’lumotlar faqat shu brauzerda saqlanadi.
        </div>
      </div>
    `;
  };

  const goPay = (childId) => {
    route("pay");
    setTimeout(()=>{
      const sel = document.getElementById("childSelect");
      if (sel) sel.value = childId;
      renderPay(); // qayta chizib summani yangilaydi
    }, 0);
  };

  const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

  const renderPay = () => {
    const m = activeMonth();
    const list = children();

    const options = list.map(c=> `<option value="${c.id}">${esc(c.name)} • ${esc(c.group)}</option>`).join("");

    view().innerHTML = `
      <div class="section">
        <div class="panel">
          <h2>To‘lov qilish</h2>
          <div class="muted">Oy: <b>${esc(m)}</b> • Bola tanlang, karta raqam kiriting, chek rasmini yuklang.</div>
          <div class="hr"></div>

          <div class="field">
            <label>Bola</label>
            <select id="childSelect" onchange="App.refreshPayInfo()">
              ${options}
            </select>
          </div>

          <div class="row" id="payInfo"></div>

          <div class="field">
            <label>Karta raqami (16 raqam)</label>
            <input id="card" inputmode="numeric" placeholder="8600 0000 0000 0000">
          </div>

          <div class="field">
            <label>Chek rasmini yuklang</label>
            <input id="receipt" type="file" accept="image/*" onchange="App.previewReceipt()">
          </div>

          <div id="receiptPreview" class="preview" style="display:none; margin-top:10px;"></div>

          <div class="hr"></div>
          <button class="btn primary" onclick="App.payNow()">To‘lovni tasdiqlash</button>
        </div>

        <div class="panel">
          <h2>To‘lovlar (shu oy)</h2>
          <div class="muted">Kim to‘lagan — ro‘yxat.</div>
          <div class="hr"></div>

          ${payments().filter(p=>p.month===m).map(p=>{
            const c = list.find(x=>x.id===p.childId);
            return `
              <div class="row" style="align-items:flex-start;">
                <div style="flex:1;">
                  <b>${esc(c?.name ?? "—")}</b> • <span class="muted">${esc(c?.group ?? "")}</span><br>
                  <span class="muted">Ota-ona: ${esc(c?.parent ?? "")} • Tel: ${esc(c?.phone ?? "")}</span><br>
                  <span class="muted">To‘langan: <b>${fmt(p.amount)}</b> • Karta: **** ${esc(p.cardLast4)} • ${new Date(p.createdAt).toLocaleString()}</span>
                  ${p.receipt ? `<div class="preview" style="margin-top:10px;"><img src="${p.receipt}"></div>` : ""}
                </div>
              </div>
            `;
          }).join("") || `<div class="muted">Hozircha to‘lov yo‘q.</div>`}
        </div>
      </div>
    `;

    this.refreshPayInfo();
  };

  const refreshPayInfo = () => {
    const m = activeMonth();
    const id = document.getElementById("childSelect")?.value;
    const c = children().find(x=>x.id===id);
    const p = id ? paidFor(id, m) : null;

    const payInfo = document.getElementById("payInfo");
    if (!payInfo) return;

    payInfo.innerHTML = `
      <div>
        <b>${esc(c?.name ?? "—")}</b><br>
        <span class="muted">${esc(c?.group ?? "")} • ${esc(c?.parent ?? "")}</span>
      </div>
      <div style="text-align:right;">
        <div class="muted">Oylik</div>
        <b>${fmt(c?.monthly ?? 0)}</b>
        <div style="margin-top:6px;">
          ${p ? `<span class="badge ok">✅ Bu oy to‘langan</span>` : `<span class="badge due">⏳ To‘lanmagan</span>`}
        </div>
      </div>
    `;
  };

  const previewReceipt = async () => {
    const box = document.getElementById("receiptPreview");
    const inp = document.getElementById("receipt");
    if (!box || !inp?.files?.[0]) { if (box) box.style.display="none"; return; }
    const b64 = await fileToBase64(inp.files[0]);
    box.style.display = "";
    box.innerHTML = `<img src="${b64}" alt="Chek">`;
  };

  const payNow = async () => {
    const m = activeMonth();
    const childId = document.getElementById("childSelect").value;
    const c = children().find(x=>x.id===childId);
    if (!c) return toast("Xatolik", "Bola topilmadi.");

    if (paidFor(childId, m)) return toast("Diqqat", "Bu bola uchun bu oy to‘lov allaqachon kiritilgan.");

    const cardRaw = (document.getElementById("card").value || "").replace(/\s+/g,"").trim();
    if (!/^\d{16}$/.test(cardRaw)) return toast("Xatolik", "Karta raqami 16 ta raqam bo‘lishi kerak.");

    const recEl = document.getElementById("receipt");
    if (!recEl?.files?.[0]) return toast("Xatolik", "Chek rasmini yuklang.");

    const receipt = await fileToBase64(recEl.files[0]);

    const payment = {
      id: uid(),
      month: m,
      childId,
      amount: c.monthly,
      cardLast4: cardRaw.slice(-4),
      receipt,
      createdAt: new Date().toISOString()
    };

    const all = payments();
    all.unshift(payment);
    setPayments(all);

    toast("To‘lov qabul qilindi ✅", `${c.name} • ${fmt(c.monthly)}`);
    renderPay();
    updateKPIs();
  };

  const init = () => {
    seed();
    updateKPIs();
    route("home");
  };

  return {
    init, route,
    renderChildren, setGroup,
    renderPay, goPay,
    refreshPayInfo, previewReceipt, payNow
  };
})();

window.App = App;
window.addEventListener("DOMContentLoaded", App.init);
