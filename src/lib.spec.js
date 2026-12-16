import { describe, expect, it } from 'vitest';
import { formatTimer, initials, passwordStrength, slotKey, slotLabel, timeUntil, validateAccount } from './lib.js';

describe('lib', () => {
  it('slotLabel переводит слот в читаемый вид', () => {
    expect(slotLabel('Mon-18')).toBe('Пн 18:00');
    expect(slotLabel('Sat-09')).toBe('Сб 09:00');
  });

  it('slotKey формирует ключ слота', () => {
    expect(slotKey('Wed', 9)).toBe('Wed-09');
    expect(slotKey('Fri', 19)).toBe('Fri-19');
  });

  it('initials берёт первые буквы двух слов', () => {
    expect(initials('Алина Смирнова')).toBe('АС');
    expect(initials('')).toBe('');
  });

  it('formatTimer форматирует секунды', () => {
    expect(formatTimer(65)).toBe('01:05');
    expect(formatTimer(3725)).toBe('01:02:05');
    expect(formatTimer(-3)).toBe('00:00');
  });

  it('validateAccount находит ошибки шага 1', () => {
    expect(Object.keys(validateAccount({ name: '', email: 'x', password: '123' }))).toEqual(['name', 'email', 'password']);
    expect(validateAccount({ name: 'Иван', email: 'a@b.ru', password: '12345678' })).toEqual({});
  });

  it('passwordStrength оценивает надёжность', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('abc')).toBe(1);
    expect(passwordStrength('password1')).toBeLessThanOrEqual(2);
    expect(passwordStrength('Correct-Horse-9-Battery')).toBe(4);
  });

  it('timeUntil считает время до начала занятия', () => {
    const now = new Date('2026-12-16T10:00:00Z').getTime();
    expect(timeUntil('2026-12-16T10:30:00Z', '2026-12-16T12:30:00Z', now)).toBe('через 30 мин');
    expect(timeUntil('2026-12-16T15:00:00Z', '2026-12-16T17:00:00Z', now)).toBe('через 5 ч');
    expect(timeUntil('2026-12-19T10:00:00Z', '2026-12-19T12:00:00Z', now)).toBe('через 3 дн.');
    expect(timeUntil('2026-12-16T09:00:00Z', '2026-12-16T11:00:00Z', now)).toBe('идёт сейчас');
    expect(timeUntil('2026-12-15T09:00:00Z', '2026-12-15T11:00:00Z', now)).toBe('');
  });
});
