import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	return {
		prefill: {
			name: locals.user?.name ?? '',
			email: locals.user?.email ?? '',
			partName: url.searchParams.get('part') ?? ''
		}
	};
};

export const actions: Actions = {
	default: async ({ request }) => {
		const formData = await request.formData();
		const customerName = String(formData.get('customerName') ?? '').trim();
		const contact = String(formData.get('contact') ?? '').trim();
		const vehicleMakeModel = String(formData.get('vehicleMakeModel') ?? '').trim();
		const vehicleYear = String(formData.get('vehicleYear') ?? '').trim();
		const partName = String(formData.get('partName') ?? '').trim();
		const oemOrSku = String(formData.get('oemOrSku') ?? '').trim();
		const conditionPreference = String(formData.get('conditionPreference') ?? 'any').trim();
		const urgency = String(formData.get('urgency') ?? 'standard').trim();
		const quantity = Math.max(1, Number.parseInt(String(formData.get('quantity') ?? '1'), 10) || 1);
		const notes = String(formData.get('notes') ?? '').trim();

		const values = {
			customerName,
			contact,
			vehicleMakeModel,
			vehicleYear,
			partName,
			oemOrSku,
			conditionPreference,
			urgency,
			quantity,
			notes
		};

		if (!customerName || !contact || !vehicleMakeModel || !partName) {
			return fail(400, {
				error: 'Please fill in your name, phone/email, vehicle make & model, and the part needed.',
				values
			});
		}

		const reference = `QT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
		const whatsappSummary = [
			`Hello! Quote Request (${reference})`,
			`Name: ${customerName}`,
			`Contact: ${contact}`,
			`Vehicle: ${vehicleMakeModel}${vehicleYear ? ` (${vehicleYear})` : ''}`,
			`Part: ${partName} × ${quantity}`,
			oemOrSku ? `OEM/SKU: ${oemOrSku}` : null,
			`Condition: ${conditionPreference} | Urgency: ${urgency}`,
			notes ? `Notes: ${notes}` : null
		]
			.filter(Boolean)
			.join('\n');

		console.info('[Quote Request]', { reference, ...values });

		return {
			success: true,
			reference,
			whatsappSummary,
			values
		};
	}
};
