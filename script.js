const DEMO_MOVIES = [
  { id:1, title:"The Salt Line", year:2019, director:"Rosa Ibáñez", cast:"Iñaki Ferrer, June Okafor", genre:"Drama", mood:["Reflective","Rainy Day"], runtime:118, rating:8.4, color1:"#3a2e1a", color2:"#12141C",
    synopsis:"A retired lighthouse keeper returns to the coastal town she fled decades ago, and finds the harbor — and the people who never left — waiting exactly where she left them." },
  { id:2, title:"Static & Bone", year:2021, director:"Marcus Ferro", cast:"Delia Vance, Tomasz Krol", genre:"Thriller", mood:["Tense","Late Night"], runtime:104, rating:8.1, color1:"#241820", color2:"#12141C",
    synopsis:"A radio repairman starts picking up transmissions from a station that went dark eleven years ago, broadcasting on a frequency that shouldn't exist." },
  { id:3, title:"Paper Weather", year:2018, director:"Hana Suzuki", cast:"Aki Morimoto, Lila Chen", genre:"Comedy", mood:["Cozy","Feel Good"], runtime:96, rating:7.6, color1:"#2a2e18", color2:"#12141C",
    synopsis:"A weather forecaster whose predictions are always wrong falls for a meteorologist whose predictions are always right, and neither will admit which one they'd rather be." },
  { id:4, title:"The Long Corridor", year:2022, director:"Amara Osei", cast:"Femi Adeyemi, Grace Nwosu", genre:"Horror", mood:["Tense","Late Night"], runtime:101, rating:8.3, color1:"#1a1418", color2:"#12141C",
    synopsis:"Hospital night-shift workers start noticing that the corridor between wards is three doors longer than it was yesterday." },
  { id:5, title:"Runner's Almanac", year:2020, director:"Priya Nair", cast:"Devan Sharma, Wren Ashby", genre:"Drama", mood:["Uplifting","Feel Good"], runtime:112, rating:7.9, color1:"#182a24", color2:"#12141C",
    synopsis:"A washed-up marathoner agrees to coach the slowest kid on his estranged daughter's track team, and neither of them expects to finish the season friends." },
  { id:6, title:"Two Ledgers", year:2017, director:"Simone Aubert", cast:"Noor Haddad, Elliot Vance", genre:"Drama", mood:["Reflective"], runtime:128, rating:8.6, color1:"#241818", color2:"#12141C",
    synopsis:"Twin accountants inherit their father's failing firm and discover his real business was never the one on the books." },
  { id:7, title:"Cassette Kingdom", year:2023, director:"Theo Marsh", cast:"Ola Bello, Kit Sandoval", genre:"Comedy", mood:["Cozy","Feel Good"], runtime:99, rating:7.3, color1:"#2a2418", color2:"#12141C",
    synopsis:"A record-store clerk inherits a mixtape collection that supposedly predicted every major event of the last thirty years, one track at a time." },
  { id:8, title:"Undertow Season", year:2019, director:"Marisol Reyes", cast:"Caleb Yun, Talia Brandt", genre:"Thriller", mood:["Tense"], runtime:109, rating:7.8, color1:"#141e2a", color2:"#12141C",
    synopsis:"A marine biologist's routine tagging survey turns into a manhunt when she films something in the strait that the coast guard insists doesn't exist." },
  { id:9, title:"The Understudy's Understudy", year:2021, director:"Beatrix Lang", cast:"Sana Farouk, Milo Trent", genre:"Comedy", mood:["Feel Good"], runtime:93, rating:7.1, color1:"#241f2a", color2:"#12141C",
    synopsis:"Third in line to play Hamlet, an actor discovers the entire production has been secretly rewritten by the stage manager for a decade." },
  { id:10, title:"Quiet Ordnance", year:2016, director:"Karim Al-Sayed", cast:"Nadia Popescu, Josiah Kane", genre:"Action", mood:["Tense","Late Night"], runtime:122, rating:8.0, color1:"#2a1414", color2:"#12141C",
    synopsis:"A demolitions engineer comes out of retirement for one last job, defusing not bombs but the reputation of the daughter who followed her into the trade." },
  { id:11, title:"Migratory Habits", year:2022, director:"Elin Solberg", cast:"Iris Njoku, Pavel Volkov", genre:"Drama", mood:["Reflective","Rainy Day"], runtime:115, rating:8.2, color1:"#182024", color2:"#12141C",
    synopsis:"An ornithologist tracking a single arctic tern's migration slowly realizes she's mapping her mother's last year alive instead." },
  { id:12, title:"Half-Price Heist", year:2020, director:"Diego Salazar", cast:"Yuki Tanaka, Bram Costa", genre:"Action", mood:["Uplifting","Feel Good"], runtime:107, rating:7.5, color1:"#241a14", color2:"#12141C",
    synopsis:"Four discount-store employees plan an after-hours job on their own store, convinced the real crime is what management's been doing to their hours." },
];

const MOODS = ["Cozy","Tense","Reflective","Uplifting","Feel Good","Late Night","Rainy Day"];
let GENRES = ["Drama","Comedy","Thriller","Horror","Action"];
let MOVIES = DEMO_MOVIES;

let state = { mood:null, genre:null, search:"", saved:new Set() };
let storageReady = false;

async function loadWatchlist(){
  try{
    const raw = localStorage.getItem('watchlist');
    if(raw){
      const ids = JSON.parse(raw);
      state.saved = new Set(ids);
    }
  }catch(err){
    // no watchlist saved yet, or storage unavailable — start empty
  }
  storageReady = true;
  render();
}

async function saveWatchlist(){
  try{
    localStorage.setItem('watchlist', JSON.stringify([...state.saved]));
  }catch(err){
    console.error('Could not save watchlist:', err);
  }
}

function posterGradient(m){
  return `linear-gradient(160deg, ${m.color1}, ${m.color2})`;
}
function posterStyle(m){
  if(m.poster) return `background-image:url('${m.poster}'); background-size:cover; background-position:center;`;
  return `background:${posterGradient(m)}`;
}

/* ---------- TMDB integration (via proxy worker — key never reaches the browser) ---------- */
// Replace this with your deployed worker URL, e.g. 'https://your-worker.yourname.workers.dev'
const WORKER_BASE = 'https://movie-system.sarayuanand3751.workers.dev';

let liveMode = false;
let genreIdToName = {};
let genreNameToId = {};
let realPopularMovies = null;
let searchDebounceTimer = null;

const GENRE_MOOD_MAP = {
  "Action":["Uplifting","Late Night"], "Adventure":["Uplifting","Feel Good"],
  "Comedy":["Feel Good","Cozy"], "Crime":["Tense","Late Night"],
  "Drama":["Reflective","Rainy Day"], "Horror":["Tense","Late Night"],
  "Thriller":["Tense","Late Night"], "Romance":["Cozy","Feel Good"],
  "Family":["Cozy","Feel Good"], "Fantasy":["Uplifting","Feel Good"],
  "Science Fiction":["Reflective","Tense"], "Mystery":["Tense","Reflective"],
  "Animation":["Feel Good","Cozy"], "War":["Reflective","Tense"],
  "History":["Reflective"], "Music":["Feel Good","Uplifting"],
  "Documentary":["Reflective"], "Western":["Late Night","Tense"]
};

async function tmdbFetch(path, params={}){
  const url = new URL(`${WORKER_BASE}${path}`);
  Object.entries(params).forEach(([k,v])=> url.searchParams.set(k, v));
  const res = await fetch(url.toString());
  if(!res.ok) throw new Error(`TMDB request failed (${res.status})`);
  return res.json();
}

async function loadGenreMap(){
  const data = await tmdbFetch('/genre/movie/list');
  genreIdToName = {};
  genreNameToId = {};
  data.genres.forEach(g=>{
    genreIdToName[g.id] = g.name;
    genreNameToId[g.name.toLowerCase()] = g.id;
  });
}

function moodsForGenreNames(names){
  const set = new Set();
  names.forEach(n=> (GENRE_MOOD_MAP[n]||[]).forEach(mo=> set.add(mo)));
  if(set.size === 0) set.add('Reflective');
  return [...set];
}

function transformTMDBMovie(raw){
  const genreNames = (raw.genre_ids || []).map(id=> genreIdToName[id]).filter(Boolean);
  return {
    id: raw.id,
    title: raw.title,
    year: raw.release_date ? raw.release_date.slice(0,4) : "—",
    director: null,
    cast: null,
    genre: genreNames[0] || "Drama",
    allGenres: genreNames.length ? genreNames : ["Drama"],
    mood: moodsForGenreNames(genreNames.length ? [genreNames[0]] : []),
    runtime: null,
    rating: (typeof raw.vote_average === 'number') ? Math.round(raw.vote_average*10)/10 : null,
    poster: raw.poster_path ? `https://image.tmdb.org/t/p/w500${raw.poster_path}` : null,
    color1:"#20242f", color2:"#14181C",
    synopsis: (raw.overview && raw.overview.trim()) ? raw.overview : "No synopsis available yet."
  };
}

async function fetchPopularMovies(){
  const [p1, p2] = await Promise.all([
    tmdbFetch('/movie/popular', {page:1}),
    tmdbFetch('/movie/popular', {page:2})
  ]);
  return [...p1.results, ...p2.results].map(transformTMDBMovie);
}

// Searches by title AND genre name AND director/actor name, then merges results.
// (TMDB's /search/movie only matches titles, so genre/person matches need extra calls.)
async function fetchSearchMovies(query){
  const q = query.trim();
  const calls = [
    tmdbFetch('/search/movie', {query:q}).then(d=>d.results).catch(()=>[])
  ];

  const genreId = Object.entries(genreNameToId).find(([name]) => name.includes(q.toLowerCase()));
  if(genreId){
    calls.push(
      tmdbFetch('/discover/movie', {with_genres:genreId[1], sort_by:'popularity.desc'})
        .then(d=>d.results).catch(()=>[])
    );
  }

  calls.push(
    tmdbFetch('/search/person', {query:q}).then(async d=>{
      const person = d.results && d.results[0];
      if(!person) return [];
      const discover = await tmdbFetch('/discover/movie', {with_people:person.id, sort_by:'popularity.desc'});
      return discover.results;
    }).catch(()=>[])
  );

  const resultSets = await Promise.all(calls);
  const merged = {};
  resultSets.flat().forEach(r=>{ merged[r.id] = r; });
  return Object.values(merged).map(transformTMDBMovie);
}

function rebuildGenreChipsFromPool(pool){
  const counts = {};
  pool.forEach(m=> counts[m.genre] = (counts[m.genre]||0)+1);
  GENRES = Object.entries(counts).sort((a,b)=> b[1]-a[1]).map(([g])=> g).slice(0,6);
  const genreRow = document.getElementById('genreRow');
  genreRow.querySelectorAll('.chip').forEach(c=> c.remove());
  state.genre = null;
  GENRES.forEach(g=>{
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = g;
    b.setAttribute('aria-pressed','false');
    b.onclick = ()=>{ state.genre = state.genre===g ? null : g; renderChips2(); render(); };
    genreRow.appendChild(b);
  });
}

async function initLiveData(){
  const statusEl = document.getElementById('apiStatus');
  try{
    await loadGenreMap();
    const pool = await fetchPopularMovies();
    realPopularMovies = pool;
    MOVIES = pool;
    liveMode = true;
    rebuildGenreChipsFromPool(pool);
    statusEl.textContent = 'Live TMDB data';
    statusEl.classList.add('connected');
    render();
  }catch(err){
    console.error(err);
    liveMode = false;
    statusEl.textContent = 'Demo mode — sample titles';
  }
}

function renderChips(){
  const moodRow = document.getElementById('moodRow');
  MOODS.forEach(m=>{
    const b = document.createElement('button');
    b.className = 'chip mood-chip';
    b.textContent = m;
    b.setAttribute('aria-pressed','false');
    b.onclick = ()=>{
      state.mood = state.mood===m ? null : m;
      renderChips2(); render();
    };
    moodRow.appendChild(b);
  });
  const genreRow = document.getElementById('genreRow');
  GENRES.forEach(g=>{
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = g;
    b.setAttribute('aria-pressed','false');
    b.onclick = ()=>{
      state.genre = state.genre===g ? null : g;
      renderChips2(); render();
    };
    genreRow.appendChild(b);
  });
}

function renderChips2(){
  document.querySelectorAll('#moodRow .chip').forEach(b=>{
    const on = b.textContent === state.mood;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  });
  document.querySelectorAll('#genreRow .chip').forEach(b=>{
    const on = b.textContent === state.genre;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  });
}

function matchScore(m){
  let score = 72;
  if(state.mood && m.mood.includes(state.mood)) score += 18;
  if(state.genre && m.genre === state.genre) score += 10;
  score += Math.round((m.rating - 7) * 3);
  return Math.max(70, Math.min(99, score));
}

function filtered(){
  return MOVIES.filter(m=>{
    if(state.mood && !m.mood.includes(state.mood)) return false;
    if(state.genre && m.genre !== state.genre) return false;
    if(state.search && !liveMode){
      const q = state.search.toLowerCase();
      const inTitle = m.title.toLowerCase().includes(q);
      const inDirector = m.director ? m.director.toLowerCase().includes(q) : false;
      const inCast = m.cast ? m.cast.toLowerCase().includes(q) : false;
      const genres = m.allGenres || [m.genre];
      const inGenre = genres.some(g=> g.toLowerCase().includes(q));
      if(!(inTitle || inDirector || inCast || inGenre)) return false;
    }
    return true;
  });
}

function render(){
  const grid = document.getElementById('grid');
  const list = filtered().sort((a,b)=> matchScore(b) - matchScore(a));
  document.getElementById('resultCount').textContent =
    list.length ? `${list.length} stub${list.length===1?'':'s'} printed` : '';

  grid.innerHTML = '';
  if(list.length === 0){
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
      <div class="marquee-title-sm">HOUSE LIGHTS UP</div>
      <p>Nothing matches that combination tonight. Try a different mood or clear the filters.</p>
    </div>`;
    return;
  }

  list.forEach((m, idx)=>{
    const stub = document.createElement('div');
    stub.className = 'stub';
    stub.tabIndex = 0;
    stub.setAttribute('role','button');
    stub.setAttribute('aria-label', `Open details for ${m.title}`);
    const saved = state.saved.has(m.id);
    stub.innerHTML = `
      <div class="stub-poster" style="${posterStyle(m)}">
        <span class="stub-genre-tag">${m.genre}</span>
        <span class="stub-year">${m.year}${m.director ? ' &middot; '+m.director : ''}</span>
      </div>
      <div class="perforation"></div>
      <div class="stub-body">
        <h3 class="stub-title">${m.title}</h3>
        <div class="stub-meta">
          <span class="stub-number">STUB №${String(m.id).padStart(4,'0')}</span>
          <span class="match-stamp">${matchScore(m)}% MATCH</span>
        </div>
        <p class="stub-synopsis">${m.synopsis}</p>
        <div class="stub-footer">
          <span class="runtime-tag">${m.runtime ? m.runtime+' min' : (m.rating ? '★ '+m.rating : '')}</span>
          <button class="watch-toggle ${saved?'saved':''}" data-id="${m.id}" aria-pressed="${saved}">
            <span class="punch"></span> ${saved? 'ON WATCHLIST':'ADD TO WATCHLIST'}
          </button>
        </div>
      </div>
    `;
    stub.addEventListener('click', (e)=>{
      if(e.target.closest('.watch-toggle')) return;
      openModal(m);
    });
    stub.addEventListener('keydown', (e)=>{
      if(e.key==='Enter' || e.key===' '){ e.preventDefault(); openModal(m); }
    });
    stub.querySelector('.watch-toggle').addEventListener('click', (e)=>{
      e.stopPropagation();
      toggleSaved(m.id);
    });
    grid.appendChild(stub);
  });
}

function toggleSaved(id){
  if(state.saved.has(id)) state.saved.delete(id);
  else state.saved.add(id);
  saveWatchlist();
  render();
}

async function openModal(m){
  const overlay = document.getElementById('overlay');
  const modal = document.getElementById('modal');
  const saved = state.saved.has(m.id);
  const needsDetails = liveMode && (m.director === null || m.runtime === null);
  modal.innerHTML = `
    <div class="modal-poster" style="${posterStyle(m)}">
      <button class="modal-close" id="modalClose" aria-label="Close">✕</button>
      <h2 class="modal-title">${m.title}</h2>
    </div>
    <div class="modal-body">
      <div class="modal-meta-row">
        <span>${matchScore(m)}% match</span>
        <span>${m.genre}</span>
        <span>${m.year}</span>
        <span id="modalRuntime">${m.runtime ? m.runtime+' min' : (needsDetails ? 'Loading…' : '—')}</span>
        <span>★ ${m.rating ?? '—'}</span>
      </div>
      <p class="modal-synopsis" id="modalSynopsis">${m.synopsis}<br><br>${
        needsDetails ? 'Loading cast &amp; director…' : `Directed by ${m.director}. Starring ${m.cast}.`
      }</p>
      <div class="modal-actions">
        <button class="primary" id="modalWatch">${saved ? 'Remove from watchlist' : 'Add to watchlist'}</button>
        <button id="modalClose2">Close</button>
      </div>
    </div>
  `;
  overlay.classList.add('open');
  document.getElementById('modalClose').onclick = closeModal;
  document.getElementById('modalClose2').onclick = closeModal;
  document.getElementById('modalWatch').onclick = ()=>{ toggleSaved(m.id); closeModal(); };
  overlay.onclick = (e)=>{ if(e.target === overlay) closeModal(); };
  document.addEventListener('keydown', escClose);

  if(needsDetails){
    try{
      const details = await tmdbFetch(`/movie/${m.id}`, {append_to_response:'credits'});
      const directorObj = details.credits && details.credits.crew
        ? details.credits.crew.find(c=> c.job === 'Director') : null;
      const director = directorObj ? directorObj.name : 'Unknown';
      const castNames = details.credits && details.credits.cast
        ? details.credits.cast.slice(0,3).map(c=> c.name).join(', ') : 'Unknown';
      m.director = director;
      m.cast = castNames;
      m.runtime = details.runtime || m.runtime;
      const runtimeEl = document.getElementById('modalRuntime');
      if(runtimeEl) runtimeEl.textContent = m.runtime ? `${m.runtime} min` : '—';
      const synEl = document.getElementById('modalSynopsis');
      if(synEl) synEl.innerHTML = `${m.synopsis}<br><br>Directed by ${director}. Starring ${castNames}.`;
    }catch(err){
      console.error(err);
      const synEl = document.getElementById('modalSynopsis');
      if(synEl) synEl.innerHTML = `${m.synopsis}<br><br>Credits unavailable right now.`;
    }
  }
}
function escClose(e){ if(e.key === 'Escape') closeModal(); }
function closeModal(){
  document.getElementById('overlay').classList.remove('open');
  document.removeEventListener('keydown', escClose);
}

document.getElementById('searchInput').addEventListener('input', (e)=>{
  state.search = e.target.value;
  if(liveMode){
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(async ()=>{
      const q = state.search.trim();
      try{
        if(q){
          MOVIES = await fetchSearchMovies(q);
        }else if(realPopularMovies){
          MOVIES = realPopularMovies;
        }
      }catch(err){ console.error(err); }
      render();
    }, 400);
  }else{
    render();
  }
});

document.getElementById('surpriseBtn').addEventListener('click', ()=>{
  const list = filtered().length ? filtered() : MOVIES;
  const pick = list[Math.floor(Math.random()*list.length)];
  openModal(pick);
});

renderChips();
render();
loadWatchlist();
initLiveData();