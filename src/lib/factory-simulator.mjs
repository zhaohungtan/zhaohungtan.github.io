import { SHIFT_HOURS, STATIONS, simulateShift } from "./factory-model.mjs";

const plan = document.querySelector("#factory-plan");
const people = document.querySelector("#factory-staff");
const hour = document.querySelector("#factory-hour");
const play = document.querySelector("#factory-play");
const insight = document.querySelector("#factory-insight");
const controls = document.querySelector(".sim-controls");
const stations = document.querySelector("#factory-stations");
const bars = document.querySelector("#factory-bars");
const staffingCheck = document.querySelector("#factory-comparison");
const applyStaffing = document.querySelector("#factory-apply-staff");
let playback = null;

const stationCards = STATIONS.map(({ name }) => {
  const item = document.createElement("li");
  item.innerHTML = `
    <h3>${name}</h3>
    <p class="station-rate"></p>
    <p class="station-queue"></p>
    <p class="station-wait"></p>
  `;
  stations.append(item);
  return item;
});

const forecastBars = Array.from({ length: SHIFT_HOURS }, (_, index) => {
  const item = document.createElement("li");
  item.innerHTML = `
    <span class="forecast-count"></span>
    <div class="forecast-track" aria-hidden="true"><span class="forecast-fill"></span></div>
    <span class="forecast-hour">H${index + 1}</span>
  `;
  bars.append(item);
  return item;
});

function render() {
  const target = plan.valueAsNumber;
  const staff = people.valueAsNumber;
  const selectedHour = hour.valueAsNumber;
  const schedule = new FormData(controls).get("inbound");
  const forecast = simulateShift(target, staff, schedule);
  const state = forecast[selectedHour];
  const inProcess = state.arrivals - state.completed;

  document.querySelector("#factory-plan-value").value = target;
  document.querySelector("#factory-staff-value").value = staff;
  document.querySelector("#factory-hour-value").value = `Hour ${selectedHour} of ${SHIFT_HOURS}`;
  document.querySelector("#factory-completed").textContent = `${state.completed} / ${target}`;
  document.querySelector("#factory-work-in-process").textContent = inProcess;
  document.querySelector("#factory-inbound").textContent = target - state.arrivals;

  let largestBacklog = 0;
  let bottleneck = "";
  state.stations.forEach(({ capacity, queued, processed, waiting }, index) => {
    const card = stationCards[index];
    card.classList.toggle("congested", waiting > 0);
    card.querySelector(".station-rate").textContent = `${processed} processed · ${capacity}/h capacity`;
    card.querySelector(".station-queue").textContent = `${queued} queued`;
    card.querySelector(".station-wait").textContent = waiting ? `${waiting} carried over` : "Within capacity";
    if (waiting > largestBacklog) {
      largestBacklog = waiting;
      bottleneck = STATIONS[index].name;
    }
  });

  const updatedInsight = selectedHour === 0
    ? "The shift hasn’t started. Play it or move the time slider to see the floor change."
    : largestBacklog > 0
      ? `${bottleneck} has the largest backlog. ${largestBacklog} ${largestBacklog === 1 ? "set carried" : "sets carried"} over after hour ${selectedHour}.`
      : "No station exceeded its capacity this hour.";
  if (insight.textContent !== updatedInsight) insight.textContent = updatedInsight;

  forecast.slice(1).forEach(({ completed }, index) => {
    const item = forecastBars[index];
    const barHour = index + 1;
    item.classList.toggle("current-hour", barHour === selectedHour);
    item.querySelector(".forecast-count").textContent = completed;
    item.querySelector(".forecast-fill").style.setProperty("--fill", `${completed / target * 100}%`);
    item.setAttribute("aria-label", `Hour ${barHour}, ${completed} completed`);
  });

  const comparisonStaff = alternateStaff(staff);
  const comparison = simulateShift(target, comparisonStaff, schedule);
  const baselineBuilds = forecast.at(-1).completed;
  const comparisonBuilds = comparison.at(-1).completed;
  const difference = comparisonBuilds - baselineBuilds;
  const delta = difference === 0
    ? "no change"
    : `${difference > 0 ? "+" : ""}${difference} builds`;
  staffingCheck.textContent = `With ${staff} ${staff === 1 ? "operator" : "operators"} in kitting, the line completes ${baselineBuilds} builds by shift end. With ${comparisonStaff}, it completes ${comparisonBuilds} (${delta}).`;
  applyStaffing.textContent = `Use ${comparisonStaff} ${comparisonStaff === 1 ? "operator" : "operators"}`;
}

function alternateStaff(staff) {
  return staff < Number(people.max) ? staff + 1 : staff - 1;
}

function stopPlayback() {
  if (playback === null) return;
  clearInterval(playback);
  playback = null;
  play.textContent = "Play shift";
  insight.setAttribute("aria-live", "polite");
}

controls.addEventListener("input", () => {
  stopPlayback();
  render();
});

applyStaffing.addEventListener("click", () => {
  stopPlayback();
  people.value = String(alternateStaff(people.valueAsNumber));
  render();
});

play.addEventListener("click", () => {
  if (playback !== null) {
    stopPlayback();
    return;
  }
  if (hour.valueAsNumber === SHIFT_HOURS) hour.value = "0";
  insight.setAttribute("aria-live", "off");
  play.textContent = "Pause shift";
  render();
  playback = setInterval(() => {
    hour.stepUp();
    if (hour.valueAsNumber === SHIFT_HOURS) stopPlayback();
    render();
  }, 1000);
});

render();
