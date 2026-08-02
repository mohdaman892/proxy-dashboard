import { useState, useEffect } from 'react';

const API = 'http://localhost:8080';

const TYPE_COLORS = {
  spring: { bg: 'from-green-500/20 to-emerald-500/10', badge: 'bg-green-500/20 text-green-300', icon: '☕' },
  fastapi: { bg: 'from-teal-500/20 to-cyan-500/10', badge: 'bg-teal-500/20 text-teal-300', icon: '🐍' },
  graphql: { bg: 'from-pink-500/20 to-fuchsia-500/10', badge: 'bg-pink-500/20 text-pink-300', icon: '◈' },
};

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  return (
    <button onClick={copy} className="ml-1.5 text-gray-500 hover:text-white transition" title="Copy">
      {copied ? <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
               : <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>}
    </button>
  );
}

export default function App() {
  const [services, setServices] = useState([]);
  const [health, setHealth] = useState({});
  const [search, setSearch] = useState('');

  // Load service registry (now includes gateway_urls)
  useEffect(() => {
    fetch(`${API}/services`).then(r => r.json()).then(setServices).catch(console.error);
  }, []);

  // Poll health every 5 seconds
  useEffect(() => {
    if (!services.length) return;
    const check = () => {
      services.forEach(svc => {
        const t0 = Date.now();
        fetch(`${API}/services/${svc.id}/health`)
          .then(r => r.json())
          .then(d => setHealth(p => ({ ...p, [svc.id]: { ...d, latency: d.latency ?? (Date.now() - t0) } })))
          .catch(() => setHealth(p => ({ ...p, [svc.id]: { status: 'unhealthy', latency: -1 } })));
      });
    };
    check();
    const id = setInterval(check, 5000);
    return () => clearInterval(id);
  }, [services]);

  const filtered = services.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.type.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-sans">
      {/* ───── Header ───── */}
      <header className="sticky top-0 z-50 backdrop-blur-2xl bg-[#0a0a0f]/80 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-xl shadow-lg shadow-violet-500/25">⚡</div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Service Gateway</h1>
              <p className="text-[11px] text-gray-500 font-medium tracking-wide uppercase">Envoy Proxy Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search services…" className="w-64 pl-10 pr-4 py-2 text-sm bg-white/[0.04] border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-transparent transition" />
            </div>
            <a href="http://localhost:9901" target="_blank" rel="noreferrer" className="text-xs px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-gray-400 hover:text-white hover:border-white/20 transition">Envoy Admin ↗</a>
          </div>
        </div>
      </header>

      {/* ───── Gateway Info Banner ───── */}
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-violet-500/[0.07] border border-violet-500/20">
          <span className="text-violet-400 text-sm">🔗</span>
          <p className="text-sm text-gray-300">
            <span className="text-violet-400 font-semibold">Single Gateway:</span>
            <code className="ml-2 px-2 py-0.5 rounded bg-white/[0.06] font-mono text-xs text-violet-300">{API}</code>
            <CopyBtn text={API} />
            <span className="ml-3 text-gray-500">— all services are accessed through this URL. Backend hosts are hidden.</span>
          </p>
        </div>
      </div>

      {/* ───── Stats Bar ───── */}
      <div className="max-w-7xl mx-auto px-6 pt-5 pb-2">
        <div className="flex gap-4">
          {[
            { label: 'Total Services', value: services.length, color: 'text-white' },
            { label: 'Healthy', value: Object.values(health).filter(h => h.status === 'healthy').length, color: 'text-emerald-400' },
            { label: 'Unhealthy', value: Object.values(health).filter(h => h.status && h.status !== 'healthy').length, color: 'text-red-400' },
          ].map(s => (
            <div key={s.label} className="px-5 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
              <p className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ───── Service Cards ───── */}
      <main className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(svc => {
            const h = health[svc.id] || {};
            const ok = h.status === 'healthy';
            const colors = TYPE_COLORS[svc.type] || TYPE_COLORS.fastapi;
            const urls = svc.gateway_urls || {};

            return (
              <div key={svc.id} className={`group relative rounded-2xl border border-white/[0.08] bg-gradient-to-br ${colors.bg} backdrop-blur-xl p-6 hover:border-white/20 transition-all duration-300 hover:shadow-xl hover:shadow-violet-500/5 hover:-translate-y-0.5`}>
                {/* Title row */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{colors.icon}</span>
                    <div>
                      <h2 className="text-base font-semibold">{svc.name}</h2>
                      <p className="text-xs text-gray-500 font-mono">{svc.proxy_prefix}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${ok ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50' : h.status ? 'bg-red-400 shadow-lg shadow-red-400/50' : 'bg-gray-600'}`} />
                    <span className={`text-[11px] font-medium ${ok ? 'text-emerald-400' : h.status ? 'text-red-400' : 'text-gray-500'}`}>{ok ? 'Healthy' : h.status ? 'Down' : 'Checking…'}</span>
                  </div>
                </div>

                {/* ── Dynamic Gateway URL ── */}
                {urls.api && (
                  <div className="mb-4 px-3 py-2 rounded-lg bg-black/30 border border-white/[0.06] flex items-center justify-between">
                    <code className="text-xs font-mono text-cyan-300 truncate">{urls.api}</code>
                    <CopyBtn text={urls.api} />
                  </div>
                )}

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[
                    { label: 'Latency', val: h.latency >= 0 ? `${h.latency}ms` : '—', c: 'text-cyan-400' },
                    { label: 'Uptime', val: h.uptime || '—', c: 'text-emerald-400' },
                    { label: 'Requests', val: h.request_count != null ? h.request_count.toLocaleString() : '—', c: 'text-violet-400' },
                  ].map(m => (
                    <div key={m.label} className="text-center py-2 rounded-lg bg-black/20">
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">{m.label}</p>
                      <p className={`text-sm font-bold font-mono ${m.c}`}>{m.val}</p>
                    </div>
                  ))}
                </div>

                {/* Type badge + Quick links */}
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[11px] font-medium px-2.5 py-1 rounded-lg ${colors.badge}`}>{svc.type}</span>
                  <div className="flex gap-1.5">
                    {urls.docs && <a href={urls.docs} target="_blank" rel="noreferrer" className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-gray-400 hover:text-white hover:bg-white/[0.12] transition font-medium">Docs</a>}
                    {urls.openapi && <a href={urls.openapi} target="_blank" rel="noreferrer" className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-gray-400 hover:text-white hover:bg-white/[0.12] transition font-medium">OpenAPI</a>}
                    {urls.playground && <a href={urls.playground} target="_blank" rel="noreferrer" className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-gray-400 hover:text-white hover:bg-white/[0.12] transition font-medium">Playground</a>}
                    {urls.api && <a href={urls.api} target="_blank" rel="noreferrer" className="text-[11px] px-2.5 py-1.5 rounded-lg bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 transition font-medium">API ↗</a>}
                  </div>
                </div>

                {/* ── All Gateway Endpoints ── */}
                {urls && (
                  <div className="pt-3 border-t border-white/[0.06] space-y-1">
                    {Object.entries(urls).filter(([k]) => k !== 'api').map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between text-[11px]">
                        <span className="text-gray-500 capitalize">{k}</span>
                        <div className="flex items-center">
                          <code className="text-gray-400 font-mono">{v}</code>
                          <CopyBtn text={v} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* ───── Footer ───── */}
      <footer className="max-w-7xl mx-auto px-6 py-8 text-center text-xs text-gray-600 border-t border-white/[0.04]">
        Envoy Reverse Proxy POC • Gateway at <a href="http://localhost:8080" className="text-violet-400 hover:underline">localhost:8080</a> • Admin at <a href="http://localhost:9901" className="text-violet-400 hover:underline">localhost:9901</a>
      </footer>
    </div>
  );
}
