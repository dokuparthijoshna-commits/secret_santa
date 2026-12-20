import http from 'node:http';

type AttrValue = Record<string, unknown>;
type DynamoItem = Record<string, AttrValue>;

function keyString(item: DynamoItem): string {
  const pk = String((item.pk as { S?: string })?.S ?? '');
  const sk = String((item.sk as { S?: string })?.S ?? '');
  return `${pk}\u0000${sk}`;
}

function readAttrScalar(val?: AttrValue): string | number | undefined {
  if (!val) return undefined;
  if ('S' in val) return String(val.S);
  if ('N' in val) return Number(val.N);
  return undefined;
}

function checkCondition(
  existing: DynamoItem | undefined,
  expr: string | undefined,
  exprValues: Record<string, AttrValue> | undefined
): boolean {
  if (!expr) return true;
  if (expr.includes('attribute_not_exists(pk)') && existing) return false;
  if (expr.includes('attribute_exists(pk)') && !existing) return false;

  const versionMatch = expr.match(/#?version\s*=\s*(:[A-Za-z0-9_]+)/);
  if (versionMatch) {
    const expected = readAttrScalar(exprValues?.[versionMatch[1]]);
    const actual = readAttrScalar(existing?.version);
    if (actual !== expected) return false;
  }
  return true;
}

export async function startLocalDynamoDbServer(port = 5111) {
  const tables = new Map<string, Map<string, DynamoItem>>();

  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      const target = String(req.headers['x-amz-target'] || '');
      const op = target.split('.').pop() || '';
      const body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};

      const send = (status: number, payload: unknown) => {
        res.writeHead(status, { 'Content-Type': 'application/x-amz-json-1.0' });
        res.end(JSON.stringify(payload));
      };

      const tableName = String(body.TableName || '');

      if (op === 'CreateTable') {
        if (tables.has(tableName)) {
          return send(400, { __type: 'ResourceInUseException', message: `Table already exists: ${tableName}` });
        }
        tables.set(tableName, new Map());
        return send(200, { TableDescription: { TableName: tableName, TableStatus: 'ACTIVE' } });
      }

      if (op === 'DescribeTable') {
        if (!tables.has(tableName)) {
          return send(400, { __type: 'ResourceNotFoundException', message: `Table not found: ${tableName}` });
        }
        return send(200, { Table: { TableName: tableName, TableStatus: 'ACTIVE' } });
      }

      if (op === 'GetItem') {
        const table = tables.get(tableName);
        if (!table) {
          return send(400, { __type: 'ResourceNotFoundException', message: `Table not found: ${tableName}` });
        }
        const key = body.Key as DynamoItem;
        const item = table.get(keyString(key));
        return send(200, item ? { Item: structuredClone(item) } : {});
      }

      if (op === 'PutItem') {
        const table = tables.get(tableName);
        if (!table) {
          return send(400, { __type: 'ResourceNotFoundException', message: `Table not found: ${tableName}` });
        }
        const item = body.Item as DynamoItem;
        const k = keyString(item);
        const existing = table.get(k);
        if (
          !checkCondition(
            existing,
            body.ConditionExpression as string | undefined,
            body.ExpressionAttributeValues as Record<string, AttrValue> | undefined
          )
        ) {
          return send(400, {
            __type: 'ConditionalCheckFailedException',
            message: 'The conditional request failed',
          });
        }
        table.set(k, structuredClone(item));
        return send(200, {});
      }

      if (op === 'DeleteItem') {
        const table = tables.get(tableName);
        if (!table) {
          return send(400, { __type: 'ResourceNotFoundException', message: `Table not found: ${tableName}` });
        }
        const key = body.Key as DynamoItem;
        table.delete(keyString(key));
        return send(200, {});
      }

      if (op === 'Query') {
        const table = tables.get(tableName);
        if (!table) {
          return send(400, { __type: 'ResourceNotFoundException', message: `Table not found: ${tableName}` });
        }
        const exprValues = (body.ExpressionAttributeValues || {}) as Record<string, AttrValue>;
        const keyCond = String(body.KeyConditionExpression || '');
        const pkMatch = keyCond.match(/#?pk\s*=\s*(:[A-Za-z0-9_]+)/);
        const prefixMatch = keyCond.match(/begins_with\s*\(\s*#?sk\s*,\s*(:[A-Za-z0-9_]+)\s*\)/);
        const targetPk = pkMatch ? String(readAttrScalar(exprValues[pkMatch[1]]) ?? '') : '';
        const targetPrefix = prefixMatch ? String(readAttrScalar(exprValues[prefixMatch[1]]) ?? '') : '';

        const items: DynamoItem[] = [];
        for (const item of table.values()) {
          const itemPk = String((item.pk as { S?: string })?.S ?? '');
          const itemSk = String((item.sk as { S?: string })?.S ?? '');
          if (targetPk && itemPk !== targetPk) continue;
          if (targetPrefix && !itemSk.startsWith(targetPrefix)) continue;
          items.push(structuredClone(item));
        }
        return send(200, { Items: items, Count: items.length });
      }

      if (op === 'TransactWriteItems') {
        const transactItems = (body.TransactItems || []) as Array<Record<string, Record<string, unknown>>>;
        // Phase 1: check conditions atomically
        for (const entry of transactItems) {
          if (entry.Put) {
            const p = entry.Put;
            const table = tables.get(String(p.TableName || ''));
            if (!table) {
              return send(400, { __type: 'ResourceNotFoundException', message: 'Table not found' });
            }
            const item = p.Item as DynamoItem;
            const existing = table.get(keyString(item));
            if (
              !checkCondition(
                existing,
                p.ConditionExpression as string | undefined,
                p.ExpressionAttributeValues as Record<string, AttrValue> | undefined
              )
            ) {
              return send(400, {
                __type: 'TransactionCanceledException',
                message: 'Transaction cancelled due to conditional check failure',
                CancellationReasons: [{ Code: 'ConditionalCheckFailed' }],
              });
            }
          }
        }
        // Phase 2: apply writes
        for (const entry of transactItems) {
          if (entry.Put) {
            const p = entry.Put;
            const table = tables.get(String(p.TableName || ''))!;
            const item = p.Item as DynamoItem;
            table.set(keyString(item), structuredClone(item));
          } else if (entry.Delete) {
            const d = entry.Delete;
            const table = tables.get(String(d.TableName || ''))!;
            table.delete(keyString(d.Key as DynamoItem));
          }
        }
        return send(200, {});
      }

      return send(400, { __type: 'UnknownOperationException', message: `Unsupported op: ${op}` });
    });
  });

  await new Promise<void>((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve());
  });

  return {
    endpointUrl: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
