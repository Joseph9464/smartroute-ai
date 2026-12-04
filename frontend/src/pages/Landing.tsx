import { ArrowDown, ArrowRight, BrainCircuit, Boxes, Network, Route } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Wordmark() {
  return <Link to="/" className="wordmark"><span className="brand-icon"><Network size={20} aria-hidden="true" /></span>Opti<span>Lab</span></Link>;
}

const applications = [
  { title: 'Logistics optimization', text: 'Plan vehicle routes and delivery sequences around real fleet and capacity constraints.', icon: Route },
  { title: 'Resource allocation', text: 'Match limited capacity to competing needs using models that make trade-offs explicit.', icon: Boxes },
  { title: 'Artificial intelligence', text: 'Use predictions as inputs to decision models, then measure how they affect the plan.', icon: BrainCircuit },
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <div className="container header-content">
          <Wordmark />
          <nav aria-label="Main navigation">
            <a href="#mission">Mission</a>
            <a href="#applications">Applications</a>
            <a href="#vision">Vision</a>
          </nav>
          <Link className="button header-demo" to="/dashboard">Launch Demo <ArrowRight size={16} /></Link>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="hero">
          <div className="container hero-layout">
            <div className="hero-copy">
              <p className="eyebrow"><span /> Mathematics. Intelligence. Impact.</p>
              <h1>Turning mathematical intelligence into <em>real-world impact</em></h1>
              <p>OptiLab builds decision tools for teams that need to plan under constraints. SmartRoute AI starts with a practical question: how should a fleet serve its next set of deliveries?</p>
              <div className="hero-actions">
                <Link className="button primary" to="/dashboard">Launch Demo <ArrowRight size={18} /></Link>
                <a className="text-link" href="#product">Explore SmartRoute AI <ArrowDown size={16} /></a>
              </div>
            </div>
            <figure className="hero-figure">
              <div className="figure-heading"><span><Route size={16} /> ROUTE NETWORK</span><span>CONCEPT DIAGRAM</span></div>
              <svg viewBox="0 0 480 365" role="img" aria-label="Illustration of three vehicle routes connecting a depot to multiple stops">
                <defs>
                  <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#28465b" strokeWidth="1" /></pattern>
                </defs>
                <rect width="480" height="365" fill="url(#grid)" />
                <g fill="none" stroke="#35556a" strokeWidth="1" strokeDasharray="4 7">
                  <circle cx="238" cy="191" r="73" /><circle cx="238" cy="191" r="139" />
                  <path d="M238 0V365M0 191H480" />
                </g>
                <g strokeLinejoin="round" strokeWidth="2.5">
                  <path d="M238 191 152 249 82 216 111 126 186 95Z" fill="#40e2cc" fillOpacity=".08" stroke="#54e9d3" />
                  <path d="M238 191 288 98 363 67 417 132 359 199Z" fill="#75a9ff" fillOpacity=".09" stroke="#84aeff" />
                  <path d="M238 191 275 254 378 235 355 302 253 327 178 297Z" fill="#b9a2ff" fillOpacity=".08" stroke="#baa7ff" />
                </g>
                <g stroke="#0f2438" strokeWidth="3">
                  {[[152,249],[82,216],[111,126],[186,95]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="6" fill="#54e9d3" />)}
                  {[[288,98],[363,67],[417,132],[359,199]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="6" fill="#84aeff" />)}
                  {[[275,254],[378,235],[355,302],[253,327],[178,297]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="6" fill="#baa7ff" />)}
                  <rect x="229" y="182" width="18" height="18" rx="3" fill="white" />
                </g>
                <text x="252" y="183" fill="#e1edf7" fontSize="12" fontFamily="monospace">DEPOT</text>
              </svg>
              <figcaption><span><i /> Delivery stops</span><span><i /> Shared depot</span></figcaption>
            </figure>
          </div>
        </section>

        <section id="mission" className="container section mission">
          <div><p className="eyebrow">Our mission</p><h2>Make better decisions under real constraints.</h2></div>
          <p>OptiLab turns research in mathematical optimization and AI into software that teams can use and evaluate. Each tool makes its inputs, constraints and outcomes visible so the people using it can judge whether a plan fits their operation.</p>
        </section>
        <section id="applications" className="applications section">
          <div className="container">
            <p className="eyebrow">Applications</p>
            <h2>Where we apply the science</h2>
            <div className="application-grid">
              {applications.map(({ title, text, icon: Icon }) => (
                <article key={title}><span className="application-icon"><Icon size={24} aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p></article>
              ))}
            </div>
          </div>
        </section>
        <section id="product" className="container section">
          <div className="product-panel">
            <div><p className="eyebrow">The first OptiLab product</p><h2>SmartRoute AI</h2><p>Configure a fleet, solve a capacitated routing problem and compare the resulting plan against a nearest-neighbor baseline.</p></div>
            <Link to="/dashboard" className="button primary">Launch Demo <ArrowRight size={18} /></Link>
          </div>
        </section>
        <section id="vision" className="container section mission vision">
          <div><p className="eyebrow">Our vision</p><h2>Give operations teams a clearer basis for decisions.</h2></div>
          <p>We start with fleet routing. Our next areas of exploration are benchmark datasets, richer operating constraints and resource allocation. These are future directions for OptiLab.</p>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="container footer-content"><Wordmark /><p>Mathematics. Intelligence. Impact.</p><span>Innovation &amp; Digital Solutions</span></div>
      </footer>
    </div>
  );
}
