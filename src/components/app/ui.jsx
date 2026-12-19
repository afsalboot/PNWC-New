"use client";

/**
 * Public UI kit for the PNWC app. Import from "@/components/app/ui".
 *
 * - AppShell.jsx    page frame (sidebar, top bar, header, bottom nav)
 * - forms.jsx       fields, dropdown, buttons, async form
 * - CalendarPicker  date / date-range picker
 * - overlays.jsx    modal, confirmation dialog, action menus
 * - display.jsx     badges, cards, lists, detail layouts, skeletons
 * - Popover.jsx     anchored popover that becomes a bottom sheet on phones
 * - NativeShell     Capacitor glue (back button, status bar, offline banner)
 * - native.js       haptics and save-and-share helpers for the Android app
 */
export { AppLayout } from "./AppShell";
export { AsyncForm, ChoiceField, Dropdown, Field, FieldShell, FormAlert, LoadingButton, ReadOnlyField, StepperField, TextArea, UploadField } from "./forms";
export { CalendarPicker } from "./CalendarPicker";
export { ActionMenu, ConfirmationDialog, Modal, ModalFooter, RecordActions } from "./overlays";
export { DataPanel, DetailGrid, DetailPage, EmptyState, FilterBar, PageSkeleton, Pill, ProductList, SectionHeader, StatTile, Title, TransactionList } from "./display";
export { Popover, useBodyScrollLock, useIsMobile } from "./Popover";
export { NativeShell } from "./NativeShell";
export { hapticSuccess, hapticTap, isNativeApp, saveAndShareFile } from "./native";
