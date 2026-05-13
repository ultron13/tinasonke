import { createApp } from './app';
import { env } from './infrastructure/config/env';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(JSON.stringify({ level: 'info', message: 'FarmConnect API listening', port: env.PORT }));
});
