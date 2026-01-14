import React, { useEffect, useRef, useState } from "react";
import { Routes, Route, Link, useNavigate, useParams } from "react-router-dom";
import Hls from "hls.js";
import { apiFetch } from "./api.js";

const loadStored = () => {
  const token = localStorage.getItem("eup_token");
  const userRaw = localStorage.getItem("eup_user");
  return {
    token,
    user: userRaw ? JSON.parse(userRaw) : null
  };
};

const saveStored = (token, user) => {
  if (token) {
    localStorage.setItem("eup_token", token);
  }
  if (user) {
    localStorage.setItem("eup_user", JSON.stringify(user));
  }
};

const clearStored = () => {
  localStorage.removeItem("eup_token");
  localStorage.removeItem("eup_user");
};

const AppShell = ({ user, onLogout, children }) => (
  <div className="app-shell">
    <header className="site-header">
      <div className="brand">
        <span className="brand-mark">E=UP</span>
        <div>
          <div className="brand-title">Equity Uprise</div>
          <div className="brand-subtitle">Primary destination for the studio catalog</div>
        </div>
      </div>
      <nav className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/creator">Creator Studio</Link>
        <Link to="/admin">Admin</Link>
        {user ? (
          <button className="ghost" onClick={onLogout}>Log out</button>
        ) : (
          <div className="nav-auth">
            <Link to="/login">Log in</Link>
            <Link className="button" to="/signup">Join</Link>
          </div>
        )}
      </nav>
    </header>
    <main className="content">{children}</main>
  </div>
);

const Landing = () => (
  <section className="hero">
    <div className="hero-copy">
      <div className="pill">US-only • First-party • Web-first</div>
      <h1>Equity Uprise is the authoritative home for premium audio and video.</h1>
      <p>
        Built for creators and members who want a transparent, auditable streaming experience. No external DSPs.
        No shadow distribution.
      </p>
      <div className="cta-row">
        <Link className="button" to="/signup">Start membership</Link>
        <Link className="ghost" to="/login">I already have an account</Link>
      </div>
    </div>
    <div className="hero-card">
      <div className="hero-card-title">Golden Path Demo</div>
      <ul>
        <li>Invite-only creator onboarding</li>
        <li>Premium gating + house ads</li>
        <li>Admin exports with raw event proofs</li>
      </ul>
    </div>
  </section>
);

const Signup = ({ onRegistered }) => {
  const [form, setForm] = useState({ email: "", password: "", phone: "" });
  const [status, setStatus] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify(form)
      });
      localStorage.setItem("eup_phone", form.phone);
      onRegistered(form.phone);
      setStatus("success");
      navigate("/verify-otp");
    } catch (err) {
      setStatus(err.data?.error || "error");
    }
  };

  return (
    <section className="panel">
      <h2>Create your member account</h2>
      <p className="muted">We will text a one-time code to verify your phone.</p>
      <form onSubmit={handleSubmit} className="form">
        <label>
          Email
          <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" required />
        </label>
        <label>
          Password
          <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} type="password" required />
        </label>
        <label>
          Phone
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} type="tel" required />
        </label>
        <button className="button" type="submit">Send OTP</button>
      </form>
      {status && status !== "loading" ? <div className="status">{status}</div> : null}
    </section>
  );
};

const VerifyOtp = ({ phone }) => {
  const [phoneValue, setPhoneValue] = useState(
    phone || localStorage.getItem("eup_phone") || ""
  );
  const [code, setCode] = useState("");
  const [status, setStatus] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    try {
      await apiFetch("/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ phone: phoneValue, code })
      });
      setStatus("verified");
      navigate("/login");
    } catch (err) {
      setStatus(err.data?.error || "error");
    }
  };

  return (
    <section className="panel">
      <h2>Verify your phone</h2>
      <p className="muted">Enter the 6-digit code sent to your phone.</p>
      <form onSubmit={handleSubmit} className="form">
        <label>
          Phone
          <input value={phoneValue} onChange={(e) => setPhoneValue(e.target.value)} type="tel" required />
        </label>
        <label>
          OTP Code
          <input value={code} onChange={(e) => setCode(e.target.value)} type="text" maxLength={6} required />
        </label>
        <button className="button" type="submit">Verify</button>
      </form>
      {status && status !== "loading" ? <div className="status">{status}</div> : null}
    </section>
  );
};

const Login = ({ onLogin }) => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [status, setStatus] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify(form)
      });
      onLogin(data);
      navigate("/home");
    } catch (err) {
      setStatus(err.data?.error || "error");
    }
  };

  return (
    <section className="panel">
      <h2>Log in</h2>
      <form onSubmit={handleSubmit} className="form">
        <label>
          Email
          <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" required />
        </label>
        <label>
          Password
          <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} type="password" required />
        </label>
        <button className="button" type="submit">Enter Equity Uprise</button>
      </form>
      {status && status !== "loading" ? <div className="status">{status}</div> : null}
      <div className="hint">Admin login: admin@equityuprise.local / Admin123!</div>
    </section>
  );
};

const Home = ({ token }) => {
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!token) return;
    apiFetch("/catalog/home", { token }).then(setData).catch(() => setData(null));
  }, [token]);

  if (!token) {
    return (
      <section className="panel">
        <h2>Sign in required</h2>
        <p>Please log in to view the Equity Uprise Studio catalog.</p>
      </section>
    );
  }

  if (!data) {
    return <div className="loading">Loading catalog...</div>;
  }

  return (
    <section className="panel">
      <h2>Home</h2>
      <p className="muted">Featured rows + premium gating for Equity Uprise Studio.</p>
      <div className="grid">
        {data.featured[0]?.items.map((item) => (
          <Link key={item.id} to={`/play/${item.id}`} className="card">
            <div className="card-type">{item.type}</div>
            <div className="card-title">{item.title}</div>
            <div className="card-desc">{item.description}</div>
          </Link>
        ))}
      </div>
    </section>
  );
};

const Playback = ({ token, user, onUserUpdate }) => {
  const { id } = useParams();
  const [asset, setAsset] = useState(null);
  const [adCountdown, setAdCountdown] = useState(0);
  const mediaRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    apiFetch(`/catalog/assets/${id}`, { token }).then((data) => setAsset(data.asset));
  }, [token, id]);

  useEffect(() => {
    if (user?.tier === "free") {
      setAdCountdown(5);
    }
  }, [user]);

  useEffect(() => {
    if (adCountdown <= 0) return;
    const timer = setTimeout(() => setAdCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [adCountdown]);

  useEffect(() => {
    if (!asset || !mediaRef.current) return;
    const media = mediaRef.current;
    let hls;
    if (media.canPlayType("application/vnd.apple.mpegurl")) {
      media.src = asset.hls_url;
    } else if (Hls.isSupported()) {
      hls = new Hls();
      hls.loadSource(asset.hls_url);
      hls.attachMedia(media);
    } else {
      media.src = asset.hls_url;
    }
    return () => {
      if (hls) hls.destroy();
    };
  }, [asset]);

  const logEvent = async (eventType) => {
    if (!user) return;
    await apiFetch("/events", {
      method: "POST",
      token,
      body: JSON.stringify({
        userId: user.id,
        assetId: id,
        eventType,
        clientEventId: crypto.randomUUID(),
        payload: { tier: user.tier }
      })
    });
  };

  const upgrade = async () => {
    if (!user) return;
    const data = await apiFetch("/members/upgrade", {
      method: "POST",
      token,
      body: JSON.stringify({ userId: user.id, tier: "paid" })
    });
    onUserUpdate({ ...user, tier: data.user.tier });
  };

  if (!token) {
    return (
      <section className="panel">
        <h2>Sign in required</h2>
        <p>Please log in to stream.</p>
      </section>
    );
  }

  if (!asset) {
    return <div className="loading">Loading asset...</div>;
  }

  if (asset.premium && user?.tier === "free") {
    return (
      <section className="panel">
        <h2>Premium access required</h2>
        <p>{asset.title} is premium content. Upgrade to remove ads and unlock streaming.</p>
        <button className="button" onClick={upgrade}>Upgrade to Paid</button>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>{asset.title}</h2>
      <p className="muted">{asset.description}</p>
      {user?.tier === "free" && adCountdown > 0 ? (
        <div className="ad-slot">
          <div className="ad-label">House Ad</div>
          <div className="ad-count">Your stream begins in {adCountdown}s</div>
        </div>
      ) : null}
      {user?.tier !== "free" || adCountdown <= 0 ? (
        asset.type === "album" ? (
          <audio
            ref={mediaRef}
            controls
            onPlay={() => logEvent("play_start")}
            onEnded={() => logEvent("play_complete")}
          />
        ) : (
          <video
            ref={mediaRef}
            controls
            onPlay={() => logEvent("play_start")}
            onEnded={() => logEvent("play_complete")}
          />
        )
      ) : null}
    </section>
  );
};

const CreatorStudio = ({ token, user }) => {
  const [displayName, setDisplayName] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [idUrl, setIdUrl] = useState("");
  const [upload, setUpload] = useState({ title: "", description: "", type: "episode", hlsUrl: "" });
  const [status, setStatus] = useState(null);

  const apply = async () => {
    setStatus("loading");
    const data = await apiFetch("/creator/apply", {
      method: "POST",
      token,
      body: JSON.stringify({ displayName })
    });
    setApplicationId(data.application.id);
    setStatus("application_submitted");
  };

  const submitId = async () => {
    setStatus("loading");
    const data = await apiFetch("/creator/submit-id", {
      method: "POST",
      token,
      body: JSON.stringify({ applicationId, idDocumentUrl: idUrl })
    });
    setStatus(`id_submitted_${data.application.status}`);
  };

  const uploadAsset = async () => {
    setStatus("loading");
    const data = await apiFetch("/creator/upload", {
      method: "POST",
      token,
      body: JSON.stringify(upload)
    });
    setStatus(`upload_${data.asset.status}`);
  };

  if (!token) {
    return (
      <section className="panel">
        <h2>Sign in required</h2>
        <p>Creator tools unlock after login.</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>Creator Studio</h2>
      <p className="muted">Invite-only flow with ID verification and moderation.</p>
      <div className="stack">
        <div className="card">
          <h3>1. Apply</h3>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Display name" />
          <button className="button" onClick={apply}>Submit application</button>
        </div>
        <div className="card">
          <h3>2. Submit gov ID</h3>
          <input value={applicationId} onChange={(e) => setApplicationId(e.target.value)} placeholder="Application ID" />
          <input value={idUrl} onChange={(e) => setIdUrl(e.target.value)} placeholder="Encrypted ID URL" />
          <button className="button" onClick={submitId}>Upload ID</button>
        </div>
        <div className="card">
          <h3>3. Upload content</h3>
          <input value={upload.title} onChange={(e) => setUpload({ ...upload, title: e.target.value })} placeholder="Title" />
          <input value={upload.description} onChange={(e) => setUpload({ ...upload, description: e.target.value })} placeholder="Description" />
          <select value={upload.type} onChange={(e) => setUpload({ ...upload, type: e.target.value })}>
            <option value="album">Album</option>
            <option value="episode">Episode</option>
          </select>
          <input value={upload.hlsUrl} onChange={(e) => setUpload({ ...upload, hlsUrl: e.target.value })} placeholder="HLS URL" />
          <button className="button" onClick={uploadAsset}>Submit for review</button>
        </div>
      </div>
      {status ? <div className="status">{status}</div> : null}
    </section>
  );
};

const Admin = ({ token, user }) => {
  const [pending, setPending] = useState([]);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!token || !user) return;
    apiFetch("/admin/creators/pending", { token })
      .then((data) => setPending(data.applications))
      .catch(() => setPending([]));
  }, [token, user]);

  const approve = async (id) => {
    setStatus("approving");
    await apiFetch(`/admin/creators/${id}/verify`, { method: "POST", token });
    setStatus("approved");
  };

  const exportReport = async () => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/reports/export?days=7`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const csv = await response.text();
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "eup-report-7d.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!token) {
    return (
      <section className="panel">
        <h2>Admin access required</h2>
        <p>Log in with a moderator or super admin account.</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>Admin Console</h2>
      <p className="muted">Approve creators, track events, export boardroom-ready packs.</p>
      <button className="button" onClick={exportReport}>Export 7-day report pack</button>
      <div className="card">
        <h3>Pending creator applications</h3>
        {pending.length === 0 ? <p className="muted">No pending creators.</p> : null}
        {pending.map((app) => (
          <div key={app.id} className="row">
            <span>{app.id}</span>
            <button className="ghost" onClick={() => approve(app.id)}>Verify</button>
          </div>
        ))}
      </div>
      {status ? <div className="status">{status}</div> : null}
    </section>
  );
};

export default function App() {
  const [{ token, user }, setAuth] = useState(loadStored());
  const [phoneForOtp, setPhoneForOtp] = useState("");

  const onLogin = (data) => {
    saveStored(data.token, data.user);
    setAuth({ token: data.token, user: data.user });
  };

  const onLogout = () => {
    clearStored();
    setAuth({ token: null, user: null });
  };

  const onUserUpdate = (nextUser) => {
    saveStored(token, nextUser);
    setAuth({ token, user: nextUser });
  };

  return (
    <AppShell user={user} onLogout={onLogout}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/signup" element={<Signup onRegistered={setPhoneForOtp} />} />
        <Route path="/verify-otp" element={<VerifyOtp phone={phoneForOtp} />} />
        <Route path="/login" element={<Login onLogin={onLogin} />} />
        <Route path="/home" element={<Home token={token} />} />
        <Route path="/play/:id" element={<Playback token={token} user={user} onUserUpdate={onUserUpdate} />} />
        <Route path="/creator" element={<CreatorStudio token={token} user={user} />} />
        <Route path="/admin" element={<Admin token={token} user={user} />} />
      </Routes>
    </AppShell>
  );
}
