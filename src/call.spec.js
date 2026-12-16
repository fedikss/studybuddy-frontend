import { describe, expect, it } from 'vitest';
import { signalingUrl } from './call.js';

describe('call', () => {
  it('signalingUrl выбирает ws/wss по протоколу страницы', () => {
    expect(signalingUrl({ protocol: 'http:', host: 'localhost:5173' })).toBe('ws://localhost:5173/ws');
    expect(signalingUrl({ protocol: 'https:', host: 'studybuddy.example' })).toBe('wss://studybuddy.example/ws');
  });
});
