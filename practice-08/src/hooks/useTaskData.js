import { useEffect, useRef, useState } from 'react';

const EMPTY_SNAPSHOT = {
  tasks: [],
  categories: [],
  meta: { total: 0 },
};

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);

  const mountedRef = useRef(false);
  const mutationLockRef = useRef(false);
  const mutationControllerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      mutationControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setStatus('loading');
    setError(null);

    async function load() {
      try {
        const result = await api.loadInitialData(
          {
            q: filters.q,
            completed: filters.completed,
            priority: filters.priority,
            categoryId: filters.categoryId,
          },
          { signal: controller.signal },
        );

        if (!active || controller.signal.aborted) return;
        setSnapshot({
          tasks: result.tasks,
          categories: result.categories,
          meta: result.meta,
        });
        setStatus('ready');
        setError(null);
      } catch (requestError) {
        if (!active || controller.signal.aborted) return;
        setStatus('error');
        setError(requestError);
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    api,
    filters.q,
    filters.completed,
    filters.priority,
    filters.categoryId,
    revision,
  ]);

  async function mutate(operation) {
    if (!mountedRef.current || mutationLockRef.current) return false;

    mutationLockRef.current = true;
    const controller = new AbortController();
    mutationControllerRef.current = controller;

    setPending(true);
    setMutationError(null);

    try {
      await operation({ signal: controller.signal });

      if (!mountedRef.current || controller.signal.aborted) return false;

      // Успешная запись подтверждена; затем перечитываем список
      // с теми фильтрами, которые актуальны на момент обновления.
      setRevision(value => value + 1);
      return true;
    } catch (requestError) {
      if (
        mountedRef.current &&
        !controller.signal.aborted &&
        requestError?.kind !== 'aborted'
      ) {
        setMutationError(requestError);
      }
      return false;
    } finally {
      mutationLockRef.current = false;
      if (mutationControllerRef.current === controller) {
        mutationControllerRef.current = null;
      }
      if (mountedRef.current) setPending(false);
    }
  }

  function saveTask(id, value) {
    if (id === null || id === undefined) {
      return mutate(({ signal }) => api.createTask(value, { signal }));
    }
    return mutate(({ signal }) => api.updateTask(id, value, { signal }));
  }

  function toggleTask(task) {
    return mutate(({ signal }) =>
      api.setTaskCompleted(task.id, !task.completed, { signal }),
    );
  }

  function deleteTask(id) {
    return mutate(({ signal }) => api.deleteTask(id, { signal }));
  }

  function resetData() {
    return mutate(({ signal }) => api.resetDemoData({ signal }));
  }

  function refresh() {
    setRevision(value => value + 1);
  }

  return {
    snapshot,
    status,
    error,
    mutationError,
    pending,
    refresh,
    saveTask,
    toggleTask,
    deleteTask,
    resetData,
  };
}
