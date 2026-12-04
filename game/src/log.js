// Starward Survey — the mission log.
// One file, one job: the running record of what the Kestrel found, in
// the order it was found, stamped with the sol it happened on.

export function makeLog() {
  return { entries: [] };
}

export function logEntry(log, sol, text, kind = 'info') {
  log.entries.push({ sol, text, kind });
  if (log.entries.length > 40) log.entries.shift();
}

export function logLines(log) {
  return log.entries.map((e) => ({
    head: `SOL ${String(e.sol).padStart(2, '0')}`,
    text: e.text,
    kind: e.kind,
  }));
}
