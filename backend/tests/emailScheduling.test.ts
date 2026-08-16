import { scheduleSchema } from '../src/controllers/email.controller';

describe('Email Scheduling Validation', () => {
  it('should accept valid schedule input', () => {
    const validPayload = {
      subject: 'Welcome to ReachInbox',
      body: 'Hello, this is a scheduled outreach message.',
      recipients: ['alice@reachinbox.ai', 'bob@reachinbox.ai'],
      startTime: new Date(Date.now() + 60000).toISOString(),
      delayBetweenEmails: 2000,
      hourlyLimit: 200,
    };

    const result = scheduleSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it('should reject empty subject', () => {
    const invalidPayload = {
      subject: '',
      body: 'Some body',
      recipients: ['alice@reachinbox.ai'],
      startTime: new Date().toISOString(),
    };

    const result = scheduleSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should reject empty body', () => {
    const invalidPayload = {
      subject: 'Some subject',
      body: '',
      recipients: ['alice@reachinbox.ai'],
      startTime: new Date().toISOString(),
    };

    const result = scheduleSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should reject empty recipients array', () => {
    const invalidPayload = {
      subject: 'Some subject',
      body: 'Some body',
      recipients: [],
      startTime: new Date().toISOString(),
    };

    const result = scheduleSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('should reject invalid startTime format', () => {
    const invalidPayload = {
      subject: 'Some subject',
      body: 'Some body',
      recipients: ['alice@reachinbox.ai'],
      startTime: 'not-a-valid-date',
    };

    const result = scheduleSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });
});
