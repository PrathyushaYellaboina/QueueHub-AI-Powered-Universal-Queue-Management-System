/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Building2, User, Key, Mail, Landmark, LogIn, UserPlus, LogOut, Sparkles, 
  HelpCircle, Users, CheckCircle, RefreshCw, Smartphone, AppWindow, Play, Info, ShieldAlert
} from "lucide-react";

import { UserStats } from "./types";
import UserDashboard from "./components/UserDashboard";
import OrganizationDashboard from "./components/OrganizationDashboard";
import NotificationPanel from "./components/NotificationPanel";

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserStats | null>(null);
  
  // Auth Form State
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"customer" | "organization">("customer");
  
  // Organization field additions during registration
  const [isOrgType, setIsOrgType] = useState(false);
  const [category, setCategory] = useState("hospital");
  const [address, setAddress] = useState("");
  const [avgServiceTime, setAvgServiceTime] = useState(12);

  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // App notification logs state
  const [notifications, setNotifications] = useState<any[]>([]);

  // Check and poll active user's notification logs from the server
  const fetchNotificationLogs = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/notifications/${currentUser.id}`);
      if (res.ok) {
        const list = await res.json();
        setNotifications(list);
      }
    } catch (e) {
      console.warn("Error loading live alerts logs: ", e);
    }
  };

  useEffect(() => {
    // Initial guest session creation if none is picked
    // This allows active instant preview of QueueHub out-of-the-box!
    const defaultGuest: UserStats = {
      id: "u-1",
      name: "Guest Customer",
      email: "guest@queuehub.com",
      role: "customer",
      notificationPreferences: { sms: true, whatsapp: true, email: true, push: true }
    };
    setCurrentUser(defaultGuest);
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchNotificationLogs();
      // Establish simulated live poll loop (every 5.5 seconds)
      const interval = setInterval(() => {
        fetchNotificationLogs();
      }, 5500);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  // Handle Register
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    setSubmittingAuth(true);

    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
    const payload = isRegister 
      ? { name, email, password, role, isOrgType, category, address, avgServiceTime }
      : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          setCurrentUser(result.user);
          setAuthSuccess(isRegister ? "Registration successful! Loading home terminal..." : "Login successful!");
          
          // Reset forms
          setEmail("");
          setPassword("");
          setName("");
        } else {
          setAuthError(result.error || "Authentication failed. Try again.");
        }
      } else {
        const errObj = await res.json();
        setAuthError(errObj.error || "An authentication match could not be verified.");
      }
    } catch (err) {
      setAuthError("Failed to communicate with QueueHub auth server.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  // Logout session
  const handleLogout = () => {
    setCurrentUser(null);
    setNotifications([]);
    setAuthSuccess("");
    setAuthError("");
  };

  const handleQuickLogin = async (type: 'customer' | 'hospital' | 'bank') => {
    setSubmittingAuth(true);
    setAuthError("");
    const credentials = {
      customer: { email: "guest@queuehub.com", password: "password" },
      hospital: { email: "hosp1@queuehub.com", password: "password" },
      bank: { email: "bank1@queuehub.com", password: "password" }
    };

    const choice = credentials[type];
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(choice)
      });
      if (res.ok) {
        const r = await res.json();
        setCurrentUser(r.user);
        setAuthSuccess(`Logged in as ${r.user.name}`);
      } else {
        setAuthError("QuickLogin credentials failed.");
      }
    } catch (e) {
      setAuthError("Auth routing failed.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  const clearAllNotifications = async () => {
    setNotifications([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="app-wrapper">
      
      {/* Top Main Navigation Header */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-40" id="main-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Logo and Tagline */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center border border-slate-800 shadow-sm">
                <span className="font-display font-black text-lg text-white tracking-tighter">Q</span>
                <span className="font-display font-black text-lg text-emerald-400 tracking-tighter -ml-1">H</span>
              </div>
              <div>
                <h1 className="text-base font-extrabold font-display leading-none tracking-tight text-slate-900">
                  QueueHub
                </h1>
                <span className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                  "One App for Every Queue."
                </span>
              </div>
            </div>

            {/* Session Indicator and Roles switch triggers */}
            <div className="flex items-center gap-3.5">
              {currentUser ? (
                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <span className="text-[10px] uppercase font-mono font-bold text-slate-400 block tracking-wider">
                      Active {currentUser.role}
                    </span>
                    <span className="text-xs font-bold text-slate-800 font-sans block leading-none mt-1">
                      {currentUser.name}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleLogout}
                      className="text-xs text-rose-600 font-display font-bold hover:bg-rose-50 border border-transparent hover:border-rose-100 flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all"
                      id="logout-btn"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setIsRegister(false); setAuthError(""); }}
                    className="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl"
                  >
                    Log In
                  </button>
                  <button
                    onClick={() => { setIsRegister(true); setAuthError(""); }}
                    className="text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 px-3 py-2 rounded-xl shadow-sm"
                  >
                    Register
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1">
        
        {/* Intro explanatory dashboard notice */}
        <div className="mb-6 bg-emerald-50 border border-emerald-200 p-4 rounded-2xl shadow-xs text-left" id="promo-notice">
          <div className="flex items-start gap-3">
            <div className="bg-emerald-600 text-white rounded-lg p-2 flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-emerald-950 font-display">
                Universal Queue System Simulator (Ready-to-Use)
              </h2>
              <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                Experience both sides of QueueHub! Switch between roles instantly using the <strong>Quick Simulations Tool bar</strong> below. 
                Remotely take digital tokens as a <strong>Customer</strong>, then log in as an <strong>Organization Desk and call tickets</strong> in real time to trigger automatic SMS and WhatsApp alerts.
              </p>
            </div>
          </div>

          {/* Quick Simulation Account triggers */}
          <div className="mt-4 pt-4 border-t border-emerald-100/80 flex flex-wrap gap-2 items-center">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block sm:inline mr-2">
              ⚡ Quick Simulation Roles:
            </span>
            <button
              onClick={() => handleQuickLogin('customer')}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
                currentUser && currentUser.role === 'customer' 
                  ? 'bg-slate-900 text-white border-transparent' 
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-xs'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Customer Desk Client
            </button>
            <button
              onClick={() => handleQuickLogin('hospital')}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
                currentUser && currentUser.orgId === 'org-hosp-1'
                  ? 'bg-slate-900 text-white border-transparent'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-rose-500" />
              Metro Hospital Admin Desk
            </button>
            <button
              onClick={() => handleQuickLogin('bank')}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
                currentUser && currentUser.orgId === 'org-bank-1'
                  ? 'bg-slate-900 text-white border-transparent'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <Landmark className="w-3.5 h-3.5 text-blue-500" />
              Apex Capital Bank Admin Desk
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Main workspace section depending on login state */}
          <div className="lg:col-span-3 space-y-6">
            {currentUser ? (
              currentUser.role === "customer" ? (
                // User module
                <UserDashboard 
                  userId={currentUser.id} 
                  userName={currentUser.name}
                  onNewNotification={(n) => {
                    setNotifications(prev => [n, ...prev]);
                  }}
                  refreshNotifs={fetchNotificationLogs}
                />
              ) : (
                // Org owner module
                currentUser.orgId ? (
                  <OrganizationDashboard 
                    orgId={currentUser.orgId} 
                    onActionCompleted={fetchNotificationLogs}
                    refreshNotifs={fetchNotificationLogs}
                  />
                ) : (
                  <div className="bg-white border rounded-2xl p-6 text-center shadow-xs">
                    <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold">Missing registration branch</p>
                    <p className="text-xs text-slate-400 mt-1">This organization account does not have a linked service branch.</p>
                  </div>
                )
              )
            ) : (
              // Auth forms
              <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5" id="auth-box">
                <div className="text-center">
                  <div className="w-12 h-12 bg-slate-900 text-emerald-400 font-display font-extrabold text-xl rounded-2xl flex items-center justify-center mx-auto mb-3">
                    QH
                  </div>
                  <h3 className="font-display font-extrabold text-lg text-slate-950">
                    {isRegister ? "Join as Member" : "Welcome Back"}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-1">
                    {isRegister ? "Register customer or service branch" : "Access your QueueHub dashboards"}
                  </p>
                </div>

                {authError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-lg text-left font-mono">
                    ⚠️ {authError}
                  </div>
                )}

                {authSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg text-left font-mono">
                    ✓ {authSuccess}
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4 text-left" id="auth-form-submit">
                  {isRegister && (
                    <div>
                      <label className="text-xs font-mono text-slate-500 font-bold block mb-1">Company/Full Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. John Doe / Apex Repairs"
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-mono text-slate-500 font-bold block mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono text-slate-500 font-bold block mb-1">Passphrase</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                    />
                  </div>

                  {/* Role Type Selection on Register screen */}
                  {isRegister && (
                    <div className="space-y-3 pt-1 border-t border-slate-100">
                      <div>
                        <label className="text-xs font-mono text-slate-500 font-bold block mb-1.5">Are you a Customer or Business?</label>
                        <hr className="mb-2 border-slate-100" />
                        <div className="grid grid-cols-2 gap-3">
                          <label className={`p-2.5 border rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all ${
                            role === 'customer' ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 font-bold' : 'border-slate-200 text-slate-650'
                          }`}>
                            <input 
                              type="radio" 
                              name="role-select" 
                              checked={role === 'customer'} 
                              onChange={() => { setRole('customer'); setIsOrgType(false); }}
                              className="sr-only"
                            />
                            <User className="w-4 h-4" />
                            Customer
                          </label>
                          <label className={`p-2.5 border rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all ${
                            role === 'organization' ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 font-bold' : 'border-slate-200 text-slate-650'
                          }`}>
                            <input 
                              type="radio" 
                              name="role-select" 
                              checked={role === 'organization'} 
                              onChange={() => { setRole('organization'); setIsOrgType(true); }}
                              className="sr-only"
                            />
                            <Building2 className="w-4 h-4" />
                            Business Desk
                          </label>
                        </div>
                      </div>

                      {isOrgType && (
                        <div className="space-y-3 pt-3 bg-slate-50 p-3 rounded-2xl border border-slate-100 animate-fadeIn">
                          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-indigo-600 block">Organization Details</span>
                          
                          <div>
                            <label className="text-[10px] font-mono text-slate-500 font-bold block mb-1">Company Category</label>
                            <select 
                              value={category} 
                              onChange={(e) => setCategory(e.target.value)}
                              className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none"
                            >
                              <option value="hospital">Hospital / Clinic</option>
                              <option value="bank">Bank / Financial Office</option>
                              <option value="government">Government Office</option>
                              <option value="salon">Salon / Spa</option>
                              <option value="service">Hardware Repair Center</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] font-mono text-slate-550 font-bold block mb-1">Store Address</label>
                            <input 
                              type="text" 
                              value={address} 
                              onChange={(e) => setAddress(e.target.value)}
                              placeholder="12 Main Lane, Center city"
                              className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-mono text-slate-550 font-bold block mb-1">Avg Service Time per person (mins)</label>
                            <input 
                              type="number" 
                              value={avgServiceTime} 
                              onChange={(e) => setAvgServiceTime(Number(e.target.value))}
                              className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="w-full bg-slate-900 border border-slate-950 text-white font-display font-medium py-2 px-4 rounded-xl text-xs hover:bg-slate-800 transition-colors shadow-sm mt-3"
                  >
                    {submittingAuth ? "Authenticating security credentials..." : isRegister ? "Create QueueHub Account" : "Access Dashboards"}
                  </button>
                </form>

                <div className="pt-4 border-t border-slate-100 text-center text-xs">
                  {isRegister ? (
                    <p className="text-slate-500">
                      Already have an account?{" "}
                      <button onClick={() => { setIsRegister(false); setAuthError(""); }} className="text-emerald-600 font-bold hover:underline">
                        Log In
                      </button>
                    </p>
                  ) : (
                    <p className="text-slate-500">
                      Need a dynamic service node?{" "}
                      <button onClick={() => { setIsRegister(true); setAuthError(""); }} className="text-emerald-600 font-bold hover:underline">
                        Create standard node
                      </button>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right sticky simulator alert panel section (The live notification system logger) */}
          <div className="lg:col-span-1">
            <div className="sticky top-20">
              <NotificationPanel 
                notifications={notifications} 
                onClearAll={clearAllNotifications}
              />
            </div>
          </div>

        </div>

      </main>

      {/* Universal Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-6 text-center text-xs text-slate-400 font-mono" id="main-footer">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 QueueHub Inc. All rights reserved. Registered ISO-9001 universal crowd optimizer.</p>
          <div className="flex gap-4 justify-center mt-2.5">
            <span>Twilio Active</span>
            <span>•</span>
            <span>WhatsApp Enabled</span>
            <span>•</span>
            <span>Gemini Predictive Engine</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
