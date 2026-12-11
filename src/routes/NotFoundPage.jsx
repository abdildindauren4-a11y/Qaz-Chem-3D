import React from "react";
import { Link } from "wouter";
import { ROUTES } from "./routeTable.js";

export default function NotFoundPage() {
  return (
    <section className="surface-panel not-found" aria-labelledby="nf-title">
      <h1 id="nf-title">Бет табылмады</h1>
      <p>Сіз іздеген бет жоқ немесе оның мекенжайы өзгерген. Төмендегі бөлімдердің біріне өтіңіз.</p>
      <ul>
        {ROUTES.map((r) => (
          <li key={r.id}>
            <Link href={r.path}>{r.label}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
