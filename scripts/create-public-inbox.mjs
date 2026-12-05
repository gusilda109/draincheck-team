import { spawnSync } from 'node:child_process';
import { dataDirectory } from '../netlify/shared/data-directory.mjs';
import { openVault } from '../netlify/shared/vault.mjs';

try {
  if (process.argv.includes('--copy-password')) {
    if (process.platform !== 'darwin') throw new Error('Копирование доступно на macOS.');
    const inbox = openVault(dataDirectory(), 'mailtm-demo').read();
    if (!inbox?.password) throw new Error('Сначала создайте ящик командой npm run mail:public.');
    const copy = spawnSync('/usr/bin/pbcopy', [], { input: inbox.password, stdio: ['pipe', 'ignore', 'ignore'] });
    if (copy.status !== 0) throw new Error('Не удалось скопировать пароль.');
    console.log(`Пароль ящика ${inbox.address} скопирован.`);
  } else {
    const { provisionPublicInbox } = await import('../netlify/shared/mailtm.mjs');
    const address = await provisionPublicInbox();
    console.log(`Тестовый почтовый адрес: ${address}`);
  }
} catch (error) {
  console.error(process.argv.includes('--copy-password')
    ? error.message
    : 'Не удалось создать ящик Mail.tm. Проверьте подключение и повторите попытку.');
  process.exitCode = 1;
}
