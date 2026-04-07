import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import * as SQLite from 'expo-sqlite';
import { DB_NAME, CREATE_TABLES_SQL } from './schema';

interface DatabaseContextType {
  db: SQLite.SQLiteDatabase | null;
  isReady: boolean;
  error: string | null;
}

const DatabaseContext = createContext<DatabaseContextType>({
  db: null,
  isReady: false,
  error: null,
});

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let database: SQLite.SQLiteDatabase | null = null;

    async function initDb() {
      try {
        database = await SQLite.openDatabaseAsync(DB_NAME);
        
        // Run all CREATE TABLE statements
        for (const sql of CREATE_TABLES_SQL) {
          await database.execAsync(sql);
        }
        
        setDb(database);
        setIsReady(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : '数据库初始化失败');
      }
    }

    initDb();

    return () => {
      database?.closeAsync();
    };
  }, []);

  return (
    <DatabaseContext.Provider value={{ db, isReady, error }}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase() {
  return useContext(DatabaseContext);
}
