export default defineEventHandler(event => {
  const account = currentAccount(event);
  return account ? visibleAccount(account) : null;
});
