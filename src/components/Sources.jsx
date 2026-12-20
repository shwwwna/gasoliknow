const DOE = [
  ["Metro Manila", "https://www.doe.gov.ph/price-monitoring-charts?q=retail-pump-prices-metro-manila"],
  ["North Luzon", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-north-luzon"],
  ["South Luzon", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-south-luzon"],
  ["Visayas", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-visayas"],
  ["Mindanao", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-mindanao"],
];

const link = "underline underline-offset-2 hover:text-amber-600 dark:hover:text-amber-400";

export default function Sources() {
  return (
    <section className="grid gap-6 text-sm text-stone-600 sm:grid-cols-3 dark:text-stone-400">
      <div>
        <h3 className="mb-2 font-semibold text-stone-800 dark:text-stone-200">Pump prices by region (DOE)</h3>
        <ul className="space-y-1">
          {DOE.map(([name, href]) => (
            <li key={name}>
              <a className={link} href={href} target="_blank" rel="noreferrer">
                {name}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="mb-2 font-semibold text-stone-800 dark:text-stone-200">Finding your fuel economy</h3>
        <p>
          Your car's trip computer, or kilometres driven divided by litres from full tank to full tank, beats the advertised figure. Advertised numbers are almost
          always higher than real-world driving. Highway economy is usually 1.15 to 2.1 times city economy.
        </p>
      </div>
      <div>
        <h3 className="mb-2 font-semibold text-stone-800 dark:text-stone-200">How it's calculated</h3>
        <p>
          Litres = city km ÷ city km/L + highway km ÷ highway km/L + idle hours × 0.8 L. Cost = litres × price + tolls. Round trip doubles that and adds parking once.
          Monthly = weekly × 52 ÷ 12.
        </p>
      </div>
    </section>
  );
}
