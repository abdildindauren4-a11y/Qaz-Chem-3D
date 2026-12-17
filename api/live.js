import { randomBytes, randomInt } from "node:crypto";
import { networkInterfaces } from "node:os";

import {quiz} from "../src/q3/first/science.js";
import {quiz as zinc} from "../src/q3/metals/science.js";
import {quiz as carbon} from "../src/q3/carbon/science.js";
import {quiz as address} from "../src/q3/address/science.js";
import {quiz as halogen} from "../src/q3/halogen/science.js";
import {quiz as relay} from "../src/q3/relay/science.js";
import {quiz as detective} from "../src/q3/detective/science.js";
import {quiz as radii} from "../src/q3/radii/science.js";
import {quiz as chlorine} from "../src/q3/chlorine/science.js";
import {quiz as celllab} from "../src/q3/celllab/science.js";
import {quiz as oxidation} from "../src/q3/oxidation/science.js";
const packs = {
  oxidation,
  celllab,
  chlorine,
  radii,
  detective,
  relay,
  halogen,
  address,
  carbon,
  zinc,
  colour: quiz,
  demo: [
    [
      "Судың химиялық формуласы қандай?",
      ["H₂O₂", "H₂O", "O₂", "H₂"],
      1,
      "Су молекуласында екі сутек атомы мен бір оттек атомы бар.",
    ],
    [
      "Қай зат қоспаға жатады?",
      ["Ауа", "Таза темір", "Оттек", "Дистилденген су"],
      0,
      "Ауа негізінен азот пен оттектен тұрады.",
    ],
    [
      "Қышқыл ортада көк лакмус қандай түске өзгереді?",
      ["Жасыл", "Сары", "Көк", "Қызыл"],
      3,
      "Қышқыл ортада лакмус қызарады, сілтілік ортада көгереді.",
    ],
    [
      "Атомның реттік нөмірі нені көрсетеді?",
      [
        "Нейтрон санын",
        "Электрон қабаттарының санын",
        "Протон санын",
        "Массалық санын",
      ],
      2,
      "Ядродағы протон саны химиялық элементті анықтайды.",
    ],
    [
      "Қай құбылыс химиялық өзгеріске жатады?",
      ["Мұздың еруі", "Темірдің таттануы", "Судың булануы", "Шынының сынуы"],
      1,
      "Таттану кезінде темірден жаңа заттар түзіледі.",
    ],
  ],
};
const memory = new Map(),
  url = process.env.UPSTASH_REDIS_REST_URL,
  secret = process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(...args) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  const data = await response.json();
  if (!response.ok || data.error) throw Error("Redis");
  return data.result;
}
const token = () => randomBytes(18).toString("hex");
function requireState(valid, message = "Әрекет қолжетімсіз") {
  if (!valid) throw Object.assign(Error(message), { user: true });
}
async function update(b) {
  const create = b.action === "create";
  for (let attempt = 0; attempt < 16; attempt++) {
    const code = create ? String(randomInt(100000, 1000000)) : b.code;
    requireState(/^\d{6}$/.test(code), "Алты таңбалы кодты енгізіңіз");
    const key = "qc:live:" + code;
    const old = url ? await redis("GET", key) : memory.get(key);
    const now = Date.now();
    if (create && old) continue;
    const r = create
      ? {
          host: token(),
          phase: "lobby",
          index: 0,
          round: 0,
          pack: b.pack==="oxidation"?"oxidation":b.pack==="celllab"?"celllab":b.pack==="chlorine"?"chlorine":b.pack==="radii"?"radii":b.pack==="detective"?"detective":b.pack==="relay"?"relay":b.pack==="halogen"?"halogen":b.pack==="address"?"address":b.pack==="carbon"?"carbon":b.pack==="zinc"?"zinc":b.pack==="colour" ? "colour" : "demo",
          seconds: [15, 30, 45].includes(b.seconds) ? b.seconds : 30,
          players: [],
          expires: now + 7200000,
        }
      : JSON.parse(old || "null");
    requireState(r && r.expires > now, "Бөлме табылмады немесе жабылды");
    const questions = packs[r.pack];
    let auth = create ? r.host : b.token;
    const host = auth === r.host;
    let me = r.players.find((p) => p.id === auth);
    const ended = () => r.phase === "play" && now >= r.end;
    if (b.action === "join" && !me) {
      requireState(
        r.phase === "lobby" && r.players.length < 60,
        "Қабылдау аяқталды",
      );
      const name = String(b.name || "")
        .trim()
        .replace(/\s+/g, " ");
      requireState(
        /^[\p{L}\p{N} -]{1,18}$/u.test(name),
        "Есіміңізді 18 таңбаға дейін жазыңыз",
      );
      requireState(
        !r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()),
        "Бұл есім бос емес",
      );
      auth = token();
      me = { id: auth, name, points: 0, hits: 0 };
      r.players.push(me);
    }
    requireState(host || me, "Қайта қосылыңыз");
    if (b.action === "answer") {
      requireState(
        me &&
          r.phase === "play" &&
          !ended() &&
          b.round === r.round &&
          me.pick == null &&
          [0, 1, 2, 3].includes(b.pick),
        "Жауап қабылдау аяқталды",
      );
      me.pick = b.pick;
      me.gain =
        me.pick === questions[r.index][2]
          ? 700 +
            Math.round(300 * Math.min(1, (r.end - now) / (1000 * r.seconds)))
          : 0;
      me.points += me.gain;
      if (me.gain) me.hits++;
      if (r.players.every((p) => p.pick != null)) r.phase = "review";
    } else if (["next", "reset", "close"].includes(b.action)) {
      requireState(
        host &&
          b.round === r.round &&
          b.phase === (ended() ? "review" : r.phase),
        "Экран жаңарды. Қайталап көріңіз",
      );
      if (b.action === "close") {
        r.phase = "closed";
        r.players = [];
      } else if (b.action === "reset") {
        requireState(r.phase === "final");
        r.index = 0;
        r.phase = "lobby";
        r.players.forEach((p) => {
          p.points = p.hits = 0;
        });
      } else if (r.phase === "play") r.phase = "review";
      else {
        requireState(r.players.length && ["review", "lobby"].includes(b.phase));
        if (b.phase === "review") r.index++;
        if (r.index === questions.length) r.phase = "final";
        else {
          r.phase = "play";
          r.round++;
          r.end = now + r.seconds * 1000;
          r.players.forEach((p) => {
            delete p.pick;
            delete p.gain;
          });
        }
      }
    } else requireState(["join", "read", "create"].includes(b.action));
    if (b.action !== "read") {
      const raw = JSON.stringify(r);
      if (url) {
        // Atomic compare and set prevents simultaneous votes overwriting each other.
        if (
          !(await redis(
            "EVAL",
            "if (redis.call('get',KEYS[1]) or '')~=ARGV[1] then return 0 end redis.call('set',KEYS[1],ARGV[2],'EX',ARGV[3]) return 1",
            1,
            key,
            old || "",
            raw,
            r.phase === "closed" ? 2 : 7200,
          ))
        )
          continue;
      } else {
        if (r.phase === "closed") memory.delete(key);
        else memory.set(key, raw);
        if (create) {
          const timer = setTimeout(() => memory.delete(key), 7200000);
          timer.unref();
        }
      }
    }
    const phase = ended() ? "review" : r.phase;
    const [question, options, correct, why] = questions[r.index] || [];
    const list = r.players.map(({ name, points, hits }) =>
      phase === "final" ? { name, points, hits } : { name },
    );
    if (phase === "final")
      list.sort((a, b) => b.points - a.points || b.hits - a.hits);
    return {
      code,
      phase,
      seconds: r.seconds,
      round: r.round,
      token: auth,
      total: questions.length,
      index: r.index,
      players: list,
      ...(phase === "play" || phase === "review"
        ? {
            question,
            options,
            pick: me?.pick,
            remaining: Math.max(0, r.end - now),
            count: r.players.filter((p) => p.pick != null).length,
          }
        : {}),
      ...(phase === "review"
        ? {
            correct,
            why,
            gain: me?.gain,
            votes: options.map(
              (_, i) => r.players.filter((p) => p.pick === i).length,
            ),
          }
        : {}),
      ...(me
        ? { name: me.name, points: phase === "play" ? undefined : me.points }
        : {}),
      ...(host && !process.env.VERCEL
        ? {
            local: Object.values(networkInterfaces())
              .flat()
              .find((i) => i.family === "IPv4" && !i.internal)?.address,
          }
        : {}),
    };
  }
  throw Object.assign(Error("Бөлме бос емес, қайталап көріңіз"), {
    user: true,
  });
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  try {
    requireState(
      req.method === "POST" &&
        req.headers["content-type"]?.startsWith("application/json"),
    );
    requireState(
      !process.env.VERCEL || (url && secret),
      "Серверге Upstash Redis қосыңыз",
    );
    let b = req.body;
    if (!b) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        requireState(raw.length < 2048);
      }
      b = JSON.parse(raw);
    }
    res.end(JSON.stringify(await update(b)));
  } catch (e) {
    res.statusCode = e.user ? 400 : 503;
    res.end(
      JSON.stringify({
        error: e.user ? e.message : "Серверге қосылу мүмкін болмады",
      }),
    );
  }
}
