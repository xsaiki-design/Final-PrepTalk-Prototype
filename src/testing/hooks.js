// The app calls these at the moments testing mode cares about. They do nothing
// until testing mode is switched on, which replaces them with real loggers.
export const hooks = {
  nav(_from, _to) {},
  event(_type, _fields) {},
  state: () => ({}),
  goHome() {},
};
