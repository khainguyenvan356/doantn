import { Injectable, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool?: Pool;
  private ready = false;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const connectionString = this.config.get<string>('DATABASE_URL');
    if (!connectionString) {
      console.warn('DATABASE_URL chưa được cấu hình; API khởi động ở chế độ chưa kết nối database.');
      return;
    }
    this.pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 3_000 });
    this.pool.on('error', error => console.error('PostgreSQL pool error:', error.message));
    try { await this.pool.query('SELECT 1'); this.ready = true; }
    catch (error) { console.error('Không thể kết nối PostgreSQL:', (error as Error).message); }
  }

  async onModuleDestroy() { await this.pool?.end(); }

  get connected() { return this.ready; }

  async query<T extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []): Promise<QueryResult<T>> {
    if (!this.pool) throw new ServiceUnavailableException('Database chưa sẵn sàng. Hãy cấu hình DATABASE_URL.');
    try { const result = await this.pool.query<T>(text, values); this.ready = true; return result; }
    catch (error) {
      this.ready = false;
      if ((error as { code?: string }).code === '23505') throw error;
      throw error;
    }
  }

  async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!this.pool) throw new ServiceUnavailableException('Database chưa sẵn sàng. Hãy cấu hình DATABASE_URL.');
    const client = await this.pool.connect();
    try { await client.query('BEGIN'); const result = await work(client); await client.query('COMMIT'); return result; }
    catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
}
