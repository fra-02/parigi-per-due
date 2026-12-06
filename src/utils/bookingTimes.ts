import type { BookingRecord, DayPlan } from '../types/travel';
import { minutesToTimeStr, parseTimeToMinutes } from './timeAndLinks';

export function voucherTime(booking: BookingRecord) {
  return booking.status === 'confirmed' && /^([01]\d|2[0-3]):[0-5]\d$/.test(booking.confirmedTime ?? '')
    ? booking.confirmedTime : null;
}

export function arrivalTime(booking: BookingRecord) {
  const time = voucherTime(booking);
  if (booking.arrivalTime !== undefined) {
    return booking.arrivalTime && (!time || booking.arrivalTime <= time) ? booking.arrivalTime : null;
  }
  const leadMinutes: Record<string, number> = { 'bk-cruise': 30, 'bk-opera': 15, 'bk-sainte-chapelle': 30 };
  const lead = leadMinutes[booking.id];
  return lead && time ? minutesToTimeStr(parseTimeToMinutes(time) - lead) : null;
}

export function applyBookings(days: DayPlan[], bookings: BookingRecord[]): DayPlan[] {
  const byStop = new Map(bookings.map(b => [b.activityId, b]));
  const cruise = bookings.find(b => b.id === 'bk-cruise');
  return days.map(day => ({
    ...day,
    activities: day.activities.map(activity => {
      if (activity.id === 'd3-s12' && cruise && arrivalTime(cruise)) {
        return { ...activity, time: arrivalTime(cruise)!, departureTime: voucherTime(cruise) ?? undefined, timeStatus: 'user_confirmed', status: 'confirmed' };
      }
      const booking = byStop.get(activity.id);
      if (!booking) return activity;
      const time = voucherTime(booking);
      const boarding = booking.id === 'bk-cruise' ? day.activities.find(stop => stop.id === 'd3-s12') : undefined;
      const cruiseDetail = boarding && time
        ? 'Fine prevista alle ' + minutesToTimeStr(parseTimeToMinutes(time) + activity.durationMinutes) + '.'
        : undefined;
      return {
        ...activity,
        ...(boarding && { coordinates: boarding.coordinates, walking: boarding.walking, citymapper: boarding.citymapper }),
        ...(cruiseDetail && { description: cruiseDetail, shortHistory: cruiseDetail }),
        time: time ?? activity.time,
        timeStatus: time ? 'user_confirmed' : 'indicative',
        status: booking.status,
        arrivalTime: arrivalTime(booking) ?? undefined,
      };
    }),
  }));
}
