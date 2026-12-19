export function useAuthDestination() {
  const route = useRoute();
  return computed(() => {
    const next = route.query.next;
    if (typeof next !== 'string' || next.includes('\\') || !/^\/(?:events|projects|ideas|profile|settings|friends|chats|communities)(?:[/?#]|$)/.test(next)) return;
    return next;
  });
}
