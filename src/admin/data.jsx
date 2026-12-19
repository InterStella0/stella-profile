import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Button } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { api, notifyError } from './api.js';

// ─── Session: who's logged in, plus the dropdown choices from the backend ───

export const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

export const options = (values, labels = {}) =>
  values.map((v) => ({ value: v, label: labels[v] ?? v.charAt(0).toUpperCase() + v.slice(1) }));

// ─── Lists ──────────────────────────────────────────────────────────────────

const byPosition = (a, b) => a.position - b.position || a.id - b.id;

/**
 * One /api/admin resource: its rows plus create/update/remove/reorder that keep them in sync.
 * Positioned lists stay sorted the way the site shows them; others keep the server's order.
 */
export function useResource(name, { prepend = false } = {}) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setItems(await api.get(`/resources/${name}`));
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, [name]);

  useEffect(() => {
    reload();
  }, [reload]);

  const sort = (rows) => (rows.length && 'position' in rows[0] ? [...rows].sort(byPosition) : rows);

  const create = useCallback(
    async (values) => {
      const row = await api.post(`/resources/${name}`, values);
      setItems((xs) => sort(prepend ? [row, ...(xs || [])] : [...(xs || []), row]));
      return row;
    },
    [name, prepend],
  );

  const update = useCallback(
    async (id, patch) => {
      const row = await api.patch(`/resources/${name}/${id}`, patch);
      setItems((xs) => sort(xs.map((x) => (x.id === id ? row : x))));
      return row;
    },
    [name],
  );

  /** Saves the order of `ordered` (all rows, or one group's); shows it right away. */
  const reorder = useCallback(
    async (ordered) => {
      const pos = new Map(ordered.map((x, i) => [x.id, i]));
      setItems((xs) => sort(xs.map((x) => (pos.has(x.id) ? { ...x, position: pos.get(x.id) } : x))));
      try {
        await api.put(`/resources/${name}/order`, { ids: ordered.map((x) => x.id) });
      } catch (e) {
        notifyError(e, 'Could not save the new order');
        reload();
      }
    },
    [name, reload],
  );

  const remove = useCallback(
    async (id) => {
      await api.del(`/resources/${name}/${id}`);
      setItems((xs) => xs.filter((x) => x.id !== id));
    },
    [name],
  );

  /**
   * Deletes right away and offers Undo, which adds the row back in the same spot.
   * `siblings` is the list the row sits in (its group), used to restore its place.
   */
  const removeWithUndo = useCallback(
    async (item, label, siblings, fields) => {
      try {
        await remove(item.id);
      } catch (e) {
        notifyError(e, 'Could not delete');
        return;
      }
      const id = `undo-${name}-${item.id}`;
      notifications.show({
        id,
        message: (
          <span>
            Deleted <b>{label}</b>{' '}
            <Button
              size="compact-xs"
              variant="light"
              ml={6}
              onClick={async () => {
                notifications.hide(id);
                try {
                  const values = Object.fromEntries(fields.map((f) => [f, item[f]]));
                  const row = await create(values);
                  if (siblings) {
                    const order = siblings.map((s) => (s.id === item.id ? row : s));
                    await reorder(order);
                  }
                } catch (e) {
                  notifyError(e, 'Could not undo');
                }
              }}
            >
              Undo
            </Button>
          </span>
        ),
        autoClose: 7000,
      });
    },
    [name, remove, create, reorder],
  );

  return { items, setItems, error, loading: items === null && !error, reload, create, update, remove, removeWithUndo, reorder };
}

/** A plain GET, reloadable. */
export function useFetch(path) {
  const [data, setData] = useState(undefined); // undefined until loaded
  const [error, setError] = useState(null);
  const reload = useCallback(async () => {
    try {
      setData(await api.get(path));
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, [path]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, setData, error, reload };
}

// ─── Uploads ────────────────────────────────────────────────────────────────

/** Uploads image files one by one; returns the saved media rows. `uploading` counts files left. */
export function useUpload() {
  const session = useSession();
  const [uploading, setUploading] = useState(0);
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);

  const upload = useCallback(
    async (files) => {
      const list = [...files];
      const saved = [];
      const max = session?.maxImageBytes ?? 20 * 1024 * 1024;
      setUploading(list.length);
      for (const file of list) {
        try {
          if (file.size > max) throw new Error(`${file.name} is larger than ${Math.round(max / 1048576)} MB`);
          const form = new FormData();
          form.append('file', file, file.name || 'pasted.png');
          saved.push(await api.post('/media', form));
        } catch (e) {
          notifyError(e, `Could not upload ${file.name || 'the image'}`);
        }
        if (mounted.current) setUploading((n) => n - 1);
      }
      return saved;
    },
    [session],
  );

  return { upload, uploading };
}
