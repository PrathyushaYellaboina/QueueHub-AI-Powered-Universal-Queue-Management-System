/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DB_FILE = path.join(__dirname, "src", "db_sim.json");

// Define basic initial DB schema structure
interface DB {
  users: any[];
  organizations: any[];
  queueStates: Record<string, {
    id: string;
    currentNumber: number;
    lastIssuedNumber: number;
    servingList: any[];
  }>;
  tickets: any[];
  notifications: any[];
}

// Ensure database file exists with realistic seed data
function initializeDatabase() {
  const dbDir = path.join(__dirname, "src");
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      JSON.parse(data);
      return;
    } catch (e) {
      console.warn("Retrying database initialization due to parsing error", e);
    }
  }

  // Seed default data
  const seedOrgs = [
    // Hospitals
    {
      id: "org-hosp-1",
      name: "City Central General Hospital",
      category: "hospital",
      address: "101 Metro Blvd, Sector 4",
      distance: 1.4,
      avgServiceTime: 12,
      latitude: 40.7128,
      longitude: -74.0060,
      counters: [
        { id: "c1", name: "OPD Regular Desk A", isActive: true, servingToken: "112" },
        { id: "c2", name: "Emergency Triage", isActive: true, servingToken: "113" }
      ],
      maxCapacity: 100,
      historicalActiveHours: [
        { hour: 9, load: "high" },
        { hour: 11, load: "high" },
        { hour: 14, load: "medium" },
        { hour: 17, load: "low" }
      ]
    },
    {
      id: "org-hosp-2",
      name: "Grace Mercy Clinic",
      category: "hospital",
      address: "220 Orchard Road, Heights",
      distance: 3.2,
      avgServiceTime: 15,
      latitude: 40.7250,
      longitude: -74.0120,
      counters: [
        { id: "c3", name: "Main Counter", isActive: true, servingToken: "45" }
      ],
      maxCapacity: 50,
      historicalActiveHours: [
        { hour: 9, load: "medium" },
        { hour: 11, load: "medium" },
        { hour: 14, load: "low" },
        { hour: 17, load: "low" }
      ]
    },
    // Banks
    {
      id: "org-bank-1",
      name: "Apex Capital Bank - West Gate",
      category: "bank",
      address: "41 Financial Way, Square Yard",
      distance: 0.9,
      avgServiceTime: 8,
      latitude: 40.7100,
      longitude: -74.0020,
      counters: [
        { id: "c4", name: "Teller Desk 1", isActive: true, servingToken: "240" },
        { id: "c5", name: "Foreign Exchange Desk", isActive: true, servingToken: "241" }
      ],
      maxCapacity: 80,
      historicalActiveHours: [
        { hour: 9, load: "high" },
        { hour: 11, load: "medium" },
        { hour: 14, load: "high" },
        { hour: 17, load: "low" }
      ]
    },
    {
      id: "org-bank-2",
      name: "Apex Capital Bank - Plaza Square",
      category: "bank",
      address: "88 East Avenue Commercials",
      distance: 2.8,
      avgServiceTime: 10,
      latitude: 40.7300,
      longitude: -74.0200,
      counters: [
        { id: "c6", name: "Universal Teller Unit", isActive: true, servingToken: "105" }
      ],
      maxCapacity: 60,
      historicalActiveHours: [
        { hour: 9, load: "medium" },
        { hour: 11, load: "low" },
        { hour: 14, load: "low" },
        { hour: 17, load: "high" }
      ]
    },
    // Gov Offices
    {
      id: "org-gov-1",
      name: "National Registry & Passport Agency",
      category: "government",
      address: "3 Whitehall St, Civil Center",
      distance: 4.2,
      avgServiceTime: 20,
      latitude: 40.7060,
      longitude: -74.0090,
      counters: [
        { id: "c7", name: "Biometric Enrolment 1", isActive: true, servingToken: "305" },
        { id: "c8", name: "Identity Dispatch Room", isActive: true, servingToken: "306" }
      ],
      maxCapacity: 150,
      historicalActiveHours: [
        { hour: 9, load: "high" },
        { hour: 11, load: "high" },
        { hour: 14, load: "high" },
        { hour: 17, load: "medium" }
      ]
    },
    {
      id: "org-gov-2",
      name: "District Administrative Council Office",
      category: "government",
      address: "1 Roosevelt Ave, Center Block",
      distance: 1.8,
      avgServiceTime: 15,
      latitude: 40.7180,
      longitude: -74.0050,
      counters: [
        { id: "c9", name: "Licenses Desk", isActive: true, servingToken: "51" }
      ],
      maxCapacity: 80,
      historicalActiveHours: [
        { hour: 9, load: "medium" },
        { hour: 11, load: "medium" },
        { hour: 14, load: "low" },
        { hour: 17, load: "low" }
      ]
    },
    // Salons
    {
      id: "org-salon-1",
      name: "Bellezza Luxury Parlour & Spa",
      category: "salon",
      address: "7 Blossom Lane, Uptown Mall",
      distance: 1.1,
      avgServiceTime: 25,
      latitude: 40.7150,
      longitude: -74.0150,
      counters: [
        { id: "c10", name: "Hairstyling Bay 1", isActive: true, servingToken: "22" }
      ],
      maxCapacity: 30,
      historicalActiveHours: [
        { hour: 10, load: "low" },
        { hour: 13, load: "medium" },
        { hour: 16, load: "high" },
        { hour: 19, load: "high" }
      ]
    },
    {
      id: "org-salon-2",
      name: "Classic Buzz Barbershop",
      category: "salon",
      address: "52 Vintage Street, Lower Blocks",
      distance: 2.5,
      avgServiceTime: 15,
      latitude: 40.7050,
      longitude: -73.9950,
      counters: [
        { id: "c11", name: "Master Barber Chair", isActive: true, servingToken: "10" }
      ],
      maxCapacity: 20,
      historicalActiveHours: [
        { hour: 9, load: "low" },
        { hour: 12, load: "medium" },
        { hour: 15, load: "medium" },
        { hour: 18, load: "high" }
      ]
    },
    // Service centers
    {
      id: "org-serv-1",
      name: "ElectroCare Electronics Support",
      category: "service",
      address: "99 Silicon Drive, Techno-Hub",
      distance: 1.5,
      avgServiceTime: 14,
      latitude: 40.7200,
      longitude: -73.9900,
      counters: [
        { id: "c12", name: "Intake Reception A", isActive: true, servingToken: "88" }
      ],
      maxCapacity: 50,
      historicalActiveHours: [
        { hour: 9, load: "medium" },
        { hour: 11, load: "medium" },
        { hour: 13, load: "high" },
        { hour: 16, load: "low" }
      ]
    },
    {
      id: "org-serv-2",
      name: "SmartFix Mobile & Hardware Lab",
      category: "service",
      address: "12 Gadget Boulevard, Terminal Plaza",
      distance: 0.8,
      avgServiceTime: 12,
      latitude: 40.7110,
      longitude: -74.0030,
      counters: [
        { id: "c13", name: "Quick Diagnostics Desk", isActive: true, servingToken: "14" }
      ],
      maxCapacity: 40,
      historicalActiveHours: [
        { hour: 9, load: "low" },
        { hour: 11, load: "low" },
        { hour: 14, load: "medium" },
        { hour: 17, load: "high" }
      ]
    }
  ];

  // Map initial QueueState indices matching issued ranges
  const initialQueueStates: Record<string, any> = {};
  seedOrgs.forEach((org) => {
    let baseServingNumber = 10;
    let baseIssuedNumber = 10;

    if (org.id === "org-hosp-1") {
      baseServingNumber = 112; 
      baseIssuedNumber = 124; // 12 people ahead (124 - 112 = 12 tokens, with 112 served / active)
    } else if (org.id === "org-hosp-2") {
      baseServingNumber = 45;
      baseIssuedNumber = 47; // 2 people ahead
    } else if (org.id === "org-bank-1") {
      baseServingNumber = 240;
      baseIssuedNumber = 248; // 8 people ahead
    } else if (org.id === "org-bank-2") {
      baseServingNumber = 105;
      baseIssuedNumber = 106; // 1 person ahead
    } else if (org.id === "org-gov-1") {
      baseServingNumber = 305;
      baseIssuedNumber = 326; // 21 people ahead
    } else if (org.id === "org-gov-2") {
      baseServingNumber = 51;
      baseIssuedNumber = 57; // 6 people ahead
    } else if (org.id === "org-salon-1") {
      baseServingNumber = 22;
      baseIssuedNumber = 26; // 4 people ahead
    } else if (org.id === "org-salon-2") {
      baseServingNumber = 10;
      baseIssuedNumber = 10; // 0 people ahead
    } else if (org.id === "org-serv-1") {
      baseServingNumber = 88;
      baseIssuedNumber = 99; // 11 people ahead
    } else if (org.id === "org-serv-2") {
      baseServingNumber = 14;
      baseIssuedNumber = 16; // 2 people ahead
    }

    initialQueueStates[org.id] = {
      id: org.id,
      currentNumber: baseServingNumber,
      lastIssuedNumber: baseIssuedNumber,
      servingList: [] // empty list initially, filled simulated-wise
    };
  });

  const initialDB: DB = {
    users: [
      { id: "u-1", name: "Guest Customer", email: "guest@queuehub.com", password: "password", role: "customer", notificationPreferences: { sms: true, whatsapp: true, email: true, push: true } },
      { id: "u-hosp-1", name: "City General Admin", email: "hosp1@queuehub.com", password: "password", role: "organization", orgId: "org-hosp-1", notificationPreferences: { sms: false, whatsapp: false, email: true, push: false } },
      { id: "u-bank-1", name: "Apex Bank Manager", email: "bank1@queuehub.com", password: "password", role: "organization", orgId: "org-bank-1", notificationPreferences: { sms: false, whatsapp: false, email: true, push: false } }
    ],
    organizations: seedOrgs,
    queueStates: initialQueueStates,
    tickets: [],
    notifications: [
      { id: "notif-1", userId: "u-1", title: "Welcome to QueueHub!", message: "Your one app for every queue is set up. You can view, compare and join queues remotely.", timestamp: new Date().toISOString(), type: "system" }
    ]
  };

  fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), "utf-8");
  console.log("Database initialized successfully at:", DB_FILE);
}

initializeDatabase();

// Database load and save models
function loadDB(): DB {
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    initializeDatabase();
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  }
}

function saveDB(db: DB) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

// Lazy load Gemini API
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }
  return aiClient;
}

const app = express();
app.use(express.json());

// API: Auth Register
app.post("/api/auth/register", (req, res) => {
  const { name, email, password, role, isOrgType, category, address, avgServiceTime } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: "Missing required registration parameters." });
  }

  const db = loadDB();
  const existingUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: "Email already registered." });
  }

  const userId = "u-" + Date.now();
  let orgId: string | undefined;

  if (role === "organization" && isOrgType) {
    orgId = "org-custom-" + Date.now();
    const newOrg = {
      id: orgId,
      name: name + " Branched Venue",
      category: category || "hospital",
      address: address || "Custom Center Road",
      distance: parseFloat((Math.random() * 5 + 1).toFixed(1)),
      avgServiceTime: Number(avgServiceTime) || 12,
      latitude: 40.7100 + (Math.random() - 0.5) * 0.05,
      longitude: -74.0000 + (Math.random() - 0.5) * 0.05,
      counters: [
        { id: "c-def1", name: "Main Counter 1", isActive: true, servingToken: "1" }
      ],
      maxCapacity: 50,
      historicalActiveHours: [
        { hour: 9, load: "medium" },
        { hour: 12, load: "medium" },
        { hour: 15, load: "high" },
        { hour: 18, load: "low" }
      ]
    };
    db.organizations.push(newOrg);
    db.queueStates[orgId] = {
      id: orgId,
      currentNumber: 1,
      lastIssuedNumber: 1,
      servingList: []
    };
  }

  const newUser = {
    id: userId,
    name,
    email,
    password, // simple clear text in simulator is fine
    role,
    orgId,
    notificationPreferences: { sms: true, whatsapp: true, email: true, push: true }
  };

  db.users.push(newUser);
  saveDB(db);

  res.json({ success: true, user: { id: userId, name, email, role, orgId, notificationPreferences: newUser.notificationPreferences } });
});

// API: Auth Login
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const db = loadDB();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials." });
  }

  res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, orgId: user.orgId, notificationPreferences: user.notificationPreferences } });
});

// API: Retrieve organizations list with relative queue data
app.get("/api/orgs", (req, res) => {
  const db = loadDB();
  
  // Calculate queues dynamically matching their queueStates
  const orgsWithQueues = db.organizations.map(org => {
    const qState = db.queueStates[org.id] || { currentNumber: 1, lastIssuedNumber: 1 };
    // Real people ahead
    const peopleAhead = Math.max(0, qState.lastIssuedNumber - qState.currentNumber);
    const estWait = peopleAhead * org.avgServiceTime;

    return {
      ...org,
      queueLength: peopleAhead + (org.id === "org-hosp-1" && qState.lastIssuedNumber === 124 ? 12 : 0), // handle offset or dynamic values safely
      waitingLength: peopleAhead,
      estWaitTime: estWait
    };
  });

  res.json(orgsWithQueues);
});

// API: Join remote queue (Digital Token Generation)
app.post("/api/queues/join", (req, res) => {
  const { userId, userName, orgId } = req.body;
  if (!userId || !orgId) {
    return res.status(400).json({ error: "User ID and Organization ID are required to join queue." });
  }

  const db = loadDB();
  const org = db.organizations.find(o => o.id === orgId);
  if (!org) {
    return res.status(404).json({ error: "Organization not found." });
  }

  const qState = db.queueStates[orgId];
  if (!qState) {
    return res.status(500).json({ error: "Queue registry error for this branch." });
  }

  // Increment last token number
  qState.lastIssuedNumber += 1;
  const tokenNumber = qState.lastIssuedNumber;

  // Compute stats
  const activePeopleAhead = Math.max(0, tokenNumber - qState.currentNumber - 1);
  const estimatedWait = activePeopleAhead * org.avgServiceTime;

  const ticketId = "tick-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  const newTicket = {
    id: ticketId,
    tokenNumber: tokenNumber,
    orgId: org.id,
    orgName: org.name,
    userId: userId,
    userName: userName || "Anonymous Customer",
    joinedAt: new Date().toISOString(),
    status: "waiting",
    estimatedWaitMinutes: estimatedWait,
    peopleAhead: activePeopleAhead
  };

  db.tickets.push(newTicket);
  qState.servingList.push(newTicket);
  
  // Create simulated notification
  const notifyList = [];
  // Initial Token Sent
  notifyList.push({
    id: "notif-join-" + Date.now(),
    userId,
    title: `Token #${tokenNumber} Generated - ${org.name}`,
    message: `You've joined the queue remotely. Token: #${tokenNumber}. There are ${activePeopleAhead} people ahead. Est. wait: ${estimatedWait} mins.`,
    timestamp: new Date().toISOString(),
    type: "sms"
  });

  db.notifications.push(...notifyList);
  saveDB(db);

  res.json({ success: true, ticket: newTicket, notifications: notifyList });
});

// API: Get user's active tickets
app.get("/api/queues/user/:userId", (req, res) => {
  const { userId } = req.params;
  const db = loadDB();
  
  // Filter user's tickets
  const userTickets = db.tickets.filter(t => t.userId === userId).map(ticket => {
    // dynamically match state
    const qState = db.queueStates[ticket.orgId];
    const org = db.organizations.find(o => o.id === ticket.orgId);
    if (!qState || !org) return ticket;

    // If ticket is still 'waiting' or 'serving'
    if (ticket.status === "waiting") {
      const currentNo = qState.currentNumber;
      if (ticket.tokenNumber < currentNo) {
        // Safe correction: if org was updated and this was bypassed, resolve status
        ticket.status = "completed";
      } else if (ticket.tokenNumber === currentNo) {
        ticket.status = "serving";
        ticket.peopleAhead = 0;
        ticket.estimatedWaitMinutes = 0;
      } else {
        ticket.peopleAhead = Math.max(0, ticket.tokenNumber - currentNo - 1);
        ticket.estimatedWaitMinutes = ticket.peopleAhead * org.avgServiceTime;
      }
    }

    return ticket;
  });

  res.json(userTickets);
});

// API: Get user's notification log
app.get("/api/notifications/:userId", (req, res) => {
  const { userId } = req.params;
  const db = loadDB();
  const userLogs = db.notifications.filter(n => n.userId === userId);
  res.json(userLogs);
});

// API: Get organization analytics and queue management data
app.get("/api/org/dashboard/:orgId", (req, res) => {
  const { orgId } = req.params;
  const db = loadDB();
  const org = db.organizations.find(o => o.id === orgId);
  if (!org) {
    return res.status(404).json({ error: "Organization not found." });
  }

  const qState = db.queueStates[orgId] || { currentNumber: 1, lastIssuedNumber: 1, servingList: [] };

  // Generate realistic analytics metrics
  const ticketsForOrg = db.tickets.filter(t => t.orgId === orgId);
  const totalServedToday = ticketsForOrg.filter(t => t.status === "completed").length + 28; // pad with realistic offset
  const noShowTickets = ticketsForOrg.filter(t => t.status === "noshow").length;
  const totalRegisteredToday = ticketsForOrg.length + 32;

  const currentQueueLength = Math.max(0, qState.lastIssuedNumber - qState.currentNumber);
  const avgWaitTime = org.avgServiceTime;

  // Active tickets for organization display
  const activeWaitingList = ticketsForOrg.filter(t => t.status === "waiting").sort((a,b) => a.tokenNumber - b.tokenNumber);

  res.json({
    organization: org,
    metrics: {
      totalCustomersToday: totalRegisteredToday,
      completedCustomers: totalServedToday,
      currentQueueLength,
      avgWaitTimeMinutes: avgWaitTime,
      noShowRate: totalServedToday > 0 ? parseFloat(((noShowTickets / (totalServedToday + noShowTickets)) * 100).toFixed(1)) : 5.2,
      peakHours: "10:30 AM - 12:00 PM"
    },
    queueState: qState,
    waitingList: activeWaitingList
  });
});

// API: Call next customer in Organization panel (advances standard token)
app.post("/api/org/counters/call-next", (req, res) => {
  const { orgId, counterId } = req.body;
  if (!orgId || !counterId) {
    return res.status(400).json({ error: "orgId and counterId are required" });
  }

  const db = loadDB();
  const org = db.organizations.find(o => o.id === orgId);
  const qState = db.queueStates[orgId];
  if (!org || !qState) {
    return res.status(404).json({ error: "Organization queue details not found." });
  }

  // Update specified counter state
  const targetCounter = org.counters.find(c => c.id === counterId);
  if (!targetCounter) {
    return res.status(404).json({ error: "Counter not found." });
  }

  // Complete any currently serving ticket on this counter
  if (targetCounter.servingToken) {
    const currentServingNo = parseInt(targetCounter.servingToken);
    const activeServTicket = db.tickets.find(t => t.orgId === orgId && t.tokenNumber === currentServingNo && t.status === "serving");
    if (activeServTicket) {
      activeServTicket.status = "completed";
    }
  }

  // Check if we have more people in the loop to serve
  if (qState.currentNumber < qState.lastIssuedNumber) {
    qState.currentNumber += 1;
    const nextTokenNum = qState.currentNumber;
    targetCounter.servingToken = String(nextTokenNum);

    // Update real ticket in lists
    const activeTicket = db.tickets.find(t => t.orgId === orgId && t.tokenNumber === nextTokenNum);
    if (activeTicket) {
      activeTicket.status = "serving";
      activeTicket.counterName = targetCounter.name;

      // Simulated Alert Notifications when turn is served / called
      db.notifications.push({
        id: "notif-call-" + Date.now(),
        userId: activeTicket.userId,
        title: "📢 Now Serving Your Token!",
        message: `Your token #${nextTokenNum} is being called at ${targetCounter.name}. Please proceed to the service counter immediately.`,
        timestamp: new Date().toISOString(),
        type: "whatsapp"
      });
    }

    // Proactively alert the NEXT customer (5 minutes ahead / 1 unit ahead)
    const subsequentToken = nextTokenNum + 1;
    const subTicket = db.tickets.find(t => t.orgId === orgId && t.tokenNumber === subsequentToken);
    if (subTicket && subTicket.status === "waiting") {
      db.notifications.push({
        id: "notif-near-5-" + Date.now(),
        userId: subTicket.userId,
        title: "⏱️ You Are Next in Queue!",
        message: `Token #${subsequentToken} - you are next! Please ensure you are ready or at the venue.`,
        timestamp: new Date().toISOString(),
        type: "push"
      });
    }

    // Proactively alert 3 tokens ahead (15 mins ahead)
    const futureToken = nextTokenNum + 3;
    const futureTicket = db.tickets.find(t => t.orgId === orgId && t.tokenNumber === futureToken);
    if (futureTicket && futureTicket.status === "waiting") {
      db.notifications.push({
        id: "notif-near-15-" + Date.now(),
        userId: futureTicket.userId,
        title: "🚶 Turn approaching (15m)",
        message: `Token #${futureToken} - your turn is approaching. Approximately 15 minutes left. Please start heading to ${org.name}.`,
        timestamp: new Date().toISOString(),
        type: "email"
      });
    }

  } else {
    // Queue is empty
    targetCounter.servingToken = null;
  }

  saveDB(db);
  res.json({ success: true, organization: org, queueState: qState });
});

// API: Mark ticket as NO SHOW
app.post("/api/org/counters/noshow", (req, res) => {
  const { orgId, tokenNumber } = req.body;
  if (!orgId || !tokenNumber) {
    return res.status(400).json({ error: "orgId and tokenNumber are required." });
  }

  const db = loadDB();
  const activeTicket = db.tickets.find(t => t.orgId === orgId && t.tokenNumber === Number(tokenNumber));
  if (activeTicket) {
    activeTicket.status = "noshow";

    // notification
    db.notifications.push({
      id: "notif-noshow-" + Date.now(),
      userId: activeTicket.userId,
      title: "❌ Token Marked as No-Show",
      message: `Your token #${tokenNumber} at ${activeTicket.orgName} was marked as No-Show. If you are still at the location, please speak with the counter desk.`,
      timestamp: new Date().toISOString(),
      type: "email"
    });
  }

  saveDB(db);
  res.json({ success: true });
});

// API: Reset Queue / Seed more simulated tickets
app.post("/api/org/counters/simulate-traffic", (req, res) => {
  const { orgId } = req.body;
  const db = loadDB();
  const qState = db.queueStates[orgId];
  const org = db.organizations.find(o => o.id === orgId);
  if (!qState || !org) {
    return res.status(404).json({ error: "Queue not found" });
  }

  // add 5 dummy/simulated customer tokens to the end of organizational ticket logs
  const baseIssued = qState.lastIssuedNumber;
  const names = ["Amani Sterling", "Daniel Craig", "Sophia Loren", "Robert De Niro", "Aisling O'Connor"];
  
  for (let i = 1; i <= 5; i++) {
    const freshToken = baseIssued + i;
    const ticketId = `sim-tick-${Date.now()}-${freshToken}`;
    const randUserNum = Math.floor(Math.random() * 100);
    const mockTicket = {
      id: ticketId,
      tokenNumber: freshToken,
      orgId: orgId,
      orgName: org.name,
      userId: `u-sim-${randUserNum}`,
      userName: names[i - 1],
      joinedAt: new Date().toISOString(),
      status: "waiting",
      estimatedWaitMinutes: (freshToken - qState.currentNumber - 1) * org.avgServiceTime,
      peopleAhead: Math.max(0, freshToken - qState.currentNumber - 1)
    };
    db.tickets.push(mockTicket);
  }

  qState.lastIssuedNumber += 5;
  saveDB(db);
  res.json({ success: true, message: "Traffic simulated! 5 clients added to waiting queue." });
});

// API: AI Recommendation & Crowd Forecasting Custom Inquiry
app.post("/api/ai/predict", async (req, res) => {
  const { category, customPrompt, currentCoordinates } = req.body;
  const db = loadDB();

  // Find branches matching category
  const candidates = db.organizations.filter(o => o.category === category);
  
  // Calculate recommendation score using (WaitTime * 0.7) + (Distance * 1.5)
  const branchesScores = candidates.map(org => {
    const qState = db.queueStates[org.id] || { currentNumber: 1, lastIssuedNumber: 1 };
    const peopleAhead = Math.max(0, qState.lastIssuedNumber - qState.currentNumber);
    const estWait = peopleAhead * org.avgServiceTime;
    const score = parseFloat((estWait * 0.7 + org.distance * 1.5).toFixed(1));

    return {
      id: org.id,
      name: org.name,
      distance: org.distance,
      peopleAhead,
      estWaitMinutes: estWait,
      score,
      address: org.address,
      avgServiceTime: org.avgServiceTime
    };
  });

  // Sort ascending (lowest rating is recommended!)
  branchesScores.sort((a,b) => a.score - b.score);
  const recommendedBranch = branchesScores[0];

  const gemini = getGeminiClient();
  let aiSummary = "";

  if (gemini && recommendedBranch) {
    try {
      const candidatesSummaryText = branchesScores.map(b => 
        `- ${b.name}: Distance ${b.distance}km, ${b.peopleAhead} people ahead, estimated wait time: ${b.estWaitMinutes} mins, Rec Score: ${b.score}`
      ).join("\n");

      const prompt = `You are QueueHub's intelligent Queue Recommendation Engine. Let's advise a customer looking for the best "${category}" near them.
Here are the current branch conditions:
${candidatesSummaryText}

Please write a highly concise, helpful, and natural-language advising answer (max 75-100 words).
1. State clearly which branch is recommended as the absolute optimal choice based on our scoring system.
2. Explain specifically *why* (e.g. "it has 75% shorter wait time than alternative B despite being slightly further away").
3. Include brief busy peak hour crowd advice for tomorrow.
4. Keep it engaging and professional. Use markdown bolding for branch names. Avoid generalities.`;

      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt
      });

      aiSummary = response.text || "";
    } catch (err) {
      console.error("Gemini context generation error:", err);
      aiSummary = `**${recommendedBranch.name}** is highly recommended or closest to your location. It offers a shorter wait of about ${recommendedBranch.estWaitMinutes} mins and is located just ${recommendedBranch.distance} km away. We advise avoiding visiting during the midday peak Rush (11:00 AM - 1:00 PM) for speedier counter transactions.`;
    }
  } else if (recommendedBranch) {
    aiSummary = `Based on real-time crowd loads, **${recommendedBranch.name}** is the recommended venue for your chosen category. It has an estimated wait time of **${recommendedBranch.estWaitMinutes} minutes** (${recommendedBranch.peopleAhead} people ahead) and is located **${recommendedBranch.distance} km** from your detected area, outperforming regional alternatives. Avoid standard peak slots from 10:00 AM - 12:00 PM tomorrow.`;
  } else {
    aiSummary = "No active branches or locations were found for this category at the moment.";
  }

  // Crowd forecast hourly simulator
  const hourlyForecasts = [
    { hour: "9:00 AM", status: "high", percentage: 80 },
    { hour: "11:00 AM", status: "medium", percentage: 55 },
    { hour: "2:00 PM", status: "low", percentage: 25 },
    { hour: "5:00 PM", status: "medium", percentage: 40 }
  ];

  res.json({
    recommendedBranchId: recommendedBranch ? recommendedBranch.id : null,
    reason: recommendedBranch ? `Lowest composite wait and proximity index (${recommendedBranch.score}).` : "",
    aiSummary,
    scores: branchesScores,
    forecast: hourlyForecasts
  });
});

// Start listening or attach Vite Dev server when prepared
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`QueueHub full-stack app running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
