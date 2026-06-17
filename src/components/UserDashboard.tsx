/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, Award, Sparkles, Navigation, Clock, Users, ArrowUpRight, Check, CheckCircle2, 
  MapPin, AlertTriangle, RefreshCw, X, ShieldAlert, Sparkle, Eye, Volume2, AlertCircle
} from 'lucide-react';
import { CategoryType, Organization, Ticket } from '../types';

interface UserDashboardProps {
  userId: string;
  userName: string;
  onNewNotification: (notif: any) => void;
  refreshNotifs: () => void;
}

export default function UserDashboard({ userId, userName, onNewNotification, refreshNotifs }: UserDashboardProps) {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeTab, setActiveTab ] = useState<CategoryType>('hospital');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [submittingJoin, setSubmittingJoin] = useState<string | null>(null);

  // AI recommendations
  const [aiRecLoading, setAiRecLoading] = useState(false);
  const [aiRecSummary, setAiRecSummary] = useState('');
  const [aiRecScores, setAiRecScores] = useState<any[]>([]);
  const [crowdForecast, setCrowdForecast] = useState<any[]>([]);

  // User Tickets
  const [userTickets, setUserTickets] = useState<Ticket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  // Audio simulation feedback
  const [ttsAudio, setTtsAudio] = useState(false);

  // Fetch Orgs & User active tickets
  const loadData = async () => {
    setLoadingOrgs(true);
    try {
      const res = await fetch('/api/orgs');
      if (res.ok) {
        const data = await res.json();
        setOrganizations(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOrgs(false);
    }
  };

  const loadUserTickets = async () => {
    setLoadingTickets(true);
    try {
      const res = await fetch(`/api/queues/user/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setUserTickets(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingTickets(false);
    }
  };

  const loadAIRecommendations = async (category: CategoryType) => {
    setAiRecLoading(true);
    try {
      const res = await fetch('/api/ai/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category })
      });
      if (res.ok) {
        const data = await res.json();
        setAiRecSummary(data.aiSummary);
        setAiRecScores(data.scores || []);
        setCrowdForecast(data.forecast || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiRecLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadUserTickets();
  }, [userId]);

  useEffect(() => {
    loadAIRecommendations(activeTab);
  }, [activeTab]);

  // Join Remote Queue
  const handleJoinQueue = async (orgId: string) => {
    setSubmittingJoin(orgId);
    try {
      const res = await fetch('/api/queues/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, userName, orgId })
      });
      if (res.ok) {
        const result = await res.json();
        // Append simulated notifications
        if (result.notifications) {
          result.notifications.forEach((n: any) => onNewNotification(n));
        }
        await loadUserTickets();
        await loadData();
        refreshNotifs();

        // Optional sound feedback loop
        playHapticBeep();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingJoin(null);
    }
  };

  const playHapticBeep = () => {
    try {
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.connect(gain);
      gain.connect(context.destination);
      osc.frequency.setValueAtTime(800, context.currentTime);
      gain.gain.setValueAtTime(0.1, context.currentTime);
      osc.start();
      osc.stop(context.currentTime + 0.15);
    } catch (e) {
      // Bypassed browser restriction
    }
  };

  // Poll state manually
  const handleManualRefresh = () => {
    loadData();
    loadUserTickets();
    loadAIRecommendations(activeTab);
    refreshNotifs();
  };

  // Filters org list
  const filteredOrgs = organizations.filter(org => {
    const isCategory = org.category === activeTab;
    const matchesSearch = org.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          org.address.toLowerCase().includes(searchQuery.toLowerCase());
    return isCategory && matchesSearch;
  });

  // Calculate recommendation cards
  const activeTicketsCount = userTickets.filter(t => t.status === 'waiting' || t.status === 'serving').length;

  return (
    <div className="space-y-6 animate-fadeIn" id="user-dashboard-wrapper">
      
      {/* Search and manual refresh panel - Styled as Bento Header Cell */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white border border-slate-200 p-5 rounded-3xl shadow-sm">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4.5 h-4.5" />
          <input
            type="text"
            placeholder={`Search for hospital branches, bank nodes, or repair centers...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-sm pl-11 pr-5 py-2.5 bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all shadow-inner"
            id="search-input"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <span className="text-xs text-slate-400 font-mono flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
            Real-time Active
          </span>
          <button
            onClick={handleManualRefresh}
            className="flex items-center gap-1.5 text-xs bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-colors px-4 py-2.5 rounded-full shadow-sm cursor-pointer"
            id="refresh-btn"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Queues
          </button>
        </div>
      </div>

      {/* Primary Category Selector Header - Styled similar to bento quick tabs */}
      <div className="flex bg-white p-1.5 rounded-3xl overflow-x-auto gap-1.5 border border-slate-200 shadow-xs scrollbar-none" id="category-selector-tabs">
        {(['hospital', 'bank', 'government', 'salon', 'service'] as CategoryType[]).map((cat) => {
          const isActive = activeTab === cat;
          const getLabel = () => {
            switch (cat) {
              case 'hospital': return '🏥 Hospitals & Care';
              case 'bank': return '🏦 Wealth & Banks';
              case 'government': return '⚖️ Gov Offices';
              case 'salon': return '💇 Scissors & Salon';
              case 'service': return '🔧 Repairs & Services';
            }
          };

          return (
            <button
              key={cat}
              onClick={() => setActiveTab(cat)}
              className={`flex-1 shrink-0 min-w-[150px] text-center text-xs py-2.5 px-4 rounded-full transition-all font-sans font-semibold border ${
                isActive 
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold' 
                  : 'bg-transparent border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
              id={`tab-select-${cat}`}
            >
              {getLabel()}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: AI Recommendation Engine panel and nearby branches comparing list (8 spans) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* AI Decision recommendation banner (Premium Bento Block - bg-indigo-700) */}
          <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-950 text-white p-6 rounded-3xl relative overflow-hidden shadow-lg border border-indigo-600" id="ai-recommendation-block">
            {/* Ambient Background decoration */}
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-white/20 text-white p-2 rounded-xl backdrop-blur-md border border-white/10">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <span className="px-2 py-0.5 bg-white/20 rounded-lg text-[9px] font-bold uppercase tracking-widest text-indigo-100">Bento Predictor</span>
                  <h3 className="font-sans font-extrabold text-sm tracking-wide text-white mt-0.5">Gemini Decision Recommendation Score</h3>
                </div>
              </div>

              {aiRecLoading ? (
                <div className="py-8 text-center space-y-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
                  <RefreshCw className="w-8 h-8 mx-auto animate-spin text-indigo-300" />
                  <p className="text-xs font-mono text-indigo-200">Gemini model choosing the optimal branch...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-white/10 p-4.5 rounded-2xl border border-white/15 backdrop-blur-md">
                    <div className="flex justify-between items-center mb-2.5">
                      <span className="text-[10px] font-bold bg-white/20 text-indigo-100 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">Recommended Option</span>
                      <span className="text-[10px] font-bold bg-amber-400 text-indigo-950 px-2.5 py-0.5 rounded-full tracking-wider font-mono">HIGH COMPATIBILITY</span>
                    </div>
                    <p className="text-sm font-sans leading-relaxed text-indigo-50">
                      {aiRecSummary || "Predictive models ready. Fetching suggestions..."}
                    </p>
                  </div>

                  {/* Scores breakdown visualization */}
                  {aiRecScores && aiRecScores.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {aiRecScores.map((b, idx) => {
                        const isRecommended = idx === 0;
                        return (
                          <div 
                            key={b.id} 
                            className={`p-3.5 rounded-2xl border backdrop-blur-md transition-all ${
                              isRecommended 
                                ? 'bg-white/15 border-white/30 text-white' 
                                : 'bg-white/5 border-white/10 text-indigo-200'
                            }`}
                          >
                            <div className="flex justify-between items-center gap-1">
                              <span className="text-xs font-bold truncate max-w-[150px]">{b.name}</span>
                              <span className="text-[9px] font-mono font-black bg-white/20 px-2 py-0.5 rounded text-white">
                                SCORE: {b.score}
                              </span>
                            </div>
                            <div className="flex justify-between items-center mt-2.5 text-[10px] text-indigo-200 font-mono border-t border-white/5 pt-2">
                              <span>Wait Duration: <strong>{b.estWaitMinutes}m</strong></span>
                              <span>Distance: <strong>{b.distance}km</strong></span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Crowd Hours forecast prediction */}
                  {crowdForecast && crowdForecast.length > 0 && (
                    <div className="pt-3 border-t border-white/10">
                      <h4 className="text-[10px] font-mono font-black text-indigo-200 uppercase tracking-widest mb-3">
                        Hourly Queue Strain Forecast Status
                      </h4>
                      <div className="grid grid-cols-4 gap-2">
                        {crowdForecast.map((f) => {
                          const isHigh = f.status === 'high';
                          const isMed = f.status === 'medium';
                          return (
                            <div key={f.hour} className="bg-white/5 p-2.5 rounded-2xl border border-white/10 text-center backdrop-blur-md">
                              <div className="text-[10px] font-semibold text-indigo-200">{f.hour}</div>
                              <div className="w-full bg-white/10 h-1.5 rounded-full my-2 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${isHigh ? 'bg-rose-400' : isMed ? 'bg-amber-400' : 'bg-emerald-400'}`}
                                  style={{ width: `${f.percentage}%` }}
                                ></div>
                              </div>
                              <div className={`text-[9px] font-mono font-bold uppercase tracking-wider ${isHigh ? 'text-rose-300' : isMed ? 'text-amber-300' : 'text-emerald-300'}`}>
                                {f.status}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* List of Branches to Join */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-sans font-extrabold text-base text-slate-800">
                Nearby {activeTab.toUpperCase()}S & Service Outlets
              </h3>
              <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
                Sorted by proximity
              </span>
            </div>

            {loadingOrgs ? (
              <div className="bg-white border border-slate-200 p-12 text-center rounded-3xl shadow-sm">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-500 mb-2" />
                <p className="text-xs text-slate-400 font-mono">Scanning municipal coordinates...</p>
              </div>
            ) : filteredOrgs.length === 0 ? (
              <div className="bg-white border border-slate-200 p-12 text-center rounded-3xl shadow-sm">
                <AlertCircle className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                <p className="text-sm font-semibold">No locations found</p>
                <p className="text-xs text-slate-400 mt-1">Try relaxing your search constraints or change categories.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="branches-compare-grid">
                {filteredOrgs.map((org) => {
                  const qState = org.waitingLength || 0;
                  const waitTime = org.estWaitTime || 0;
                  const isHighLoad = qState > 10;
                  const isMedLoad = qState >= 4 && qState <= 10;

                  return (
                    <div 
                      key={org.id} 
                      className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col justify-between hover:border-indigo-400 hover:ring-2 hover:ring-indigo-100 transition-all duration-300 hover:shadow-md"
                      id={`branch-card-${org.id}`}
                    >
                      <div>
                        {/* Title and Category badge */}
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <h4 className="text-sm font-bold font-sans text-slate-800 line-clamp-1">{org.name}</h4>
                          <span className="text-[9px] bg-slate-100 font-mono text-slate-500 font-bold px-2 py-0.5 rounded-md uppercase">
                            {org.distance} km
                          </span>
                        </div>

                        {/* Address */}
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mb-4 font-sans line-clamp-1">
                          <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
                          <span>{org.address}</span>
                        </div>

                        {/* Real-time waiting stats indices */}
                        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 mb-4">
                          <div>
                            <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block">Queue Length</span>
                            <span className="text-xs font-bold font-mono text-slate-700 flex items-center gap-1 mt-0.5">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              {qState} ahead
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block">Est. Wait</span>
                            <span className="text-xs font-bold font-mono text-slate-700 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {waitTime} mins
                            </span>
                          </div>
                        </div>

                        {/* Capacity Status */}
                        <div className="flex items-center gap-1.5 text-xs mb-4 border-t border-slate-100 pt-2.5">
                          <span className={`w-2 h-2 rounded-full ${isHighLoad ? 'bg-rose-500' : isMedLoad ? 'bg-amber-400' : 'bg-emerald-500'}`}></span>
                          <span className="text-[10px] font-mono font-bold tracking-tight text-slate-500">
                            Status: <span className={isHighLoad ? 'text-rose-500 font-bold' : isMedLoad ? 'text-amber-500 font-bold' : 'text-emerald-500 font-bold'}>
                              {isHighLoad ? 'HEAVY CROWD' : isMedLoad ? 'MODERATE CROWD' : 'LOW CROWD'}
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* Action remote join queue button */}
                      <button
                        onClick={() => handleJoinQueue(org.id)}
                        disabled={submittingJoin === org.id || activeTicketsCount >= 3}
                        className={`w-full py-2.5 px-3 rounded-full text-xs font-bold font-sans transition-all cursor-pointer ${
                          activeTicketsCount >= 3
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-250'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-350 shadow-xs'
                        }`}
                        id={`btn-join-${org.id}`}
                      >
                        {submittingJoin === org.id ? (
                          <span className="flex items-center justify-center gap-1.5 text-[11px] font-mono">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
                            Issuing remote token...
                          </span>
                        ) : activeTicketsCount >= 3 ? (
                          "Token Slot Limit Exceeded (3)"
                        ) : (
                          "Join Queue"
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: User's Digital Tokens Tracker & Preference panel (4 spans) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4" id="digital-tokens-block">
            <h3 className="font-sans font-extrabold text-sm text-slate-800 border-b border-slate-100 pb-3 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Award className="w-5 h-5 text-indigo-600" />
                Active Tokens
              </span>
              <span className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded">
                Slot: {userTickets.filter(t => t.status === 'waiting' || t.status === 'serving').length}/3
              </span>
            </h3>

            {loadingTickets ? (
              <div className="py-6 text-center">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto text-indigo-500" />
              </div>
            ) : userTickets.filter(t => t.status === 'waiting' || t.status === 'serving').length === 0 ? (
              <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2 stroke-1" />
                <p className="text-xs font-semibold text-slate-600">No active remote tickets</p>
                <p className="text-[10px] mt-1 text-slate-400 leading-relaxed">
                  Join a queue above to generate your digital entry ticket.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {userTickets.filter(t => t.status === 'waiting' || t.status === 'serving').map((ticket) => {
                  const isServingNext = ticket.status === 'serving';
                  return (
                    <div 
                      key={ticket.id} 
                      className={`relative overflow-hidden p-4.5 rounded-2xl border transition-all ${
                        isServingNext 
                          ? 'bg-indigo-50/50 border-indigo-200 ring-4 ring-indigo-50' 
                          : 'bg-white border-slate-200'
                      }`}
                      id={`ticket-card-${ticket.tokenNumber}`}
                    >
                      {/* Ticket header details */}
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <span className="text-[9px] font-mono text-slate-400 font-bold block uppercase tracking-wider">Venue</span>
                          <span className="text-xs font-bold font-sans text-slate-800 block leading-tight truncate max-w-[150px]">
                            {ticket.orgName}
                          </span>
                        </div>
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
                          isServingNext 
                            ? 'bg-indigo-600 text-white animate-pulse font-bold' 
                            : 'bg-indigo-50 text-indigo-700'
                        }`}>
                          {ticket.status === 'serving' ? 'Calling Now' : 'In Queue'}
                        </span>
                      </div>

                      {/* Display circular/stylized Token Badge */}
                      <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <div className="bg-slate-900 text-white rounded-xl p-2.5 text-center min-w-[65px] font-sans">
                          <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider leading-none">Token</span>
                          <span className="text-base font-extrabold leading-none mt-1.5 block">#{ticket.tokenNumber}</span>
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className="text-slate-400">Ahead:</span>
                            <span className="text-slate-700 font-bold">{ticket.peopleAhead} people</span>
                          </div>
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className="text-slate-400">Est. Wait:</span>
                            <span className="text-slate-800 font-bold">{ticket.estimatedWaitMinutes} mins</span>
                          </div>
                        </div>
                      </div>

                      {/* Serving Status Advisory */}
                      {isServingNext ? (
                        <div className="mt-3 bg-emerald-50 text-emerald-800 text-[10px] p-2.5 rounded-xl border border-emerald-100 font-mono font-semibold flex items-center gap-1.5">
                          <Volume2 className="w-3.5 h-3.5 flex-shrink-0 text-emerald-600 animate-bounce" />
                          <span>Now serving at desk: {ticket.counterName || "Main Desk A"}</span>
                        </div>
                      ) : (
                        <div className="mt-3 bg-amber-50 text-amber-800 text-[10px] p-2.5 rounded-xl border border-amber-100 font-mono flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 flex-shrink-0 text-amber-600" />
                          <span>Advisory: Arrive in {Math.max(0, ticket.estimatedWaitMinutes - 8)}m!</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Notification preference form representation */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4" id="preference-card">
            <h3 className="font-sans font-bold text-xs text-slate-400 uppercase tracking-widest">Gateway Channels</h3>
            <div className="space-y-3 pt-1">
              {[
                { name: 'sms', label: 'SMS Notifications (Twilio)', desc: 'Instant proximity SMS dispatcher' },
                { name: 'whatsapp', label: 'WhatsApp Alerts (API Business)', desc: 'Direct broadcast of token ticket progress' },
                { name: 'email', label: 'Email Confirmations', desc: 'Summary report on tokens served' },
                { name: 'push', label: 'In-app Browser Push Messages', desc: 'Sound beep alert when token is called' }
              ].map((pref) => (
                <label key={pref.name} className="flex items-start gap-3 cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors group">
                  <input 
                    type="checkbox" 
                    defaultChecked 
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 accent-indigo-600 w-4 h-4"
                  />
                  <div className="text-left">
                    <span className="text-xs font-semibold text-slate-700 block group-hover:text-amber-900 transition-colors">{pref.label}</span>
                    <span className="text-[10px] text-slate-400 leading-none">{pref.desc}</span>
                  </div>
                </label>
              ))}
            </div>
            <div className="bg-indigo-50 p-3 rounded-2xl border border-indigo-100 text-[10px] text-indigo-800 font-mono block leading-relaxed">
              ⚡ Simulated triggers dispatch live notifications during desk updates.
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
