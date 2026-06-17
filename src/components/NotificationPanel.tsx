/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Mail, MessageSquare, Phone, Bell, CheckCircle, Clock, Trash2 } from 'lucide-react';

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'sms' | 'whatsapp' | 'email' | 'push' | 'system';
}

interface NotificationPanelProps {
  notifications: Notification[];
  onClearAll: () => void;
}

export default function NotificationPanel({ notifications, onClearAll }: NotificationPanelProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden" id="notification-box">
      <div className="p-4 bg-indigo-950 text-white flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-amber-400 animate-pulse" />
          <h3 className="font-sans font-extrabold text-xs tracking-wider uppercase">Simulated Alert Engine</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-white/10 text-indigo-200 text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full font-mono">
            {notifications.length} Logs
          </span>
          {notifications.length > 0 && (
            <button
              onClick={onClearAll}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Clear Notification History"
              id="clear-notif-btn"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <Bell className="w-8 h-8 mx-auto stroke-1 mb-2 opacity-50 text-slate-400" />
            <p className="text-xs font-semibold">No simulated alerts triggered yet.</p>
            <p className="text-[10px] mt-1 text-slate-400">Join a queue or manage a counter to trigger SMS, WhatsApp or Push logs.</p>
          </div>
        ) : (
          [...notifications].reverse().map((item) => {
            const getIcon = () => {
              switch (item.type) {
                case 'sms':
                  return <Phone className="w-4 h-4 text-sky-500" />;
                case 'whatsapp':
                  return <MessageSquare className="w-4 h-4 text-emerald-500" />;
                case 'email':
                  return <Mail className="w-4 h-4 text-rose-500" />;
                case 'push':
                  return <Bell className="w-4 h-4 text-violet-500" />;
                default:
                  return <CheckCircle className="w-4 h-4 text-slate-500" />;
              }
            };

            const getTypeLabel = () => {
              switch (item.type) {
                case 'sms': return 'SMS Gate';
                case 'whatsapp': return 'WhatsApp Business';
                case 'email': return 'Email Gateway';
                case 'push': return 'Push Notification';
                default: return 'System Alert';
              }
            };

            const getBgColor = () => {
              switch (item.type) {
                case 'sms': return 'bg-sky-50/50 border-sky-100';
                case 'whatsapp': return 'bg-emerald-50 border-emerald-100';
                case 'email': return 'bg-rose-50 border-rose-100';
                case 'push': return 'bg-violet-50 border-violet-100';
                default: return 'bg-slate-50 border-slate-100';
              }
            };

            return (
              <div
                key={item.id}
                className={`p-3.5 border-l-4 ${getBgColor()} transition-all hover:bg-slate-50`}
                id={`notif-${item.id}`}
              >
                <div className="flex justify-between items-start gap-2 mb-1">
                  <div className="flex items-center gap-1.5">
                    {getIcon()}
                    <span className="text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
                      {getTypeLabel()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  </div>
                </div>
                <h4 className="text-xs font-bold font-sans text-slate-800">{item.title}</h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed bg-white/60 p-2 rounded border border-slate-100 font-mono text-[11px] whitespace-pre-wrap">
                  {item.message}
                </p>
              </div>
            );
          })
        )}
      </div>

      <div className="p-3.5 bg-slate-50 border-t border-slate-100 text-center text-[10px] text-slate-400 font-mono">
        🔁 Updates in-app automatically as queue state advances
      </div>
    </div>
  );
}
