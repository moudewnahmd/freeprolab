
---
import '../../../styles/global.css';
import { env } from 'cloudflare:workers';

export const prerender = false;

let categories: { id: number; name: string }[] = [];

try {
  const result = await env.DB.prepare(
    'SELECT id, name FROM categories ORDER BY name ASC'
  ).all();

  categories = (result.results ?? []) as { id: number; name: string }[];
} catch (error) {
  console.error('Categories loading error:', error);
}
---

<!doctype html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Software Management | FreeProLab Admin</title>
</head>

<body class="min-h-screen bg-slate-950 text-slate-100">
  <div class="min-h-screen lg:flex">

    <!-- Sidebar -->
    <aside class="w-full border-b border-white/10 bg-slate-900 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
      <div class="flex items-center gap-3 border-b border-white/10 px-6 py-6">
        <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-lg font-black shadow-lg shadow-blue-500/20">
          F
        </div>
        <div>
          <div class="text-lg font-bold tracking-tight">FreeProLab</div>
          <div class="text-xs text-slate-400">Administration</div>
        </div>
      </div>

      <div class="px-4 py-5">
        <p class="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>

        <nav class="space-y-1">
          <a href="/deboo" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white">
            <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">⌂</span>
            Dashboard
          </a>

          <a href="/deboo/software" class="flex items-center gap-3 rounded-xl bg-blue-500/15 px-3 py-3 text-sm font-medium text-blue-300 ring-1 ring-blue-400/20">
            <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">▦</span>
            Software
            <span class="ml-auto h-2 w-2 rounded-full bg-blue-400"></span>
          </a>

          <a href="/deboo/categories" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white">
            <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">◈</span>
            Categories
          </a>

          <a href="/deboo/articles" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white">
            <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">▤</span>
            Articles
          </a>

          <a href="/deboo/settings" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white">
            <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">⚙</span>
            Settings
          </a>
        </nav>
      </div>

      <div class="mt-auto hidden p-4 lg:block">
        <div class="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/10 to-violet-500/10 p-4">
          <div class="mb-2 text-sm font-semibold text-white">FreeProLab CMS</div>
          <p class="text-xs leading-5 text-slate-400">
            Manage your software directory and editorial content.
          </p>
          <a href="/" target="_blank" class="mt-3 inline-block text-xs font-semibold text-blue-300 hover:text-blue-200">
            View website ↗
          </a>
        </div>
      </div>
    </aside>

    <!-- Main content -->
    <main class="min-w-0 flex-1 px-4 py-7 sm:px-7 lg:ml-64 lg:px-10">

      <header class="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-blue-400">
            Content management
          </p>
          <h1 class="mt-2 text-3xl font-bold tracking-tight">Software</h1>
          <p class="mt-2 text-sm text-slate-400">
            Manage your software directory and listings.
          </p>
        </div>

        <button id="add-software" class="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500">
          + Add software
        </button>
      </header>

      <!-- Statistics -->
      <section class="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p class="text-sm text-slate-400">Total software</p>
          <p id="stat-total" class="mt-3 text-3xl font-bold">—</p>
          <p class="mt-2 text-xs text-slate-500">All registered tools</p>
        </div>

        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p class="text-sm text-slate-400">Published</p>
          <p id="stat-published" class="mt-3 text-3xl font-bold text-emerald-400">—</p>
          <p class="mt-2 text-xs text-slate-500">Visible listings</p>
        </div>

        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p class="text-sm text-slate-400">Drafts</p>
          <p id="stat-drafts" class="mt-3 text-3xl font-bold text-amber-400">—</p>
          <p class="mt-2 text-xs text-slate-500">Unpublished listings</p>
        </div>

        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p class="text-sm text-slate-400">Featured</p>
          <p id="stat-featured" class="mt-3 text-3xl font-bold text-blue-400">—</p>
          <p class="mt-2 text-xs text-slate-500">Highlighted tools</p>
        </div>
      </section>

      <!-- List -->
      <section class="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 class="font-semibold">All software</h2>
            <p class="mt-1 text-xs text-slate-500">
              Search, filter and manage your tools.
            </p>
          </div>
          <button id="refresh-software" class="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800">
            ↻ Refresh
          </button>
        </div>

        <div class="grid gap-3 border-b border-slate-800 p-5 md:grid-cols-3">
          <input id="search-software" type="search" placeholder="Search software..." class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-blue-500" />

          <select id="filter-category" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option value={category.id}>{category.name}</option>
            ))}
          </select>

          <select id="filter-status" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500">
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="featured">Featured</option>
          </select>
        </div>

        <div id="loading" class="p-12 text-center text-sm text-slate-400">
          Loading software...
        </div>

        <div id="error-message" class="hidden m-5 rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-300"></div>

        <div class="overflow-x-auto">
          <table class="hidden w-full text-left text-sm" id="software-table">
            <thead class="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-4">Software</th>
                <th class="px-5 py-4">Category</th>
                <th class="px-5 py-4">Pricing</th>
                <th class="px-5 py-4">Rating</th>
                <th class="px-5 py-4">Status</th>
                <th class="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody id="software-list" class="divide-y divide-slate-800"></tbody>
          </table>
        </div>

        <div id="empty-state" class="hidden px-6 py-16 text-center">
          <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-2xl">◈</div>
          <h3 class="mt-4 font-semibold">No software found</h3>
          <p class="mt-2 text-sm text-slate-500">
            Add your first tool or change your search filters.
          </p>
          <button id="empty-add" class="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500">
            Add your first software
          </button>
        </div>

        <div class="border-t border-slate-800 px-5 py-4">
          <p id="result-count" class="text-xs text-slate-500">Loading...</p>
        </div>
      </section>

      <p class="mt-6 text-xs text-slate-600">
        FreeProLab Administration · Software Management
      </p>
    </main>
  </div>

  <!-- Add / Edit modal -->
  <div id="software-modal" class="fixed inset-0 z-50 hidden items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6" data-categories={JSON.stringify(categories)}>
    <div class="my-auto w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">

      <div class="flex items-center justify-between border-b border-slate-800 px-6 py-5">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-blue-400">Software management</p>
          <h2 id="modal-title" class="mt-1 text-xl font-bold">Add software</h2>
        </div>
        <button id="close-modal" type="button" class="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-white">✕</button>
      </div>

      <form id="software-form" class="space-y-6 p-6">
        <input type="hidden" name="id" id="software-id" />

        <div>
          <h3 class="mb-4 text-sm font-semibold text-slate-200">Basic information</h3>
          <div class="grid gap-4 sm:grid-cols-2">

            <label class="block sm:col-span-2">
              <span class="mb-2 block text-sm text-slate-300">Software name *</span>
              <input name="name" id="field-name" required maxlength="150" placeholder="e.g. Canva" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500" />
            </label>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Category</span>
              <select name="category_id" id="field-category" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500">
                <option value="">No category</option>
                {categories.map((category) => (
                  <option value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Pricing</span>
              <input name="pricing" id="field-pricing" placeholder="Free, Freemium, Paid..." class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500" />
            </label>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Rating</span>
              <input name="rating" id="field-rating" type="number" min="0" max="5" step="0.1" placeholder="e.g. 4.8" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500" />
            </label>

          </div>
        </div>

        <div class="border-t border-slate-800 pt-5">
          <h3 class="mb-4 text-sm font-semibold text-slate-200">Links and images</h3>
          <div class="grid gap-4 sm:grid-cols-2">

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Official URL</span>
              <input name="official_url" id="field-official" type="url" placeholder="https://example.com" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500" />
            </label>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Affiliate URL</span>
              <input name="affiliate_url" id="field-affiliate" type="url" placeholder="https://..." class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500" />
            </label>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Logo URL</span>
              <input name="logo_url" id="field-logo" type="url" placeholder="https://..." class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500" />
            </label>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Cover image URL</span>
              <input name="cover_image_url" id="field-cover" type="url" placeholder="https://..." class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500" />
            </label>

          </div>
        </div>

        <div class="border-t border-slate-800 pt-5">
          <h3 class="mb-4 text-sm font-semibold text-slate-200">Descriptions</h3>

          <label class="mb-4 block">
            <span class="mb-2 block text-sm text-slate-300">Short description</span>
            <textarea name="short_description" id="field-short" rows="2" maxlength="300" placeholder="A short introduction to this software..." class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"></textarea>
          </label>

          <label class="block">
            <span class="mb-2 block text-sm text-slate-300">Full description</span>
            <textarea name="description" id="field-description" rows="5" placeholder="Describe features, benefits and use cases..." class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"></textarea>
          </label>
        </div>

        <div class="border-t border-slate-800 pt-5">
          <div class="flex flex-wrap gap-6">
            <label class="flex items-center gap-3 text-sm text-slate-300">
              <input type="checkbox" name="is_published" id="field-published" class="h-4 w-4 accent-blue-500" />
              Publish software
            </label>

            <label id="featured-label" class="flex items-center gap-3 text-sm text-slate-300 transition-opacity">
              <input type="checkbox" name="is_featured" id="field-featured" class="h-4 w-4 accent-blue-500" />
              Featured software
            </label>
          </div>

          <p id="featured-help" class="mt-3 text-xs text-slate-500">
            Featured software appears in the homepage showcase. Publish the software first to enable this option.
          </p>
        </div>

        <div id="form-error" class="hidden rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-300"></div>

        <div class="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">
          <button id="cancel-modal" type="button" class="rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800">Cancel</button>
          <button id="save-software" type="submit" class="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500">Save software</button>
        </div>
      </form>
    </div>
  </div>

  <script>
    const modal = document.querySelector('#software-modal');
    const form = document.querySelector('#software-form');
    const list = document.querySelector('#software-list');
    const table = document.querySelector('#software-table');
    const loading = document.querySelector('#loading');
    const empty = document.querySelector('#empty-state');
    const errorBox = document.querySelector('#error-message');
    const formError = document.querySelector('#form-error');
    const saveButton = document.querySelector('#save-software');

    let softwareItems = [];

    const categories = JSON.parse(modal.dataset.categories || '[]');

    const fields = {
      id: document.querySelector('#software-id'),
      name: document.querySelector('#field-name'),
      category_id: document.querySelector('#field-category'),
      pricing: document.querySelector('#field-pricing'),
      rating: document.querySelector('#field-rating'),
      official_url: document.querySelector('#field-official'),
      affiliate_url: document.querySelector('#field-affiliate'),
      logo_url: document.querySelector('#field-logo'),
      cover_image_url: document.querySelector('#field-cover'),
      short_description: document.querySelector('#field-short'),
      description: document.querySelector('#field-description'),
      is_published: document.querySelector('#field-published'),
      is_featured: document.querySelector('#field-featured')
    };

    const featuredLabel = document.querySelector('#featured-label');
    const featuredHelp = document.querySelector('#featured-help');

    const searchInput = document.querySelector('#search-software');
    const categoryFilter = document.querySelector('#filter-category');
    const statusFilter = document.querySelector('#filter-status');

    function showError(message) {
      errorBox.textContent = message;
      errorBox.classList.remove('hidden');
    }

    function hideError() {
      errorBox.classList.add('hidden');
    }

    // Featured is available only when the software is published.
    function syncFeaturedState() {
      const isPublished = fields.is_published.checked;

      fields.is_featured.disabled = !isPublished;

      if (!isPublished) {
        fields.is_featured.checked = false;
      }

      featuredLabel.classList.toggle('opacity-40', !isPublished);
      featuredHelp.classList.toggle('hidden', isPublished);
    }

    function openModal(item = null) {
      form.reset();
      formError.classList.add('hidden');
      fields.id.value = '';

      document.querySelector('#modal-title').textContent =
        item ? 'Edit software' : 'Add software';

      if (item) {
        fields.id.value = item.id;
        fields.name.value = item.name || '';
        fields.category_id.value = item.category_id || '';
        fields.pricing.value = item.pricing || '';
        fields.rating.value = item.rating ?? '';
        fields.official_url.value = item.official_url || '';
        fields.affiliate_url.value = item.affiliate_url || '';
        fields.logo_url.value = item.logo_url || '';
        fields.cover_image_url.value = item.cover_image_url || '';
        fields.short_description.value = item.short_description || '';
        fields.description.value = item.description || '';

        fields.is_published.checked = Number(item.is_published) === 1;
        fields.is_featured.checked =
          Number(item.is_published) === 1 &&
          Number(item.is_featured) === 1;
      }

      syncFeaturedState();

      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.body.style.overflow = 'hidden';
      fields.name.focus();
    }

    function closeModal() {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.body.style.overflow = '';
    }

    function makeCell(value, className = '') {
      const cell = document.createElement('td');
      cell.className = `px-5 py-4 ${className}`;
      cell.textContent = value ?? '—';
      return cell;
    }

    function renderRows() {
      const query = searchInput.value.trim().toLowerCase();
      const selectedCategory = categoryFilter.value;
      const selectedStatus = statusFilter.value;

      const filtered = softwareItems.filter((item) => {
        const matchesQuery =
          !query ||
          (item.name || '').toLowerCase().includes(query) ||
          (item.slug || '').toLowerCase().includes(query);

        const matchesCategory =
          !selectedCategory ||
          String(item.category_id || '') === selectedCategory;

        const published = Number(item.is_published) === 1;
        const featured = published && Number(item.is_featured) === 1;

        const matchesStatus =
          !selectedStatus ||
          (selectedStatus === 'published' && published) ||
          (selectedStatus === 'draft' && !published) ||
          (selectedStatus === 'featured' && featured);

        return matchesQuery && matchesCategory && matchesStatus;
      });

      list.replaceChildren();

      filtered.forEach((item) => {
        const row = document.createElement('tr');
        row.className = 'transition hover:bg-slate-800/50';

        const nameCell = document.createElement('td');
        nameCell.className = 'px-5 py-4';

        const name = document.createElement('p');
        name.className = 'font-semibold text-white';
        name.textContent = item.name || 'Unnamed';

        const slug = document.createElement('p');
        slug.className = 'mt-1 text-xs text-slate-500';
        slug.textContent = `/${item.slug || ''}`;

        nameCell.append(name, slug);

        const statusCell = document.createElement('td');
        statusCell.className = 'px-5 py-4';

        const status = document.createElement('span');
        const published = Number(item.is_published) === 1;

        status.className = published
          ? 'rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400'
          : 'rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400';

        status.textContent = published ? 'Published' : 'Draft';

        statusCell.append(status);

        if (published && Number(item.is_featured) === 1) {
          const featured = document.createElement('span');
          featured.className = 'ml-2 text-xs text-blue-400';
          featured.textContent = '★ Featured';
          statusCell.append(featured);
        }

        const actions = document.createElement('td');
        actions.className = 'px-5 py-4 text-right whitespace-nowrap';

        const edit = document.createElement('button');
        edit.className = 'mr-3 text-xs font-semibold text-blue-400 hover:text-blue-300';
        edit.textContent = 'Edit';
        edit.addEventListener('click', () => openModal(item));

        const remove = document.createElement('button');
        remove.className = 'text-xs font-semibold text-red-400 hover:text-red-300';
        remove.textContent = 'Delete';
        remove.addEventListener('click', () => deleteSoftware(item));

        actions.append(edit, remove);

        row.append(
          nameCell,
          makeCell(item.category_name || 'Uncategorized', 'text-slate-400'),
          makeCell(item.pricing || '—', 'text-slate-400'),
          makeCell(item.rating ?? '—', 'text-slate-400'),
          statusCell,
          actions
        );

        list.append(row);
      });

      table.classList.toggle('hidden', filtered.length === 0);
      empty.classList.toggle('hidden', filtered.length !== 0);

      document.querySelector('#result-count').textContent =
        `Showing ${filtered.length} of ${softwareItems.length} software tools`;
    }

    function updateStats() {
      document.querySelector('#stat-total').textContent =
        softwareItems.length;

      document.querySelector('#stat-published').textContent =
        softwareItems.filter(item => Number(item.is_published) === 1).length;

      document.querySelector('#stat-drafts').textContent =
        softwareItems.filter(item => Number(item.is_published) !== 1).length;

      document.querySelector('#stat-featured').textContent =
        softwareItems.filter(
          item => Number(item.is_published) === 1 &&
                  Number(item.is_featured) === 1
        ).length;
    }

    async function loadSoftware() {
      loading.classList.remove('hidden');
      table.classList.add('hidden');
      empty.classList.add('hidden');
      hideError();

      try {
        const response = await fetch('/api/deboo/software', {
          credentials: 'same-origin'
        });

        if (response.status === 401) {
          window.location.href = '/deboo/login';
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Could not load software');
        }

        softwareItems = data.software || [];
        updateStats();
        renderRows();
      } catch (error) {
        showError(error.message || 'An error occurred while loading software.');
      } finally {
        loading.classList.add('hidden');
      }
    }

    async function deleteSoftware(item) {
      const confirmed = window.confirm(
        `Delete "${item.name}"? This action cannot be undone.`
      );

      if (!confirmed) return;

      try {
        const response = await fetch('/api/deboo/software', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id })
        });

        const data = await response.json();

        if (response.status === 401) {
          window.location.href = '/deboo/login';
          return;
        }

        if (!response.ok) {
          throw new Error(data.error || 'Could not delete software');
        }

        await loadSoftware();
      } catch (error) {
        window.alert(error.message || 'Delete failed.');
      }
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      formError.classList.add('hidden');
      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';

      const payload = {
        id: fields.id.value || undefined,
        name: fields.name.value.trim(),
        category_id: fields.category_id.value,
        pricing: fields.pricing.value.trim(),
        rating: fields.rating.value,
        official_url: fields.official_url.value.trim(),
        affiliate_url: fields.affiliate_url.value.trim(),
        logo_url: fields.logo_url.value.trim(),
        cover_image_url: fields.cover_image_url.value.trim(),
        short_description: fields.short_description.value.trim(),
        description: fields.description.value.trim(),
        is_published: fields.is_published.checked,
        is_featured:
          fields.is_published.checked && fields.is_featured.checked
      };

      try {
        const response = await fetch('/api/deboo/software', {
          method: payload.id ? 'PUT' : 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (response.status === 401) {
          window.location.href = '/deboo/login';
          return;
        }

        if (!response.ok) {
          throw new Error(data.error || 'Could not save software');
        }

        closeModal();
        await loadSoftware();
      } catch (error) {
        formError.textContent = error.message || 'Could not save software.';
        formError.classList.remove('hidden');
      } finally {
        saveButton.disabled = false;
        saveButton.textContent = 'Save software';
      }
    });

    document.querySelector('#add-software').addEventListener('click', () => openModal());
    document.querySelector('#empty-add').addEventListener('click', () => openModal());
    document.querySelector('#close-modal').addEventListener('click', closeModal);
    document.querySelector('#cancel-modal').addEventListener('click', closeModal);
    document.querySelector('#refresh-software').addEventListener('click', loadSoftware);

    fields.is_published.addEventListener('change', syncFeaturedState);

    searchInput.addEventListener('input', renderRows);
    categoryFilter.addEventListener('change', renderRows);
    statusFilter.addEventListener('change', renderRows);

    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !modal.classList.contains('hidden')) {
        closeModal();
      }
    });

    loadSoftware();
  </script>
</body>
</html>
