import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { Payload, PayloadCodec } from '@temporalio/common';
import proto from '@temporalio/proto';

const { Payload: Proto } = proto.temporal.api.common.v1;
// A key for this example only. A real one comes from your key manager.
const keys = new Map([
  ['key-1', Buffer.from('example-key-not-for-production-1')],
]);
const currentKey = 'key-1';
const text = (bytes?: Uint8Array | null) => Buffer.from(bytes ?? []).toString();

function encrypt(payload: Payload): Payload {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keys.get(currentKey)!, iv);
  const plain = Proto.encode(payload).finish();
  return {
    metadata: {
      encoding: Buffer.from('binary/encrypted'),
      'encryption-key-id': Buffer.from(currentKey),
    },
    data: Buffer.concat([
      iv,
      cipher.update(plain),
      cipher.final(),
      cipher.getAuthTag(),
    ]),
  };
}

function decrypt(payload: Payload): Payload {
  const { metadata, data } = payload;
  if (text(metadata?.encoding) !== 'binary/encrypted') return payload;
  const key = keys.get(text(metadata?.['encryption-key-id']));
  if (!key || !data) throw new Error('Cannot decrypt this payload');
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(-16));
  return Proto.decode(
    Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]),
  );
}

export const codec: PayloadCodec = {
  encode: async (payloads) => payloads.map(encrypt),
  decode: async (payloads) => payloads.map(decrypt),
};

export const dataConverter = {
  payloadCodecs: [codec],
};
