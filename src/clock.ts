export function getToday(): string {
  return new Date().toLocaleDateString('sv-SE');
}

export function getNow(): string {
  return new Date().toLocaleString('sv-SE').slice(0, 16).replace(' ', 'T');
}
