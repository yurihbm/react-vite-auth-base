import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Dialog } from ".";

describe("Dialog", () => {
	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	test("does not render anything when closed", () => {
		render(
			<Dialog open={false} onClose={() => {}} title="Hidden">
				Body
			</Dialog>,
		);

		expect(document.querySelector('[role="dialog"]')).toBeNull();
	});

	test("renders title, description, and body with aria wiring when open", () => {
		const { getByRole, getByText } = render(
			<Dialog
				open
				onClose={() => {}}
				title="Confirm"
				description="Please confirm"
			>
				Dialog body
			</Dialog>,
		);

		const dialog = getByRole("dialog");

		expect(dialog.getAttribute("aria-modal")).toBe("true");
		expect(dialog.getAttribute("aria-labelledby")).not.toBeNull();
		expect(dialog.getAttribute("aria-describedby")).not.toBeNull();
		expect(getByText("Confirm")).not.toBeNull();
		expect(getByText("Dialog body")).not.toBeNull();
	});

	test("calls onClose when Escape is pressed", () => {
		const onClose = vi.fn();

		const { getByRole } = render(
			<Dialog open onClose={onClose} title="Esc">
				Body
			</Dialog>,
		);

		fireEvent.keyDown(getByRole("dialog"), { key: "Escape" });

		expect(onClose).toHaveBeenCalledTimes(1);
	});

	test("calls onClose when the backdrop is clicked", () => {
		const onClose = vi.fn();

		const { getByRole } = render(
			<Dialog open onClose={onClose} title="Backdrop">
				Body
			</Dialog>,
		);

		const overlay = getByRole("dialog").parentElement as HTMLElement;
		fireEvent.click(overlay);

		expect(onClose).toHaveBeenCalledTimes(1);
	});

	test("does not close on backdrop click when closeOnBackdrop is false", () => {
		const onClose = vi.fn();

		const { getByRole } = render(
			<Dialog closeOnBackdrop={false} open onClose={onClose} title="Locked">
				Body
			</Dialog>,
		);

		fireEvent.click(getByRole("dialog").parentElement as HTMLElement);

		expect(onClose).not.toHaveBeenCalled();
	});

	test("calls onClose when the close button is clicked", () => {
		const onClose = vi.fn();

		const { getByLabelText } = render(
			<Dialog open onClose={onClose} title="Closable">
				Body
			</Dialog>,
		);

		fireEvent.click(getByLabelText("Close"));

		expect(onClose).toHaveBeenCalledTimes(1);
	});

	test("stacks a later-opened dialog above an earlier one", () => {
		render(
			<Dialog open onClose={() => {}} title="First">
				Body
			</Dialog>,
		);
		render(
			<Dialog open onClose={() => {}} title="Second">
				Body
			</Dialog>,
		);

		const overlays = document.querySelectorAll<HTMLElement>('[role="dialog"]');
		const firstOverlay = overlays[0].parentElement as HTMLElement;
		const secondOverlay = overlays[1].parentElement as HTMLElement;

		const firstZIndex = Number(firstOverlay.style.zIndex);
		const secondZIndex = Number(secondOverlay.style.zIndex);

		expect(secondZIndex).toBeGreaterThan(firstZIndex);
	});

	test("all dialogs renders the backdrop blur", () => {
		render(
			<Dialog open onClose={() => {}} title="First">
				Body
			</Dialog>,
		);
		render(
			<Dialog open onClose={() => {}} title="Second">
				Body
			</Dialog>,
		);

		const overlays = document.querySelectorAll<HTMLElement>('[role="dialog"]');
		const firstOverlay = overlays[0].parentElement as HTMLElement;
		const secondOverlay = overlays[1].parentElement as HTMLElement;

		expect(firstOverlay.className).toContain("backdrop-blur-sm");
		expect(secondOverlay.className).toContain("backdrop-blur-sm");
	});

	test("non-top dialogs are inert and excluded from interaction", () => {
		render(
			<Dialog open onClose={() => {}} title="First">
				Body
			</Dialog>,
		);
		render(
			<Dialog open onClose={() => {}} title="Second">
				Body
			</Dialog>,
		);

		const overlays = document.querySelectorAll<HTMLElement>('[role="dialog"]');
		const firstOverlay = overlays[0].parentElement as HTMLElement;
		const secondOverlay = overlays[1].parentElement as HTMLElement;

		expect(firstOverlay.inert).toBe(true);
		expect(secondOverlay.inert).toBe(false);
	});

	test("plays a zoom-out animation before unmounting on close", () => {
		vi.useFakeTimers();

		function Wrapper() {
			const [open, setOpen] = useState(true);

			return (
				<Dialog open={open} onClose={() => setOpen(false)} title="Closing">
					Body
				</Dialog>
			);
		}

		const { getByLabelText, getByRole, queryByRole } = render(<Wrapper />);

		fireEvent.click(getByLabelText("Close"));

		expect(getByRole("dialog").className).toContain("animate-dialog-zoom-out");

		act(() => {
			vi.advanceTimersByTime(150);
		});

		expect(queryByRole("dialog")).toBeNull();
	});

	test("keeps the dialog underneath inert until the closing dialog unmounts", () => {
		vi.useFakeTimers();

		function Wrapper() {
			const [secondOpen, setSecondOpen] = useState(true);

			return (
				<>
					<Dialog open onClose={() => {}} title="First">
						Body
					</Dialog>
					<Dialog
						open={secondOpen}
						onClose={() => setSecondOpen(false)}
						title="Second"
					>
						Body
					</Dialog>
				</>
			);
		}

		render(<Wrapper />);

		const overlaysBeforeClose =
			document.querySelectorAll<HTMLElement>('[role="dialog"]');
		const firstOverlayBeforeClose = overlaysBeforeClose[0]
			.parentElement as HTMLElement;

		fireEvent.click(
			document.querySelectorAll<HTMLElement>('[aria-label="Close"]')[1],
		);

		expect(firstOverlayBeforeClose.inert).toBe(true);

		act(() => {
			vi.advanceTimersByTime(150);
		});

		const overlaysAfterClose =
			document.querySelectorAll<HTMLElement>('[role="dialog"]');
		const firstOverlayAfterClose = overlaysAfterClose[0]
			.parentElement as HTMLElement;

		expect(overlaysAfterClose).toHaveLength(1);
		expect(firstOverlayAfterClose.inert).toBe(false);
	});

	test("dims the page behind the dialog with a scrim", () => {
		const { getByRole } = render(
			<Dialog open onClose={() => {}} title="Scrim">
				Body
			</Dialog>,
		);

		const overlay = getByRole("dialog").parentElement as HTMLElement;

		expect(overlay.className).toContain("bg-scrim");
	});

	test("gives the close button a 44px target", () => {
		const { getByRole } = render(
			<Dialog open onClose={() => {}} title="Target">
				Body
			</Dialog>,
		);

		expect(getByRole("button", { name: "Close" }).className).toContain(
			"size-11",
		);
	});

	test("moves focus to the first focusable element when opened", () => {
		vi.useFakeTimers();

		const { getByLabelText } = render(
			<Dialog open onClose={() => {}} title="Focus">
				<input aria-label="Name" />
			</Dialog>,
		);

		act(() => {
			vi.advanceTimersByTime(0);
		});

		expect(document.activeElement).toBe(getByLabelText("Close"));
	});

	test("focuses the panel itself when it has no focusable content", () => {
		vi.useFakeTimers();

		const { getByRole } = render(
			<Dialog open onClose={() => {}} title="Empty">
				Body
			</Dialog>,
		);
		getByRole("dialog").querySelector("button")?.remove();

		act(() => {
			vi.advanceTimersByTime(0);
		});

		expect(document.activeElement).toBe(getByRole("dialog"));
	});

	test("Tab from the last element wraps to the first", () => {
		const { getByLabelText, getByRole } = render(
			<Dialog open onClose={() => {}} title="Trap">
				<input aria-label="Name" />
			</Dialog>,
		);

		getByLabelText("Name").focus();
		fireEvent.keyDown(getByRole("dialog"), { key: "Tab" });

		expect(document.activeElement).toBe(getByLabelText("Close"));
	});

	test("Shift+Tab from the first element wraps to the last", () => {
		const { getByLabelText, getByRole } = render(
			<Dialog open onClose={() => {}} title="Trap">
				<input aria-label="Name" />
			</Dialog>,
		);

		getByLabelText("Close").focus();
		fireEvent.keyDown(getByRole("dialog"), { key: "Tab", shiftKey: true });

		expect(document.activeElement).toBe(getByLabelText("Name"));
	});

	test("Tab between inner elements is left to the browser", () => {
		const { getByLabelText, getByRole } = render(
			<Dialog open onClose={() => {}} title="Trap">
				<input aria-label="Name" />
			</Dialog>,
		);

		getByLabelText("Close").focus();
		const notPrevented = fireEvent.keyDown(getByRole("dialog"), {
			key: "Tab",
		});

		expect(notPrevented).toBe(true);
		expect(document.activeElement).toBe(getByLabelText("Close"));
	});

	test("Tab keeps focus on the panel when nothing inside is focusable", () => {
		const { getByRole } = render(
			<Dialog open onClose={() => {}} title="Empty">
				Body
			</Dialog>,
		);
		const dialog = getByRole("dialog");
		dialog.querySelector("button")?.remove();

		const notPrevented = fireEvent.keyDown(dialog, { key: "Tab" });

		expect(notPrevented).toBe(false);
		expect(document.activeElement).toBe(dialog);
	});

	test("Tab wraps over a radio group using only its checked radio", () => {
		const { getByLabelText, getByRole } = render(
			<Dialog open onClose={() => {}} title="Trap">
				<input type="radio" name="g" aria-label="One" />
				<input type="radio" name="g" aria-label="Two" defaultChecked />
				<input type="radio" name="g" aria-label="Three" />
			</Dialog>,
		);

		getByLabelText("Two").focus();
		fireEvent.keyDown(getByRole("dialog"), { key: "Tab" });

		expect(document.activeElement).toBe(getByLabelText("Close"));

		fireEvent.keyDown(getByRole("dialog"), { key: "Tab", shiftKey: true });

		expect(document.activeElement).toBe(getByLabelText("Two"));
	});

	test("Tab wraps from a contenteditable element", () => {
		const { getByLabelText, getByRole } = render(
			<Dialog open onClose={() => {}} title="Trap">
				<div contentEditable aria-label="Editor" role="textbox" />
				<button type="button" disabled>
					Disabled
				</button>
			</Dialog>,
		);

		getByLabelText("Editor").focus();
		fireEvent.keyDown(getByRole("dialog"), { key: "Tab" });

		expect(document.activeElement).toBe(getByLabelText("Close"));
	});

	test("initial focus skips hidden elements", () => {
		vi.useFakeTimers();

		const { getByLabelText } = render(
			<Dialog open onClose={() => {}} title="Focus">
				<input aria-label="Name" />
			</Dialog>,
		);
		getByLabelText("Close").hidden = true;

		act(() => {
			vi.advanceTimersByTime(0);
		});

		expect(document.activeElement).toBe(getByLabelText("Name"));
	});

	test("marks the overlay with data-dialog-overlay", () => {
		const { getByRole } = render(
			<Dialog open onClose={() => {}} title="Overlay">
				Body
			</Dialog>,
		);

		const overlay = getByRole("dialog").parentElement as HTMLElement;

		expect(overlay.hasAttribute("data-dialog-overlay")).toBe(true);
	});

	test("restores focus to the opener and never touches body overflow", () => {
		vi.useFakeTimers();
		document.body.style.overflow = "";

		function Wrapper() {
			const [open, setOpen] = useState(false);

			return (
				<>
					<button type="button" onClick={() => setOpen(true)}>
						Open dialog
					</button>
					<Dialog open={open} onClose={() => setOpen(false)} title="Restore">
						Body
					</Dialog>
				</>
			);
		}

		const { getByText, getByLabelText } = render(<Wrapper />);
		const opener = getByText("Open dialog");
		opener.focus();

		fireEvent.click(opener);
		act(() => {
			vi.advanceTimersByTime(0);
		});
		expect(document.body.style.overflow).toBe("");

		fireEvent.click(getByLabelText("Close"));

		expect(document.activeElement).toBe(opener);
		expect(document.body.style.overflow).toBe("");
	});
});
