
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Tone, IntervalMinutes, NudgePreferences, Phrase, PhraseMode } from './types';
import { INTERVALS, TONE_DESCRIPTIONS, INITIAL_PHRASES, HARD_FALLBACK_PHRASE } from './constants';
import { getFreshNudge } from './services/geminiService';
import NudgeToast from './components/NudgeToast';

const App: React.FC = () => {
  // Persistence: Only user preferences
  const [prefs, setPrefs] = useState<NudgePreferences>(() => {
    const saved = localStorage.getItem('nudge-prefs');
    const defaultPrefs: NudgePreferences = {
      tone: Tone.CALM,
      interval: 15,
      isActive: true,
      phraseMode: 'Random',
      fixedPhrase: 'focus on the next five minutes.',
      customPhrases: []
    };
    if (!saved) return defaultPrefs;
    try {
      return { ...defaultPrefs, ...JSON.parse(saved) };
    } catch (e) {
      return defaultPrefs;
    }
  });

  // Session-specific state (not persisted)
  const [currentNudge, setCurrentNudge] = useState<string | null>(null);
  const [timeToNext, setTimeToNext] = useState<number>(prefs.interval * 60);
  const [isGenerating, setIsGenerating] = useState(false);
  const [newPhraseInput, setNewPhraseInput] = useState('');
  const [phraseToDelete, setPhraseToDelete] = useState<{phrase: Phrase, index: number} | null>(null);
  
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastManualNudgeRef = useRef<number>(0);

  // Persistence effect
  useEffect(() => {
    localStorage.setItem('nudge-prefs', JSON.stringify(prefs));
  }, [prefs]);

  const selectPhrase = async (): Promise<string> => {
    // Priority 1: Fixed Phrase
    if (prefs.phraseMode === 'Fixed' && prefs.fixedPhrase.trim()) {
      return prefs.fixedPhrase;
    }

    // Priority 2: AI-Generated
    try {
      const aiPhrase = await getFreshNudge(prefs.tone);
      if (aiPhrase) return aiPhrase;
    } catch (e) {
      // Silently fall through to next priority
    }

    // Priority 3: Local Pool
    const pool = [
      ...INITIAL_PHRASES[prefs.tone],
      ...prefs.customPhrases.filter(p => p.tone === prefs.tone).map(p => p.text)
    ];
    if (pool.length > 0) {
      return pool[Math.floor(Math.random() * pool.length)];
    }

    // Priority 4: Hard Fallback
    return HARD_FALLBACK_PHRASE;
  };

  const triggerNudge = useCallback(async (isManual = false) => {
    // Manual rate limiting: Silently ignore if < 10 seconds
    if (isManual) {
      const now = Date.now();
      if (now - lastManualNudgeRef.current < 10000) return;
      lastManualNudgeRef.current = now;
      setIsGenerating(true);
    }

    const phrase = await selectPhrase();
    setCurrentNudge(phrase);

    if (isManual) {
      setIsGenerating(false);
    } else {
      // Reset timer only for auto-nudges
      setTimeToNext(prefs.interval * 60);
    }
  }, [prefs.phraseMode, prefs.fixedPhrase, prefs.tone, prefs.customPhrases, prefs.interval]);

  // Tab visibility management: Pause timer when inactive
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (intervalRef.current) clearInterval(intervalRef.current);
      } else if (prefs.isActive) {
        startTimer();
      }
    };

    const startTimer = () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => {
        setTimeToNext(prev => {
          if (prev <= 1) {
            triggerNudge();
            return prefs.interval * 60;
          }
          return prev - 1;
        });
      }, 1000);
    };

    if (prefs.isActive && document.visibilityState === 'visible') {
      startTimer();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [prefs.isActive, prefs.interval, triggerNudge]);

  const toggleActive = () => setPrefs(prev => ({ ...prev, isActive: !prev.isActive }));
  
  const updatePref = <K extends keyof NudgePreferences>(key: K, value: NudgePreferences[K]) => {
    setPrefs(prev => ({ ...prev, [key]: value }));
    if (key === 'interval' && typeof value === 'number') {
      setTimeToNext(value * 60);
    }
  };

  const addCustomPhrase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhraseInput.trim()) return;
    const newPhrase: Phrase = { text: newPhraseInput.trim().toLowerCase(), tone: prefs.tone };
    setPrefs(prev => ({ ...prev, customPhrases: [newPhrase, ...prev.customPhrases] }));
    setNewPhraseInput('');
  };

  const confirmDelete = (idx: number, phrase: Phrase) => {
    setPhraseToDelete({ phrase, index: idx });
  };

  const executeDelete = () => {
    if (phraseToDelete !== null) {
      setPrefs(prev => ({ 
        ...prev, 
        customPhrases: prev.customPhrases.filter((_, i) => i !== phraseToDelete.index) 
      }));
      setPhraseToDelete(null);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#fafafa]">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-neutral-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-8 pt-8 pb-6 border-b border-neutral-50 flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Nudge</h1>
            <div className="flex items-center space-x-2">
               <span className={`h-2 w-2 rounded-full ${prefs.isActive ? 'bg-green-500' : 'bg-neutral-300'}`}></span>
               <span className="text-xs font-medium text-neutral-400 uppercase tracking-widest">
                {prefs.isActive ? 'Active' : 'Paused'}
               </span>
            </div>
          </div>
          <p className="text-neutral-500 text-sm leading-relaxed">
            Minimal, grounded momentum. Runs only while this tab is open.
          </p>
        </div>

        {/* Scrollable Content */}
        <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar">
          
          {/* Mode Switcher */}
          <div>
            <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4 block">Selection Mode</label>
            <div className="flex p-1 bg-neutral-50 rounded-2xl">
              {(['Random', 'Fixed'] as PhraseMode[]).map(m => (
                <button
                  key={m}
                  onClick={() => updatePref('phraseMode', m)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${prefs.phraseMode === m ? 'bg-white shadow-sm text-neutral-900' : 'text-neutral-400'}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Contextual Settings based on Mode */}
          {prefs.phraseMode === 'Fixed' ? (
            <div>
              <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4 block">Fixed Nudge</label>
              <textarea
                value={prefs.fixedPhrase}
                onChange={(e) => updatePref('fixedPhrase', e.target.value)}
                placeholder="Type your mantra..."
                className="w-full bg-neutral-50 border-none rounded-xl px-4 py-3 text-sm text-neutral-700 focus:ring-1 focus:ring-neutral-200 resize-none h-20"
              />
            </div>
          ) : (
            <>
              {/* Tone Selector */}
              <div>
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4 block">Tone Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.values(Tone).map((t) => (
                    <button
                      key={t}
                      onClick={() => updatePref('tone', t)}
                      className={`px-4 py-3 rounded-2xl text-sm font-medium transition-all ${prefs.tone === t ? 'bg-neutral-900 text-white shadow-lg' : 'bg-neutral-50 text-neutral-500 hover:bg-neutral-100'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-neutral-400 italic">{TONE_DESCRIPTIONS[prefs.tone]}</p>
              </div>

              {/* Custom Phrases */}
              <div>
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4 block">Custom Phrases ({prefs.tone})</label>
                <form onSubmit={addCustomPhrase} className="flex space-x-2 mb-4">
                  <input
                    type="text"
                    value={newPhraseInput}
                    onChange={(e) => setNewPhraseInput(e.target.value)}
                    placeholder="add a personal nudge..."
                    className="flex-1 bg-neutral-50 border-none rounded-xl px-4 py-2 text-sm text-neutral-700 placeholder:text-neutral-300 focus:ring-1 focus:ring-neutral-200"
                  />
                  <button type="submit" disabled={!newPhraseInput.trim()} className="bg-neutral-900 text-white w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-30">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                  </button>
                </form>
                <div className="space-y-2 max-h-32 overflow-y-auto pr-2">
                  {prefs.customPhrases.filter(p => p.tone === prefs.tone).map((p, i) => (
                    <div key={i} className="flex items-center justify-between group bg-neutral-50 px-4 py-2 rounded-xl">
                      <span className="text-sm text-neutral-600 truncate">{p.text}</span>
                      <button onClick={() => confirmDelete(i, p)} className="text-neutral-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Interval Selector */}
          <div>
            <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4 block">Time Gap</label>
            <div className="grid grid-cols-4 gap-2">
              {INTERVALS.map((i) => (
                <button
                  key={i}
                  onClick={() => updatePref('interval', i)}
                  className={`py-3 rounded-2xl text-sm font-medium transition-all ${prefs.interval === i ? 'bg-neutral-900 text-white shadow-lg' : 'bg-neutral-50 text-neutral-500 hover:bg-neutral-100'}`}
                >
                  {i}m
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Fixed Footer Controls */}
        <div className="p-8 pt-4 bg-white border-t border-neutral-50 space-y-4 flex-shrink-0">
           <div className="flex items-center justify-between px-6 py-4 bg-neutral-50 rounded-2xl">
              <div>
                 <p className="text-xs text-neutral-400 uppercase tracking-wider">Session Timer</p>
                 <p className="text-lg font-mono text-neutral-700">{formatTime(timeToNext)}</p>
              </div>
              <button 
                onClick={toggleActive}
                className={`px-6 py-2 rounded-xl text-sm font-semibold transition-all ${prefs.isActive ? 'bg-white border border-neutral-200 text-neutral-600' : 'bg-neutral-900 text-white shadow-md'}`}
              >
                {prefs.isActive ? 'Pause' : 'Resume'}
              </button>
           </div>
           
           <button
             onClick={() => triggerNudge(true)}
             disabled={isGenerating}
             className="w-full py-2 text-xs font-medium text-neutral-400 hover:text-neutral-600 transition-colors disabled:opacity-50"
           >
             {isGenerating ? 'Thinking...' : 'Test nudge'}
           </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {phraseToDelete !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/10 backdrop-blur-[2px]" onClick={() => setPhraseToDelete(null)}>
          <div className="w-full max-w-[280px] bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-neutral-100" onClick={e => e.stopPropagation()}>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-neutral-900">Delete this nudge?</h3>
              <p className="text-xs text-neutral-500 leading-relaxed truncate italic">"{phraseToDelete.phrase.text}"</p>
            </div>
            <div className="flex space-x-2 pt-2">
              <button 
                onClick={() => setPhraseToDelete(null)}
                className="flex-1 py-2 text-xs font-medium text-neutral-400 hover:text-neutral-600 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executeDelete}
                className="flex-1 py-2 text-xs font-semibold text-red-500 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Watermark */}
      <div className="fixed bottom-4 right-4 pointer-events-none opacity-50 z-0">
        <span className="text-[10px] uppercase tracking-[0.3em] font-medium text-neutral-400">
          by tegi
        </span>
      </div>

      {currentNudge && (
        <NudgeToast phrase={currentNudge} onClose={() => setCurrentNudge(null)} />
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #f0f0f0; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default App;
