// Hero terminal — a short infrastructure summary, same markup and classes as
// the static site's hero terminal (index.html on main). It is plain static
// markup: no IP lookup, no third-party request, nothing to load or fail.
import type { SiteSettings } from '../lib/site-settings';

export default function HeroTerminal({ site }: { site: SiteSettings }) {
  return (
    <div className="hero-terminal-window" role="group" aria-label="Infrastructure summary">
      <div className="terminal-titlebar">
        <div className="terminal-dots" aria-hidden="true">
          <span className="dot dot-red" />
          <span className="dot dot-yellow" />
          <span className="dot dot-green" />
        </div>
        <div className="terminal-title">{site.terminalTitle}</div>
        <div className="terminal-badge" aria-hidden="true">
          bash
        </div>
      </div>
      <div className="terminal-body">
        <div className="term-line">
          <span className="term-prompt">$</span> <span className="term-input">{site.terminalCommand}</span>
        </div>
        {site.terminalRows.map((item, i) => (
          <div key={i} className="client-info-line">
            <span className="term-key">{item.key}</span>
            <span className="term-sep">:</span>
            <span className="term-val">{item.value}</span>
          </div>
        ))}
        <div className="term-line">
          <span className="term-prompt">$</span> <span className="terminal-cursor-block" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
