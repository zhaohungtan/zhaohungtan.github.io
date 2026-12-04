export const SHIFT_HOURS = 8;

export const STATIONS = [
  { name: "Receiving", capacity: 16 },
  { name: "Inspection", capacity: 12 },
  { name: "Kitting", capacity: 4 },
  { name: "Assembly", capacity: 14 },
];

const ARRIVAL_WEIGHTS = {
  scheduled: [3, 3, 3, 3, 2, 2, 0, 0],
  delayed: [0, 0, 2, 4, 4, 4, 2, 0],
};

export function simulateShift(plannedBuilds, kittingStaff, inboundSchedule) {
  const weights = ARRIVAL_WEIGHTS[inboundSchedule];
  const totalWeight = weights.reduce((total, weight) => total + weight, 0);
  const capacity = STATIONS.map((station) => (
    station.name === "Kitting" ? station.capacity * kittingStaff : station.capacity
  ));
  let queued = capacity.map(() => 0);
  let arrivals = 0;
  let completed = 0;
  let cumulativeWeight = 0;
  const timeline = [{
    arrivals,
    completed,
    stations: capacity.map((rate) => ({ capacity: rate, queued: 0, processed: 0, waiting: 0 })),
  }];

  for (const weight of weights) {
    cumulativeWeight += weight;
    const arrivalsToDate = Math.floor(plannedBuilds * cumulativeWeight / totalWeight);
    queued[0] += arrivalsToDate - arrivals;
    arrivals = arrivalsToDate;

    const processed = queued.map((count, index) => Math.min(count, capacity[index]));
    const waiting = queued.map((count, index) => count - processed[index]);
    // Downstream work becomes available at the next hour boundary.
    queued = waiting.map((count, index) => count + (processed[index - 1] ?? 0));
    completed += processed.at(-1);
    timeline.push({
      arrivals,
      completed,
      stations: queued.map((count, index) => ({
        capacity: capacity[index],
        queued: count,
        processed: processed[index],
        waiting: waiting[index],
      })),
    });
  }

  return timeline;
}
