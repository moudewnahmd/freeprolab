
---
import '../../../styles/global.css';
  import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

let softwareOptions: { id: number; name: string }[] = [];

try {
  const result = await env.DB.prepare(
    'SELECT id, name FROM software ORDER BY name ASC'
  ).all();

  softwareOptions = (result.results ?? []) as {
    id: number;
    name: string;
  }[];
} catch (error) {
  console.error('Software options loading error:', error);
}

const articleTypes = [
  { value: 'get-pro', label: 'Get Pro' },
  { value: 'alternatives', label: 'Alternatives' },
  { value: 'compare', label: 'Compare' },
  { value: 'best-sites', label: 'Best Sites' },
  { value: 'guides', label: 'Guides' },
  { value: 'news', label: 'News' },
];
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Articles Management | FreeProLab Admin</title>
  </head>

  <body class="min-h-screen bg-slate-950 text-slate-100">
    <div class="min-h-screen lg:flex">

      <!-- Sidebar: same structure as Software -->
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

            <a href="/deboo/software" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white">
              <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">▦</span>
              Software
            </a>

            <a href="/deboo/categories" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white">
              <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">◈</span>
              Categories
            </a>

            <a href="/deboo/articles" class="flex items-center gap-3 rounded-xl bg-blue-500/15 px-3 py-3 text-sm font-medium text-blue-300 ring-1 ring-blue-400/20">
              <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-base">▤</span>
              Articles
              <span class="ml-auto h-2 w-2 rounded-full bg-blue-400"></span>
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
            <h1 class="mt-2 text-3xl font-bold tracking-tight">
              Articles
            </h1>
            <p class="mt-2 text-sm text-slate-400">
              Create, edit and optimize your articles for search engines.
            </p>
          </div>

          <button
            id="add-article"
            class="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500"
          >
            + Add article
          </button>
        </header>

        <!-- Statistics -->
        <section class="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p class="text-sm text-slate-400">Total articles</p>
            <p id="stat-total" class="mt-3 text-3xl font-bold">—</p>
            <p class="mt-2 text-xs text-slate-500">All registered articles</p>
          </div>

          <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p class="text-sm text-slate-400">Published</p>
            <p id="stat-published" class="mt-3 text-3xl font-bold text-emerald-400">—</p>
            <p class="mt-2 text-xs text-slate-500">Visible articles</p>
          </div>

          <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p class="text-sm text-slate-400">Drafts</p>
            <p id="stat-drafts" class="mt-3 text-3xl font-bold text-amber-400">—</p>
            <p class="mt-2 text-xs text-slate-500">Unpublished articles</p>
          </div>

          <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p class="text-sm text-slate-400">News</p>
            <p id="stat-news" class="mt-3 text-3xl font-bold text-blue-400">—</p>
            <p class="mt-2 text-xs text-slate-500">News articles</p>
          </div>

        </section>

        <!-- Article list -->
        <section class="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
            <div>
              <h2 class="font-semibold">All articles</h2>
              <p class="mt-1 text-xs text-slate-500">
                Search, filter and manage your editorial content.
              </p>
            </div>

            <button id="refresh-articles" class="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800">
              ↻ Refresh
            </button>
          </div>

          <div class="grid gap-3 border-b border-slate-800 p-5 md:grid-cols-3">
            <input
              id="search-articles"
              type="search"
              placeholder="Search articles..."
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-blue-500"
            />

            <select
              id="filter-type"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500"
            >
              <option value="">All types</option>
              {articleTypes.map((type) => (
                <option value={type.value}>{type.label}</option>
              ))}
            </select>

            <select
              id="filter-status"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500"
            >
              <option value="">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div id="loading" class="p-12 text-center text-sm text-slate-400">
            Loading articles...
          </div>

          <div id="error-message" class="hidden m-5 rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-300"></div>

          <div class="overflow-x-auto">
            <table class="hidden w-full min-w-[850px] text-left text-sm" id="articles-table">
              <thead class="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-5 py-4">Article</th>
                  <th class="px-5 py-4">Type</th>
                  <th class="px-5 py-4">Related software</th>
                  <th class="px-5 py-4">Status</th>
                  <th class="px-5 py-4">Date</th>
                  <th class="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody id="articles-list" class="divide-y divide-slate-800"></tbody>
            </table>
          </div>

          <div id="empty-state" class="hidden px-6 py-16 text-center">
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-2xl">
              ▤
            </div>
            <h3 class="mt-4 font-semibold">No articles found</h3>
            <p class="mt-2 text-sm text-slate-500">
              Create your first article or change your search filters.
            </p>
            <button id="empty-add" class="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500">
              Add your first article
            </button>
          </div>

          <div class="border-t border-slate-800 px-5 py-4">
            <p id="result-count" class="text-xs text-slate-500">
              Loading...
            </p>
          </div>
        </section>

        <p class="mt-6 text-xs text-slate-600">
          FreeProLab Administration · Article Management
        </p>
      </main>
    </div>

    <!-- Add / Edit modal -->
    <div
      id="article-modal"
      class="fixed inset-0 z-50 hidden items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6"
    >
      <div class="my-auto w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">

        <div class="flex items-center justify-between border-b border-slate-800 px-6 py-5">
          <div>
            <p class="text-xs font-bold uppercase tracking-wider text-blue-400">
              Article management
            </p>
            <h2 id="modal-title" class="mt-1 text-xl font-bold">
              Add article
            </h2>
          </div>

          <button id="close-modal" type="button" class="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-white">
            ✕
          </button>
        </div>

        <form id="article-form" class="space-y-6 p-6">

          <input type="hidden" id="article-id" />

          <!-- Basic information -->
          <div>
            <h3 class="mb-4 text-sm font-semibold text-slate-200">
              Basic information
            </h3>

            <div class="grid gap-4 sm:grid-cols-2">

              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm text-slate-300">Article title *</span>
                <input
                  id="field-title"
                  required
                  maxlength="250"
                  placeholder="e.g. Best Canva Alternatives in 2026"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </label>

              <label class="block">
                <span class="mb-2 block text-sm text-slate-300">Article type *</span>
                <select
                  id="field-type"
                  required
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="get-pro">Get Pro</option>
                  <option value="alternatives">Alternatives</option>
                  <option value="compare">Compare</option>
                  <option value="best-sites">Best Sites</option>
                  <option value="guides">Guides</option>
                  <option value="news">News</option>
                </select>
              </label>

              <label class="block">
                <span class="mb-2 block text-sm text-slate-300">Related software</span>
                <select
                  id="field-software"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">No related software</option>
                  {softwareOptions.map((software) => (
                    <option value={software.id}>{software.name}</option>
                  ))}
                </select>
              </label>

              <div class="sm:col-span-2">
                <label for="field-slug-preview" class="mb-2 block text-sm text-slate-300">
                  Automatic URL slug
                </label>
                <div class="flex items-center rounded-lg border border-slate-700 bg-slate-950 px-4 py-3">
                  <span class="mr-1 text-xs text-slate-500">/</span>
                  <span id="field-slug-preview" class="break-all text-sm text-blue-300">
                    article-slug
                  </span>
                </div>
                <p class="mt-2 text-xs text-slate-500">
                  Generated automatically from the article title when saved.
                </p>
              </div>

              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm text-slate-300">Excerpt</span>
                <textarea
                  id="field-excerpt"
                  rows="3"
                  maxlength="500"
                  placeholder="A short summary of the article..."
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
                ></textarea>
              </label>

            </div>
          </div>

          <!-- Content -->
          <div class="border-t border-slate-800 pt-5">
            <h3 class="mb-4 text-sm font-semibold text-slate-200">
              Article content
            </h3>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Full content</span>
              <textarea
                id="field-content"
                rows="14"
                placeholder="Write your article content here. You can use Markdown headings, lists, links and paragraphs."
                class="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm leading-7 outline-none focus:border-blue-500"
              ></textarea>
              <p class="mt-2 text-xs text-slate-500">
                You can write using Markdown syntax. A dedicated editor and preview can be added later.
              </p>
            </label>

            <label class="mt-4 block">
              <span class="mb-2 block text-sm text-slate-300">Cover image URL</span>
              <input
                id="field-cover"
                type="url"
                placeholder="https://example.com/image.webp"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </label>
          </div>

          <!-- SEO -->
          <div class="border-t border-slate-800 pt-5">
            <div class="mb-4">
              <h3 class="text-sm font-semibold text-slate-200">
                SEO settings
              </h3>
              <p class="mt-1 text-xs text-slate-500">
                Optimize how your article appears in search engine results.
              </p>
            </div>

            <label class="mb-4 block">
              <span class="mb-2 block text-sm text-slate-300">SEO title</span>
              <input
                id="field-seo-title"
                maxlength="250"
                placeholder="SEO title (optional)"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </label>

            <label class="block">
              <span class="mb-2 block text-sm text-slate-300">Meta description</span>
              <textarea
                id="field-meta-description"
                rows="3"
                maxlength="320"
                placeholder="Describe this page for search engine results..."
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
              ></textarea>
              <p class="mt-2 text-xs text-slate-500">
                Recommended: write a clear, useful description of around 150–160 characters.
              </p>
            </label>
          </div>

          <!-- Publishing -->
          <div class="flex flex-wrap gap-6 border-t border-slate-800 pt-5">
            <label class="flex items-center gap-3 text-sm text-slate-300">
              <input
                type="checkbox"
                id="field-published"
                class="h-4 w-4 accent-blue-500"
              />
              Publish article
            </label>
          </div>

          <div id="form-error" class="hidden rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-300"></div>

          <div class="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">
            <button id="cancel-modal" type="button" class="rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800">
              Cancel
            </button>

            <button id="save-article" type="submit" class="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500">
              Save article
            </button>
          </div>

        </form>
      </div>
    </div>

    <script>
      const modal = document.querySelector('#article-modal');
      const form = document.querySelector('#article-form');
      const list = document.querySelector('#articles-list');
      const table = document.querySelector('#articles-table');
      const loading = document.querySelector('#loading');
      const empty = document.querySelector('#empty-state');
      const errorBox = document.querySelector('#error-message');
      const formError = document.querySelector('#form-error');
      const saveButton = document.querySelector('#save-article');

      let articleItems = [];

      const fields = {
        id: document.querySelector('#article-id'),
        title: document.querySelector('#field-title'),
        type: document.querySelector('#field-type'),
        software_id: document.querySelector('#field-software'),
        excerpt: document.querySelector('#field-excerpt'),
        content: document.querySelector('#field-content'),
        cover_image_url: document.querySelector('#field-cover'),
        seo_title: document.querySelector('#field-seo-title'),
        meta_description: document.querySelector('#field-meta-description'),
        is_published: document.querySelector('#field-published'),
      };

      const searchInput = document.querySelector('#search-articles');
      const typeFilter = document.querySelector('#filter-type');
      const statusFilter = document.querySelector('#filter-status');

      const typeLabels = {
        'get-pro': 'Get Pro',
        alternatives: 'Alternatives',
        compare: 'Compare',
        'best-sites': 'Best Sites',
        guides: 'Guides',
        news: 'News',
      };

      function slugify(value) {
        return value
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'article';
      }

      function updateSlugPreview() {
        document.querySelector('#field-slug-preview').textContent =
          slugify(fields.title.value);
      }

      function showError(message) {
        errorBox.textContent = message;
        errorBox.classList.remove('hidden');
      }

      function hideError() {
        errorBox.classList.add('hidden');
      }

      function openModal(item = null) {
        form.reset();
        formError.classList.add('hidden');
        fields.id.value = '';

        document.querySelector('#modal-title').textContent =
          item ? 'Edit article' : 'Add article';

        if (item) {
          fields.id.value = item.id;
          fields.title.value = item.title || '';
          fields.type.value = item.type || 'guides';
          fields.software_id.value = item.software_id || '';
          fields.excerpt.value = item.excerpt || '';
          fields.content.value = item.content || '';
          fields.cover_image_url.value = item.cover_image_url || '';
          fields.seo_title.value = item.seo_title || '';
          fields.meta_description.value = item.meta_description || '';
          fields.is_published.checked = Number(item.is_published) === 1;
        }

        updateSlugPreview();

        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.body.style.overflow = 'hidden';
        fields.title.focus();
      }

      function closeModal() {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = '';
      }

      function makeCell(value, className = '') {
        const cell = document.createElement('td');
        cell.className = `px-5 py-4 ${className}`;
        cell.textContent = value || '—';
        return cell;
      }

      function formatDate(value) {
        if (!value) return '—';

        const date = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z');

        if (Number.isNaN(date.getTime())) return value;

        return date.toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      }

      function renderRows() {
        const query = searchInput.value.trim().toLowerCase();
        const selectedType = typeFilter.value;
        const selectedStatus = statusFilter.value;

        const filtered = articleItems.filter(item => {
          const matchesQuery =
            !query ||
            (item.title || '').toLowerCase().includes(query) ||
            (item.slug || '').toLowerCase().includes(query) ||
            (item.excerpt || '').toLowerCase().includes(query);

          const matchesType =
            !selectedType || item.type === selectedType;

          const published = Number(item.is_published) === 1;

          const matchesStatus =
            !selectedStatus ||
            (selectedStatus === 'published' && published) ||
            (selectedStatus === 'draft' && !published);

          return matchesQuery && matchesType && matchesStatus;
        });

        list.replaceChildren();

        filtered.forEach(item => {
          const row = document.createElement('tr');
          row.className = 'transition hover:bg-slate-800/50';

          const titleCell = document.createElement('td');
          titleCell.className = 'px-5 py-4';

          const title = document.createElement('p');
          title.className = 'max-w-xs truncate font-semibold text-white';
          title.textContent = item.title || 'Untitled article';

          const slug = document.createElement('p');
          slug.className = 'mt-1 max-w-xs truncate text-xs text-slate-500';
          slug.textContent = `/${item.slug || ''}`;

          titleCell.append(title, slug);

          const typeCell = document.createElement('td');
          typeCell.className = 'px-5 py-4';

          const typeBadge = document.createElement('span');
          typeBadge.className = 'rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300';
          typeBadge.textContent = typeLabels[item.type] || item.type || '—';
          typeCell.append(typeBadge);

          const softwareCell = makeCell(
            item.software_name || '—',
            'text-slate-400'
          );

          const statusCell = document.createElement('td');
          statusCell.className = 'px-5 py-4';

          const status = document.createElement('span');
          const published = Number(item.is_published) === 1;

          status.className = published
            ? 'rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400'
            : 'rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400';

          status.textContent = published ? 'Published' : 'Draft';
          statusCell.append(status);

          const dateCell = makeCell(
            formatDate(item.published_at || item.created_at),
            'whitespace-nowrap text-slate-400'
          );

          const actionsCell = document.createElement('td');
          actionsCell.className = 'px-5 py-4 text-right whitespace-nowrap';

          const edit = document.createElement('button');
          edit.className = 'mr-3 text-xs font-semibold text-blue-400 hover:text-blue-300';
          edit.textContent = 'Edit';
          edit.addEventListener('click', () => openModal(item));

          const remove = document.createElement('button');
          remove.className = 'text-xs font-semibold text-red-400 hover:text-red-300';
          remove.textContent = 'Delete';
          remove.addEventListener('click', () => deleteArticle(item));

          actionsCell.append(edit, remove);

          row.append(
            titleCell,
            typeCell,
            softwareCell,
            statusCell,
            dateCell,
            actionsCell
          );

          list.append(row);
        });

        table.classList.toggle('hidden', filtered.length === 0);
        empty.classList.toggle('hidden', filtered.length !== 0);

        document.querySelector('#result-count').textContent =
          `Showing ${filtered.length} of ${articleItems.length} articles`;
      }

      function updateStats() {
        document.querySelector('#stat-total').textContent =
          articleItems.length;

        document.querySelector('#stat-published').textContent =
          articleItems.filter(item => Number(item.is_published) === 1).length;

        document.querySelector('#stat-drafts').textContent =
          articleItems.filter(item => Number(item.is_published) !== 1).length;

        document.querySelector('#stat-news').textContent =
          articleItems.filter(item => item.type === 'news').length;
      }

      async function loadArticles() {
        loading.classList.remove('hidden');
        table.classList.add('hidden');
        empty.classList.add('hidden');
        hideError();

        try {
          const response = await fetch('/api/deboo/articles', {
            credentials: 'same-origin',
            cache: 'no-store',
          });

          if (response.status === 401) {
            window.location.href = '/deboo/login';
            return;
          }

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || 'Could not load articles.');
          }

          articleItems = data.articles || [];
          updateStats();
          renderRows();
        } catch (error) {
          showError(error.message || 'An error occurred while loading articles.');
        } finally {
          loading.classList.add('hidden');
        }
      }

      async function deleteArticle(item) {
        const confirmed = window.confirm(
          `Delete "${item.title}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
          const response = await fetch('/api/deboo/articles', {
            method: 'DELETE',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: item.id }),
          });

          const data = await response.json();

          if (response.status === 401) {
            window.location.href = '/deboo/login';
            return;
          }

          if (!response.ok) {
            throw new Error(data.error || 'Could not delete article.');
          }

          await loadArticles();
        } catch (error) {
          window.alert(error.message || 'Delete failed.');
        }
      }

      form.addEventListener('submit', async event => {
        event.preventDefault();

        formError.classList.add('hidden');
        saveButton.disabled = true;
        saveButton.textContent = 'Saving...';

        const payload = {
          id: fields.id.value || undefined,
          title: fields.title.value.trim(),
          type: fields.type.value,
          software_id: fields.software_id.value,
          excerpt: fields.excerpt.value.trim(),
          content: fields.content.value,
          cover_image_url: fields.cover_image_url.value.trim(),
          seo_title: fields.seo_title.value.trim(),
          meta_description: fields.meta_description.value.trim(),
          is_published: fields.is_published.checked,
        };

        try {
          const response = await fetch('/api/deboo/articles', {
            method: payload.id ? 'PUT' : 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

          const data = await response.json();

          if (response.status === 401) {
            window.location.href = '/deboo/login';
            return;
          }

          if (!response.ok) {
            throw new Error(data.error || 'Could not save article.');
          }

          closeModal();
          await loadArticles();
        } catch (error) {
          formError.textContent = error.message || 'Could not save article.';
          formError.classList.remove('hidden');
        } finally {
          saveButton.disabled = false;
          saveButton.textContent = 'Save article';
        }
      });

      document.querySelector('#add-article')
        .addEventListener('click', () => openModal());

      document.querySelector('#empty-add')
        .addEventListener('click', () => openModal());

      document.querySelector('#close-modal')
        .addEventListener('click', closeModal);

      document.querySelector('#cancel-modal')
        .addEventListener('click', closeModal);

      document.querySelector('#refresh-articles')
        .addEventListener('click', loadArticles);

      fields.title.addEventListener('input', updateSlugPreview);

      searchInput.addEventListener('input', renderRows);
      typeFilter.addEventListener('change', renderRows);
      statusFilter.addEventListener('change', renderRows);

      modal.addEventListener('click', event => {
        if (event.target === modal) closeModal();
      });

      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !modal.classList.contains('hidden')) {
          closeModal();
        }
      });

      loadArticles();
    </script>
  </body>
</html>
