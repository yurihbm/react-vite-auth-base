import type { SelectOption } from "@lib/ui/components/option-list/types";
import type {
	CSSProperties,
	KeyboardEvent as ReactKeyboardEvent,
	RefObject,
} from "react";

import { useEffect, useRef, useState } from "react";

import { computeFloatingPosition } from "@lib/ui/utils/compute-floating-position";

export interface UseComboboxParams {
	/** The currently visible (filtered) options. */
	options: SelectOption[];
	/** Invoked when an option is chosen via mouse or keyboard. */
	onSelect: (option: SelectOption) => void;
	/** Close the dropdown after a selection (single-select behaviour). */
	closeOnSelect: boolean;
	disabled?: boolean;
	/** Clears the search query. Called on close. */
	onQueryReset: () => void;
}

export interface UseComboboxResult {
	open: boolean;
	activeIndex: number;
	triggerRef: RefObject<HTMLButtonElement | null>;
	panelRef: RefObject<HTMLDivElement | null>;
	panelStyle: CSSProperties;
	searchRef: RefObject<HTMLInputElement | null>;
	openDropdown: () => void;
	close: () => void;
	toggle: () => void;
	selectOption: (option: SelectOption) => void;
	/** Moves the keyboard highlight to the hovered option, ignoring disabled ones. */
	handleOptionHover: (index: number) => void;
	handleTriggerKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
	handleSearchKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void;
}

// The panel is portaled to document.body, so its position is computed from the
// trigger's viewport rect instead of relying on normal document flow.
function computePanelPosition(
	trigger: HTMLElement,
	panel: HTMLElement | null,
): CSSProperties {
	return computeFloatingPosition(trigger, panel, { matchTriggerWidth: true });
}

function findNextEnabled(
	options: SelectOption[],
	from: number,
	direction: 1 | -1,
): number {
	const count = options.length;
	if (count === 0) {
		return -1;
	}

	const start = from < 0 ? (direction === 1 ? -1 : count) : from;

	for (let step = 1; step <= count; step++) {
		const index = (start + direction * step + count * step) % count;

		if (!options[index]?.disabled) {
			return index;
		}
	}

	return from;
}

/**
 * Shared dropdown behaviour for `Select` and `MultiSelect`: open state,
 * keyboard navigation, click-outside dismissal, and focus management. Filtering
 * lives in `useFilteredOptions`; this hook only navigates the provided list.
 */
export function useCombobox({
	options,
	onSelect,
	closeOnSelect,
	disabled = false,
	onQueryReset,
}: UseComboboxParams): UseComboboxResult {
	const [open, setOpen] = useState(false);
	const [activeIndex, setActiveIndex] = useState(-1);
	const [optionCount, setOptionCount] = useState(options.length);
	const [panelStyle, setPanelStyle] = useState<CSSProperties>({});
	const triggerRef = useRef<HTMLButtonElement>(null);
	const panelRef = useRef<HTMLDivElement>(null);
	const searchRef = useRef<HTMLInputElement>(null);
	const onQueryResetRef = useRef(onQueryReset);

	useEffect(() => {
		onQueryResetRef.current = onQueryReset;
	}, [onQueryReset]);

	// Keep the active index within bounds as the filtered list changes. Adjusting
	// derived state during render is the recommended alternative to an effect.
	if (options.length !== optionCount) {
		setOptionCount(options.length);

		if (activeIndex >= options.length) {
			setActiveIndex(options.length > 0 ? options.length - 1 : -1);
		}
	}

	function close() {
		setOpen(false);
		setActiveIndex(-1);
		onQueryResetRef.current();

		// The search input unmounts with the panel, which would otherwise drop
		// focus to document.body, out of reach of ancestors (e.g. a Dialog).
		triggerRef.current?.focus();
	}

	function openDropdown() {
		if (disabled) {
			return;
		}

		// Initial estimate before the panel is in the DOM; refined by the effect below.
		if (triggerRef.current) {
			setPanelStyle(computePanelPosition(triggerRef.current, null));
		}

		setOpen(true);
		setActiveIndex(options.length > 0 ? 0 : -1);
	}

	function toggle() {
		if (open) {
			close();
		} else {
			openDropdown();
		}
	}

	function handleOptionHover(index: number) {
		if (options[index]?.disabled) {
			return;
		}

		setActiveIndex(index);
	}

	function selectOption(option: SelectOption) {
		if (option.disabled) {
			return;
		}

		onSelect(option);

		if (closeOnSelect) {
			close();
		}
	}

	// Focus the search field when the dropdown opens.
	useEffect(() => {
		if (open) {
			searchRef.current?.focus();
		}
	}, [open]);

	// Dismiss when clicking outside the combobox. The panel is portaled to
	// document.body, so it must be checked separately from the trigger.
	useEffect(() => {
		if (!open) {
			return;
		}

		function handlePointerDown(event: PointerEvent) {
			const target = event.target as Node;

			if (
				!triggerRef.current?.contains(target) &&
				!panelRef.current?.contains(target)
			) {
				setOpen(false);
				setActiveIndex(-1);
				onQueryResetRef.current();
			}
		}

		document.addEventListener("pointerdown", handlePointerDown);

		return () => {
			document.removeEventListener("pointerdown", handlePointerDown);
		};
	}, [open]);

	// Recompute the panel position once it renders (for accurate flipping, once
	// its real height is known) and keep it up-to-date on scroll or resize.
	useEffect(() => {
		if (!open) {
			return;
		}

		function recompute() {
			if (triggerRef.current) {
				setPanelStyle(
					computePanelPosition(triggerRef.current, panelRef.current),
				);
			}
		}

		recompute();
		window.addEventListener("scroll", recompute, true);
		window.addEventListener("resize", recompute);

		return () => {
			window.removeEventListener("scroll", recompute, true);
			window.removeEventListener("resize", recompute);
		};
	}, [open]);

	function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
		if (disabled) {
			return;
		}

		if (
			event.key === "ArrowDown" ||
			event.key === "Enter" ||
			event.key === " "
		) {
			event.preventDefault();
			openDropdown();
		}
	}

	function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
		switch (event.key) {
			case "ArrowDown":
				event.preventDefault();
				setActiveIndex((current) => findNextEnabled(options, current, 1));
				break;
			case "ArrowUp":
				event.preventDefault();
				setActiveIndex((current) => findNextEnabled(options, current, -1));
				break;
			case "Enter": {
				event.preventDefault();
				const option = options[activeIndex];
				if (option) {
					selectOption(option);
				}
				break;
			}
			case "Escape":
				event.preventDefault();
				// Keep the Escape from also closing an ancestor such as a Dialog.
				event.stopPropagation();
				close();
				break;
			case "Tab":
				close();
				break;
		}
	}

	return {
		open,
		activeIndex,
		triggerRef,
		panelRef,
		panelStyle,
		searchRef,
		openDropdown,
		close,
		toggle,
		selectOption,
		handleOptionHover,
		handleTriggerKeyDown,
		handleSearchKeyDown,
	};
}
