import React from "react";
import { current, mass, dissolved } from "./topicLogic";
const fmt = (n) => n.toFixed(2).replace(".", ",");
export default function Topics({ id, s, set }) {
  const patch = (p) => set({ ...s, ...p });
  function slider(k, title, max, step, unit) {
    return (
      <label className="topicSlide">
        {title} · {s[k]}
        {unit}
        <input
          type="range"
          min="0"
          max={max}
          step={step}
          value={s[k]}
          onChange={(e) => patch({ [k]: Number(e.target.value) })}
        />
      </label>
    );
  }
  function buttons(k, list) {
    return (
      <div className="qmedia">
        {list.map((a, i) => (
          <button
            key={a}
            aria-pressed={s[k] === i}
            onClick={() =>
              patch(k === "sample" ? { sample: i, guess: -1 } : { [k]: i })
            }
          >
            {a}
          </button>
        ))}
      </div>
    );
  }
  if (id === "isotopes")
    return (
      <>
        <p>
          ³⁵Cl мен ³⁷Cl үлестерін өзгертіңіз. Қай изотоп көбейгенде орташа масса
          өседі?
        </p>
        {slider("light", "³⁵Cl", 100, 0.01, "%")}
        <b>³⁷Cl · {fmt(100 - s.light)}%</b>
        <div className="qnote">
          <strong>Aᵣ ≈ {fmt(mass(s.light))}</strong>
          <p>
            34,96885 × {fmt(s.light)}% + 36,96590 × {fmt(100 - s.light)}%
          </p>
        </div>
        <button className="qact" onClick={() => patch({ light: 50 })}>
          Екі үлесті теңестіру
        </button>
        <p>
          Табиғи хлордың жуық үлгісіне оралу үшін «Қайталау» батырмасын басыңыз.
        </p>
      </>
    );
  if (id === "soluble") {
    const m = Math.min(60, dissolved[s.temp]);
    return (
      <>
        <p>
          100 г суға 60 г KNO₃ қосылды. Қай температурада кристалдар толық
          ериді?
        </p>
        {buttons("temp", ["20 °C", "30 °C", "40 °C", "50 °C"])}
        <div className="qnote">
          <strong>{fmt(m)} г еріді</strong>
          <p>Қатты қалдық · {fmt(60 - m)} г</p>
          <p>Ерігіштік шамамен {dissolved[s.temp]} г / 100 г су.</p>
        </div>
        <p>
          Ерітіндіні қайта салқындатыңыз. Артық тұз кристалл түрінде бөлінеді.
          Үлгі тепе-теңдік күйін көрсетеді.
        </p>
      </>
    );
  }
  if (id === "solar")
    return (
      <>
        <p>
          Жарық түсетін бұрышты және оның қарқындылығын өзгертіңіз. Ток күшін
          салыстырыңыз.
        </p>
        {slider("sun", "Жарық", 100, 10, "%")}
        {slider("angle", "Тік бағыттан ауытқу", 75, 15, "°")}
        <div className="qnote">
          <strong>{fmt(current(s))} мА</strong>
          <p>
            Кремний жарық энергиясын электр энергиясына түрлендіреді. Жуық
            үлгіде ток жарық қарқындылығы мен түсу бұрышының косинусына
            пропорционал.
          </p>
        </div>
      </>
    );
  if (id === "isomer")
    return (
      <>
        <p>
          Төрт көміртек атомының байланысу ретін салыстырыңыз. Қара шарлар —
          көміртек, ақ шарлар — сутек.
        </p>
        <button className="qact" onClick={() => patch({ branch: !s.branch })}>
          {s.branch ? "Түзу тізбекті көру" : "Тармақталған тізбекті көру"}
        </button>
        <button
          className="connection"
          onClick={() => patch({ atoms: !s.atoms })}
        >
          {s.atoms ? "Сутекті жасыру" : "Сутекті көрсету"}
        </button>
        <div className="qnote">
          <b>{s.branch ? "2-метилпропан" : "Бутан"}</b>
          <p>{s.branch ? "CH₃–CH(CH₃)–CH₃" : "CH₃–CH₂–CH₂–CH₃"}</p>Молекулалық
          формула екеуінде де C₄H₁₀.
        </div>
      </>
    );
  if (id === "rusting")
    return (
      <>
        <p>
          Бірдей үш шеге құрғақ ауада, суда және ас тұзы ерітіндісінде тұр.
          Уақытты алға жылжытыңыз.
        </p>
        {slider("day", "Бақылау", 7, 1, " күн")}
        <button
          className="qact"
          onClick={() => patch({ day: s.day === 7 ? 0 : s.day + 1 })}
        >
          {s.day === 7 ? "Бастапқы күй" : "Бір күн өткізу"}
        </button>
        <div className="qnote">
          {s.day
            ? "Темірдің таттануына су мен оттек қажет. Тұз ерітіндінің электрөткізгіштігін арттырып, коррозияны жылдамдатады."
            : "Үш шегенің де беті таза."}
        </div>
        <p>Тат дақтарының мөлшері шартты.</p>
      </>
    );
  if (id === "cleaning")
    return (
      <>
        <p>
          A — таза су, B — сабын ерітіндісі, C — сілтілі жуғыш ұнтақ ерітіндісі.
        </p>
        <button className="qact" onClick={() => patch({ test: !s.test })}>
          {s.test ? "Жаңа жолақтар алу" : "Жолақтарды батыру"}
        </button>
        {s.test && (
          <div className="qnote">
            A · pH 7 — жасыл
            <br />B · pH 9 — көк
            <br />C · pH 11 — күлгін
          </div>
        )}
        <p>
          Түстер мен pH мәндері осы оқу үлгілеріне тән. Өнімнің құрамы өзгерсе,
          көрсеткіші де өзгереді.
        </p>
      </>
    );
  return (
    <>
      <p>
        Үлгіні таңдаңыз. Жұтылу жолақтарына қарап, берілген үш заттың қайсысы
        екенін анықтаңыз.
      </p>
      {buttons("sample", ["A", "B", "C"])}
      <p>
        {
          [
            "3200–3600 см⁻¹ · кең жолақ",
            "1715 см⁻¹ · күшті жолақ",
            "2850–3000 см⁻¹ · C–H",
          ][s.sample]
        }
      </p>
      {["Этанол", "Ацетон", "Гексан"].map((t, i) => (
        <button
          className="connection"
          key={t}
          aria-pressed={s.guess === i}
          onClick={() => patch({ guess: i })}
        >
          {t}
        </button>
      ))}
      {s.guess >= 0 && (
        <div className="qnote">
          {s.guess === s.sample ? "Дұрыс. " : "Тағы салыстырыңыз. "}
          {
            [
              "Кең жолақ O–H байланысына тән.",
              "Күшті жолақ C=O тобына тән.",
              "O–H пен C=O жолақтары жоқ.",
            ][s.sample]
          }
        </div>
      )}
      <p>Оқу үшін ықшамдалған ИҚ спектрлері.</p>
    </>
  );
}
