const { contextBridge, ipcRenderer, webUtils } = require("electron");
const p = {}; for (const k of ["arranca", "hace", "deshace", "descarta", "publica", "revierte", "historial", "otraCuenta", "refresca", "espera", "elige", "abre", "registro"]) p[k] = (...a) => ipcRenderer.invoke(k, ...a);
contextBridge.exposeInMainWorld("panel", { ...p, ruta: (f) => webUtils.getPathForFile(f), al: (c, f) => { if (["avance", "paso", "foco"].includes(c)) ipcRenderer.on(c, (_e, d) => f(d)); } });
