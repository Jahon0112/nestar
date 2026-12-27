import { NestFactory } from '@nestjs/core';
import { BatchModule } from './batch.module';
import 'dotenv/config';

async function bootstrap() {
	const app = await NestFactory.create(BatchModule);
	await app.listen(process.env.PORT_BATCH ?? 3000);
	console.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
