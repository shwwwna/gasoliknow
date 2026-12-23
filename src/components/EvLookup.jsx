import { useId, useState } from "react";
import evs from "../data/evs.json";
import { CAR_LOSS, specOf } from "../lib/ev.js";

/** Fill in km per kWh from a published test. Shows only the models of the chosen vehicle type. */
export default function EvLookup({ vehicle, onApply }) {
  const id = useId();
  const [modelId, setModelId] = useState("");
  const [applied, setApplied] = useState("");
  const models = evs.filter((v) => v.type === vehicle);
  const model = models.find((v) => v.id === modelId);
  const car = vehicle === "car";
  const split = car && model && model.highway !== model.city;

  return (
    <>
      <div>
        <label htmlFor={id} className="label">{car ? "Electric car model" : "E-trike model"}</label>
        <select id={id} className="control" value={model ? modelId : ""} onChange={(e) => setModelId(e.target.value)}>
          <option value="">Choose a model</option>
          {models.map((v) => (
            <option key={v.id} value={v.id}>
              {v.brand} {v.model}
            </option>
          ))}
        </select>
        {!model && <p className="note mt-1.5">Only models with a published test are listed. If yours isn't here, work it out below.</p>}
      </div>

      <div aria-live="polite">
        {model && (
          <div className="rounded-lg bg-tint p-4">
            <p className="text-lg font-bold tabular-nums">{split ? `${model.city} km/kWh city, ${model.highway} km/kWh highway` : `${model.city} km/kWh`}</p>
            <p className="note mt-1">
              From a {model.source} test, {model.year}. {model.test} Yours will differ.{" "}
              <a href={model.url} target="_blank" rel="noreferrer" className="link">
                Read the test
              </a>
            </p>
            {car && !split && <p className="note mt-1">The test gave one figure, so it is used for both city and highway.</p>}
            <p className="note mt-1">
              {car ? `Measured at the battery, so charging loss is set to ${CAR_LOSS}%.` : "Measured at the socket, so charging loss is already counted and is set to 0."}
            </p>
            <button
              type="button"
              onClick={() => {
                onApply(specOf(model));
                setApplied(modelId);
              }}
              className="btn mt-3"
            >
              {applied === modelId ? "Figures applied" : "Use these figures"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
