const assert = require('node:assert/strict');

async function readBlock() {
  const response = await fetch('http://127.0.0.1:3000/block', {
    signal: AbortSignal.timeout(2000)
  });

  assert.equal(response.status, 200, 'Приложение вернуло ошибку');

  const data = await response.json();
  assert.ok(Number.isInteger(data.block), 'Номер блока должен быть целым числом');

  return data.block;
}

async function waitForApplication() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      return await readBlock();
    } catch {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  throw new Error('Приложение не стало готово за отведённое время');
}

async function main() {
  const before = await waitForApplication();
  console.log(`Номер блока до создания: ${before}`);

  const response = await fetch('http://ci-anvil:8545', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'evm_mine',
      params: []
    }),
    signal: AbortSignal.timeout(5000)
  });

  assert.equal(response.status, 200, 'Anvil вернул HTTP-ошибку');

  const result = await response.json();
  assert.equal(result.error, undefined, 'Anvil не смог создать блок');

  const after = await readBlock();
  console.log(`Номер блока после создания: ${after}`);

  assert.equal(after, before + 1, 'Номер должен увеличиться на единицу');
  console.log('Проверка пройдена');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});