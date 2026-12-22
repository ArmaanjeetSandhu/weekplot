let handler = () => {};

export function setNotifier(fn) {
  handler = fn;
}

export function notify(message, action) {
  handler(message, action);
}
