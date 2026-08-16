import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { emailService } from '../services/email.service';
import { parseEmailList } from '../utils/csvParser';
import { senderPoolService } from '../services/senderPool.service';

export const scheduleSchema = z.object({
  subject: z.string().min(1, 'Email subject is required').max(300),
  body: z.string().min(1, 'Email body is required'),
  recipients: z
    .array(z.string().min(3))
    .min(1, 'At least one recipient email is required'),
  startTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid ISO 8601 startTime date string',
  }),
  delayBetweenEmails: z.number().min(0).optional(),
  hourlyLimit: z.number().min(1).optional(),
});

class EmailController {
  /**
   * Schedule emails
   * POST /api/emails/schedule
   */
  public schedule = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const validatedData = scheduleSchema.parse(req.body);

      const result = await emailService.scheduleEmails(userId, validatedData);

      res.status(201).json({
        success: true,
        message: `Successfully scheduled ${result.scheduledCount} email(s)`,
        data: result,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: error.errors,
        });
        return;
      }
      next(error);
    }
  };

  /**
   * Get scheduled emails list
   * GET /api/emails/scheduled?page=1&limit=50
   */
  public getScheduled = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = Math.min(100, parseInt(req.query.limit as string, 10) || 50);

      const { emails, total } = await emailService.getScheduledEmails(userId, page, limit);

      res.status(200).json({
        success: true,
        data: {
          emails,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get sent emails list
   * GET /api/emails/sent?page=1&limit=50
   */
  public getSent = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = Math.min(100, parseInt(req.query.limit as string, 10) || 50);

      const { emails, total } = await emailService.getSentEmails(userId, page, limit);

      res.status(200).json({
        success: true,
        data: {
          emails,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get single email by ID
   * GET /api/emails/:id
   */
  public getById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = (Array.isArray(req.params.id) ? req.params.id[0] : req.params.id) as string;
      const email = await emailService.getEmailById(id);

      if (!email) {
        res.status(404).json({
          success: false,
          error: 'Email not found',
        });
        return;
      }

      // Ensure user owns this email
      if (email.userId !== req.user!.id) {
        res.status(403).json({
          success: false,
          error: 'Forbidden. You do not have permission to view this email.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: email,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get email statistics for user dashboard
   * GET /api/emails/stats
   */
  public getStats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const stats = await emailService.getEmailStats(userId);
      const senders = senderPoolService.getAllSenders();

      res.status(200).json({
        success: true,
        data: {
          ...stats,
          activeSendersCount: senders.length,
          senders,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Parse CSV/Text email recipients and validate
   * POST /api/emails/parse-recipients
   */
  public parseRecipients = (req: Request, res: Response): void => {
    const rawContent = req.body?.content || '';
    const parseResult = parseEmailList(rawContent);

    res.status(200).json({
      success: true,
      data: parseResult,
    });
  };
}

export const emailController = new EmailController();
