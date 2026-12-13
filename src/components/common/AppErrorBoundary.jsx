import React from "react";

/* Бір бөлімде күтпеген қате болса, бүкіл сайт ақ бетке айналмас үшін — тек сол бөлімнің орнына
 * түсіндірме мен «Қайта көру» батырмасын көрсетеміз. Бүйір панель жұмыс істей береді. */
export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("QazChem бөлімінде қате:", error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="surface-panel" role="alert" style={{ maxWidth: "640px", margin: "40px auto", textAlign: "center" }}>
        <h2 style={{ fontSize: "1.3rem" }}>Бұл бөлім осы браузерде ашылмады</h2>
        <p style={{ marginTop: "8px" }}>
          Браузерді (Chrome, Edge, Firefox, Safari) немесе Android System WebView-ті жаңартып көріңіз. Басқа бөлімдерді жоғарғы
          мәзірден аша беруге болады.
        </p>
        <p className="chem-mono" style={{ marginTop: "10px", fontSize: "0.75rem", color: "var(--ink-muted)", wordBreak: "break-all" }}>
          {String(error?.message || error)}
        </p>
        <button type="button" className="btn-primary" style={{ marginTop: "14px" }} onClick={() => this.setState({ error: null })}>
          Қайта көру
        </button>
      </div>
    );
  }
}
