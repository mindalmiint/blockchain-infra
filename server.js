const http = require('node:http');

const port = 3000;
const anvilUrl = process.env.ANVIL_URL || 'http://anvil:8545';

const server = http.createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (request.method !== 'GET' || request.url !== '/block') {
    response.writeHead(404);
    response.end(JSON.stringify({ error: 'Маршрут не найден' }));
    return;
  }

  try {
    const anvilResponse = await fetch(anvilUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_blockNumber',
        params: []
      }),
      signal: AbortSignal.timeout(5000)
    });

    if (!anvilResponse.ok) {
      throw new Error(`Anvil вернул HTTP ${anvilResponse.status}`);
    }

    const data = await anvilResponse.json();

    if (typeof data.result !== 'string' || !/^0x[0-9a-f]+$/i.test(data.result)) {
      throw new Error('Ответ Anvil не содержит номер блока');
    }

    const block = Number.parseInt(data.result, 16);
    response.end(JSON.stringify({ block, version: '2' }));
  } catch (error) {
    console.error('Ошибка при запросе к Anvil:', error.message);
    response.writeHead(502);
    response.end(JSON.stringify({ error: 'Не удалось получить номер блока' }));
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Сервис запущен на порту ${port}`);
});