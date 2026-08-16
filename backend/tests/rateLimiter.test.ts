import { rateLimiterService } from '../src/services/rateLimiter.service';

describe('Rate Limiter Service', () => {
  describe('getHourWindowKey', () => {
    it('should generate deterministic UTC hour window format YYYY-MM-DD-HH', () => {
      const date = new Date('2026-08-15T14:35:20.000Z');
      const key = rateLimiterService.getHourWindowKey(date);
      expect(key).toBe('2026-08-15-14');
    });

    it('should change key on next hour boundary', () => {
      const date1 = new Date('2026-08-15T14:59:59.000Z');
      const date2 = new Date('2026-08-15T15:00:00.000Z');
      expect(rateLimiterService.getHourWindowKey(date1)).toBe('2026-08-15-14');
      expect(rateLimiterService.getHourWindowKey(date2)).toBe('2026-08-15-15');
    });
  });

  describe('getMsUntilNextHourWindow', () => {
    it('should return correct milliseconds until next hour with safety buffer', () => {
      const date = new Date('2026-08-15T14:45:00.000Z'); // 15 mins to next hour = 900,000 ms
      const ms = rateLimiterService.getMsUntilNextHourWindow(date);
      // 15 mins (900,000ms) + 1,500ms buffer = 901,500ms
      expect(ms).toBe(901500);
    });
  });
});
