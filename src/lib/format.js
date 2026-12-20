const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (d) => new Intl.NumberFormat("en-PH", { minimumFractionDigits: d, maximumFractionDigits: d });

export const formatPeso = (v) => (Number.isFinite(v) ? peso.format(v) : "–");
export const formatNumber = (v, digits = 2) => (Number.isFinite(v) ? num(digits).format(v) : "–");
