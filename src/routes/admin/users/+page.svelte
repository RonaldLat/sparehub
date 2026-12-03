<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';

	let { data, form } = $props();
	let searchQuery = $state('');

	$effect(() => {
		searchQuery = data.query;
	});

	const roleBadgeClasses: Record<string, string> = {
		admin: 'bg-amber/15 text-amber-800 border-amber/30',
		staff: 'bg-blue-50 text-blue-700 border-blue-200',
		customer: 'bg-slate-100 text-slate-600 border-slate-200'
	};

	function pageHref(p: number) {
		const params = new URLSearchParams();
		if (data.query) params.set('q', data.query);
		if (p > 1) params.set('page', String(p));
		const qs = params.toString();
		return qs ? `/admin/users?${qs}` : '/admin/users';
	}

	function formatDate(d: Date | string | null) {
		if (!d) return '—';
		return new Date(d).toLocaleDateString('en-KE', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>Users & Roles — Admin — {data.business.name}</title>
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-10 sm:px-6">
		<div>
			<h1 class="text-3xl font-bold tracking-tight">Users & Roles</h1>
			<p class="mt-1 text-slate-400">
				Control access levels: <strong>Customer</strong> (storefront), <strong>Staff</strong> (orders & inventory), and <strong>Admin</strong> (full access).
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-3">
			<a href="/admin/business" class="btn-ghost py-2 text-sm">Business Profiles</a>
			<a href="/admin" class="btn-ghost py-2 text-sm">← Back to Admin</a>
		</div>
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	{#if form?.error}
		<div role="alert" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
			{form.error}
		</div>
	{/if}
	{#if form?.success}
		<div class="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
			{form.success}
		</div>
	{/if}

	<form method="GET" class="mb-6 flex flex-wrap items-center gap-3">
		<input
			type="search"
			name="q"
			bind:value={searchQuery}
			placeholder="Search by name, email, or phone..."
			aria-label="Search users"
			class="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm"
		/>
		<button type="submit" class="btn-primary py-2.5 text-sm">Search</button>
		{#if data.query}
			<a href="/admin/users" class="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
				Clear
			</a>
		{/if}
	</form>

	<div class="card overflow-x-auto">
		<table class="w-full min-w-[680px] text-left text-sm">
			<thead class="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
				<tr>
					<th class="px-4 py-3">User</th>
					<th class="px-4 py-3">Phone</th>
					<th class="px-4 py-3">Joined</th>
					<th class="px-4 py-3">Role</th>
					<th class="px-4 py-3 text-right">Change Role</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.users as u (u.id)}
					<tr class="hover:bg-slate-50/70">
						<td class="px-4 py-3">
							<div class="flex items-center gap-2">
								<span class="font-bold text-slate-900">{u.name || 'Unnamed user'}</span>
								{#if u.id === data.user?.id}
									<span class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">You</span>
								{/if}
								{#if u.isEnvAdmin}
									<span class="rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">ENV</span>
								{/if}
							</div>
							<div class="text-xs text-slate-500">{u.email ?? '—'}</div>
						</td>
						<td class="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
						<td class="px-4 py-3 text-xs text-slate-500">{formatDate(u.createdAt)}</td>
						<td class="px-4 py-3">
							<span class="rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase {roleBadgeClasses[u.effectiveRole] ?? roleBadgeClasses.customer}">
								{u.effectiveRole}
							</span>
						</td>
						<td class="px-4 py-3 text-right">
							<form method="POST" action="?/updateRole" use:enhance class="inline-flex items-center gap-2">
								<input type="hidden" name="userId" value={u.id} />
								<select
									name="role"
									value={u.effectiveRole}
									disabled={u.isEnvAdmin}
									aria-label="Role for {u.email}"
									class="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs disabled:opacity-50"
								>
									<option value="customer">Customer</option>
									<option value="staff">Staff</option>
									<option value="admin">Admin</option>
								</select>
								<button
									type="submit"
									disabled={u.isEnvAdmin}
									class="rounded-lg bg-navy-900 px-3 py-1 text-xs font-semibold text-white hover:bg-accent disabled:opacity-40"
								>
									Save
								</button>
							</form>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="5" class="px-4 py-10 text-center text-slate-500">No users found.</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	{#if data.pagination.totalPages > 1}
		<div class="mt-8">
			<Pagination.Root
				count={data.pagination.total}
				perPage={data.pagination.perPage}
				page={data.pagination.page}
				onPageChange={(nextPage) => goto(pageHref(nextPage))}
			>
				{#snippet children({ pages, currentPage, totalPages, setPage })}
					<Pagination.Content>
						<Pagination.Item>
							<Pagination.PrevButton
								disabled={currentPage <= 1}
								href={pageHref(Math.max(1, currentPage - 1))}
								onclick={(e) => {
									e.preventDefault();
									setPage(currentPage - 1);
								}}
							/>
						</Pagination.Item>

						{#each pages as p (p.key)}
							{#if p.type === 'ellipsis'}
								<Pagination.Item>
									<Pagination.Ellipsis />
								</Pagination.Item>
							{:else}
								<Pagination.Item>
									<Pagination.Link
										page={p.value}
										isActive={currentPage === p.value}
										href={pageHref(p.value)}
										onclick={(e) => {
											e.preventDefault();
											setPage(p.value);
										}}
									/>
								</Pagination.Item>
							{/if}
						{/each}

						<Pagination.Item>
							<Pagination.NextButton
								disabled={currentPage >= totalPages}
								href={pageHref(Math.min(totalPages, currentPage + 1))}
								onclick={(e) => {
									e.preventDefault();
									setPage(currentPage + 1);
								}}
							/>
						</Pagination.Item>
					</Pagination.Content>
				{/snippet}
			</Pagination.Root>
		</div>
	{/if}
</div>
