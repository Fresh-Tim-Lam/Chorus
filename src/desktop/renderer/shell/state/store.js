/** UI-30 ShellState store：唯一可变引用；dispatch 返回 action 结果。 */
import { createShellState, reduceShellState } from './shell-state.js';

export function createShellStore(options = {}) {
  let state = createShellState(options);
  const listeners = new Set();
  const notify = () => listeners.forEach((listener) => listener(state));
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch(action) {
      const outcome = reduceShellState(state, action);
      if (outcome.state !== state) {
        state = outcome.state;
        notify();
      }
      return outcome.result;
    },
  };
}
