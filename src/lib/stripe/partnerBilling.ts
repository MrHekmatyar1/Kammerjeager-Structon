import type Stripe from 'stripe';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { stripe } from '@/lib/stripe/server';

export interface MasterBillingRef {
    id: number;
    user_id?: string | null;
    email?: string | null;
    name?: string | null;
    firma?: string | null;
    credits?: number | null;
}

export interface SavedCardInfo {
    connected: boolean;
    autoCharge: boolean;
    customerId: string | null;
    paymentMethodId: string | null;
    brand: string | null;
    last4: string | null;
    expMonth: number | null;
    expYear: number | null;
}

export interface PaymentPlan {
    canPay: boolean;
    totalEur: number;
    creditsToUse: number;
    cardAmountToCharge: number;
    card: SavedCardInfo | null;
    error?: string;
    errorCode?: 'no_payment_method';
}

export interface CardChargeResult {
    success: boolean;
    paymentIntentId?: string;
    error?: string;
    errorCode?:
        | 'authentication_required'
        | 'insufficient_funds'
        | 'expired_card'
        | 'card_declined'
        | 'stripe_error';
}

const EMPTY_CARD: SavedCardInfo = {
    connected: false,
    autoCharge: false,
    customerId: null,
    paymentMethodId: null,
    brand: null,
    last4: null,
    expMonth: null,
    expYear: null,
};

function roundEur(value: number): number {
    return Math.round(value * 100) / 100;
}

export function formatCardBrand(brand: string | null | undefined): string {
    if (!brand) return 'Karte';
    const map: Record<string, string> = {
        visa: 'Visa',
        mastercard: 'Mastercard',
        amex: 'American Express',
        discover: 'Discover',
        diners: 'Diners Club',
        jcb: 'JCB',
        unionpay: 'UnionPay',
        cartes_bancaires: 'Cartes Bancaires',
    };
    return map[brand.toLowerCase()] || brand.toUpperCase();
}

export function formatEurDe(amount: number): string {
    return `${roundEur(amount).toFixed(2).replace('.', ',')} €`;
}

async function persistCustomerIdOnUser(
    supabase: SupabaseClient,
    userId: string | null | undefined,
    customerId: string | null
): Promise<void> {
    if (!userId) return;
    try {
        const { data } = await supabase.auth.admin.getUserById(userId);
        const existingAppMeta = (data?.user?.app_metadata || {}) as Record<string, unknown>;
        if (existingAppMeta.stripe_customer_id === customerId) return;

        await supabase.auth.admin.updateUserById(userId, {
            app_metadata: {
                ...existingAppMeta,
                stripe_customer_id: customerId,
            },
        });
    } catch (err) {
        console.error('[stripe/partnerBilling] Failed to persist stripe_customer_id on user:', err);
    }
}

async function retrieveLiveCustomer(
    customerId: string,
    expandDefaultPm = false
): Promise<Stripe.Customer | null> {
    try {
        const customer = await stripe.customers.retrieve(
            customerId,
            expandDefaultPm ? { expand: ['invoice_settings.default_payment_method'] } : undefined
        );
        if ((customer as Stripe.DeletedCustomer).deleted) {
            return null;
        }
        return customer as Stripe.Customer;
    } catch (err: any) {
        // Handles deleted customers or switching between Stripe Test and Live mode
        if (err?.code === 'resource_missing' || err?.statusCode === 404) {
            return null;
        }
        throw err;
    }
}

export async function findStripeCustomer(
    supabase: SupabaseClient,
    master: MasterBillingRef,
    authUser?: User | null,
    expandDefaultPm = false
): Promise<Stripe.Customer | null> {
    const userId = master.user_id || authUser?.id || null;

    // 1. Check cached ID on auth.users.app_metadata (tamper-proof server-side field)
    let cachedId: string | null = null;
    const fromAuth = authUser?.app_metadata?.stripe_customer_id;
    if (typeof fromAuth === 'string' && fromAuth.startsWith('cus_')) {
        cachedId = fromAuth;
    } else if (userId) {
        try {
            const { data } = await supabase.auth.admin.getUserById(userId);
            const metaId = data?.user?.app_metadata?.stripe_customer_id;
            if (typeof metaId === 'string' && metaId.startsWith('cus_')) {
                cachedId = metaId;
            }
        } catch (err) {
            console.error('[stripe/partnerBilling] Failed to read user app_metadata:', err);
        }
    }

    if (cachedId) {
        const customer = await retrieveLiveCustomer(cachedId, expandDefaultPm);
        if (customer) return customer;
        // Stale ID (e.g. test->live switch or manually deleted in Stripe)
        await persistCustomerIdOnUser(supabase, userId, null);
    }

    // 2. Fallback: look up Customer in Stripe by metadata['master_id']
    try {
        const search = await stripe.customers.search({
            query: `metadata['master_id']:'${master.id}'`,
            limit: 1,
        });
        const match = search.data.find(c => !(c as unknown as Stripe.DeletedCustomer).deleted);
        if (match) {
            await persistCustomerIdOnUser(supabase, userId, match.id);
            if (expandDefaultPm) {
                return await retrieveLiveCustomer(match.id, true);
            }
            return match;
        }
    } catch (err) {
        console.error('[stripe/partnerBilling] Customer search error:', err);
    }

    return null;
}

export async function getOrCreateStripeCustomer(
    supabase: SupabaseClient,
    master: MasterBillingRef,
    authUser?: User | null
): Promise<Stripe.Customer> {
    const existing = await findStripeCustomer(supabase, master, authUser, false);
    if (existing) {
        return existing;
    }

    const userId = master.user_id || authUser?.id || '';
    const email = master.email || authUser?.email || '';
    const name = master.firma || master.name || '';
    const customer = await stripe.customers.create({
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
        metadata: {
            master_id: String(master.id),
            user_id: userId,
            auto_charge: 'true',
        },
    });

    await persistCustomerIdOnUser(supabase, userId || null, customer.id);
    return customer;
}

async function extractCardInfoFromCustomer(customer: Stripe.Customer | null): Promise<SavedCardInfo> {
    if (!customer) return { ...EMPTY_CARD };

    let defaultPm = customer.invoice_settings?.default_payment_method;
    let pmObject: Stripe.PaymentMethod | null = null;

    if (typeof defaultPm === 'string' && defaultPm.startsWith('pm_')) {
        try {
            pmObject = await stripe.paymentMethods.retrieve(defaultPm);
        } catch {
            pmObject = null;
        }
    } else if (defaultPm && typeof defaultPm === 'object') {
        pmObject = defaultPm as Stripe.PaymentMethod;
    }

    if (!pmObject || pmObject.type !== 'card' || !pmObject.card) {
        return {
            ...EMPTY_CARD,
            customerId: customer.id,
        };
    }

    return {
        connected: true,
        autoCharge: customer.metadata?.auto_charge !== 'false',
        customerId: customer.id,
        paymentMethodId: pmObject.id,
        brand: pmObject.card.brand || null,
        last4: pmObject.card.last4 || null,
        expMonth: pmObject.card.exp_month || null,
        expYear: pmObject.card.exp_year || null,
    };
}

export async function getPartnerCardInfo(
    supabase: SupabaseClient,
    master: MasterBillingRef,
    authUser?: User | null
): Promise<SavedCardInfo> {
    if (!process.env.STRIPE_SECRET_KEY) {
        return { ...EMPTY_CARD };
    }
    const customer = await findStripeCustomer(supabase, master, authUser, true);
    return extractCardInfoFromCustomer(customer);
}

/**
 * Finalizes a Stripe Checkout `mode: 'setup'` session:
 * sets the new card as default_payment_method, detaches older cards,
 * enables auto_charge, and caches stripe_customer_id on the partner user.
 */
export async function finalizeCardSetupSession(
    supabase: SupabaseClient,
    sessionId: string,
    opts?: { expectedMasterId?: number; expectedCustomerId?: string | null }
): Promise<SavedCardInfo> {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['setup_intent'],
    });

    if (session.mode !== 'setup') {
        throw new Error('Ungültiger Sitzungstyp.');
    }
    if (session.status !== 'complete') {
        throw new Error('Die Karteneinrichtung wurde nicht abgeschlossen.');
    }

    const customerId = typeof session.customer === 'string'
        ? session.customer
        : session.customer?.id || null;

    if (!customerId) {
        throw new Error('Kein Stripe-Kunde für diese Sitzung gefunden.');
    }

    const sessionMasterId = session.metadata?.master_id ? Number(session.metadata.master_id) : null;
    if (opts?.expectedMasterId && sessionMasterId && sessionMasterId !== opts.expectedMasterId) {
        throw new Error('Sitzung gehört nicht zu diesem Partner-Konto.');
    }
    if (opts?.expectedCustomerId && opts.expectedCustomerId !== customerId) {
        throw new Error('Kunde stimmt nicht überein.');
    }

    const setupIntent = typeof session.setup_intent === 'string'
        ? await stripe.setupIntents.retrieve(session.setup_intent)
        : (session.setup_intent as Stripe.SetupIntent | null);

    if (!setupIntent || setupIntent.status !== 'succeeded') {
        throw new Error('Die Karte konnte nicht verifiziert werden.');
    }

    const paymentMethodId = typeof setupIntent.payment_method === 'string'
        ? setupIntent.payment_method
        : setupIntent.payment_method?.id || null;

    if (!paymentMethodId) {
        throw new Error('Kein Zahlungsmittel in der Setup-Sitzung gefunden.');
    }

    const existingCustomer = await retrieveLiveCustomer(customerId, false);
    const existingMeta = existingCustomer?.metadata || {};

    const updatedCustomer = await stripe.customers.update(customerId, {
        invoice_settings: {
            default_payment_method: paymentMethodId,
        },
        metadata: {
            ...existingMeta,
            master_id: String(opts?.expectedMasterId || sessionMasterId || existingMeta.master_id || ''),
            user_id: String(session.metadata?.user_id || existingMeta.user_id || ''),
            auto_charge: 'true',
        },
        expand: ['invoice_settings.default_payment_method'],
    });

    // Detach any older saved cards so the customer only keeps the newly confirmed card
    try {
        const allCards = await stripe.paymentMethods.list({
            customer: customerId,
            type: 'card',
            limit: 10,
        });
        for (const pm of allCards.data) {
            if (pm.id !== paymentMethodId) {
                await stripe.paymentMethods.detach(pm.id).catch(() => {});
            }
        }
    } catch (err) {
        console.error('[stripe/partnerBilling] Failed to detach old cards:', err);
    }

    const userId = session.metadata?.user_id || existingMeta.user_id || null;
    await persistCustomerIdOnUser(supabase, userId, customerId);

    return extractCardInfoFromCustomer(updatedCustomer);
}

export async function setPartnerAutoCharge(
    supabase: SupabaseClient,
    master: MasterBillingRef,
    authUser: User | null | undefined,
    enabled: boolean
): Promise<SavedCardInfo> {
    const customer = await findStripeCustomer(supabase, master, authUser, false);
    if (!customer) {
        return { ...EMPTY_CARD };
    }

    const updated = await stripe.customers.update(customer.id, {
        metadata: {
            ...(customer.metadata || {}),
            master_id: String(master.id),
            auto_charge: enabled ? 'true' : 'false',
        },
        expand: ['invoice_settings.default_payment_method'],
    });

    return extractCardInfoFromCustomer(updated);
}

export async function removePartnerCard(
    supabase: SupabaseClient,
    master: MasterBillingRef,
    authUser?: User | null
): Promise<SavedCardInfo> {
    const customer = await findStripeCustomer(supabase, master, authUser, false);
    if (!customer) {
        return { ...EMPTY_CARD };
    }

    // Clear default payment method and disable auto-charge
    await stripe.customers.update(customer.id, {
        invoice_settings: {
            default_payment_method: '',
        },
        metadata: {
            ...(customer.metadata || {}),
            master_id: String(master.id),
            auto_charge: 'false',
        },
    });

    // Detach all stored cards from this customer
    const cards = await stripe.paymentMethods.list({
        customer: customer.id,
        type: 'card',
        limit: 20,
    });
    for (const pm of cards.data) {
        await stripe.paymentMethods.detach(pm.id).catch(err => {
            console.error('[stripe/partnerBilling] Failed to detach card:', pm.id, err);
        });
    }

    return {
        ...EMPTY_CARD,
        customerId: customer.id,
    };
}

/**
 * Plans how a partner fee will be settled:
 * 1) Uses available positive prepaid credits first.
 * 2) Charges any remaining amount to the partner's saved Stripe card (if connected & autoCharge active).
 */
export async function planPartnerPayment(
    supabase: SupabaseClient,
    master: MasterBillingRef,
    amountEur: number,
    authUser?: User | null
): Promise<PaymentPlan> {
    const totalEur = roundEur(amountEur);
    if (totalEur <= 0) {
        return {
            canPay: true,
            totalEur: 0,
            creditsToUse: 0,
            cardAmountToCharge: 0,
            card: null,
        };
    }

    const usableCredits = Math.max(0, roundEur(Number(master.credits) || 0));
    let creditsToUse = Math.min(usableCredits, totalEur);
    let cardAmountToCharge = roundEur(totalEur - creditsToUse);

    // Stripe requires a minimum of 0.50 EUR for card charges.
    // If remaining card charge would be under 0.50 EUR, shift slightly from credits so total stays exact.
    if (cardAmountToCharge > 0 && cardAmountToCharge < 0.50) {
        if (totalEur >= 0.50) {
            cardAmountToCharge = 0.50;
            creditsToUse = roundEur(totalEur - 0.50);
        } else {
            // Sub-50-cent total (rare edge case on tiny commission): settle via credits
            return {
                canPay: usableCredits >= totalEur,
                totalEur,
                creditsToUse: totalEur,
                cardAmountToCharge: 0,
                card: null,
            };
        }
    }

    if (cardAmountToCharge === 0) {
        return {
            canPay: true,
            totalEur,
            creditsToUse,
            cardAmountToCharge: 0,
            card: null,
        };
    }

    const card = await getPartnerCardInfo(supabase, master, authUser);

    if (!card.connected || !card.autoCharge || !card.customerId || !card.paymentMethodId) {
        const hint = card.connected && !card.autoCharge
            ? 'Die automatische Abbuchung Ihrer Karte ist pausiert. Aktivieren Sie diese unter „Abrechnung“ oder laden Sie Guthaben auf.'
            : 'Bitte laden Sie Ihr Guthaben auf oder hinterlegen Sie unter „Abrechnung“ eine Karte für die automatische Abbuchung.';
        return {
            canPay: false,
            totalEur,
            creditsToUse,
            cardAmountToCharge,
            card,
            errorCode: 'no_payment_method',
            error: `Nicht genügend Guthaben (${formatEurDe(usableCredits)}). Preis: ${formatEurDe(totalEur)}. ${hint}`,
        };
    }

    return {
        canPay: true,
        totalEur,
        creditsToUse,
        cardAmountToCharge,
        card,
    };
}

export function mapStripeChargeError(err: any): { error: string; errorCode: NonNullable<CardChargeResult['errorCode']> } {
    const code = err?.code || err?.raw?.code || '';
    const declineCode = err?.decline_code || err?.raw?.decline_code || '';

    if (code === 'authentication_required' || declineCode === 'authentication_required') {
        return {
            errorCode: 'authentication_required',
            error: 'Ihre Bank verlangt eine 3D-Secure-Freigabe. Bitte hinterlegen Sie Ihre Karte unter „Abrechnung“ erneut oder laden Sie Guthaben auf.',
        };
    }
    if (declineCode === 'insufficient_funds') {
        return {
            errorCode: 'insufficient_funds',
            error: 'Kartenzahlung abgelehnt (nicht genügend Deckung). Bitte nutzen Sie eine andere Karte oder laden Sie Guthaben auf.',
        };
    }
    if (code === 'expired_card' || declineCode === 'expired_card') {
        return {
            errorCode: 'expired_card',
            error: 'Ihre hinterlegte Karte ist abgelaufen. Bitte aktualisieren Sie Ihre Karte unter „Abrechnung“.',
        };
    }
    if (code === 'card_declined' || err?.type === 'StripeCardError') {
        return {
            errorCode: 'card_declined',
            error: 'Die automatische Abbuchung wurde von Ihrer Bank abgelehnt. Bitte prüfen Sie Ihre Karte unter „Abrechnung“ oder laden Sie Guthaben auf.',
        };
    }
    return {
        errorCode: 'stripe_error',
        error: 'Automatische Kartenzahlung fehlgeschlagen. Bitte prüfen Sie Ihre Karte unter „Abrechnung“ oder laden Sie Guthaben auf.',
    };
}

export async function chargePartnerCardOffSession(params: {
    card: SavedCardInfo;
    amountEur: number;
    description: string;
    receiptEmail?: string | null;
    metadata: Record<string, string>;
    idempotencyKey: string;
}): Promise<CardChargeResult> {
    const { card, amountEur, description, receiptEmail, metadata, idempotencyKey } = params;
    const amountCents = Math.round(amountEur * 100);

    if (!card.customerId || !card.paymentMethodId || amountCents < 50) {
        return {
            success: false,
            errorCode: 'stripe_error',
            error: 'Ungültige Zahlungsdaten für die automatische Abbuchung.',
        };
    }

    try {
        const pi = await stripe.paymentIntents.create(
            {
                amount: amountCents,
                currency: 'eur',
                customer: card.customerId,
                payment_method: card.paymentMethodId,
                off_session: true,
                confirm: true,
                description,
                ...(receiptEmail ? { receipt_email: receiptEmail } : {}),
                metadata,
            },
            { idempotencyKey }
        );

        if (pi.status === 'succeeded') {
            return {
                success: true,
                paymentIntentId: pi.id,
            };
        }

        if (pi.status === 'requires_action' || pi.status === 'requires_confirmation') {
            return {
                success: false,
                errorCode: 'authentication_required',
                error: 'Ihre Bank verlangt eine 3D-Secure-Freigabe. Bitte hinterlegen Sie Ihre Karte unter „Abrechnung“ erneut oder laden Sie Guthaben auf.',
            };
        }

        return {
            success: false,
            errorCode: 'card_declined',
            error: 'Die automatische Kartenzahlung konnte nicht abgeschlossen werden.',
        };
    } catch (err: any) {
        console.error('[stripe/partnerBilling] Off-session charge error:', err?.code || err?.message);
        const mapped = mapStripeChargeError(err);
        return {
            success: false,
            error: mapped.error,
            errorCode: mapped.errorCode,
        };
    }
}
