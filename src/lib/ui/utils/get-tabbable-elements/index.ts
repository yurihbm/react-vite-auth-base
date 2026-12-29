const TABBABLE_SELECTOR = [
	"a[href]",
	"area[href]",
	"button",
	"input:not([type='hidden'])",
	"select",
	"textarea",
	"summary",
	"audio[controls]",
	"video[controls]",
	"[contenteditable]:not([contenteditable='false'])",
	"[tabindex]",
].join(",");

function isDisabled(element: HTMLElement) {
	return element.matches(":disabled");
}

function isVisible(element: HTMLElement) {
	if (element.closest("[hidden]")) {
		return false;
	}

	// `visibility` is inherited but a descendant can override it, so read the
	// element's own computed value instead of `visibilityProperty`.
	if (getComputedStyle(element).visibility === "hidden") {
		return false;
	}

	if (typeof element.checkVisibility === "function") {
		return element.checkVisibility();
	}

	for (
		let current: HTMLElement | null = element;
		current;
		current = current.parentElement
	) {
		if (getComputedStyle(current).display === "none") {
			return false;
		}
	}

	return true;
}

function isTabbable(element: HTMLElement) {
	const tabIndex = element.getAttribute("tabindex");

	if (tabIndex !== null && Number(tabIndex) < 0) {
		return false;
	}

	return (
		!isDisabled(element) && !element.closest("[inert]") && isVisible(element)
	);
}

function isRadio(element: HTMLElement): element is HTMLInputElement {
	return element instanceof HTMLInputElement && element.type === "radio";
}

/** Keeps a single radio per form and name: the checked one, else the first. */
function collapseRadioGroups(elements: HTMLElement[]) {
	const groups = new Map<HTMLFormElement | null, Map<string, HTMLElement>>();

	for (const element of elements) {
		if (!isRadio(element) || !element.name) {
			continue;
		}

		const group = groups.get(element.form) ?? new Map<string, HTMLElement>();
		const current = group.get(element.name) as HTMLInputElement | undefined;

		if (!current || (element.checked && !current.checked)) {
			group.set(element.name, element);
		}

		groups.set(element.form, group);
	}

	return elements.filter(
		(element) =>
			!isRadio(element) ||
			!element.name ||
			groups.get(element.form)?.get(element.name) === element,
	);
}

/**
 * Returns the elements inside `root` that the Tab key can reach, in DOM order.
 * Skips disabled, non-rendered (`display: none`, `hidden`, `visibility:
 * hidden`) and `inert` elements and negative `tabindex`, and keeps a single
 * radio per group (the checked one, else the first).
 *
 * Positive `tabindex` ordering and shadow DOM are not supported.
 */
export function getTabbableElements(root: HTMLElement): HTMLElement[] {
	const candidates = Array.from(
		root.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR),
	).filter(isTabbable);

	return collapseRadioGroups(candidates);
}
