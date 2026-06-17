/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, Clock, Play, UserX, UserCheck, AlertCircle, TrendingUp, RefreshCw, Sparkles, 
  HelpCircle, Settings, ShieldAlert, BarChart3, PlusCircle, Volume2
} from 'lucide-react';
import { Organization } from '../types';

interface OrganizationDashboardProps {
  orgId: string;
  onActionCompleted: () => void;
  refreshNotifs: () => void;
}

export default function OrganizationDashboard({ orgId, onActionCompleted, refreshNotifs }: OrganizationDashboardProps) {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [addingPeople, setAddingPeople] = useState(false);

  // Fetch metrics and queue
  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/org/dashboard/${orgId}`);
      if (res.ok) {
        const payload = await res.json();
        setData(payload);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [orgId]);

  // Call Next Customer on specific counter
  const handleCallNext = async (counterId: string) => {
    setSubmitting(counterId);
    try {
      const res = await fetch('/api/org/counters/call-next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId, counterId })
      });
      if (res.ok) {
        await loadDashboard();
        onActionCompleted();
        refreshNotifs();

        // Optional sound feedback loop
        playCallBeep();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(null);
    }
  };

  const playCallBeep = () => {
    try {
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.connect(gain);
      gain.connect(context.destination);
      osc.frequency.setValueAtTime(440, context.currentTime);
      gain.gain.setValueAtTime(0.08, context.currentTime);
      osc.start();
      osc.stop(context.currentTime + 0.3);
    } catch (e) {
      // Bypassed browser restriction
    }
  };

  // Mark specific token number as No Show
  const handleMarkNoShow = async (tokenNumber: number) => {
    try {
      const res = await fetch('/api/org/counters/noshow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId, tokenNumber })
      });
      if (res.ok) {
        await loadDashboard();
        onActionCompleted();
        refreshNotifs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Simulate remote user joining to populate list
  const handleSimulateTraffic = async () => {
    setAddingPeople(true);
    try {
      const res = await fetch('/api/org/counters/simulate-traffic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId })
      });
      if (res.ok) {
        await loadDashboard();
        onActionCompleted();
        refreshNotifs();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAddingPeople(false);
    }
  };

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 p-12 text-center rounded-2xl" id="org-loader">
        <RefreshCw className="w-10 h-10 animate-spin mx-auto text-slate-400 mb-2" />
        <p className="text-sm font-semibold">Reading queue counters and metrics...</p>
      </div>
    );
  }

  const { organization, metrics, queueState, waitingList } = data;

  return (
    <div className="space-y-6 animate-fadeIn" id="org-dashboard-wrapper">
      
      {/* Title Header area - Bento styled */}
      <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-indigo-600 text-white text-[10px] uppercase font-mono font-bold px-2.5 py-1 rounded-md">
              {organization.category}
            </span>
            <span className="text-xs text-slate-400 font-mono">NODE ID: {organization.id}</span>
          </div>
          <h2 className="text-xl font-extrabold font-sans text-slate-800 mt-2">{organization.name} Dashboard</h2>
          <p className="text-xs text-slate-400 font-sans">{organization.address}</p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <button
            onClick={handleSimulateTraffic}
            disabled={addingPeople}
            className="flex items-center gap-2 text-xs font-bold font-sans bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm active:scale-95 px-4.5 py-3 rounded-full transition-all cursor-pointer"
            id="simulate-traffic-btn"
          >
            <PlusCircle className="w-4 h-4" />
            {addingPeople ? "Queuing 5 clients..." : "Simulate 5 Remote Clients"}
          </button>
          
          <button
            onClick={loadDashboard}
            className="p-3 border border-slate-200 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            title="Refresh logs"
            id="refresh-org-btn"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Analytics metrics grid rows - Beautiful Bento Grid Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4" id="org-metrics-row">
        {[
          { label: "Today's Customers", val: metrics.totalCustomersToday, icon: <Users className="w-4.5 h-4.5 text-slate-400" /> },
          { label: "Current Queue Length", val: metrics.currentQueueLength, icon: <Users className="w-4.5 h-4.5 text-indigo-500 animate-pulse" /> },
          { label: "Avg Wait Duration", val: `${metrics.avgWaitTimeMinutes}m`, icon: <Clock className="w-4.5 h-4.5 text-blue-500" /> },
          { label: "Peak Demand Hours", val: metrics.peakHours, icon: <TrendingUp className="w-4.5 h-4.5 text-amber-500" /> },
          { label: "No-Show Failure Rate", val: `${metrics.noShowRate}%`, icon: <ShieldAlert className="w-4.5 h-4.5 text-rose-500" /> }
        ].map((met, idx) => (
          <div key={idx} className="bg-white border border-slate-200 p-5 rounded-3xl shadow-sm hover:border-slate-350 transition-all">
            <div className="flex justify-between items-center text-slate-400 mb-2">
              <span className="text-[10px] font-mono leading-none tracking-wider uppercase font-bold text-slate-400">{met.label}</span>
              {met.icon}
            </div>
            <div className="text-xl font-extrabold font-sans text-slate-800 leading-none mt-1">{met.val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Manage Counter Desks & Call Next (8 spans) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-sans font-bold text-xs uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-3">
              Active Desks & Counter Nodes
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="counters-grid">
              {organization.counters.map((c: any) => {
                const isServingNow = !!c.servingToken;
                return (
                  <div 
                    key={c.id} 
                    className={`p-4 border rounded-2xl transition-all duration-300 ${
                      isServingNow 
                        ? 'bg-indigo-50/30 border-indigo-200 ring-2 ring-indigo-50' 
                        : 'bg-slate-50/50 border-slate-200 border-dashed'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <span className="text-xs font-bold text-slate-700 font-sans block">{c.name}</span>
                        <span className={`text-[9px] font-mono font-bold leading-none uppercase tracking-wider ${isServingNow ? 'text-indigo-600' : 'text-slate-450'}`}>
                          {isServingNow ? '● ACTIVE SERVING' : '○ IDLE READY'}
                        </span>
                      </div>

                      {/* Display token badge if serving */}
                      {isServingNow ? (
                        <div className="bg-slate-900 border border-slate-800 text-white font-mono rounded-lg px-2.5 py-1 text-center font-black text-xs shadow-sm">
                          TOKEN #{c.servingToken}
                        </div>
                      ) : (
                        <div className="text-[9px] font-mono text-slate-400 px-2 py-0.5 border border-slate-200 rounded font-bold">
                          STANDBY
                        </div>
                      )}
                    </div>

                    {/* Calling function button */}
                    <button
                      onClick={() => handleCallNext(c.id)}
                      disabled={submitting === c.id || metrics.currentQueueLength === 0}
                      className={`w-full py-2 px-3 border rounded-full text-xs font-bold font-sans transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        metrics.currentQueueLength === 0
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-xs'
                      }`}
                      id={`btn-call-${c.id}`}
                    >
                      {submitting === c.id ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-slate-500" />
                      )}
                      {isServingNow ? "Call Next Ticket" : "Serve Customer"}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Empty queue warnings */}
            {metrics.currentQueueLength === 0 && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl text-xs flex gap-2.5 font-mono">
                <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  No more clients are currently waiting in the digital queue. 
                  Users can join remotely from their app, or you can click "Simulate Clients" on the top right to seed mock traffic.
                </div>
              </div>
            )}
          </div>

          {/* Detailed Waiting List Queue table */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-sans font-bold text-xs uppercase tracking-widest text-slate-400">
              Live Customer Queue Ledger ({waitingList.length} In-Queue Tickets)
            </h3>

            {waitingList.length === 0 ? (
              <div className="py-8 text-center text-slate-450 text-xs border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                All joined clients have already been called or bypassed. No one is currently pending inside the ledger.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600" id="org-ledger-table">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 uppercase tracking-widest font-mono text-[9px] border-b border-slate-100">
                      <th className="py-3 px-4">Token No</th>
                      <th className="py-3 px-4">Client Name</th>
                      <th className="py-3 px-4">Waiting Behind</th>
                      <th className="py-3 px-4">Est. Delay</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {waitingList.map((ticket: any, idx: number) => (
                      <tr key={ticket.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-mono font-black text-slate-900 text-[13px]">
                          #{ticket.tokenNumber}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-700 font-sans">
                          {ticket.userName}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                          {ticket.peopleAhead} people
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500 font-semibold">
                          {ticket.estimatedWaitMinutes} mins
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5">
                          <button
                            onClick={() => handleMarkNoShow(ticket.tokenNumber)}
                            className="text-[10px] uppercase font-bold font-sans bg-rose-50 text-rose-600 hover:bg-rose-100 px-3 py-1 rounded-md transition-colors cursor-pointer"
                          >
                            Bypass
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Historical Traffic and Forecasting Simulator (4 spans) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-sans font-bold text-xs uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                Crowd Forecast Matrix
              </span>
            </h3>

            <div className="space-y-3 pt-1">
              {[
                { time: "9:00 AM - 10:30 AM", load: "High Rush", num: 85, color: "bg-rose-400" },
                { time: "11:00 AM - 1:00 PM", load: "Moderate Strain", num: 55, color: "bg-amber-400" },
                { time: "2:00 PM - 3:30 PM", load: "Low activity", num: 20, color: "bg-emerald-400" },
                { time: "4:00 PM - 5:30 PM", load: "Moderate Strain", num: 45, color: "bg-amber-400" }
              ].map((slot, index) => (
                <div key={index} className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="font-bold text-slate-600">{slot.time}</span>
                    <span className="text-slate-400 font-medium">{slot.load} ({slot.num}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${slot.color}`}
                      style={{ width: `${slot.num}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-indigo-50 p-3.5 rounded-2xl border border-indigo-100 text-[10px] text-indigo-800 leading-relaxed font-mono">
              💡 Wednesdays traditionally observe a 24% lower foot traffic load. Optimize staffing schedules accordingly.
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-950 text-slate-300 rounded-3xl p-6 shadow-sm space-y-4">
            <h4 className="font-sans font-bold text-xs uppercase tracking-widest text-slate-400">Terminal Operations</h4>
            <div className="text-[11px] text-slate-400 font-mono space-y-1">
              <p>● Remote Join Mode: Active</p>
              <p>● Gateway Sync Status: 200 OK</p>
              <p>● Live Broadcast: Enabled</p>
              <p>● Active Counters: {organization.counters.length}</p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
