<script lang="ts">
  import { db, type NoteKind } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import { today } from '../lib/format'
  import PageHeader from '../lib/PageHeader.svelte'
  import { btn, input } from '../lib/ui'

  let kind = $state<NoteKind>('inbox')
  let capture = $state('')
  let query = $state('')

  const t = today()

  const notes = fromDexie(() => db.notes.toArray())

  const visible = $derived(() => {
    let list = ($notes ?? []).filter((n) => (kind === 'inbox' ? true : n.date === t))
    if (kind === 'inbox') list = list.filter((n) => n.kind === 'inbox')
    else list = list.filter((n) => n.kind === 'daily')
    const q = query.trim().toLowerCase()
    if (q) list = list.filter((n) => n.text.toLowerCase().includes(q))
    return list.sort((a, b) => {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1
      return b.updatedAt - a.updatedAt
    })
  })

  const openCount = $derived(visible().filter((n) => !n.done).length)

  function extractTags(text: string): string[] {
    return [...new Set((text.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((s) => s.slice(1).toLowerCase()))]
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

  async function remove(id?: number) {
    if (id === undefined) return
    await db.notes.delete(id)
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Enter') add()
  }
</script>

<PageHeader title="Notes" />

<!-- segmented control -->
<div class="mb-3 flex gap-1 rounded-xl bg-white/5 p-1">
  {#each ['inbox', 'daily'] as k (k)}
    <button
      class="flex-1 rounded-lg py-2 text-sm font-semibold transition {kind === k
        ? 'bg-[#7c9cff] text-[#0f1115]'
        : 'text-[#8a8f9c]'}"
      onclick={() => (kind = k as NoteKind)}
    >
      {k === 'inbox' ? '📥 Inbox' : `📆 Today`}
    </button>
  {/each}
</div>

<!-- capture -->
<div class="mb-3 flex gap-2">
  <input
    class={input}
    placeholder={kind === 'inbox' ? 'Quick capture anything…' : "Today's note…"}
    bind:value={capture}
    onkeydown={onKey}
  />
  <button
    class="shrink-0 rounded-xl bg-[#7c9cff] px-4 font-semibold text-[#0f1115] active:opacity-80"
    class:opacity-40={!capture.trim()}
    disabled={!capture.trim()}
    onclick={add}>Add</button
  >
</div>

<input class="{input} mb-3" placeholder="Search…" bind:value={query} />

{#if openCount > 0}
  <div class="mb-2 px-1 text-[12px] text-[#8a8f9c]">{openCount} open</div>
{/if}

<div class="space-y-2">
  {#each visible() as note (note.id)}
    <div
      class="flex items-start gap-3 rounded-2xl border border-white/8 bg-[#171a21] px-3 py-3 {note.done
        ? 'opacity-50'
        : ''}"
    >
      <button
        class="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border text-[13px] transition {note.done
          ? 'border-[#7fe0a7] bg-[#7fe0a7]/25 text-[#7fe0a7]'
          : 'border-white/20'}"
        onclick={() => toggleDone(note.id, note.done)}
        aria-label="Toggle done"
      >
        {note.done ? '✓' : ''}
      </button>
      <div class="min-w-0 flex-1">
        <div class="whitespace-pre-wrap break-words text-[14px] leading-snug {note.done ? 'line-through' : ''}">
          {note.text}
        </div>
        {#if note.tags.length > 0}
          <div class="mt-1.5 flex flex-wrap gap-1">
            {#each note.tags as tag (tag)}
              <span class="rounded-full bg-[#7c9cff]/12 px-2 py-0.5 text-[11px] text-[#7c9cff]">#{tag}</span>
            {/each}
          </div>
        {/if}
      </div>
      <button class="px-1 text-[#5c616e] active:text-red-400" aria-label="Delete note" onclick={() => remove(note.id)}
        >✕</button
      >
    </div>
  {/each}
</div>

{#if visible().length === 0}
  <div class="mt-8 text-center text-sm text-[#5c616e]">
    {kind === 'inbox' ? 'Inbox zero. Capture anything above.' : "Nothing for today yet."}
  </div>
{/if}
