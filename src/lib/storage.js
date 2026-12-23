const KEY = "gasoliknow:v1";

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : {};
    return { input: data.input ?? null, cars: Array.isArray(data.cars) ? data.cars : [], fuel: data.fuel };
  } catch {
    return { input: null, cars: [] };
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or disabled: keep working without persistence */
  }
}
