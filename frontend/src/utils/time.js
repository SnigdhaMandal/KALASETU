export function formatTimeRemaining(targetIso, status, includeSeconds = false) {
  if (status === "ENDED") return "Auction completed";
  if (status === "CANCELLED") return "Cancelled";

  const target = new Date(targetIso).getTime();
  const diff = target - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return status === "UPCOMING" ? "Starting soon" : "Ending soon";
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const prefix = status === "UPCOMING" ? "Starts in " : "Ends in ";
  if (includeSeconds) {
    if (days > 0) return `${prefix}${days}d ${hours}h ${minutes}m ${seconds}s`;
    if (hours > 0) return `${prefix}${hours}h ${minutes}m ${seconds}s`;
    return `${prefix}${minutes}m ${seconds}s`;
  }

  if (days > 0) return `${prefix}${days}d ${hours}h`;
  if (hours > 0) return `${prefix}${hours}h ${minutes}m`;
  return `${prefix}${Math.max(minutes, 1)}m`;
}

export function formatDateTime(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatStatusLabel(status) {
  switch (status) {
    case "ACTIVE":
      return "Live";
    case "UPCOMING":
      return "Upcoming";
    case "ENDED":
      return "Completed";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status;
  }
}
