/** What a trip runs on, in words. The gas and electric pages share the components that use these. */
export const FUEL = {
  amount: "Litres",
  many: "litres",
  one: "litre",
  cost: "Fuel",
  economy: "km/L",
  budgetTitle: "Fuel budget",
  budgetAmount: (n) => `${n} L of fuel.`,
  budgetCheck: "Check the fuel price and city economy.",
};

export const POWER = {
  amount: "kWh",
  many: "kWh",
  one: "kWh",
  cost: "Charging",
  economy: "km/kWh",
  budgetTitle: "Charging budget",
  budgetAmount: (n) => `${n} kWh of charging.`,
  budgetCheck: "Check the price per kWh, km per kWh and charging loss.",
};
