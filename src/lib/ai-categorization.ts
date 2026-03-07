import { Email, AICategorization, SmartLabelConfig, Label } from './types';

export async function categorizeEmailWithAI(email: Email): Promise<AICategorization> {
  const emailContent = `From: ${email.from.name} <${email.from.email}>
To: ${email.to.join(', ')}
Subject: ${email.subject}
Body: ${email.body.replace(/<[^>]*>/g, '').substring(0, 1000)}`;

  const promptText = `You are an email categorization assistant. Analyze this email and provide a categorization.

Email to analyze:
${emailContent}

Analyze the email and categorize it into ONE of these categories:
- Work: Professional emails, business communication, projects, meetings
- Personal: Personal correspondence, friends, family
- Finance: Banking, bills, transactions, invoices, receipts
- Shopping: E-commerce, orders, shipping notifications, product updates
- Travel: Booking confirmations, itineraries, travel updates
- Social: Social media notifications, community updates
- Newsletters: Marketing emails, newsletters, promotions
- Updates: System notifications, account updates, security alerts
- Other: Anything that doesn't fit the above categories

Also suggest up to 3 specific labels that would help organize this email better (e.g., "urgent", "receipts", "flight-info", "team-update").

Provide confidence score (0-100) for your categorization and a brief reason.

Return ONLY valid JSON in this exact format:
{
  "category": "category_name",
  "confidence": 85,
  "suggestedLabels": ["label1", "label2"],
  "reasoning": "Brief explanation"
}`;

  // TODO: Integrate a real AI/LLM provider (e.g. OpenAI, Anthropic) for production use.
  // For now, use basic keyword-based heuristic categorization.
  try {
    const lowerBody = promptText.toLowerCase();
    let category = 'Other';
    let confidence = 40;
    const suggestedLabels: string[] = [];

    if (/meeting|project|deadline|report|invoice|contract/.test(lowerBody)) {
      category = 'Work';
      confidence = 60;
      suggestedLabels.push('work');
    } else if (/order|shipping|delivery|purchase|tracking/.test(lowerBody)) {
      category = 'Shopping';
      confidence = 60;
      suggestedLabels.push('shopping');
    } else if (/payment|receipt|transaction|bank|statement/.test(lowerBody)) {
      category = 'Finance';
      confidence = 60;
      suggestedLabels.push('finance');
    } else if (/flight|hotel|booking|reservation|itinerary/.test(lowerBody)) {
      category = 'Travel';
      confidence = 60;
      suggestedLabels.push('travel');
    } else if (/unsubscribe|newsletter|promotion/.test(lowerBody)) {
      category = 'Newsletters';
      confidence = 55;
      suggestedLabels.push('newsletters');
    }

    return {
      category,
      confidence,
      suggestedLabels,
      reasoning: 'Keyword-based heuristic categorization',
    };
  } catch (_error) {
    return {
      category: 'Other',
      confidence: 0,
      suggestedLabels: [],
      reasoning: 'Categorization failed',
    };
  }
}

export async function categorizeBulkEmails(
  emails: Email[],
  onProgress?: (processed: number, total: number) => void
): Promise<Map<string, AICategorization>> {
  const results = new Map<string, AICategorization>();
  
  for (let i = 0; i < emails.length; i++) {
    const email = emails[i];
    const categorization = await categorizeEmailWithAI(email);
    results.set(email.id, categorization);
    
    if (onProgress) {
      onProgress(i + 1, emails.length);
    }
  }
  
  return results;
}

export function applyAICategorization(
  email: Email,
  categorization: AICategorization,
  smartLabels: SmartLabelConfig[],
  allLabels: Label[]
): Email {
  const updatedEmail = {
    ...email,
    aiCategory: categorization.category,
    aiConfidence: categorization.confidence
  };

  const enabledSmartLabels = smartLabels.filter(sl => sl.enabled && sl.autoApply);
  
  for (const smartLabel of enabledSmartLabels) {
    const categoryMatch = smartLabel.name.toLowerCase() === categorization.category.toLowerCase();
    const keywordMatch = smartLabel.keywords?.some(keyword => 
      categorization.suggestedLabels.some(label => 
        label.toLowerCase().includes(keyword.toLowerCase())
      )
    );
    
    if (categoryMatch || keywordMatch) {
      const actualLabel = allLabels.find(l => l.isSmart && l.name === smartLabel.name);
      if (actualLabel && !updatedEmail.labels.includes(actualLabel.id)) {
        updatedEmail.labels = [...updatedEmail.labels, actualLabel.id];
      }
    }
  }
  
  return updatedEmail;
}

export function getDefaultSmartLabels(): SmartLabelConfig[] {
  return [
    {
      id: 'smart-work',
      name: 'Work',
      description: 'Professional and business-related emails',
      color: 'oklch(0.45 0.12 210)',
      enabled: true,
      autoApply: true,
      keywords: ['meeting', 'project', 'deadline', 'report'],
      createdAt: Date.now(),
      lastModified: Date.now()
    },
    {
      id: 'smart-finance',
      name: 'Finance',
      description: 'Bills, transactions, and financial documents',
      color: 'oklch(0.55 0.20 145)',
      enabled: true,
      autoApply: true,
      keywords: ['invoice', 'payment', 'receipt', 'transaction'],
      createdAt: Date.now(),
      lastModified: Date.now()
    },
    {
      id: 'smart-shopping',
      name: 'Shopping',
      description: 'E-commerce and order-related emails',
      color: 'oklch(0.68 0.18 25)',
      enabled: true,
      autoApply: true,
      keywords: ['order', 'shipping', 'delivery', 'purchase'],
      createdAt: Date.now(),
      lastModified: Date.now()
    },
    {
      id: 'smart-travel',
      name: 'Travel',
      description: 'Bookings, itineraries, and travel updates',
      color: 'oklch(0.60 0.18 260)',
      enabled: true,
      autoApply: true,
      keywords: ['flight', 'hotel', 'booking', 'reservation'],
      createdAt: Date.now(),
      lastModified: Date.now()
    },
    {
      id: 'smart-newsletters',
      name: 'Newsletters',
      description: 'Marketing emails and newsletters',
      color: 'oklch(0.65 0.15 330)',
      enabled: true,
      autoApply: true,
      keywords: ['newsletter', 'subscribe', 'unsubscribe', 'promotion'],
      createdAt: Date.now(),
      lastModified: Date.now()
    }
  ];
}
