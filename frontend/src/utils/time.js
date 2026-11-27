export function formatTimeRemaining(targetIso, status) {
  if (status === "ENDED") return "Auction ended";
  if (status === "CANCELLED") return "Cancelled";

  const target = new Date(targetIso).getTime();
  const diff = target - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return status === "UPCOMING" ? "Starting soon" : "Ending soon";
  }

  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  const prefix = status === "UPCOMING" ? "Starts in " : "Ends in ";
  if (days > 0) return `${prefix}${days}d ${hours}h`;
  if (hours > 0) return `${prefix}${hours}h ${minutes}m`;
  return `${prefix}${Math.max(minutes, 1)}m`;
}
