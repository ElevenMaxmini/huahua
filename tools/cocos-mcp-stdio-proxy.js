#!/usr/bin/env node

const ENDPOINT = process.env.COCOS_MCP_ENDPOINT || 'http://127.0.0.1:3000/mcp';

let inputBuffer = Buffer.alloc(0);

function writeMessage(message) {
  const json = JSON.stringify(message);
  const payload = Buffer.from(json, 'utf8');
  const header = Buffer.from(`Content-Length: ${payload.length}\r\n\r\n`, 'utf8');
  process.stdout.write(Buffer.concat([header, payload]));
}

async function postToCocos(message) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(message)
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Cocos MCP HTTP ${response.status}: ${text}`);
  }

  return text ? JSON.parse(text) : null;
}

async function handleRequest(message) {
  const { id, method, params } = message;

  if (method === 'initialize') {
    writeMessage({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: {}
        },
        serverInfo: {
          name: 'cocos-mcp-stdio-proxy',
          version: '1.0.0'
        }
      }
    });
    return;
  }

  if (method === 'notifications/initialized') {
    return;
  }

  if (method === 'ping') {
    writeMessage({
      jsonrpc: '2.0',
      id,
      result: {}
    });
    return;
  }

  if (method === 'tools/list' || method === 'tools/call') {
    try {
      const result = await postToCocos({
        jsonrpc: '2.0',
        id,
        method,
        params: params || {}
      });
      writeMessage(result || {
        jsonrpc: '2.0',
        id,
        result: method === 'tools/list' ? { tools: [] } : { content: [] }
      });
    } catch (error) {
      writeMessage({
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          message: error instanceof Error ? error.message : String(error)
        }
      });
    }
    return;
  }

  if (id !== undefined) {
    writeMessage({
      jsonrpc: '2.0',
      id,
      error: {
        code: -32601,
        message: `Method not found: ${method}`
      }
    });
  }
}

function consumeBuffer() {
  while (true) {
    const separatorIndex = inputBuffer.indexOf('\r\n\r\n');
    if (separatorIndex === -1) return;

    const headerText = inputBuffer.slice(0, separatorIndex).toString('utf8');
    const contentLengthMatch = headerText.match(/Content-Length:\s*(\d+)/i);
    if (!contentLengthMatch) {
      inputBuffer = inputBuffer.slice(separatorIndex + 4);
      continue;
    }

    const contentLength = Number(contentLengthMatch[1]);
    const messageStart = separatorIndex + 4;
    const messageEnd = messageStart + contentLength;
    if (inputBuffer.length < messageEnd) return;

    const messageText = inputBuffer.slice(messageStart, messageEnd).toString('utf8');
    inputBuffer = inputBuffer.slice(messageEnd);

    let message;
    try {
      message = JSON.parse(messageText);
    } catch (error) {
      writeMessage({
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: `Parse error: ${error instanceof Error ? error.message : String(error)}`
        }
      });
      continue;
    }

    Promise.resolve(handleRequest(message)).catch((error) => {
      if (message && message.id !== undefined) {
        writeMessage({
          jsonrpc: '2.0',
          id: message.id,
          error: {
            code: -32000,
            message: error instanceof Error ? error.message : String(error)
          }
        });
      }
    });
  }
}

process.stdin.on('data', (chunk) => {
  inputBuffer = Buffer.concat([inputBuffer, chunk]);
  consumeBuffer();
});

process.stdin.on('end', () => {
  process.exit(0);
});
