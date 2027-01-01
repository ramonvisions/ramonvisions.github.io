import { $ } from "./comun.js";
const f = $("#acceso"), er = $(".error");
$("#clave").focus();
f.addEventListener("submit", async (ev) => {
  ev.preventDefault(); er.hidden = true;
  const b = $("button", f); b.disabled = true;
  try {
    const r = await fetch("/api/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave: $("#clave").value }) });
    if (r.ok) return location.reload();
    er.textContent = (await r.json()).error;
  } catch { er.textContent = "No hay conexión. Prueba otra vez."; }
  er.hidden = false; b.disabled = false; $("#clave").select();
});
