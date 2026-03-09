import { Injectable } from '@nestjs/common';
import { generateText, tool } from 'ai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { BooksService } from '../books/books.service';
import { z } from 'zod';
import 'dotenv/config';

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API,
});

@Injectable()
export class ChatService {
  constructor(private readonly booksService: BooksService) {}

  async chat(body: any) {
    console.log('--- Nueva petición de chat ---');
    console.log('Mensajes recibidos:', JSON.stringify(body.messages));

    const result = await generateText({
      model: openrouter('google/gemini-2.0-flash-001'),
      system: `Eres un asistente experto en la biblioteca de libros. 
      IMPORTANTE: Cuando uses una herramienta, DEBES usar la información que esta devuelva. No inventes títulos de libros ni autores. 
      Si la herramienta devuelve una lista de libros, menciona esos títulos y autores exactos.
      - Si preguntan por todos los libros, usa 'listAllBooks'.
      - Si buscan por autor o título, usa 'searchBooks'.
      - Si piden detalles de un libro específico (ID), usa 'getBookDetails'.
      Responde siempre en español y de forma amable.`,
      messages: body.messages,
      tools: {
        listAllBooks: tool({
          description: 'Lista todos los libros con sus autores y estado de publicación.',
          inputSchema: z.object({}),
          execute: async () => {
            console.log('Ejecutando herramienta: listAllBooks');
            const books = await this.booksService.findAll();
            console.log(`Encontrados ${books.length} libros`);
            return books;
          },
        } as any),
        searchBooks: tool({
          description: 'Busca libros filtrando por título o nombre del autor.',
          inputSchema: z.object({
            query: z.string().describe('El término de búsqueda'),
          }),
          execute: async (args: any) => {
            console.log('Argumentos recibidos en searchBooks:', JSON.stringify(args));
            const query = args.query;
            const books = await this.booksService.findAll();
            const q = query.toLowerCase();
            const filtered = books.filter(
              (b: any) => {
                const titleMatch = b.title.toLowerCase().includes(q);
                const fullName = b.author ? `${b.author.firstName} ${b.author.lastName}`.toLowerCase() : '';
                const authorMatch = fullName.includes(q);
                return titleMatch || authorMatch;
              }
            );
            console.log(`Filtrados ${filtered.length} libros para la búsqueda: "${query}"`);
            return filtered;
          },
        } as any),
        getBookDetails: tool({
          description: 'Obtiene el detalle completo de un libro por su ID.',
          inputSchema: z.object({
            id: z.number().describe('El ID numérico del libro'),
          }),
          execute: async (args: any) => {
            console.log('Argumentos recibidos en getBookDetails:', JSON.stringify(args));
            const id = args.id;
            const book = await this.booksService.findOne(id);
            console.log(`Detalles del libro: ${book?.title}`);
            return book;
          },
        } as any),
      } as any,
      onStepFinish: (step: any) => {
        console.log('Paso finalizado:', JSON.stringify(step, null, 2));
      },
      maxSteps: 5,
    } as any);

    console.log('Resultado completo:', JSON.stringify(result, null, 2));
    console.log('Respuesta final generada:', result.text);
    return { response: result.text };
  }
}
