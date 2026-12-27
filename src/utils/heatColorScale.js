// Accessible Thermal Heat Palette & Color Scale Mapping
// Meets PRD Section 3 (Accessibility) & Section 7 (Dark Mode Considerations)

export const getLSTColor = (lstCelsius, isDarkMode = true) => {
  if (lstCelsius == null) return "#94a3b8"; // Default slate

  // Accessible thermal gradient: Cool (Emerald) -> Moderate (Amber/Gold) -> High (Coral) -> Extreme (Deep Crimson)
  if (lstCelsius < 35.0) {
    return isDarkMode ? "#10b981" : "#059669"; // Cool Emerald Green (<35°C)
  } else if (lstCelsius < 38.0) {
    return isDarkMode ? "#f59e0b" : "#d97706"; // Moderate Warm Gold/Amber (35-38°C)
  } else if (lstCelsius < 41.0) {
    return isDarkMode ? "#f97316" : "#ea580c"; // High Warm Orange/Coral (38-41°C)
  } else if (lstCelsius < 43.0) {
    return isDarkMode ? "#ef4444" : "#dc2626"; // Extreme Crimson Red (41-43°C)
  } else {
    return isDarkMode ? "#b91c1c" : "#991b1b"; // Hazardous Deep Burgundy/Purple (>43°C)
  }
};

export const getLSTSeverityLabel = (lstCelsius) => {
  if (lstCelsius == null) return "Unknown";
  if (lstCelsius < 35.0) return "Optimal / Cool";
  if (lstCelsius < 38.0) return "Moderate Heat";
  if (lstCelsius < 41.0) return "High Heat Stress";
  if (lstCelsius < 43.0) return "Critical Heat Zone";
  return "Hazardous Thermal Peak";
};

export const getCanopyColor = (canopyPct) => {
  if (canopyPct == null) return "#94a3b8";
  if (canopyPct >= 30) return "#22c55e"; // Dense Shade (Green)
  if (canopyPct >= 18) return "#84cc16"; // Moderate Canopy (Lime)
  if (canopyPct >= 12) return "#eab308"; // Low Canopy (Yellow)
  return "#f97316"; // Deforested / Vulnerable (Orange)
};

export const getAlertSeverityBadge = (severity) => {
  switch (severity) {
    case "CRITICAL":
      return { bg: "rgba(220, 38, 38, 0.2)", color: "#f87171", border: "#ef4444", label: "Critical" };
    case "HIGH":
      return { bg: "rgba(234, 88, 12, 0.2)", color: "#fb923c", border: "#f97316", label: "High" };
    case "MEDIUM":
      return { bg: "rgba(234, 179, 8, 0.2)", color: "#facc15", border: "#eab308", label: "Medium" };
    case "LOW":
    default:
      return { bg: "rgba(59, 130, 246, 0.2)", color: "#60a5fa", border: "#3b82f6", label: "Low" };
  }
};

export const getInterventionStatusBadge = (status) => {
  switch (status) {
    case "COMPLETED":
      return { bg: "rgba(34, 197, 94, 0.15)", color: "#4ade80", border: "#22c55e", label: "Completed" };
    case "IN_PROGRESS":
      return { bg: "rgba(59, 130, 246, 0.15)", color: "#60a5fa", border: "#3b82f6", label: "In Progress" };
    case "APPROVED":
      return { bg: "rgba(168, 85, 247, 0.15)", color: "#c084fc", border: "#a855f7", label: "Approved" };
    case "PROPOSED":
      return { bg: "rgba(234, 179, 8, 0.15)", color: "#facc15", border: "#eab308", label: "Proposed" };
    case "CANCELLED":
    default:
      return { bg: "rgba(148, 163, 184, 0.15)", color: "#94a3b8", border: "#64748b", label: "Cancelled" };
  }
};
