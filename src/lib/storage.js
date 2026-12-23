const KEY = "gasoliknow:v1";

/** The object saved under a key, or {} when there is none or it can't be read. */
export function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
}

export function load() {
  const data = read(KEY);
  return { input: data.input ?? null, cars: Array.isArray(data.cars) ? data.cars : [], fuel: data.fuel };
}

export function save(data, key = KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* storage full or disabled: keep working without persistence */
  }
}
