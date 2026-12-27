// Initial Seed Data for CoolSpot Vizag based on PRD Section 11 & 13

export const INITIAL_USERS = [
  {
    userId: "u-501",
    fullName: "Ravi Kumar",
    email: "ravi.kumar@gvmc.gov.in",
    role: "FIELD_OFFICER",
    wardId: "w-104", // Gajuwaka Ward 45
    password: "Field@2026!"
  },
  {
    userId: "u-502",
    fullName: "Priya Sharma",
    email: "priya.sharma@gvmc.gov.in",
    role: "ANALYST",
    wardId: null,
    password: "Analyst@2026!"
  },
  {
    userId: "u-503",
    fullName: "K. Satyanarayana",
    email: "satyanarayana.k@gvmc.gov.in",
    role: "SUPERVISOR",
    wardId: null,
    password: "Super@2026!"
  },
  {
    userId: "u-504",
    fullName: "Admin GVMC",
    email: "admin@gvmc.gov.in",
    role: "ADMIN",
    wardId: null,
    password: "Admin@2026!"
  }
];

export const INITIAL_INTERVENTIONS = [
  {
    interventionId: "ci-77",
    wardId: "w-104",
    interventionType: "SHADE_TREES",
    status: "IN_PROGRESS",
    plannedUnits: 200,
    completedUnits: 80,
    budgetAllocatedInr: 450000,
    startDate: "2026-06-01",
    targetCompletionDate: "2026-09-30",
    actualCompletionDate: null,
    completionPhotoUrl: null,
    createdBy: "u-502"
  },
  {
    interventionId: "ci-78",
    wardId: "w-103",
    interventionType: "COOL_ROOFS",
    status: "PROPOSED",
    plannedUnits: 150,
    completedUnits: 0,
    budgetAllocatedInr: 600000,
    startDate: "2026-08-01",
    targetCompletionDate: "2026-11-15",
    actualCompletionDate: null,
    completionPhotoUrl: null,
    createdBy: "u-502"
  },
  {
    interventionId: "ci-79",
    wardId: "w-117",
    interventionType: "GREEN_CORRIDOR",
    status: "IN_PROGRESS",
    plannedUnits: 500,
    completedUnits: 320,
    budgetAllocatedInr: 1200000,
    startDate: "2026-05-15",
    targetCompletionDate: "2026-10-31",
    actualCompletionDate: null,
    completionPhotoUrl: null,
    createdBy: "u-503"
  },
  {
    interventionId: "ci-80",
    wardId: "w-115",
    interventionType: "WATER_FEATURES",
    status: "APPROVED",
    plannedUnits: 4,
    completedUnits: 0,
    budgetAllocatedInr: 850000,
    startDate: "2026-07-01",
    targetCompletionDate: "2026-12-01",
    actualCompletionDate: null,
    completionPhotoUrl: null,
    createdBy: "u-502"
  },
  {
    interventionId: "ci-81",
    wardId: "w-102",
    interventionType: "SHADE_TREES",
    status: "COMPLETED",
    plannedUnits: 300,
    completedUnits: 300,
    budgetAllocatedInr: 550000,
    startDate: "2026-03-01",
    targetCompletionDate: "2026-06-30",
    actualCompletionDate: "2026-06-25",
    completionPhotoUrl: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80",
    createdBy: "u-502"
  }
];

export const INITIAL_ALERTS = [
  {
    alertId: "al-19",
    wardId: "w-104",
    alertType: "HIGH_HEAT_THRESHOLD",
    severity: "HIGH",
    message: "Mean LST reached 41.8°C, exceeding the critical 40°C threshold.",
    status: "OPEN",
    triggeredAt: "2026-07-30T02:20:00Z",
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null
  },
  {
    alertId: "al-20",
    wardId: "w-117",
    alertType: "HIGH_HEAT_THRESHOLD",
    severity: "CRITICAL",
    message: "Mean LST spiked to 43.2°C at Steel Plant Sector 1 industrial zone.",
    status: "OPEN",
    triggeredAt: "2026-07-30T02:20:00Z",
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null
  },
  {
    alertId: "al-21",
    wardId: "w-103",
    alertType: "LOW_CANOPY_COVERAGE",
    severity: "HIGH",
    message: "Tree canopy coverage critically low at 8.1% in Jagadamba commercial core.",
    status: "OPEN",
    triggeredAt: "2026-07-29T10:15:00Z",
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null
  },
  {
    alertId: "al-22",
    wardId: "w-115",
    alertType: "RAPID_HEAT_INCREASE",
    severity: "MEDIUM",
    message: "Temperature increased +2.4°C over previous satellite revisit cycle.",
    status: "ACKNOWLEDGED",
    triggeredAt: "2026-07-28T04:30:00Z",
    acknowledgedBy: "u-501",
    acknowledgedAt: "2026-07-28T09:05:00Z",
    resolvedAt: null
  },
  {
    alertId: "al-23",
    wardId: "w-111",
    alertType: "HIGH_HEAT_THRESHOLD",
    severity: "HIGH",
    message: "Commercial surface heat index recorded at 41.2°C.",
    status: "OPEN",
    triggeredAt: "2026-07-30T02:20:00Z",
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null
  },
  {
    alertId: "al-24",
    wardId: "w-114",
    alertType: "LOW_CANOPY_COVERAGE",
    severity: "MEDIUM",
    message: "Sheela Nagar canopy cover logged below 11% threshold.",
    status: "RESOLVED",
    triggeredAt: "2026-07-20T08:00:00Z",
    acknowledgedBy: "u-503",
    acknowledgedAt: "2026-07-20T10:00:00Z",
    resolvedAt: "2026-07-25T14:30:00Z"
  }
];
