import { provisionPublicInbox } from '../netlify/shared/mailtm.mjs';

try {
  const address = await provisionPublicInbox();
  console.log(`Тестовый почтовый адрес: ${address}`);
} catch {
  console.error('Не удалось создать ящик Mail.tm. Проверьте подключение и повторите попытку.');
  process.exitCode = 1;
}
