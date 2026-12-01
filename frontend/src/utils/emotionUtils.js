export const toUiEmotionType = (type) => type === "thank_you" ? "thank-you" : type;
export const toDbEmotionType = (type) => type === "thank-you" ? "thank_you" : type;

// Construct boundaries in local time before converting to UTC. Do not use
// fixed UTC month boundaries or slice UTC date strings for calendar dates.
export function localMonthRange(year, month) {
  return {
    start: new Date(year, month, 1).toISOString(),
    end: new Date(year, month + 1, 1).toISOString()
  };
}

export function groupActivitiesByLocalDay(activities, year, month) {
  const days = {};
  for (const activity of activities) {
    const date = new Date(activity.activityDate);
    if (date.getFullYear() !== year || date.getMonth() !== month) continue;
    (days[date.getDate()] ||= []).push(activity);
  }
  return days;
}
