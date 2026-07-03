/**
 * User utility functions extracted from index.html for testability.
 * Handles tier calculation, deposit logic, coupon application, and validation.
 */

/**
 * Calculate the user's tier based on equity.
 * @param {number} equity - User's account equity
 * @returns {{name: string, color: string}}
 */
function calculateTier(equity) {
    if (equity >= 1000000) return { name: 'WHALE', color: 'bg-purple-600' };
    if (equity >= 200000) return { name: 'ELITE', color: 'bg-blue-600' };
    if (equity >= 50000) return { name: 'PRO', color: 'bg-yellow-600' };
    return { name: 'STARTER', color: 'bg-gray-600' };
}

/**
 * Calculate KYC verification progress percentage.
 * @param {string} kycStatus - Current KYC status
 * @returns {number} Progress percentage (0-100)
 */
function calculateKycProgress(kycStatus) {
    const progressMap = { 'Pending': 20, 'Reviewing': 70, 'Verified': 100 };
    return progressMap[kycStatus] || 10;
}

/**
 * Determine the progress bar color class based on progress.
 * @param {number} progress - Progress percentage
 * @returns {string} CSS class for the progress bar color
 */
function getProgressBarColor(progress) {
    if (progress === 100) return 'bg-green-500';
    if (progress > 50) return 'bg-yellow-500';
    return 'bg-red-500';
}

/**
 * Determine if a wallet activation is currently active.
 * @param {Object|null} walletActivation - Wallet activation data
 * @returns {boolean}
 */
function isWalletActivated(walletActivation) {
    if (!walletActivation) return false;
    const now = Date.now();
    return walletActivation.status === 'ACTIVE' && walletActivation.expiry > now;
}

/**
 * Apply a coupon to a deposit amount.
 * @param {number} amount - Original deposit amount
 * @param {Object} coupon - Coupon object with `value` and `active` properties
 * @returns {{success: boolean, toPay: number, error: string|null}}
 */
function applyCoupon(amount, coupon) {
    if (!amount || amount <= 0) {
        return { success: false, toPay: amount, error: "Enter amount first" };
    }
    if (!coupon) {
        return { success: false, toPay: amount, error: "Invalid Coupon" };
    }
    if (!coupon.active) {
        return { success: false, toPay: amount, error: "Coupon is Expired" };
    }
    const toPay = Math.max(0, amount - coupon.value);
    return { success: true, toPay, error: null };
}

/**
 * Validate a deposit amount.
 * @param {number} amount - Deposit amount
 * @param {number} minimum - Minimum allowed (default 100)
 * @returns {{valid: boolean, error: string|null}}
 */
function validateDeposit(amount, minimum = 100) {
    if (!amount || amount < minimum) {
        return { valid: false, error: `Minimum deposit ₹${minimum}` };
    }
    return { valid: true, error: null };
}

/**
 * Validate a UTR (transaction reference) number.
 * @param {string} utr - UTR string
 * @returns {{valid: boolean, error: string|null}}
 */
function validateUTR(utr) {
    if (!utr || utr.length < 12) {
        return { valid: false, error: "Enter valid 12-digit UTR" };
    }
    return { valid: true, error: null };
}

/**
 * Validate a phone number for UPI payment.
 * @param {string} phone - Phone number
 * @returns {{valid: boolean, error: string|null}}
 */
function validatePhone(phone) {
    if (!phone || phone.length < 10) {
        return { valid: false, error: "Valid Phone Required" };
    }
    return { valid: true, error: null };
}

/**
 * Generate a unique referral code base from email.
 * @param {string} email - User email
 * @returns {string} Base referral code (without random suffix)
 */
function generateReferralCodeBase(email) {
    return email.split('@')[0].toUpperCase();
}

/**
 * Generate an account number.
 * @returns {number} 7-digit account number
 */
function generateAccountNumber() {
    return Math.floor(Math.random() * 9000000) + 1000000;
}

/**
 * Calculate margin level percentage.
 * @param {number} equity - Total equity (base + unrealized PnL)
 * @param {number} usedMargin - Total used margin
 * @returns {number} Margin level percentage
 */
function calculateMarginLevel(equity, usedMargin) {
    if (usedMargin <= 0) return 100;
    return (equity / usedMargin) * 100;
}

/**
 * Determine if a user should be liquidated.
 * @param {number} currentEquity - Current equity (base + PnL)
 * @param {number} totalPnl - Total unrealized PnL
 * @returns {boolean}
 */
function shouldLiquidate(currentEquity, totalPnl) {
    return currentEquity <= 0 && totalPnl < 0;
}

/**
 * Parse a comma-formatted Indian number string to a number.
 * Used for admin balance adjustments (e.g. "1,15,000" -> 115000).
 * @param {string} str - Comma-formatted string
 * @returns {number}
 */
function parseIndianNumber(str) {
    if (!str) return 0;
    return Number(str.replace(/,/g, ''));
}

module.exports = {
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
};
