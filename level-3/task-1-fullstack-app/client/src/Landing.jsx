import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import './site.css';

const GITHUB_URL = 'https://github.com/saima-cse/codveda-fullstack-internship';

const LINKS = [
  ['home', 'Home'],
  ['features', 'Features'],
  ['solutions', 'Solutions'],
  ['pricing', 'Pricing'],
  ['about', 'About'],
];

const FEATURES = [
  { icon: 'box', title: 'Inventory tracking', text: 'Keep every product, price and quantity in one place, with search, filters, sorting and pagination.' },
  { icon: 'alert', title: 'Stock management', text: 'Spot low and empty stock instantly and restock from a three-dot menu.' },
  { icon: 'dashboard', title: 'Analytics dashboard', text: 'KPI cards, a 7-day trend, a stock-health donut and category breakdowns at a glance.' },
  { icon: 'chart', title: 'Reports and export', text: 'See where your inventory value sits and export clean CSV files whenever you need them.' },
  { icon: 'activity', title: 'Audit trail', text: 'A timeline of who added, updated or deleted what, and when.' },
  { icon: 'lock', title: 'Role-based security', text: 'Admins manage data, users can only view. The server checks the role on every request.' },
];

const SOLUTIONS = [
  { icon: 'tag', title: 'Shops and retail', text: 'Keep shelves stocked and know what to reorder.', points: ['Low stock alerts', 'Category organisation', 'Quick CSV export'] },
  { icon: 'box', title: 'Warehouses and storerooms', text: 'Know exactly what you hold and what it is worth.', points: ['Inventory value reports', 'Stock by category', 'Full activity history'] },
  { icon: 'users', title: 'Small teams', text: 'Give everyone the right level of access.', points: ['Admin and user roles', 'Hashed passwords', 'Easy role changes'] },
];

const STEPS = [
  { t: 'Create an account', d: 'Sign up in a minute and log in securely.' },
  { t: 'Add categories and products', d: 'Admins organise stock into categories and add products.' },
  { t: 'Monitor stock health', d: 'Watch the dashboard for low and empty stock.' },
  { t: 'Act and report', d: 'Restock, review activity and export reports.' },
];

const PLANS = [
  { name: 'Free', price: '$0', per: 'forever', text: 'For trying things out.', points: ['Up to 100 products', 'Dashboard and reports', 'CSV export', 'Admin and user roles'], cta: 'Get started' },
  { name: 'Pro', price: '$19', per: 'per month', text: 'For growing teams.', points: ['Unlimited products', 'Full activity history', 'Priority email support', 'Everything in Free'], cta: 'Start free trial', featured: true },
  { name: 'Enterprise', price: 'Custom', per: '', text: 'For larger organisations.', points: ['Dedicated support', 'Custom integrations', 'Advanced security review', 'Everything in Pro'], cta: 'Contact us' },
];

const FAQ = [
  { q: 'Who can add or delete products?', a: 'Only admins. The server checks your role on every request, so hiding a button is not the only protection.' },
  { q: 'Is my password safe?', a: 'Yes. Passwords are hashed with bcrypt and never stored as plain text. Your login token lives in an HTTP-only cookie that JavaScript cannot read.' },
  { q: 'How do I become an admin?', a: 'New accounts start as Users. An existing admin can promote you from the Users page.' },
  { q: 'Can I export my data?', a: 'Yes. The Products page exports your current search and filter to CSV, and the Reports page exports more.' },
  { q: 'Are the prices on this page real?', a: 'No. The plans are demo content for this portfolio project.' },
];

const TECH = ['React', 'Node.js', 'Express', 'PostgreSQL', 'Sequelize', 'JWT'];

const LEGAL = {
  privacy: {
    title: 'Privacy Policy',
    text: 'This is a demo application built as a portfolio project. Account details you enter are stored in the project database only to make the demo work. Passwords are stored as bcrypt hashes. Please do not enter real personal or business data.',
  },
  terms: {
    title: 'Terms of Use',
    text: 'This website is a demo and is provided as is, without any warranty. Plans and prices shown are placeholders. Use it for learning and demonstration only.',
  },
};

const INDEX = [
  ...FEATURES.map((f) => ({ title: f.title, text: f.text, tag: 'Feature', target: 'features' })),
  ...SOLUTIONS.map((s) => ({ title: s.title, text: s.text, tag: 'Solution', target: 'solutions' })),
  ...STEPS.map((s) => ({ title: s.t, text: s.d, tag: 'How it works', target: 'how' })),
  ...PLANS.map((p) => ({ title: `${p.name} plan`, text: p.text, tag: 'Pricing', target: 'pricing' })),
  ...FAQ.map((f) => ({ title: f.q, text: f.a, tag: 'FAQ', target: 'faq' })),
];

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.lx-rv');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function CountUp({ to }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - start) / 1200);
          setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [to]);

  return <span ref={ref}>{n}</span>;
}

function PreviewScreen({ tab }) {
  if (tab === 'dashboard') {
    return (
      <div className="pv">
        <div className="pv-kpis">
          <div className="pk blue"><small>Total products</small><b>24</b><em>▲ 12%</em></div>
          <div className="pk green"><small>Stock value</small><b>$48.2k</b><em>▲ 8%</em></div>
          <div className="pk amber"><small>Low stock</small><b>5</b><em>Needs attention</em></div>
          <div className="pk pink"><small>Out of stock</small><b>2</b><em>Restock soon</em></div>
        </div>
        <div className="pv-bars">
          {[35, 55, 45, 80, 62, 92, 70].map((h, i) => (
            <span key={i} style={{ '--h': `${h}%`, '--i': i }} />
          ))}
        </div>
      </div>
    );
  }
  if (tab === 'products') {
    return (
      <div className="pv pv-table">
        {[['Laptop Pro 15', 'Electronics', '$1,250', '8', 'low'], ['Wireless Mouse', 'Electronics', '$25', '120', 'ok'], ['Office Chair', 'Furniture', '$180', '12', 'ok'], ['USB-C Hub', 'Electronics', '$35', '0', 'out']].map((r) => (
          <div className="pv-row" key={r[0]}>
            <span className="pv-thumb">{r[0][0]}</span>
            <strong>{r[0]}</strong>
            <span>{r[1]}</span>
            <span>{r[2]}</span>
            <em className={`mp ${r[4]}`}>{r[3]} units</em>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="pv pv-low">
      {[['Stapler', 7, 'low'], ['Wool Scarf', 3, 'low'], ['Football', 2, 'low'], ['USB-C Hub', 0, 'out']].map(([name, n, c]) => (
        <div className="pv-lrow" key={name}>
          <strong>{name}</strong>
          <div className="pv-prog"><i className={c} style={{ width: `${Math.max(5, n * 10)}%` }} /></div>
          <span>{n} of 10 minimum</span>
        </div>
      ))}
    </div>
  );
}

export default function Landing({ onLogin, onSignup }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('dashboard');
  const [legal, setLegal] = useState(null);
  useReveal();

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setLegal(null);
        setMenu(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? INDEX.filter((i) => `${i.title} ${i.text}`.toLowerCase().includes(s)) : INDEX.slice(0, 6);
    return list.slice(0, 8);
  }, [q]);

  function jump(target) {
    setSearchOpen(false);
    setMenu(false);
    setQ('');
    setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' }), 60);
  }

  return (
    <div className="lx">
      {/* ---------- Navbar ---------- */}
      <header className="lx-nav">
        <a className="lx-brand" href="#home">
          <span className="lx-logo">SI</span> Smart Inventory
        </a>
        <nav className="lx-links">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`}>{label}</a>
          ))}
        </nav>
        <div className="lx-actions">
          <button className="lx-search-btn" onClick={() => setSearchOpen(true)} aria-label="Search">
            <Icon name="search" size={17} /> <span>Search</span> <kbd>Ctrl K</kbd>
          </button>
          <button className="lx-btn ghost" onClick={onLogin}>Login</button>
          <button className="lx-btn primary" onClick={onSignup}>Get Started</button>
          <button className="lx-burger" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button>
        </div>
        {menu && (
          <div className="lx-mobile">
            {LINKS.map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>{label}</a>
            ))}
            <button className="lx-btn ghost" onClick={onLogin}>Login</button>
            <button className="lx-btn primary" onClick={onSignup}>Get Started</button>
          </div>
        )}
      </header>

      {/* ---------- Hero ---------- */}
      <section id="home" className="lx-hero">
        <div className="lx-hero-copy">
          <span className="lx-pill"><i /> Smart Inventory Management Platform</span>
          <h1 className="lx-h1">
            Take control of your inventory. <span className="lx-grad">Make smarter decisions.</span>
          </h1>
          <p className="lx-sub">
            Track products, catch low stock early and see who changed what, with secure,
            role-based access for your whole team.
          </p>
          <div className="lx-cta">
            <button className="lx-btn primary lg" onClick={onSignup}>Get started free →</button>
            <a className="lx-btn ghost lg" href="#preview">See the dashboard</a>
          </div>
          <ul className="lx-checks">
            <li>✓ Free to try</li>
            <li>✓ Role-based access</li>
            <li>✓ Secure by design</li>
          </ul>
        </div>

        <div className="lx-hero-art">
          <div className="lx-mock">
            <div className="lx-mock-top">
              <span className="lx-dots"><i /><i /><i /></span>
              <b>Inventory overview</b>
            </div>
            <div className="lx-mock-kpis">
              <div className="mk blue"><small>Products</small><b>24</b></div>
              <div className="mk green"><small>Units</small><b>880</b></div>
              <div className="mk pink"><small>Low stock</small><b>5</b></div>
            </div>
            <div className="lx-mock-bars">
              {[40, 65, 50, 85, 60, 95, 75].map((h, i) => (
                <span key={i} style={{ '--h': `${h}%`, '--i': i }} />
              ))}
            </div>
            <div className="lx-mock-list">
              <div><span>Wireless Mouse</span><em className="mp ok">120 in stock</em></div>
              <div><span>Stapler</span><em className="mp low">7 left</em></div>
              <div><span>USB-C Hub</span><em className="mp out">Out of stock</em></div>
            </div>
          </div>
          <div className="lx-float f1">＋ Admin added "Laptop Pro 15"</div>
          <div className="lx-float f2">⚠ Stapler is low on stock</div>
        </div>
      </section>

      {/* ---------- Built with ---------- */}
      <section className="lx-tech">
        <span>Built with modern technology</span>
        <div>
          {TECH.map((t) => <em key={t}>{t}</em>)}
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="lx-sec">
        <div className="lx-eyebrow lx-rv">Features</div>
        <h2 className="lx-h2 lx-rv" style={{ '--d': '80ms' }}>Everything you need to run your stock.</h2>
        <p className="lx-lead lx-rv" style={{ '--d': '160ms' }}>
          Clear dashboards, safe access and a full history of every change.
        </p>
        <div className="lx-grid3">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="lx-card lx-rv" style={{ '--d': `${(i % 3) * 110}ms` }}>
              <div className="lx-ico"><Icon name={f.icon} size={24} /></div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Solutions ---------- */}
      <section id="solutions" className="lx-sec alt">
        <div className="lx-eyebrow lx-rv">Solutions</div>
        <h2 className="lx-h2 lx-rv" style={{ '--d': '80ms' }}>Made for the way you work.</h2>
        <p className="lx-lead lx-rv" style={{ '--d': '160ms' }}>
          Whether you run a shop, a storeroom or a small team, the same tools fit.
        </p>
        <div className="lx-grid3">
          {SOLUTIONS.map((s, i) => (
            <div key={s.title} className="lx-card sol lx-rv" style={{ '--d': `${i * 110}ms` }}>
              <div className="lx-ico"><Icon name={s.icon} size={24} /></div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className="lx-sec">
        <div className="lx-eyebrow lx-rv">How it works</div>
        <h2 className="lx-h2 lx-rv" style={{ '--d': '80ms' }}>Up and running in four steps.</h2>
        <div className="lx-steps">
          {STEPS.map((s, i) => (
            <div key={s.t} className="lx-step lx-rv" style={{ '--d': `${i * 110}ms` }}>
              <div className="lx-step-n">{i + 1}</div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Dashboard preview ---------- */}
      <section id="preview" className="lx-sec dark">
        <div className="lx-eyebrow lx-rv light">Dashboard preview</div>
        <h2 className="lx-h2 lx-rv" style={{ '--d': '80ms' }}>See your whole inventory at a glance.</h2>
        <p className="lx-lead lx-rv" style={{ '--d': '160ms' }}>
          A clean, dark workspace built for daily use. Preview with sample data.
        </p>
        <div className="lx-window lx-rv">
          <div className="lx-tabs">
            {[['dashboard', 'Dashboard'], ['products', 'Products'], ['low', 'Low stock']].map(([id, label]) => (
              <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
          <PreviewScreen key={tab} tab={tab} />
        </div>
      </section>

      {/* ---------- Numbers ---------- */}
      <section className="lx-band">
        <div className="lx-rv"><b><CountUp to={8} /></b><span>pages to run your inventory</span></div>
        <div className="lx-rv" style={{ '--d': '100ms' }}><b><CountUp to={2} /></b><span>roles with different permissions</span></div>
        <div className="lx-rv" style={{ '--d': '200ms' }}><b><CountUp to={1} /></b><span>click to export CSV</span></div>
        <div className="lx-rv" style={{ '--d': '300ms' }}><b>JWT</b><span>secured sessions</span></div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section id="pricing" className="lx-sec">
        <div className="lx-eyebrow lx-rv">Pricing</div>
        <h2 className="lx-h2 lx-rv" style={{ '--d': '80ms' }}>Simple plans for every team.</h2>
        <p className="lx-lead lx-rv" style={{ '--d': '160ms' }}>Demo pricing for this portfolio project.</p>
        <div className="lx-grid3 plans">
          {PLANS.map((p, i) => (
            <div key={p.name} className={`lx-plan lx-rv ${p.featured ? 'feat' : ''}`} style={{ '--d': `${i * 110}ms` }}>
              {p.featured && <span className="lx-badge">Most popular</span>}
              <h3>{p.name}</h3>
              <p className="lx-ptxt">{p.text}</p>
              <div className="lx-price">{p.price} <small>{p.per}</small></div>
              <ul>{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
              <button
                className={`lx-btn ${p.featured ? 'primary' : 'ghost'} full`}
                onClick={p.name === 'Enterprise' ? () => jump('contact') : onSignup}
              >
                {p.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- About ---------- */}
      <section id="about" className="lx-sec alt">
        <div className="lx-about">
          <div className="lx-rv">
            <div className="lx-eyebrow left">About</div>
            <h2 className="lx-h2 left">A complete full-stack project.</h2>
            <p className="lx-aboutp">
              Smart Inventory is a full-stack web application built with React, Express and
              PostgreSQL. It covers secure authentication with bcrypt and JWT, role-based access,
              relational data with Sequelize, and a modern dashboard.
            </p>
            <a className="lx-btn primary" href={GITHUB_URL} target="_blank" rel="noreferrer">View on GitHub</a>
          </div>
          <div className="lx-chips lx-rv" style={{ '--d': '120ms' }}>
            {TECH.map((t) => <span key={t}>{t}</span>)}
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="lx-sec">
        <div className="lx-eyebrow lx-rv">FAQ</div>
        <h2 className="lx-h2 lx-rv" style={{ '--d': '80ms' }}>Questions, answered.</h2>
        <div className="lx-faq">
          {FAQ.map((f, i) => (
            <details key={f.q} className="lx-rv" style={{ '--d': `${i * 70}ms` }}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="lx-final">
        <h2 className="lx-h2 lx-rv">Ready to take control of your stock?</h2>
        <p className="lx-rv" style={{ '--d': '80ms' }}>Create your account in a minute.</p>
        <div className="lx-rv" style={{ '--d': '160ms' }}>
          <button className="lx-btn white lg" onClick={onSignup}>Get started free →</button>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer id="contact" className="lx-footer">
        <div className="lx-fcols">
          <div>
            <div className="lx-brand light"><span className="lx-logo">SI</span> Smart Inventory</div>
            <p className="lx-ftag">Take control of your inventory. Make smarter decisions.</p>
          </div>
          <div>
            <h4>Product</h4>
            <a href="#features">Features</a>
            <a href="#solutions">Solutions</a>
            <a href="#pricing">Pricing</a>
          </div>
          <div>
            <h4>Company</h4>
            <a href="#about">About</a>
            <a href="#faq">FAQ</a>
            <a href="mailto:hello@smartinventory.example">hello@smartinventory.example</a>
          </div>
          <div>
            <h4>Legal</h4>
            <button onClick={() => setLegal('privacy')}>Privacy Policy</button>
            <button onClick={() => setLegal('terms')}>Terms of Use</button>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        <div className="lx-fbottom">Built with React, Express, PostgreSQL and JWT</div>
      </footer>

      {/* ---------- Search ---------- */}
      {searchOpen && (
        <div className="lx-ov" onClick={() => setSearchOpen(false)}>
          <div className="lx-sx" onClick={(e) => e.stopPropagation()}>
            <div className="lx-sx-in">
              <Icon name="search" />
              <input autoFocus placeholder="Search features, plans, FAQ..." value={q} onChange={(e) => setQ(e.target.value)} />
              <kbd>Esc</kbd>
            </div>
            <div className="lx-sx-list">
              {results.length === 0 ? (
                <p className="lx-sx-empty">No results for "{q}"</p>
              ) : (
                results.map((r) => (
                  <button key={r.tag + r.title} className="lx-sx-item" onClick={() => jump(r.target)}>
                    <span className="lx-sx-tag">{r.tag}</span>
                    <span><strong>{r.title}</strong><small>{r.text}</small></span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- Legal popup ---------- */}
      {legal && (
        <div className="lx-ov" onClick={() => setLegal(null)}>
          <div className="lx-legal" onClick={(e) => e.stopPropagation()}>
            <h3>{LEGAL[legal].title}</h3>
            <p>{LEGAL[legal].text}</p>
            <button className="lx-btn primary" onClick={() => setLegal(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}