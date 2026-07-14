import { format, formatDistanceToNow, parseISO, isValid } from "date-fns";
import { es } from "date-fns/locale";

export function formatDate(date, pattern = "dd/MM/yyyy") {
  if (!date) return "";
  const d = typeof date === "string" ? parseISO(date) : date;
  if (!isValid(d)) return "";
  return format(d, pattern, { locale: es });
}

export function formatDateTime(date) {
  if (!date) return "";
  const d = typeof date === "string" ? parseISO(date) : date;
  if (!isValid(d)) return "";
  return format(d, "dd/MM/yyyy HH:mm", { locale: es });
}

export function formatTime(time) {
  if (!time) return "";
  return time.slice(0, 5);
}

export function formatRelativeTime(date) {
  if (!date) return "";
  const d = typeof date === "string" ? parseISO(date) : date;
  if (!isValid(d)) return "";
  return formatDistanceToNow(d, { addSuffix: true, locale: es });
}

export function formatDocumentNumber(doc) {
  if (!doc) return "";
  return doc.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function getInitials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function truncateText(text, maxLength = 100) {
  if (!text || text.length <= maxLength) return text || "";
  return text.slice(0, maxLength) + "...";
}
