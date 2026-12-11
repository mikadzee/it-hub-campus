export function useEventLists() {
  const saved = useState<string[]>('campus-saved-events', () => []);
  const attending = useState<string[]>('campus-attending-events', () => []);

  onMounted(() => {
    try {
      const data = JSON.parse(localStorage.getItem('campus-event-lists') || '{}');
      if (Array.isArray(data.saved)) saved.value = data.saved;
      if (Array.isArray(data.attending)) attending.value = data.attending;
    } catch { /* Start with empty lists if browser storage is unavailable. */ }
  });

  function toggle(list: 'saved' | 'attending', id: string) {
    const target = list === 'saved' ? saved : attending;
    target.value = target.value.includes(id) ? target.value.filter(value => value !== id) : [...target.value, id];
    try {
      localStorage.setItem('campus-event-lists', JSON.stringify({ saved: saved.value, attending: attending.value }));
    } catch { /* Keep the current selection in memory. */ }
  }
  return { saved, attending, toggle };
}
