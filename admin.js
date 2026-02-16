const Admin = (() => {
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

  const uid = () => (crypto?.randomUUID?.() ?? ("id-" + Date.now() + "-" + Math.random().toString(16).slice(2)));

  const toast = (title, msg="") => {
    const el = document.getElementById("toast");
    el.innerHTML = `<b>${esc(title)}</b><div class="muted">${esc(msg)}</div>`;
    el.classList.add("show");
    setTimeout(()=> el.classList.remove("show"), 2600);
  };

  // ⚠️ Frontend-only: parol kodda ko‘rinadi.
  // O'zingizga moslab o'zgartiring:
  const ADMIN_PASSWORD = "oybek";
  const ADMIN_KEY = "kg_admin_session";

  const children = () => LS.get("kg_children", []);
  const setChildren = (arr) => LS.set("kg_children", arr);

  const payments = () => LS.get("kg_payments", []);

  const settings = () => LS.get("kg_settings", { activeMonth: `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,"0")}` });
  const setSettings = (s) => LS.set("kg_settings", s);

  const isAuthed = () => LS.get(ADMIN_KEY, {ok:false}).ok === true;
  const view = () => document.getElementById("adminView");

  const loginView = () => {
    document.getElementById("adminLogout").style.display = "none";
    view().innerHTML = `
      <div class="panel" style="max-width:520px; margin:22px auto;">
        <h2>Admin kirish</h2>
        <div class="muted">Parolni kiriting.</div>
        <div class="hr"></div>
        <div class="field">
          <label>Admin parol</label>
          <input id="apass" type="password" placeholder="••••••••">
        </div>
        <button class="btn primary" onclick="Admin.login()">Kirish</button>
        <div class="muted" style="font-size:12px; margin-top:10px;">
          Real xavfsizlik uchun server/backend kerak bo‘ladi.
        </div>
      </div>
    `;
  };

  const adminPanel = () => {
    document.getElementById("adminLogout").style.display = "";

    const list = children();
    const pays = payments();
    const month = settings().activeMonth;

    view().innerHTML = `
      <div class="section">
        <div class="panel">
          <h2>Sozlamalar</h2>
          <div class="muted">Aktiv oy (to‘lovlar shu oy bo‘yicha yuritiladi).</div>
          <div class="hr"></div>
          <div class="field">
            <label>Aktiv oy (YYYY-MM)</label>
            <input id="activeMonth" value="${esc(month)}" placeholder="2026-02">
          </div>
          <button class="btn ok" onclick="Admin.saveMonth()">Saqlash</button>

          <div class="hr"></div>
          <h2>Bola qo‘shish</h2>
          <div class="muted">Saytda ham darhol ko‘rinadi (shu brauzerda).</div>

          <div class="field"><label>Bola ismi</label><input id="cName" placeholder="Familiya Ism"></div>
          <div class="field"><label>Guruh</label><input id="cGroup" placeholder="Kichkintoylar / O‘rta / Katta"></div>
          <div class="field"><label>Ota-ona F.I.SH</label><input id="cParent" placeholder="Ota-ona ism"></div>
          <div class="field"><label>Telefon</label><input id="cPhone" placeholder="+998 ..."></div>
          <div class="field"><label>Oylik to‘lov (so'm)</label><input id="cMonthly" inputmode="numeric" placeholder="350000"></div>

          <button class="btn primary" onclick="Admin.addChild()">Bola qo‘shish</button>
        </div>

        <div class="panel">
          <h2>Bolalar (${list.length})</h2>
          <div class="muted">O‘chirish va tahrirlash mumkin.</div>
          <div class="hr"></div>
          ${list.map(c=>`
            <div class="row">
              <div>
                <b>${esc(c.name)}</b> • <span class="muted">${esc(c.group)}</span><br>
                <span class="muted">${esc(c.parent)} • ${esc(c.phone)} • Oylik: <b>${Number(c.monthly||0).toLocaleString("uz-UZ")} so'm</b></span>
              </div>
              <div style="display:flex; gap:10px;">
                <button class="btn small" onclick="Admin.editChild('${c.id}')">Tahrir</button>
                <button class="btn danger small" onclick="Admin.deleteChild('${c.id}')">O‘chirish</button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="panel">
        <h2>To‘lov qilganlar (jami: ${pays.length})</h2>
        <div class="muted">Chek bilan ko‘rinadi.</div>
        <div class="hr"></div>

        ${pays.map(p=>{
          const c = list.find(x=>x.id===p.childId);
          return `
            <div class="row" style="align-items:flex-start;">
              <div style="flex:1;">
                <b>${esc(c?.name ?? "—")}</b> • <span class="muted">${esc(c?.group ?? "")}</span><br>
                <span class="muted">Oy: <b>${esc(p.month)}</b> • Summa: <b>${Number(p.amount||0).toLocaleString("uz-UZ")} so'm</b> • Karta: **** ${esc(p.cardLast4)}</span><br>
                <span class="muted">Ota-ona: ${esc(c?.parent ?? "")} • Tel: ${esc(c?.phone ?? "")} • ${new Date(p.createdAt).toLocaleString()}</span>
                ${p.receipt ? `<div class="preview" style="margin-top:10px;"><img src="${p.receipt}"></div>` : ""}
              </div>
            </div>
          `;
        }).join("") || `<div class="muted">Hozircha to‘lovlar yo‘q.</div>`}
      </div>

      <div class="panel" style="margin-top:16px; display:none;" id="editPanel"></div>
    `;
  };

  const login = () => {
    const pass = (document.getElementById("apass").value || "").trim();
    if (pass !== ADMIN_PASSWORD) return toast("Xatolik", "Admin parol noto‘g‘ri.");
    LS.set(ADMIN_KEY, { ok:true, at: Date.now() });
    toast("Kirish ✅", "Admin panel ochildi.");
    adminPanel();
  };

  const logout = () => {
    LS.set(ADMIN_KEY, { ok:false });
    toast("Chiqildi", "Admin sessiya yopildi.");
    loginView();
  };

  const saveMonth = () => {
    const m = (document.getElementById("activeMonth").value || "").trim();
    if (!/^\d{4}-\d{2}$/.test(m)) return toast("Xatolik", "Format: YYYY-MM (masalan 2026-02)");
    setSettings({ ...settings(), activeMonth: m });
    toast("Saqlandi ✅", "Aktiv oy yangilandi.");
    adminPanel();
  };

  const addChild = () => {
    const name = (document.getElementById("cName").value || "").trim();
    const group = (document.getElementById("cGroup").value || "").trim();
    const parent = (document.getElementById("cParent").value || "").trim();
    const phone = (document.getElementById("cPhone").value || "").trim();
    const monthly = Number((document.getElementById("cMonthly").value || "0").replace(/\s+/g,""));

    if (name.length < 2) return toast("Xatolik", "Bola ismini kiriting.");
    if (group.length < 2) return toast("Xatolik", "Guruhni kiriting.");
    if (parent.length < 2) return toast("Xatolik", "Ota-ona ismini kiriting.");
    if (phone.length < 7) return toast("Xatolik", "Telefon kiriting.");
    if (!Number.isFinite(monthly) || monthly <= 0) return toast("Xatolik", "Oylik to‘lov noto‘g‘ri.");

    const c = { id: uid(), name, group, parent, phone, monthly };
    const all = children();
    all.unshift(c);
    setChildren(all);

    toast("Qo‘shildi ✅", "Bola ro‘yxatga qo‘shildi.");
    adminPanel();
  };

  const deleteChild = (id) => {
    const all = children().filter(c=>c.id!==id);
    setChildren(all);
    toast("O‘chirildi", "Bola o‘chirildi.");
    adminPanel();
  };

  const editChild = (id) => {
    const c = children().find(x=>x.id===id);
    if (!c) return;

    const p = document.getElementById("editPanel");
    p.style.display = "";
    p.innerHTML = `
      <h2>Tahrirlash</h2>
      <div class="muted">Bola ma’lumotlarini yangilang.</div>
      <div class="hr"></div>

      <div class="field"><label>Bola ismi</label><input id="eName" value="${esc(c.name)}"></div>
      <div class="field"><label>Guruh</label><input id="eGroup" value="${esc(c.group)}"></div>
      <div class="field"><label>Ota-ona</label><input id="eParent" value="${esc(c.parent)}"></div>
      <div class="field"><label>Telefon</label><input id="ePhone" value="${esc(c.phone)}"></div>
      <div class="field"><label>Oylik</label><input id="eMonthly" inputmode="numeric" value="${esc(c.monthly)}"></div>

      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn ok" onclick="Admin.saveEdit('${c.id}')">Saqlash</button>
        <button class="btn" onclick="Admin.closeEdit()">Yopish</button>
      </div>
    `;
    p.scrollIntoView({behavior:"smooth", block:"start"});
  };

  const closeEdit = () => {
    const p = document.getElementById("editPanel");
    if (p) { p.style.display="none"; p.innerHTML=""; }
  };

  const saveEdit = (id) => {
    const name = (document.getElementById("eName").value || "").trim();
    const group = (document.getElementById("eGroup").value || "").trim();
    const parent = (document.getElementById("eParent").value || "").trim();
    const phone = (document.getElementById("ePhone").value || "").trim();
    const monthly = Number((document.getElementById("eMonthly").value || "0").replace(/\s+/g,""));

    if (name.length < 2 || group.length < 2 || parent.length < 2 || phone.length < 7 || !Number.isFinite(monthly) || monthly<=0)
      return toast("Xatolik", "Maydonlarni to‘g‘ri to‘ldiring.");

    const all = children().map(c => c.id===id ? { ...c, name, group, parent, phone, monthly } : c);
    setChildren(all);
    toast("Saqlandi ✅", "Bola yangilandi.");
    closeEdit();
    adminPanel();
  };

  const init = () => {
    // Agar index ochilmagan bo‘lsa ham bazalar bo‘lsin
    if (!LS.get("kg_children", null)) LS.set("kg_children", []);
    if (!LS.get("kg_payments", null)) LS.set("kg_payments", []);
    if (!LS.get("kg_settings", null)) {
      const m = `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,"0")}`;
      LS.set("kg_settings", { activeMonth: m });
    }

    isAuthed() ? adminPanel() : loginView();
  };

  return {
    init, login, logout,
    saveMonth,
    addChild, deleteChild, editChild, saveEdit, closeEdit
  };
})();

window.Admin = Admin;
window.addEventListener("DOMContentLoaded", Admin.init);
