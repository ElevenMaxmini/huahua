#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ENDPOINT = process.env.COCOS_MCP_ENDPOINT || 'http://127.0.0.1:3000/mcp';
const DEBUG_LOG_PATH = path.join(__dirname, 'cocos-mcp-stdio-proxy.log');

let inputBuffer = Buffer.alloc(0);
let outputMode = 'content-length';

function appendDebugLog(label, payload) {
  try {
    const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
    fs.appendFileSync(DEBUG_LOG_PATH, `[${new Date().toISOString()}] ${label}: ${text}\n`, 'utf8');
  } catch (error) {
    // Ignore debug log failures so the proxy behavior stays unchanged.
  }
}

function writeMessage(message) {
  appendDebugLog('OUT', message);
  const json = JSON.stringify(message);
  if (outputMode === 'raw-json') {
    process.stdout.write(`${json}\n`);
    return;
  }
  const payload = Buffer.from(json, 'utf8');
  const header = Buffer.from(`Content-Length: ${payload.length}\r\n\r\n`, 'utf8');
  process.stdout.write(Buffer.concat([header, payload]));
}

function findHeaderSeparator(buffer) {
  const crlfIndex = buffer.indexOf('\r\n\r\n');
  if (crlfIndex !== -1) {
    return { index: crlfIndex, length: 4 };
  }
  const lfIndex = buffer.indexOf('\n\n');
  if (lfIndex !== -1) {
    return { index: lfIndex, length: 2 };
  }
  return null;
}

function tryParseJsonMessage(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

function consumeRawJsonMessages() {
  while (true) {
    const text = inputBuffer.toString('utf8');
    const trimmed = text.trim();
    if (!trimmed || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
      return false;
    }

    const newlineIndex = text.indexOf('\n');
    if (newlineIndex !== -1) {
      const line = text.slice(0, newlineIndex).trim();
      if (!line) {
        inputBuffer = inputBuffer.slice(newlineIndex + 1);
        continue;
      }
      const message = tryParseJsonMessage(line);
      if (!message) {
        return false;
      }
      outputMode = 'raw-json';
      appendDebugLog('RAW_JSON_LINE', line);
      inputBuffer = inputBuffer.slice(newlineIndex + 1);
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
      return true;
    }

    if (!trimmed.endsWith('}') && !trimmed.endsWith(']')) {
      return false;
    }
    const message = tryParseJsonMessage(trimmed);
    if (!message) {
      return false;
    }
    outputMode = 'raw-json';
    appendDebugLog('RAW_JSON_BUFFER', trimmed);
    inputBuffer = Buffer.alloc(0);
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
    return true;
  }
}

async function postToCocos(message) {
  appendDebugLog('HTTP_REQUEST', message);
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(message)
  });

  const text = await response.text();
  appendDebugLog('HTTP_RESPONSE', { status: response.status, ok: response.ok, body: text });
  if (!response.ok) {
    throw new Error(`Cocos MCP HTTP ${response.status}: ${text}`);
  }

  return text ? JSON.parse(text) : null;
}

async function handleRequest(message) {
  appendDebugLog('IN', message);
  const { id, method, params } = message;

  if (method === 'initialize') {
    writeMessage({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2025-06-18',
        capabilities: {
          tools: {
            listChanged: false
          },
          resources: {
            subscribe: false,
            listChanged: false
          }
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

  if (method === 'resources/list') {
    writeMessage({
      jsonrpc: '2.0',
      id,
      result: {
        resources: []
      }
    });
    return;
  }

  if (method === 'resources/templates/list') {
    writeMessage({
      jsonrpc: '2.0',
      id,
      result: {
        resourceTemplates: []
      }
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
    if (consumeRawJsonMessages()) {
      continue;
    }

    const separator = findHeaderSeparator(inputBuffer);
    if (!separator) return;

    const { index: separatorIndex, length: separatorLength } = separator;

    const headerText = inputBuffer.slice(0, separatorIndex).toString('utf8');
    appendDebugLog('HEADER', headerText);
    const contentLengthMatch = headerText.match(/Content-Length:\s*(\d+)/i);
    if (!contentLengthMatch) {
      appendDebugLog('HEADER_SKIP', headerText);
      inputBuffer = inputBuffer.slice(separatorIndex + separatorLength);
      continue;
    }

    const contentLength = Number(contentLengthMatch[1]);
    outputMode = 'content-length';
    const messageStart = separatorIndex + separatorLength;
    const messageEnd = messageStart + contentLength;
    if (inputBuffer.length < messageEnd) return;

    const messageText = inputBuffer.slice(messageStart, messageEnd).toString('utf8');
    inputBuffer = inputBuffer.slice(messageEnd);

    let message;
    try {
      message = JSON.parse(messageText);
    } catch (error) {
      appendDebugLog('PARSE_ERROR', { error: error instanceof Error ? error.message : String(error), raw: messageText });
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
  appendDebugLog('STDIN_CHUNK', `bytes=${chunk.length}`);
  inputBuffer = Buffer.concat([inputBuffer, chunk]);
  consumeBuffer();
});

process.stdin.on('end', () => {
  appendDebugLog('STDIN_END', 'stdin closed');
  process.exit(0);
});
