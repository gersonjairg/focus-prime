// Convierte hora en formato 24h (HH:mm) a formato 12h (h:mm am/pm)
export function formatTo12Hour(time24: string): string {
  const [hours, minutes] = time24.split(':');
  const hour = parseInt(hours);
  const period = hour >= 12 ? 'pm' : 'am';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

// Convierte hora en formato 12h (h:mm am/pm) a formato 24h (HH:mm)
export function formatTo24Hour(time12: string): string {
  const match = time12.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
  if (!match) return time12; // Si no coincide, retornar como está

  let hour = parseInt(match[1]);
  const minutes = match[2];
  const period = match[3].toLowerCase();

  if (period === 'pm' && hour !== 12) {
    hour += 12;
  } else if (period === 'am' && hour === 12) {
    hour = 0;
  }

  return `${hour.toString().padStart(2, '0')}:${minutes}`;
}
