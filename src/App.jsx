import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AudioLines, BookOpen, Check, ChevronLeft, ChevronRight, Clock3, Heart,
  Headphones, Home, Library, ListMusic, Moon, MoonStar, Pause, Play,
  Shuffle, SkipBack, SkipForward, Sparkles, Star, TimerReset, Volume2, X
} from 'lucide-react'
import { stories, thoughts } from './data/library'

const STORAGE_KEY = 'little-dreams-progress-v1'
const readSaved = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { heard: [], favorites: [], history: [] } }
  catch { return { heard: [], favorites: [], history: [] } }
}
const formatTime = (seconds) => {
  if (!Number.isFinite(seconds)) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

function Cover({ art = 'moon', small = false }) {
  return <div className={`cover cover-${art} ${small ? 'cover-small' : ''}`} aria-hidden="true">
    {art === 'garden' ? <><span className="cover-flower">✿</span><span className="cover-leaf">⌁</span></> :
     art === 'stars' ? <><span className="cover-star">✦</span><span className="cover-star two">✧</span><span className="cover-star three">·</span></> :
     art === 'forest' ? <><span className="cover-tree">♧</span><span className="cover-moon">☾</span></> :
     <><span className="cover-moon">☾</span><span className="cover-star">✦</span></>}
  </div>
}

function App() {
  const [page, setPage] = useState('home')
  const [saved, setSaved] = useState(readSaved)
  const [activeStory, setActiveStory] = useState(null)
  const [activeThought, setActiveThought] = useState(null)
  const [recordingIndex, setRecordingIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [shuffle, setShuffle] = useState(false)
  const [queue, setQueue] = useState([])
  const [timerMinutes, setTimerMinutes] = useState(0)
  const [timerRemaining, setTimerRemaining] = useState(0)
  const [timerOpen, setTimerOpen] = useState(false)
  const [showAllGenres, setShowAllGenres] = useState(false)
  const audioRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)) }, [saved])
  const allStories = stories
  const selected = activeStory || activeThought
  const recordings = selected?.recordings || []
  const activeRecording = recordings[recordingIndex]
  const isThought = Boolean(activeThought)

  const genres = useMemo(() => ['All stories', ...new Set(stories.map(s => s.genre))], [])
  const [genre, setGenre] = useState('All stories')
  const visibleStories = genre === 'All stories' ? stories : stories.filter(s => s.genre === genre)
  const heardCount = saved.heard.length
  const favoriteStories = stories.filter(s => saved.favorites.includes(s.id))
  const recentStories = stories.filter(s => saved.history.includes(s.id)).slice(0, 3)

  const persistHistory = (id) => setSaved(prev => ({ ...prev, history: [id, ...prev.history.filter(x => x !== id)].slice(0, 20) }))
  const markHeard = (id) => setSaved(prev => ({ ...prev, heard: prev.heard.includes(id) ? prev.heard : [...prev.heard, id] }))
  const toggleFavorite = (id) => setSaved(prev => ({ ...prev, favorites: prev.favorites.includes(id) ? prev.favorites.filter(x => x !== id) : [...prev.favorites, id] }))

  const stopPlayback = () => {
    if (audioRef.current) audioRef.current.pause()
    setIsPlaying(false)
  }
  const openStory = (story) => {
    stopPlayback()
    setActiveStory(story); setActiveThought(null); setRecordingIndex(0)
    setCurrentTime(0); setDuration(0); persistHistory(story.id)
    setQueue([story.id])
    setPage('stories')
  }
  const openThought = (thought) => {
    stopPlayback()
    setActiveThought(thought); setActiveStory(null); setRecordingIndex(0)
    setCurrentTime(0); setDuration(0); setPage('thoughts')
  }
  const closePlayer = () => { stopPlayback(); setActiveStory(null); setActiveThought(null); setCurrentTime(0) }

  const playNextRecording = () => {
    if (recordingIndex < recordings.length - 1) {
      setRecordingIndex(i => i + 1)
      setCurrentTime(0)
    } else if (activeStory) {
      markHeard(activeStory.id)
      if (queue.length > 1) {
        const nextId = queue[1]
        const nextStory = stories.find(s => s.id === nextId)
        if (nextStory) { setActiveStory(nextStory); setRecordingIndex(0); setQueue(q => q.slice(1)); persistHistory(nextId) }
        else stopPlayback()
      } else {
        stopPlayback()
      }
    } else stopPlayback()
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !activeRecording?.src) return
    audio.src = activeRecording.src
    audio.load()
    if (isPlaying) audio.play().catch(() => setIsPlaying(false))
  }, [activeRecording?.src, recordingIndex])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !activeRecording?.src) return
    if (isPlaying) audio.play().catch(() => setIsPlaying(false))
    else audio.pause()
  }, [isPlaying, activeRecording?.src])

  const timerSet = timerRemaining > 0
  const timerCounting = timerSet && isPlaying

  useEffect(() => {
    if (!timerCounting) return
    timerRef.current = window.setInterval(() => {
      setTimerRemaining(t => {
        if (t <= 1) { stopPlayback(); return 0 }
        return t - 1
      })
    }, 1000)
    return () => window.clearInterval(timerRef.current)
  }, [timerCounting])

  const startTimer = (minutes) => {
    setTimerMinutes(minutes)
    setTimerRemaining(minutes * 60)
    setTimerOpen(false)
  }
  const clearTimer = () => {
    setTimerMinutes(0)
    setTimerRemaining(0)
    setTimerOpen(false)
  }
  const playStory = (story) => {
    const playable = story.recordings?.length
    if (!playable) { openStory(story); return }
    openStory(story); setIsPlaying(true)
  }
  const shuffleStories = (unheardOnly = false) => {
    let candidates = stories.filter(s => s.recordings?.length && (!unheardOnly || !saved.heard.includes(s.id)))
    if (!candidates.length) { setPage('stories'); return }
    candidates = [...candidates].sort(() => Math.random() - 0.5)
    const first = candidates[0]
    setQueue(candidates.map(s => s.id))
    setActiveStory(first); setActiveThought(null); setRecordingIndex(0)
    persistHistory(first.id); setPage('stories'); setIsPlaying(true)
  }
  const togglePlay = () => {
    if (!selected) return
    if (!recordings.length) return
    setIsPlaying(v => !v)
  }
  const onEnded = () => playNextRecording()
  const onLoaded = () => setDuration(audioRef.current?.duration || 0)
  const onTime = () => setCurrentTime(audioRef.current?.currentTime || 0)
  const seek = (e) => {
    const value = Number(e.target.value)
    if (audioRef.current) audioRef.current.currentTime = value
    setCurrentTime(value)
  }

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'stories', label: 'Stories', icon: BookOpen },
    { id: 'thoughts', label: 'My thoughts', icon: Sparkles },
    { id: 'heard', label: 'Heard', icon: Check },
  ]

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => setPage('home')} aria-label="little dreams home">
        <span className="brand-mark"><MoonStar size={19}/></span>
        <span>little <i>dreams</i></span>
      </button>
      <nav className="desktop-nav" aria-label="Main navigation">
        {navItems.map(item => <button key={item.id} className={page === item.id ? 'nav-link active' : 'nav-link'} onClick={() => setPage(item.id)}>
          <item.icon size={16}/>{item.label}
        </button>)}
      </nav>
      <button className="shuffle-top" onClick={() => shuffleStories(true)}><Shuffle size={15}/> Surprise me</button>
    </header>

    <main>
      {page === 'home' && <section className="home-page">
        <div className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line"/> YOUR LITTLE CORNER OF THE WORLD</div>
            <h1>Tonight, let's go<br/><em>somewhere magical.</em></h1>
            <p>A story, a soft voice, and nothing else to worry about.</p>
            <div className="hero-actions">
              <button className="button-primary" onClick={() => setPage('stories')}><BookOpen size={17}/> Find a story</button>
              <button className="button-quiet" onClick={() => shuffleStories(true)}><Shuffle size={16}/> Surprise me</button>
            </div>
            <div className="hero-note"><Heart size={14}/> made with a little love, just for you</div>
          </div>
          <div className="hero-art">
            <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
            <div className="art-moon">☾</div><span className="art-star star-a">✦</span><span className="art-star star-b">✧</span><span className="art-star star-c">·</span>
            <div className="art-hill hill-back"/><div className="art-hill hill-front"/>
            <div className="art-caption">a little story<br/>before sleep</div>
          </div>
        </div>

        <section className="section-block">
          <div className="section-heading"><div><span className="eyebrow">A PLACE TO BEGIN</span><h2>Find your kind of story</h2></div><button className="text-link" onClick={() => setPage('stories')}>All stories <ChevronRight size={16}/></button></div>
          <div className="genre-grid">
            {genres.slice(1).map((g, i) => <button className={`genre-tile genre-${i}`} key={g} onClick={() => {setGenre(g); setPage('stories')}}>
              <span className="genre-symbol">{['✧','❀','☾','♧'][i % 4]}</span><span>{g}</span><ChevronRight size={15}/>
            </button>)}
          </div>
        </section>

        <section className="section-block">
          <div className="section-heading"><div><span className="eyebrow">PICK UP WHEREVER YOU LIKE</span><h2>A few little adventures</h2></div><button className="text-link" onClick={() => setPage('stories')}>Browse library <ChevronRight size={16}/></button></div>
          <div className="story-grid">
            {stories.slice(0, 3).map(story => <StoryCard key={story.id} story={story} heard={saved.heard.includes(story.id)} favorite={saved.favorites.includes(story.id)} onOpen={() => openStory(story)} onFavorite={() => toggleFavorite(story.id)}/>)}
          </div>
        </section>

        <section className="thought-banner">
          <div className="thought-icon"><AudioLines size={25}/></div>
          <div><span className="eyebrow">A LITTLE DETOUR</span><h2>Not quite a story. Just me.</h2><p>Random thoughts, tiny updates, and things I wanted to tell you.</p></div>
          <button className="button-outline" onClick={() => setPage('thoughts')}>Listen in <ChevronRight size={16}/></button>
        </section>
      </section>}

      {page === 'stories' && <section className="content-page">
        <PageIntro eyebrow="THE STORY LIBRARY" title="Choose an adventure." subtitle="Take your time. There's no hurry to get anywhere."/>
        <div className="filter-row">{genres.map(g => <button key={g} className={genre === g ? 'filter-chip selected' : 'filter-chip'} onClick={() => setGenre(g)}>{g}</button>)}
          <button className="shuffle-inline" onClick={() => shuffleStories(true)}><Shuffle size={15}/> Shuffle unheard</button>
        </div>
        <div className="story-grid story-grid-large">
          {visibleStories.map(story => <StoryCard key={story.id} story={story} heard={saved.heard.includes(story.id)} favorite={saved.favorites.includes(story.id)} onOpen={() => openStory(story)} onFavorite={() => toggleFavorite(story.id)}/>)}
        </div>
      </section>}

      {page === 'thoughts' && <section className="content-page">
        <PageIntro eyebrow="FROM THE AUTHOR" title="A few random thoughts." subtitle="Little pieces of my day, saved here for whenever you want them."/>
        <div className="thought-list">
          {thoughts.map((thought, i) => <article className="thought-card" key={thought.id}>
            <div className="thought-card-icon"><AudioLines size={23}/></div><div className="thought-card-copy"><span className="eyebrow">{thought.date}</span><h3>{thought.title}</h3><p>{thought.description}</p><span className="tiny-muted">{thought.recordings.length ? `${thought.recordings.length} voice notes` : 'Waiting for its first voice note'}</span></div>
            <button className="round-button" onClick={() => openThought(thought)} aria-label={`Open ${thought.title}`}><Play size={17}/></button>
          </article>)}
        </div>
        <p className="editor-note">These are your private little audio postcards. Add recordings in <code>src/data/library.js</code> when you're ready.</p>
      </section>}

      {page === 'heard' && <section className="content-page">
        <PageIntro eyebrow="YOUR LISTENING NOOK" title="Stories you've heard." subtitle="A little collection of places you've already visited."/>
        <div className="progress-summary"><div className="progress-number">{heardCount.toString().padStart(2, '0')}</div><div><strong>stories heard</strong><span>Every listen is a little journey.</span></div><div className="progress-flower">✿</div></div>
        <h3 className="subheading">Your favorites</h3>
        {favoriteStories.length ? <div className="story-grid">{favoriteStories.map(story => <StoryCard key={story.id} story={story} heard={saved.heard.includes(story.id)} favorite onOpen={() => openStory(story)} onFavorite={() => toggleFavorite(story.id)}/>)}</div> : <EmptyState icon={<Heart/>} title="No favorites just yet" text="Tap the little heart on a story to keep it close."/>}
        <h3 className="subheading">Completed stories</h3>
        {stories.filter(s => saved.heard.includes(s.id)).length ? <div className="story-grid">{stories.filter(s => saved.heard.includes(s.id)).map(story => <StoryCard key={story.id} story={story} heard favorite={saved.favorites.includes(story.id)} onOpen={() => openStory(story)} onFavorite={() => toggleFavorite(story.id)}/>)}</div> : <EmptyState icon={<BookOpen/>} title="Your story shelf is waiting" text="When a story reaches its final recording, it'll appear here."/>}
      </section>}
    </main>

    {selected && <section className="player-dock" aria-label="Audio player">
      <div className="player-story">
        <Cover art={selected.art || 'stars'} small/>
        <div className="player-title"><strong>{selected.title}</strong><span>{activeRecording?.label || (recordings.length ? `Recording ${recordingIndex + 1} of ${recordings.length}` : 'Your next bedtime listen')}</span></div>
      </div>
      <div className="player-main">
        <div className="player-controls">
          <button className={shuffle ? 'icon-control active' : 'icon-control'} onClick={() => setShuffle(v => !v)} title="Toggle shuffle"><Shuffle size={16}/></button>
          <button className="icon-control" onClick={() => { if (recordingIndex > 0) setRecordingIndex(i => i - 1); else if (audioRef.current) audioRef.current.currentTime = 0 }} title="Previous recording"><SkipBack size={17}/></button>
          <button className="play-button" onClick={togglePlay} disabled={!recordings.length} title={isPlaying ? 'Pause' : 'Play'}>{isPlaying ? <Pause size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>}</button>
          <button className="icon-control" onClick={playNextRecording} title="Next recording"><SkipForward size={17}/></button>
        </div>
        <div className="seek-row"><span>{formatTime(currentTime)}</span><input aria-label="Seek audio" type="range" min="0" max={duration || 1} value={Math.min(currentTime, duration || 1)} onChange={seek}/><span>{formatTime(duration)}</span></div>
        {!recordings.length && <div className="player-hint">Add MP3 recordings to this story in <code>src/data/library.js</code> to enable playback.</div>}
      </div>
      <div className="player-extra">
        <div className="timer-anchor">
          <button
            type="button"
            className={timerSet ? 'timer-chip active' : 'timer-chip'}
            onClick={() => setTimerOpen(v => !v)}
            aria-expanded={timerOpen}
            aria-haspopup="dialog"
            title={timerSet
              ? (timerCounting
                ? `${formatTime(timerRemaining)} remaining`
                : `${formatTime(timerRemaining)} set — press play to start the countdown`)
              : 'Choose how long stories should play'}
          >
            <Clock3 size={15} aria-hidden />
            <span>{timerSet
              ? (timerCounting
                ? <><strong>{formatTime(timerRemaining)}</strong> left</>
                : <><strong>{formatTime(timerRemaining)}</strong> · play to start</>)
              : 'Set sleep timer'}</span>
          </button>
          {timerOpen && <div className="timer-popover" role="dialog" aria-label="Sleep timer">
            <div className="timer-popover-head"><strong>Sleep timer</strong><button type="button" onClick={() => setTimerOpen(false)} aria-label="Close"><X size={15}/></button></div>
            {timerSet && <p className="timer-status">{timerCounting
              ? `${formatTime(timerRemaining)} left — playback will pause when it reaches zero.`
              : `${formatTime(timerRemaining)} set — countdown starts when you press play.`}</p>}
            <p className="timer-help">Time only counts down while audio is playing. When it hits zero, playback pauses.</p>
            <div className="timer-options" role="group" aria-label="Timer length">{[15, 30, 45, 60, 90].map(n => (
              <button key={n} type="button" className={timerMinutes === n && timerSet ? 'selected' : undefined} onClick={() => startTimer(n)}>{n} min</button>
            ))}</div>
            {timerSet && <button type="button" className="timer-end" onClick={clearTimer}>Cancel timer</button>}
          </div>}
        </div>
        <button type="button" className="icon-control close-player" onClick={closePlayer} title="Close player"><X size={18}/></button>
      </div>
    </section>}

    <footer><span>little <i>dreams</i></span><span>made with a little love <Heart size={12}/></span></footer>
    <nav className="mobile-nav">{navItems.map(item => <button key={item.id} className={page === item.id ? 'mobile-nav-item active' : 'mobile-nav-item'} onClick={() => setPage(item.id)}><item.icon size={19}/><span>{item.label}</span></button>)}</nav>
    <audio ref={audioRef} onEnded={onEnded} onLoadedMetadata={onLoaded} onTimeUpdate={onTime} />
  </div>
}

function PageIntro({ eyebrow, title, subtitle }) {
  return <div className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>
}

function StoryCard({ story, heard, favorite, onOpen, onFavorite }) {
  return <article className="story-card">
    <button className="cover-button" onClick={onOpen} aria-label={`Open ${story.title}`}><Cover art={story.art}/><span className="cover-play"><Play size={18} fill="currentColor"/></span></button>
    <div className="story-card-body">
      <div className="story-meta"><span>{story.genre}</span>{heard && <span className="heard-tag"><Check size={11}/> Heard</span>}</div>
      <div className="story-title-row"><h3>{story.title}</h3><button className={favorite ? 'favorite-button favorited' : 'favorite-button'} onClick={onFavorite} aria-label="Toggle favorite"><Heart size={17} fill={favorite ? 'currentColor' : 'none'}/></button></div>
      <p>{story.description}</p>
      <div className="story-card-bottom"><span><Clock3 size={13}/> {story.duration}</span><button onClick={onOpen}>Listen <ChevronRight size={14}/></button></div>
    </div>
  </article>
}

function EmptyState({ icon, title, text }) {
  return <div className="empty-state"><div>{icon}</div><strong>{title}</strong><p>{text}</p></div>
}

export default App
