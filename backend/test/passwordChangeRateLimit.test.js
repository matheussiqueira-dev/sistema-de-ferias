import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';
import bcrypt from 'bcryptjs';

process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-chars';
process.env.GESTOR_TIPOS_USUARIO = '2';

const SENHA = 'senha-forte-123';
const users = new Map(
  ['4001', '4002'].map((matricula) => [
    matricula,
    { MATRICULA: matricula, NOME: 'Teste', ID_TIPO_USER: 1, primeiro_acesso: false, SENHA: bcrypt.hashSync(SENHA, 4) },
  ]),
);

mock.module(new URL('../src/prismaClient.js', import.meta.url).href, {
  defaultExport: {
    cadastro: {
      findUnique: async ({ where }) => users.get(where.MATRICULA),
      update: async ({ where, data }) => Object.assign(users.get(where.MATRICULA), data),
    },
  },
});

const { createApp } = await import('../src/app.js');
const { signSession } = await import('../src/auth/session.js');
const { createPasswordChangeRateLimit } = await import('../src/middleware/loginRateLimit.js');

let clock = 0;
let server;
let baseUrl;

const cookieFor = (matricula) => `sessao=${signSession(users.get(matricula))}`;

const trocar = (matricula, senhaAtual, novaSenha = 'nova-senha-456') =>
  fetch(`${baseUrl}/nova-senha`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieFor(matricula) },
    body: JSON.stringify({ senhaAtual, novaSenha }),
  });

const fail = async (matricula, times) => {
  for (let i = 0; i < times; i += 1) {
    assert.equal((await trocar(matricula, 'senha-errada')).status, 401);
  }
};

before(async () => {
  const passwordChangeRateLimit = createPasswordChangeRateLimit({
    windowMs: 60_000,
    maxPerMatricula: 3,
    maxPerIp: 100,
    now: () => clock,
  });
  await new Promise((resolve) => {
    server = createApp({ passwordChangeRateLimit }).listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

describe('limite de tentativas de troca de senha', () => {
  it('responde 429 depois do limite da matrícula da sessão, mesmo com a senha atual certa', async () => {
    await fail('4001', 3);
    const res = await trocar('4001', SENHA);
    assert.equal(res.status, 429);
    assert.equal(res.headers.get('retry-after'), '60');
    assert.match((await res.json()).error, /troca de senha/);
    assert.ok(bcrypt.compareSync(SENHA, users.get('4001').SENHA));
  });

  it('usa a matrícula da sessão, não a do corpo, e não afeta outra matrícula', async () => {
    const res = await fetch(`${baseUrl}/nova-senha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieFor('4001') },
      body: JSON.stringify({ matricula: '4002', senhaAtual: SENHA, novaSenha: 'nova-senha-456' }),
    });
    assert.equal(res.status, 429);
    assert.equal((await trocar('4002', SENHA)).status, 200);
  });

  it('libera a matrícula depois da janela', async () => {
    clock += 60_000;
    assert.equal((await trocar('4001', SENHA)).status, 200);
  });

  it('exige sessão antes de contar tentativas', async () => {
    const res = await fetch(`${baseUrl}/nova-senha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senhaAtual: 'x', novaSenha: 'y' }),
    });
    assert.equal(res.status, 401);
    assert.match((await res.json()).error, /Sessão obrigatória/);
  });
});
