import { Simulation } from "../dist/core/index.js";
const sim = new Simulation(10, 42);
function arrival() {
  const item = sim.entity({ mass: sim.random.uniform(1, 2) });
  console.log(item);
  sim.schedule(sim.now + sim.random.exponential(3), arrival);
}
sim.schedule(0, arrival);
sim.run();
console.log("Final time", sim.now);
