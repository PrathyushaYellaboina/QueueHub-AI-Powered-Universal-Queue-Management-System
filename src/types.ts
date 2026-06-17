/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CategoryType = 'hospital' | 'bank' | 'government' | 'salon' | 'service';

export interface Counter {
  id: string;
  name: string; // e.g., "Counter 1", "OPD Counter A"
  isActive: boolean;
  servingToken: string | null;
}

export interface Organization {
  id: string;
  name: string;
  category: CategoryType;
  address: string;
  distance: number; // in km
  avgServiceTime: number; // in minutes per person
  historicalActiveHours: { hour: number; load: 'low' | 'medium' | 'high' }[];
  counters: Counter[];
  maxCapacity: number; // maximum limit
  icon?: string;
  latitude: number;
  longitude: number;
}

export interface QueueState {
  id: string; // matches organization id
  currentNumber: number; // next number to serve
  lastIssuedNumber: number; // last remote token generated
  peopleAhead: number; // calculated dynamically
  servingList: Ticket[]; // queue tickets currently being served or waiting
}

export interface Ticket {
  id: string;
  tokenNumber: number;
  orgId: string;
  orgName: string;
  userId: string;
  userName: string;
  joinedAt: string;
  status: 'waiting' | 'serving' | 'completed' | 'noshow';
  estimatedWaitMinutes: number;
  peopleAhead: number;
  counterName?: string;
}

export interface UserStats {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'organization';
  orgId?: string; // present if organization
  notificationPreferences: {
    sms: boolean;
    whatsapp: boolean;
    email: boolean;
    push: boolean;
  };
}

export interface RecommendationResult {
  recommendedId: string;
  reason: string;
  aiBreakdown: string;
  scores: Record<string, number>;
}

export interface CrowdForecast {
  hour: string; // "9:00 AM" etc
  status: 'low' | 'medium' | 'high';
  percentage: number;
}
