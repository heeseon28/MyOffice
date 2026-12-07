// The advisor character is a finite state machine: (state, event) -> next state.
// Events a state does not list are ignored, so the character can never end up in an impossible state.
export const ADVISOR_FSM = {
  idle: { ASK: 'thinking', CHEER: 'celebrate' },
  thinking: { REPLY: 'talking', FAIL: 'error' },
  talking: { ASK: 'thinking', CHEER: 'celebrate', DONE: 'idle' },
  celebrate: { ASK: 'thinking', DONE: 'idle' },
  error: { ASK: 'thinking', DONE: 'idle' },
};

export const transition = (state, event) => ADVISOR_FSM[state]?.[event] ?? state;
