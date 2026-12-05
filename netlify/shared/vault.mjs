import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function openVault(directory, name = 'tracker') {
  const keyPath = join(directory, 'key');
  const dataPath = join(directory, `${name}.v1`);

  function readKey() {
    const key = readFileSync(keyPath);
    if (key.length !== 32) throw new Error('Invalid vault key');
    return key;
  }

  function openKey() {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    try {
      writeFileSync(keyPath, randomBytes(32), { mode: 0o600, flag: 'wx' });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    return readKey();
  }

  return {
    read() {
      let data;
      try {
        data = readFileSync(dataPath);
      } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
      }
      if (data.length < 28) throw new Error('Invalid vault data');
      const decipher = createDecipheriv('aes-256-gcm', readKey(), data.subarray(0, 12));
      decipher.setAuthTag(data.subarray(12, 28));
      return JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]));
    },
    write(value) {
      const nonce = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', openKey(), nonce);
      const payload = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
      const temporary = join(directory, `tracker-${randomBytes(8).toString('hex')}.tmp`);
      try {
        writeFileSync(temporary, Buffer.concat([nonce, cipher.getAuthTag(), payload]), { mode: 0o600, flag: 'wx' });
        renameSync(temporary, dataPath);
      } finally {
        try { unlinkSync(temporary); } catch (error) { if (error.code !== 'ENOENT') throw error; }
      }
    },
    clear() {
      try { unlinkSync(dataPath); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    },
  };
}
