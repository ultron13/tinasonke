export interface ContactPolicyScanResult {
  allowed: boolean;
  sanitizedText: string;
  violations: Array<{ reason: string; severity: 'LOW' | 'MEDIUM' | 'HIGH' }>;
}

const phoneRegex = /(\+?\d[\d\s().-]{7,}\d)/g;
const bankRegex = /\b(bank|eft|account number|iban|swift|send cash|pay me direct|outside platform)\b/i;

export class ContactPolicyScanner {
  scan(text: string): ContactPolicyScanResult {
    const violations: ContactPolicyScanResult['violations'] = [];
    let sanitizedText = text;

    if (phoneRegex.test(text)) {
      violations.push({ reason: 'PHONE_NUMBER_DETECTED', severity: 'HIGH' });
      sanitizedText = sanitizedText.replace(phoneRegex, '[masked-contact]');
    }

    if (bankRegex.test(text)) {
      violations.push({ reason: 'OFF_PLATFORM_PAYMENT_LANGUAGE', severity: 'HIGH' });
      sanitizedText = sanitizedText.replace(bankRegex, '[platform-payment-only]');
    }

    return {
      allowed: violations.length === 0,
      sanitizedText,
      violations
    };
  }
}
