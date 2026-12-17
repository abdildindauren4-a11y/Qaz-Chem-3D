import React from "react";
import { createRoot } from "react-dom/client";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/layout.css";
import "../styles/labUpgrade.css";
import "../styles/study.css";
import Studio from "./Studio";
const app = createRoot(document.getElementById("root"));
function show() {
  app.render(<Studio offline id={location.hash.split("/")[2] || "48"} />);
  scrollTo(0, 0);
}
addEventListener("hashchange", show);
show();
