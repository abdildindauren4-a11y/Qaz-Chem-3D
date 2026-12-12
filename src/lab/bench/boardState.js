// Тақта күйі: үстелдің толық күйін URL-дің # бөлігіне жазу/оқу (мұғалім сабақты жаңартса не
// сілтемені басқа тақтаға жіберсе, тәжірибе сол жерден жалғасады). Сервер қажет емес.

export const HASH_KEY = "kuy";

const toB64url = (bytes) => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64url = (s) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

export function encodeBoard(state) {
  return toB64url(new TextEncoder().encode(JSON.stringify(state)));
}

export function decodeBoard(text) {
  try {
    return JSON.parse(new TextDecoder().decode(fromB64url(text)));
  } catch {
    return null;
  }
}

// "#kuy=..." → күй объектісі (немесе null)
export function readBoardHash(hash) {
  const m = /(?:^#|&)kuy=([A-Za-z0-9_-]+)/.exec(hash || "");
  return m ? decodeBoard(m[1]) : null;
}

export const boardHash = (state) => `#${HASH_KEY}=${encodeBoard(state)}`;
