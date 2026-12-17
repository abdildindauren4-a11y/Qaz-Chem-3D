import React, { useRef, useState, useEffect } from "react";
import {
  Volume2,
  Eye,
  RotateCcw,
  QrCode,
  Check,
  ArrowRight,
} from "lucide-react";
import { records, metal, names } from "./science.js";
import { pop } from "./sound.js";
function Sound() {
  const ref = useRef(null),
    [caption, C] = useState("");
  return (
    <>
      <audio
        ref={ref}
        src={pop}
        preload="auto"
        onEnded={() => C("Қысқа «поп» естілді.")}
      />
      <button
        className="hear"
        onClick={() => {
          const a = ref.current;
          a.currentTime = 0;
          C("Дыбыс ойнатылуда");
          a.play().catch(() =>
            C("Дыбыс ашылмады. Мәтіндік белгісі — қысқа «поп»."),
          );
        }}
      >
        <Volume2 />
        Дыбысты тыңдау
      </button>
      <div role="status">{caption}</div>
    </>
  );
}
export function Identify({ next }) {
  const [open, O] = useState(false),
    [choice, P] = useState(-1);
  return (
    <section className="exam">
      <article>
        <small>№10 ЗЕРТХАНА　 /　 ДАЙЫН КӨРСЕТІЛІМ</small>
        <h2>Қандай газ бөлінді?</h2>
        <p>
          Мырыш бар колбадан жиналған газ туралы екі деректі зертте. Қажет
          болса, дыбысты қайта тыңда.
        </p>
        <div className="wavebox">
          <svg
            viewBox="0 0 440 90"
            role="img"
            aria-label="Синтезделген қысқа дыбыс белгісі"
          >
            {Array.from({ length: 108 }, (_, i) => {
              const h =
                2 +
                Math.abs(Math.sin(i * 93)) *
                  36 *
                  Math.exp(-Math.abs(i - 31) / (i < 31 ? 1 : 13));
              return (
                <path
                  key={i}
                  d={"M" + (i * 4 + 5) + " " + (45 - h) + "v" + h * 2}
                  stroke="#73ebd0"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <Sound />
        </div>
        <button
          className="observe"
          aria-expanded={open}
          onClick={() => O(!open)}
        >
          <Eye />
          {open ? "Белгіні жасыру" : "Бақылау белгісін ашу"}
        </button>
        {open && (
          <div className="notice">
            {records[0][1]} Бұл — дайын виртуалды көрініс. Дыбыс еліктеу арқылы
            жасалған.
          </div>
        )}
      </article>
      <aside>
        <small>ҚОРЫТЫНДЫ</small>
        <h2>Газды таңда</h2>
        {["O₂ · Оттек", "H₂ · Сутек", "CO₂ · Көмірқышқыл газы"].map((s, i) => (
          <button
            key={s}
            disabled={choice === 1}
            className={choice === i ? (i === 1 ? "right" : "wrong") : ""}
            onClick={() => P(i)}
          >
            {s}
          </button>
        ))}
        {choice >= 0 && (
          <div role="status" className="notice">
            {
              [
                "Оттек жануды қолдайды. Шоқтанған шыраны қайта тұтандырады. Тағы таңда.",
                "Дұрыс. Сутек ауадағы оттекпен әрекеттесіп, су түзеді. 2H₂ + O₂ → 2H₂O.",
                "Көмірқышқыл газы әк суын лайландырады. Тағы таңда.",
              ][choice]
            }
          </div>
        )}
        {choice === 1 && (
          <button className="primary" onClick={next}>
            Газдың ізі <ArrowRight />
          </button>
        )}
        <p>
          Сутек жанғыш. Газды өз бетіңше тұтатпа. Мұнда тек дайын жазба
          қолданылады.
        </p>
      </aside>
    </section>
  );
}
function shuffle() {
  const a = [0, 1, 2];
  for (let i = 2; i; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function Game({ solo }) {
  const [order, S] = useState(shuffle),
    [card, C] = useState(-1),
    [z, Z] = useState(-1),
    [locked, L] = useState(false);
  const score = Number(order[card] === 0) + Number(z === 0);
  return (
    <section className="exam">
      <article>
        <small>ГАЗДЫҢ ІЗІ　 /　 1-ҚАДАМ</small>
        <h2>Сутектің жазбасын тап</h2>
        <p>
          Үш жазбаның біреуін таңда. Келесі қадамда осы газды бөлген металды
          белгіле.
        </p>
        {order.map((id, i) => (
          <button
            className="clue"
            key={i}
            disabled={locked}
            aria-pressed={card === i}
            onClick={() => C(i)}
          >
            <b>{"АӘБ"[i]}</b>
            <span>
              {records[id][1]}
              {locked && <strong>{records[id][2]}</strong>}
            </span>
          </button>
        ))}
      </article>
      <aside>
        <small>2-ҚАДАМ　 /　 МЕТАЛЛ</small>
        <h2>Сутек қайдан шықты?</h2>
        <p>Қай үлгі сұйылтылған тұз қышқылымен әрекеттесіп, сутек бөледі?</p>
        <div className="pair">
          {metal.map((m, i) => (
            <button
              key={m}
              aria-pressed={z === i}
              disabled={locked}
              onClick={() => Z(i)}
            >
              <b>{m}</b>
              {names[i]}
            </button>
          ))}
        </div>
        {!locked ? (
          <button
            className="primary judge"
            disabled={z < 0 || card < 0}
            onClick={() => L(true)}
          >
            Жұпты тексеру
          </button>
        ) : (
          <>
            <div className="notice" role="status">
              <h2>{score} / 2 ұпай</h2>
              {order[card] === 0
                ? "Газды дұрыс таныдың."
                : "Сен таңдаған газ — " +
                  records[order[card]][2].toLowerCase() +
                  "."}{" "}
              Дұрыс жұп — «{"АӘБ"[order.indexOf(0)]}» және Zn. Мырыш сутекті
              ығыстырады, мыс ығыстырмайды.
            </div>
            <button
              onClick={() => {
                S(shuffle());
                C(-1);
                Z(-1);
                L(false);
              }}
            >
              <RotateCcw />
              Қайта ойнау
            </button>
          </>
        )}
        {!solo && (
          <a href="#live/zinc" className="primary">
            <QrCode />
            Сыныппен ойнау · 8 сұрақ
          </a>
        )}
      </aside>
    </section>
  );
}
