import { build } from "vite";
import assert from "node:assert/strict";
const out = await build({
  configFile: false,
  publicDir: false,
  build: {
    lib: { entry: "src/studio/structure.jsx", formats: ["es"] },
    write: false,
    minify: false,
  },
});
const { model, structures } = await import(
  "data:text/javascript;base64," +
    Buffer.from(
      [out].flat()[0].output.find((x) => x.type === "chunk").code,
    ).toString("base64")
);
let count = 0;
for (let p of Object.keys(structures).map(Number)) {
  structures[p][1].forEach((_, i) => {
    const { a, b } = model(p, i, 3);
    assert(a.every((x) => x.r.every(Number.isFinite)));
    assert(b.every(([j, k]) => a[j] && a[k]));
    if ([20, 35, 53, 54, 65, 66].includes(p))
      a.forEach(({ k }, j) => {
        if (k === "e") return;
        const val = b.reduce(
          (n, [from, to, m]) => n + (j === from || j === to ? m : 0),
          0,
        );
        assert.equal(
          val,
          { C: 4, N: p === 66 && i ? 4 : 3, O: 2, Cl: 1, H: 1 }[k],
        );
      });
    count++;
  });
}
console.log(count, "structures checked");
