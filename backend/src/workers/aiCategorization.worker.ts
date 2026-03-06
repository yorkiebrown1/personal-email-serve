import Queue from 'bull';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const aiCategorizationQueue = new Queue('ai-categorization', process.env.REDIS_URL!);

interface CategorizeJob {
  emailId: number;
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

interface CategoryResult {
  category: string;
  confidence: number;
}

const VALID_CATEGORIES = [
  'Work',
  'Personal',
  'Finance',
  'Shopping',
  'Travel',
  'Newsletter',
  'Social',
  'Spam',
];

aiCategorizationQueue.process(async (job) => {
  const { emailId } = job.data as CategorizeJob;

  try {
    const email = await prisma.email.findUnique({
      where: { id: emailId },
    });

    if (!email) {
      throw new Error(`Email ${emailId} not found`);
    }

    if (!process.env.OPENAI_API_KEY) {
      logger.warn(`OPENAI_API_KEY not set, skipping AI categorization for email ${emailId}`);
      return { status: 'skipped', reason: 'No OpenAI API key' };
    }

    const fromData = email.from as { name?: string; email?: string };
    const prompt = `Analyze this email and categorize it into exactly one of these categories: ${VALID_CATEGORIES.join(', ')}.

From: ${fromData?.email ?? ''}
Subject: ${email.subject}
Body preview: ${email.snippet ?? ''}

Respond with valid JSON in this exact format: {"category": "<category>", "confidence": <0.0-1.0>}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 100,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as OpenAIResponse;
    const content = data.choices?.[0]?.message?.content ?? '';

    let result: CategoryResult;
    try {
      result = JSON.parse(content) as CategoryResult;
    } catch {
      throw new Error(`Failed to parse OpenAI response: ${content}`);
    }

    const { category, confidence } = result;

    if (!VALID_CATEGORIES.includes(category)) {
      throw new Error(`Invalid category returned: ${category}`);
    }

    // Update email with AI category
    await prisma.email.update({
      where: { id: emailId },
      data: { aiCategory: category, aiConfidence: confidence },
    });

    // If high confidence, try to associate a matching smart label
    if (confidence > 0.7) {
      const matchingLabel = await prisma.label.findFirst({
        where: {
          userId: email.userId,
          name: { equals: category, mode: 'insensitive' },
          isSmart: true,
        },
      });

      if (matchingLabel) {
        await prisma.emailLabel.upsert({
          where: { emailId_labelId: { emailId, labelId: matchingLabel.id } },
          update: {},
          create: { emailId, labelId: matchingLabel.id },
        });

        logger.info(`Applied smart label "${category}" to email ${emailId}`);
      }
    }

    logger.info(`AI categorized email ${emailId} as "${category}" (confidence: ${confidence})`);
    return { status: 'categorized', category, confidence };
  } catch (error) {
    logger.error(`AI categorization error for email ${emailId}:`, error);
    throw error;
  }
});

/**
 * Queue an email for AI categorization.
 */
export async function categorizeEmail(emailId: number): Promise<void> {
  try {
    await aiCategorizationQueue.add(
      { emailId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      }
    );
    logger.info(`Queued AI categorization for email ${emailId}`);
  } catch (error) {
    logger.error(`Failed to queue AI categorization for email ${emailId}:`, error);
  }
}

export default aiCategorizationQueue;
