import { NestFactory } from '@nestjs/core';
import { NestarBatchModule } from './nestar-batch.module';
import 'dotenv/config';

async function bootstrap() {
	const app = await NestFactory.create(NestarBatchModule);
	await app.listen(process.env.PORT_BATCH ?? 3000);
	console.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
