import mysql from 'mysql2/promise';

export function getConnectionFromEnv() {
  const host = process.env.RDS_HOST!;
  const port = Number(process.env.RDS_PORT || '3306');
  const user = process.env.RDS_USER!;
  const password = process.env.RDS_PASSWORD!;
  const database = process.env.RDS_DATABASE!;
  return mysql.createPool({ host, port, user, password, database, connectionLimit: 2 });
}
