import { writable } from 'svelte/store'

export type ToastAction = { label: string; fn: () => void | Promise<void> }
export type Toast = { id: number; message: string; action?: ToastAction }

export const toasts = writable<Toast[]>([])

let counter = 0

export function showToast(
  message: string,
  action?: ToastAction,
  duration = 5000,
): number {
  const id = ++counter
  toasts.update((t) => [...t, { id, message, action }])
  setTimeout(() => toasts.update((t) => t.filter((x) => x.id !== id)), duration)
  return id
}

export function dismissToast(id: number) {
  toasts.update((t) => t.filter((x) => x.id !== id))
}
