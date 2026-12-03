import type { PageServerLoad } from './$types';
import { loadStorefrontHomeData } from '#lib/server/storefront.ts';

export const load: PageServerLoad = async () => {
	return loadStorefrontHomeData();
};
