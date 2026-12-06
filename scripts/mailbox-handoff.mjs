import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { stdin, stderr } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { dataDirectory } from '../netlify/shared/data-directory.mjs';
import { openVault } from '../netlify/shared/vault.mjs';

const [action, file] = process.argv.slice(2);
const magic = Buffer.from('DRAINMAIL1');
const vault = openVault(dataDirectory(), 'mailtm-demo');

async function passphrase() {
  const mutedOutput = new Writable({ write(_chunk, _encoding, done) { done(); } });
  // Supply an output stream so readline can disable terminal echo while reading.
  const input = createInterface({ input: stdin, output: mutedOutput, terminal: Boolean(stdin.isTTY) });
  stderr.write('Пароль файла доступа: ');
  try {
    const value = await input.question('');
    if (value.length < 16 || value.length > 256) throw new Error('В пароле файла должно быть от 16 до 256 символов.');
    return value;
  } finally {
    input.close();
    stderr.write('\n');
  }
}

function seal(credentials, password) {
  const salt = randomBytes(16);
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', scryptSync(password, salt, 32), nonce);
  cipher.setAAD(magic);
  const data = Buffer.concat([cipher.update(JSON.stringify(credentials)), cipher.final()]);
  return Buffer.concat([magic, salt, nonce, cipher.getAuthTag(), data]);
}

function unseal(buffer, password) {
  const header = magic.length;
  if (buffer.length <= header + 44 || buffer.length > 8192 || !buffer.subarray(0, header).equals(magic)) {
    throw new Error('Файл доступа DrainCheck повреждён или имеет другой формат.');
  }
  try {
    const salt = buffer.subarray(header, header + 16);
    const nonce = buffer.subarray(header + 16, header + 28);
    const tag = buffer.subarray(header + 28, header + 44);
    const decipher = createDecipheriv('aes-256-gcm', scryptSync(password, salt, 32), nonce);
    decipher.setAAD(magic);
    decipher.setAuthTag(tag);
    const bytes = Buffer.concat([decipher.update(buffer.subarray(header + 44)), decipher.final()]);
    const { address, password: mailboxPassword } = JSON.parse(bytes.toString('utf8'));
    if (typeof address !== 'string' || !/^[\w.+-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(address)
        || typeof mailboxPassword !== 'string' || !mailboxPassword || mailboxPassword.length > 512) {
      throw new Error('Invalid credentials');
    }
    return { address, password: mailboxPassword };
  } catch {
    throw new Error('Не удалось открыть файл. Проверьте пароль файла доступа.');
  }
}

try {
  if (!file || !['export', 'import'].includes(action)) {
    throw new Error('Использование: npm run mail:access -- import <файл> или export <файл>.');
  }
  if (action === 'export') {
    const current = vault.read();
    if (!current) throw new Error('Демо-ящик ещё не настроен.');
    const { address, password } = current;
    writeFileSync(file, seal({ address, password }, await passphrase()), { flag: 'wx', mode: 0o600 });
    console.log(`Зашифрован файл доступа для ${address}.`);
  } else {
    const credentials = unseal(readFileSync(file), await passphrase());
    const current = vault.read();
    if (current?.address !== credentials.address || current.password !== credentials.password) {
      if (current) {
        openVault(dataDirectory(), `mailtm-demo-archive-${Date.now()}`).write(current);
      }
      vault.write(credentials);
    }
    console.log(`Подключён демо-ящик ${credentials.address}.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
