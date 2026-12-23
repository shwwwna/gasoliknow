import evs from "../data/evs.json";

const STUDY = evs.find((v) => v.id === "nwow-hero").url;

export default function EvSources() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section>
        <h2 className="mb-1 text-lg font-bold">Finding your km per kWh</h2>
        <p className="note max-w-prose">
          Your own figure from two full charges beats the test results here. If your car shows kWh per 100 km, divide 100 by it: 15 kWh/100 km is 6.7 km/kWh. The car tests are single reviewers' drives, mostly in slow city traffic averaging 12 to 20 km/h.
        </p>
      </section>
      <section>
        <h2 className="mb-1 text-lg font-bold">How it's calculated</h2>
        <p className="note max-w-prose">
          kWh = (city km ÷ city km/kWh + highway km ÷ highway km/kWh) ÷ (1 − charging loss). Cost = kWh × price + tolls. Round trip doubles that and adds parking once. Monthly = weekly × 52 ÷ 12.
        </p>
      </section>
      <section>
        <h2 className="mb-1 text-lg font-bold">Charging loss</h2>
        <p className="note max-w-prose">
          Some electricity is lost as heat before it reaches the battery, and you pay for it. The{" "}
          <a className="link" href="https://www.fueleconomy.gov/feg/atv-ev.shtml" target="_blank" rel="noreferrer">
            US Department of Energy
          </a>{" "}
          gives about 10% for cars. In{" "}
          <a className="link" href={STUDY} target="_blank" rel="noreferrer">
            University of the Philippines tests
          </a>
          , e-trikes lost about a third.
        </p>
      </section>
      <section>
        <h2 className="mb-1 text-lg font-bold">Not included</h2>
        <p className="note max-w-prose">Battery replacement, maintenance, and any parking or idle fee a charging station adds.</p>
      </section>
    </div>
  );
}
