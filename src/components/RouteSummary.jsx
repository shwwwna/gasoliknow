import { formatNumber } from "../lib/format.js";

/** `tolls` follows the expressway km, and `noTraffic` the minutes when there is no live traffic. */
export default function RouteSummary({
  route,
  stops,
  tolls = " (tolls not included)",
  noTraffic = " without traffic. Live traffic isn't available, so add minutes stuck in traffic under step 4.",
}) {
  return (
    <p className="mt-3">
      <strong>{formatNumber(route.km, 1)} km</strong>
      {route.highwayKm >= 0.05 && <>, <strong>{formatNumber(route.highwayKm, 1)} km</strong> of it on expressways{tolls}</>}. About {Math.round(route.minutes)} min
      {route.delayMinutes === null
        ? noTraffic
        : `, ${Math.round(route.delayMinutes)} min of that from traffic right now.`}
      {stops && " A round trip makes the same stops on the way back."}
    </p>
  );
}