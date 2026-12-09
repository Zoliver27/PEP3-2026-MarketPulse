import sql from 'mssql/msnodesqlv8';
import { env } from '../config/env';

let poolPromise: Promise<sql.ConnectionPool> | undefined;

function quoteOdbc(value: string): string {
  return `{${value.replace(/}/g, '}}')}}`;
}

function createConnectionString(windowsAuth: boolean): string {
  const parts = [
    `Driver=${quoteOdbc(env.sqlOdbcDriver)}`,
    `Server=${quoteOdbc(`${env.sqlServer},${env.sqlPort}`)}`,
    `Database=${quoteOdbc(env.sqlDatabase)}`,
    windowsAuth
      ? 'Trusted_Connection=yes'
      : `Uid=${quoteOdbc(env.sqlUser)};Pwd=${quoteOdbc(env.sqlPassword)}`,
    `Encrypt=${env.sqlEncrypt ? 'yes' : 'no'}`,
    `TrustServerCertificate=${env.sqlTrustServerCertificate ? 'yes' : 'no'}`
  ];
  return `${parts.join(';')};`;
}

export function getDatabase(): Promise<sql.ConnectionPool> {
  const windowsAuth = env.sqlAuthMode === 'windows';
  if (!env.sqlServer || !env.sqlDatabase || (!windowsAuth && (!env.sqlUser || !env.sqlPassword))) {
    throw new Error('Falta configurar la conexión de SQL Server en el archivo .env.');
  }
  if (!poolPromise) {
    const pool = new sql.ConnectionPool({
      server: env.sqlServer,
      port: env.sqlPort,
      user: windowsAuth ? undefined : env.sqlUser,
      password: windowsAuth ? undefined : env.sqlPassword,
      database: env.sqlDatabase,
      driver: 'msnodesqlv8',
      connectionString: createConnectionString(windowsAuth),
      options: {
        encrypt: env.sqlEncrypt,
        trustServerCertificate: env.sqlTrustServerCertificate,
        trustedConnection: windowsAuth
      },
      pool: { max: 10, min: 0, idleTimeoutMillis: 30_000 },
      connectionTimeout: 15_000,
      requestTimeout: 15_000
    } as sql.config & { connectionString: string });
    poolPromise = pool.connect().catch((error: unknown) => {
      poolPromise = undefined;
      throw error;
    });
  }
  return poolPromise;
}

export { sql };