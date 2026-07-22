function toCamel(key) {
  return key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

export function camelize(row) {
  if (Array.isArray(row)) return row.map(camelize);
  if (row && typeof row === "object" && !(row instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(row)) out[toCamel(k)] = camelize(v);
    return out;
  }
  return row;
}

function toSnake(key) {
  return key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

export function snakeize(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[toSnake(k)] = v;
  return out;
}
