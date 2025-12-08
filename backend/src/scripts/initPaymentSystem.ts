/**
 * Database Initialization Script
 * Run this to set up initial payment configuration for tutors
 * 
 * Usage: npx ts-node src/scripts/initPaymentSystem.ts
 */

import { firebaseAdmin } from '../config/firebase';

const db = firebaseAdmin.firestore();

async function initializePaymentSystem() {
    console.log('🚀 Initializing Payment System...\n');

    try {
        // 1. Create default payment configuration document
        const configRef = db.collection('config').doc('payment');
        await configRef.set({
            platformCommission: 20,
            minimumPayoutAmount: {
                'SAR': 100,
                'AED': 100,
                'USD': 20
            },
            bankTransferFees: {
                'local': 0,
                'domestic': 5,
                'international': 25
            },
            taxRates: {
                'SA': 0,
                'AE': 5,
                'KW': 0,
                'QA': 0,
                'BH': 0,
                'OM': 0
            },
            payoutFrequencies: {
                'manual': null,
                'weekly': 'friday',
                'monthly': 'last_day'
            },
            supportedCurrencies: ['SAR', 'AED', 'USD', 'KWD', 'QAR', 'BHD', 'OMR'],
            supportedCountries: ['SA', 'AE', 'KW', 'QA', 'BH', 'OM'],
            updatedAt: new Date().toISOString()
        });

        console.log('✅ Payment configuration created');

        // 2. Update all existing tutors with default payment details
        const tutorsSnapshot = await db.collection('users')
            .where('role', '==', 'tutor')
            .get();

        let updatedCount = 0;
        for (const tutorDoc of tutorsSnapshot.docs) {
            const tutorData = tutorDoc.data();

            // Only update if payment details don't exist
            if (!tutorData.paymentDetails) {
                await db.collection('users').doc(tutorDoc.id).update({
                    paymentDetails: {
                        commissionRate: 20,
                        taxRate: 0,
                        minimumPayoutAmount: 100,
                        payoutFrequency: 'manual',
                        autoPayoutEnabled: false,
                        totalEarnings: 0,
                        totalPaidOut: 0,
                        pendingBalance: 0
                    }
                });
                updatedCount++;
            }
        }

        console.log(`✅ Updated ${updatedCount} tutor profiles with payment details`);

        // 3. Create indexes for better query performance
        console.log('\n📊 Creating database indexes...');
        console.log(
            'Please manually create the following indexes in Firebase Console:'
        );
        console.log('\n1. paymentTransactions collection:');
        console.log('   - Fields: tutorId (Asc), createdAt (Desc)');
        console.log('   - Fields: status (Asc), requestedAt (Desc)');

        console.log('\n2. tutorPayouts collection:');
        console.log('   - Fields: tutorId (Asc), requestedAt (Desc)');
        console.log('   - Fields: status (Asc), requestedAt (Desc)');

        console.log('\n3. platformCommissions collection:');
        console.log('   - Fields: date (Asc)');
        console.log('   - Fields: date (Desc)');

        console.log('\n✅ Payment system initialization complete!\n');
        console.log('📝 Next steps:');
        console.log('1. Create indexes in Firebase Console');
        console.log('2. Deploy security rules from firestore.payment-rules.txt');
        console.log('3. Configure payment gateway webhooks');
        console.log('4. Test payment flow with demo transactions\n');

    } catch (error) {
        console.error('❌ Initialization failed:', error);
        process.exit(1);
    }
}

initializePaymentSystem().then(() => {
    process.exit(0);
});
