<script lang="ts">
  import { flip } from 'svelte/animate'
  import { db, type NoteKind } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import { today as todayStore } from '../lib/today'
  import { today as todayFn } from '../lib/format'
  import PageHeader from '../lib/PageHeader.svelte'
  import BottomSheet from '../lib/BottomSheet.svelte'
  import AppIcon from '../lib/AppIcon.svelte'
  import { btn, input } from '../lib/ui'
  import { showToast } from '../lib/toast'
  import { openNewNote } from '../lib/nav'

  let kind = $state<NoteKind>('inbox')
  let capture = $state('')
  let query = $state('')
  let tagFilter = $state('')
  let captureInput = $state<HTMLInputElement>()

  let editOpen = $state(false)
  let editingId = $state<number | null>(null)
  let editText = $state('')
  let editKind = $state<NoteKind>('inbox')
  let editDone = $state(false)

  const t = $derived($todayStore)

  const notes = fromDexie(() => db.notes.toArray())

  const visible = $derived.by(() => {
    let list = ($notes ?? []).filter((n) => (kind === 'inbox' ? true : n.date === t))
    if (kind === 'inbox') list = list.filter((n) => n.kind === 'inbox')
    else list = list.filter((n) => n.kind === 'daily')
    const q = query.trim().toLowerCase()
    if (q) list = list.filter((n) => n.text.toLowerCase().includes(q))
    if (tagFilter) list = list.filter((n) => n.tags.includes(tagFilter))
    return list.sort((a, b) => {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1
      return b.updatedAt - a.updatedAt
    })
  })

  const openCount = $derived(visible.filter((n) => !n.done).length)

  const allTags = $derived.by(() => {
    const s = new Set<string>()
    for (const n of $notes ?? []) for (const t of n.tags) s.add(t)
    return [...s].sort()
  })

  $effect(() => {
    if ($openNewNote) {
      captureInput?.focus()
      openNewNote.set(false)
    }
  })

  function extractTags(text: string): string[] {
    return [...new Set((text.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((s) => s.slice(1).toLowerCase()))]
  }

  function noteTitle(text: string): string {
    const first = text.split('\n')[0].trim()
    return first.length > 60 ? first.slice(0, 60) + '…' : first || 'Untitled'
  }

  function notePreview(text: string): string {
    const lines = text.split('\n').slice(1).join(' ').trim()
    return lines.length > 120 ? lines.slice(0, 120) + '…' : lines
  }

  async function add() {
    const text = capture.trim()
    if (!text) return
    await db.notes.add({
      kind,
      text,
      tags: extractTags(text),
      date: kind === 'daily' ? t : t,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    capture = ''
  }

  async function toggleDone(id?: number, done?: boolean) {
    if (id === undefined) return
    await db.notes.update(id, { done: !done, updatedAt: Date.now() })
  }

  function openEdit(note: (typeof $notes)[number]) {
    editingId = note.id ?? null
    editText = note.text
    editKind = note.kind
    editDone = !!note.done
    editOpen = true
  }

  async function saveEdit() {
    if (editingId === null || !editText.trim()) return
    const existing = await db.notes.get(editingId)
    await db.notes.update(editingId, {
      text: editText.trim(),
      kind: editKind,
      tags: extractTags(editText),
      done: editDone,
      date: editKind === 'daily' ? todayFn() : (existing?.date ?? todayFn()),
      updatedAt: Date.now(),
    })
    editOpen = false
  }

  async function deleteNote() {
    if (editingId !== null) {
      const note = await db.notes.get(editingId)
      await db.notes.delete(editingId)
      editOpen = false
      if (note) {
        showToast('Note deleted', {
          label: 'Undo',
          fn: async () => {
            await db.notes.put(note)
          },
        })
      }
    }
  }

  $effect(() => {
    if (!editOpen) {
      editingId = null
      editText = ''
      editKind = 'inbox'
      editDone = false
    }
  })

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Enter') add()
  }
</script>

<PageHeader title="Notes" />

<!-- segmented control -->
<div class="relative mb-3 grid grid-cols-2 rounded-2xl bg-white/[0.04] p-1">
  <div
    class="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-[#7c9cff] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
    style="transform: translateX({kind === 'inbox' ? 0 : 100}%)"
  ></div>
  {#each ['inbox', 'daily'] as k (k)}
    <button
      class="pressable relative z-10 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-semibold {kind ===
      k
        ? 'text-[#0b0d12]'
        : 'text-[#8b91a1]'}"
      onclick={() => (kind = k as NoteKind)}
    >
      <AppIcon name={k === 'inbox' ? 'inbox' : 'calendar'} size={15} />
      {k === 'inbox' ? 'Inbox' : 'Today'}
    </button>
  {/each}
</div>

<!-- capture -->
<div class="mb-2.5 flex gap-2">
  <input
    class={input}
    placeholder={kind === 'inbox' ? 'Capture anything…' : "Today's note…"}
    bind:value={capture}
    onkeydown={onKey}
  />
  <button
    class="pressable grid w-12 shrink-0 place-items-center rounded-2xl bg-[#7c9cff] text-[#0b0d12]"
    class:opacity-40={!capture.trim()}
    disabled={!capture.trim()}
    onclick={add}
    aria-label="Add note"
  >
    <AppIcon name="plus" size={20} strokeWidth={2.4} />
  </button>
</div>

<div class="relative mb-3">
  <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5c6272]">
    <AppIcon name="search" size={16} />
  </span>
  <input class="{input} pl-10" placeholder="Search notes" bind:value={query} />
</div>

{#if allTags.length > 0}
  <div class="mb-3 flex flex-wrap gap-1.5">
    {#each allTags as tag (tag)}
      <button
        class="pressable rounded-full px-2.5 py-1 text-[11px] {tagFilter === tag
          ? 'bg-[#7c9cff] text-[#0b0d12]'
          : 'bg-white/5 text-[#7c9cff]'}"
        onclick={() => (tagFilter = tagFilter === tag ? '' : tag)}
      >
        #{tag}
      </button>
    {/each}
    {#if tagFilter}
      <button class="pressable text-[11px] text-[#8b91a1]" onclick={() => (tagFilter = '')}>Clear</button>
    {/if}
  </div>
{/if}

{#if visible.length > 0}
  <div class="mb-2 px-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#8b91a1]">
    {visible.length} {visible.length === 1 ? 'note' : 'notes'}
  </div>
{/if}

<div class="space-y-2">
  {#each visible as note (note.id)}
    <div
      animate:flip={{ duration: 250 }}
      class="card px-4 py-3.5 transition-opacity duration-300 {note.done ? 'opacity-60' : ''}"
    >
      <div
        class="block w-full cursor-pointer text-left"
        role="button"
        tabindex="0"
        onclick={() => openEdit(note)}
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') openEdit(note)
        }}
      >
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div
              class="truncate text-[15px] font-semibold leading-tight {note.done
                ? 'line-through text-[#8b91a1]'
                : ''}"
            >
              {noteTitle(note.text)}
            </div>
            {#if notePreview(note.text)}
              <div class="mt-1 line-clamp-2 text-[13px] leading-snug text-[#8b91a1]">
                {notePreview(note.text)}
              </div>
            {/if}
          </div>
          <button
            class="pressable mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full {note.done
              ? 'text-[#7fe0a7]'
              : 'text-[#3d414b]'}"
            onclick={(e) => {
              e.stopPropagation()
              toggleDone(note.id, note.done)
            }}
            aria-label="Toggle done"
          >
            <AppIcon name={note.done ? 'check-circle' : 'circle'} size={16} />
          </button>
        </div>
        {#if note.tags.length > 0}
          <div class="mt-2 flex flex-wrap gap-1">
            {#each note.tags as tag (tag)}
              <span class="rounded-full bg-[#7c9cff]/10 px-2 py-0.5 text-[10px] text-[#7c9cff]">#{tag}</span>
            {/each}
          </div>
        {/if}
        <div class="mt-2 text-[10px] text-[#5c6272]">
          {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </div>
      </div>
    </div>
  {/each}
</div>

<BottomSheet bind:open={editOpen} title="Edit note">
  <input class={input} bind:value={editText} placeholder="Note text" />
  <div class="mt-3 flex gap-1 rounded-xl bg-white/5 p-1">
    {#each ['inbox', 'daily'] as k (k)}
      <button
        class="pressable flex-1 rounded-lg py-2 text-sm font-semibold {editKind === k
          ? 'bg-[#7c9cff] text-[#0b0d12]'
          : 'text-[#8b91a1]'}"
        onclick={() => (editKind = k as NoteKind)}>{k === 'inbox' ? 'Inbox' : 'Today'}</button
      >
    {/each}
  </div>
  <label class="mt-3 flex items-center justify-between text-[14px]">
    <span>Done</span>
    <input type="checkbox" bind:checked={editDone} class="h-5 w-5 accent-[#7c9cff]" />
  </label>
  <button class="{btn.primary} mt-4" onclick={saveEdit}>Save</button>
  <button
    class="pressable mt-2 w-full rounded-2xl border border-[#ff8f8f]/30 bg-[#ff8f8f]/10 py-3 text-[14px] font-medium text-[#ff8f8f]"
    onclick={deleteNote}>Delete note</button
  >
</BottomSheet>

{#if visible.length === 0}
  <div class="mt-10 flex flex-col items-center text-center">
    <span class="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/5 text-[#5c6272]">
      <AppIcon name={kind === 'inbox' ? 'inbox' : 'calendar'} size={22} />
    </span>
    <div class="text-[13px] leading-relaxed text-[#5c6272]">
      {kind === 'inbox' ? 'Inbox zero. Capture anything above.' : 'Nothing for today yet.'}
    </div>
  </div>
{/if}
