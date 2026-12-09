import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);

jest.mock('@react-native-async-storage/async-storage', () => {
  const mem = new Map();
  return {
    getItem: jest.fn(async (k) => mem.get(k) ?? null),
    setItem: jest.fn(async (k, v) => {
      mem.set(k, v);
    }),
    removeItem: jest.fn(async (k) => {
      mem.delete(k);
    }),
  };
});

jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(async () => ({
    isConnected: true,
    isInternetReachable: true,
  })),
  addEventListener: jest.fn(() => jest.fn()),
}));

jest.mock('firebase/app', () => ({
  getApps: jest.fn(() => [{ name: '[DEFAULT]' }]),
  getApp: jest.fn(() => ({ name: '[DEFAULT]' })),
  initializeApp: jest.fn((_cfg, name) => ({ name: name || '[DEFAULT]' })),
  deleteApp: jest.fn(async () => undefined),
}));

jest.mock('firebase/auth', () => {
  const mockAuth = { currentUser: { uid: 'uid-mock-user', email: 'priya@school.in' } };
  return {
    initializeAuth: jest.fn(() => mockAuth),
    getAuth: jest.fn(() => mockAuth),
    createUserWithEmailAndPassword: jest.fn(async (_auth, email) => ({
      user: { uid: `uid-${email}`, email },
    })),
    signInWithEmailAndPassword: jest.fn(async (_auth, email) => ({
      user: { uid: `uid-${email}`, email },
    })),
    signOut: jest.fn(async () => undefined),
  };
});

jest.mock('firebase/firestore', () => {
  const docs = new Map();
  return {
    __mockDocs: docs,
    memoryLocalCache: jest.fn(() => ({})),
    initializeFirestore: jest.fn(() => ({ __type: 'firestore' })),
    getFirestore: jest.fn(() => ({ __type: 'firestore' })),
    doc: jest.fn((_db, ...segments) => ({ path: segments.join('/'), id: segments[segments.length - 1] })),
    collection: jest.fn((_db, ...segments) => ({ path: segments.join('/') })),
    query: jest.fn((colRef) => ({ path: colRef.path })),
    where: jest.fn(() => ({})),
    setDoc: jest.fn(async (ref, data) => {
      const existing = docs.get(ref.path) || {};
      docs.set(ref.path, { ...existing, ...data });
    }),
    getDoc: jest.fn(async (ref) => {
      const data = docs.get(ref.path);
      return {
        exists: () => Boolean(data),
        data: () => data,
      };
    }),
    getDocs: jest.fn(async (qRef) => {
      const prefix = `${qRef.path}/`;
      const matched = [];
      for (const [k, v] of docs.entries()) {
        if (k.startsWith(prefix)) {
          const id = k.slice(prefix.length);
          if (!id.includes('/')) {
            matched.push({ id, data: () => v });
          }
        }
      }
      return { docs: matched };
    }),
  };
});

jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn(async (key) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key, val) => {
      store.set(key, val);
    }),
    deleteItemAsync: jest.fn(async (key) => {
      store.delete(key);
    }),
  };
});

jest.mock('expo-crypto', () => {
  const nodeCrypto = require('node:crypto');
  return {
    CryptoDigestAlgorithm: {
      SHA256: 'SHA-256',
    },
    getRandomBytesAsync: jest.fn(async (byteCount) => {
      return new Uint8Array(nodeCrypto.randomBytes(byteCount));
    }),
    digestStringAsync: jest.fn(async (_algo, data) => {
      return nodeCrypto.createHash('sha256').update(data).digest('hex');
    }),
  };
});

jest.mock('expo-sqlite', () => {
  const { DatabaseSync } = require('node:sqlite');

  function createInMemoryAdapter() {
    const rawDb = new DatabaseSync(':memory:');
    return {
      execAsync: async (source) => {
        rawDb.exec(source);
      },
      runAsync: async (source, ...params) => {
        const stmt = rawDb.prepare(source);
        const res = stmt.run(...params);
        return {
          changes: Number(res.changes ?? 0),
          lastInsertRowId: Number(res.lastInsertRowid ?? 0),
        };
      },
      getFirstAsync: async (source, ...params) => {
        const stmt = rawDb.prepare(source);
        const row = stmt.get(...params);
        return row ?? null;
      },
      getAllAsync: async (source, ...params) => {
        const stmt = rawDb.prepare(source);
        return stmt.all(...params);
      },
      withTransactionAsync: async (task) => {
        rawDb.exec('BEGIN IMMEDIATE');
        try {
          await task();
          rawDb.exec('COMMIT');
        } catch (err) {
          rawDb.exec('ROLLBACK');
          throw err;
        }
      },
      closeAsync: async () => {
        rawDb.close();
      },
    };
  }

  return {
    openDatabaseAsync: jest.fn(async () => createInMemoryAdapter()),
  };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return new Proxy(
    {},
    {
      get: (_target, prop) => (props) =>
        React.createElement(Text, { testID: `icon-${String(prop)}` }, String(prop)),
    }
  );
});

jest.mock('expo-print', () => ({
  printAsync: jest.fn(async () => undefined),
  printToFileAsync: jest.fn(async () => ({
    uri: 'file:///mock-cache/sakhicare-report.pdf',
  })),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));
