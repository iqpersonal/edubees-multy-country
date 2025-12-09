import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async ({ requestLocale }) => {
    let locale = await requestLocale;

    if (!locale || !['en', 'ar'].includes(locale)) {
        locale = 'en';
    }

    try {
        let messages;
        if (locale === 'ar') {
            messages = (await import('../messages/ar.json')).default;
        } else {
            messages = (await import('../messages/en.json')).default;
        }

        return {
            locale,
            messages
        };
    } catch (error) {
        console.error(`FAILED to load messages for locale: ${locale}`, error);
        // Fallback to English if loading fails (to prevent 500)
        try {
            const defaultMessages = (await import(`../messages/en.json`)).default;
            return {
                locale,
                messages: defaultMessages
            };
        } catch (fallbackError) {
            console.error(`FAILED to load fallback messages`, fallbackError);
            return {
                locale,
                messages: {}
            };
        }
    }
});
