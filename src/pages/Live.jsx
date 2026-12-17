import {useEffectEvent} from "react";
import React, { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import {
  ArrowRight,
  Maximize,
  Users,
  Check,
  Clock,
  ChevronLeft,
  Trophy,
  ScanLine,
} from "lucide-react";
import "../styles/live.css";
const letters = ["A", "B", "C", "D"];
function Orb() {
  return (
    <svg className="orb" viewBox="0 0 400 340" aria-hidden="true">
      <defs>
        {["#00ae97", "#ff9843", "#2867d6"].map((c, i) => (
          <radialGradient key={i} id={"ball" + i} cx=".32" cy=".26" r=".77">
            <stop stopColor="#fff" />
            <stop offset=".22" stopColor={c} />
            <stop offset=".75" stopColor={c} />
            <stop offset="1" stopColor={["#006660", "#cd5015", "#153e90"][i]} />
          </radialGradient>
        ))}
      </defs>
      <g transform="translate(201 171)">
        {[0, 60, 120].map((n, i) => (
          <g key={i} transform={"rotate(" + n + ")"}>
            <ellipse
              rx="184"
              ry="72"
              fill="none"
              stroke="#097e79"
              strokeWidth="3"
              opacity=".45"
            />
            <circle
              cx={i === 1 ? -155 : 155}
              cy={i === 0 ? -39 : 39}
              r="21"
              fill={"url(#ball" + i + ")"}
            />
          </g>
        ))}
        <circle r="59" fill="url(#ball0)" />
      </g>
    </svg>
  );
}
export default function Live({ code }) {
  const pack=["colour","zinc","carbon","oxidation","celllab","chlorine","radii","detective","relay","halogen","address"].includes(code)?code:"demo";
  const colour=pack!=="demo";
  if(colour)code=undefined;
  const host = !code,
    key = "qc-room-" + (colour?pack:code || "host");
  const [s, set] = useState(null),
    [seconds, duration] = useState(30),
    [name, rename] = useState(""),
    [pin, setPin] = useState(""),
    [qr, setQR] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [left, tick] = useState(0);
  const auth = useRef(JSON.parse(sessionStorage.getItem(key) || "null")),
    seq = useRef(0),
    pending = useRef(false);
  async function send(action, extra = {}) {
    const read = action === "read";
    if (pending.current) return;
    const id = ++seq.current;
    if (!read) {
      pending.current = true;
      wait(true);
      warn("");
    }
    try {
      const response = await fetch("/api/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          seconds,
          name,
          ...auth.current,
          round: s?.round,
          phase: s?.phase,
          action,
          ...extra,
        }),
        signal: AbortSignal.timeout(7500),
      });
      const v = await response.json();
      if (seq.current !== id) return;
      if (v.error) {
        if (read && response.status === 400) {
          sessionStorage.removeItem(key);
          auth.current = null;
          set(null);
        }
        warn(v.error);
        return;
      }
      if (v.phase === "closed") {
        sessionStorage.removeItem(key);
        auth.current = null;
        set(null);
        return;
      }
      auth.current = { code: v.code, token: v.token };
      sessionStorage.setItem(key, JSON.stringify(auth.current));
      set({ ...v, until: Date.now() + v.remaining });
      tick(Math.ceil(v.remaining / 1000));
      if (read) warn("");
    } catch {
      if (id === seq.current)
        warn("Байланысты тексеріңіз. Сервер жауап бермеді.");
    } finally {
      if (!read) {
        pending.current = false;
        wait(false);
      }
    }
  }
  const readRoom = useEffectEvent(() => send("read"));
  useEffect(() => {
    let open = true,
      t;
    async function poll() {
      if (auth.current) await readRoom();
      if (open) t = setTimeout(poll, 1100);
    }
    poll();
    return () => {
      open = false;
      clearTimeout(t);
    };
  }, []);
  useEffect(() => {
    if (s?.phase !== "play") return;
    const t = setInterval(
      () => tick(Math.max(0, Math.ceil((s.until - Date.now()) / 1000))),
      150,
    );
    return () => clearInterval(t);
  }, [s?.until, s?.phase]);
  const link = new URL(location.href);
  if (["localhost", "127.0.0.1"].includes(link.hostname) && s?.local)
    link.hostname = s.local;
  link.hash = "live/" + s?.code;
  const href = link.href;
  useEffect(() => {
    if (host && s?.code)
      QRCode.toDataURL(href, {
        width: 600,
        margin: 4,
        color: { dark: "#102c40" },
      }).then(setQR);
  }, [href, host, s?.code]);
  const lobby = s?.phase === "lobby",
    final = s?.phase === "final",
    review = s?.phase === "review";
  const next = (label, disabled = false) => (
    <button
      className="go"
      disabled={busy || disabled}
      onClick={() => send("next")}
    >
      {label}
      <ArrowRight />
    </button>
  );
  return (
    <div className={"arena " + (host ? "board" : "phone")}>
      <main>
        <header>
          <div>
            <img src="/qaz.svg" width="39" alt="" /> QazChem <small>LIVE</small>
          </div>
          {host ? (
            <div>
              {s && (
                <button
                  className="quiet"
                  onClick={() =>
                    document.fullscreenElement
                      ? document.exitFullscreen()
                      : document.documentElement.requestFullscreen?.()
                  }
                  aria-label="Толық экран"
                >
                  <Maximize />
                </button>
              )}
              {s ? (
                <button
                  className="quiet"
                  onClick={() =>
                    confirm("Барлық қатысушы үшін бөлмені жабасыз ба?") &&
                    send("close")
                  }
                >
                  Бөлмені жабу
                </button>
              ) : (
                <a href="#games">
                  <ChevronLeft />
                  Ойындар
                </a>
              )}
            </div>
          ) : (
            <b>{s?.name || code}</b>
          )}
        </header>
        {error && <p role="alert">{error}</p>}
        {!s && host && (
          <section className="intro">
            <div>
              <small>ХИМИЯ &nbsp; / &nbsp; {colour?8:5} СҰРАҚ</small>
              <h1>
                {pack==="address"?"Атомның мекенжайы":pack==="halogen"?"Топ бойымен":pack==="relay"?"Электрон эстафетасы":pack==="detective"?"Спектр детективі":pack==="radii"?"Бағытты тап":pack==="chlorine"?"Жоғалған электрон":pack==="celllab"?"Тізбектегі ақау":pack==="oxidation"?"Екі қадам":pack==="carbon"?"Көмірқышқыл газы":pack==="zinc"?"Газдың ізі":colour?"Түс құпиясы":"Сынып викторинасы"}
              </h1>
              <p>
                Оқушылар телефоннан жауап береді.
                <br />
                Нәтижені тақтадан бірге талдаңыз.
              </p>
              <h3>Әр сұраққа берілетін уақыт</h3>
              <div className="times">
                {[15, 30, 45].map((n) => (
                  <button
                    key={n}
                    aria-pressed={n === seconds}
                    onClick={() => duration(n)}
                  >
                    {n} сек
                  </button>
                ))}
              </div>
              <button
                className="go"
                disabled={busy}
                onClick={() => send("create",{pack})}
              >
                Бөлме ашу <ArrowRight />
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  location.hash = "live/" + pin;
                }}
              >
                <input
                  placeholder="Ойын коды"
                  aria-label="Ойын коды"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                />
                <button>Қосылу</button>
              </form>
            </div>
            <Orb />
          </section>
        )}
        {!host && !s && (
          <section>
            <h2>Ойынға қосылу</h2>
            <p>Бөлме · {code}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send("join");
              }}
            >
              <input
                value={name}
                required
                maxLength={18}
                onChange={(e) => rename(e.target.value)}
                placeholder="Есіміңіз"
                aria-label="Есіміңіз"
              />
              <button className="go" disabled={busy || !name.trim()}>
                Қосылу <ArrowRight />
              </button>
            </form>
          </section>
        )}
        {lobby && host && (
          <div className="waiting">
            <section className="scan">
              <h2>
                <ScanLine /> QR кодты сканерле
              </h2>
              <a href={href} target="_blank" rel="noreferrer">
                <img src={qr || undefined} alt="Ойынға қосылу" />
              </a>
              <p>{link.host}/#live</p>
              <strong>
                {s.code.slice(0, 3)} {s.code.slice(3)}
              </strong>
            </section>
            <section className="roster">
              <h2>
                <Users /> Қатысушылар · {s.players.length}
              </h2>
              <div className="people">
                {s.players.length ? (
                  s.players.map((p) => <b key={p.name}>{p.name}</b>)
                ) : (
                  <p>Оқушылардың қосылуын күтеміз…</p>
                )}
              </div>
              <p>
                {s.total} сұрақ &nbsp; · &nbsp; {s.seconds} сек &nbsp; · &nbsp;
                1 000 ұпайға дейін
              </p>
              {next("Ойынды бастау", !s.players.length)}
            </section>
          </div>
        )}
        {lobby && !host && (
          <section>
            <Orb />
            <h2>Қосылдыңыз!</h2>
            <p>Мұғалім ойынды бастағанда сұрақ осы жерде ашылады.</p>
          </section>
        )}
        {s && !lobby && !final && (
          <section className="round">
            <div className="status">
              <b>
                Сұрақ {s.index + 1} / {s.total}
              </b>
              {host && (
                <b>
                  <Users />
                  {s.count} / {s.players.length}
                </b>
              )}
              <b>
                <Clock />
                {review ? "Нәтиже" : left + " с"}
              </b>
            </div>
            <div className="track">
              <div
                style={{
                  width: (review ? 100 : (100 * left) / s.seconds) + "%",
                }}
              />
            </div>
            <h2>{s.question}</h2>
            <div className="choices">
              {s.options.map((a, i) => (
                <button
                  className={
                    "opt o" +
                    i +
                    (review
                      ? i === s.correct
                        ? " right"
                        : " fade"
                      : s.pick === i
                        ? " chosen"
                        : s.pick != null
                          ? " fade"
                          : "")
                  }
                  key={i}
                  disabled={busy || host || review || !left || s.pick != null}
                  onClick={() => send("answer", { pick: i })}
                >
                  <strong>{letters[i]}</strong>
                  {a}
                  {review && (
                    <em>
                      {host ? s.votes[i] + " жауап" : s.pick === i ? "Сіз" : ""}
                    </em>
                  )}
                  {(review ? i === s.correct : s.pick === i) && <Check />}
                </button>
              ))}
            </div>
            {review ? (
              <>
                <div className="explain">
                  <b>
                    {host
                      ? "Дұрыс жауап · " + letters[s.correct]
                      : s.pick == null
                        ? "Уақыт бітті"
                        : s.gain
                          ? "Дұрыс! +" + s.gain + " ұпай"
                          : "Дұрыс жауап · " + letters[s.correct]}
                  </b>
                  <p>{s.why}</p>
                </div>
                {host ? (
                  next(s.index + 1 === s.total ? "Қорытынды" : "Келесі сұрақ")
                ) : (
                  <p>Жалпы ұпай · {s.points}</p>
                )}
              </>
            ) : host ? (
              next("Жауаптарды ашу")
            ) : (
              <p aria-live="polite">
                {s.pick != null ? "Жауап қабылданды" : "Бір жауапты таңдаңыз"}
              </p>
            )}
          </section>
        )}
        {final && (
          <section className="end">
            <Trophy size={52} />
            <h2>Ойын қорытындысы</h2>
            {s.players.map((p) => (
              <div className="rank" key={p.name}>
                <strong>
                  {s.players.findIndex(
                    (v) => v.points === p.points && v.hits === p.hits,
                  ) + 1}
                </strong>
                <b>{p.name}</b>
                <span>
                  {p.hits}/{s.total}
                </span>
                <b>{p.points}</b>
              </div>
            ))}
            {host ? (
              <button
                className="go"
                disabled={busy}
                onClick={() => send("reset")}
              >
                Қайта ойнау
              </button>
            ) : (
              <p>Сіздің ұпайыңыз · {s.points}</p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
