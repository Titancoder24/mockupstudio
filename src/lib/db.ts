
import { openDB } from 'idb';
import type { DBSchema } from 'idb';

interface MockupDB extends DBSchema {
    media: {
        key: string;
        value: {
            projectId: string;
            file: Blob;
            type: 'image' | 'video';
            name: string;
            createdAt: number;
        };
        indexes: { 'by-project': string };
    };
}

const DB_NAME = 'mockup-studio-db';
const STORE_NAME = 'media';

export const dbInit = async () => {
    return openDB<MockupDB>(DB_NAME, 1, {
        upgrade(db) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'projectId' });
            store.createIndex('by-project', 'projectId');
        },
    });
};

export const saveMedia = async (projectId: string, file: Blob, type: 'image' | 'video', name: string) => {
    const db = await dbInit();
    await db.put(STORE_NAME, {
        projectId,
        file,
        type,
        name,
        createdAt: Date.now(),
    });
};

export const getMedia = async (projectId: string) => {
    const db = await dbInit();
    return await db.get(STORE_NAME, projectId);
};

export const deleteMedia = async (projectId: string) => {
    const db = await dbInit();
    await db.delete(STORE_NAME, projectId);
};
