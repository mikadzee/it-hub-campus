export default defineNuxtRouteMiddleware(to => {
  if (to.path === '/initiatives' || to.path.startsWith('/initiatives/')) {
    return navigateTo({ path: to.path.replace(/^\/initiatives/, '/ideas'), query: to.query }, { redirectCode: 301 });
  }
});
