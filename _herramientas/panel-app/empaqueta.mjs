import { packager } from "@electron/packager";
const [r] = await packager({ dir: ".", out: "dist", overwrite: true, platform: "win32", arch: "x64", electronVersion: "45.8.2", name: "Panel ramonvisions", executableName: "Panel ramonvisions", icon: "icono.ico", asar: true, prune: true, extraResource: ["rec/python", "rec/git"],
  ignore: [/^\/(dist|rec|node_modules|empaqueta\.mjs|instalador\.nsi|icono\.ico|package-lock\.json|README\.md)/], win32metadata: { CompanyName: "ramonvisions", FileDescription: "Panel ramonvisions", ProductName: "Panel ramonvisions", OriginalFilename: "Panel ramonvisions.exe", InternalName: "panel" }, appCopyright: "ramonvisions" });
console.log(r);
