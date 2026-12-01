// Limita tentativas de login com falha por IP e por matrícula, em memória.
// Só respostas 401 contam; um login bem-sucedido zera o contador da matrícula.
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX_PER_MATRICULA = 5;
const DEFAULT_MAX_PER_IP = 20;
const DEFAULT_PRUNE_THRESHOLD = 10_000;

export function createLoginRateLimit({
  windowMs = DEFAULT_WINDOW_MS,
  maxPerMatricula = DEFAULT_MAX_PER_MATRICULA,
  maxPerIp = DEFAULT_MAX_PER_IP,
  pruneThreshold = DEFAULT_PRUNE_THRESHOLD,
  now = Date.now,
} = {}) {
  const failures = new Map();

  const current = (key) => {
    const entry = failures.get(key);
    if (!entry) return null;
    if (entry.resetAt <= now()) {
      failures.delete(key);
      return null;
    }
    return entry;
  };

  const prune = () => {
    if (failures.size < pruneThreshold) return;
    const time = now();
    for (const [key, entry] of failures) {
      if (entry.resetAt <= time) failures.delete(key);
    }
  };

  const registerFailure = (key) => {
    const entry = current(key);
    if (entry) {
      entry.count += 1;
    } else {
      failures.set(key, { count: 1, resetAt: now() + windowMs });
    }
  };

  return function loginRateLimit(req, res, next) {
    prune();

    const ipKey = `ip:${req.ip}`;
    const matricula = req.body?.matricula;
    const matriculaKey = matricula ? `mat:${String(matricula)}` : null;

    const blocked = [
      [ipKey, maxPerIp],
      [matriculaKey, maxPerMatricula],
    ]
      .map(([key, max]) => (key ? [current(key), max] : [null, max]))
      .filter(([entry, max]) => entry && entry.count >= max)
      .map(([entry]) => entry);

    if (blocked.length > 0) {
      const resetAt = Math.max(...blocked.map((entry) => entry.resetAt));
      res.set('Retry-After', String(Math.max(1, Math.ceil((resetAt - now()) / 1000))));
      return res.status(429).json({ error: 'Muitas tentativas de login. Tente novamente mais tarde.' });
    }

    res.on('finish', () => {
      if (res.statusCode === 401) {
        registerFailure(ipKey);
        if (matriculaKey) registerFailure(matriculaKey);
      } else if (res.statusCode === 200 && matriculaKey) {
        failures.delete(matriculaKey);
      }
    });

    return next();
  };
}
