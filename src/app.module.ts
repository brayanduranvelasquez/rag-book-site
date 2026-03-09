import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { BooksModule } from './books/books.module';

@Module({
  imports: [PrismaModule, AuthModule, BooksModule],
  providers: [],
})
export class AppModule {}
