import { crc32 } from "./zip.js";
onmessage = async ({ data: { id, archivo } }) => {
  try {
    let crc = 0;
    for (let p = 0; p < archivo.size; p += 8388608) crc = crc32(new Uint8Array(await archivo.slice(p, p + 8388608).arrayBuffer()), crc);
    postMessage({ id, crc });
  } catch (e) { postMessage({ id, error: String(e) }); }
};
