import { StatsPeriod } from '@/types/workout';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const formatDurationClock = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  return [hrs, mins, secs]
    .map(unit => String(unit).padStart(2, '0'))
    .join(':');
};

export const formatDurationCard = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }

  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} min`;
};

export const formatDurationMinutes = (totalSeconds: number): string => {
  const mins = Math.round(Math.max(0, totalSeconds) / 60);
  return `${mins} min`;
};

export const formatDistanceKm = (
  distanceMeters: number,
  decimals = 2
): string => {
  const km = Math.max(0, distanceMeters) / 1000;
  return km.toFixed(decimals);
};

export const calculatePaceSecPerKm = (
  distanceMeters: number,
  durationSec: number
): number => {
  if (distanceMeters < 10 || durationSec <= 0) {
    return 0;
  }
  return durationSec / (distanceMeters / 1000);
};

export const formatPace = (secPerKm: number, withUnit = false): string => {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) {
    return withUnit ? '--:-- /km' : '--:--';
  }

  const clamped = Math.min(Math.round(secPerKm), 3599);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  const formatted = `${mins}:${String(secs).padStart(2, '0')}`;

  return withUnit ? `${formatted} /km` : formatted;
};

export const calculateCaloriesBurned = (
  distanceMeters: number,
  movingDurationSec: number,
  weightKg = 70
): number => {
  const distanceKm = Math.max(0, distanceMeters) / 1000;
  if (distanceKm < 0.01) {
    return 0;
  }

  const avgSpeedKmh =
    movingDurationSec > 0 ? distanceKm / (movingDurationSec / 3600) : 0;
  // Walking (~0.75 kcal/kg/km) vs Jogging/Running (~1.036 kcal/kg/km)
  const costPerKgPerKm = avgSpeedKmh >= 6.5 ? 1.036 : 0.75;
  return Math.round(weightKg * distanceKm * costPerKgPerKm);
};

export const formatActivityDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  const now = new Date();

  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return 'Today';
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) {
    return 'Yesterday';
  }

  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
};

export const getDefaultWorkoutTitle = (timestamp: number): string => {
  const hour = new Date(timestamp).getHours();
  if (hour >= 5 && hour < 12) return 'Morning Run';
  if (hour >= 12 && hour < 17) return 'Afternoon Run';
  if (hour >= 17 && hour < 21) return 'Evening Run';
  return 'Night Run';
};

export const getPeriodStartTimestamp = (period: StatsPeriod): number | null => {
  const now = new Date();

  if (period === 'This Week') {
    const start = new Date(now);
    const day = start.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diffToMonday);
    start.setHours(0, 0, 0, 0);
    return start.getTime();
  }

  if (period === 'This Month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return start.getTime();
  }

  return null;
};

export const getTodayStartTimestamp = (): number => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return start.getTime();
};

export const generateId = (prefix = 'id'): string => {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${random}`;
};

export const calculateElevationGain = (
  points: Array<{ altitude?: number }>
): number => {
  if (points.length < 2) {
    return 0;
  }

  let gainMeters = 0;
  let prevAlt: number | null = null;

  for (const pt of points) {
    const alt = pt.altitude;
    if (!Number.isFinite(alt) || alt === undefined || alt === 0) {
      continue;
    }

    if (prevAlt === null) {
      prevAlt = alt;
      continue;
    }

    const diff = alt - prevAlt;
    // Ignore minor GPS vertical jitter (< 2m), accumulate real climbs
    if (diff >= 2) {
      gainMeters += diff;
      prevAlt = alt;
    } else if (diff <= -2) {
      prevAlt = alt;
    }
  }

  return Math.round(gainMeters);
};
