const DOE = [
  ["Metro Manila", "https://www.doe.gov.ph/price-monitoring-charts?q=retail-pump-prices-metro-manila"],
  ["North Luzon", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-north-luzon"],
  ["South Luzon", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-south-luzon"],
  ["Visayas", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-visayas"],
  ["Mindanao", "https://www.doe.gov.ph/retail-pump-prices-north-luzon?q=retail-pump-prices-mindanao"],
];

export default function Sources() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section className="md:col-span-2">
        <h2 className="text-lg font-bold">Pump prices by region</h2>
        <p className="note">Retail price monitoring from the Department of Energy.</p>
        <ul className="mt-1 flex flex-wrap gap-x-6">
          {DOE.map(([name, href]) => (
            <li key={name}>
              <a className="link inline-flex min-h-11 items-center font-semibold" href={href} target="_blank" rel="noreferrer">
                {name}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-1 text-lg font-bold">Finding your fuel economy</h2>
        <p className="note max-w-prose">
          Your car's trip computer, or kilometres driven divided by litres from full tank to full tank, beats the advertised figure and the model estimates here. Advertised numbers are usually measured in better conditions than daily driving.
        </p>
      </section>
      <section>
        <h2 className="mb-1 text-lg font-bold">How it's calculated</h2>
        <p className="note max-w-prose">
          Litres = city km ÷ city km/L + highway km ÷ highway km/L + idle hours × 0.95 L. Cost = litres × price + tolls. Round trip doubles that and adds parking once. Monthly = weekly × 52 ÷ 12.
        </p>
      </section>
    </div>
  );
}
