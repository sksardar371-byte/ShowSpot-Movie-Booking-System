import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import './styles.css';

const Poster = ({ title, genre = '', eager = false }) => {
  const [extensionIndex, setExtensionIndex] = useState(0);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const extensions = ['png', 'jpg', 'jpeg', 'webp'];
  const text = genre.toLowerCase();
  const theme = /myth|fantasy/.test(text) ? 'mythic' : /sci-fi|space/.test(text) ? 'scifi'
    : /comedy/.test(text) ? 'comedy' : /action|adventure/.test(text) ? 'action' : 'drama';
  const scenes = {
    mythic: <><circle cx="208" cy="138" r="72" className="scene-sun" /><path d="M0 340 40 302 82 322 130 263 183 310 226 270 300 332v118H0Z" className="scene-hills" /><path d="M82 326v-58l68-72 68 72v58h-25v-56l-43-45-43 45v56Zm-30 0h198v13H52Zm-20 15h238v14H32Zm-18 16h274v14H14Z" className="scene-structure" /></>,
    scifi: <><circle cx="208" cy="145" r="68" className="scene-sun" /><ellipse cx="208" cy="145" rx="112" ry="28" transform="rotate(-18 208 145)" className="scene-ring" /><path d="M0 335q68-90 150-20t150-6v141H0Z" className="scene-hills" /><path d="M0 380q90-72 180-10t120 4v76H0Z" className="scene-structure" /></>,
    comedy: <><circle cx="220" cy="124" r="62" className="scene-sun" /><path d="M0 275q85-80 165-9t135 6v178H0Z" className="scene-hills" /><path d="M0 340q75-54 153 4t147-10v116H0Z" className="scene-structure" /><path d="M36 40q54 38 16 98M44 30q-2 56-42 76M273 42q-50 36-19 95M256 32q7 59 44 78" className="scene-leaves" /></>,
    action: <><circle cx="215" cy="140" r="70" className="scene-sun" /><path d="M0 290h28v-65h24v65h18v-94h30v94h22v-50h30v50h18v-116h31v116h18v-78h26v78h29v160H0Z" className="scene-hills" /><path d="M0 351q78-44 151 0t149-2v101H0Z" className="scene-structure" /></>,
    drama: <><circle cx="205" cy="133" r="74" className="scene-sun" /><path d="M0 330 46 283l39 27 43-71 42 56 43-61 87 78v138H0Z" className="scene-hills" /><path d="M0 368h300v82H0Z" className="scene-structure" /></>
  };
  return <div className={`poster poster-${theme}`}>
    <svg className="poster-art" viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{scenes[theme]}</svg>
    <span className="poster-kicker">NOW SHOWING</span>
    <span className="poster-title">{title}</span>
    {extensionIndex < extensions.length && <img key={extensions[extensionIndex]} src={`/posters/${slug}.${extensions[extensionIndex]}`}
      alt={`${title} poster`} loading={eager ? 'eager' : 'lazy'} onError={() => setExtensionIndex(i => i + 1)} />}
  </div>;
};

async function api(path, options = {}) {
  const res = await fetch('/api' + path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth')) { localStorage.removeItem('user'); location.reload(); }
  if (!res.ok) throw new Error(data.message || 'Server is not reachable');
  return data;
}
const go = h => { location.hash = h; };

function useLoad(path) {
  const [data, setData] = useState(null), [error, setError] = useState('');
  const load = () => api(path).then(d => { setData(d); setError(''); }).catch(e => setError(e.message));
  useEffect(() => { setData(null); load(); }, [path]);
  return { data, error, load };
}

function Auth({ onLogin }) {
  const [isNew, setNew] = useState(false), [sent, setSent] = useState(false), [demo, setDemo] = useState(''), [error, setError] = useState(''), [wait, setWait] = useState(0);
  const [f, setF] = useState({ name: '', email: '', phone: '', otp: '' });
  useEffect(() => { if (wait) { const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); } }, [wait]);
  const field = (k, label, type, onEnter, max) => <input aria-label={label} placeholder={label} type={type} maxLength={max} value={f[k]}
    onChange={e => setF({ ...f, [k]: e.target.value })} onKeyDown={e => e.key === 'Enter' && onEnter()} />;
  const post = (path, body) => api('/auth/' + path, { method: 'POST', body: JSON.stringify(body) });
  const restart = v => { setNew(v); setSent(false); setError(''); setWait(0); setF({ ...f, otp: '' }); };
  function send() {
    if (isNew && !f.name.trim()) return setError('Enter your name');
    if (isNew && !/^\S+@\S+\.\S+$/.test(f.email)) return setError('Enter a valid email');
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setError('Enter a 10 digit mobile number');
    post('otp', isNew ? { phone: f.phone, name: f.name, email: f.email } : { phone: f.phone })
      .then(r => { setSent(true); setDemo(r.demoOtp || ''); setError(''); setWait(30); }).catch(e => setError(e.message));
  }
  const verify = () => post('verify', { phone: f.phone, otp: f.otp }).then(onLogin).catch(e => setError(e.message));
  return <div className="card auth"><h2 className="center">Get started</h2>
    <div className="tabs">{[[false, 'Sign in'], [true, 'Register']].map(([v, t]) => <button key={t} className={isNew === v ? 'on' : ''} onClick={() => restart(v)}>{t}</button>)}</div>
    {!sent ? <>{isNew && field('name', 'Full name', 'text', send)}{isNew && field('email', 'Email', 'email', send)}{field('phone', 'Mobile number', 'tel', send, 10)}</>
      : <><p>Enter the OTP for +91 {f.phone}</p>{demo && <p className="demo">Demo OTP (no SMS is sent): <b>{demo}</b></p>}{field('otp', '6 digit OTP', 'text', verify, 6)}</>}
    <p className="error">{error}</p><button className="pink wide" onClick={sent ? verify : send}>{sent ? 'Verify and continue' : 'Get OTP'}</button>
    {sent && <p className="tabs"><button disabled={wait > 0} onClick={send}>{wait ? `Resend in ${wait}s` : 'Resend OTP'}</button><button onClick={() => restart(isNew)}>Change number</button></p>}</div>;
}

function HeroBanner({ movies, onBook }) {
  const unique = [...new Map(movies.filter(m => m.started !== 'true').map(m => [m.title, m])).values()];
  const featured = [...unique.filter(m => m.title === 'King'), ...unique.filter(m => m.title !== 'King')].slice(0, 5);
  const [active, setActive] = useState(0);
  useEffect(() => { if (active >= featured.length) setActive(0); }, [active, featured.length]);
  useEffect(() => {
    if (featured.length < 2) return;
    const timer = setInterval(() => setActive(index => (index + 1) % featured.length), 7000);
    return () => clearInterval(timer);
  }, [featured.length]);
  if (!featured.length) return null;
  const movie = featured[active];
  const move = amount => setActive(index => (index + amount + featured.length) % featured.length);
  return <section className="hero-banner" aria-label="Featured movies">
    <div className="hero-artwork"><Poster title={movie.title} genre={movie.genre} eager /></div>
    <div className="hero-shade" />
    {featured.length > 1 && <>
      <button className="hero-arrow previous" aria-label="Previous featured movie" onClick={() => move(-1)}>‹</button>
      <button className="hero-arrow next" aria-label="Next featured movie" onClick={() => move(1)}>›</button>
    </>}
    <div className="hero-content">
      <span className="hero-kicker">NOW SHOWING</span>
      <h2>{movie.title}</h2>
      <p>Big-screen stories are better together.</p>
      <button className="hero-book" onClick={() => onBook(movie)}><span>▶</span> Book now <b>→</b></button>
    </div>
    {featured.length > 1 && <div className="hero-indicators">{featured.map((item, index) =>
      <button key={item.title} aria-label={`Show ${item.title}`} aria-current={index === active}
        className={index === active ? 'active' : ''} onClick={() => setActive(index)} />)}</div>}
  </section>;
}

function Movies({ user, favorites = [], onToggleFavorite, favoritesOnly = false, query = '', setQuery, cinema, setCinema, locationOpen, setLocationOpen }) {
  const { data, error } = useLoad('/movies');
  const [day, setDay] = useState(null), [pick, setPick] = useState({});
  const [language, setLanguage] = useState(''), [tag, setTag] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  useEffect(() => {
    if (data?.length && !data.some(m => m.cinema === cinema)) setCinema(data[0].cinema);
  }, [data, cinema, setCinema]);
  if (!data) return <p className="error">{error || 'Loading…'}</p>;
  const browseData = favoritesOnly ? data.filter(m => favorites.includes(m.title)) : data;
  if (favoritesOnly && !browseData.length) return <section className="feature-page empty-feature">
    <p className="eyebrow">YOUR COLLECTION</p><h1>Your watchlist is empty</h1>
    <p>Tap the heart on any movie poster to save it here.</p><button className="pink" onClick={() => go('')}>Browse movies</button>
  </section>;
  const days = [...new Set(browseData.map(m => m.day))], first = Math.max(0, days.indexOf(browseData.find(m => m.started !== 'true')?.day));
  const d = Math.min(day ?? first, days.length - 1), today = browseData.filter(m => m.day === days[d]);
  const cinemas = [...new Set(browseData.map(m => m.cinema))], at = cinemas.includes(cinema) ? cinema : cinemas[0];
  const local = today.filter(m => m.cinema === at);
  const languages = [...new Set(local.map(m => m.genre.split(', ')[0]))];
  const tags = [...new Set(local.flatMap(m => m.genre.split(', ').slice(1)))];
  const shows = local.filter(m => m.title.toLowerCase().includes(query.toLowerCase())
    && (!language || m.genre.split(', ')[0] === language)
    && (!tags.includes(tag) || m.genre.split(', ').includes(tag)));
  return <div className="movie-browser">
    {!favoritesOnly && <HeroBanner movies={local} onBook={m => go('seats/' + m.id)} />}
    <div className="browse-heading">
      <div><p className="eyebrow">{favoritesOnly ? 'YOUR COLLECTION' : 'NOW BOOKING'}</p><h1>{favoritesOnly ? 'My watchlist' : `Movies in ${at}`}</h1></div>
      {!favoritesOnly && <div className="location-control">
        <button className="location-button" aria-expanded={locationOpen} onClick={() => setLocationOpen(!locationOpen)}>
          <span className="location-pin">⌖</span>{at}<span>⌄</span>
        </button>
        {locationOpen && <div className="location-menu">{cinemas.map(c => <button key={c} className={c === at ? 'selected' : ''}
          onClick={() => { setCinema(c); setLocationOpen(false); setTag(''); setLanguage(''); }}>
          <span>{c}</span><small>{browseData.filter(m => m.cinema === c).length} shows</small>
        </button>)}</div>}
      </div>}
    </div>
    <div className="date-controls">
      <div className="date-strip">
        <button disabled={!d} onClick={() => setDay(d - 1)} aria-label="Previous day">‹</button>
        {days.map((dayValue, index) => <button key={dayValue} className={index === d ? 'active' : ''} onClick={() => setDay(index)}>
          <span>{data.find(m => m.day === dayValue)?.dayLabel?.split(' ')[0]}</span>
          <b>{data.find(m => m.day === dayValue)?.dayLabel?.replace(/^[A-Za-z]+ /, '')}</b>
        </button>)}
        <button disabled={d >= days.length - 1} onClick={() => setDay(d + 1)} aria-label="Next day">›</button>
      </div>
      <label className="date-select"><NavIcon name="calendar" /><span>Select date</span>
        <select aria-label="Select show date" value={days[d] || ''} onChange={e => setDay(days.indexOf(e.target.value))}>
          {days.map(dayValue => <option key={dayValue} value={dayValue}>{data.find(m => m.day === dayValue)?.dayLabel}</option>)}
        </select><b>⌄</b>
      </label>
    </div>
    <p className="showing-date">Showing shows for <b>{data.find(m => m.day === days[d])?.dayLabel}</b></p>
    <div className="filter-bar">
      <div className="genre-strip">{['', ...tags].map(t => <button key={t} className={tag === t ? 'active' : ''} onClick={() => setTag(t)}>{t || 'All'}</button>)}</div>
      <select className="language-select" aria-label="Filter by language" value={language} onChange={e => setLanguage(e.target.value)}>
        <option value="">Languages</option>{languages.map(item => <option key={item} value={item}>{item}</option>)}
      </select>
      <div className="view-toggle" role="group" aria-label="Movie layout">
        <button className={viewMode === 'grid' ? 'active' : ''} aria-label="Grid view" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}>▦</button>
        <button className={viewMode === 'list' ? 'active' : ''} aria-label="List view" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}>☷</button>
      </div>
    </div>
    {!shows.length && <p className="empty-shows">{local.length ? 'No movies match your search or filters. Clear them to see all shows.' : `No shows at ${at} on this date. Choose another date or location.`}</p>}
    <div className={`movie-grid ${viewMode === 'list' ? 'list-view' : ''}`}>{[...new Set(shows.map(m => m.title))].map(title => {
      const list = shows.filter(m => m.title === title);
      const m = list.find(x => x.id === pick[title]) || list.find(x => x.started !== 'true') || list[0];
      const isFavorite = favorites.includes(title);
      return <article className="movie-card" key={title}>
        <div className="movie-card-poster"><Poster title={title} genre={m.genre} />
          <span className="poster-date">{m.dayLabel?.replace(/^([A-Za-z]{3})[A-Za-z]*\s/, '$1, ')}</span>
          {user && <button className={`favorite-toggle ${isFavorite ? 'is-favorite' : ''}`} aria-label={isFavorite ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
            aria-pressed={isFavorite} onClick={() => onToggleFavorite(title)}>{isFavorite ? '♥' : '♡'}</button>}
        </div>
        <div className="movie-card-body">
          <h3>{title}</h3>
          <p className="cinema-line">{m.cinema}, {m.hall}</p>
          <p className="language-line">{m.genre.split(', ')[0]}</p>
          <p className="price-line">₹150 onwards</p>
          <div className="movie-tags">{m.genre.split(', ').slice(1).map(genre => <span key={genre}>{genre}</span>)}</div>
          <div className="movie-action-row">
            <div className="showtimes">{list.map(x => <button key={x.id} className={x.id === m.id ? 'active' : ''} onClick={() => setPick({ ...pick, [title]: x.id })}>{x.time}</button>)}</div>
            <button className="buy-button" disabled={m.started === 'true'} onClick={() => go('seats/' + m.id)}>{m.started === 'true' ? 'Show started' : 'Book now →'}</button>
          </div>
        </div>
      </article>;
    })}</div>
  </div>;
}

function Seats({ id, user, favorites = [], onToggleFavorite }) {
  const { data, error, load } = useLoad(`/movies/${id}/seats`);
  const { data: movies, error: moviesError } = useLoad('/movies');
  const [sel, setSel] = useState([]), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { const t = setInterval(load, 5000); return () => clearInterval(t); }, [id]);
  useEffect(() => { if (data) setSel(s => s.filter(n => data.some(x => x.seatNo === n && x.status === 'AVAILABLE'))); }, [data]);
  const movie = movies?.find(m => String(m.id) === id);
  const booked = data?.filter(x => x.status === 'BOOKED').length || 0;
  const toggle = n => {
    setMsg('');
    if (sel.includes(n)) setSel(sel.filter(x => x !== n));
    else if (sel.length === 6) setMsg('You can book up to 6 seats');
    else setSel([...sel, n]);
  };
  const price = sel.length * 150, discount = sel.length >= 4 ? price * 0.15 : 0;
  const available = (data?.length || 0) - booked - sel.length;
  const isFavorite = movie && favorites.includes(movie.title);
  async function book() {
    setBusy(true);
    // Same selection keeps the same key, even after a page refresh
    const slot = `key:${user.id}:${id}:${[...sel].sort()}`;
    const key = sessionStorage.getItem(slot) || Date.now() + '-' + Math.random().toString(36).slice(2);
    sessionStorage.setItem(slot, key);
    try {
      const b = await api('/bookings', { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify({ userId: user.id, movieId: Number(id), seats: sel }) });
      sessionStorage.removeItem(slot);
      go('booking/' + b.bookingId);
    } catch (e) { setMsg(e.message); load(); }
    setBusy(false);
  }
  return <section className="seat-booking-page">
    <div className="seat-step-mobile">STEP 1 OF 3 <b>Select your seats</b></div>
    {movie && <aside className="seat-movie-panel">
      <div className="seat-poster">
        <Poster title={movie.title} genre={movie.genre} />
        <span className="seat-showing-badge">NOW SHOWING</span>
        {onToggleFavorite && <button className={`favorite-toggle ${isFavorite ? 'is-favorite' : ''}`} aria-label={isFavorite ? 'Remove from watchlist' : 'Add to watchlist'}
          aria-pressed={Boolean(isFavorite)} onClick={() => onToggleFavorite(movie.title)}>{isFavorite ? '♥' : '♡'}</button>}
      </div>
      <h1>{movie.title}</h1>
      <div className="seat-movie-tags">{movie.genre.split(', ').map(g => <span key={g}>{g}</span>)}</div>
      <div className="seat-movie-meta"><span>◷</span>{movie.minutes} min · {movie.age}</div>
      <div className="seat-movie-meta"><NavIcon name="location" />{movie.cinema}</div>
      <div className="seat-side-promo"><span className="promo-popcorn" aria-hidden="true">🍿</span>
        <span>Book your seat...<b>Enjoy the movie!</b></span>
      </div>
    </aside>}
    <div className="seat-booking-main">
      <section className="seat-map-panel">
        <div className="booking-steps" aria-label="Booking progress">
          <div className="booking-step current"><span>1</span><b>Select Seats</b></div>
          <i />
          <div className="booking-step"><span>2</span><b>Booking</b></div>
          <i />
          <div className="booking-step"><span>3</span><b>Confirmation</b></div>
        </div>
        <div className="screen-curve"><span>▱</span><b>SCREEN</b></div>
        <div className="seat-hall" aria-label="Choose seats">
          {['A', 'B', 'C', 'D'].map(row => <div className="premium-seat-row" key={row}>
            <b className="seat-row-label">{row}</b>
            {data?.filter(s => s.seatNo[0] === row).map(s => <button key={s.seatNo} aria-label={`Seat ${s.seatNo}`} disabled={s.status === 'BOOKED'} aria-pressed={sel.includes(s.seatNo)}
              className={`premium-seat ${sel.includes(s.seatNo) ? 'selected' : ''}`} onClick={() => toggle(s.seatNo)}>{s.seatNo.slice(1)}</button>)}
          </div>)}
        </div>
        <div className="premium-seat-legend">
          <span><i className="available" />Available ({available})</span>
          <span><i className="selected" />Selected ({sel.length})</span>
          <span><i className="booked" />Booked ({booked})</span>
        </div>
      </section>
      <div className="seat-checkout-bar">
        <div className="checkout-price">
          <span className="checkout-ticket-icon" aria-hidden="true">◆</span>
          <div><b>₹{(price - discount).toFixed(2)}</b><small>for {sel.length} {sel.length === 1 ? 'seat' : 'seats'}</small></div>
        </div>
        <div className="checkout-selection">
          {sel.length ? sel.join(', ') : 'No seats selected'} | ₹150 each{discount > 0 && ` | 15% off: −₹${discount.toFixed(2)}`}
        </div>
        <button className="seat-proceed" disabled={!sel.length || busy} onClick={book}>{busy ? 'Booking…' : 'Proceed to Booking'} <b>→</b></button>
      </div>
      <p className="error seat-error">{msg || error || moviesError}</p>
    </div>
  </section>;
}

function Confirmation({ id }) {
  const { data, error } = useLoad('/bookings/' + id);
  const { data: movies } = useLoad('/movies');
  const [qr, setQr] = useState('');
  useEffect(() => { QRCode.toDataURL(id, { width: 168, margin: 1, errorCorrectionLevel: 'M' }).then(setQr); }, [id]);
  if (!data) return <p className="error">{error || 'Loading…'}</p>;
  const ok = data.status === 'CONFIRMED';
  const show = movies?.find(m => {
    const date = new Date(`${m.day}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    return m.title === data.movie && m.showTime === data.showTime && date === data.showDate;
  });
  const cinema = data.cinema || show?.cinema;
  const hall = data.hall || show?.hall;
  const seats = String(data.seats || '').split(',').map(seat => seat.trim()).filter(Boolean);
  const ticketPrice = Number(data.ticketPrice) || 0, discount = Number(data.discount) || 0, total = Number(data.totalAmount) || 0;
  return <section className="confirmation-page">
    <div className={`confirmation-heading ${ok ? 'is-confirmed' : 'is-cancelled'}`}>
      <span className="confirmation-mark" aria-hidden="true">{ok ? '✓' : '×'}</span>
      <div>{!ok && <p className="eyebrow">BOOKING UPDATE</p>}
        <h1>{ok ? <>Booking <em>Complete!</em></> : 'Booking cancelled'}</h1>
        <p>{ok ? 'Your booking is confirmed. Keep these ticket details handy for showtime.' : 'This booking has been cancelled and is not valid for entry.'}</p>
      </div>
    </div>

    <article className={`booking-ticket ${ok ? '' : 'ticket-cancelled'}`}>
      <div className="ticket-topline">
        <div className="ticket-brand"><span className="brand-mark">S</span><b>ShowSpot</b></div>
        <span className={`ticket-status ${ok ? '' : 'status-cancelled'}`}>{ok ? '✓ CONFIRMED' : '× CANCELLED'}</span>
      </div>
      <div className="ticket-content">
        <div className="confirmation-poster"><Poster title={data.movie} /></div>
        <div className="ticket-details">
          <span className="ticket-kicker">MOVIE TICKET</span>
          <h2>{data.movie}</h2>
          <p className="ticket-venue"><span aria-hidden="true">▣</span><span className="ticket-venue-name">
            <small>CINEMA</small><b>{[cinema, hall].filter(Boolean).join(' · ') || 'Cinema details unavailable'}</b>
          </span></p>
          <div className="ticket-facts">
            <div><small><span aria-hidden="true">▦</span>DATE</small><b>{data.showDate}</b></div>
            <div><small><span aria-hidden="true">◷</span>SHOW TIME</small><b>{data.showTime}</b></div>
          </div>
          <div className="ticket-seats"><small>YOUR SEATS</small><div>{seats.map(seat => <span key={seat}>{seat}</span>)}</div></div>
        </div>
        {ok && <aside className="ticket-qr">
          <span className="ticket-kicker">BOOKING QR</span>
          {qr ? <img src={qr} alt={`Booking QR code for ${data.bookingId}`} /> : <div className="qr-loading">Preparing<br />your ticket...</div>}
          <small>Booking reference encoded as QR</small>
        </aside>}
      </div>
      <div className="ticket-footer">
        <div><small>BOOKING ID</small><b>{data.bookingId}</b></div>
        <div><small>USER</small><b>{data.userName}</b></div>
        <div><small>BOOKING TOTAL</small><b><span aria-hidden="true">₹</span> {total.toFixed(2)}</b></div>
      </div>
    </article>

    <details className="fare-breakdown">
      <summary>View price breakdown</summary>
      <div><span>Tickets ({seats.length} × ₹150)</span><b>₹{ticketPrice.toFixed(2)}</b></div>
      <div><span>Discount</span><b>−₹{discount.toFixed(2)}</b></div>
      <div className="fare-total"><span>Total</span><b>₹{total.toFixed(2)}</b></div>
    </details>
    <div className="confirmation-actions">
      {ok && <button className="ticket-button secondary" onClick={() => print()}><span aria-hidden="true">▣</span> Print Ticket</button>}
      <button className="ticket-button secondary" onClick={() => go('')}><span aria-hidden="true">▶</span> Browse Movies</button>
      <button className="ticket-button primary" onClick={() => go('history')}><span aria-hidden="true">▦</span> My Bookings <b>→</b></button>
    </div>
  </section>;
}

function History({ user }) {
  const { data, error, load } = useLoad(`/users/${user.id}/bookings`);
  const [msg, setMsg] = useState('');
  const cancel = bookingId => {
    if (!confirm(`Cancel booking ${bookingId}?`)) return;
    api(`/bookings/${bookingId}/cancel`, { method: 'PATCH' })
      .then(() => { setMsg(`${bookingId} cancelled`); load(); })
      .catch(e => setMsg(e.message));
  };
  if (!data) return <p className="error">{error || 'Loading your bookings…'}</p>;
  return <section className="booking-history-page">
    <div className="booking-history-heading">
      <div className="history-title">
        <span className="history-title-icon" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M18 10h31a5 5 0 0 1 5 5v8a8 8 0 0 0 0 16v8a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5v-8a8 8 0 0 0 0-16v-8a5 5 0 0 1 5-5Z" stroke="currentColor" strokeWidth="4" strokeDasharray="4 4" strokeLinejoin="round" /><path d="m29 22-7 10 8-1-1 11 12-15-9 1 3-6Z" fill="currentColor" /></svg></span>
        <div><h1>My <em>Bookings</em></h1><p>Your movie tickets and booking details</p></div>
      </div>
      <span className="history-count"><span aria-hidden="true">◷</span> Booking History</span>
    </div>
    {msg && <p className="history-message">{msg}</p>}
    {error && <p className="error">{error}</p>}
    {!data.length ? <div className="booking-empty">
      <span aria-hidden="true">▧</span><h2>No bookings yet</h2>
      <p>Your booked movie tickets will appear here.</p><button className="history-details-button" onClick={() => go('')}>Browse Movies <b>→</b></button>
    </div> : <div className="booking-history-grid">{data.map(b => {
      const confirmed = b.status === 'CONFIRMED';
      const seats = String(b.seats || '').split(',').map(seat => seat.trim()).filter(Boolean);
      const ticketPrice = Number(b.ticketPrice) || 0, discount = Number(b.discount) || 0, total = Number(b.totalAmount) || 0;
      return <article className="history-card" key={b.bookingId}>
        <div className="history-poster"><Poster title={b.movie} eager={false} /></div>
        <div className="history-card-body">
          <div className="history-card-top">
            <span className={`history-status ${confirmed ? '' : 'cancelled'}`}><i>{confirmed ? '✓' : '×'}</i>{confirmed ? 'Booking Confirmed!' : 'Booking Cancelled'}</span>
            <span className="history-booking-id">{b.bookingId}</span>
          </div>
          <h2>{b.movie}</h2>
          <div className="history-meta">
            <span><i aria-hidden="true">▦</i>{b.showDate}</span>
            <span><i aria-hidden="true">◷</i>{b.showTime}</span>
            <span><NavIcon name="location" />{seats.join(', ')}</span>
          </div>
          <div className="history-fares">
            <div><span><i aria-hidden="true">♧</i>Ticket Price</span><b>₹{ticketPrice.toFixed(0)}</b></div>
            <div><span><i aria-hidden="true">％</i>Discount{discount > 0 ? ' (15%)' : ''}</span><b>₹{discount.toFixed(0)}</b></div>
            <div className="history-total"><span><i aria-hidden="true">▣</i>Final Amount</span><b>₹{total.toFixed(0)}</b></div>
          </div>
          <div className="history-card-footer">
            <span className={`history-status footer-status ${confirmed ? '' : 'cancelled'}`}><i>{confirmed ? '✓' : '×'}</i>{confirmed ? 'CONFIRMED' : 'CANCELLED'}</span>
            {confirmed && <button className="history-cancel" onClick={() => cancel(b.bookingId)}>Cancel</button>}
            <button className="history-details-button" onClick={() => go('booking/' + b.bookingId)}>View Details <b>→</b></button>
          </div>
        </div>
      </article>;
    })}</div>}
    <div className="history-signoff"><i /><span><b>☆</b> Enjoy your movies!</span><i /></div>
  </section>;
}

function Offers() {
  return <section className="feature-page">
    <p className="eyebrow">MEMBER SAVINGS</p><h1>Offers for your next movie</h1>
    <p className="feature-intro">Save on group bookings with an automatic ticket discount.</p>
    <article className="offer-card">
      <div className="offer-value">15<small>% OFF</small></div>
      <div><span className="offer-label">GROUP BOOKING</span><h2>Book 4 or more seats</h2>
        <p>Get 15% off your ticket total. The discount is applied automatically when you select four or more seats.</p></div>
      <span className="offer-status">AVAILABLE</span>
    </article>
    <p className="feature-note">The final amount and discount are shown before you confirm your booking.</p>
  </section>;
}

function Help() {
  const questions = [
    ['How do I book tickets?', 'Choose a movie and showtime, sign in, select your seats, then proceed to booking.'],
    ['Do I need to sign in?', 'Yes. Sign in with your mobile number before selecting seats and confirming a booking.'],
    ['How much do tickets cost?', 'Tickets are ₹150 each. Book four or more seats in one booking to receive 15% off the ticket total.'],
    ['Can I cancel a booking?', 'Open My bookings while signed in and choose Cancel booking for a confirmed booking.']
  ];
  return <section className="feature-page">
    <p className="eyebrow">SUPPORT</p><h1>Help &amp; FAQs</h1>
    <p className="feature-intro">Quick answers about booking with ShowSpot.</p>
    <div className="faq-list">{questions.map(([question, answer]) =>
      <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    <button className="text-button" onClick={() => go('')}>← Back to movies</button>
  </section>;
}

function Notifications({ user }) {
  const key = `notifications:${user.id}`;
  const [preferences, setPreferences] = useState(() => ({
    bookingUpdates: true, showReminders: true, offers: false,
    ...JSON.parse(localStorage.getItem(key) || '{}')
  }));
  const update = name => setPreferences(current => {
    const next = { ...current, [name]: !current[name] };
    localStorage.setItem(key, JSON.stringify(next));
    return next;
  });
  const options = [
    ['bookingUpdates', 'Booking updates', 'Changes to your booking status'],
    ['showReminders', 'Show reminders', 'A reminder about your selected show'],
    ['offers', 'Offers and promotions', 'Movie deals and ticket offers']
  ];
  return <section className="feature-page">
    <p className="eyebrow">PREFERENCES</p><h1>Notifications</h1>
    <p className="feature-intro">Choose which updates you want to see in this demo.</p>
    <div className="notification-list">{options.map(([name, label, description]) =>
      <label className="notification-option" key={name}>
        <span><b>{label}</b><small>{description}</small></span>
        <input type="checkbox" checked={Boolean(preferences[name])} onChange={() => update(name)} />
      </label>)}</div>
    <p className="feature-note">Preferences are saved in this browser. Push and email notifications are not connected.</p>
  </section>;
}

function Profile({ onSave }) {
  const { data, error } = useLoad('/me');
  const [f, setF] = useState(null), [msg, setMsg] = useState('');
  useEffect(() => { if (data) setF(data); }, [data]);
  if (!f) return <p className="error">{error || 'Loading…'}</p>;
  const save = () => api('/me', { method: 'PUT', body: JSON.stringify({ name: f.name, email: f.email }) }).then(u => { onSave(u); setMsg('Profile saved'); }).catch(e => setMsg(e.message));
  return <div className="card auth"><h2>My profile</h2>
    {[['name', 'Full name'], ['email', 'Email']].map(([k, l]) => <label key={k}>{l}<input value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
    <p>Mobile: +91 {f.phone} (verified)</p><p>Total bookings: {f.bookings}</p><p>{msg}</p><button className="pink wide" onClick={save}>Save changes</button></div>;
}

function Settings({ signOut }) {
  const [light, setLight] = useState(document.body.classList.contains('light'));
  const toggle = () => { document.body.classList.toggle('light', !light); localStorage.setItem('theme', light ? 'dark' : 'light'); setLight(!light); };
  return <div className="card auth"><h2>Settings</h2><p><button className="wide" onClick={toggle}>Switch to {light ? 'dark' : 'light'} theme</button></p>
    <p><button className="wide" onClick={() => go('profile')}>Edit profile</button></p><button className="pink wide" onClick={signOut}>Sign out</button></div>;
}
if (localStorage.getItem('theme') === 'light') document.body.classList.add('light');

function NavIcon({ name }) {
  const paths = {
    movies: <><circle cx="12" cy="12" r="8.5" /><path d="m10 8 6 4-6 4z" /></>,
    bookings: <><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M8 3v4m8-4v4M4 10h16m-11 4h2m3 0h2m-7 4h2" /></>,
    calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M8 3v4m8-4v4M4 10h16m-9 4h.01M15 14h.01M11 17h.01M15 17h.01" /></>,
    offers: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a.6.6 0 0 1 0 .8Z" /><circle cx="7.5" cy="8" r="1" /></>,
    profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    location: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.4" /><path d="m16 16 4.2 4.2" /></>
  };
  return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function App() {
  const [menu, setMenu] = useState(false);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [favorites, setFavorites] = useState([]);
  const [movieQuery, setMovieQuery] = useState('');
  const [cinema, setCinema] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [hash, setHash] = useState(location.hash);
  useEffect(() => { const f = () => setHash(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => {
    if (!user) { setFavorites([]); return; }
    const saved = JSON.parse(localStorage.getItem(`favorites:${user.id}`) || '[]');
    setFavorites(Array.isArray(saved) ? saved : []);
  }, [user?.id]);
  const [page, id] = hash.slice(1).split('/');
  const onLogin = u => { localStorage.setItem('user', JSON.stringify(u)); setUser(u); if (page === 'login') go(''); };
  const signOut = () => api('/auth/logout', { method: 'POST' }).finally(() => { localStorage.removeItem('user'); setUser(null); go(''); });
  const toggleFavorite = title => setFavorites(current => {
    const next = current.includes(title) ? current.filter(name => name !== title) : [...current, title];
    localStorage.setItem(`favorites:${user.id}`, JSON.stringify(next));
    return next;
  });
  const needsLogin = !user && ['seats', 'booking', 'history', 'favorites', 'notifications', 'login', 'profile', 'settings'].includes(page);
  const moviesProps = { user, favorites, onToggleFavorite: toggleFavorite, query: movieQuery, setQuery: setMovieQuery, cinema, setCinema, locationOpen, setLocationOpen };
  return <div className={`layout premium-layout ${page === 'booking' ? 'ticket-mode' : ''}`}>
    <aside className="sidebar">
      <button className="sidebar-brand" onClick={() => go('')} aria-label="ShowSpot home">
        <span className="sidebar-brand-mark">▶</span><span>Show<span>Spot</span></span>
      </button>
      <nav className="sidebar-nav" aria-label="Main navigation">
        <button className={!page || page === 'favorites' ? 'active' : ''} onClick={() => go('')}><NavIcon name="movies" /><span>Movies</span></button>
        {user && <button className={page === 'history' ? 'active' : ''} onClick={() => go('history')}><NavIcon name="bookings" /><span>My Bookings</span></button>}
        <button className={page === 'offers' ? 'active' : ''} onClick={() => go('offers')}><NavIcon name="offers" /><span>Offers</span></button>
        {user && <button className={page === 'profile' ? 'active' : ''} onClick={() => go('profile')}><NavIcon name="profile" /><span>Profile</span></button>}
      </nav>
      <div className="sidebar-promo">
        <svg className="promo-clapper" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M9 24h44v31H9zM8 15l43-8 4 12-43 8z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
          <path d="m20 12 7 11m9-16 7 11m-17 18 7 6-7 6m18-12-7 6 7 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <b>Big Movies<br />Big Emotions</b><small>Only at ShowSpot</small>
        <div className="promo-seats" aria-hidden="true"><i /><i /><i /></div>
      </div>
    </aside>
    <div className="app-content">
      <div className="premium-topbar">
        {page === 'booking' && <button className="ticket-header-brand" onClick={() => go('')} aria-label="ShowSpot home"><span className="sidebar-brand-mark">▶</span><b>Show<span>Spot</span></b></button>}
        <label className="topbar-search"><NavIcon name="search" /><input aria-label="Search movies" placeholder="Search for movies..." value={movieQuery} onChange={e => setMovieQuery(e.target.value)} /></label>
        <div className="topbar-actions">
          <button className="topbar-location" onClick={() => { if (page) go(''); setLocationOpen(open => !open); }}>
            <NavIcon name="location" /><span>{cinema || 'Select location'}</span><span className="topbar-chevron">⌄</span>
          </button>
          <div className="who">{user ? <>
            <button className="avatar" aria-label="Account menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{user.name?.[0]?.toUpperCase() || 'U'}</button>
            {menu && <div className="menu" onClick={() => setMenu(false)}><b>{user.name}</b><small>{user.email}</small>
              {[['profile', 'My profile'], ['history', 'My bookings'], ['favorites', 'Favorites / Watchlist'], ['offers', 'Offers'], ['notifications', 'Notifications'], ['help', 'Help & FAQ'], ['settings', 'Settings']].map(([h, t]) => <button key={h} onClick={() => go(h)}>{t}</button>)}
              <button onClick={signOut}>Sign out</button></div>}</>
            : <button className="pink" onClick={() => go('login')}>Sign in</button>}</div>
        </div>
      </div>
      <main className="premium-main">{needsLogin ? <Auth onLogin={onLogin} /> : page === 'seats' ? <Seats key={id} id={id} user={user} favorites={favorites} onToggleFavorite={toggleFavorite} /> :
        page === 'booking' ? <Confirmation id={id} /> : page === 'history' ? <History user={user} /> :
        page === 'favorites' ? <Movies key="favorites" {...moviesProps} favoritesOnly /> :
        page === 'offers' ? <Offers /> : page === 'notifications' ? <Notifications user={user} /> : page === 'help' ? <Help /> :
        page === 'profile' ? <Profile onSave={onLogin} /> : page === 'settings' ? <Settings signOut={signOut} /> :
        <Movies key="movies" {...moviesProps} />}</main>
    </div>
  </div>;
}
createRoot(document.getElementById('root')).render(<App />);
