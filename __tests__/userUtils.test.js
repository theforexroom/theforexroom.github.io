/**
 * Unit tests for src/userUtils.js
 * Tests user-related logic: tiers, KYC, deposits, validation, etc.
 */

const {
    calculateTier,
    calculateKycProgress,
    getProgressBarColor,
    isWalletActivated,
    applyCoupon,
    validateDeposit,
    validateUTR,
    validatePhone,
    generateReferralCodeBase,
    generateAccountNumber,
    calculateMarginLevel,
    shouldLiquidate,
    parseIndianNumber
} = require('../src/userUtils');

describe('calculateTier', () => {
    it('should return STARTER for equity below 50000', () => {
        expect(calculateTier(0)).toEqual({ name: 'STARTER', color: 'bg-gray-600' });
        expect(calculateTier(49999)).toEqual({ name: 'STARTER', color: 'bg-gray-600' });
    });

    it('should return PRO for equity 50000-199999', () => {
        expect(calculateTier(50000)).toEqual({ name: 'PRO', color: 'bg-yellow-600' });
        expect(calculateTier(199999)).toEqual({ name: 'PRO', color: 'bg-yellow-600' });
    });

    it('should return ELITE for equity 200000-999999', () => {
        expect(calculateTier(200000)).toEqual({ name: 'ELITE', color: 'bg-blue-600' });
        expect(calculateTier(999999)).toEqual({ name: 'ELITE', color: 'bg-blue-600' });
    });

    it('should return WHALE for equity >= 1000000', () => {
        expect(calculateTier(1000000)).toEqual({ name: 'WHALE', color: 'bg-purple-600' });
        expect(calculateTier(5000000)).toEqual({ name: 'WHALE', color: 'bg-purple-600' });
    });

    it('should handle negative equity as STARTER', () => {
        expect(calculateTier(-100)).toEqual({ name: 'STARTER', color: 'bg-gray-600' });
    });
});

describe('calculateKycProgress', () => {
    it('should return 20 for Pending status', () => {
        expect(calculateKycProgress('Pending')).toBe(20);
    });

    it('should return 70 for Reviewing status', () => {
        expect(calculateKycProgress('Reviewing')).toBe(70);
    });

    it('should return 100 for Verified status', () => {
        expect(calculateKycProgress('Verified')).toBe(100);
    });

    it('should return 10 for unknown/undefined status', () => {
        expect(calculateKycProgress('Unknown')).toBe(10);
        expect(calculateKycProgress(undefined)).toBe(10);
        expect(calculateKycProgress(null)).toBe(10);
        expect(calculateKycProgress('')).toBe(10);
    });
});

describe('getProgressBarColor', () => {
    it('should return green for 100%', () => {
        expect(getProgressBarColor(100)).toBe('bg-green-500');
    });

    it('should return yellow for > 50%', () => {
        expect(getProgressBarColor(70)).toBe('bg-yellow-500');
        expect(getProgressBarColor(51)).toBe('bg-yellow-500');
    });

    it('should return red for <= 50%', () => {
        expect(getProgressBarColor(50)).toBe('bg-red-500');
        expect(getProgressBarColor(20)).toBe('bg-red-500');
        expect(getProgressBarColor(0)).toBe('bg-red-500');
    });
});

describe('isWalletActivated', () => {
    it('should return false for null activation', () => {
        expect(isWalletActivated(null)).toBe(false);
    });

    it('should return false for undefined activation', () => {
        expect(isWalletActivated(undefined)).toBe(false);
    });

    it('should return false if status is not ACTIVE', () => {
        expect(isWalletActivated({ status: 'PENDING', expiry: Date.now() + 100000 })).toBe(false);
    });

    it('should return false if expiry has passed', () => {
        expect(isWalletActivated({ status: 'ACTIVE', expiry: Date.now() - 1000 })).toBe(false);
    });

    it('should return true if ACTIVE and not expired', () => {
        expect(isWalletActivated({ status: 'ACTIVE', expiry: Date.now() + 86400000 })).toBe(true);
    });
});

describe('applyCoupon', () => {
    it('should fail if amount is 0', () => {
        const result = applyCoupon(0, { value: 100, active: true });
        expect(result.success).toBe(false);
        expect(result.error).toBe("Enter amount first");
    });

    it('should fail if amount is negative', () => {
        const result = applyCoupon(-50, { value: 100, active: true });
        expect(result.success).toBe(false);
    });

    it('should fail if coupon is null', () => {
        const result = applyCoupon(500, null);
        expect(result.success).toBe(false);
        expect(result.error).toBe("Invalid Coupon");
    });

    it('should fail if coupon is expired/inactive', () => {
        const result = applyCoupon(500, { value: 100, active: false });
        expect(result.success).toBe(false);
        expect(result.error).toBe("Coupon is Expired");
    });

    it('should calculate correct toPay after coupon', () => {
        const result = applyCoupon(500, { value: 100, active: true });
        expect(result.success).toBe(true);
        expect(result.toPay).toBe(400);
    });

    it('should not go below 0 for toPay', () => {
        const result = applyCoupon(50, { value: 100, active: true });
        expect(result.success).toBe(true);
        expect(result.toPay).toBe(0);
    });

    it('should handle full discount (toPay = 0)', () => {
        const result = applyCoupon(100, { value: 100, active: true });
        expect(result.success).toBe(true);
        expect(result.toPay).toBe(0);
    });
});

describe('validateDeposit', () => {
    it('should fail for amount below minimum', () => {
        const result = validateDeposit(50);
        expect(result.valid).toBe(false);
        expect(result.error).toBe("Minimum deposit ₹100");
    });

    it('should fail for zero amount', () => {
        const result = validateDeposit(0);
        expect(result.valid).toBe(false);
    });

    it('should fail for null/undefined amount', () => {
        expect(validateDeposit(null).valid).toBe(false);
        expect(validateDeposit(undefined).valid).toBe(false);
    });

    it('should pass for amount at minimum', () => {
        const result = validateDeposit(100);
        expect(result.valid).toBe(true);
        expect(result.error).toBeNull();
    });

    it('should pass for amount above minimum', () => {
        expect(validateDeposit(5000).valid).toBe(true);
    });

    it('should use custom minimum', () => {
        expect(validateDeposit(50, 50).valid).toBe(true);
        expect(validateDeposit(49, 50).valid).toBe(false);
    });
});

describe('validateUTR', () => {
    it('should fail for empty UTR', () => {
        expect(validateUTR('').valid).toBe(false);
        expect(validateUTR(null).valid).toBe(false);
        expect(validateUTR(undefined).valid).toBe(false);
    });

    it('should fail for UTR shorter than 12 digits', () => {
        expect(validateUTR('12345678901').valid).toBe(false);
    });

    it('should pass for 12-digit UTR', () => {
        expect(validateUTR('123456789012').valid).toBe(true);
    });

    it('should pass for UTR longer than 12 digits', () => {
        expect(validateUTR('1234567890123').valid).toBe(true);
    });
});

describe('validatePhone', () => {
    it('should fail for empty phone', () => {
        expect(validatePhone('').valid).toBe(false);
        expect(validatePhone(null).valid).toBe(false);
    });

    it('should fail for phone shorter than 10 digits', () => {
        expect(validatePhone('123456789').valid).toBe(false);
    });

    it('should pass for 10-digit phone', () => {
        expect(validatePhone('9876543210').valid).toBe(true);
    });

    it('should pass for phone with country code', () => {
        expect(validatePhone('+919876543210').valid).toBe(true);
    });
});

describe('generateReferralCodeBase', () => {
    it('should extract username part from email and uppercase it', () => {
        expect(generateReferralCodeBase('john@example.com')).toBe('JOHN');
    });

    it('should handle complex email local parts', () => {
        expect(generateReferralCodeBase('test.user+label@gmail.com')).toBe('TEST.USER+LABEL');
    });

    it('should handle phone-based dummy emails', () => {
        expect(generateReferralCodeBase('9876543210@theforexroom.com')).toBe('9876543210');
    });
});

describe('generateAccountNumber', () => {
    it('should generate a 7-digit number', () => {
        const num = generateAccountNumber();
        expect(num).toBeGreaterThanOrEqual(1000000);
        expect(num).toBeLessThan(10000000);
    });

    it('should generate different numbers (probabilistic)', () => {
        const numbers = new Set();
        for (let i = 0; i < 100; i++) {
            numbers.add(generateAccountNumber());
        }
        expect(numbers.size).toBeGreaterThan(90);
    });
});

describe('calculateMarginLevel', () => {
    it('should return 100 when no margin is used', () => {
        expect(calculateMarginLevel(10000, 0)).toBe(100);
        expect(calculateMarginLevel(10000, -1)).toBe(100);
    });

    it('should calculate correct margin level', () => {
        // equity / usedMargin * 100
        expect(calculateMarginLevel(10000, 5000)).toBe(200);
        expect(calculateMarginLevel(5000, 5000)).toBe(100);
        expect(calculateMarginLevel(2500, 5000)).toBe(50);
    });

    it('should handle zero equity', () => {
        expect(calculateMarginLevel(0, 100)).toBe(0);
    });

    it('should handle negative equity', () => {
        expect(calculateMarginLevel(-500, 100)).toBe(-500);
    });
});

describe('shouldLiquidate', () => {
    it('should liquidate when equity is 0 and PnL is negative', () => {
        expect(shouldLiquidate(0, -100)).toBe(true);
    });

    it('should liquidate when equity is negative and PnL is negative', () => {
        expect(shouldLiquidate(-50, -150)).toBe(true);
    });

    it('should NOT liquidate when equity is positive', () => {
        expect(shouldLiquidate(100, -50)).toBe(false);
    });

    it('should NOT liquidate when PnL is positive', () => {
        expect(shouldLiquidate(0, 100)).toBe(false);
    });

    it('should NOT liquidate when both are zero', () => {
        expect(shouldLiquidate(0, 0)).toBe(false);
    });
});

describe('parseIndianNumber', () => {
    it('should parse simple number string', () => {
        expect(parseIndianNumber('5000')).toBe(5000);
    });

    it('should remove commas from Indian-format number', () => {
        expect(parseIndianNumber('1,15,000')).toBe(115000);
    });

    it('should handle single comma', () => {
        expect(parseIndianNumber('50,000')).toBe(50000);
    });

    it('should return 0 for empty/null string', () => {
        expect(parseIndianNumber('')).toBe(0);
        expect(parseIndianNumber(null)).toBe(0);
        expect(parseIndianNumber(undefined)).toBe(0);
    });

    it('should handle no commas', () => {
        expect(parseIndianNumber('100')).toBe(100);
    });
});
