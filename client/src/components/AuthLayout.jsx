export default function AuthLayout({ title, subtitle, pitch, description, children }) {
  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-brand-row">
          <div className="auth-logo"><span className="brand-symbol">C</span>CampusDesk</div>
          <span className="auth-station">CAMPUS SUPPORT</span>
        </div>
        <div className="auth-pitch">
          <div className="eyebrow">YOUR CAMPUS, CONNECTED</div>
          <h1>{pitch}</h1>
          <p>{description}</p>
          <div className="auth-visual" aria-hidden="true">
            <div className="visual-table-head"><span>AREA</span><span>SUPPORT TEAM</span><span>STATUS</span></div>
            <div className="visual-table-row"><span className="visual-row-number">01</span><b>Admissions</b><span>Admissions office</span><i>OPEN</i></div>
            <div className="visual-table-row"><span className="visual-row-number">02</span><b>Fees</b><span>Accounts section</span><i>READY</i></div>
            <div className="visual-table-row"><span className="visual-row-number">03</span><b>Exams</b><span>Examination cell</span><i>READY</i></div>
            <div className="visual-table-row"><span className="visual-row-number">04</span><b>IT / Wi-Fi</b><span>Campus IT team</span><i>ONLINE</i></div>
            <div className="visual-table-foot"><span className="visual-live-dot" /> One request. The right people.</div>
          </div>
        </div>
        <small className="auth-footer">A little less waiting. A lot more clarity.</small>
      </section>
      <section className="auth-main">
        <div className="auth-form-wrap">
          <div className="mobile-auth-brand"><span className="brand-symbol">C</span>CampusDesk</div>
          <div className="auth-form-kicker">WELCOME TO CAMPUSDESK</div>
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
          <div className="auth-privacy">Secure campus support · Your details stay private</div>
        </div>
      </section>
    </div>
  );
}
