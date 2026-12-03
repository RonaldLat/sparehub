import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getBusinessBySlug } from '#lib/server/businessProfile.ts';
import { loadStorefrontHomeData } from '#lib/server/storefront.ts';

export const load: PageServerLoad = async ({ params }) => {
	const tenant = await getBusinessBySlug(params.slug);
	if (!tenant) {
		throw error(404, 'Business storefront not found');
	}

	const catalog = await loadStorefrontHomeData();
	return {
		tenant,
		...catalog
	};
};
