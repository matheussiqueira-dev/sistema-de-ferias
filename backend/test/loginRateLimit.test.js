import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';
import bcrypt from 'bcryptjs';

process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-chars';
process.env.GESTOR_TIPOS_USUARIO = '2';

const SENHA = 'senha-forte-123';
const SENHA_HASH = bcrypt.hashSync(SENHA, 4);
const users = new Map(
  ['3001', '3002', '3003'].map((matricula) => [
    matricula,
    { MATRICULA: matricula, NOME: 'Teste', ID_TIPO_USER: 1, primeiro_acesso: false, SENHA: SENHA_HASH },
  ]),
);

mock.module(new URL('../src/prismaClient.js', import.meta.url).href, {
  defaultExport: { cadastro: { findUnique: async ({ where }) => users.get(where.MATRICULA) ?? null } },
});

const { createApp } = await import('../src/app.js');
const { createLoginRateLimit } = await import('../src/middleware/loginRateLimit.js');

let clock = 0;
let server;
let baseUrl;

const login = (matricula, senha) =>
  fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matricula, senha }),
  });

const fail = async (matricula, times) => {
  for (let i = 0; i < times; i += 1) {
    assert.equal((await login(matricula, 'senha-errada')).status, 401);
  }
};

before(async () => {
  const loginRateLimit = createLoginRateLimit({
    windowMs: 60_000,
    maxPerMatricula: 3,
    maxPerIp: 7,
    now: () => clock,
  });
  await new Promise((resolve) => {
    server = createApp({ loginRateLimit }).listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

describe('limite de tentativas de login', () => {
  it('responde 429 com Retry-After depois do limite por matrícula, mesmo com a senha certa', async () => {
    await fail('3001', 3);
    const res = await login('3001', SENHA);
    assert.equal(res.status, 429);
    assert.equal(res.headers.get('retry-after'), '60');
    assert.match((await res.json()).error, /Muitas tentativas/);
  });

  it('libera a matrícula depois da janela', async () => {
    clock += 60_000;
    assert.equal((await login('3001', SENHA)).status, 200);
  });

  it('login bem-sucedido zera o contador da matrícula', async () => {
    await fail('3002', 2);
    assert.equal((await login('3002', SENHA)).status, 200);
    await fail('3002', 2);
    assert.equal((await login('3002', SENHA)).status, 200);
  });

  it('bloqueia o IP depois do limite, em qualquer matrícula', async () => {
    clock += 60_000;
    await fail('3003', 2);
    await fail('9999', 3);
    await fail('8888', 2);
    const res = await login('3002', SENHA);
    assert.equal(res.status, 429);
  });

  it('não conta requisições incompletas (400) como falha', async () => {
    clock += 60_000;
    for (let i = 0; i < 10; i += 1) {
      assert.equal((await login('3003', '')).status, 400);
    }
    assert.equal((await login('3003', SENHA)).status, 200);
  });

  it('descarta contadores vencidos quando o mapa passa do limite de poda', () => {
    let tempo = 0;
    const limiter = createLoginRateLimit({ windowMs: 10, maxPerMatricula: 1, pruneThreshold: 1, now: () => tempo });
    const finish = [];
    const res = {
      statusCode: 401,
      on: (_evento, fn) => finish.push(fn),
      set: () => {},
      status(code) {
        this.blocked = code;
        return { json: () => {} };
      },
    };
    const next = mock.fn();
    limiter({ ip: '10.0.0.1', body: { matricula: '1' } }, res, next);
    finish.forEach((fn) => fn());
    limiter({ ip: '10.0.0.2', body: { matricula: '1' } }, res, next);
    assert.equal(res.blocked, 429);
    tempo = 20;
    res.blocked = undefined;
    limiter({ ip: '10.0.0.3', body: { matricula: '1' } }, res, next);
    assert.equal(res.blocked, undefined);
    assert.equal(next.mock.callCount(), 2);
  });
});
