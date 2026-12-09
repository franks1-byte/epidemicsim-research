export const SCENARIOS = {
  urban_flu: { name: 'Seasonal Respiratory Strain (R0 ≈ 2.4)', beta: 0.34, sigma: 0.25, gamma: 0.14, seedDistrict: 0 },
  campus_outbreak: { name: 'Dense Campus Vector (R0 ≈ 3.1)', beta: 0.44, sigma: 0.3, gamma: 0.14, seedDistrict: 2 },
  novel_pathogen: { name: 'Novel Airborne Pathogen (R0 ≈ 3.8)', beta: 0.54, sigma: 0.22, gamma: 0.14, seedDistrict: 4 },
};

const BASE_DISTRICTS = [
  { id: 0, name: 'Harbor Hub', x: 110, y: 120, pop: 12000, neighbors: [1, 3] },
  { id: 1, name: 'North Campus', x: 260, y: 80, pop: 15000, neighbors: [0, 2, 4] },
  { id: 2, name: 'Tech Park', x: 430, y: 95, pop: 11000, neighbors: [1, 5] },
  { id: 3, name: 'Old Quarter', x: 130, y: 270, pop: 14000, neighbors: [0, 4, 6] },
  { id: 4, name: 'Central Plaza', x: 300, y: 225, pop: 22000, neighbors: [1, 3, 5, 7] },
  { id: 5, name: 'East Market', x: 480, y: 235, pop: 13000, neighbors: [2, 4, 8] },
  { id: 6, name: 'West Suburbs', x: 160, y: 390, pop: 10000, neighbors: [3, 7] },
  { id: 7, name: 'Civic Commons', x: 340, y: 365, pop: 16000, neighbors: [4, 6, 8, 9] },
  { id: 8, name: 'South Station', x: 510, y: 365, pop: 12000, neighbors: [5, 7, 9] },
  { id: 9, name: 'Airport Corridor', x: 590, y: 210, pop: 9000, neighbors: [5, 8] },
];

export function createSimulation(scenarioId = 'urban_flu') {
  const sc = SCENARIOS[scenarioId] || SCENARIOS.urban_flu;
  const districts = BASE_DISTRICTS.map((d) => ({
    ...d,
    S: d.id === sc.seedDistrict ? d.pop - 60 : d.pop,
    E: d.id === sc.seedDistrict ? 40 : 0,
    I: d.id === sc.seedDistrict ? 20 : 0,
    R: 0,
    lockedDown: false,
    vaccinatedTotal: 0,
  }));

  return {
    day: 0,
    scenarioId,
    beta: sc.beta,
    sigma: sc.sigma,
    gamma: sc.gamma,
    budget: 1200,
    trust: 92,
    policies: {
      masks: false,
      tracing: false,
    },
    districts,
    history: [],
  };
}

export function stepSeirSimulation(sim, dtDays = 1) {
  const maskFactor = sim.policies.masks ? 0.72 : 1.0;
  const tracingFactor = sim.policies.tracing ? 0.8 : 1.0;
  const nextDistricts = sim.districts.map((d) => ({ ...d }));

  for (let idx = 0; idx < sim.districts.length; idx++) {
    const d = sim.districts[idx];
    const nd = nextDistricts[idx];
    const lockFactor = d.lockedDown ? 0.35 : 1.0;
    const effectiveBeta = sim.beta * maskFactor * tracingFactor * lockFactor;

    let externalForce = 0;
    for (const nId of d.neighbors) {
      const nb = sim.districts[nId];
      const nbMobility = d.lockedDown || nb.lockedDown ? 0.015 : 0.075;
      externalForce += nbMobility * (nb.I / nb.pop);
    }

    const forceOfInfection = effectiveBeta * (d.I / d.pop + externalForce);
    const newExposed = Math.min(d.S, forceOfInfection * d.S * dtDays);
    const newInfectious = Math.min(d.E, sim.sigma * d.E * dtDays);
    const newRecovered = Math.min(d.I, sim.gamma * d.I * dtDays);

    nd.S = Math.max(0, d.S - newExposed);
    nd.E = Math.max(0, d.E + newExposed - newInfectious);
    nd.I = Math.max(0, d.I + newInfectious - newRecovered);
    nd.R = Math.min(d.pop, d.R + newRecovered);
  }

  sim.districts = nextDistricts;
  sim.day += dtDays;

  const lockedCount = sim.districts.filter((d) => d.lockedDown).length;
  sim.trust = Math.max(0, Math.min(100, sim.trust - lockedCount * 0.45 + (lockedCount === 0 ? 0.15 : 0)));
  sim.budget = Math.max(0, sim.budget + 18 - (sim.policies.masks ? 5 : 0) - (sim.policies.tracing ? 8 : 0));

  const totals = summarizeSim(sim);
  sim.history.push(totals);
  return totals;
}

export function applyDistrictVaccination(sim, districtId, doses = 1600, cost = 140) {
  if (sim.budget < cost) return false;
  const d = sim.districts.find((x) => x.id === districtId);
  if (!d || d.S < 1) return false;
  const immunized = Math.min(d.S, doses);
  d.S -= immunized;
  d.R += immunized;
  d.vaccinatedTotal += immunized;
  sim.budget -= cost;
  return true;
}

export function summarizeSim(sim) {
  let S = 0, E = 0, I = 0, R = 0, pop = 0;
  for (const d of sim.districts) {
    S += d.S;
    E += d.E;
    I += d.I;
    R += d.R;
    pop += d.pop;
  }
  const maskFactor = sim.policies.masks ? 0.72 : 1.0;
  const tracingFactor = sim.policies.tracing ? 0.8 : 1.0;
  const lockAvg = sim.districts.reduce((acc, d) => acc + (d.lockedDown ? 0.35 : 1.0), 0) / sim.districts.length;
  const rt = ((sim.beta * maskFactor * tracingFactor * lockAvg) / sim.gamma) * (S / Math.max(1, pop));

  return {
    day: sim.day,
    S: Math.round(S),
    E: Math.round(E),
    I: Math.round(I),
    R: Math.round(R),
    rt: Math.round(rt * 100) / 100,
  };
}
